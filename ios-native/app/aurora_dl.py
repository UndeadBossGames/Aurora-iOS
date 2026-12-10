"""Aurora for iPhone: the download engine.

Runs yt-dlp (https://github.com/yt-dlp/yt-dlp) inside the app's embedded Python, so the iPhone can
save music and video from YouTube, SoundCloud and 1000+ other sites without a computer.

iOS has no ffmpeg, so:
  * music is saved in a format iOS plays natively (M4A/AAC, or MP3),
  * best-quality video is downloaded as separate video + audio streams and the app merges them
    with AVFoundation (the native side handles the "merge" event),
  * YouTube's JavaScript challenges are solved with Apple WebKit (yt-dlp-apple-webkit-jsi plugin).

The native side talks to this module with JSON strings:
  start(job) -> starts a download in a background thread
  poll()     -> returns and clears the queued events
  cancel(id), search(query), version(), update(), selftest()
"""
import copy
import hashlib
import json
import os
import queue
import re
import shutil
import sys
import threading
import time
import traceback
import zipfile

# A newer yt-dlp downloaded from inside the app ("Check for update") wins over the bundled one.
_UPDATE_DIR = os.path.join(os.path.expanduser('~'), 'Library', 'aurora-ytdlp')
_UPDATE_ZIP = os.path.join(_UPDATE_DIR, 'yt-dlp.zip')
if os.path.isfile(_UPDATE_ZIP):
    sys.path.insert(0, _UPDATE_ZIP)

try:
    import certifi  # bundled CA certificates for HTTPS
    os.environ.setdefault('SSL_CERT_FILE', certifi.where())
except Exception:  # pragma: no cover
    pass

import yt_dlp  # noqa: E402
from yt_dlp.utils import DownloadCancelled  # noqa: E402

EVENTS = queue.Queue()
JOBS = {}
LOCK = threading.Lock()


def _emit(**ev):
    EVENTS.put(ev)


def _rel(path, root, prefix):
    return prefix + '/' + os.path.relpath(path, root).replace(os.sep, '/')


def _load(arg):
    if not arg:
        return {}
    try:
        return json.loads(arg)
    except Exception:
        return {}


def _clean_error(e):
    msg = str(e).strip() or e.__class__.__name__
    if msg.startswith('ERROR: '):
        msg = msg[7:]
    # strip yt-dlp's colour codes and "[youtube] id:" prefixes
    import re
    msg = re.sub(r'\x1b\[[0-9;]*m', '', msg)
    return msg[:600]


# YouTube can be asked for a video in several ways ("clients"). When one is blocked, rate-limited
# or hands out links that refuse to download, the next one usually works. Tried in this order.
CLIENT_LADDER = [
    None,                          # yt-dlp's current defaults: best quality when everything works
    ['tv', 'web_safari'],
    ['android_vr'],                # needs no proof-of-origin token or JavaScript challenge
    ['mweb'],
    ['ios'],
    ['web_embedded', 'tv_embedded'],
]

# errors no other method can fix
_PERMANENT = re.compile(r'(Private video|has been removed|account associated with this video has been terminated|'
                        r'copyright claim|members-only|Join this channel|Premieres in|live event will begin|'
                        r'not available in your country|Unsupported URL|is not a valid URL)', re.I)


def _is_youtube(url):
    return bool(re.search(r'(youtube\.com|youtu\.be|^ytsearch\d*:)', url or '', re.I))


def _friendly(e):
    """Turn a yt-dlp error into something a person can act on."""
    raw = _clean_error(e)
    rules = [
        (r'confirm you.?re not a bot|Sign in to confirm(?! your age)', "YouTube asked Aurora to prove it isn't a bot, on every method it tried. Wait a few minutes or switch between Wi-Fi and mobile data, then tap Retry."),
        (r'confirm your age|age.restricted|inappropriate for some users', "This video is age-restricted, so YouTube only shows it to signed-in accounts."),
        (r'Private video', 'This video is private.'),
        (r'has been removed|terminated', 'This video has been removed from YouTube.'),
        (r'not available in your country|geo.?restrict', "This video isn't available in your country."),
        (r'members-only|Join this channel', 'This video is only for channel members.'),
        (r'Premieres in|live event will begin', "This video hasn't started yet."),
        (r'HTTP Error 403|Forbidden', 'YouTube refused the download on every method Aurora tried. Tap Retry in a minute.'),
        (r'HTTP Error 429|Too Many Requests', 'YouTube says too many requests. Wait a few minutes, then tap Retry.'),
        (r'Requested format is not available|No video formats found', "YouTube didn't offer a downloadable copy right now. Tap Retry in a minute."),
        (r'timed out|Network is unreachable|nodename nor servname|Temporary failure in name resolution|Connection reset|No route to host|offline', 'The internet connection dropped. Check your connection and tap Retry.'),
        (r'No space left', 'Your iPhone is out of storage.'),
        (r'Unsupported URL|is not a valid URL', "Aurora can't download from that link."),
    ]
    for pat, text in rules:
        if re.search(pat, raw, re.I):
            return text, raw
    return raw, raw


# ---- keeping yt-dlp current (YouTube changes often; a fresh yt-dlp fixes most failures) ----
_UPDATE_LOCK = threading.Lock()
_LAST_TRY = {'t': 0.0}


