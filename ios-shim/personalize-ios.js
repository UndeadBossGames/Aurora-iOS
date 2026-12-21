// Aurora for iPhone: Personalize. Make the app yours: the home-screen icon, the accent color,
// the background, the Now Playing look and which shelves Home shows. Also the home of the AI DJ
// and connected apps (Last.fm, stats.fm) settings, which those modules add as sections.
const Personalize = (() => {
  const Cap = window.Capacitor || {};
  const plug = Cap.registerPlugin ? Cap.registerPlugin('AuroraAudio') : null;
  const ACCENTS = [
    ['Aurora green', '#1ed760'], ['Mint', '#2de2c9'], ['Lavender', '#9b8bff'], ['Ocean', '#3d9bff'],
    ['Sunset', '#ff7a45'], ['Rose', '#ff5c93'], ['Gold', '#f2c14e'], ['Ruby', '#ff3b4f'], ['Lime', '#b4f03c'], ['Ice', '#e8f1ff'],
  ];
  const BACKGROUNDS = [
    ['Dark', '#121212', 'The classic'], ['Black', '#000000', 'Pure black, easy on OLED screens'], ['Midnight', '#0b1020', 'A deep blue night'], ['Plum', '#140d1c', 'A hint of purple'],
  ];
  const NP_STYLES = [['color', 'Artwork colors', 'A color from the cover fades into the background'], ['blur', 'Blurred artwork', 'The cover, softly blurred behind everything'], ['plain', 'Plain', 'Just your background color']];
  const HOME_SHELVES = ['Jump back in', 'Recents', 'Your top mixes', 'Recommended Stations', 'Your playlists', 'Recently added', 'Your favorite artists', 'Your videos', 'Artists with videos'];
  const sections = {};   // other modules add their own pages (AI DJ, connected apps)
  let icons = null;

  const S = () => State.settings();
  const hex2rgb = (h) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
  const lum = (h) => { const [r, g, b] = hex2rgb(h); return (0.299 * r + 0.587 * g + 0.114 * b) / 255; };

  // ---- apply the look everywhere ----
  function apply() {
    const s = S(), b = document.body;
    const acc = s.accent || '#1ed760';
    b.style.setProperty('--sp-green', acc);
    b.style.setProperty('--accent', acc);
    b.style.setProperty('--accent-hover', acc);
    b.style.setProperty('--sp-on-accent', lum(acc) > 0.6 ? '#000' : lum(acc) > 0.45 ? '#000' : '#fff');
    const bg = s.appBg || '#121212';
    b.style.setProperty('--sp-bg', bg);
    b.style.setProperty('--bg', bg);
    b.dataset.npStyle = s.npStyle || 'color';
    document.querySelector('meta[name=theme-color]') && document.querySelector('meta[name=theme-color]').setAttribute('content', bg);
  }

  async function loadIcons() {
    if (icons) return icons;
    try { icons = await (await fetch('ios/icons/icons.json')).json(); } catch { icons = []; }
    return icons;
  }
  async function currentIcon() {
    try { const r = await plug.getIcon(); return { supported: r.supported !== false, id: String(r.name || '').replace(/^AppIcon-/, '') || 'classic' }; } catch { return { supported: false, id: 'classic' }; }
  }

  // ---- the page ----
  const view = {
    live: false,
    async render(root) {
      const s = S();
      const el = html(`<div class="pz">
        <div class="sp-page-head"><h1>Personalize</h1><span>Make Aurora yours</span></div>
        <section class="pz-sec"><h2>App icon</h2><p>Pick the icon on your Home Screen.</p><div class="pz-icons"></div></section>
        <section class="pz-sec"><h2>Accent color</h2><p>Buttons, progress bars and highlights.</p><div class="pz-swatches"></div></section>
        <section class="pz-sec"><h2>Background</h2><div class="pz-bgs"></div></section>
        <section class="pz-sec"><h2>Now Playing</h2><div class="pz-list pz-np"></div></section>
        <section class="pz-sec"><h2>Home</h2><p>Choose which shelves show up on Home.</p><div class="pz-list pz-home"></div></section>
        <section class="pz-sec"><h2>Feel</h2><div class="pz-list pz-feel"></div></section>
        <div class="pz-more"></div>
        <button class="pz-reset">Reset to the original look</button>
      </div>`);
      root.appendChild(el);

      // icons
      const getPlug = () => {
        const c = window.Capacitor || {};
        return (c.registerPlugin && c.registerPlugin('AuroraAudio')) || (c.Plugins && c.Plugins.AuroraAudio) || plug || null;
      };
      const withTimeout = (p, ms, msg) => new Promise((res, rej) => { const t = setTimeout(() => rej(new Error(msg)), ms); Promise.resolve(p).then((v) => { clearTimeout(t); res(v); }, (e) => { clearTimeout(t); rej(e); }); });
      const grid = $('.pz-icons', el);
      const [list, cur] = await Promise.all([loadIcons(), currentIcon()]);
      if (!cur.supported) $('.pz-icons', el).closest('.pz-sec').appendChild(html('<p>iOS reports icon switching as off for this install. Try a pick anyway; if it fails, update to the newest Aurora build.</p>'));
      const paintIcons = (sel) => $$('.pz-icon', grid).forEach((b) => { b.classList.toggle('on', b.dataset.id === sel); b.classList.remove('is-busy'); });
      let iconBusy = false;
      list.forEach((ic) => {
        const b = html(`<button class="pz-icon" type="button" data-id="${esc(ic.id)}"><img src="ios/icons/${esc(ic.id)}.png" alt="" loading="lazy" /><span>${esc(ic.name)}</span><i>${icon('check', 14)}</i></button>`);
        b.addEventListener('click', async () => {
          if (iconBusy) { UI.toast('Still switching icon…'); return; }
          if (b.classList.contains('on')) return;
          const p = getPlug();
          if (!p) { UI.toast('App icon switching works on the iPhone app.'); return; }
          iconBusy = true;
          b.classList.add('is-busy');
          SpotUI.haptic('select');
          try {
            const r = await withTimeout(p.setIcon({ name: ic.id === 'classic' ? '' : 'AppIcon-' + ic.id }), 8000, 'Timed out waiting for iOS to answer.');
            if (r && r.ok) { paintIcons(ic.id); State.setSetting('appIcon', ic.id); SpotUI.haptic('success'); if (!r.already) UI.toast(`Icon changed to ${ic.name}`); }
            else UI.toast((r && r.error) || 'Couldn\'t change the icon', 4500);
          } catch (e) {
            UI.toast((e && e.message) || 'Couldn\'t change the icon', 4500);
          } finally {
            iconBusy = false;
            b.classList.remove('is-busy');
          }
        });
        grid.appendChild(b);
      });
      paintIcons(cur.id);

      // accent
      const sw = $('.pz-swatches', el);
      ACCENTS.forEach(([name, c]) => {
        const b = html(`<button class="pz-swatch" style="--c:${c}" aria-label="${esc(name)}"><span></span><small>${esc(name)}</small></button>`);
        b.classList.toggle('on', (s.accent || '#1ed760') === c);
        b.onclick = () => { SpotUI.haptic('select'); State.setSetting('accent', c); apply(); $$('.pz-swatch', sw).forEach((x) => x.classList.toggle('on', x === b)); };
        sw.appendChild(b);
      });

      // background
      const bgs = $('.pz-bgs', el);
      BACKGROUNDS.forEach(([name, c, sub]) => {
        const b = html(`<button class="pz-bg" style="--c:${c}"><span class="pz-bg-prev"><i></i><i></i><i></i></span><b>${esc(name)}</b><small>${esc(sub)}</small></button>`);
        b.classList.toggle('on', (s.appBg || '#121212') === c);
        b.onclick = () => { SpotUI.haptic('select'); State.setSetting('appBg', c); apply(); $$('.pz-bg', bgs).forEach((x) => x.classList.toggle('on', x === b)); };
        bgs.appendChild(b);
      });

      // now playing
      const np = $('.pz-np', el);
      NP_STYLES.forEach(([id, name, sub]) => {
        const b = html(`<button class="pz-row"><span><b>${esc(name)}</b><small>${esc(sub)}</small></span><i class="pz-radio"></i></button>`);
        b.classList.toggle('on', (s.npStyle || 'color') === id);
        b.onclick = () => { SpotUI.haptic('select'); State.setSetting('npStyle', id); apply(); $$('.pz-row', np).forEach((x) => x.classList.toggle('on', x === b)); };
        np.appendChild(b);
      });

      // home shelves
      const home = $('.pz-home', el);
      HOME_SHELVES.forEach((name) => {
        const on = !(s.hiddenShelves || []).includes(name);
        const b = html(`<label class="pz-row"><span><b>${esc(name)}</b></span><input type="checkbox" class="toggle" ${on ? 'checked' : ''} /></label>`);
        $('input', b).onchange = (e) => {
          const hid = new Set(S().hiddenShelves || []);
          if (e.target.checked) hid.delete(name); else hid.add(name);
          State.setSetting('hiddenShelves', [...hid]);
          SpotUI.haptic('select');
        };
        home.appendChild(b);
      });

      // feel
      const feel = $('.pz-feel', el);
      [['haptics', 'Haptic feedback', 'Little taps when you press buttons', true], ['animatedCovers', 'Moving backgrounds', 'Gentle motion on headers and the DJ', true]].forEach(([k, name, sub, def]) => {
        const on = s[k] === undefined ? def : !!s[k];
        const b = html(`<label class="pz-row"><span><b>${esc(name)}</b><small>${esc(sub)}</small></span><input type="checkbox" class="toggle" ${on ? 'checked' : ''} /></label>`);
        $('input', b).onchange = (e) => { State.setSetting(k, e.target.checked); document.body.classList.toggle('pz-still', S().animatedCovers === false); };
        feel.appendChild(b);
      });

      // DJ, connected apps...
      const more = $('.pz-more', el);
      [['sound', 'Sound & Equalizer', 'EQ presets, bass, balance and more', 'volHigh'], ['dj', 'AI DJ', 'A voice that introduces your songs', 'mic'], ['connect', 'Connected apps', 'Last.fm and stats.fm', 'link'], ['store', 'Store', 'Icons, themes, fonts and styles', 'bag']].forEach(([v, t, sub, ic]) => {
        if (v !== 'store' && !(v === 'sound' ? Views.sound : sections[v])) return;
        const b = html(`<button class="pz-entry"><span class="pz-entry-ic">${icon(ic, 22)}</span><span><b>${t}</b><small>${sub}</small></span>${icon('chevronRight', 18)}</button>`);
        b.onclick = () => App.go(v === 'dj' ? 'djpage' : v === 'connect' ? 'connectpage' : v);
        more.appendChild(b);
      });

      $('.pz-reset', el).onclick = async () => {
        ['accent', 'appBg', 'npStyle', 'hiddenShelves'].forEach((k) => State.setSetting(k, undefined));
        apply();
        if (cur.supported) await plug.setIcon({ name: '' }).catch(() => {});
        UI.toast('Back to the original look');
        App.render(true);
      };
    },
  };

  function install() {
    Views.personalize = view;
    apply();
    State.on('settings', apply);
    document.body.classList.toggle('pz-still', S().animatedCovers === false);
    // haptics switch
    if (window.native && native.haptic) {
      const h = native.haptic.bind(native);
      native.haptic = (s) => (S().haptics === false ? Promise.resolve() : h(s));
    }
    // Settings: a big entry at the top
    const set = Views.settings;
    if (set && !set.__pz) {
      const r = set.render;
      Views.settings = Object.assign(Object.create(set), set, {
        __pz: true,
        render(root, ...a) {
          const out = r.call(this, root, ...a);
          const c = html(`<button class="pz-entry"><span class="pz-entry-ic">${icon('sparkle', 22)}</span><span><b>Personalize</b><small>App icon, colors, Home, AI DJ and connected apps</small></span>${icon('chevronRight', 18)}</button>`);
          c.onclick = () => App.go('personalize');
          root.prepend(c);
          return out;
        },
      });
    }
  }

  // a page of its own for something another module adds (AI DJ, connected apps)
  const pageFor = (id, title, sub) => ({ live: false, render(root) {
    root.appendChild(html(`<div class="sp-page-head"><h1>${title}</h1><span>${sub}</span></div>`));
    const f = sections[id]; const n = f && f(); if (n) { const w = html('<div class="pz"></div>'); w.appendChild(n); root.appendChild(w); }
  } });
  return { install, apply, addSection: (f, id) => { sections[id] = f; if (typeof Views !== 'undefined') Views[id === 'dj' ? 'djpage' : 'connectpage'] = pageFor(id, id === 'dj' ? 'AI DJ' : 'Connected apps', id === 'dj' ? 'A voice that introduces your songs' : 'Last.fm and stats.fm'); }, view };
})();
