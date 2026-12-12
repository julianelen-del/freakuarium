window.Pecera = window.Pecera || {};

(function() {
  const BAD = ['puto', 'puta', 'mierda', 'boludo', 'pelotudo', 'idiota', 'estupido', 'imbecil', 'matar', 'muerte', 'suicid', 'violar', 'nazi', 'fuck', 'shit', 'bitch', 'kill', 'idiot', 'asshole', 'moron'];
  const reported = new Set();
  let items = [], curCat = 'all', searchTxt = '', statusMsg = '';

  function getCfg() { return Pecera.Comunidad?.SUPABASE_CFG || {}; }
  function sbHeaders(extra) {
    const k = getCfg().anonKey || '';
    return Object.assign({ apikey: k, Authorization: 'Bearer ' + k }, extra || {});
  }
  function isCleanText(s) {
    const norm = (s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]/g, '');
    return !BAD.some(w => norm.includes(w));
  }

  function compressDataUrl(srcUrl) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = 960; c.height = 540;
          c.getContext('2d').drawImage(img, 0, 0, 960, 540);
          resolve(c.toDataURL('image/jpeg', 0.76));
        } catch { reject(new Error('tainted')); }
      };
      img.onerror = () => reject(new Error('load'));
      img.src = srcUrl;
    });
  }

  function render() {
    const grid = document.getElementById('gal-grid'), st = document.getElementById('gal-status');
    if (st) st.textContent = statusMsg || (Pecera.lang === 'es' ? `🌟 Mostrando creaciones de la comunidad (${items.length})` : `🌟 Community creations (${items.length})`);
    document.querySelectorAll('.gal-tab').forEach(b => b.classList.toggle('active', b.dataset.cat === curCat));
    if (!grid) return;

    const q = searchTxt.trim().toLowerCase();
    const filtered = items.filter(it => {
      if (reported.has(it.id)) return false;
      if (curCat !== 'all' && it.kind !== curCat) return false;
      if (!q) return true;
      return (it.title + ' ' + it.author + ' ' + (it.summary || '')).toLowerCase().includes(q);
    });

    if (!filtered.length) {
      grid.innerHTML = `<div style="grid-column:1/-1;text-align:center;padding:24px;opacity:0.75">${Pecera.lang === 'es' ? 'Todavía no hay creaciones en esta categoría. ¡Subí la primera desde Crear!' : 'No creations here yet. Publish the first one!'}</div>`;
      return;
    }

    const icons = { fish: '🐠', prop: '⚓', tank: '🖼️' };
    const catName = { fish: 'Criatura', prop: 'Accesorio', tank: 'Pecera' };
    grid.innerHTML = filtered.map(it => {
      const thumb = it.kind === 'tank' && it.payload?.img
        ? `<img src="${it.payload.img}" alt="" style="width:100%;aspect-ratio:16/9;object-fit:cover;border:2px solid #0b0d0a;border-radius:7px" />`
        : `<div style="font-size:32px;text-align:center;padding:6px 0">${icons[it.kind] || '✨'}</div>`;
      return `
        <div class="gal-card">
          ${thumb}
          <div style="font-family:Bangers,sans-serif;font-size:18px;color:#ffd34e">${it.title}</div>
          <div style="font-size:12.5px;color:#b7ff3c">${catName[it.kind] || it.kind} · Por: ${it.author}</div>
          <div style="font-size:12.5px;opacity:0.85;flex:1">${it.summary || ''}</div>
          <div style="display:flex;gap:5px;margin-top:4px">
            <button class="adopt" style="flex:1;justify-content:center" onclick="Pecera.Galeria.install(${it.id})">⬇️ Usar</button>
            <button class="mini-btn" onclick="Pecera.Galeria.report(${it.id})" title="Reportar">🚩</button>
          </div>
        </div>`;
    }).join('');
  }

  async function fetchGallery() {
    const cfg = getCfg();
    if (!cfg.url || !cfg.anonKey) { statusMsg = '⚠️ Supabase no configurado'; render(); return; }
    statusMsg = Pecera.lang === 'es' ? '⏳ Cargando galería...' : '⏳ Loading gallery...';
    render();
    try {
      const res = await fetch(`${cfg.url}/rest/v1/pecera_galeria?select=id,kind,title,author,summary,payload,created_at&order=id.desc&limit=60`, { headers: sbHeaders() });
      if (!res.ok) { statusMsg = `⚠️ Error al cargar galería (${res.status})`; render(); return; }
      items = await res.json();
      statusMsg = '';
      render();
    } catch {
      statusMsg = '⚠️ Sin conexión con Supabase'; render();
    }
  }

  async function publishItem(kind, title, summary, rawPayload) {
    const cfg = getCfg();
    if (!cfg.url || !cfg.anonKey) return;
    const author = Pecera.API ? Pecera.API.getCreator() : 'Anónimo';
    const cleanTitle = (title || 'Sin nombre').trim().slice(0, 32);
    if (!isCleanText(cleanTitle) || !isCleanText(author)) { alert('⚠️ Nombre bloqueado por moderación.'); return; }

    let payload = rawPayload;
    if (kind === 'tank') {
      try {
        const compressed = await compressDataUrl(rawPayload.img);
        payload = { theme: rawPayload.theme || 'clasica', img: compressed };
      } catch {
        alert(Pecera.lang === 'es'
          ? 'Primero subí tu imagen de pecera con "🖼️ Subir Imagen" antes de publicarla en la Galería.'
          : 'Upload your tank image first using "Upload Image" before publishing.');
        return;
      }
    }

    try {
      const res = await fetch(`${cfg.url}/rest/v1/pecera_galeria`, {
        method: 'POST',
        headers: sbHeaders({ 'Content-Type': 'application/json', Prefer: 'return=minimal' }),
        body: JSON.stringify({ kind, title: cleanTitle, author: author.slice(0, 24), summary: (summary || '').slice(0, 90), payload })
      });
      if (res.ok) {
        alert(Pecera.lang === 'es' ? `✅ ¡"${cleanTitle}" publicado gratis en la Galería!` : `✅ "${cleanTitle}" published to Gallery!`);
      } else {
        alert(`⚠️ No se pudo publicar (${res.status})`);
      }
    } catch {
      alert('⚠️ Sin conexión con Supabase.');
    }
  }

  function install(id) {
    const it = items.find(x => x.id === id);
    if (!it || !Pecera.API) return;
    if (it.kind === 'fish') {
      if (Pecera.API.getFishes().length >= Pecera.Vida.MAX_POPULATION) {
        alert(Pecera.lang === 'es' ? 'Tu pecera está llena (máx 14). Exportá o liberá espacio primero.' : 'Your tank is full (max 14).');
        return;
      }
      Pecera.API.importMessengerFish(it.payload);
      Pecera.Galeria.close();
      Pecera.setMode('tank');
    } else if (it.kind === 'prop') {
      Pecera.API.addCustomProp(Object.assign({}, it.payload));
      Pecera.Galeria.close();
      Pecera.setMode('tank');
    } else if (it.kind === 'tank') {
      Pecera.API.setCustomTankImage(it.payload.theme || 'clasica', it.payload.img);
      Pecera.Galeria.close();
      Pecera.setMode('tank');
    }
  }

  Pecera.Galeria = {
    open: () => { document.getElementById('galeria-modal').classList.add('open'); fetchGallery(); },
    close: () => document.getElementById('galeria-modal').classList.remove('open'),
    setCat: c => { curCat = c; render(); },
    setSearch: s => { searchTxt = s; render(); },
    refresh: fetchGallery,
    install,
    report: id => { reported.add(id); statusMsg = '🚩 Creación reportada y ocultada.'; render(); },
    publishItem
  };
})();