def _zip_version():
    try:
        with zipfile.ZipFile(_UPDATE_ZIP) as z:
            m = re.search(r"__version__\s*=\s*'([^']+)'", z.read('yt_dlp/version.py').decode('utf-8', 'replace'))
            return m.group(1) if m else None
    except Exception:
        return None


def _reload_ytdlp():
    """Load the newest yt-dlp right away, without restarting the app. Jobs already running keep
    the copy they started with; new attempts use the new one."""
    global yt_dlp, DownloadCancelled
    import importlib
    import zipimport
    for name in list(sys.modules):
        if name == 'yt_dlp' or name.startswith(('yt_dlp.', 'yt_dlp_plugins', 'yt_dlp_ejs')):
            del sys.modules[name]
    try:
        zipimport._zip_directory_cache.pop(_UPDATE_ZIP, None)
    except Exception:
        pass
    sys.path_importer_cache.pop(_UPDATE_ZIP, None)
    if os.path.isfile(_UPDATE_ZIP) and _UPDATE_ZIP not in sys.path:
        sys.path.insert(0, _UPDATE_ZIP)
    importlib.invalidate_caches()
    yt_dlp = importlib.import_module('yt_dlp')
    DownloadCancelled = importlib.import_module('yt_dlp.utils').DownloadCancelled


def _ensure_latest(min_gap=1800):
    """After every method failed: fetch a newer yt-dlp if there is one and switch to it.
    Returns True when a newer yt-dlp is now in use (worth trying again)."""
    with _UPDATE_LOCK:
        loaded = yt_dlp.version.__version__
        zv = _zip_version()
        if not zv or zv == loaded:
            if time.time() - _LAST_TRY['t'] < min_gap:
                return False
            _LAST_TRY['t'] = time.time()
            res = json.loads(update())
            zv = res.get('version') if res.get('ok') and res.get('changed') else None
        if zv and zv != loaded:
            try:
                _reload_ytdlp()
            except Exception:
                return False
            return yt_dlp.version.__version__ != loaded
        return False


def _background_update():
    """Once per launch, at most twice a day: quietly download a newer yt-dlp for next time."""
    stamp = os.path.join(_UPDATE_DIR, 'last-check')
    try:
        if os.path.isfile(stamp) and time.time() - os.path.getmtime(stamp) < 12 * 3600:
            return
        os.makedirs(_UPDATE_DIR, exist_ok=True)
        with open(stamp, 'w') as f:
            f.write(str(time.time()))
        with _UPDATE_LOCK:
            _LAST_TRY['t'] = time.time()
            update()
        with LOCK:
            idle = not JOBS
        if idle and _zip_version() and _zip_version() != yt_dlp.version.__version__:
            _reload_ytdlp()
    except Exception:
        pass


def _clear_cache():
    """YouTube's player code is cached; a stale copy can break every download until cleared."""
    try:
        shutil.rmtree(os.path.join(os.path.expanduser('~'), 'Library', 'Caches', 'yt-dlp'), ignore_errors=True)
    except Exception:
        pass


class _Logger:
    """Collects warnings/errors for the job and forwards interesting status lines."""

    def __init__(self, job_id=None):
        self.job_id = job_id
        self.lines = []

    def debug(self, msg):
        if msg.startswith('[debug] '):
            return
        self.info(msg)

    def info(self, msg):
        pass

    def warning(self, msg):
        self.lines.append('WARNING: ' + str(msg))
        self.lines = self.lines[-20:]

    def error(self, msg):
        self.lines.append(str(msg))
        self.lines = self.lines[-20:]


def _base_opts(logger):
    return {
        'quiet': True,
        'no_warnings': False,
        'noprogress': True,
        'logger': logger,
        'noplaylist': True,
        # as fast as the connection allows: no rate limit, parallel fragments, big chunks
        'concurrent_fragment_downloads': 8,
        'http_chunk_size': 10 * 1024 * 1024,
        'retries': 10,
        'fragment_retries': 10,
        'extractor_retries': 3,
        'socket_timeout': 30,
        'windowsfilenames': True,
        'trim_file_name': 140,
        'updatetime': False,
        'overwrites': False,
        'continuedl': True,
        # fetch YouTube's challenge-solver scripts from GitHub if the bundled ones are stale
        'remote_components': ['ejs:github'],
        # the app container's home folder isn't writable on iOS; cache in Library/Caches
        'cachedir': os.path.join(os.path.expanduser('~'), 'Library', 'Caches', 'yt-dlp'),
    }


# ---------------------------------------------------------------------------------------------
# Jobs
# ---------------------------------------------------------------------------------------------
AUDIO_SPEC = 'ba[ext=m4a]/ba[acodec^=mp4a]/ba[ext=mp3]/ba[acodec=mp3]/b[ext=mp4]/ba/b'
VIDEO_ONLY_SPEC = 'bv[ext=mp4][vcodec^=avc1]{h}/bv[ext=mp4][vcodec^=avc]{h}'
AUDIO_ONLY_SPEC = 'ba[ext=m4a]/ba[acodec^=mp4a]'
SINGLE_SPEC = 'b[ext=mp4][protocol^=http]{h}/b[ext=mp4]{h}/b[ext=mp4][protocol^=http]/b[ext=mp4]/b{h}/b'


def _height_filter(fmt):
    return {'video-1080': '[height<=1080]', 'video-720': '[height<=720]'}.get(fmt, '')


