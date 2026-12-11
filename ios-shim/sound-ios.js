// Aurora for iPhone: Sound & Equalizer. A 10-band equalizer with presets, preamp, bass/treble boost,
// balance, mono, a volume leveler and playback speed. The audio is processed natively (SoundFX.swift),
// so it works with the screen locked and through AirPods.
const Sound = (() => {
  const Cap = window.Capacitor || {};
  const plug = Cap.registerPlugin ? Cap.registerPlugin('AuroraAudio') : null;
  const BANDS = ['32', '64', '125', '250', '500', '1k', '2k', '4k', '8k', '16k'];
  const PRESETS = {
    Flat: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], 'Bass Booster': [6, 5, 4, 2, 0, 0, 0, 0, 0, 0], 'Bass Reducer': [-5, -4, -3, -1, 0, 0, 0, 0, 0, 0],
    'Treble Booster': [0, 0, 0, 0, 0, 1, 3, 5, 6, 6], 'Treble Reducer': [0, 0, 0, 0, 0, -1, -3, -4, -5, -6], Acoustic: [4, 4, 3, 1, 2, 2, 3, 4, 3, 2],
    Classical: [4, 3, 3, 2, -1, -1, 0, 2, 3, 4], Dance: [6, 5, 3, 0, 1, 3, 4, 4, 3, 0], 'Deep House': [6, 5, 3, 1, 0, -1, 0, 1, 2, 1], Electronic: [5, 4, 1, -1, -2, 1, 1, 3, 4, 5],
    'Hip-Hop': [5, 5, 2, 3, -1, -1, 2, 0, 2, 3], Jazz: [3, 2, 1, 2, -2, -2, 0, 1, 2, 3], Latin: [3, 1, 0, 0, -2, -2, -2, 0, 3, 4], Loudness: [6, 4, 0, 0, -1, 0, -1, 0, 4, 2],
    Lounge: [-3, -1, 1, 2, 4, 2, 0, -1, 2, 1], Piano: [2, 1, 0, 2, 3, 1, 3, 4, 2, 3], Pop: [-1, 2, 4, 5, 3, 0, -1, -2, -2, -2], 'R&B': [3, 7, 6, 2, -2, -1, 2, 2, 3, 3],
    Rock: [5, 4, 2, 1, -1, -1, 1, 3, 4, 5], 'Small Speakers': [5, 4, 3, 2, 1, 0, -1, -2, -3, -4], 'Spoken Word': [-4, -2, 0, 1, 3, 5, 5, 4, 2, 0], 'Vocal Booster': [-2, -3, -3, 1, 4, 4, 3, 1, 0, -2],
    Night: [-4, -2, 0, 1, 2, 2, 1, 0, -2, -4],
  };
  const DEF = { on: false, preset: 'Flat', gains: PRESETS.Flat.slice(), preamp: 0, mono: false, balance: 0, limiter: false };
  const cfg = () => Object.assign({}, DEF, State.settings().sound || {}, { gains: (State.settings().sound || {}).gains || DEF.gains.slice() });
  const media = () => document.getElementById('media');
  let timer = null;
  function save(patch) {
    State.setSetting('sound', { ...cfg(), ...patch });
    clearTimeout(timer);
    timer = setTimeout(push, 25);
  }

  // ---- videos play in the web player, so they get the same settings through the Web Audio API ----
  const FREQS = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const Web = { ctx: null, filters: [], pre: null, pan: null, comp: null, mono: null, failed: false };
  const isVideoNow = () => { try { const t = Player.current; return !!(t && /\.(mp4|m4v|mov|webm)([?#]|$)/i.test(String(t.path || ''))); } catch { return false; } };
  const wantsFx = (c) => c.on && c.gains.some((g) => g) || !!c.preamp || c.mono || !!c.balance || c.limiter;
  function ensureWeb() {
    if (Web.ctx) return true;
    if (Web.failed) return false;
    const AC = window.AudioContext || window.webkitAudioContext;
    const m = media();
    if (!AC || !m) return false;
    try {
      const ctx = new AC();
      const src = ctx.createMediaElementSource(m);
      let last = src;
      Web.filters = FREQS.map((f) => { const b = ctx.createBiquadFilter(); b.type = 'peaking'; b.frequency.value = f; b.Q.value = 1.41; b.gain.value = 0; last.connect(b); last = b; return b; });
      Web.pre = ctx.createGain(); last.connect(Web.pre); last = Web.pre;
      Web.mono = ctx.createGain(); last.connect(Web.mono); last = Web.mono;
      if (ctx.createStereoPanner) { Web.pan = ctx.createStereoPanner(); last.connect(Web.pan); last = Web.pan; }
      Web.comp = ctx.createDynamicsCompressor(); last.connect(Web.comp);
      Web.comp.connect(ctx.destination);
      Web.ctx = ctx;
      return true;
    } catch (e) { Web.failed = true; console.warn('Sound (web)', e); return false; }
  }
  function applyWeb() {
    if (!Web.ctx) return;
    const c = cfg();
    Web.filters.forEach((f, i) => { f.gain.value = c.on ? (c.gains[i] || 0) : 0; });
    Web.pre.gain.value = Math.pow(10, (c.preamp || 0) / 20);
    if (Web.pan) Web.pan.pan.value = Math.max(-1, Math.min(1, c.balance || 0));
    Web.mono.channelCountMode = c.mono ? 'explicit' : 'max';
    Web.mono.channelCount = c.mono ? 1 : 2;
    Web.comp.threshold.value = c.limiter ? -8 : 0;
    Web.comp.ratio.value = c.limiter ? 12 : 1;
    Web.comp.knee.value = c.limiter ? 6 : 0;
  }
  function webCheck() {
    const m = media(); if (!m) return;
    if (isVideoNow() && wantsFx(cfg())) { if (ensureWeb()) applyWeb(); }
    if (Web.ctx && Web.ctx.state !== 'running') { try { Web.ctx.resume(); } catch {} }
  }
  function watchMedia() {
    const m = media(); if (!m) return;
    ['play', 'playing', 'loadeddata'].forEach((ev) => m.addEventListener(ev, webCheck));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) webCheck(); });
  }
  function push() {
    const c = cfg();
    webCheck(); applyWeb();
    if (plug && plug.setSound) plug.setSound({ on: c.on, gains: c.gains, preamp: c.preamp, mono: c.mono, balance: c.balance, limiter: c.limiter }).catch(() => {});
  }
  const matchPreset = (g) => Object.keys(PRESETS).find((k) => PRESETS[k].every((v, i) => v === g[i])) || 'Custom';

  const view = {
    live: false,
    render(root) {
      const c = cfg();
      const el = html(`<div class="snd">
        <div class="sp-page-head"><h1>Sound</h1><span>Equalizer and playback</span></div>
        <label class="pz-row snd-master"><span><b>Equalizer</b><small>Shape how your music sounds. Works in the background and with AirPods.</small></span><input type="checkbox" class="toggle" ${c.on ? 'checked' : ''} /></label>
        <div class="snd-status"><i></i><span>Checking…</span></div>
        <div class="snd-eq">
          <div class="snd-curve"><svg viewBox="0 0 300 60" preserveAspectRatio="none"><path class="fill" d=""/><path class="line" d=""/></svg><i class="zero"></i></div>
          <div class="snd-cols"></div>
          <div class="snd-hz"></div>
        </div>
        <h2 class="sp-h2">Presets</h2>
        <div class="snd-presets"></div>
        <h2 class="sp-h2">Quick boosts</h2>
        <div class="pz-list snd-boost"></div>
        <h2 class="sp-h2">Volume</h2>
        <div class="pz-list snd-vol"></div>
        <h2 class="sp-h2">Playback</h2>
        <div class="pz-list snd-play"></div>
        <button class="pz-reset snd-reset">Reset sound settings</button>
      </div>`);
      root.appendChild(el);
      const eq = $('.snd-eq', el);
      const cols = $('.snd-cols', el), hz = $('.snd-hz', el), presets = $('.snd-presets', el);
      const dim = () => eq.classList.toggle('off', !cfg().on);
      dim();
      const stEl = $('.snd-status', el); let lastFrames = -1;
      const poll = async () => {
        if (!el.isConnected) return;
        let txt = '', cls = '';
        try {
          const st = plug && plug.soundStatus ? await plug.soundStatus() : null;
          const c2 = cfg();
          if (!st) { txt = 'Update Aurora to see live equalizer status.'; cls = 'warn'; }
          else if (isVideoNow()) { txt = 'Videos play in the web player. The equalizer is applied there too.'; cls = Web.ctx && Web.ctx.state === 'running' ? 'ok' : ''; }
          else if (!wantsFx(c2)) { txt = 'Equalizer is off or flat. Turn it on and move a band.'; }
          else if (st.frames > lastFrames && lastFrames >= 0) { txt = 'Live: your music is being shaped' + (st.format ? ' (' + st.format + ')' : '') + '.'; cls = 'ok'; }
          else if (st.attached > 0) { txt = 'Ready. Play a song and it will be shaped as it plays.'; }
          else if (st.failed > 0) { txt = 'Could not hook into this song\'s audio. Try another song.'; cls = 'warn'; }
          else { txt = 'Play a song to start the equalizer.'; }
          lastFrames = st ? st.frames : -1;
        } catch { txt = 'Equalizer status unavailable.'; }
        stEl.className = 'snd-status ' + cls; $('span', stEl).textContent = txt;
        setTimeout(poll, 1200);
      };
      poll();
      $('.snd-master input', el).onchange = (e) => { SpotUI.haptic('select'); save({ on: e.target.checked }); dim(); };

      const curve = () => {
        const g = cfg().gains, pts = g.map((v, i) => [10 + i * (280 / 9), 30 - (v / 12) * 26]);
        const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
        $('.line', el).setAttribute('d', d); $('.fill', el).setAttribute('d', d + ' L290 30 L10 30 Z');
      };
      const paintPresets = () => { const cur = matchPreset(cfg().gains); $$('.snd-presets .chip', el).forEach((b) => b.classList.toggle('active', b.dataset.p === cur)); };
      const paintCols = () => { const g = cfg().gains; $$('.snd-col', cols).forEach((col, i) => { col.style.setProperty('--v', g[i]); $('.snd-db', col).textContent = (g[i] > 0 ? '+' : '') + g[i]; }); curve(); paintPresets(); };
      BANDS.forEach((name, i) => {
        const col = html(`<div class="snd-col"><span class="snd-db">0</span><div class="snd-track"><i class="snd-fill"></i><b class="snd-knob"></b></div></div>`);
        const track = $('.snd-track', col);
        const set = (ev) => {
          const r = track.getBoundingClientRect();
          let v = Math.round((0.5 - (ev.clientY - r.top) / r.height) * 24);
          v = Math.max(-12, Math.min(12, v));
          const g = cfg().gains.slice();
          if (g[i] !== v) { g[i] = v; SpotUI.haptic('select'); save({ gains: g, preset: 'Custom', on: true }); $('.snd-master input', el).checked = true; dim(); paintCols(); }
        };
        track.addEventListener('pointerdown', (ev) => { track.setPointerCapture(ev.pointerId); set(ev); });
        track.addEventListener('pointermove', (ev) => { if (track.hasPointerCapture(ev.pointerId)) { ev.preventDefault(); set(ev); } });
        col.addEventListener('touchmove', (ev) => ev.preventDefault(), { passive: false });
        cols.appendChild(col);
        hz.appendChild(html(`<span>${name}</span>`));
      });
      Object.keys(PRESETS).forEach((p) => {
        const b = html(`<button class="chip" data-p="${esc(p)}">${esc(p)}</button>`);
        b.onclick = () => { SpotUI.haptic('select'); save({ gains: PRESETS[p].slice(), preset: p, on: true }); $('.snd-master input', el).checked = true; dim(); paintCols(); };
        presets.appendChild(b);
      });
      paintCols();

      const row = (parent, name, sub, ctrl) => { const r = html(`<div class="pz-row snd-r"><span><b>${name}</b>${sub ? `<small>${sub}</small>` : ''}</span></div>`); r.appendChild(ctrl); parent.appendChild(r); return r; };
      const toggle = (key) => { const l = html(`<input type="checkbox" class="toggle" ${cfg()[key] ? 'checked' : ''} />`); l.onchange = () => { SpotUI.haptic('select'); save({ [key]: l.checked }); }; return l; };
      const range = (min, max, step, key, fmt) => {
        const w = html(`<div class="snd-range"><input type="range" min="${min}" max="${max}" step="${step}" value="${cfg()[key]}" /><em>${fmt(cfg()[key])}</em></div>`);
        $('input', w).oninput = (e) => { const v = parseFloat(e.target.value); $('em', w).textContent = fmt(v); save({ [key]: v }); };
        return w;
      };
      // quick boosts nudge the bands
      const boost = $('.snd-boost', el);
      [['Bass boost', 'Add weight to the low end', [4, 3, 2, 1, 0, 0, 0, 0, 0, 0]], ['Treble boost', 'Add sparkle to the highs', [0, 0, 0, 0, 0, 0, 1, 2, 3, 4]], ['Vocal clarity', 'Bring voices forward', [0, 0, -1, 0, 1, 2, 2, 1, 0, 0]]].forEach(([n, sub, add]) => {
        const b = html(`<button class="pz-row"><span><b>${n}</b><small>${sub}</small></span><i class="snd-plus">+</i></button>`);
        b.onclick = () => { const g = cfg().gains.map((v, i) => Math.max(-12, Math.min(12, v + add[i]))); SpotUI.haptic('medium'); save({ gains: g, preset: 'Custom', on: true }); $('.snd-master input', el).checked = true; dim(); paintCols(); UI.toast(`${n} added`); };
        boost.appendChild(b);
      });
      const vol = $('.snd-vol', el);
      row(vol, 'Preamp', 'Raise or lower everything before the equalizer', range(-12, 12, 1, 'preamp', (v) => (v > 0 ? '+' : '') + v + ' dB'));
      row(vol, 'Balance', 'Left and right speakers', range(-1, 1, 0.1, 'balance', (v) => (Math.abs(v) < 0.05 ? 'Center' : v < 0 ? 'L ' + Math.round(-v * 100) : 'R ' + Math.round(v * 100))));
      row(vol, 'Volume leveler', 'Softly limits loud peaks so boosted music doesn\'t distort', toggle('limiter'));
      row(vol, 'Mono audio', 'Play the same sound in both ears', toggle('mono'));
      const play = $('.snd-play', el);
      const speeds = html('<div class="ix-chips snd-speeds"></div>');
      [0.5, 0.75, 1, 1.25, 1.5, 2].forEach((s) => {
        const b = html(`<button class="chip ${(media() && media().playbackRate || 1) === s ? 'active' : ''}">${s}×</button>`);
        b.onclick = () => { try { media().playbackRate = s; } catch {} $$('.chip', speeds).forEach((x) => x.classList.toggle('active', x === b)); };
        speeds.appendChild(b);
      });
      row(play, 'Playback speed', 'Songs and videos', speeds);
      $('.snd-reset', el).onclick = () => { State.setSetting('sound', undefined); push(); try { media().playbackRate = 1; } catch {} UI.toast('Sound settings reset'); App.render(true); };
    },
  };

  function install() {
    Views.sound = view;
    watchMedia();
    push();
    // Settings gets an entry too
    const set = Views.settings;
    if (set && !set.__snd) {
      const r = set.render;
      Views.settings = Object.assign(Object.create(set), set, {
        __snd: true,
        render(root, ...a) {
          const out = r.call(this, root, ...a);
          const c = html(`<button class="pz-entry"><span class="pz-entry-ic">${icon('volHigh', 22)}</span><span><b>Sound & Equalizer</b><small>EQ presets, bass, balance, leveler</small></span>${icon('chevronRight', 18)}</button>`);
          c.onclick = () => App.go('sound');
          const pz = $('.pz-entry', root);
          pz ? pz.after(c) : root.prepend(c);
          return out;
        },
      });
    }
  }
  return { install, push, PRESETS };
})();
