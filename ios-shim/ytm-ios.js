// Aurora for iPhone: album and artist pages from YouTube Music. Search "Albums" or "Artists" in the
// Search tab, open one, then download a single song or the whole album.
const YtmPages = (() => {
  const cache = new Map();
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
      if (tracks.length) {
        body.appendChild(html(`<h2 class="sp-h2">${isAlbum ? 'Songs' : 'Popular songs'}</h2>`));
        tracks.forEach((t, i) => { const r = SpotViews.onlineRow(t); if (isAlbum) { const n = html(`<span class="ytm-n">${i + 1}</span>`); r.prepend(n); } body.appendChild(r); });
      }
      if (!isAlbum && (d.albums || []).length) {
        const groups = {};
        d.albums.forEach((a) => (groups[a.section || 'Albums'] = groups[a.section || 'Albums'] || []).push(a));
        Object.entries(groups).forEach(([name, list]) => {
          body.appendChild(html(`<h2 class="sp-h2">${esc(name)}</h2>`));
          const row = html('<div class="ytm-shelf"></div>');
          list.forEach((a) => {
            const c = html(`<button class="ytm-al"><img src="${esc(a.thumbnail || '')}" alt="" /><b>${esc(a.title)}</b><small>${esc(a.year || 'Album')}</small></button>`);
            c.onclick = () => { window.__ytmCard = a; App.go('ytm', a.id); };
            row.appendChild(c);
          });
          body.appendChild(row);
        });
      }
    },
  };
  function install() { Views.ytm = view; }
  return { install };
})();