class _Job:
    def __init__(self, data):
        self.id = data['id']
        self.url = data['url']
        self.format = data.get('format') or 'video-best'
        self.playlist = bool(data.get('playlist'))
        self.root = data['root']          # absolute Documents folder
        self.lib_root = data['libRoot']   # absolute Library folder
        self.dir = os.path.join(self.root, data.get('dir') or 'Music/Downloads')
        self.meta = data.get('meta') or {}
        self.source = data.get('source') or ''
        self.native_off = bool(data.get('noNative'))  # retry path: let yt-dlp download it itself
        self.cancelled = False
        self.logger = _Logger(self.id)
        self.base = 0.0       # progress range for multi-part downloads
        self.span = 100.0
        self.last_emit = 0.0
        self.client = None    # which YouTube client this attempt uses (see CLIENT_LADDER)

    # progress hook shared by all parts
    def hook(self, d):
        if self.cancelled:
            raise DownloadCancelled('Cancelled')
        if d.get('status') != 'downloading':
            return
        now = time.monotonic()
        if now - self.last_emit < 0.25:
            return
        self.last_emit = now
        total = d.get('total_bytes') or d.get('total_bytes_estimate') or 0
        got = d.get('downloaded_bytes') or 0
        frac = (got / total) if total else None
        if frac is None and d.get('fragment_count'):
            frac = (d.get('fragment_index') or 0) / max(1, d['fragment_count'])
        pct = self.base + self.span * min(1.0, frac or 0.0)
        speed = d.get('speed')
        eta = d.get('eta')
        _emit(type='progress', jobId=self.id, progress=round(pct, 1),
              speed=_fmt_speed(speed), eta=_fmt_eta(eta))

    def opts(self, **extra):
        o = _base_opts(self.logger)
        o['progress_hooks'] = [self.hook]
        o['outtmpl'] = {'default': os.path.join(self.dir, '%(title).140B [%(id)s].%(ext)s')}
        if self.client:
            o['extractor_args'] = {'youtube': {'player_client': list(self.client)}}
        o.update(extra)
        return o


def _fmt_speed(b):
    if not b:
        return ''
    for unit in ('B/s', 'KiB/s', 'MiB/s', 'GiB/s'):
        if b < 1024:
            return f'{b:.1f}{unit}' if unit != 'B/s' else f'{int(b)}B/s'
        b /= 1024
    return f'{b:.1f}TiB/s'


def _fmt_eta(s):
    if s is None:
        return ''
    s = int(s)
    return f'{s // 3600}:{(s % 3600) // 60:02d}:{s % 60:02d}' if s >= 3600 else f'{s // 60:02d}:{s % 60:02d}'


def _download_with(job, info, spec, suffix=''):
    """Download one format of an already-extracted video. Returns the file path."""
    extra = {'format': spec}
    if suffix:
        extra['outtmpl'] = {'default': os.path.join(job.dir, '%(title).140B [%(id)s]' + suffix + '.%(ext)s')}
    with yt_dlp.YoutubeDL(job.opts(**extra)) as ydl:
        res = ydl.process_ie_result(copy.deepcopy(info), download=True)
    reqs = (res or {}).get('requested_downloads') or []
    path = reqs[0].get('filepath') if reqs else None
    if not path or not os.path.exists(path):
        raise RuntimeError('The download finished but the file is missing.')
    return path


def _resolve(job, info, spec, suffix=''):
    """Pick a format with yt-dlp but don't download it: the app's native downloader fetches it
    (many connections in parallel, at full Wi-Fi/5G speed), which is far faster than downloading
    in Python. Returns None when the format can't be fetched directly (HLS/DASH fragments...)."""
    extra = {'format': spec}
    if suffix:
        extra['outtmpl'] = {'default': os.path.join(job.dir, '%(title).140B [%(id)s]' + suffix + '.%(ext)s')}
    with yt_dlp.YoutubeDL(job.opts(**extra)) as ydl:
        res = ydl.process_ie_result(copy.deepcopy(info), download=False)
        if not res or res.get('requested_formats') and len(res['requested_formats']) != 1:
            return None
        f = (res.get('requested_formats') or [res])[0]
        proto = str(f.get('protocol') or '')
        url = f.get('url')
        if not url or proto not in ('http', 'https'):
            return None
        path = ydl.prepare_filename({**res, **{k: f[k] for k in ('ext',) if f.get(k)}})
    headers = dict(f.get('http_headers') or res.get('http_headers') or {})
    return {'url': url, 'headers': headers, 'path': path,
            'size': int(f.get('filesize') or 0), 'approx': int(f.get('filesize_approx') or 0),
            'chunk': int(((f.get('downloader_options') or {}).get('http_chunk_size')) or 0)}


def _fetch(job, parts, then, track, out=None):
    """Hand the downloads to the app's native fast downloader."""
    _emit(type='fetch', jobId=job.id, parts=parts, then=then, track=track, out=out, title=track.get('title'))


def _save_cover(job, info, key):
    url = job.meta.get('cover') or info.get('thumbnail')
    if not url:
        thumbs = [t for t in (info.get('thumbnails') or []) if t.get('url')]
        url = thumbs[-1]['url'] if thumbs else None
    if not url:
        return None, None
    try:
        with yt_dlp.YoutubeDL({'quiet': True, 'logger': _Logger()}) as ydl:
            r = ydl.urlopen(url)
            data = r.read()
            ctype = r.headers.get('Content-Type', '') if hasattr(r, 'headers') else ''
        ext = '.png' if 'png' in ctype else '.webp' if 'webp' in ctype else '.jpg'
        folder = os.path.join(job.lib_root, 'aurora-covers')
        os.makedirs(folder, exist_ok=True)
        path = os.path.join(folder, key + ext)
        with open(path, 'wb') as f:
            f.write(data)
        return _rel(path, job.lib_root, 'lib'), (url if url.startswith('https://') else None)
    except Exception:
        return None, (url if url.startswith('https://') else None)


