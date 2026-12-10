// Aurora for iPhone: more for the Store. Adds an App Icon tab (change the icon on your Home Screen),
// a Colors tab (accent + background, with your own color picker), a Style tab (cover shapes, density,
// type, tab bar, mini-player, motion...), more themes and a lot more fonts. Everything is free.
const StoreX = (() => {
  const Cap = window.Capacitor || {};
  const plug = Cap.registerPlugin ? Cap.registerPlugin('AuroraAudio') : null;
  const S = () => State.settings();
  const SX_DEF = { cover: 'default', density: 'cozy', tabbar: 'labels', mini: 'solid', font: 'system', weight: 'normal', corners: 'normal', textSize: '100', bar: 'default', cards: 'normal', bgStyle: 'solid', dividers: false, grain: false, aurora: false, glowPlay: false, bigCovers: false, tint: false, vinyl: false, npGlow: false, shadow: false, outline: false, hideChips: false };
  const SX = () => Object.assign({}, SX_DEF, S().sx || {});
  const setSX = (k, v) => { State.setSetting('sx', { ...(S().sx || {}), [k]: v }); applySX(); };

  // ---- more themes ----
  const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)); const x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const rgba = (h, a) => { const n = parseInt(h.slice(1), 16); return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`; };
  const MORE_THEMES = [
    ['Tokyo Neon', 'Pink and cyan under a rainy city sky.', '#ff4fd8', '#33e1ff', '#07050f'], ['Forest Walk', 'Deep greens and soft moss.', '#6bd48a', '#c6f08a', '#050b07'],
    ['Desert Dusk', 'Burnt orange and sand at golden hour.', '#ff9d4d', '#ffd08a', '#100905'], ['Blueberry', 'Juicy indigo with a pop of berry.', '#7a8cff', '#ff7ac8', '#080a18'],
    ['Cherry Cola', 'Fizzy red on dark chocolate.', '#ff4d5e', '#ff9a6b', '#0f0506'], ['Glacier', 'Ice blue and white, crisp and bright.', '#9fe3ff', '#e6f7ff', '#050b10'],
    ['Lavender Night', 'Soft violet, easy on the eyes.', '#c3a6ff', '#8fb4ff', '#0b0912'], ['Gold Rush', 'Black and gold, luxe.', '#f5c451', '#ffe39a', '#0a0803'],
    ['Mint Chip', 'Fresh mint with chocolate.', '#5ef0c0', '#a6ffe0', '#06100d'], ['Bubblegum', 'Sweet pink and sky.', '#ff7bd0', '#7bd8ff', '#12060e'],
    ['Volcano', 'Lava red on ash.', '#ff5a2a', '#ffb02a', '#0d0605'], ['Deep Space', 'Violet nebula and starlight.', '#8a6bff', '#38e1ff', '#04040c'],
    ['Cotton Candy', 'Pastel pink and blue on navy.', '#ffa6d8', '#a6d4ff', '#0a0a16'], ['Emerald City', 'Rich emerald and gold.', '#2fe08a', '#f2d14e', '#04100a'],
    ['Slate Blue', 'Calm gray-blue, businesslike.', '#7aa2ff', '#9ad0ff', '#0a0e16'], ['Mocha', 'Warm coffee browns.', '#e0a878', '#f2cfa6', '#0d0805'],
    ['Vaporwave', 'Teal and magenta nostalgia.', '#00f0d0', '#ff52c8', '#0a0614'], ['Ruby Night', 'Dark red velvet.', '#ff3b5f', '#ff8aa0', '#0e0408'],
  ];
  function addThemes() {
    if (typeof Store === 'undefined' || Store.__sx) return;
    Store.__sx = true;
    MORE_THEMES.forEach(([name, desc, accent, accent2, bg], i) => {
      const id = 'sx-' + name.toLowerCase().replace(/[^a-z]+/g, '-');
      if (Store.THEMES.some((t) => t.id === id)) return;
      Store.THEMES.push({ id, name, tag: 'New', desc, accent, accent2, bg, base: mix(bg, '#ffffff', .05), elev: mix(bg, '#ffffff', .09), high: mix(bg, '#ffffff', .15), sub: mix('#9a9a9a', accent, .25), glow1: rgba(accent, .16), glow2: rgba(accent2, .10) });
    });
    // picking a theme also recolors the phone UI (accent + background)
    const bridge = () => {
      const s = Store.sel(), t = Store.allThemes().find((x) => x.id === s.theme);
      if (!t || s.theme === 'aurora-night') return;
      State.setSetting('accent', t.accent); State.setSetting('appBg', t.bg);
      if (typeof Personalize !== 'undefined') Personalize.apply();
    };
    ['applyTheme', 'applyBundle'].forEach((k) => { const f = Store[k]; Store[k] = (...a) => { const r = f(...a); try { bridge(); } catch {} return r; }; });
  }

  // ---- the extra look (all CSS, driven by settings.sx) ----
  const FONTS = [
    ['system', 'SF Pro', '-apple-system, "SF Pro Text", system-ui, sans-serif'], ['rounded', 'SF Rounded', 'ui-rounded, "SF Pro Rounded", -apple-system, sans-serif'],
    ['avenir', 'Avenir Next', '"Avenir Next", Avenir, sans-serif'], ['futura', 'Futura', 'Futura, "Futura-Medium", sans-serif'], ['gill', 'Gill Sans', '"Gill Sans", sans-serif'],
    ['optima', 'Optima', 'Optima, sans-serif'], ['georgia', 'Georgia', 'Georgia, serif'], ['didot', 'Didot', 'Didot, "Bodoni 72", serif'], ['palatino', 'Palatino', 'Palatino, "Palatino Linotype", serif'],
    ['baskerville', 'Baskerville', 'Baskerville, serif'], ['menlo', 'Menlo', 'Menlo, "SF Mono", monospace'], ['typewriter', 'Typewriter', '"American Typewriter", serif'],
    ['marker', 'Marker Felt', '"Marker Felt", "Marker Felt Thin", cursive'], ['noteworthy', 'Noteworthy', 'Noteworthy, cursive'], ['chalk', 'Chalkduster', 'Chalkduster, cursive'], ['copper', 'Copperplate', 'Copperplate, serif'],
    ['hoefler', 'Hoefler', '"Hoefler Text", serif'], ['trebuchet', 'Trebuchet', '"Trebuchet MS", sans-serif'], ['verdana', 'Verdana', 'Verdana, sans-serif'], ['snell', 'Snell Script', '"Snell Roundhand", cursive'],
  ];
  const COVER = { square: '0', rounded: '8px', soft: '16px', circle: '50%' };
  const BARS = { thin: '2px', thick: '8px' };
  function applySX() {
    const x = SX();
    const f = FONTS.find((y) => y[0] === x.font) || FONTS[0];
    const pad = { compact: 2, roomy: 12 }[x.density];
    const corner = { sharp: '0px', soft: '18px' }[x.corners];
    const css = [];
    if (x.font !== 'system') css.push(`body.spot, body.spot h1, body.spot h2, body.spot h3, body.spot b, body.spot button, body.spot input { font-family: ${f[2]} !important; }`);
    if (x.weight === 'bold') css.push('body.spot b, body.spot h1, body.spot h2 { font-weight: 900 !important; }');
    if (x.weight === 'light') css.push('body.spot b, body.spot h2 { font-weight: 500 !important; }');
    if (x.cover !== 'default') css.push(`body.spot .sp-row-cover:not(.round), body.spot .sp-lcover:not(.round), body.spot .sp-card:not(.round) .sp-card-cover, body.spot .sp-sc-cover:not(.round), body.spot .sp-mini-cover, body.spot .sp-np-cover { border-radius: ${COVER[x.cover]} !important; }`);
    if (pad !== undefined) css.push(`body.spot .sp-lrow, body.spot .sp-row { padding-top: ${pad}px !important; padding-bottom: ${pad}px !important; }`);
    if (x.dividers) css.push('body.spot .sp-lrow, body.spot .sp-row { border-bottom: 1px solid rgba(255,255,255,.07); }');
    if (x.tabbar === 'icons') css.push('body.spot .sp-tab span { display: none !important; }');
    if (x.tabbar === 'glass') css.push('body.spot .sp-tabs { background: rgba(18,18,18,.55) !important; backdrop-filter: blur(24px) saturate(1.6); -webkit-backdrop-filter: blur(24px) saturate(1.6); }');
    if (x.mini === 'glass') css.push('body.spot .sp-mini-in { background: rgba(40,40,40,.55) !important; backdrop-filter: blur(22px) saturate(1.5); -webkit-backdrop-filter: blur(22px) saturate(1.5); }');
    if (x.mini === 'accent') css.push('body.spot .sp-mini-in { background: color-mix(in srgb, var(--sp-green) 35%, #121212) !important; }');
    if (x.mini === 'float') css.push('body.spot .sp-mini { margin: 0 10px 6px !important; } body.spot .sp-mini-in { border-radius: 16px !important; box-shadow: 0 8px 24px rgba(0,0,0,.5); }');
    if (corner) css.push(`body.spot .sp-card-cover, body.spot .sp-sheet, body.spot .pz-bg, body.spot .st-card, body.spot .sp-mini-in { border-radius: ${corner} !important; }`);
    if (x.bigCovers) css.push('body.spot .sp-card { width: 168px !important; } body.spot .sp-row-cover, body.spot .sp-lcover { width: 64px !important; height: 64px !important; }');
    if (x.cards === 'small') css.push('body.spot .sp-card { width: 120px !important; } body.spot .sp-card.small { width: 96px !important; }');
    if (x.cards === 'large') css.push('body.spot .sp-card { width: 190px !important; } body.spot .sp-card.small { width: 140px !important; } body.spot .sp-card.wide { width: 290px !important; }');
    if (x.glowPlay) css.push('body.spot .sp-row.playing .sp-row-cover, body.spot .sp-mini-cover { box-shadow: 0 0 18px color-mix(in srgb, var(--sp-green) 70%, transparent); }');
    if (x.shadow) css.push('body.spot .sp-card-cover, body.spot .sp-row-cover { box-shadow: 0 8px 20px rgba(0,0,0,.55); }');
    if (x.outline) css.push('body.spot .sp-card-cover, body.spot .sp-row-cover, body.spot .sp-np-cover { outline: 2px solid color-mix(in srgb, var(--sp-green) 70%, transparent); outline-offset: -2px; }');
    if (x.vinyl) css.push('body.spot .sp-np-cover { border-radius: 50% !important; width: min(78vw, 320px); height: min(78vw, 320px); margin: 0 auto; box-shadow: 0 0 0 10px #111, 0 0 0 11px rgba(255,255,255,.12), 0 20px 50px rgba(0,0,0,.6); } body.is-playing .sp-np-cover { animation: sxSpin 14s linear infinite; } @keyframes sxSpin { to { transform: rotate(360deg); } }');
    if (x.npGlow) css.push('body.spot .sp-np-cover { box-shadow: 0 0 60px color-mix(in srgb, var(--sp-green) 55%, transparent), 0 20px 50px rgba(0,0,0,.5); }');
    if (x.bar === 'thin') css.push('body.spot .sp-np-bar { height: 2px !important; }');
    if (x.bar === 'thick') css.push('body.spot .sp-np-bar { height: 8px !important; border-radius: 4px; } body.spot .sp-np-fill { border-radius: 4px; }');
    if (x.bar === 'gradient') css.push('body.spot .sp-np-fill { background: linear-gradient(90deg, var(--sp-green), #fff) !important; }');
    if (x.bar === 'rainbow') css.push('body.spot .sp-np-fill { background: linear-gradient(90deg,#ff3b3b,#ffb23b,#f9ff3b,#3bff6b,#3bd8ff,#7b3bff,#ff3bd8) !important; }');
    if (x.textSize !== '100') css.push(`body.spot .view { zoom: ${Number(x.textSize) / 100}; }`);
    if (x.hideChips) css.push('body.spot .sp-home-top .sp-chips { display: none !important; }');
    if (x.grain) css.push('body.spot::after { content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 9999; opacity: .07; background-image: url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\'/></filter><rect width=\'100%\' height=\'100%\' filter=\'url(%23n)\'/></svg>"); }');
    if (x.aurora || x.bgStyle === 'aurora') css.push('body.spot { background-image: radial-gradient(60% 40% at 15% 0%, color-mix(in srgb, var(--sp-green) 22%, transparent), transparent 70%), radial-gradient(50% 35% at 90% 100%, color-mix(in srgb, var(--sp-green) 12%, transparent), transparent 70%) !important; background-attachment: fixed; animation: sxDrift 14s ease-in-out infinite alternate; } @keyframes sxDrift { to { background-position: 40px 30px, -30px -20px; } }');
    if (x.bgStyle === 'glow') css.push('body.spot { background-image: linear-gradient(to bottom, color-mix(in srgb, var(--sp-green) 22%, transparent), transparent 380px) !important; background-repeat: no-repeat; }');
    if (x.bgStyle === 'gradient') css.push('body.spot { background-image: linear-gradient(160deg, color-mix(in srgb, var(--sp-green) 28%, var(--sp-bg, #121212)) 0%, var(--sp-bg, #121212) 55%, color-mix(in srgb, var(--sp-green) 10%, var(--sp-bg, #121212)) 100%) !important; background-attachment: fixed; }');
    if (x.bgStyle === 'dots') css.push('body.spot { background-image: radial-gradient(rgba(255,255,255,.08) 1px, transparent 1.5px) !important; background-size: 18px 18px; background-attachment: fixed; }');
    if (x.tint) css.push('body.spot .sp-tabs { border-top: 2px solid color-mix(in srgb, var(--sp-green) 60%, transparent) !important; }');
    let el = document.getElementById('sx-css');
    if (!el) { el = document.createElement('style'); el.id = 'sx-css'; document.head.appendChild(el); }
    el.textContent = css.join('\n');
  }

  // ---- the new tabs ----
  const TABS = [['ix-looks', '🎭 Looks'], ['ix-icons', '📱 App icon'], ['ix-colors', '🎨 Colors'], ['ix-style', '✨ Style'], ['ix-type', 'Aa Fonts']];
  let icons = null;
  async function loadIcons() { if (icons) return icons; try { icons = await (await fetch('ios/icons/icons.json')).json(); } catch { icons = []; } return icons; }

  const sec = (title, sub) => { const s = html(`<section class="st-section"><div class="shelf-head"><h2 class="shelf-title">${esc(title)}</h2></div>${sub ? `<div class="shelf-subtitle">${esc(sub)}</div>` : ''}<div class="ix-body"></div></section>`); return { s, b: $('.ix-body', s) }; };

  // ---- Looks: one tap changes accent, background and style together ----
  const LOOKS = [
    { name: 'Midnight Glass', desc: 'Deep navy, frosted bars, soft glow', accent: '#7aa2ff', bg: '#0b1020', sx: { tabbar: 'glass', mini: 'glass', bgStyle: 'glow', cover: 'soft', corners: 'soft', bar: 'thin' } },
    { name: 'Neon Arcade', desc: 'Black, hot pink, rainbow progress', accent: '#ff4fd8', bg: '#05020a', sx: { bgStyle: 'aurora', bar: 'rainbow', glowPlay: true, npGlow: true, cover: 'rounded', font: 'futura' } },
    { name: 'Vinyl Room', desc: 'Warm and analog with a spinning record', accent: '#f2c14e', bg: '#150e09', sx: { vinyl: true, font: 'georgia', grain: true, cover: 'circle', bgStyle: 'glow' } },
    { name: 'Pastel Pop', desc: 'Soft, round and cheerful', accent: '#ff8fb8', bg: '#140d1c', sx: { cover: 'soft', corners: 'soft', font: 'rounded', mini: 'float', cards: 'large', bgStyle: 'gradient' } },
    { name: 'Terminal', desc: 'Green on black, monospace', accent: '#22ff66', bg: '#000300', sx: { font: 'menlo', corners: 'sharp', cover: 'square', dividers: true, tabbar: 'icons', bar: 'thin' } },
    { name: 'Paper Minimal', desc: 'Clean, quiet, no effects', accent: '#e8e8e8', bg: '#121212', sx: { font: 'avenir', cover: 'rounded', bar: 'thin', weight: 'light', density: 'roomy' } },
    { name: 'Sunset Drive', desc: 'Orange and magenta evening', accent: '#ff7a45', bg: '#0f0710', sx: { bgStyle: 'gradient', npGlow: true, font: 'avenir', cover: 'rounded', mini: 'accent' } },
    { name: 'Concert Poster', desc: 'Big type and heavy weight', accent: '#ffe600', bg: '#0a0a0a', sx: { weight: 'bold', font: 'copper', cover: 'square', outline: true, cards: 'large', tint: true } },
    { name: 'Ocean Calm', desc: 'Cool teal with a gentle glow', accent: '#2de2c9', bg: '#061a1a', sx: { bgStyle: 'aurora', font: 'optima', cover: 'soft', mini: 'glass', tabbar: 'glass' } },
    { name: 'Compact Pro', desc: 'Fit as much as possible', accent: '#1ed760', bg: '#000000', sx: { density: 'compact', cards: 'small', textSize: '90', cover: 'rounded', dividers: true } },
  ];
  function looksTab(body) {
    const { s, b } = sec('Looks', 'A whole style in one tap: accent, background, fonts, covers and effects. Fine-tune after in Colors and Style.');
    body.appendChild(s);
    b.className = 'ix-looks';
    LOOKS.forEach((L) => {
      const el = html(`<button class="ix-look" style="--a:${L.accent};--b:${L.bg}"><span class="ix-look-prev"><i></i><i></i><i></i></span><b>${esc(L.name)}</b><small>${esc(L.desc)}</small></button>`);
      el.onclick = () => {
        SpotUI.haptic('medium');
        State.setSetting('accent', L.accent); State.setSetting('appBg', L.bg);
        State.setSetting('sx', { ...L.sx });
        if (typeof Personalize !== 'undefined') Personalize.apply();
        applySX();
        UI.toast(`${L.name} applied`);
      };
      b.appendChild(el);
    });
  }

  async function iconsTab(body) {
    const { s, b } = sec('App icon', 'Change the icon on your Home Screen. iOS shows a short notice when it changes.');
    body.appendChild(s);
    b.className = 'pz-icons ix-icons';
    let cur = 'classic', supported = true;
    try { const r = await plug.getIcon(); supported = r.supported !== false; cur = String(r.name || '').replace(/^AppIcon-/, '') || 'classic'; } catch { supported = !!plug; }
    if (!supported) { b.className = ''; b.innerHTML = '<p class="shelf-subtitle">Icon changing isn\'t available on this device.</p>'; return; }
    const paint = (id) => $$('.pz-icon', b).forEach((x) => x.classList.toggle('on', x.dataset.id === id));
    (await loadIcons()).forEach((ic) => {
      const el = html(`<button class="pz-icon" data-id="${esc(ic.id)}"><img src="ios/icons/${esc(ic.id)}.png" alt="" /><span>${esc(ic.name)}</span><i>${icon('check', 14)}</i></button>`);
      el.onclick = async () => {
        if (el.classList.contains('on')) return;
        SpotUI.haptic('select');
        const r = await plug.setIcon({ name: ic.id === 'classic' ? '' : 'AppIcon-' + ic.id }).catch((e) => ({ ok: false, error: e.message }));
        if (r && r.ok) { paint(ic.id); State.setSetting('appIcon', ic.id); } else UI.toast((r && r.error) || 'Couldn\'t change the icon');
      };
      b.appendChild(el);
    });
    paint(cur);
  }

  function colorsTab(body) {
    const pick = (title, sub, list, key, extra) => {
      const { s, b } = sec(title, sub);
      body.appendChild(s);
      b.className = 'pz-swatches';
      const cur = (S()[key] || (key === 'accent' ? '#1ed760' : '#121212')).toLowerCase();
      list.forEach(([name, c]) => {
        const el = html(`<button class="pz-swatch" style="--c:${c}"><span></span><small>${esc(name)}</small></button>`);
        el.classList.toggle('on', cur === c);
        el.onclick = () => { SpotUI.haptic('select'); State.setSetting(key, c); if (typeof Personalize !== 'undefined') Personalize.apply(); $$('.pz-swatch', b).forEach((x) => x.classList.toggle('on', x === el)); };
        b.appendChild(el);
      });
      const custom = html(`<label class="pz-swatch ix-custom" style="--c:${cur}"><span></span><small>Custom</small><input type="color" value="${cur}" hidden /></label>`);
      $('input', custom).oninput = (e) => { const c = e.target.value; State.setSetting(key, c); if (typeof Personalize !== 'undefined') Personalize.apply(); $$('.pz-swatch', b).forEach((x) => x.classList.remove('on')); custom.style.setProperty('--c', c); custom.classList.add('on'); };
      b.appendChild(custom);
    };
    pick('Accent color', 'Buttons, progress bars and highlights', [
      ['Aurora', '#1ed760'], ['Mint', '#2de2c9'], ['Teal', '#14b8a6'], ['Sky', '#38bdf8'], ['Ocean', '#3d9bff'], ['Indigo', '#6366f1'], ['Lavender', '#9b8bff'], ['Violet', '#a855f7'],
      ['Orchid', '#d946ef'], ['Pink', '#ff5c93'], ['Rose', '#fb7185'], ['Ruby', '#ff3b4f'], ['Coral', '#ff7a59'], ['Sunset', '#ff7a45'], ['Amber', '#f59e0b'], ['Gold', '#f2c14e'],
      ['Lemon', '#fde047'], ['Lime', '#b4f03c'], ['Forest', '#22c55e'], ['Ice', '#e8f1ff'], ['White', '#ffffff'], ['Silver', '#b8b8c0'],
    ], 'accent');
    pick('Background', 'The color behind everything', [
      ['Dark', '#121212'], ['Black', '#000000'], ['Graphite', '#1c1c1e'], ['Midnight', '#0b1020'], ['Navy', '#0a1628'], ['Plum', '#140d1c'], ['Wine', '#1a0a10'], ['Forest', '#08140d'],
      ['Coffee', '#150e09'], ['Ink blue', '#06121f'], ['Teal', '#061a1a'], ['Slate', '#161a22'],
    ], 'appBg');
  }

  function choice(body, title, sub, key, opts) {
    const { s, b } = sec(title, sub);
    body.appendChild(s);
    b.className = 'ix-chips';
    opts.forEach(([v, label]) => {
      const el = html(`<button class="chip ${String(SX()[key]) === String(v) ? 'active' : ''}">${esc(label)}</button>`);
      el.onclick = () => { SpotUI.haptic('select'); setSX(key, v); $$('.chip', b).forEach((x) => x.classList.toggle('active', x === el)); };
      b.appendChild(el);
    });
  }
  function toggles(body, title, list) {
    const { s, b } = sec(title);
    body.appendChild(s);
    b.className = 'pz-list';
    list.forEach(([k, name, sub]) => {
      const el = html(`<label class="pz-row"><span><b>${esc(name)}</b><small>${esc(sub)}</small></span><input type="checkbox" class="toggle" ${SX()[k] ? 'checked' : ''} /></label>`);
      $('input', el).onchange = (e) => { SpotUI.haptic('select'); setSX(k, e.target.checked); };
      b.appendChild(el);
    });
  }
  function styleTab(body) {
    choice(body, 'Cover shape', 'Album and song art everywhere', 'cover', [['default', 'Default'], ['square', 'Square'], ['rounded', 'Rounded'], ['soft', 'Extra round'], ['circle', 'Circle']]);
    choice(body, 'Home cards', 'Size of the cards on Home', 'cards', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']]);
    choice(body, 'Density', 'How much fits on screen', 'density', [['compact', 'Compact'], ['cozy', 'Cozy'], ['roomy', 'Roomy']]);
    choice(body, 'Text size', 'Everything inside pages', 'textSize', [['90', 'Small'], ['100', 'Default'], ['110', 'Large'], ['120', 'Larger']]);
    choice(body, 'Corners', 'Cards, sheets and the mini player', 'corners', [['sharp', 'Sharp'], ['normal', 'Normal'], ['soft', 'Soft']]);
    choice(body, 'Background', 'Behind everything', 'bgStyle', [['solid', 'Solid'], ['glow', 'Top glow'], ['gradient', 'Gradient'], ['aurora', 'Moving aurora'], ['dots', 'Dots']]);
    choice(body, 'Tab bar', 'The bar at the bottom', 'tabbar', [['labels', 'Icons + names'], ['icons', 'Icons only'], ['glass', 'Frosted glass']]);
    choice(body, 'Mini player', 'The player above the tab bar', 'mini', [['solid', 'Solid'], ['glass', 'Frosted glass'], ['accent', 'Accent color'], ['float', 'Floating']]);
    choice(body, 'Progress bar', 'In Now Playing', 'bar', [['thin', 'Thin'], ['default', 'Default'], ['thick', 'Thick'], ['gradient', 'Gradient'], ['rainbow', 'Rainbow']]);
    choice(body, 'Text weight', 'Titles and headings', 'weight', [['light', 'Light'], ['normal', 'Normal'], ['bold', 'Heavy']]);
    toggles(body, 'Now Playing', [
      ['vinyl', 'Spinning vinyl', 'A round cover that spins while music plays'], ['npGlow', 'Cover glow', 'An accent-colored glow behind the cover'], ['outline', 'Accent outline on covers', 'A thin colored ring around art'],
    ]);
    toggles(body, 'Effects', [
      ['glowPlay', 'Glow on the playing song', 'The cover of what\'s playing gets an accent glow'], ['shadow', 'Cover shadows', 'Art floats above the page'],
      ['grain', 'Film grain', 'A touch of texture over everything'], ['dividers', 'Row dividers', 'Thin lines between songs'], ['bigCovers', 'Bigger covers', 'Larger art on cards and rows'], ['tint', 'Accent tab bar line', 'A colored line above the tab bar'], ['hideChips', 'Hide Home filter chips', 'A cleaner top of Home'],
    ]);
    const r = html('<button class="pz-reset">Reset Style to default</button>');
    r.onclick = () => { State.setSetting('sx', undefined); applySX(); UI.toast('Style reset'); App.render(true); };
    body.appendChild(r);
  }
  function typeTab(body) {
    const { s, b } = sec('Fonts', `${FONTS.length} typefaces built into iPhone`);
    body.appendChild(s);
    b.className = 'st-grid';
    FONTS.forEach(([id, name, fam]) => {
      const on = SX().font === id;
      const el = html(`<div class="st-card small ${on ? 'on' : ''}"><div class="st-font" style="font-family:${fam}">Aa<small style="font-family:${fam}">The quick brown fox</small></div><div class="st-info"><div class="st-name">${esc(name)}</div></div><div class="st-actions"><button class="${on ? 'btn-outline' : 'btn-accent'} sm">${on ? icon('check', 14) + ' Applied' : 'Apply'}</button></div></div>`);
      $('button', el).onclick = () => { setSX('font', id); UI.toast(`${name} applied`); $$('.st-card', b).forEach((c) => { const me = c === el; c.classList.toggle('on', me); const bt = $('button', c); bt.className = (me ? 'btn-outline' : 'btn-accent') + ' sm'; bt.innerHTML = me ? icon('check', 14) + ' Applied' : 'Apply'; }); };
      b.appendChild(el);
    });
  }

  function install() {
    addThemes();
    applySX();
    State.on && State.on('settings', applySX);
    const st = Views.store;
    if (!st || st.__sx) return;
    const r = st.render;
    Views.store = Object.assign(Object.create(st), st, {
      __sx: true,
      render(root, tab, ...a) {
        const mine = typeof tab === 'string' && tab.startsWith('ix-');
        const out = r.call(this, root, mine ? 'bundles' : tab, ...a);
        const tabs = $('.st-tabs', root), body = $('.st-body', root);
        if (!tabs || !body) return out;
        TABS.slice().reverse().forEach(([k, l]) => {
          const bt = html(`<button class="chip ix-tab ${tab === k ? 'active' : ''}">${l}</button>`);
          bt.onclick = () => App.go('store', k, { replace: true });
          tabs.insertBefore(bt, tabs.firstChild);
        });
        if (mine) {
          $$('.chip', tabs).forEach((c) => c.classList.toggle('active', c.classList.contains('ix-tab') && c.textContent === (TABS.find((t) => t[0] === tab) || [])[1]));
          body.innerHTML = '';
          ({ 'ix-looks': looksTab, 'ix-icons': iconsTab, 'ix-colors': colorsTab, 'ix-style': styleTab, 'ix-type': typeTab })[tab](body);
        } else if (!tab || tab === 'featured') {
          const ban = html(`<button class="ix-banner"><img src="ios/icons/${esc(S().appIcon || 'classic')}.png" alt="" /><span><b>Change your app icon</b><small>${(icons && icons.length) || 26} icons for your Home Screen</small></span>${icon('chevronRight', 18)}</button>`);
          ban.onclick = () => App.go('store', 'ix-icons');
          body.prepend(ban);
          const lk = html(`<button class="ix-banner ix-banner2"><span class="ix-b-ic">🎭</span><span><b>Looks</b><small>10 one-tap styles for the whole app</small></span>${icon('chevronRight', 18)}</button>`);
          lk.onclick = () => App.go('store', 'ix-looks');
          ban.after(lk);
        }
        return out;
      },
    });
  }
  return { install, applySX };
})();
