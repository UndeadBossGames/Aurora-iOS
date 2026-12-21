// Aurora for iPhone: more for the Store. Adds an App Icon tab (change the icon on your Home Screen),
// a Colors tab (accent + background, with your own color picker), a Style tab (cover shapes, density,
// type, tab bar, mini-player, motion...), more themes and a lot more fonts. Everything is free.
const StoreX = (() => {
  const Cap = window.Capacitor || {};
  const plug = Cap.registerPlugin ? Cap.registerPlugin('AuroraAudio') : null;
  const S = () => State.settings();
  const SX_DEF = { cover: 'default', density: 'cozy', tabbar: 'labels', mini: 'solid', font: 'system', weight: 'normal', corners: 'normal', textSize: '100', bar: 'default', cards: 'normal', bgStyle: 'solid', heads: 'normal', chips: 'pill', playBtn: 'round', tabSize: 'normal', npBg: 'album', imgFx: 'none', motion: 'full', haptics: 'on', adapt: true, dynAccent: false, hideRowArt: false, dividers: false, grain: false, aurora: false, glowPlay: false, bigCovers: false, tint: false, vinyl: false, npGlow: false, shadow: false, outline: false, hideChips: false, tabActive: 'none', rowStyle: 'plain', npSize: 'default', npAlign: 'left', titleSize: 'normal', progKnob: 'default', coverRing: false, tabBlur: false, nowGlowRow: false, tabStyle: 'default', cardGlow: false, lyricsStyle: 'default', npArtShadow: 'normal' };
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
    ['Obsidian', 'Stealth black with crisp Spotify green.', '#1ed760', '#2de2c9', '#050507'], ['Synthwave', 'Retro grid dusk in magenta and amber.', '#ff2e93', '#ffd166', '#110421'],
    ['Copper', 'Warm brushed bronze on dark espresso.', '#f2a666', '#ffd1a3', '#0e0906'], ['Frostbite', 'Cool arctic sky on deep navy.', '#7cc6fe', '#e6f7ff', '#060c18'],
    ['Midnight Moss', 'Botanical emerald and sage.', '#38d996', '#a8ffdf', '#040d0a'], ['Velvet Rose', 'Crimson silk with soft blush.', '#ff4d79', '#ffa6c1', '#12040a'],
  ];
  function addThemes() {
    if (typeof Store === 'undefined' || Store.__sx) return;
    Store.__sx = true;
    MORE_THEMES.forEach(([name, desc, accent, accent2, bg], i) => {
      const id = 'sx-' + name.toLowerCase().replace(/[^a-z]+/g, '-');
      if (Store.THEMES.some((t) => t.id === id)) return;
      Store.THEMES.push({ id, name, tag: 'New', desc, accent, accent2, bg, base: mix(bg, '#ffffff', .05), elev: mix(bg, '#ffffff', .09), high: mix(bg, '#ffffff', .15), sub: mix('#9a9a9a', accent, .25), glow1: rgba(accent, .16), glow2: rgba(accent2, .10) });
    });
    // a theme file made here also carries the phone style; the PC app ignores that part and reads the colors
    const ex = Store.exportTheme;
    Store.exportTheme = () => {
      const sx = S().sx;
      if (!sx || !Object.keys(sx).length) return ex();
      const sel = Store.sel(), t = Store.allThemes().find((x) => x.id === sel.theme) || Store.THEMES[0];
      const data = { aurora_theme: 1, ...t, id: undefined, font: sel.font, player: sel.player, effects: sel.effects, aurora_ios_style: { ...sx } };
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }));
      a.download = `${String(t.name).replace(/[^\w -]/g, '')}.aurora-theme.json`; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    };
    const im = Store.importTheme;
    Store.importTheme = (file) => file.text().then((txt) => {
      let st = null; try { st = JSON.parse(txt).aurora_ios_style; } catch {}
      return im(new File([txt], file.name || 'theme.json', { type: 'application/json' })).then((t) => { if (st && typeof st === 'object') { State.setSetting('sx', Object.fromEntries(Object.entries(st).filter(([k]) => k in SX_DEF))); applySX(); } return t; });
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
  // colours worked out here (not with CSS color-mix) so every iOS version shows them
  const toRGB = (str) => {
    str = String(str || '').trim();
    let m = str.match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
    if (m) { let h = m[1]; if (h.length === 3) h = [...h].map((c) => c + c).join(''); const n = parseInt(h, 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    m = str.match(/rgba?\(\s*(\d+)[ ,]+(\d+)[ ,]+(\d+)/);
    return m ? [+m[1], +m[2], +m[3]] : [30, 215, 96];
  };
  const toHex = (c) => '#' + c.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
  const accentRGB = () => {
    const live = document.body.style.getPropertyValue('--sp-green').trim();
    const st = S().accent;
    return toRGB(live || (/^#|^rgb/.test(String(st || '')) ? st : getComputedStyle(document.body).getPropertyValue('--sp-green')));
  };
  const bgHex = () => toHex(toRGB(/^#|^rgb/.test(String(S().appBg || '')) ? S().appBg : '#121212'));
  const AL = (n) => { const [r, g, b] = accentRGB(); return `rgba(${r},${g},${b},${n / 100})`; };
  const AM = (n, base) => { const a = accentRGB(), b = toRGB(base); return toHex(a.map((v, i) => b[i] + (v - b[i]) * n / 100)); };
  const dev = () => (typeof Device !== 'undefined' ? Device : null);
  const canDo = () => (dev() ? dev().can() : { glass: true, zoom: true, motion: true, altIcons: true });
  // what this iPhone can't do well is switched off (unless "Auto-adjust" is off)
  const effective = (x) => {
    const d = dev(), c = canDo(), y = { ...x };
    if (!c.glass) { if (y.tabbar === 'glass') y.tabbar = 'labels'; if (y.mini === 'glass') y.mini = 'solid'; }
    if (!c.zoom) y.textSize = '100';
    if (x.adapt && d) {
      const light = d.info.tier === 'low' || d.info.lowPower;
      if (light) {
        if (y.motion === 'full') y.motion = 'calm';
        y.grain = false; if (y.bgStyle === 'aurora') y.bgStyle = 'glow'; y.aurora = false;
        if (y.tabbar === 'glass') y.tabbar = 'labels'; if (y.mini === 'glass') y.mini = 'solid';
      }
    }
    return y;
  };
  function applySX() {
    const x = effective(SX());
    const BG = bgHex();
    const f = FONTS.find((y) => y[0] === x.font) || FONTS[0];
    const pad = { compact: 2, roomy: 12 }[x.density];
    const corner = { sharp: '0px', soft: '18px' }[x.corners];
    const fx = { vivid: 'saturate(1.45) contrast(1.05)', mono: 'grayscale(1)', warm: 'sepia(.35) saturate(1.2)', cool: 'hue-rotate(-14deg) saturate(1.1)', fade: 'saturate(.7) brightness(1.06)' }[x.imgFx];
    const css = [];
    if (x.font !== 'system') css.push(`body.spot, body.spot h1, body.spot h2, body.spot h3, body.spot b, body.spot button, body.spot input { font-family: ${f[2]} !important; }`);
    if (x.weight === 'bold') css.push('body.spot b, body.spot h1, body.spot h2 { font-weight: 900 !important; }');
    if (x.weight === 'light') css.push('body.spot b, body.spot h2 { font-weight: 500 !important; }');
    if (x.cover !== 'default') css.push(`body.spot .sp-row-cover:not(.round), body.spot .sp-lcover:not(.round), body.spot .sp-card:not(.round) .sp-card-cover, body.spot .sp-sc-cover:not(.round), body.spot .sp-mini-cover, body.spot .sp-np-cover { border-radius: ${COVER[x.cover]} !important; }`);
    if (fx) css.push(`body.spot .sp-card-cover, body.spot .sp-row-cover, body.spot .sp-lcover, body.spot .sp-lg-cover, body.spot .sp-np-cover, body.spot .sp-coll-cover, body.spot .sp-sc-cover { filter: ${fx}; }`);
    if (pad !== undefined) css.push(`body.spot .sp-lrow, body.spot .sp-row { padding-top: ${pad}px !important; padding-bottom: ${pad}px !important; }`);
    if (x.hideRowArt) css.push('body.spot .sp-row .sp-row-cover { display: none !important; }');
    if (x.dividers) css.push('body.spot .sp-lrow, body.spot .sp-row { border-bottom: 1px solid rgba(255,255,255,.07); }');
    if (x.tabbar === 'icons') css.push('body.spot .sp-tab span { display: none !important; }');
    if (x.tabbar === 'glass') css.push('body.spot .sp-tabs { background: rgba(18,18,18,.55) !important; -webkit-backdrop-filter: blur(24px) saturate(1.6); backdrop-filter: blur(24px) saturate(1.6); }');
    if (x.tabSize === 'small') css.push('body.spot .sp-tab svg { width: 20px !important; height: 20px !important; }');
    if (x.tabSize === 'large') css.push('body.spot .sp-tab svg { width: 30px !important; height: 30px !important; } body.spot .sp-tab { font-size: 11px !important; }');
    if (x.mini === 'glass') css.push('body.spot .sp-mini-in { background: rgba(40,40,40,.55) !important; -webkit-backdrop-filter: blur(22px) saturate(1.5); backdrop-filter: blur(22px) saturate(1.5); }');
    if (x.mini === 'accent') css.push(`body.spot .sp-mini-in { background: ${AM(35, '#121212')} !important; }`);
    if (x.mini === 'float') css.push('body.spot .sp-mini { margin: 0 10px 6px !important; } body.spot .sp-mini-in { border-radius: 16px !important; box-shadow: 0 8px 24px rgba(0,0,0,.5); }');
    if (corner) css.push(`body.spot .sp-card-cover, body.spot .sp-sheet-card, body.spot .st-card, body.spot .sp-mini-in { border-radius: ${corner} !important; }`);
    if (x.chips === 'square') css.push('body.spot .sp-chip, body.spot .chip { border-radius: 6px !important; }');
    if (x.chips === 'outline') css.push('body.spot .sp-chip:not(.on), body.spot .chip:not(.active) { background: transparent !important; box-shadow: inset 0 0 0 1px #666; }');
    if (x.heads === 'caps') css.push('body.spot .sp-h2 { text-transform: uppercase; font-size: 14px !important; letter-spacing: .12em !important; color: #b3b3b3; }');
    if (x.heads === 'accent') css.push('body.spot .sp-h2 { color: var(--sp-green); }');
    if (x.heads === 'underline') css.push('body.spot .sp-h2 { display: inline-block; padding-bottom: 3px; border-bottom: 3px solid var(--sp-green); }');
    if (x.playBtn === 'rounded') css.push('body.spot .sp-bigplay { border-radius: 18px !important; }');
    if (x.playBtn === 'square') css.push('body.spot .sp-bigplay { border-radius: 6px !important; }');
    if (x.playBtn === 'pill') css.push('body.spot .sp-bigplay:not(.sm) { width: 88px !important; border-radius: 28px !important; }');
    if (x.bigCovers) css.push('body.spot .sp-card { width: 168px !important; } body.spot .sp-row-cover, body.spot .sp-lcover { width: 64px !important; height: 64px !important; }');
    if (x.cards === 'small') css.push('body.spot .sp-card { width: 120px !important; } body.spot .sp-card.small { width: 96px !important; }');
    if (x.cards === 'large') css.push('body.spot .sp-card { width: 190px !important; } body.spot .sp-card.small { width: 140px !important; } body.spot .sp-card.wide { width: 290px !important; }');
    if (x.glowPlay) css.push(`body.spot .sp-row.playing .sp-row-cover, body.spot .sp-mini-cover { box-shadow: 0 0 18px ${AL(70)}; }`);
    if (x.shadow) css.push('body.spot .sp-card-cover, body.spot .sp-row-cover { box-shadow: 0 8px 20px rgba(0,0,0,.55); }');
    if (x.outline) css.push(`body.spot .sp-card-cover, body.spot .sp-row-cover, body.spot .sp-np-cover { outline: 2px solid ${AL(70)}; outline-offset: -2px; }`);
    if (x.vinyl) css.push('body.spot .sp-np-cover { border-radius: 50% !important; width: min(78vw, 320px); height: min(78vw, 320px); margin: 0 auto; box-shadow: 0 0 0 10px #111, 0 0 0 11px rgba(255,255,255,.12), 0 20px 50px rgba(0,0,0,.6); }' + (x.motion === 'full' ? ' body.is-playing .sp-np-cover { animation: sxSpin 14s linear infinite; } @keyframes sxSpin { to { transform: rotate(360deg); } }' : ''));
    if (x.npGlow) css.push(`body.spot .sp-np-cover { box-shadow: 0 0 60px ${AL(55)}, 0 20px 50px rgba(0,0,0,.5); }`);
    if (x.npBg === 'black') css.push('body.spot .sp-np-bg { background: #000 !important; }');
    if (x.npBg === 'accent') css.push(`body.spot .sp-np-bg { background: linear-gradient(to bottom, ${AM(60, '#000000')}, #000) !important; }`);
    if (x.bar === 'thin') css.push('body.spot .sp-np-bar { height: 2px !important; }');
    if (x.bar === 'thick') css.push('body.spot .sp-np-bar { height: 8px !important; border-radius: 4px; } body.spot .sp-np-fill { border-radius: 4px; }');
    if (x.bar === 'gradient') css.push('body.spot .sp-np-fill { background: linear-gradient(90deg, var(--sp-green), #fff) !important; }');
    if (x.bar === 'rainbow') css.push('body.spot .sp-np-fill { background: linear-gradient(90deg,#ff3b3b,#ffb23b,#f9ff3b,#3bff6b,#3bd8ff,#7b3bff,#ff3bd8) !important; }');
    if (x.textSize !== '100') css.push(`body.spot .view { zoom: ${Number(x.textSize) / 100}; }`);
    if (x.tabActive === 'pill') css.push(`body.spot .sp-tab.on svg { background: ${AL(26)}; border-radius: 14px; padding: 4px 16px; box-sizing: content-box; }`);
    if (x.tabActive === 'dot') css.push('body.spot .sp-tab.on::after { content: ""; width: 5px; height: 5px; border-radius: 50%; background: var(--sp-green); margin-top: 1px; }');
    if (x.tabActive === 'accent') css.push('body.spot .sp-tab.on, body.spot .sp-tab.on svg { color: var(--sp-green) !important; }');
    if (x.rowStyle === 'cards') css.push('body.spot .sp-lrow, body.spot .sp-row { background: rgba(255,255,255,.055); border-radius: 12px; margin: 5px 12px !important; padding-left: 10px !important; padding-right: 10px !important; }');
    if (x.rowStyle === 'glass') css.push('body.spot .sp-lrow, body.spot .sp-row { background: rgba(255,255,255,.07); border: 1px solid rgba(255,255,255,.08); border-radius: 14px; margin: 5px 12px !important; padding-left: 10px !important; padding-right: 10px !important; }');
    if (x.rowStyle === 'accent') css.push(`body.spot .sp-lrow, body.spot .sp-row { border-left: 3px solid ${AL(75)}; padding-left: 10px !important; }`);
    if (x.npSize === 'small') css.push('body.spot .sp-np-cover { width: min(60vw, 250px) !important; margin-left: auto; margin-right: auto; }');
    if (x.npSize === 'large') css.push('body.spot .sp-np-cover { width: 100% !important; max-width: 460px !important; }');
    if (x.npAlign === 'center') css.push('body.spot .sp-np-names { text-align: center; } body.spot .sp-np-title, body.spot .sp-np-artist { text-align: center; }');
    if (x.titleSize === 'big') css.push('body.spot .sp-np-title { font-size: 28px !important; } body.spot .sp-np-artist { font-size: 18px !important; }');
    if (x.titleSize === 'small') css.push('body.spot .sp-np-title { font-size: 18px !important; } body.spot .sp-np-artist { font-size: 14px !important; }');
    if (x.progKnob === 'hidden') css.push('body.spot .sp-np-knob { display: none !important; }');
    if (x.progKnob === 'big') css.push('body.spot .sp-np-knob { transform: scale(1.5); }');
    if (x.coverRing) css.push(`body.spot .sp-np-cover { box-shadow: 0 0 0 4px ${AL(85)}, 0 0 0 10px ${AL(25)}, 0 20px 50px rgba(0,0,0,.5); }`);
    if (x.tabBlur) css.push('body.spot .sp-tabs { background: rgba(10,10,10,.35) !important; -webkit-backdrop-filter: blur(30px) saturate(1.8); backdrop-filter: blur(30px) saturate(1.8); }');
    if (x.nowGlowRow) css.push(`body.spot .sp-row.playing, body.spot .sp-lrow.playing { background: ${AL(14)} !important; border-radius: 10px; }`);
    if (x.hideChips) css.push('body.spot .sp-home-top .sp-chips { display: none !important; }');
    if (x.grain) css.push('body.spot::after { content: ""; position: fixed; top: 0; right: 0; bottom: 0; left: 0; pointer-events: none; z-index: 9999; opacity: .07; background-image: url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\'/></filter><rect width=\'100%\' height=\'100%\' filter=\'url(%23n)\'/></svg>"); }');
    const bgs = x.aurora ? 'aurora' : x.bgStyle;
    if (bgs === 'aurora') css.push(`body.spot { background-image: radial-gradient(60% 40% at 15% 0%, ${AL(22)}, transparent 70%), radial-gradient(50% 35% at 90% 100%, ${AL(12)}, transparent 70%) !important; background-attachment: fixed; }` + (x.motion === 'full' ? ' body.spot { animation: sxDrift 14s ease-in-out infinite alternate; } @keyframes sxDrift { to { background-position: 40px 30px, -30px -20px; } }' : ''));
    if (bgs === 'glow') css.push(`body.spot { background-image: linear-gradient(to bottom, ${AL(22)}, transparent 380px) !important; background-repeat: no-repeat; }`);
    if (bgs === 'gradient') css.push(`body.spot { background-image: linear-gradient(160deg, ${AM(28, BG)} 0%, ${BG} 55%, ${AM(10, BG)} 100%) !important; background-attachment: fixed; }`);
    if (bgs === 'dots') css.push('body.spot { background-image: radial-gradient(rgba(255,255,255,.08) 1px, transparent 1.5px) !important; background-size: 18px 18px; background-attachment: fixed; }');
    if (x.tint) css.push(`body.spot .sp-tabs { border-top: 2px solid ${AL(60)} !important; }`);
    if (x.tabStyle === 'float') css.push('body.spot .sp-tabs { left: 14px !important; right: 14px !important; bottom: calc(var(--sa-bottom) + 8px) !important; height: 60px !important; padding: 8px 6px !important; border-radius: 30px !important; background: rgba(24,24,28,.72) !important; -webkit-backdrop-filter: blur(26px) saturate(1.7); backdrop-filter: blur(26px) saturate(1.7); box-shadow: inset 0 0 0 1px rgba(255,255,255,.12), 0 12px 32px rgba(0,0,0,.55) !important; } body.spot .sp-mini { bottom: calc(var(--sa-bottom) + 76px) !important; }');
    if (x.cardGlow) css.push(`body.spot .sp-card-cover, body.spot .sp-coll-cover { box-shadow: 0 10px 26px ${AL(24)}, inset 0 0 0 1px rgba(255,255,255,.08) !important; }`);
    if (x.npArtShadow === 'glow') css.push(`body.spot .sp-np-img { box-shadow: 0 18px 60px ${AL(45)}, 0 10px 30px rgba(0,0,0,.55) !important; }`);
    if (x.npArtShadow === 'flat') css.push('body.spot .sp-np-img { box-shadow: none !important; }');
    if (x.lyricsStyle === 'big') css.push('body.spot .sp-ly-lines p { font-size: 26px !important; font-weight: 900 !important; } body.spot .sp-lyrics-body p { font-size: 32px !important; font-weight: 900 !important; }');
    if (x.lyricsStyle === 'center') css.push('body.spot .sp-ly-lines p, body.spot .sp-lyrics-body p { text-align: center !important; }');
    if (x.motion === 'off') css.push('body.spot *, body.spot *::before, body.spot *::after { animation: none !important; transition: none !important; scroll-behavior: auto !important; }');
    let el = document.getElementById('sx-css');
    if (!el) { el = document.createElement('style'); el.id = 'sx-css'; document.head.appendChild(el); }
    el.textContent = css.join('\n');
  }

  // ---- the accent follows the cover of the song that's playing ----
  let dynToken = 0;
  async function trackAccent() {
    const my = ++dynToken;
    if (!SX().dynAccent) {
      if (document.body.style.getPropertyValue('--sp-green')) { document.body.style.removeProperty('--sp-green'); if (typeof Personalize !== 'undefined') Personalize.apply(); applySX(); }
      return;
    }
    const t = Player.current; if (!t) return;
    try {
      const col = await SpotUI.colorOf(UI.coverSrc(t));
      if (my !== dynToken || !SX().dynAccent) return;
      let c = toRGB(col);
      const L = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
      if (L < .45) { const k = (.45 - L) / (1 - L); c = c.map((v) => v + (255 - v) * k); }
      document.body.style.setProperty('--sp-green', toHex(c));
      applySX();
    } catch {}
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
    { name: 'OLED Black', desc: 'True black that saves battery', accent: '#ffffff', bg: '#000000', sx: { npBg: 'black', bar: 'thin', heads: 'caps', chips: 'outline', cover: 'rounded' } },
    { name: 'Album Colors', desc: 'The whole app takes on the cover playing', accent: '#1ed760', bg: '#0e0e0e', sx: { dynAccent: true, npGlow: true, glowPlay: true, bgStyle: 'glow', mini: 'accent', bar: 'gradient' } },
    { name: 'Sakura', desc: 'Soft pink petals, round and gentle', accent: '#ffb3d1', bg: '#150a12', sx: { cover: 'soft', corners: 'soft', font: 'rounded', chips: 'outline', playBtn: 'rounded', bgStyle: 'glow', heads: 'accent' } },
    { name: 'Retro Tape', desc: 'Warm film look with a typewriter font', accent: '#ff9d3b', bg: '#120c07', sx: { font: 'typewriter', imgFx: 'warm', grain: true, cover: 'square', dividers: true, heads: 'underline', playBtn: 'square' } },
    { name: 'Tokyo Night', desc: 'Pink and cyan, frosted, glowing', accent: '#ff4fd8', bg: '#07050f', sx: { bgStyle: 'aurora', tabbar: 'glass', mini: 'glass', tabActive: 'pill', rowStyle: 'glass', npGlow: true, bar: 'gradient', cover: 'soft' } },
    { name: 'Gold Hour', desc: 'Black and gold, centered and elegant', accent: '#f5c451', bg: '#0a0803', sx: { font: 'didot', npAlign: 'center', npSize: 'large', heads: 'caps', tabActive: 'dot', cover: 'rounded', bar: 'thin', coverRing: true } },
    { name: 'Mint Fresh', desc: 'Light, airy and minty', accent: '#5ef0c0', bg: '#06100d', sx: { font: 'rounded', rowStyle: 'cards', corners: 'soft', cover: 'soft', tabActive: 'pill', bgStyle: 'glow', playBtn: 'rounded' } },
    { name: 'Midnight Library', desc: 'Quiet serif, text-first', accent: '#c3a6ff', bg: '#0b0912', sx: { font: 'palatino', hideRowArt: true, dividers: true, heads: 'underline', weight: 'light', density: 'roomy', npAlign: 'center', bar: 'thin' } },
    { name: 'Arcade Cabinet', desc: 'Chunky, bright and loud', accent: '#ffe14a', bg: '#07060f', sx: { font: 'marker', weight: 'bold', bar: 'rainbow', cover: 'square', outline: true, rowStyle: 'accent', playBtn: 'square', titleSize: 'big', tabActive: 'accent' } },
    { name: 'Cherry Blossom', desc: 'Pink, round and gentle', accent: '#ff8fb8', bg: '#140a10', sx: { font: 'rounded', cover: 'circle', rowStyle: 'cards', corners: 'soft', bgStyle: 'gradient', mini: 'float', tabActive: 'dot', npSize: 'small' } },
    { name: 'Deep Focus', desc: 'Calm, dark, no distractions', accent: '#7aa2ff', bg: '#05070d', sx: { motion: 'calm', bar: 'thin', progKnob: 'hidden', cover: 'rounded', heads: 'caps', hideChips: true, npBg: 'black', npAlign: 'center' } },
    { name: 'Stage Lights', desc: 'Big covers, big glow', accent: '#ff3b5f', bg: '#0a0306', sx: { npSize: 'large', npGlow: true, glowPlay: true, nowGlowRow: true, tabBlur: true, bgStyle: 'glow', bar: 'thick', titleSize: 'big', cover: 'soft' } },
    { name: 'Newsprint', desc: 'Black on gray, editorial', accent: '#e8e8e8', bg: '#111111', sx: { font: 'georgia', cover: 'square', corners: 'sharp', dividers: true, heads: 'caps', weight: 'bold', imgFx: 'mono', tabActive: 'accent', playBtn: 'square' } },
    { name: 'Compact Pro', desc: 'Fit as much as possible', accent: '#1ed760', bg: '#000000', sx: { density: 'compact', cards: 'small', textSize: '90', cover: 'rounded', dividers: true } },
    { name: 'Spotify Obsidian', desc: 'Floating glass dock, stealth dark, crisp green', accent: '#1ed760', bg: '#050507', sx: { tabStyle: 'float', mini: 'float', tabActive: 'pill', bgStyle: 'glow', npArtShadow: 'glow', bar: 'thin', cover: 'rounded', rowStyle: 'plain' } },
    { name: 'Cyberpunk', desc: 'Neon cyan on indigo with glowing cards', accent: '#00f5ff', bg: '#070614', sx: { tabStyle: 'float', cardGlow: true, bgStyle: 'aurora', bar: 'gradient', font: 'futura', npGlow: true, nowGlowRow: true, cover: 'soft' } },
    { name: 'Rose Gold', desc: 'Warm copper & blush, soft and refined', accent: '#f2a666', bg: '#0e0906', sx: { font: 'optima', cover: 'soft', corners: 'soft', bgStyle: 'glow', npAlign: 'center', lyricsStyle: 'center', coverRing: true, tabActive: 'dot' } },
    { name: 'Arctic Glass', desc: 'Frosted floating bars, icy blue glow', accent: '#7cc6fe', bg: '#060c18', sx: { tabStyle: 'float', mini: 'glass', bgStyle: 'aurora', cardGlow: true, rowStyle: 'glass', cover: 'soft', bar: 'thin' } },
    { name: 'Synthwave 84', desc: 'Retro dusk pink & gold, big bold lyrics', accent: '#ff2e93', bg: '#110421', sx: { bgStyle: 'gradient', bar: 'rainbow', lyricsStyle: 'big', npArtShadow: 'glow', glowPlay: true, font: 'avenir', cover: 'rounded' } },
    { name: 'Espresso Lounge', desc: 'Cozy vinyl vibes on deep coffee', accent: '#e0a878', bg: '#0d0805', sx: { vinyl: true, font: 'baskerville', grain: true, imgFx: 'warm', lyricsStyle: 'center', bgStyle: 'glow', mini: 'float', tabStyle: 'float' } },
  ];
  const KEEP = ['haptics', 'adapt', 'motion'];
  function applyLook(L) {
    SpotUI.haptic('medium');
    const cur = S().sx || {};
    const keep = {}; KEEP.forEach((k) => { if (cur[k] !== undefined) keep[k] = cur[k]; });
    State.setSetting('accent', L.accent); State.setSetting('appBg', L.bg);
    State.setSetting('sx', { ...L.sx, ...keep });
    if (typeof Personalize !== 'undefined') Personalize.apply();
    applySX(); trackAccent();
    UI.toast(`${L.name} applied`);
  }
  function looksTab(body) {
    const draw = () => {
      body.innerHTML = '';
      const dc = deviceCard(); if (dc) body.appendChild(dc);
      const mine = S().myLooks || [];
      const { s, b } = sec('Looks', 'A whole style in one tap: accent, background, fonts, covers and effects. Fine-tune after in Colors and Style.');
      body.appendChild(s);
      b.className = 'ix-looks';
      const card = (L, del) => {
        const el = html(`<div class="ix-look-w"><button class="ix-look" style="--a:${L.accent};--b:${L.bg}"><span class="ix-look-prev"><i></i><i></i><i></i></span><b>${esc(L.name)}</b><small>${esc(L.desc)}</small></button>${del ? `<button class="ix-look-x" aria-label="Delete">${icon('close', 14)}</button>` : ''}</div>`);
        $('.ix-look', el).onclick = () => applyLook(L);
        if (del) $('.ix-look-x', el).onclick = () => { State.setSetting('myLooks', mine.filter((m) => m.id !== L.id)); draw(); };
        b.appendChild(el);
      };
      LOOKS.forEach((L) => card(L, false));
      const { s: s2, b: b2 } = sec('My Looks', 'Save what your app looks like right now and bring it back any time.');
      body.appendChild(s2);
      b2.className = 'ix-looks';
      mine.forEach((L) => { const el = html(`<div class="ix-look-w"><button class="ix-look" style="--a:${L.accent};--b:${L.bg}"><span class="ix-look-prev"><i></i><i></i><i></i></span><b>${esc(L.name)}</b><small>${esc(L.desc)}</small></button><button class="ix-look-x" aria-label="Delete">${icon('close', 14)}</button></div>`); $('.ix-look', el).onclick = () => applyLook(L); $('.ix-look-x', el).onclick = () => { State.setSetting('myLooks', mine.filter((m) => m.id !== L.id)); draw(); }; b2.appendChild(el); });
      const add = html(`<button class="ix-look ix-look-add">${icon('plusBig', 26)}<b>Save current look</b><small>Colors + style</small></button>`);
      add.onclick = () => {
        const n = mine.length + 1;
        const L = { id: 'ml' + Date.now().toString(36), name: `My Look ${n}`, desc: new Date().toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), accent: toHex(accentRGB()), bg: bgHex(), sx: { ...(S().sx || {}) } };
        State.setSetting('myLooks', [...mine, L]); SpotUI.haptic('success'); UI.toast(`${L.name} saved`); draw();
      };
      b2.appendChild(add);
    };
    draw();
  }

  const getAudioPlug = () => {
    const c = window.Capacitor || {};
    return (c.registerPlugin && c.registerPlugin('AuroraAudio')) || (c.Plugins && c.Plugins.AuroraAudio) || plug || null;
  };
  const withTimeout = (promise, ms, msg) => new Promise((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(msg)), ms);
    Promise.resolve(promise).then((v) => { clearTimeout(t); resolve(v); }, (e) => { clearTimeout(t); reject(e); });
  });

  async function iconsTab(body) {
    const { s, b } = sec('App icon', 'Change the icon on your Home Screen. iOS shows a short confirmation notice when it switches.');
    body.appendChild(s);
    const all = await loadIcons();
    const ap = getAudioPlug();
    let cur = 'classic', supported = true, registered = 0, hasPrimary = true, iosVer = '', busy = false, lastDiag = null;
    if (ap) {
      try {
        const r = await withTimeout(ap.getIcon(), 4000, 'getIcon timed out');
        lastDiag = r;
        supported = r.supported !== false;
        cur = String(r.name || '').replace(/^AppIcon-/, '') || 'classic';
        if (typeof r.registered === 'number') registered = r.registered;
        if (typeof r.hasPrimary === 'boolean') hasPrimary = r.hasPrimary;
        if (r.ios) iosVer = String(r.ios);
      } catch (e) {
        lastDiag = { error: e.message || String(e) };
        supported = true;
      }
    } else {
      supported = false;
    }
    const metaById = (id) => all.find((x) => x.id === id) || { id: 'classic', name: 'Aurora' };

    // Live mini iPhone Home Screen preview card
    const hero = html(`<div class="ix-icon-hero">
      <div class="ix-phone-mock">
        <div class="ix-phone-notch"></div>
        <div class="ix-phone-grid">
          <i class="ix-mock-tile"></i><i class="ix-mock-tile"></i><i class="ix-mock-tile"></i>
          <div class="ix-mock-app"><img src="ios/icons/${esc(cur)}.png" alt="" /><span>Aurora</span></div>
        </div>
        <div class="ix-phone-dock"><i></i><i></i><i></i></div>
      </div>
      <div class="ix-icon-hero-t">
        <small>Active icon</small>
        <b class="ix-cur-name">${esc(metaById(cur).name)}</b>
        <span class="ix-icon-status">${registered > 0 ? `${registered} alternates ready${iosVer ? ' · iOS ' + esc(iosVer) : ''}` : ap ? 'Tap an icon below to switch' : 'Preview mode — install on iPhone to switch'}</span>
      </div>
    </div>`);
    s.appendChild(hero);

    const errBox = html('<div class="ix-icon-err" hidden></div>');
    s.appendChild(errBox);
    const statusEl = $('.ix-icon-status', hero);
    const setStatus = (txt) => { if (statusEl) statusEl.textContent = txt; };
    const showErr = (title, msg, diagObj) => {
      if (!msg) { errBox.hidden = true; errBox.innerHTML = ''; return; }
      const diagJson = diagObj ? JSON.stringify(diagObj) : '';
      errBox.hidden = false;
      errBox.innerHTML = `<b>${esc(title || 'Couldn\'t switch icon')}</b><span>${esc(msg)}</span>${diagJson ? '<button type="button" class="ix-copy-btn">Copy details</button>' : ''}`;
      const cp = $('.ix-copy-btn', errBox);
      if (cp) cp.onclick = async () => {
        try { await navigator.clipboard.writeText(diagJson); UI.toast('Copied icon details'); }
        catch { UI.toast(diagJson.slice(0, 120), 5000); }
      };
    };
    if (!ap) {
      showErr('iPhone plugin unavailable', 'This view couldn\'t connect to AuroraAudio. Make sure you opened the latest Aurora iPhone build.', { cap: !!window.Capacitor });
    } else if (!supported) {
      showErr('iOS reports icon switching as off', 'If you installed with Sideloadly, make sure "Change app icon" wasn\'t turned on during signing. You can still try tapping an icon below.', lastDiag);
    } else if (!hasPrimary) {
      showErr('Older build detected', 'Install the latest Aurora build for full Home Screen icon support.', lastDiag);
    }

    // Category filter chips + Search + Surprise me toolbar
    const NEW_IDS = new Set(['obsidian', 'cyber', 'sakura', 'emerald', 'cobalt', 'copper', 'hologram', 'synthwave', 'velvet', 'prism', 'glitch', 'jade', 'flame', 'frost', 'nebula', 'chrome', 'studio', 'orbit', 'vibe', 'spectrum']);
    const DARK_IDS = new Set(['midnight', 'ink', 'slate', 'carbon', 'obsidian', 'vinyl', 'goldvinyl', 'moon', 'pulse', 'studio', 'prism', 'glitch', 'cyber', 'chrome', 'grid']);
    const VIBRANT_IDS = new Set(['sunset', 'neon', 'pride', 'aurora', 'rose', 'ember', 'candy', 'crimson', 'lime', 'rainwave', 'sunbars', 'lava', 'sakura', 'hologram', 'synthwave', 'flame', 'nebula', 'vibe', 'spectrum', 'bolt', 'heart', 'play']);
    const MINIMAL_IDS = new Set(['classic', 'mono', 'snow', 'arctic', 'frost', 'slate', 'carbon', 'ink', 'obsidian', 'chrome', 'dots', 'bars', 'wave', 'note', 'ripple']);
    const CATS = [['all', `All (${all.length})`], ['new', 'New'], ['dark', 'Dark'], ['vibrant', 'Vibrant'], ['minimal', 'Minimal']];
    let activeCat = 'all';
    const catBar = html(`<div class="ix-icon-cats">${CATS.map(([k, l]) => `<button type="button" class="chip ${k === 'all' ? 'active' : ''}" data-cat="${k}">${esc(l)}</button>`).join('')}</div>`);
    s.appendChild(catBar);

    const tools = html(`<div class="ix-icon-tools">
      <label class="ix-icon-search">${icon('search', 16)}<input type="search" placeholder="Search ${all.length} icons…" autocomplete="off" /></label>
      <button class="ix-surprise" type="button">Surprise me</button>
    </div>`);
    s.appendChild(tools);
    s.appendChild(b);
    b.className = 'pz-icons ix-icons';

    const paint = (id) => {
      $$('.pz-icon', b).forEach((x) => { x.classList.toggle('on', x.dataset.id === id); x.classList.remove('is-busy'); });
      const img = $('.ix-mock-app img', hero);
      const nm = $('.ix-cur-name', hero);
      if (img) {
        img.src = `ios/icons/${encodeURIComponent(id)}.png`;
        img.classList.remove('pop');
        void img.offsetWidth;
        img.classList.add('pop');
      }
      if (nm) nm.textContent = metaById(id).name;
    };

    all.forEach((ic) => {
      const el = html(`<button class="pz-icon" type="button" data-id="${esc(ic.id)}" data-name="${esc(ic.name.toLowerCase())}"><img src="ios/icons/${esc(ic.id)}.png" alt="" loading="lazy" /><span>${esc(ic.name)}</span><i>${icon('check', 14)}</i></button>`);
      el.addEventListener('click', async () => {
        if (busy) { UI.toast('Still switching icon…'); return; }
        if (el.classList.contains('on')) return;
        const p = getAudioPlug();
        if (!p) { showErr('iPhone plugin unavailable', 'App icon switching works in the Aurora iPhone app.', { cap: !!window.Capacitor }); return; }
        busy = true;
        showErr('');
        el.classList.add('is-busy');
        setStatus(`Switching to ${ic.name}…`);
        SpotUI.haptic('select');
        try {
          const reqName = ic.id === 'classic' ? '' : 'AppIcon-' + ic.id;
          const r = await withTimeout(
            p.setIcon({ name: reqName }),
            8000,
            'Timed out waiting for iOS to answer. Restart your iPhone and try again.'
          );
          if (r && r.ok) {
            cur = ic.id;
            paint(ic.id);
            State.setSetting('appIcon', ic.id);
            SpotUI.haptic('success');
            setStatus(`Active · ${ic.name}${iosVer ? ' · iOS ' + iosVer : ''}`);
            if (!r.already) UI.toast(`Icon changed to ${ic.name}`);
          } else {
            const msg = (r && r.error) || 'iOS didn\'t change the icon.';
            showErr('Couldn\'t switch icon', msg, r || { requested: reqName });
            setStatus('Switch failed — see details below');
            UI.toast(msg, 4500);
          }
        } catch (e) {
          const msg = (e && e.message) || String(e);
          showErr('Couldn\'t switch icon', msg, { error: msg, ios: iosVer, registered, supported });
          setStatus('Switch failed — see details below');
          UI.toast(msg, 4500);
        } finally {
          busy = false;
          el.classList.remove('is-busy');
        }
      });
      b.appendChild(el);
    });
    paint(cur);

    const searchInput = $('input', tools);
    const applyFilter = () => {
      const q = searchInput.value.trim().toLowerCase();
      $$('.pz-icon', b).forEach((el) => {
        const id = el.dataset.id;
        const matchQ = !q || el.dataset.name.includes(q) || id.includes(q);
        const matchCat = activeCat === 'all'
          || (activeCat === 'new' && NEW_IDS.has(id))
          || (activeCat === 'dark' && DARK_IDS.has(id))
          || (activeCat === 'vibrant' && VIBRANT_IDS.has(id))
          || (activeCat === 'minimal' && MINIMAL_IDS.has(id));
        el.hidden = !(matchQ && matchCat);
      });
    };
    searchInput.oninput = applyFilter;
    $$('.chip', catBar).forEach((chip) => {
      chip.onclick = () => {
        activeCat = chip.dataset.cat;
        $$('.chip', catBar).forEach((c) => c.classList.toggle('active', c === chip));
        SpotUI.haptic('select');
        applyFilter();
      };
    });
    $('.ix-surprise', tools).onclick = () => {
      if (busy) return;
      const now = ($('.pz-icon.on', b) || {}).dataset?.id || cur;
      const pool = all.filter((i) => i.id !== now);
      if (!pool.length) return;
      const ic = pool[Math.floor(Math.random() * pool.length)];
      activeCat = 'all';
      $$('.chip', catBar).forEach((c) => c.classList.toggle('active', c.dataset.cat === 'all'));
      searchInput.value = '';
      applyFilter();
      const el = $(`.pz-icon[data-id="${ic.id}"]`, b);
      if (el) { el.scrollIntoView({ block: 'center', behavior: 'smooth' }); el.click(); }
    };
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
      ['Peach', '#ffb38a'], ['Apricot', '#ffc86b'], ['Mango', '#ff9f1c'], ['Seafoam', '#7df0c4'], ['Cyan', '#22d3ee'], ['Cobalt', '#2f6bff'], ['Periwinkle', '#8b9dff'], ['Grape', '#8b5cf6'], ['Magenta', '#e11dff'], ['Hot pink', '#ff2e93'], ['Cherry', '#e11d48'], ['Brick', '#d9552b'], ['Sand', '#e6cf9f'], ['Olive', '#a3b83c'], ['Moss', '#6fae4f'], ['Steel', '#8fa3b8'],
      ['Electric', '#00f5ff'], ['Chartreuse', '#c6ff00'], ['Neon mint', '#5ef0a8'], ['Champagne', '#f2cfa6'], ['Vermilion', '#ff4d2e'], ['Copper', '#f2a666'], ['Blush', '#ff9ec4'], ['Mist', '#cdd8eb'],
    ], 'accent');
    pick('Background', 'The color behind everything', [
      ['Dark', '#121212'], ['Black', '#000000'], ['Graphite', '#1c1c1e'], ['Midnight', '#0b1020'], ['Navy', '#0a1628'], ['Plum', '#140d1c'], ['Wine', '#1a0a10'], ['Forest', '#08140d'],
      ['Coffee', '#150e09'], ['Ink blue', '#06121f'], ['Teal', '#061a1a'], ['Slate', '#161a22'],
      ['Charcoal', '#202024'], ['Espresso', '#0d0806'], ['Aubergine', '#1a0d22'], ['Deep sea', '#04141c'], ['Pine', '#0a1a12'], ['Burgundy', '#220810'], ['Indigo night', '#0a0a24'], ['Warm gray', '#1b1917'], ['Cocoa', '#1c120c'], ['Steel blue', '#111a26'],
      ['Obsidian', '#050507'], ['Night sky', '#060c18'], ['Moss dark', '#040d0a'], ['Velvet', '#12040a'], ['Graphite blue', '#0f141e'], ['Synth dusk', '#110421'],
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
      $('input', el).onchange = (e) => { SpotUI.haptic('select'); setSX(k, e.target.checked); if (k === 'dynAccent') trackAccent(); };
      b.appendChild(el);
    });
  }
  function deviceCard() {
    const d = dev();
    if (!d) return null;
    const i = d.info, c = canDo();
    const eff = effective(SX());
    const notes = [];
    notes.push(`${c.altIcons ? '✓' : '✕'} Home Screen icons`);
    notes.push(`${c.glass ? '✓' : '✕'} Frosted glass bars`);
    notes.push(`${c.zoom ? '✓' : '✕'} Text size`);
    const light = SX().adapt && (i.tier === 'low' || i.lowPower);
    const el = html(`<div class="ix-dev"><span class="ix-dev-ic">${icon('phone', 22)}</span><span class="ix-dev-t"><b>${esc(d.describe())}</b><small>${notes.join('  ')}</small>${light ? `<small class="ix-dev-warn">${i.lowPower ? 'Low Power Mode is on' : 'Older iPhone'}: moving backgrounds and film grain are paused to save battery.</small>` : ''}</span></div>`);
    return el;
  }
  function styleTab(body) {
    const dc = deviceCard(); if (dc) body.appendChild(dc);
    const c = canDo();
    const only = (list, key, ok) => list.filter((o) => ok || o[0] !== key);
    choice(body, 'Cover shape', 'Album and song art everywhere', 'cover', [['default', 'Default'], ['square', 'Square'], ['rounded', 'Rounded'], ['soft', 'Extra round'], ['circle', 'Circle']]);
    choice(body, 'Cover filter', 'A color effect on all artwork', 'imgFx', [['none', 'None'], ['vivid', 'Vivid'], ['warm', 'Warm'], ['cool', 'Cool'], ['fade', 'Faded'], ['mono', 'Black & white']]);
    choice(body, 'Home cards', 'Size of the cards on Home', 'cards', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']]);
    choice(body, 'Density', 'How much fits on screen', 'density', [['compact', 'Compact'], ['cozy', 'Cozy'], ['roomy', 'Roomy']]);
    if (c.zoom) choice(body, 'Text size', 'Everything inside pages', 'textSize', [['90', 'Small'], ['100', 'Default'], ['110', 'Large'], ['120', 'Larger']]);
    choice(body, 'Headings', 'Section titles like "Made for you"', 'heads', [['normal', 'Normal'], ['caps', 'Small caps'], ['accent', 'Accent color'], ['underline', 'Underlined']]);
    choice(body, 'Filter chips', 'The chips on Home, Library and Search', 'chips', [['pill', 'Pill'], ['square', 'Square'], ['outline', 'Outline']]);
    choice(body, 'Corners', 'Cards, sheets and the mini player', 'corners', [['sharp', 'Sharp'], ['normal', 'Normal'], ['soft', 'Soft']]);
    choice(body, 'Background', 'Behind everything', 'bgStyle', [['solid', 'Solid'], ['glow', 'Top glow'], ['gradient', 'Gradient'], ['aurora', 'Moving aurora'], ['dots', 'Dots']]);
    choice(body, 'Tab bar', 'The bar at the bottom', 'tabbar', only([['labels', 'Icons + names'], ['icons', 'Icons only'], ['glass', 'Frosted glass']], 'glass', c.glass));
    choice(body, 'Tab bar layout', 'Edge-to-edge or a floating pill', 'tabStyle', only([['default', 'Default'], ['float', 'Floating pill']], 'float', c.glass));
    choice(body, 'Active tab', 'How the tab you are on stands out', 'tabActive', [['none', 'Default'], ['pill', 'Pill'], ['dot', 'Dot'], ['accent', 'Accent color']]);
    choice(body, 'Song rows', 'How lists of songs look', 'rowStyle', [['plain', 'Plain'], ['cards', 'Cards'], ['glass', 'Glass cards'], ['accent', 'Accent edge']]);
    choice(body, 'Now Playing cover size', 'The big cover while playing', 'npSize', [['small', 'Small'], ['default', 'Default'], ['large', 'Large']]);
    choice(body, 'Now Playing cover shadow', 'Depth behind the big artwork', 'npArtShadow', [['normal', 'Default'], ['glow', 'Accent glow'], ['flat', 'Flat']]);
    choice(body, 'Lyrics style', 'Preview and full-screen lyrics', 'lyricsStyle', [['default', 'Default'], ['big', 'Big & bold'], ['center', 'Centered']]);
    choice(body, 'Now Playing text', 'Song name and artist', 'npAlign', [['left', 'Left'], ['center', 'Centered']]);
    choice(body, 'Song name size', 'In Now Playing', 'titleSize', [['small', 'Small'], ['normal', 'Normal'], ['big', 'Big']]);
    choice(body, 'Progress knob', 'The dot you drag', 'progKnob', [['hidden', 'Hidden'], ['default', 'Default'], ['big', 'Big']]);
    choice(body, 'Tab icon size', 'Bigger is easier to hit', 'tabSize', [['small', 'Small'], ['normal', 'Normal'], ['large', 'Large']]);
    choice(body, 'Mini player', 'The player above the tab bar', 'mini', only([['solid', 'Solid'], ['glass', 'Frosted glass'], ['accent', 'Accent color'], ['float', 'Floating']], 'glass', c.glass));
    choice(body, 'Play button', 'The big green button', 'playBtn', [['round', 'Round'], ['rounded', 'Rounded'], ['square', 'Square'], ['pill', 'Wide pill']]);
    choice(body, 'Now Playing background', 'Behind the big cover', 'npBg', [['album', 'Album colors'], ['accent', 'Accent color'], ['black', 'Pure black']]);
    choice(body, 'Progress bar', 'In Now Playing', 'bar', [['thin', 'Thin'], ['default', 'Default'], ['thick', 'Thick'], ['gradient', 'Gradient'], ['rainbow', 'Rainbow']]);
    choice(body, 'Text weight', 'Titles and headings', 'weight', [['light', 'Light'], ['normal', 'Normal'], ['bold', 'Heavy']]);
    choice(body, 'Motion', 'Animations in the app', 'motion', [['full', 'Full'], ['calm', 'Calm'], ['off', 'Off']]);
    choice(body, 'Haptics', 'Taps you can feel', 'haptics', [['on', 'On'], ['light', 'Light only'], ['off', 'Off']]);
    toggles(body, 'Color', [
      ['dynAccent', 'Accent follows the album', 'Buttons and highlights take the color of the cover that is playing'],
    ]);
    toggles(body, 'Now Playing', [
      ['vinyl', 'Spinning vinyl', 'A round cover that spins while music plays'], ['npGlow', 'Cover glow', 'An accent-colored glow behind the cover'], ['outline', 'Accent outline on covers', 'A thin colored ring around art'],
    ]);
    toggles(body, 'Effects', [
      ['glowPlay', 'Glow on the playing song', 'The cover of what\'s playing gets an accent glow'], ['shadow', 'Cover shadows', 'Art floats above the page'],
      ['cardGlow', 'Ambient card glow', 'Soft accent shadow behind album and playlist covers'],
      ['grain', 'Film grain', 'A touch of texture over everything'], ['dividers', 'Row dividers', 'Thin lines between songs'], ['bigCovers', 'Bigger covers', 'Larger art on cards and rows'], ['tint', 'Accent tab bar line', 'A colored line above the tab bar'],
      ['coverRing', 'Accent ring around the cover', 'A double ring of your accent color in Now Playing'], ['tabBlur', 'See-through tab bar', 'Blurs what scrolls behind the tab bar'], ['nowGlowRow', 'Highlight the playing row', 'A soft accent wash behind the song that is playing'],
      ['hideRowArt', 'Text-only song lists', 'Hide the small covers next to songs'], ['hideChips', 'Hide Home filter chips', 'A cleaner top of Home'],
    ]);
    toggles(body, 'This iPhone', [
      ['adapt', 'Auto-adjust for my iPhone', 'Pause heavy effects on older iPhones and in Low Power Mode'],
    ]);
    const r = html('<button class="pz-reset">Reset Style to default</button>');
    r.onclick = () => { State.setSetting('sx', undefined); applySX(); trackAccent(); UI.toast('Style reset'); App.render(true); };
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
    window.addEventListener('aurora-device', applySX);
    // haptics setting
    try {
      if (typeof native !== 'undefined' && native.haptic && !native.__sxh) {
        const hf = native.haptic; native.__sxh = true;
        native.haptic = (kind) => { const m = SX().haptics; if (m === 'off') return; return hf.call(native, m === 'light' ? 'light' : kind); };
      }
    } catch {}
    try { Player.on && Player.on('track', trackAccent); trackAccent(); } catch {}
    if (typeof Personalize !== 'undefined' && Personalize.apply && !Personalize.__sx) { const pf = Personalize.apply; Personalize.__sx = true; Personalize.apply = (...a) => { const r = pf.apply(Personalize, a); try { applySX(); } catch {} return r; }; }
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
          const ban = html(`<button class="ix-banner"><img src="ios/icons/${esc(S().appIcon || 'classic')}.png" alt="" /><span><b>Change your app icon</b><small>${(icons && icons.length) || 71} icons for your Home Screen</small></span>${icon('chevronRight', 18)}</button>`);
          ban.onclick = () => App.go('store', 'ix-icons');
          body.prepend(ban);
          const lk = html(`<button class="ix-banner ix-banner2"><span class="ix-b-ic">🎭</span><span><b>Looks</b><small>${LOOKS.length} one-tap styles for the whole app</small></span>${icon('chevronRight', 18)}</button>`);
          lk.onclick = () => App.go('store', 'ix-looks');
          ban.after(lk);
        }
        return out;
      },
    });
  }
  return { install, applySX };
})();