def _track(job, info, path, kind):
    key = hashlib.sha1(path.encode('utf-8', 'replace')).hexdigest()[:16]
    cover, cover_url = _save_cover(job, info, key)
    meta = job.meta
    return {
        'path': _rel(path, job.root, 'docs'),
        'title': meta.get('title') or info.get('track') or info.get('title') or os.path.basename(path),
        'artist': meta.get('artist') or info.get('artist') or re.sub(r' - Topic$', '', info.get('uploader') or info.get('channel') or '') or 'Unknown artist',
        'explicit': bool(meta.get('explicit')) or None,
        'album': meta.get('album') or info.get('album') or ('Spotify downloads' if job.source == 'Spotify' else (info.get('extractor_key') or 'Downloads')),
        'duration': float(info.get('duration') or 0),
        'kind': kind,
        'source': job.source or info.get('extractor_key') or 'web',
        'url': info.get('webpage_url') or job.url,
        'size': os.path.getsize(path) if os.path.exists(path) else 0,
        'cover': cover,
        'coverUrl': cover_url,
    }


def _attempt(job):
    """One try at downloading with the job's current client. Returns once the file is saved or
    handed to the app's fast downloader; raises when this method doesn't work."""
    with yt_dlp.YoutubeDL(job.opts()) as ydl:
        info = ydl.extract_info(job.url, download=False)
    if info and info.get('_type') in ('playlist', 'multi_video'):
        entries = [e for e in (info.get('entries') or []) if e]
        if not entries:
            raise RuntimeError('Nothing to download at that link.')
        info = entries[0]
    if job.cancelled:
        raise DownloadCancelled('Cancelled')
    _emit(type='start', jobId=job.id, title=info.get('title') or job.url, thumbnail=info.get('thumbnail'))

    want_video = job.format.startswith('video')
    h = _height_filter(job.format)
    if not want_video:
        job.base, job.span = 0.0, 100.0
        try:
            r = _resolve(job, info, AUDIO_SPEC)
        except Exception as e:
            r = None
            job.logger.warning(f'native fetch unavailable: {e}')
        if r and not job.native_off:
            _fetch(job, [r], 'file', _track(job, info, r['path'], 'audio'))
            return
        path = _download_with(job, info, AUDIO_SPEC)
        _emit(type='file', jobId=job.id, track=_track(job, info, path, 'audio'))
        _emit(type='done', jobId=job.id)
        return

    # Best quality: separate H.264 video + AAC audio, merged by the app (no ffmpeg on iOS).
    formats = info.get('formats') or []
    has_split = any((f.get('vcodec') or 'none') != 'none' and (f.get('acodec') or 'none') == 'none' for f in formats) \
        and any((f.get('acodec') or 'none') != 'none' and (f.get('vcodec') or 'none') == 'none' for f in formats)
    if has_split:
        try:
            rv = ra = None
            try:
                rv = _resolve(job, info, VIDEO_ONLY_SPEC.format(h=h) + '/' + VIDEO_ONLY_SPEC.format(h=''), '.video')
                ra = _resolve(job, info, AUDIO_ONLY_SPEC, '.audio')
            except Exception as e:
                job.logger.warning(f'native fetch unavailable: {e}')
            if rv and ra and not job.native_off:
                out = rv['path'].replace('.video.', '.', 1)
                out = os.path.splitext(out)[0] + '.mp4'
                _fetch(job, [rv, ra], 'merge', _track(job, info, out, 'video'), out=out)
                return
            job.base, job.span = 0.0, 82.0
            vpath = _download_with(job, info, VIDEO_ONLY_SPEC.format(h=h) + '/' + VIDEO_ONLY_SPEC.format(h=''), '.video')
            job.base, job.span = 82.0, 18.0
            apath = _download_with(job, info, AUDIO_ONLY_SPEC, '.audio')
            out = vpath.replace('.video.', '.', 1)
            if out == vpath:
                out = os.path.splitext(vpath)[0] + '.merged.mp4'
            out = os.path.splitext(out)[0] + '.mp4'
            track = _track(job, info, out, 'video')
            _emit(type='merge', jobId=job.id, video=vpath, audio=apath, out=out, track=track)
            return  # the app emits "file" + "done" after merging
        except DownloadCancelled:
            raise
        except Exception as e:  # no matching split formats: fall back to a single file
            job.logger.warning(f'split download failed, using single file: {e}')
    job.base, job.span = 0.0, 100.0
    try:
        r = _resolve(job, info, SINGLE_SPEC.format(h=h))
    except Exception as e:
        r = None
        job.logger.warning(f'native fetch unavailable: {e}')
    if r and not job.native_off:
        _fetch(job, [r], 'file', _track(job, info, r['path'], 'video'))
        return
    path = _download_with(job, info, SINGLE_SPEC.format(h=h))
    _emit(type='file', jobId=job.id, track=_track(job, info, path, 'video'))
    _emit(type='done', jobId=job.id)


