window.Pecera = window.Pecera || {};

(function() {
  const E = Pecera.Estilo, ADN = Pecera.ADN;
  let curTab = 'fish', guideOn = false;

  const draft = {
    name: 'Mutantito Pro', tribe: 'underground', bodyKind: 'pucho', tailKind: 'depredador',
    limbKind: 'pinzas', dorsalKind: 'pucho', colorKind: 'blob',
    cig: true, glasses: false, fangs: true, thirdEye: false, horns: true, shellBack: false,
    neon: false, sizeGene: 1.0, creator: ''
  };
  const propDraft = { kind: 'cofre', anim: 'bubbles' };

  const GEMINI_PROMPTS = {
    futbol: 'cancha de fútbol de potrero inundada con líneas de cal en la grava, arco chico con red rasgada a la izquierda, pelota pinchada con algas y banderín de córner',
    rock: 'sótano de recital punk rock inundado con amplificador viejo tirando burbujas a la izquierda, guitarra eléctrica rota en las piedras, pósters rasgados y luces violetas/rojas',
    nuclear: 'mundo post-nuclear radiactivo con barriles amarillos oxidados con símbolo nuclear goteando baba verde neón, tuberías rotas y siluetas de edificios en ruinas afuera',
    carcel: 'celda de cárcel subterránea inundada con paredes húmedas y días tachados, rejas gruesas de hierro detrás del vidrio, bola con cadena en la grava y foco colgando arriba',
    cabaret: 'cabaret retro de neón estilo cómic picaresco con cortinas de terciopelo bordó, luz neón roja/magenta, bola de espejos arriba, sillón corazón en el fondo y lápiz labial en el vidrio',
    espacio: 'laboratorio espacial y superficie lunar con cielo estrellado y planeta anillado atrás, platillo volador estrellado en la grava y cartel torcido de Área 51',
    oficina: 'oficina gris inundada con escritorio chueco y monitor viejo haciendo chispitas, taza rota que dice BOSS, papeles flotando y reloj de pared en las 17:59',
    clasica: 'pecera underground sucia con plantas de algas violeta y verde, piedras de colores y tacho de basura TRASH inclinado en el fondo'
  };

  function createPropMesh(p) {
    const root = new THREE.Group(), pivot = new THREE.Group(); root.add(pivot);
    const kind = p.kind || 'cofre';
    if (kind === 'cofre') {
      const woodTex = E.createSkinTex('#543014', '#8c5324', '#3b200c', false, 'rgba(20,10,4,0.28)');
      const box = E.addDetailPart(pivot, new THREE.BoxGeometry(0.82, 0.44, 0.54), { color: 0xffffff, map: woodTex }, 0.028); box.position.y = 0.22;
      const lid = E.addDetailPart(pivot, new THREE.CylinderGeometry(0.27, 0.27, 0.82, 12, 1, false, 0, Math.PI), { color: 0xffffff, map: woodTex }, 0.026);
      lid.rotation.z = Math.PI / 2; lid.rotation.x = -0.22; lid.position.set(0, 0.44, -0.04);
      [-0.26, 0.26].forEach(bx => { E.addDetailPart(pivot, new THREE.BoxGeometry(0.08, 0.46, 0.57), { color: 0xd9a838 }, 0.014).position.set(bx, 0.22, 0); });
      E.addDetailPart(pivot, new THREE.BoxGeometry(0.14, 0.16, 0.08), { color: 0xffe054 }, 0.015).position.set(0, 0.36, 0.28);
      for (let c = 0; c < 4; c++) { const cn = E.addDetailPart(pivot, new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), { color: 0xffe44a }, 0.012); cn.position.set(-0.2 + c * 0.13, 0.46, 0.18); cn.rotation.z = 0.3 * c; }
    } else if (kind === 'volcan') {
      const rockTex = E.createSkinTex('#282529', '#4f484f', '#211e21', false, 'rgba(15,12,15,0.32)');
      const cone = E.addDetailPart(pivot, new THREE.CylinderGeometry(0.26, 0.72, 0.92, 11), { color: 0xffffff, map: rockTex }, 0.032); cone.position.y = 0.46;
      for (let r = 0; r < 5; r++) { const a = r * 1.25; const rk = E.addDetailPart(pivot, new THREE.SphereGeometry(0.22, 8, 8), { color: 0x453e45 }, 0.02); rk.position.set(Math.cos(a) * 0.55, 0.14, Math.sin(a) * 0.45); }
      const lava = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ color: 0xff6224 })); lava.scale.set(1, 0.45, 1); lava.position.y = 0.90; pivot.add(lava);
    } else if (kind === 'barco') {
      const hullTex = E.createSkinTex('#355c54', '#6b4928', '#3d2814', false, 'rgba(20,14,8,0.28)');
      const hull = E.addDetailPart(pivot, E.makeExtrudedFin([[-0.62, 0.35], [-0.45, 0], [0.48, 0], [0.72, 0.42], [0.35, 0.28], [-0.38, 0.28]], 0.44), { color: 0xffffff, map: hullTex }, 0.028);
      hull.rotation.z = -0.18; hull.position.y = 0.14;
      const mast = E.addDetailPart(pivot, new THREE.CylinderGeometry(0.04, 0.055, 0.95, 8), { color: 0x5c3a1e }, 0.018); mast.position.set(-0.05, 0.65, 0); mast.rotation.z = -0.26;
      const flag = E.addDetailPart(pivot, E.makeExtrudedFin([[0, 0], [0.42, 0.12], [0.32, -0.08], [0.45, -0.20], [0, -0.22]], 0.03), { color: 0x222026 }, 0.015); flag.position.set(0.06, 0.98, 0);
      [-0.22, 0.08, 0.35].forEach(px => { const ph = E.addDetailPart(pivot, new THREE.CylinderGeometry(0.065, 0.065, 0.48, 10), { color: 0xd9a838 }, 0.012); ph.rotation.x = Math.PI / 2; ph.position.set(px, 0.24, 0); });
    } else if (kind === 'tiki') {
      const stoneTex = E.createSkinTex('#4e5942', '#707d5e', '#3b4232', false, 'rgba(25,35,18,0.28)');
      const head = E.addDetailPart(pivot, new THREE.CylinderGeometry(0.32, 0.38, 0.95, 10), { color: 0xffffff, map: stoneTex }, 0.030); head.position.y = 0.47;
      E.addDetailPart(pivot, new THREE.BoxGeometry(0.50, 0.14, 0.18), { color: 0x454f3a }, 0.018).position.set(0, 0.72, 0.28);
      E.addDetailPart(pivot, new THREE.BoxGeometry(0.14, 0.26, 0.20), { color: 0x7e8c6a }, 0.018).position.set(0, 0.54, 0.32);
      const mouth = E.addDetailPart(pivot, new THREE.BoxGeometry(0.36, 0.16, 0.14), { color: 0x1c1f18 }, 0.016); mouth.position.set(0, 0.24, 0.30);
    } else {
      const rustTex = E.createSkinTex('#58706a', '#7c9990', '#96522b', false, 'rgba(130,55,15,0.32)');
      const body = E.addDetailPart(pivot, new THREE.BoxGeometry(0.62, 0.96, 0.52), { color: 0xffffff, map: rustTex }, 0.028); body.position.y = 0.48; body.rotation.z = 0.14;
      const door = E.addDetailPart(pivot, new THREE.BoxGeometry(0.56, 0.52, 0.06), { color: 0x86a39a }, 0.020); door.position.set(-0.08, 0.60, 0.28); door.rotation.y = -0.35; door.rotation.z = 0.14;
      E.addDetailPart(pivot, new THREE.SphereGeometry(0.24, 10, 8), { color: 0x9eff38 }, 0.018).position.set(-0.06, 0.54, 0.18);
    }
    root.position.set(p.x ?? 1.2, -2.02, p.z ?? -0.15);
    return { data: p, root, pivot, wobble: 0, wobbleVel: 0, bubbleTimer: 0.5 };
  }

  function draftToGenome() {
    const g = ADN.createPureGenome(draft.bodyKind, draft.tribe);
    g.tailKind = draft.tailKind; g.limbKind = draft.limbKind; g.dorsalKind = draft.dorsalKind; g.colorKind = draft.colorKind;
    g.isHybrid = (draft.tailKind !== draft.bodyKind || draft.limbKind !== draft.bodyKind || draft.colorKind !== draft.bodyKind);
    g.roots = Array.from(new Set([draft.bodyKind, draft.tailKind, draft.colorKind])).slice(0, 3);
    g.cig = draft.cig; g.glasses = draft.glasses; g.fangs = draft.fangs; g.thirdEye = draft.thirdEye;
    g.horns = draft.horns; g.shellBack = draft.shellBack; g.sizeGene = draft.sizeGene;
    if (draft.neon) ADN.applyMutation(g, 'neon');
    ['cig', 'glasses', 'fangs', 'thirdEye', 'horns'].forEach(m => { if (g[m] && !g.mutations.includes(m)) g.mutations.push(m); });
    return g;
  }

  function buildPromptText(themeId) {
    const det = GEMINI_PROMPTS[themeId] || GEMINI_PROMPTS.clasica;
    return `Usa la imagen adjunta como referencia EXACTA de encuadre, perspectiva trapezoidal, línea de agua y estilo cómic underground / Duckman (tinta negra orgánica y acuarela sucia). Genera una versión vacía (SIN peces) con temática "${themeId}", vidrio delantero con rayones, centro del agua despejado en 16:9, y en el fondo/esquinas: ${det}.`;
  }

  function render() {
    const body = document.getElementById('ws-body'), title = document.getElementById('ws-title');
    const es = Pecera.lang === 'es', pool = Array.from(ADN.unlockedSpecies);
    const opts = (val) => pool.map(k => `<option value="${k}" ${k === val ? 'selected' : ''}>${Pecera.t('sp_' + k)}</option>`).join('');
    const tribeOpts = ADN.TRIBES.map(tr => `<option value="${tr}" ${tr === draft.tribe ? 'selected' : ''}>${Pecera.t('tribe_' + tr)}</option>`).join('');

    if (curTab === 'fish') {
      title.textContent = Pecera.t('btnCreateFish');
      body.innerHTML = `
        <div class="ws-row">
          <label>Tribu <select onchange="Pecera.Editor.setF('tribe',this.value)">${tribeOpts}</select></label>
          <label>Cuerpo <select onchange="Pecera.Editor.setF('bodyKind',this.value)">${opts(draft.bodyKind)}</select></label>
          <label>Cola <select onchange="Pecera.Editor.setF('tailKind',this.value)">${opts(draft.tailKind)}</select></label>
          <label>Aletas <select onchange="Pecera.Editor.setF('limbKind',this.value)">${opts(draft.limbKind)}</select></label>
          <label>Dorsal <select onchange="Pecera.Editor.setF('dorsalKind',this.value)">${opts(draft.dorsalKind)}</select></label>
          <label>Color <select onchange="Pecera.Editor.setF('colorKind',this.value)">${opts(draft.colorKind)}</select></label>
        </div>
        <div class="ws-checks">
          <label><input type="checkbox" ${draft.cig ? 'checked' : ''} onchange="Pecera.Editor.setF('cig',this.checked)"> 🚬 Pucho</label>
          <label><input type="checkbox" ${draft.glasses ? 'checked' : ''} onchange="Pecera.Editor.setF('glasses',this.checked)"> 👓 Lentes</label>
          <label><input type="checkbox" ${draft.fangs ? 'checked' : ''} onchange="Pecera.Editor.setF('fangs',this.checked)"> 🦷 Colmillos</label>
          <label><input type="checkbox" ${draft.thirdEye ? 'checked' : ''} onchange="Pecera.Editor.setF('thirdEye',this.checked)"> 👁️ 3er Ojo</label>
          <label><input type="checkbox" ${draft.horns ? 'checked' : ''} onchange="Pecera.Editor.setF('horns',this.checked)"> 😈 Cuernos</label>
          <label><input type="checkbox" ${draft.shellBack ? 'checked' : ''} onchange="Pecera.Editor.setF('shellBack',this.checked)"> 🐢 Caparazón</label>
          <label><input type="checkbox" ${draft.neon ? 'checked' : ''} onchange="Pecera.Editor.setF('neon',this.checked)"> ✨ Neón</label>
        </div>
        <div class="ws-row">
          <input class="comic-input" style="flex:1;min-width:110px" value="${draft.name}" placeholder="Nombre..." oninput="Pecera.Editor.setF('name',this.value,true)" />
          <input class="comic-input" style="width:120px" value="${draft.creator || Pecera.API.getCreator()}" placeholder="Tu firma" oninput="Pecera.Editor.setF('creator',this.value,true)" />
          <button onclick="Pecera.Editor.approveFish()" class="adopt">✅ ${es ? 'Mandar a Pecera' : 'Add to Tank'}</button>
          <button onclick="Pecera.Editor.publishFish()" style="background:#9effeb;color:#111">☁️ ${es ? 'Publicar en Galería' : 'Publish to Gallery'}</button>
          <button onclick="Pecera.Editor.exportFish()">⬇️ ${es ? 'Guardar Tarjeta' : 'Save Card'}</button>
        </div>`;
      if (Pecera.API?.previewWorkshopFish) Pecera.API.previewWorkshopFish(draftToGenome());
    } else if (curTab === 'prop') {
      title.textContent = Pecera.t('btnCreateProp');
      body.innerHTML = `
        <div class="ws-guide">${es ? 'Girá el accesorio arriba en 360°. Al colocarlo en la pecera podés <b>arrastrarlo con el mouse/dedo</b> o tocarlo para eliminarlo.' : 'Rotate 360° above. Once placed, drag it directly in the tank or click it to delete.'}</div>
        <div class="ws-row">
          <label>Objeto <select onchange="Pecera.Editor.setP('kind',this.value)">
            <option value="cofre" ${propDraft.kind==='cofre'?'selected':''}>🏴‍☠️ Baúl Pirata</option>
            <option value="volcan" ${propDraft.kind==='volcan'?'selected':''}>🌋 Volcán Submarino</option>
            <option value="barco" ${propDraft.kind==='barco'?'selected':''}>⛵ Barco Hundido</option>
            <option value="tiki" ${propDraft.kind==='tiki'?'selected':''}>🗿 Tótem Tiki</option>
            <option value="heladera" ${propDraft.kind==='heladera'?'selected':''}>🧊 Heladera Oxidada</option>
          </select></label>
          <label>Animación <select onchange="Pecera.Editor.setP('anim',this.value)">
            <option value="bubbles" ${propDraft.anim==='bubbles'?'selected':''}>🫧 Burbujas</option>
            <option value="wobble" ${propDraft.anim==='wobble'?'selected':''}>〰️ Tambaleo</option>
          </select></label>
          <button class="adopt" onclick="Pecera.Editor.addProp()">✅ ${es ? 'Colocar en Pecera' : 'Place in Tank'}</button>
          <button onclick="Pecera.Editor.publishProp()" style="background:#9effeb;color:#111">☁️ ${es ? 'Publicar en Galería' : 'Publish to Gallery'}</button>
          <button onclick="Pecera.Editor.exportProp()">⬇️ ${es ? 'Guardar Archivo' : 'Save File'}</button>
          <label class="file-btn" style="background:#cfe8ed;color:#111">📂 ${es ? 'Cargar Archivo' : 'Load File'}<input type="file" accept=".json" onchange="Pecera.Editor.importAny(event)"></label>
        </div>`;
      if (Pecera.API?.previewWorkshopProp) Pecera.API.previewWorkshopProp(propDraft);
    } else {
      title.textContent = Pecera.t('btnCreateTank');
      const curTk = Pecera.API ? Pecera.API.getActiveTank() : 'clasica';
      const tkOpts = ['clasica', 'futbol', 'rock', 'nuclear', 'carcel', 'cabaret', 'espacio', 'oficina'].map(id => `<option value="${id}" ${id === curTk ? 'selected' : ''}>${Pecera.t('tk_' + id)}</option>`).join('');
      body.innerHTML = `
        <div class="ws-guide"><b>1.</b> ${es ? 'Tema' : 'Theme'} <select class="tank-sel" onchange="Pecera.changeTank(this.value);Pecera.Editor.open('tank')">${tkOpts}</select> · <b>2.</b> ${es ? 'Tocá <b>⬇️ Bajar Base</b> y <b>📋 Copiar Prompt</b>, subí esa imagen en Gemini y pegá el prompt · 3. Tocá <b>🖼️ Subir Imagen</b>.' : 'Click <b>⬇️ Download Base</b> & <b>📋 Copy Prompt</b>, upload that image in Gemini with the prompt, then click <b>🖼️ Upload Image</b>.'}</div>
        <div class="ws-row">
          <textarea id="ws-prompt" class="comic-input" rows="2" style="flex:1;min-width:190px;font-size:12px">${buildPromptText(curTk)}</textarea>
          <button style="background:#8ce8ff;color:#111" onclick="Pecera.Editor.downloadBaseTank()">⬇️ ${es ? 'Bajar Base' : 'Download Base'}</button>
          <button onclick="Pecera.Editor.copyPrompt()">📋 ${es ? 'Copiar Prompt' : 'Copy Prompt'}</button>
          <a class="link-btn" style="background:#b494ff;color:#111" href="https://gemini.google.com/app" target="_blank" rel="noopener">✨ ${es ? 'Abrir Gemini' : 'Open Gemini'}</a>
          <label class="file-btn upload">🖼️ ${es ? 'Subir Imagen' : 'Upload Image'}<input type="file" accept="image/*" onchange="Pecera.Editor.uploadTank(event)"></label>
          <button onclick="Pecera.Editor.publishTank()" style="background:#9effeb;color:#111">☁️ ${es ? 'Publicar Pecera' : 'Publish Tank'}</button>
          <button class="${guideOn?'active':''}" onclick="Pecera.Editor.toggleGuide()" title="Muestra dónde nadan los peces para chequear que tu imagen calce">📐 ${es ? 'Zona Nado' : 'Swim Zone'}</button>
        </div>`;
    }
  }

  function downloadFile(name, obj) {
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(obj, null, 2)], { type: 'application/json' })); a.download = name; a.click();
  }

  async function downloadBaseTank() {
    const triggerDirect = (href) => {
      const a = document.createElement('a');
      a.href = href;
      a.download = 'pecera_base_freakuarium.jpg';
      document.body.appendChild(a);
      a.click();
      a.remove();
    };
    if (location.protocol === 'file:') {
      triggerDirect('assets/pecera_vacia.jpg');
      return;
    }
    for (const path of ['assets/pecera_vacia.jpg', 'assets/pecera_vacia.png']) {
      try {
        const res = await fetch(path);
        if (!res.ok) continue;
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        triggerDirect(url);
        setTimeout(() => URL.revokeObjectURL(url), 4000);
        return;
      } catch {}
    }
    window.open('assets/pecera_vacia.jpg', '_blank', 'noopener');
  }

  Pecera.Editor = {
    isGuideOn: () => guideOn,
    open: tab => {
      curTab = tab || 'fish';
      document.body.classList.add('creating'); document.getElementById('ws-panel').classList.add('open');
      if (curTab === 'tank' && Pecera.API) { Pecera.API.clearWorkshopPreview(); Pecera.setMode('tank'); }
      render();
    },
    close: () => {
      guideOn = false; document.body.classList.remove('creating'); document.getElementById('ws-panel').classList.remove('open');
      if (Pecera.API) Pecera.API.clearWorkshopPreview();
    },
    setF: (k, v, noRedraw) => { draft[k] = v; if (!noRedraw && Pecera.API?.previewWorkshopFish) Pecera.API.previewWorkshopFish(draftToGenome()); },
    setP: (k, v) => { propDraft[k] = v; if (Pecera.API?.previewWorkshopProp) Pecera.API.previewWorkshopProp(propDraft); },
    approveFish: () => { if (Pecera.API?.addCustomFish(draft.name, draftToGenome(), draft.creator || Pecera.API.getCreator())) { Pecera.Editor.close(); Pecera.setMode('tank'); } },
    publishFish: () => { const g = draftToGenome(); Pecera.Galeria?.publishItem('fish', draft.name, ADN.describeGenome(g), { name: draft.name, kind: g.bodyKind, genome: g, passport: { creator: draft.creator || Pecera.API?.getCreator() || 'Creador', generation: 1, parents: [] } }); },
    exportFish: () => downloadFile((draft.name || 'pez') + '_tarjeta.json', { tipo: 'pecera_mutante_pez', v: 1, pez: { name: draft.name, kind: draft.bodyKind, genome: draftToGenome(), passport: { creator: draft.creator || Pecera.API?.getCreator() || 'Creador', generation: 1, parents: [] } } }),
    addProp: () => { if (Pecera.API) { const p = Object.assign({ x: 0.4, z: -0.15 }, propDraft); Pecera.Editor.close(); Pecera.setMode('tank'); Pecera.API.addCustomProp(p); } },
    publishProp: () => { const names = { cofre: 'Baúl Pirata', volcan: 'Volcán Submarino', barco: 'Barco Hundido', tiki: 'Tótem Tiki', heladera: 'Heladera Oxidada' }; Pecera.Galeria?.publishItem('prop', names[propDraft.kind] || propDraft.kind, `Animación: ${propDraft.anim}`, Object.assign({ x: 0.4, z: -0.15 }, propDraft)); },
    exportProp: () => downloadFile('accesorio_' + propDraft.kind + '.json', { tipo: 'pecera_mutante_prop', prop: propDraft }),
    downloadBaseTank,
    copyPrompt: () => { const el = document.getElementById('ws-prompt'); el.select(); navigator.clipboard?.writeText(el.value); },
    toggleGuide: () => { guideOn = !guideOn; render(); },
    uploadTank: e => { const f = e.target.files[0]; if (!f || !Pecera.API) return; const r = new FileReader(); r.onload = ev => { Pecera.API.setCustomTankImage(Pecera.API.getActiveTank(), ev.target.result); }; r.readAsDataURL(f); },
    publishTank: () => { const tk = Pecera.API?.getActiveTank() || 'clasica'; Pecera.Galeria?.publishItem('tank', `Pecera ${Pecera.t('tk_' + tk)}`, 'Escenario personalizado 16:9', { theme: tk, img: Pecera.API?.getBgSrc() }); },
    importAny: e => { const f = e.target.files[0]; if (!f || !Pecera.API) return; const r = new FileReader(); r.onload = ev => { try { const obj = JSON.parse(ev.target.result); if (obj.tipo === 'pecera_mutante_prop' && obj.prop) { Pecera.Editor.close(); Pecera.setMode('tank'); Pecera.API.addCustomProp(obj.prop); } else if (obj.tipo === 'pecera_mutante_tank' && obj.img) Pecera.API.setCustomTankImage(obj.id || 'clasica', obj.img); else { const p = Pecera.Guardado.parseFishImport(ev.target.result); if (p) Pecera.API.importMessengerFish(p); } } catch {} }; r.readAsText(f); },
    createPropMesh
  };
})();