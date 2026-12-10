// Aurora for iPhone: album and artist pages from YouTube Music. Search "Albums" or "Artists" in the
// Search tab, open one, then download a single song or the whole album.
const YtmPages = (() => {
  const cache = new Map();
  const norm = (x) => String(x || '').toLowerCase().replace(/[^a-z0-9]+/g, '');
  const lead = (n) => String(n || '').split(/,| & | feat\.? /i)[0].trim();
  const view = {
    live: false,
    async render(root, id) {
      const card = window.__ytmCard && window.__ytmCard.id === id ? window.__ytmCard : { id, title: '', thumbnail: '' };
      const el = html(`<div class="ytm">
        <div class="ytm-head"><div class="ytm-art ${card.kind === 'artist' ? 'round' : ''}"><img src="${esc(card.thumbnail || '')}" alt="" /></div>
          <h1>${esc(card.title || 'Loading…')}</h1><p class="ytm-sub">${esc(card.kind === 'artist' ? 'Artist' : [card.channel, card.year].filter(Boolean).join(' • '))}</p>
          <div class="ytm-actions"></div></div>
        <div class="ytm-body"><div class="sp-online-wait"><span class="fl-spin sm"></span> Loading…</div></div>
      </div>`);
      root.appendChild(el);
      const body = $('.ytm-body', el);
      let d = cache.get(id);
      if (!d) {
        try { d = await native.dl.browse(id); cache.set(id, d); }
        catch (e) { body.innerHTML = `<div class="sp-noresults small"><span>${esc(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''))}</span></div>`; return; }
      }
      if (!el.isConnected) return;
      const isAlbum = d.type === 'album';
      $('h1', el).textContent = d.title || card.title;
      $('.ytm-sub', el).textContent = isAlbum ? [d.artist, (d.subtitle || '').split('•').pop().trim()].filter(Boolean).join(' • ') : 'Artist';
      if (d.thumbnail) $('.ytm-art img', el).src = d.thumbnail;
      const tracks = (d.tracks || []).map((t) => (isAlbum ? { ...t, album: d.title } : t));
      body.innerHTML = '';
      const acts = $('.ytm-actions', el);
      const all = html(`<button class="ytm-dl">${icon('dlOutline', 20)}<span>${isAlbum ? 'Download album' : 'Download top songs'}</span></button>`);
      all.onclick = async () => {
        if (!tracks.length) return;
        SpotUI.haptic('medium');
        let n = 0;
        for (const t of tracks) {
          try { await SpotViews.downloadOnline(t, 'audio-m4a'); n++; } catch {}
        }
        UI.toast(`Downloading ${n} song${n === 1 ? '' : 's'}`);
      };
      acts.appendChild(all);
      if (!tracks.length) body.appendChild(html('<div class="sp-noresults small"><span>No songs found on this page.</span></div>'));
      if (!isAlbum) {
        const mine = State.allTracks().filter((t) => norm(lead(t.artist)) === norm(d.title));
        if (mine.length) {
          const lib = html(`<button class="ytm-lib"><b>In your library</b><span>${mine.length} song${mine.length === 1 ? '' : 's'}</span>${icon('chevronRight', 18)}</button>`);
          lib.onclick = () => App.go('collection', 'artist:' + mine[0].artist);
          body.appendChild(lib);
        }
      }
      if (tracks.length) {
        body.appendChild(html(`<h2 class="sp-h2">${isAlbum ? 'Songs' : 'Popular songs'}</h2>`));
        const box = html('<div class="ytm-songs"></div>');
        const addRows = (list, from = 0) => list.forEach((t, i) => { const r = SpotViews.onlineRow(t); if (isAlbum) r.prepend(html(`<span class="ytm-n">${from + i + 1}</span>`)); box.appendChild(r); });
        addRows(tracks);
        body.appendChild(box);
        if (!isAlbum && d.moreId) {
          const more = html(`<button class="ytm-more">Show all songs</button>`);
          more.onclick = async () => {
            more.textContent = 'Loading…';
            try {
              const all = await native.dl.browse(d.moreId);
              const have = new Set(tracks.map((t) => t.id));
              const extra = (all.tracks || []).filter((t) => !have.has(t.id));
              box.innerHTML = ''; tracks.push(...extra); addRows(tracks);
              more.remove();
              all.tracks && all.tracks.length ? $('.ytm-dl span', el).textContent = `Download all ${tracks.length} songs` : 0;
            } catch (e) { more.textContent = 'Couldn\'t load. Tap to retry'; }
          };
          body.appendChild(more);
        }
      }
      if (!isAlbum && (d.albums || []).length) {
        const groups = {};
        d.albums.forEach((a) => (groups[a.section || 'Albums'] = groups[a.section || 'Albums'] || []).push(a));
        Object.entries(groups).forEach(([name, list]) => {
          body.appendChild(html(`<h2 class="sp-h2">${esc(name)}</h2>`));
          const row = html('<div class="ytm-shelf"></div>');
          list.forEach((a) => {
            const c = html(`<div class="ytm-al"><div class="ytm-al-img"><img src="${esc(a.thumbnail || '')}" alt="" /><button class="ytm-al-dl" aria-label="Download album">${icon('dlOutline', 20)}</button></div><b>${esc(a.title)}</b><small>${esc(a.year || 'Album')}</small></div>`);
            c.onclick = (e) => { if (e.target.closest('.ytm-al-dl')) { SpotUI.haptic('medium'); return downloadAlbum(a, $('.ytm-al-dl', c)); } window.__ytmCard = a; App.go('ytm', a.id); };
            row.appendChild(c);
          });
          body.appendChild(row);
        });
      }
    },
  };
  // find an artist online by name and open their full profile
  const found = new Map();
  async function openArtist(name) {
    const n = lead(name);
    if (!n || n === 'Unknown artist') return false;
    try {
      let hit = found.get(norm(n));
      if (!hit) {
        UI.toast(`Finding ${n}…`, 1500);
        const list = await native.dl.search(n, 'artists', 6);
        hit = list.find((r) => norm(r.title) === norm(n)) || list[0];
        if (hit) found.set(norm(n), hit);
      }
      if (!hit) throw new Error('not found');
      window.__ytmCard = hit; App.go('ytm', hit.id); return true;
    } catch { App.go('collection', 'artist:' + name); return false; }
  }
  async function downloadAlbum(a, btn) {
    try {
      btn && btn.classList.add('busy');
      const d = cache.get(a.id) || (cache.set(a.id, await native.dl.browse(a.id)), cache.get(a.id));
      let n = 0;
      for (const t of d.tracks || []) { try { await SpotViews.downloadOnline({ ...t, album: d.title }, 'audio-m4a'); n++; } catch {} }
      UI.toast(`Downloading ${n} song${n === 1 ? '' : 's'} from ${d.title}`);
    } catch (e) { UI.toast(String(e.message || e)); } finally { btn && btn.classList.remove('busy'); }
  }
  function install() { Views.ytm = view; }
  return { install, openArtist, downloadAlbum };
})();