def _run(job):
    try:
        os.makedirs(job.dir, exist_ok=True)
        _emit(type='status', jobId=job.id, status='downloading', statusText='Finding the media…')

        # Playlists / albums: list the entries and let the app queue them in parallel.
        if job.playlist:
            with yt_dlp.YoutubeDL({**_base_opts(job.logger), 'noplaylist': False, 'extract_flat': 'in_playlist'}) as ydl:
                flat = ydl.extract_info(job.url, download=False, process=True)
            if flat and flat.get('_type') in ('playlist', 'multi_video') and flat.get('entries'):
                entries = []
                for e in flat['entries']:
                    if not e:
                        continue
                    u = e.get('webpage_url') or e.get('url')
                    if not u:
                        continue
                    if not u.startswith('http') and e.get('ie_key') == 'Youtube':
                        u = 'https://www.youtube.com/watch?v=' + u
                    entries.append({'url': u, 'title': e.get('title') or u, 'thumbnail': (e.get('thumbnails') or [{}])[-1].get('url')})
                _emit(type='expand', jobId=job.id, title=flat.get('title') or 'Playlist', entries=entries)
                return

        # Spotify songs: the official release from YouTube Music, explicit version first
        if job.source == 'Spotify' and job.url.startswith('ytsearch1:') and job.meta.get('title'):
            try:
                n = lambda x: re.sub(r'[^a-z0-9]+', '', re.sub(r'\s*[(\[][^)\]]*[)\]]', '', str(x or '').lower()))
                t, a = job.meta.get('title'), job.meta.get('artist') or ''
                hits = [h for h in _ytm_search(f'{a} {t}', 6) if n(t) in n(h['title']) or n(h['title']) in n(t)]
                same = [h for h in hits if not a or n(a)[:6] in n(h['channel'])]
                pick = next((h for h in same if h.get('explicit')), None) or (same[0] if same else None)
                if pick:
                    job.url = pick['url']
                    job.meta = {**job.meta, 'album': job.meta.get('album') or pick.get('album'), 'explicit': pick.get('explicit') or None}
            except Exception as e:
                job.logger.warning(f'YouTube Music lookup failed: {_clean_error(e)}')

        ladder = CLIENT_LADDER if _is_youtube(job.url) else [None]
        last = None
        for round_ in (1, 2):
            for i, client in enumerate(ladder):
                if job.cancelled:
                    raise DownloadCancelled('Cancelled')
                job.client = client
                if i or round_ > 1:
                    _emit(type='status', jobId=job.id, status='downloading', progress=0,
                          statusText=f'Trying another way ({i + 1} of {len(ladder)})…' if round_ == 1 else 'Trying again with the updated downloader…')
                try:
                    _attempt(job)
                    return
                except DownloadCancelled:
                    raise
                except Exception as e:
                    last = e
                    job.logger.warning(f'method {i + 1} ({"+".join(client) if client else "default"}) failed: {_clean_error(e)}')
                    if _PERMANENT.search(str(e)):
                        raise
            # every method failed: a newer yt-dlp and a fresh player cache usually fix it
            if round_ == 1 and len(ladder) > 1:
                _emit(type='status', jobId=job.id, status='downloading', progress=0, statusText='Updating the downloader…')
                _clear_cache()
                if not _ensure_latest():
                    ladder = [None, ['android_vr'], ['tv', 'web_safari']]   # one more pass with a fresh cache
                continue
            break
        raise last or RuntimeError('Download failed')
    except DownloadCancelled:
        _emit(type='cancelled', jobId=job.id)
    except Exception as e:
        err, raw = _friendly(e)
        tail = [line for line in job.logger.lines if not line.startswith('WARNING')]
        if tail and raw in ('', 'None'):
            err, raw = _friendly(tail[-1])
        detail = '\n'.join([raw] + [_clean_error(x) for x in job.logger.lines[-8:]])
        _emit(type='error', jobId=job.id, error=err, detail=detail[:3000])
    finally:
        with LOCK:
            JOBS.pop(job.id, None)


_BG = {'started': False}


def start(arg):
    if not _BG['started']:
        _BG['started'] = True
        threading.Thread(target=_background_update, name='aurora-ytdlp-update', daemon=True).start()
    data = _load(arg)
    job = _Job(data)
    with LOCK:
        JOBS[job.id] = job
    threading.Thread(target=_run, args=(job,), name='aurora-dl-' + job.id, daemon=True).start()
    return json.dumps({'ok': True})


def cancel(arg):
    data = _load(arg)
    with LOCK:
        job = JOBS.get(data.get('id'))
    if job:
        job.cancelled = True
    return json.dumps({'ok': bool(job)})


def poll(arg=None):
    out = []
    while True:
        try:
            out.append(EVENTS.get_nowait())
        except queue.Empty:
            break
    return json.dumps(out)


# ---------------------------------------------------------------------------------------------
# Search (Discover)
# ---------------------------------------------------------------------------------------------
_YTM_SONGS = 'EgWKAQIIAWoMEA4QChADEAQQCRAF'   # YouTube Music search filter: Songs


_YTM_ALBUMS = 'EgWKAQIYAWoMEA4QChADEAQQCRAF'   # filter: Albums
_YTM_ARTISTS = 'EgWKAQIgAWoMEA4QChADEAQQCRAF'  # filter: Artists


