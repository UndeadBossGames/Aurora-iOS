// Aurora for iPhone: the "standard" phone layout (modelled on the big streaming apps' iPhone design).
// Its own tab bar (Home, Search, Your Library, Store, Create), a side menu behind your avatar,
// bottom sheets instead of pop-up menus, and per-page headers instead of the desktop top bar.
// The views live in spot-views.js and the player in spot-player.js. Settings → Appearance →
// "iPhone layout" switches back to the classic Aurora layout.
const SpotUI = (() => {
  const body = document.body;
  const S = { active: false, drawer: false };
  const haptic = (s = 'light') => { try { native.haptic && native.haptic(s); } catch {} };

  // ---------- extra icons ----------
  Object.assign(ICONS, {
    homeOutline: '<path d="M12 3.2 3.5 9.6V21h6.2v-6.3h4.6V21h6.2V9.6z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    homeSolid: '<path d="M12 2.6 2.8 9.5V21.8h7.4v-6.3h3.6v6.3h7.4V9.5z"/>',
    searchSolid: '<circle cx="10.5" cy="10.5" r="7" fill="none" stroke="currentColor" stroke-width="2.6"/><path d="m16 16 5.5 5.5" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>',
    libOutline: '<path d="M4 3.5v17M9 3.5v17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="m13.2 4.1 6.4 16.1" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    libSolid: '<rect x="2.8" y="3" width="3" height="18" rx="1"/><rect x="7.8" y="3" width="3" height="18" rx="1"/><path d="m12.4 4.6 2.8-1.1 6.6 16.6-2.8 1.1z"/>',
    plusBig: '<path d="M12 3.5v17M3.5 12h17" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    share: '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><path d="M6 11H4.5v10h15V11H18" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/>',
    devices: '<path d="M5 13a7 7 0 0 1 14 0" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><rect x="3" y="12.5" width="4.5" height="8" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/><rect x="16.5" y="12.5" width="4.5" height="8" rx="1.8" fill="none" stroke="currentColor" stroke-width="1.8"/>',
    camera: '<path d="M3 8.5A1.5 1.5 0 0 1 4.5 7h3l1.6-2.2h5.8L16.5 7h3A1.5 1.5 0 0 1 21 8.5V18a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.6" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    stats: '<path d="M3.5 20.5V3.5M3.5 20.5h17" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m6.5 15.5 4-5 3.5 3 6-7.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    history: '<path d="M4.2 12a7.8 7.8 0 1 0 2.3-5.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M3.5 3.8v4h4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/><path d="M12 7.5v4.8l3 1.8" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    megaphone: '<path d="M4 9.5h3.5L17 4.5v15l-9.5-5H4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M7.5 14.5 9 20h2.5l-1-5M20 9.5v5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    gear: '<circle cx="12" cy="12" r="3.2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 2.5l1.6 2.3 2.7-.7.7 2.7 2.6 1-.6 2.7 2 1.9-2 1.9.6 2.7-2.6 1-.7 2.7-2.7-.7L12 21.5l-1.6-2.3-2.7.7-.7-2.7-2.6-1 .6-2.7-2-1.9 2-1.9-.6-2.7 2.6-1 .7-2.7 2.7.7z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/>',
    sortArrows: '<path d="M8 4v16M4.5 7.5 8 4l3.5 3.5M16 20V4M12.5 16.5 16 20l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    grid: '<rect x="4" y="4" width="6.5" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    listLines: '<path d="M4 6h16M4 12h16M4 18h16" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    timer: '<circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M12 9.5v4l2.5 1.5M9.5 2.5h5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    lyrics: '<path d="M4 5h11M4 10h11M4 15h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><circle cx="16.5" cy="17.5" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M19 17.5V9l2 1" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    airplay: '<path d="M6.5 17.5H4.5a1.5 1.5 0 0 1-1.5-1.5V5.5A1.5 1.5 0 0 1 4.5 4h15A1.5 1.5 0 0 1 21 5.5V16a1.5 1.5 0 0 1-1.5 1.5h-2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="M12 14.5 17 20.5H7z"/>',
    dl: '<circle cx="12" cy="12" r="10"/><path d="M12 6.5v9m0 0-3.6-3.6M12 15.5l3.6-3.6" fill="none" stroke="#000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
    dlOutline: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7v9.5m0 0-3.6-3.6M12 16.5l3.6-3.6" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>',
    addCircle: '<circle cx="12" cy="12" r="9.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M12 7.5v9M7.5 12h9" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>',
    addedCircle: '<circle cx="12" cy="12" r="10"/><path d="m7.3 12.3 3.2 3.2 6.2-6.6" fill="none" stroke="#000" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/>',
    userPlus: '<circle cx="10" cy="8" r="3.8" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M3 20c.7-3.5 3.5-5.5 7-5.5 1.4 0 2.7.3 3.8.9M18.5 13v7M15 16.5h7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    note: '<path d="M9 18V5.5l11-2V16" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><circle cx="6.5" cy="18" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="17.5" cy="16" r="2.5" fill="none" stroke="currentColor" stroke-width="1.7"/>',
    together: '<circle cx="8" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/><circle cx="16.5" cy="9" r="3" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M2.5 19c.5-3 2.7-4.7 5.5-4.7s5 1.7 5.5 4.7M12.5 15.3c1-.7 2.4-1 4-1 2.8 0 5 1.7 5.5 4.7" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    folderPlus: '<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4.6l2 2.2h8.4A1.5 1.5 0 0 1 21 8.7v9.8a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 18.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 10.5v6M9 13.5h6" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    chat: '<path d="M4 5.5h16v10.5H9l-5 4z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    compose: '<path d="M14 4H5.5A1.5 1.5 0 0 0 4 5.5v13A1.5 1.5 0 0 0 5.5 20h13a1.5 1.5 0 0 0 1.5-1.5V10" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m9.5 14.5.5-3L18.5 3l2.5 2.5-8.5 8.5z" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/>',
    explicit: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M9.5 7.5h5M9.5 12h4.5M9.5 16.5h5M9.5 7.5v9" stroke="#121212" stroke-width="2" stroke-linecap="round"/>',
    arrowUpLeft: '<path d="M17.5 17.5 6.5 6.5M6.5 14V6.5H14" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>',
    speed: '<path d="M4 15a8 8 0 1 1 16 0" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/><path d="m12 15 4-5" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>',
    radio: '<circle cx="12" cy="12" r="2.5"/><path d="M7.8 7.8a6 6 0 0 0 0 8.4M16.2 7.8a6 6 0 0 1 0 8.4M4.9 4.9a10 10 0 0 0 0 14.2M19.1 4.9a10 10 0 0 1 0 14.2" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    credits: '<rect x="4" y="3.5" width="16" height="17" rx="2" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M8 8h8M8 12h8M8 16h5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>',
    reshuffle: '<path d="M3 6.5h3.2c2 0 3.2 1 4.3 2.7l3 5.6c1 1.7 2.3 2.7 4.3 2.7H21M3 17.5h3.2c1.5 0 2.5-.6 3.4-1.6M14.4 8.1c.9-1 1.9-1.6 3.4-1.6H21" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/><path d="m18.5 3.8 2.7 2.7-2.7 2.7M18.5 14.8l2.7 2.7-2.7 2.7" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/><circle cx="12" cy="20.5" r="1.3"/>',
  });

  // ---------- small helpers ----------
  const cover = (src, cls = '', round = false) => UI.coverHtml(src, cls, round);
  const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const me = () => State.activeProfile() || { name: 'You', color: '#8b7bff' };
  const avatar = (size = 32) => UI.avatarHtml(me(), size);
  const trackCover = (t) => UI.coverSrc(t);
  const isVideo = (t) => t && t.kind === 'video';

  // dominant colour of a picture (cached), for headers, the mini player and the full-screen player
  const colorCache = new Map();
  function colorOf(src, fallback = '#535353') {
    if (!src || typeof src !== 'string') return Promise.resolve(fallback);
    if (colorCache.has(src)) return Promise.resolve(colorCache.get(src));
    return new Promise((resolve) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = c.height = 24;
          const g = c.getContext('2d'); g.drawImage(img, 0, 0, 24, 24);
          const d = g.getImageData(0, 0, 24, 24).data;
          let r = 0, gg = 0, b = 0, w = 0;
          for (let i = 0; i < d.length; i += 4) {
            const R = d[i], G = d[i + 1], B = d[i + 2];
            const mx = Math.max(R, G, B), mn = Math.min(R, G, B);
            const sat = mx ? (mx - mn) / mx : 0;
            const wt = 0.2 + sat * 2 + (mx > 40 && mx < 235 ? 0.5 : 0); // prefer colourful, mid-bright pixels
            r += R * wt; gg += G * wt; b += B * wt; w += wt;
          }
          r /= w; gg /= w; b /= w;
          // keep it dark enough for white text, but still clearly coloured
          const l = (Math.max(r, gg, b) + Math.min(r, gg, b)) / 2;
          const k = l > 120 ? 120 / l : l < 60 ? 70 / Math.max(l, 1) : 1;
          const out = `rgb(${Math.round(Math.min(255, r * k))}, ${Math.round(Math.min(255, gg * k))}, ${Math.round(Math.min(255, b * k))})`;
          colorCache.set(src, out);
          resolve(out);
        } catch { resolve(fallback); }
      };
      img.onerror = () => resolve(fallback);
      img.src = src;
    });
  }
  const firstSrc = (c) => (c && typeof c === 'object' && c.mosaic ? c.mosaic[0] : c);

  // ---------- bottom sheets (menus, create, pickers) ----------
  let sheetEl = null;
  function closeSheet() {
    if (!sheetEl) return;
    const el = sheetEl; sheetEl = null;
    el.classList.remove('open');
    setTimeout(() => el.remove(), 260);
    body.classList.remove('sp-sheet-open');
  }
  // items: [{ icon, label, sub, action, danger, on, html }] ; opts: { head (html), title, cls, closeBtn }
  function sheet(items, opts = {}) {
    closeSheet();
    UI.closeMenu && UI.closeMenu();
    const el = html(`<div class="sp-sheet ${opts.cls || ''}">
      <div class="sp-sheet-dim"></div>
      <div class="sp-sheet-card">
        <div class="sp-sheet-grip"></div>
        ${opts.head ? `<div class="sp-sheet-head">${opts.head}</div>` : ''}
        ${opts.title ? `<div class="sp-sheet-title">${esc(opts.title)}</div>` : ''}
        <div class="sp-sheet-items"></div>
      </div>
      ${opts.closeBtn ? `<button class="sp-sheet-x">${icon('close', 26)}</button>` : ''}
    </div>`);
    const list = $('.sp-sheet-items', el);
    for (const it of items.filter(Boolean)) {
      if (it.divider) { list.appendChild(html('<div class="sp-sheet-div"></div>')); continue; }
      const row = html(`<button class="sp-sheet-item ${it.danger ? 'danger' : ''} ${it.on ? 'on' : ''} ${it.sub ? 'two' : ''}">
        <span class="sp-si-ic ${it.round ? 'round' : ''}">${it.iconHtml || icon(it.icon || 'dots', it.round ? 22 : 24)}</span>
        <span class="sp-si-text"><b>${esc(it.label)}</b>${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</span>
        ${it.on ? `<span class="sp-si-on">${icon('check', 18)}</span>` : ''}
      </button>`);
      row.onclick = () => { haptic('select'); if (!it.keepOpen) closeSheet(); setTimeout(() => it.action && it.action(), it.keepOpen ? 0 : 120); };
      list.appendChild(row);
    }
    $('.sp-sheet-dim', el).onclick = closeSheet;
    if ($('.sp-sheet-x', el)) $('.sp-sheet-x', el).onclick = closeSheet;
    // drag the card down to close
    const card = $('.sp-sheet-card', el);
    let y0 = null, dy = 0;
    card.addEventListener('touchstart', (e) => { if (card.scrollTop <= 0) { y0 = e.touches[0].clientY; dy = 0; } }, { passive: true });
    card.addEventListener('touchmove', (e) => { if (y0 === null) return; dy = Math.max(0, e.touches[0].clientY - y0); if (dy > 0) { card.style.transition = 'none'; card.style.transform = `translate3d(0,${dy}px,0)`; } }, { passive: true });
    const release = () => { if (y0 === null) return; card.style.transition = ''; card.style.transform = ''; if (dy > 110) closeSheet(); y0 = null; dy = 0; };
    card.addEventListener('touchend', release, { passive: true });
    card.addEventListener('touchcancel', release, { passive: true });
    document.body.appendChild(el);
    sheetEl = el;
    body.classList.add('sp-sheet-open');
    requestAnimationFrame(() => el.classList.add('open'));
    return el;
  }

  // the song menu (long press or "…" on any song)
  function trackSheet(t, ctx = {}) {
    if (!t) return;
    haptic('medium');
    const liked = State.isLiked(t.id);
    const album = t.album && !/^(Downloads|Spotify downloads|Youtube|Soundcloud|Generic)$/i.test(t.album) ? t.album : null;
    sheet([
      { icon: 'addCircle', label: 'Add to playlist', action: () => playlistPicker([t.id]) },
      { iconHtml: liked ? `<span class="sp-green">${icon('addedCircle', 24)}</span>` : icon('addCircle', 24), label: liked ? 'Remove from Favorites' : 'Add to Favorites', action: () => { const v = State.toggleLike(t.id); UI.toast(v ? 'Added to Favorites' : 'Removed from Favorites'); } },
      ctx.playlistId ? { icon: 'trash', label: 'Remove from this playlist', action: () => State.removeFromPlaylist(ctx.playlistId, t.id) } : null,
      { icon: 'queue', label: 'Add to queue', action: () => { Player.addToQueue([t.id]); UI.toast('Added to queue'); } },
      { icon: 'radio', label: 'Go to song radio', action: () => SpotViews.playRadio(t.artist, t.id) },
      t.artist && t.artist !== 'Unknown artist' ? { icon: 'user', label: 'Go to artist', action: () => App.go('collection', 'artist:' + t.artist) } : null,
      album ? { icon: 'note', label: 'Go to album', action: () => App.go('collection', 'album:' + t.artist + '\u0001' + album) } : null,
      { icon: 'share', label: 'Share', action: () => share(t) },
      { icon: 'credits', label: 'View song credits', action: () => SpotPlayer.credits(t) },
      { icon: 'edit', label: 'Edit details', action: () => UI.editTrackModal(t) },
      State.profiles().length > 1 ? { icon: 'transfer', label: 'Send to another profile', action: () => Views.transfer.open([t.id]) } : null,
      { icon: 'close', label: 'Remove from library', action: () => { State.removeTracks([t.id]); UI.toast('Removed from library'); } },
      { icon: 'trash', label: 'Delete from this iPhone', danger: true, action: async () => {
        if (!(await native.dialog.confirm({ message: `Delete "${t.title}"?`, detail: 'The file is removed from your iPhone.', ok: 'Delete' }))) return;
        await native.library.deleteFile(t.path); State.removeTracks([t.id]); UI.toast('Deleted');
      } },
    ], { head: `<div class="sp-sh-track">${cover(trackCover(t), 'sp-sh-cover')}<div><b>${esc(t.title)}</b><span>${esc(t.artist)}${album ? ' • ' + esc(album) : ''}</span></div></div>` });
  }

  function playlistPicker(ids) {
    const pls = State.playlists();
    sheet([
      { icon: 'plus', label: 'New playlist', round: true, action: () => SpotViews.createPlaylist({ trackIds: ids, open: false }) },
      ...pls.map((p) => ({ iconHtml: cover(State.playlistCover(p), 'sp-si-cover'), label: p.name, sub: plural(p.items.length, 'song'), action: () => { const n = State.addToPlaylist(p.id, ids); UI.toast(n ? `Added to ${p.name}` : `Already in ${p.name}`); } })),
    ], { title: 'Add to playlist', cls: 'tall' });
  }

  async function share(t) {
    const text = t.url ? `${t.title} by ${t.artist}\n${t.url}` : `${t.title} by ${t.artist} (on Aurora)`;
    try {
      if (navigator.share) { await navigator.share({ title: t.title, text, url: t.url || undefined }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(text); UI.toast('Copied to clipboard'); } catch { UI.toast(text, 5000); }
  }

  // ---------- Create (+ tab) ----------
  function createSheet() {
    haptic('light');
    sheet([
      { icon: 'note', round: true, label: 'Playlist', sub: 'Name it, then add your downloaded songs', action: () => SpotViews.createPlaylist() },
      { icon: 'identify', round: true, label: 'Identify a song', sub: "Hear something? Find out what it is and download it", action: () => App.go('identify') },
      { icon: 'together', round: true, label: 'Start a Jam', sub: 'Listen and add songs together, from anywhere', action: () => App.go('together') },
      { icon: 'download', round: true, label: 'Download', sub: 'Paste a link, or search songs, albums and artists', action: () => App.go('downloader') },
      { icon: 'folderPlus', round: true, label: 'Add from Files', sub: 'Import music and videos from your iPhone', action: () => App.importFiles() },
    ], { cls: 'create', closeBtn: true });
  }

  // ---------- side menu (tap your avatar) ----------
  function buildDrawer(show) {
    closeSheet();
    let d = $('#sp-drawer');
    if (!d) { d = html('<aside id="sp-drawer" class="sp-drawer"></aside>'); document.body.appendChild(d); }
    const p = me();
    const friends = Friends.friends();
    const fr = friends.slice(0, 12).map((f) => {
      const s = Friends.statusOf(f.code);
      const name = f.nickname || s.name || f.code;
      const on = s.status && !['offline', 'unknown'].includes(s.status);
      const now = s.track ? `${s.track.title}` : on ? 'Online' : 'Offline';
      return `<button class="sp-dr-friend" data-code="${esc(f.code)}"><span class="sp-dr-fav" style="background:${esc(s.color || colorFor(name))}">${s.avatar ? `<img src="${esc(s.avatar)}" />` : esc(name[0] || '?')}${on ? '<i></i>' : ''}</span><b>${esc(name)}</b><small>${esc(now)}</small></button>`;
    }).join('');
    const upd = (typeof Updates !== 'undefined' && Updates.state && ['available', 'ready'].includes(Updates.state.phase));
    d.innerHTML = `
      <div class="sp-dr-scroll">
        <div class="sp-dr-card">
          <button class="sp-dr-me">${avatar(52)}<div><b>${esc(p.name)}</b><span>View profile</span></div></button>
          <button class="sp-dr-add"><span class="sp-dr-plus">${icon('plus', 20)}</span><div><b>Add profile</b><span>Add a profile for someone else</span></div></button>
        </div>
        <div class="sp-dr-h">Your music</div>
        <button class="sp-dr-item" data-a="wrapped">${icon('sparkle', 24)}<span>Aurora Wrapped</span><em>New</em></button>
        <button class="sp-dr-item" data-a="stats">${icon('stats', 24)}<span>Listening stats</span></button>
        <button class="sp-dr-item" data-a="recents">${icon('history', 24)}<span>Recents</span></button>
        <button class="sp-dr-item" data-a="updates">${icon('megaphone', 24)}<span>Your Updates</span>${upd ? '<i class="sp-dot"></i>' : ''}</button>
        <div class="sp-dr-h">Get music</div>
        <button class="sp-dr-item" data-a="downloader">${icon('download', 24)}<span>Download songs & videos</span></button>
        <button class="sp-dr-item" data-a="identify">${icon('identify', 24)}<span>Identify a song</span></button>
        <div class="sp-dr-h">Make it yours</div>
        <button class="sp-dr-item" data-a="store">${icon('bag', 24)}<span>Store</span><em>Icons, themes</em></button>
        <button class="sp-dr-item" data-a="personalize">${icon('sparkle', 24)}<span>Personalize</span></button>
        <button class="sp-dr-item" data-a="sound">${icon('volHigh', 24)}<span>Sound & Equalizer</span></button>
        <button class="sp-dr-item" data-a="dj">${icon('mic', 24)}<span>AI DJ</span>${typeof DJ !== 'undefined' && State.settings().djOn ? '<em>On</em>' : ''}</button>
        <button class="sp-dr-item" data-a="connect">${icon('link', 24)}<span>Connected apps</span><em>Last.fm, stats.fm</em></button>
        <div class="sp-dr-h">Account</div>
        <button class="sp-dr-item" data-a="account">${icon('cloud', 24)}<span>Aurora Account</span>${typeof Account !== 'undefined' && Account.signedIn() ? '<em>Synced</em>' : ''}</button>
        <button class="sp-dr-item sg-dr" data-a="signing" data-signing="drawer" hidden>${icon('clock', 24)}<span>App expires in</span><em data-signing-time="short"></em></button>
        <button class="sp-dr-item" data-a="settings">${icon('gear', 24)}<span>Settings and privacy</span></button>
        <div class="sp-dr-friends">
          <button class="sp-dr-friend act" data-a="friends"><span class="sp-dr-fav me">${avatar(56)}</span><b>Activity</b><small>${Friends.sharing() ? 'On' : 'Turn on'}</small></button>
          ${fr}
          <button class="sp-dr-friend" data-a="addfriend"><span class="sp-dr-fav add">${icon('plus', 26)}</span><b>Invite friends</b><small>&nbsp;</small></button>
        </div>
        <button class="sp-dr-msg" data-a="friends"><div><b>Friends ${icon('chevronRight', 18)}</b><span>See what your friends are playing and share your music with them.</span></div><span class="sp-dr-compose">${icon('compose', 24)}</span></button>
        <button class="sp-dr-new" data-a="together"><span class="sp-dr-plus">${icon('together', 22)}</span><span>Start a Jam</span></button>
      </div>`;
    const go = (fn) => { closeDrawer(); setTimeout(fn, 180); };
    $('.sp-dr-me', d).onclick = () => go(() => App.go('profile'));
    $('.sp-dr-add', d).onclick = () => go(() => App.showProfilePicker());
    $$('[data-a]', d).forEach((b) => b.onclick = () => go(() => ({
      identify: () => App.go('identify'), stats: () => App.go('spstats'), recents: () => App.go('sprecents'), updates: () => SpotViews.updates(),
      account: () => App.go('account'), settings: () => App.go('settings'), friends: () => App.go('friends'),
      addfriend: () => App.go('friends'), together: () => App.go('together'), signing: () => Signing.sheet(), personalize: () => App.go('personalize'),
      downloader: () => App.go('downloader'), wrapped: () => App.go('wrapped'), store: () => App.go('store'), sound: () => App.go('sound'), dj: () => App.go('djpage'), connect: () => App.go('connectpage'),
    })[b.dataset.a]()));
    $$('.sp-dr-friend[data-code]', d).forEach((b) => b.onclick = () => go(() => App.go('friendlib', b.dataset.code)));
    if (typeof Signing !== 'undefined') Signing.paint();
    if (show) { S.drawer = true; body.classList.add('sp-drawer-open'); haptic('light'); }
    return d;
  }
  function openDrawer() { buildDrawer(true); }
  function closeDrawer() { S.drawer = false; body.classList.remove('sp-drawer-open'); }

  // ---------- tab bar ----------
  const ROOT_VIEWS = ['home', 'search', 'yourlib', 'store'];
  const TABS = [
    ['home', 'homeOutline', 'homeSolid', 'Home'],
    ['search', 'search', 'searchSolid', 'Search'],
    ['yourlib', 'libOutline', 'libSolid', 'Your Library'],
    ['store', 'bag', 'bag', 'Store'],
    ['create', 'plusBig', 'plusBig', 'Create'],
  ];
  let lastTab = 'home';
  function tabOf(view) {
    if (['home', 'search', 'yourlib', 'store'].includes(view)) return view;
    if (['discover'].includes(view)) return 'search';
    if (['collection', 'spstats', 'sprecents', 'ytm', 'wrapped', 'sound', 'djpage', 'connectpage', 'personalize'].includes(view)) return lastTab;
    return lastTab;
  }
  function renderTabs() {
    let bar = $('#sp-tabs');
    if (!bar) { bar = html('<nav id="sp-tabs" class="sp-tabs"></nav>'); $('#app').appendChild(bar); }
    const cur = tabOf(App.current && App.current.view);
    lastTab = cur === 'create' ? lastTab : cur;
    bar.innerHTML = TABS.map(([t, ic, icOn, label]) => `<button class="sp-tab ${t === cur ? 'on' : ''}" data-t="${t}">${icon(t === cur ? icOn : ic, 26)}<span>${label}</span></button>`).join('');
    $$('.sp-tab', bar).forEach((b) => b.onclick = () => {
      const t = b.dataset.t;
      haptic('select');
      if (t === 'create') return createSheet();
      if (App.current && App.current.view === t) { $('#main-scroll').scrollTo({ top: 0, behavior: 'smooth' }); if (t === 'search') SpotViews.focusSearch(); return; }
      App.go(t);
    });
  }

  // a back button on every page that isn't a tab's first page
  function renderBack() {
    let b = $('#sp-back');
    if (!b) {
      b = html(`<button id="sp-back" class="sp-back">${icon('chevronLeft', 26)}</button>`);
      b.onclick = () => { haptic('select'); App.back(); };
      $('#main').appendChild(b);
    }
    const v = App.current && App.current.view;
    b.hidden = !v || ROOT_VIEWS.includes(v);
    body.classList.toggle('sp-has-back', !b.hidden);
    body.dataset.spView = v || '';
  }

  // ---------- smooth page changes and finger-following swipes ----------
  const reduceMotion = () => { try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };
  // the new page eases in: forward slides in from the right, back from the left, tabs just fade
  function animateIn(kind) {
    if (reduceMotion()) return;
    const v = $('#view');
    if (!v) return;
    v.classList.remove('nav-fwd', 'nav-back', 'nav-tab');
    void v.offsetWidth;
    v.classList.add('nav-' + kind);
  }

  function installGestures() {
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    let g = null;
    const W = () => window.innerWidth || 390;
    const drawerW = () => Math.round(W() * 0.84);

    const paintDrawer = (p) => {
      const d = $('#sp-drawer'), sh = $('#sp-shade'), app = $('.app');
      if (app) app.style.transform = `translate3d(${p * drawerW()}px,0,0)`;
      if (d) d.style.transform = `translate3d(${(p - 1) * 100}%,0,0)`;
      if (sh) { sh.style.opacity = String(p); sh.style.transform = `translate3d(${p * drawerW()}px,0,0)`; }
    };
    const clearDrawer = () => {
      const d = $('#sp-drawer'), sh = $('#sp-shade'), app = $('.app');
      [app, d, sh].forEach((el) => { if (el) { el.style.transform = ''; el.style.opacity = ''; } });
    };
    const mainEl = () => $('#main');
    const paintBack = (x) => {
      const m = mainEl(); if (!m) return;
      m.style.transform = `translate3d(${x}px,0,0)`;
      m.style.boxShadow = '-10px 0 30px rgba(0,0,0,' + (0.45 * (1 - clamp(x / W(), 0, 1))).toFixed(3) + ')';
    };
    const clearBack = () => {
      const m = mainEl(); if (!m) return;
      m.style.transition = ''; m.style.transform = ''; m.style.opacity = ''; m.style.boxShadow = '';
    };

    document.addEventListener('touchstart', (e) => {
      g = null;
      if (e.touches.length !== 1 || body.classList.contains('sp-np-open') || body.classList.contains('sp-sheet-open')) return;
      const t = e.touches[0];
      const view = App.current && App.current.view;
      const back = $('#sp-back');
      let kind = null;
      if (S.drawer) kind = 'close';
      else if (t.clientX < 24 && ROOT_VIEWS.includes(view)) kind = 'open';
      else if (t.clientX < 24 && view && back && !back.hidden) kind = 'back';
      if (kind) g = { kind, x0: t.clientX, y0: t.clientY, lastX: t.clientX, lastT: performance.now(), vx: 0, locked: false, p: kind === 'close' ? 1 : 0, x: 0, busy: false };
    }, { passive: true, capture: true });

    document.addEventListener('touchmove', (e) => {
      if (!g || g.busy) return;
      const t = e.touches[0];
      const dx = t.clientX - g.x0, dy = t.clientY - g.y0;
      if (!g.locked) {
        if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
        const wrongWay = g.kind === 'close' ? dx > 0 : dx < 0;
        if (Math.abs(dy) > Math.abs(dx) || wrongWay) { g = null; return; }
        g.locked = true;
        body.classList.add('sp-dragging');
        if (g.kind === 'open') buildDrawer(false);
      }
      if (e.cancelable) e.preventDefault();
      const now = performance.now();
      const dt = Math.max(1, now - g.lastT);
      g.vx = 0.8 * g.vx + 0.2 * ((t.clientX - g.lastX) / dt);
      g.lastX = t.clientX; g.lastT = now;
      if (g.kind === 'back') { g.x = clamp(dx, 0, W()); paintBack(g.x); }
      else { g.p = clamp((g.kind === 'close' ? 1 : 0) + dx / drawerW(), 0, 1); paintDrawer(g.p); }
    }, { passive: false, capture: true });

    const finish = (cancelled) => {
      if (!g || !g.locked) { g = null; return; }
      const gg = g;
      body.classList.remove('sp-dragging');
      if (gg.kind === 'back') {
        const go = !cancelled && (gg.x > W() * 0.33 || gg.vx > 0.35) && gg.vx > -0.25;
        gg.busy = true;
        const m = mainEl();
        if (go && m) {
          haptic('light');
          m.style.transition = 'transform .2s cubic-bezier(.3,.7,.3,1), opacity .2s ease-out';
          m.style.transform = `translate3d(${Math.round(W() * 0.35)}px,0,0)`;
          m.style.opacity = '0';
          setTimeout(() => { clearBack(); App.back(); g = null; }, 200);
        } else if (m) {
          m.style.transition = 'transform .25s cubic-bezier(.2,.8,.2,1), box-shadow .25s';
          m.style.transform = 'translate3d(0,0,0)';
          m.style.boxShadow = '';
          setTimeout(() => { clearBack(); g = null; }, 260);
        } else g = null;
        return;
      }
      const open = cancelled ? gg.kind === 'close' : gg.vx > 0.25 ? true : gg.vx < -0.25 ? false : gg.p > 0.5;
      // clearing the finger-driven values while the class changes lets the stylesheet animate the rest of the way
      clearDrawer();
      if (open) { S.drawer = true; body.classList.add('sp-drawer-open'); if (gg.kind === 'open') haptic('light'); }
      else { S.drawer = false; body.classList.remove('sp-drawer-open'); }
      g = null;
    };
    document.addEventListener('touchend', () => finish(false), { passive: true, capture: true });
    document.addEventListener('touchcancel', () => finish(true), { passive: true, capture: true });
  }

  // ---------- turn it on ----------
  function setup() {
    S.active = true;
    body.classList.add('spot');
    SpotViews.install();
    if (typeof SpotDL !== 'undefined') SpotDL.install();
    if (typeof Signing !== 'undefined') Signing.install();
    if (typeof Device !== 'undefined') Device.install();
    if (typeof Personalize !== 'undefined') Personalize.install();
    if (typeof StoreX !== 'undefined') StoreX.install();
    if (typeof YtmPages !== 'undefined') YtmPages.install();
    if (typeof Sound !== 'undefined') Sound.install();
    if (typeof Wrapped !== 'undefined') Wrapped.install();
    if (typeof DJ !== 'undefined') DJ.install();
    if (typeof Connect !== 'undefined') Connect.install();
    if (typeof SpotJam !== 'undefined') SpotJam.install();
    // the classic layer's tab bar, Library sheet and top bar are replaced
    body.classList.remove('show-lib');
    const go = App.go;
    App.go = (view, ...rest) => {
      closeSheet(); closeDrawer();
      if (view === 'library') view = 'yourlib';
      if (view === 'profile' && rest[0] && rest[0] !== State.S.profiles.activeId) { /* other profiles: classic page */ }
      const before = App.current;
      const r = go(view, ...rest);
      renderTabs(); renderBack();
      const now = App.current;
      if (before && now && (before.view !== now.view || before.param !== now.param)) {
        animateIn(ROOT_VIEWS.includes(before.view) && ROOT_VIEWS.includes(now.view) ? 'tab' : 'fwd');
      }
      return r;
    };
    const back = App.back;
    App.back = () => { closeSheet(); closeDrawer(); back(); renderTabs(); renderBack(); animateIn('back'); };
    // every "new playlist" button: name it, then add songs
    App.newPlaylist = () => SpotViews.createPlaylist();
    // song menus become bottom sheets
    UI.trackMenu = (t, _x, _y, ctx) => trackSheet(t, ctx || {});
    installGestures();
    const shade = html('<div id="sp-shade" class="sp-shade"></div>');
    shade.onclick = closeDrawer;
    document.body.appendChild(shade);
    State.on('profile', () => { renderTabs(); });
    renderTabs();
    renderBack();
    SpotPlayer.setup();
    App.render(true);
  }

  return {
    get active() { return S.active; }, setup, sheet, closeSheet, trackSheet, playlistPicker, share, createSheet,
    openDrawer, closeDrawer, renderTabs, renderBack, colorOf, firstSrc, cover, plural, avatar, me, haptic, isVideo,
    openSearch: (q) => { App.go('search'); setTimeout(() => SpotViews.focusSearch(q), 50); },
    openPlayer: () => SpotPlayer.open(),
  };
})();

// switch on after the app (and the classic phone layer) has started
(function () {
  const boot = App.boot;
  App.boot = async () => {
    await boot();
    if ((State.settings().iosLayout || 'standard') === 'classic') return;
    try { SpotUI.setup(); } catch (e) { console.error('phone layout failed', e); }
  };
})();