def _ytm_post(endpoint, payload):
    from yt_dlp.networking import Request
    body = json.dumps({'context': {'client': {'clientName': 'WEB_REMIX', 'clientVersion': '1.20241106.01.00', 'hl': 'en', 'gl': 'US'}}, **payload}).encode()
    req = Request(f'https://music.youtube.com/youtubei/v1/{endpoint}?prettyPrint=false', data=body,
                  headers={'Content-Type': 'application/json', 'Origin': 'https://music.youtube.com', 'Referer': 'https://music.youtube.com/'})
    with yt_dlp.YoutubeDL({'quiet': True, 'logger': _Logger(), 'socket_timeout': 20}) as ydl:
        return json.loads(ydl.urlopen(req).read().decode('utf-8', 'replace'))


def _walk(o, key):
    """Every value stored under `key` anywhere inside a YouTube Music response."""
    if isinstance(o, dict):
        for k, v in o.items():
            if k == key:
                yield v
            else:
                yield from _walk(v, key)
    elif isinstance(o, list):
        for v in o:
            yield from _walk(v, key)


def _runs(x):
    return ''.join(r.get('text', '') for r in ((x or {}).get('runs') or []))


def _thumb(o, size=544):
    ts = []
    for t in _walk(o, 'thumbnails'):
        ts += [x for x in t if isinstance(x, dict) and x.get('url')]
    if not ts:
        return ''
    return re.sub(r'=w\d+-h\d+[^&]*', f'=w{size}-h{size}', ts[-1]['url'])


def _ytm_search(q, n, params=_YTM_SONGS):
    """YouTube Music's own search: official releases with artist, album, length and cover art."""
    data = _ytm_post('search', {'query': q, 'params': params})
    out = []
    tabs = (((data.get('contents') or {}).get('tabbedSearchResultsRenderer') or {}).get('tabs') or [])
    for tab in tabs:
        sections = ((((tab.get('tabRenderer') or {}).get('content') or {}).get('sectionListRenderer') or {}).get('contents') or [])
        for sec in sections:
            for c in ((sec.get('musicShelfRenderer') or {}).get('contents') or []):
                it = c.get('musicResponsiveListItemRenderer') or {}
                r = _ytm_item(it) if params == _YTM_SONGS else _ytm_card(it, 'artist' if params == _YTM_ARTISTS else 'album')
                if r:
                    out.append(r)
                if len(out) >= n:
                    return out
    return out


def _ytm_card(it, kind):
    """An album or artist row from a search."""
    cols = [((c.get('musicResponsiveListItemFlexColumnRenderer') or {}).get('text') or {}) for c in it.get('flexColumns') or []]
    bid = (((it.get('navigationEndpoint') or {}).get('browseEndpoint') or {}).get('browseId'))
    if not cols or not bid:
        return None
    sub = [t.strip() for t in _runs(cols[1] if len(cols) > 1 else {}).split('•') if t.strip()]
    sub = [t for t in sub if t.lower() not in ('album', 'ep', 'single', 'artist')]
    explicit = any((((b.get('musicInlineBadgeRenderer') or {}).get('icon') or {}).get('iconType') == 'MUSIC_EXPLICIT_BADGE') for b in (it.get('badges') or []))
    r = {'kind': kind, 'id': bid, 'browseId': bid, 'source': 'YouTube', 'title': _runs(cols[0]), 'thumbnail': _thumb(it.get('thumbnail')), 'square': True, 'explicit': explicit}
    if kind == 'album':
        r['channel'] = sub[0] if sub else ''
        r['year'] = sub[1] if len(sub) > 1 else ''
    else:
        r['channel'] = sub[0] if sub else 'Artist'
    return r


def browse(arg):
    """An album page (its tracks) or an artist page (top songs + albums)."""
    a = _load(arg)
    bid = str(a.get('id') or '')
    if not bid:
        return json.dumps({'ok': False, 'error': 'Missing id'})
    try:
        data = _ytm_post('browse', {'browseId': bid})
    except Exception as e:
        return json.dumps({'ok': False, 'error': _clean_error(e)})
    is_album = bid.startswith('MPRE')
    head = {}
    for key in ('musicResponsiveHeaderRenderer', 'musicDetailHeaderRenderer', 'musicImmersiveHeaderRenderer', 'musicVisualHeaderRenderer'):
        for h in _walk(data.get('header') or data.get('contents') or {}, key):
            head = h
            break
        if head:
            break
    if not head:
        for key in ('musicResponsiveHeaderRenderer', 'musicDetailHeaderRenderer', 'musicImmersiveHeaderRenderer', 'musicVisualHeaderRenderer'):
            for h in _walk(data, key):
                head = h
                break
            if head:
                break
    title = _runs(head.get('title'))
    sub = _runs(head.get('subtitle')) or _runs(head.get('straplineTextOne'))
    thumb = _thumb(head.get('thumbnail') or head.get('foregroundThumbnail') or head, 800)
    out = {'ok': True, 'type': 'album' if is_album else 'artist', 'id': bid, 'title': title, 'subtitle': sub, 'thumbnail': thumb}
    artist_name = ''
    if is_album:
        runs = ((head.get('straplineTextOne') or {}).get('runs') or []) or ((head.get('subtitle') or {}).get('runs') or [])
        names = [r['text'] for r in runs if (((r.get('navigationEndpoint') or {}).get('browseEndpoint') or {}).get('browseEndpointContextSupportedConfigs') or {}).get('browseEndpointContextMusicConfig', {}).get('pageType', '').endswith('ARTIST')]
        artist_name = ', '.join(names) or (sub.split('•')[1].strip() if '•' in sub and len(sub.split('•')) > 1 else '')
        out['artist'] = artist_name
    tracks = []
    shelves = list(_walk(data, 'musicShelfRenderer')) + list(_walk(data, 'musicPlaylistShelfRenderer'))
    more_id = ''
    for shelf in shelves:
        if not more_id:
            more_id = ((((shelf.get('bottomEndpoint') or {}).get('browseEndpoint') or {}).get('browseId'))
                       or (((((shelf.get('title') or {}).get('runs') or [{}])[0].get('navigationEndpoint') or {}).get('browseEndpoint') or {}).get('browseId')) or '')
        for c in shelf.get('contents') or []:
            it = c.get('musicResponsiveListItemRenderer') or {}
            r = _ytm_item(it)
            if not r:
                continue
            if not r['channel']:
                r['channel'] = artist_name or title
            if is_album:
                r['album'] = title
                if not r['thumbnail'] or 'ytimg' in r['thumbnail']:
                    r['thumbnail'] = thumb
            tracks.append(r)
    out['tracks'] = tracks
    out['moreId'] = more_id if more_id.startswith('VL') or more_id.startswith('MPSP') else ''
    if not is_album and not title and tracks:
        out['type'] = 'songs'
    if not is_album:
        albums = []
        for car in _walk(data, 'musicCarouselShelfRenderer'):
            label = _runs(((car.get('header') or {}).get('musicCarouselShelfBasicHeaderRenderer') or {}).get('title'))
            for c in car.get('contents') or []:
                it = c.get('musicTwoRowItemRenderer') or {}
                b2 = (((it.get('navigationEndpoint') or {}).get('browseEndpoint') or {}).get('browseId')) or ''
                if b2.startswith('MPRE'):
                    albums.append({'kind': 'album', 'id': b2, 'browseId': b2, 'title': _runs(it.get('title')), 'channel': title, 'year': _runs(it.get('subtitle')).split('•')[-1].strip(),
                                   'thumbnail': _thumb(it.get('thumbnailRenderer')), 'section': label, 'source': 'YouTube', 'square': True})
        out['albums'] = albums
    return json.dumps(out)


def _ytm_item(it):
    cols = [((c.get('musicResponsiveListItemFlexColumnRenderer') or {}).get('text') or {}).get('runs') or [] for c in it.get('flexColumns') or []]
    if not cols or not cols[0]:
        return None
    vid = (it.get('playlistItemData') or {}).get('videoId') or (((cols[0][0].get('navigationEndpoint') or {}).get('watchEndpoint') or {}).get('videoId'))
    if not vid:
        return None
    title = ''.join(r.get('text', '') for r in cols[0])
    artists, album, dur, plain = [], '', 0, []
    fixed = [r for c in it.get('fixedColumns') or [] for r in ((((c.get('musicResponsiveListItemFixedColumnRenderer') or {}).get('text') or {}).get('runs')) or [])]
    for r in (cols[1] if len(cols) > 1 else []) + fixed:
        t = r.get('text', '')
        if t.strip() in ('•', '&', ',', ''):
            continue
        page = ((((r.get('navigationEndpoint') or {}).get('browseEndpoint') or {}).get('browseEndpointContextSupportedConfigs') or {})
                .get('browseEndpointContextMusicConfig') or {}).get('pageType', '')
        if page.endswith('ARTIST'):
            artists.append(t)
        elif page.endswith('ALBUM'):
            album = t
        elif re.fullmatch(r'\d+(:\d{2}){1,2}', t.strip()):
            p = [int(x) for x in t.strip().split(':')]
            dur = p[-1] + 60 * p[-2] + (3600 * p[-3] if len(p) > 2 else 0)
        elif t.strip() not in ('Song', 'Video', 'E'):
            plain.append(t.strip())
    if not artists and plain:
        artists = [plain[0]]   # artists without their own page are plain text
    plays = 0
    for col in cols[2:]:
        m = re.match(r'([\d.]+)\s*([KMB]?)\s+plays?', ''.join(r.get('text', '') for r in col), re.I)
        if m:
            plays = int(float(m.group(1)) * {'': 1, 'K': 1e3, 'M': 1e6, 'B': 1e9}[m.group(2).upper()])
    thumbs = ((((it.get('thumbnail') or {}).get('musicThumbnailRenderer') or {}).get('thumbnail') or {}).get('thumbnails') or [])
    thumb = thumbs[-1]['url'] if thumbs else f'https://i.ytimg.com/vi/{vid}/hqdefault.jpg'
    thumb = re.sub(r'=w\d+-h\d+', '=w544-h544', thumb)
    explicit = any((((b.get('musicInlineBadgeRenderer') or {}).get('icon') or {}).get('iconType') == 'MUSIC_EXPLICIT_BADGE') for b in (it.get('badges') or []))
    return {'id': vid, 'url': f'https://www.youtube.com/watch?v={vid}', 'source': 'YouTube', 'kind': 'song', 'explicit': explicit,
            'title': title, 'channel': ', '.join(artists), 'album': album, 'duration': float(dur), 'views': plays,
            'thumbnail': thumb, 'square': True, 'live': False}


def search(arg):
    a = _load(arg)
    q = str(a.get('q') or '').strip()
    if not q:
        return json.dumps({'ok': True, 'results': []})
    sc = a.get('source') == 'soundcloud'
    songs = a.get('source') == 'songs'  # YouTube Music "Songs": official audio releases
    if a.get('source') in ('albums', 'artists'):
        try:
            return json.dumps({'ok': True, 'results': _ytm_search(q, max(1, min(30, int(a.get('limit') or 12))), _YTM_ALBUMS if a.get('source') == 'albums' else _YTM_ARTISTS)})
        except Exception as e:
            return json.dumps({'ok': False, 'error': _clean_error(e)})
    n = max(1, min(12 if sc else 30, int(a.get('limit') or 18)))
    if songs:
        try:
            res = _ytm_search(q, n)
            if res:
                return json.dumps({'ok': True, 'results': res})
        except Exception:
            pass   # fall back to yt-dlp's own YouTube Music search below
    logger = _Logger()
    opts = {**_base_opts(logger), 'skip_download': True, 'ignoreerrors': True}
    if not sc:
        opts['extract_flat'] = 'in_playlist'
    if songs:
        opts['playlistend'] = n
    try:
        from urllib.parse import quote
        target = f'https://music.youtube.com/search?q={quote(q)}#songs' if songs else f"{'scsearch' if sc else 'ytsearch'}{n}:{q}"
        with yt_dlp.YoutubeDL(opts) as ydl:
            data = ydl.extract_info(target, download=False)
    except Exception as e:
        return json.dumps({'ok': False, 'error': _clean_error(e)})
    out = []
    for e in (data or {}).get('entries') or []:
        if not e:
            continue
        vid = e.get('id')
        url = (f'https://www.youtube.com/watch?v={vid}' if vid else None) if songs else (e.get('webpage_url') or e.get('url') or (None if sc else f'https://www.youtube.com/watch?v={vid}'))
        thumbs = [t for t in (e.get('thumbnails') or []) if t and t.get('url')]
        thumb = (e.get('thumbnail') or (thumbs[-1]['url'] if thumbs else None)) if sc else f'https://i.ytimg.com/vi/{vid}/hqdefault.jpg'
        if not url or e.get('live_status') == 'is_live':
            continue
        artists = e.get('artists') if isinstance(e.get('artists'), list) else None
        out.append({'id': vid, 'url': url, 'source': 'SoundCloud' if sc else 'YouTube', 'kind': 'song' if songs else None, 'title': e.get('title') or e.get('track') or 'Untitled',
                    'channel': (', '.join(artists) if artists else '') or e.get('artist') or e.get('channel') or e.get('uploader') or '', 'duration': float(e.get('duration') or 0),
                    'views': int(e.get('view_count') or 0), 'thumbnail': thumb, 'live': False})
    return json.dumps({'ok': True, 'results': out})


# ---------------------------------------------------------------------------------------------
# Info, updates and self-test
# ---------------------------------------------------------------------------------------------
def _plugins():
    found = []
    for name in ('yt_dlp_plugins.extractor.ytjsc', 'yt_dlp_ejs'):
        try:
            __import__(name)
            found.append(name)
        except Exception as e:
            found.append(f'{name} (failed: {e.__class__.__name__}: {e})')
    return found


def version(arg=None):
    return json.dumps({
        'ok': True, 'python': sys.version.split()[0], 'ytdlp': yt_dlp.version.__version__,
        'updated': os.path.isfile(_UPDATE_ZIP), 'plugins': _plugins(), 'platform': sys.platform,
    })


def update(arg=None):
    """Download the newest yt-dlp release; it's used the next time Aurora starts."""
    url = 'https://github.com/yt-dlp/yt-dlp/releases/latest/download/yt-dlp'
    try:
        os.makedirs(_UPDATE_DIR, exist_ok=True)
        tmp = _UPDATE_ZIP + '.part'
        with yt_dlp.YoutubeDL({'quiet': True, 'logger': _Logger()}) as ydl:
            data = ydl.urlopen(url).read()
        with open(tmp, 'wb') as f:
            f.write(data)
        with zipfile.ZipFile(tmp) as z:
            ver = z.read('yt_dlp/version.py').decode('utf-8', 'replace')
        import re
        m = re.search(r"__version__\s*=\s*'([^']+)'", ver)
        new = m.group(1) if m else '?'
        if new == yt_dlp.version.__version__:
            os.remove(tmp)
            return json.dumps({'ok': True, 'version': new, 'changed': False})
        os.replace(tmp, _UPDATE_ZIP)
        return json.dumps({'ok': True, 'version': new, 'changed': True})
    except Exception as e:
        return json.dumps({'ok': False, 'error': _clean_error(e)})


def selftest(arg=None):
    """Used by the CI simulator test: checks Python, yt-dlp, plugins and one YouTube lookup."""
    a = _load(arg)
    out = json.loads(version())
    t0 = time.time()
    try:
        logger = _Logger()
        with yt_dlp.YoutubeDL({**_base_opts(logger), 'skip_download': True}) as ydl:
            info = ydl.extract_info(a.get('url') or 'https://www.youtube.com/watch?v=jNQXAC9IVRw', download=False)
        fmts = info.get('formats') or []
        out['youtube'] = {'ok': True, 'title': info.get('title'), 'formats': len(fmts),
                          'split': sum(1 for f in fmts if (f.get('acodec') or 'none') == 'none'),
                          'warnings': logger.lines[-6:], 'seconds': round(time.time() - t0, 1)}
    except Exception as e:
        out['youtube'] = {'ok': False, 'error': _clean_error(e), 'trace': traceback.format_exc()[-1500:], 'seconds': round(time.time() - t0, 1)}
    return json.dumps(out)
