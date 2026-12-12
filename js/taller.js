window.Pecera = window.Pecera || {};

(function() {
  const ADN = Pecera.ADN;

  const CLUBS = [
    'none', 'argentina', 'boca', 'river', 'racing', 'independiente',
    'sanlorenzo', 'central', 'newells', 'barca', 'madrid', 'brazil'
  ];

  let draft = null;
  let draftTemp = 'balanced';
  let draftAgeStage = 'adult';
  let previewRenderer = null, previewScene = null, previewCamera = null, previewRig = null;
  let prevYaw = -0.35, prevPitch = 0.08, prevDragging = false, prevLastX = 0, prevLastY = 0;
  let rafId = null, isOpen = false, textDebounce = null;

  function makeFreshDraft(kind = 'pucho') {
    const g = ADN.createPureGenome(kind);
    g.mutations = [];
    g.jersey = 'none';
    g.backText = '';
    draftTemp = (kind === 'pinzas' || kind === 'depredador') ? 'aggressive' : (kind === 'blob' || kind === 'nerdo' || kind === 'tortuga') ? 'pacifist' : 'balanced';
    draftAgeStage = 'adult';
    draft = g;
    syncMutationTags();
    return g;
  }

  function syncMutationTags() {
    if (!draft) return;
    const muts = [];
    if (draft.thirdEye) muts.push('thirdEye');
    if (draft.horns) muts.push('horns');
    if (draft.mutantPalIdx >= 0) muts.push('neon');
    if (draft.cig) muts.push('cig');
    if (draft.glasses) muts.push('glasses');
    if (draft.fangs) muts.push('fangs');
    if (draft.limbKind === 'pinzas' && draft.bodyKind !== 'pinzas') muts.push('claws');
    if (draft.sizeGene >= 1.15) muts.push('giant');
    else if (draft.sizeGene <= 0.86) muts.push('tiny');
    draft.mutations = muts;

    const parts = [draft.bodyKind, draft.colorKind, draft.tailKind, draft.limbKind];
    if (draft.dorsalKind && draft.dorsalKind !== 'none') parts.push(draft.dorsalKind);
    const uniq = Array.from(new Set(parts));
    draft.isHybrid = uniq.length > 1;
    draft.roots = uniq.slice(0, 3);
  }

  function ensurePreview() {
    if (previewRenderer) return;
    const canvas = document.getElementById('ws-preview');
    if (!canvas) return;
    previewRenderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true });
    previewRenderer.setSize(280, 210, false);
    previewRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));

    previewScene = new THREE.Scene();
    previewCamera = new THREE.PerspectiveCamera(36, 280 / 210, 0.1, 50);
    previewCamera.position.set(0, 0.08, 4.1);
    previewCamera.lookAt(0, 0, 0);

    const amb = new THREE.AmbientLight(0xe4f7ef, 0.88);
    const dir = new THREE.DirectionalLight(0xfff4d4, 0.92);
    dir.position.set(3, 5, 6);
    previewScene.add(amb);
    previewScene.add(dir);

    canvas.addEventListener('pointerdown', e => {
      prevDragging = true; prevLastX = e.clientX; prevLastY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch {}
    });
    window.addEventListener('pointermove', e => {
      if (!prevDragging) return;
      prevYaw += (e.clientX - prevLastX) * 0.013;
      prevPitch = Math.max(-0.55, Math.min(0.55, prevPitch + (e.clientY - prevLastY) * 0.01));
      prevLastX = e.clientX; prevLastY = e.clientY;
    });
    window.addEventListener('pointerup', () => { prevDragging = false; });
    window.addEventListener('pointercancel', () => { prevDragging = false; });
  }

  function rebuildPreview() {
    ensurePreview();
    if (!previewScene || !draft) return;
    if (previewRig) previewScene.remove(previewRig.root);
    previewRig = Pecera.Criaturas.buildFromGenome(draft, 19);
    const tnt = draft.colorTint || { r: 1, g: 1, b: 1 };
    previewRig.skinMat.color.setRGB(tnt.r, tnt.g, tnt.b);
    const sc = (draftAgeStage === 'fry' ? 0.65 : 1.0) * Math.min(1.18, Math.max(0.75, draft.sizeGene || 1));
    previewRig.root.scale.setScalar(sc);
    previewScene.add(previewRig.root);

    const dnaEl = document.getElementById('ws-dna');
    if (dnaEl) dnaEl.textContent = ADN.describeGenome(draft);
  }

  function animatePreview(now) {
    if (!isOpen) { rafId = null; return; }
    if (previewRig && previewRenderer) {
      if (!prevDragging) prevYaw += 0.008;
      previewRig.root.rotation.y = prevYaw;
      previewRig.root.rotation.x = prevPitch;
      previewRig.root.position.y = Math.sin(now * 0.003) * 0.05;
      for (const fn of previewRig.fins) fn.joint.rotation.y = Math.sin(now * 0.005) * 0.35 * fn.side;
      if (previewRig.tailJoint) previewRig.tailJoint.rotation.y = Math.sin(now * 0.006) * 0.25;
      previewRenderer.render(previewScene, previewCamera);
    }
    rafId = requestAnimationFrame(animatePreview);
  }

  function extractBackText(raw) {
    // 1) Si hay texto entre comillas: "..." o '...'
    const quoted = raw.match(/["'“”]([^"'“”]{1,14})["'“”]/);
    if (quoted && quoted[1]) return quoted[1].trim();

    // 2) Si dice "escribile X", "mensaje X", "en el lomo X", "write X"
    const m = raw.match(/(?:escribile|escribi|escribir|mensaje|texto|lomo|write|text|back)\s*:?\s+([a-zA-Z0-9áéíóúÁÉÍÓÚñÑ!?.+\- ]{1,18})/i);
    if (m && m[1]) {
      let chunk = m[1].split(/,| y | with | and | en el lomo| on the back/i)[0].trim();
      chunk = chunk.replace(/^(en el lomo|on the back|el texto|que diga)\s+/i, '').trim();
      if (chunk) return chunk.slice(0, 14);
    }
    return '';
  }

  function interpretPrompt(raw) {
    const rawStr = String(raw || '');
    const txt = rawStr.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    if (!txt.trim()) return [];
    const changes = [];
    const has = (...words) => words.some(w => txt.includes(w));

    // 1. Cuerpo principal
    if (has('tortuga', 'turtle', 'caparazon')) { draft.bodyKind = 'tortuga'; draft.shellBack = true; changes.push('Cuerpo Tortuga'); }
    else if (has('cangrejo', 'crab', 'pinzas')) { draft.bodyKind = 'pinzas'; changes.push('Cuerpo Cangrejo'); }
    else if (has('tiburon', 'shark', 'mordelon', 'depredador', 'predator')) { draft.bodyKind = 'depredador'; changes.push('Cuerpo Tiburón'); }
    else if (has('blob', 'gelatina', 'flan', 'babosa', 'jelly')) { draft.bodyKind = 'blob'; changes.push('Cuerpo Blob'); }
    else if (has('nerdo', 'caballito', 'seahorse')) { draft.bodyKind = 'nerdo'; changes.push('Cuerpo Nerdo'); }
    else if (has('pucho', 'pez clasico', 'goldfish', 'fish body')) { draft.bodyKind = 'pucho'; changes.push('Cuerpo Pez'); }

    // 2. Cola y extremidades
    if (has('sin cola', 'no tail')) { draft.tailKind = 'pinzas'; changes.push('Sin cola'); }
    else if (has('cola de tiburon', 'shark tail', 'cola feroz')) { draft.tailKind = 'depredador'; changes.push('Cola Tiburón'); }
    else if (has('cola blob', 'cola redonda')) { draft.tailKind = 'blob'; changes.push('Cola Blob'); }

    if (has('tenazas', 'pinza', 'pinzas', 'claws', 'garra')) { draft.limbKind = 'pinzas'; changes.push('Pinzas'); }
    else if (has('aletas de tortuga', 'flippers')) { draft.limbKind = 'tortuga'; changes.push('Aletas Tortuga'); }
    else if (has('aletas normales', 'fins', 'aletas')) { draft.limbKind = 'pucho'; changes.push('Aletas'); }

    if (has('sin dorsal', 'no dorsal', 'pelado')) { draft.dorsalKind = 'none'; changes.push('Sin dorsal'); }
    else if (has('dorsal tiburon', 'aleta dorsal alta', 'shark fin')) { draft.dorsalKind = 'depredador'; changes.push('Dorsal Tiburón'); }
    else if (has('cresta', 'pelo punk', 'punk hair')) { draft.dorsalKind = 'pucho'; changes.push('Cresta Punk'); }

    // 3. Camiseta de fútbol
    if (has('sin camiseta', 'sin casaca', 'no jersey')) { draft.jersey = 'none'; changes.push('Sin camiseta'); }
    else if (has('boca', 'xeneize', 'boquita')) { draft.jersey = 'boca'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Boca'); }
    else if (has('river', 'millonario')) { draft.jersey = 'river'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta River'); }
    else if (has('argentina', 'seleccion', 'albiceleste', 'messi')) { draft.jersey = 'argentina'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Argentina'); }
    else if (has('racing', 'academia')) { draft.jersey = 'racing'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Racing'); }
    else if (has('independiente', 'avellaneda')) { draft.jersey = 'independiente'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Independiente'); }
    else if (has('san lorenzo', 'ciclon', 'cuervo')) { draft.jersey = 'sanlorenzo'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta San Lorenzo'); }
    else if (has('central', 'canalla')) { draft.jersey = 'central'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Central'); }
    else if (has('newell', 'lepra')) { draft.jersey = 'newells'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Newell\'s'); }
    else if (has('barca', 'barcelona', 'cule')) { draft.jersey = 'barca'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Barça'); }
    else if (has('madrid', 'merengue')) { draft.jersey = 'madrid'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Real Madrid'); }
    else if (has('brasil', 'brazil', 'verdeamarela')) { draft.jersey = 'brazil'; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Camiseta Brasil'); }

    // 4. Mensaje en el lomo
    if (has('sin mensaje', 'borrar texto', 'sin texto', 'no text')) {
      draft.backText = ''; changes.push('Sin texto en lomo');
    } else {
      const msg = extractBackText(rawStr);
      if (msg) { draft.backText = msg; changes.push(`Lomo: "${msg}"`); }
    }

    // 5. Paletas neón / colores
    if (has('toxico', 'radiactivo', 'radioactivo', 'toxic', 'radioactive', 'fluor', 'verde neon', 'neon green')) {
      draft.mutantPalIdx = 0; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Neón Tóxico');
    } else if (has('violeta', 'purpura', 'purple', 'punk', 'fucsia', 'magenta')) {
      draft.mutantPalIdx = 1; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Neón Punk');
    } else if (has('turquesa', 'cian', 'cyan', 'electrico', 'electric', 'celeste')) {
      draft.mutantPalIdx = 2; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Neón Cian');
    } else if (has('fuego', 'fire', 'rojo', 'red', 'diablo', 'infierno', 'lava')) {
      draft.mutantPalIdx = 3; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Neón Fuego');
    } else if (has('albino', 'fantasma', 'blanco', 'white', 'ghost')) {
      draft.mutantPalIdx = 4; draft.colorTint = { r: 1, g: 1, b: 1 }; changes.push('Neón Albino');
    } else if (has('verde', 'green')) {
      draft.mutantPalIdx = -1; draft.colorKind = 'tortuga'; draft.colorTint = { r: 0.85, g: 1.20, b: 0.78 }; changes.push('Verde');
    } else if (has('rosa', 'pink', 'rosado')) {
      draft.mutantPalIdx = -1; draft.colorKind = 'blob'; draft.colorTint = { r: 1.15, g: 0.92, b: 1.05 }; changes.push('Rosa');
    } else if (has('amarillo', 'yellow', 'dorado', 'gold')) {
      draft.mutantPalIdx = -1; draft.colorKind = 'nerdo'; draft.colorTint = { r: 1.15, g: 1.12, b: 0.82 }; changes.push('Amarillo');
    } else if (has('azul', 'blue')) {
      draft.mutantPalIdx = -1; draft.colorKind = 'depredador'; draft.colorTint = { r: 0.92, g: 1.02, b: 1.22 }; changes.push('Azul');
    } else if (has('naranja', 'orange')) {
      draft.mutantPalIdx = -1; draft.colorKind = 'pucho'; draft.colorTint = { r: 1.12, g: 1.0, b: 0.88 }; changes.push('Naranja');
    }

    // 6. Accesorios y mutaciones
    if (has('sin pucho', 'no smoke', 'no cig')) { draft.cig = false; }
    else if (has('pucho', 'cigarro', 'cigarrillo', 'fuma', 'smoke', 'cig')) { draft.cig = true; changes.push('Pucho'); }

    if (has('sin lentes', 'no glasses')) { draft.glasses = false; }
    else if (has('lentes', 'anteojos', 'gafas', 'glasses', 'nerdo')) { draft.glasses = true; changes.push('Lentes'); }

    if (has('tercer ojo', '3er ojo', '3 ojos', 'ciclope', 'third eye')) { draft.thirdEye = true; changes.push('3er Ojo'); }
    if (has('cuerno', 'cuernos', 'cuernitos', 'horns', 'demonio', 'diablo')) { draft.horns = true; changes.push('Cuernitos'); }
    if (has('colmillo', 'colmillos', 'dientes', 'fangs', 'teeth')) { draft.fangs = true; changes.push('Colmillos'); }
    if (has('caparazon', 'shell')) { draft.shellBack = true; changes.push('Caparazón'); }
    if (has('loco', 'mutante total', 'monstruo', 'monster', 'mutant')) {
      draft.thirdEye = true; draft.horns = true; draft.fangs = true;
      if (draft.mutantPalIdx < 0) draft.mutantPalIdx = Math.floor(Math.random() * 5);
      changes.push('Combo Mutante');
    }

    // 7. Tamaño y etapa
    if (has('gigante', 'enorme', 'colosal', 'titan', 'giant', 'huge', 'big')) { draft.sizeGene = 1.26; changes.push('Gigante'); }
    else if (has('mini', 'chico', 'chiquito', 'enano', 'diminuto', 'pequeno', 'tiny', 'small')) { draft.sizeGene = 0.78; changes.push('Mini'); }
    else if (has('tamano normal', 'normal size')) { draft.sizeGene = 1.0; }

    if (has('bebe', 'cria', 'alevin', 'baby', 'fry')) { draftAgeStage = 'fry'; changes.push('Cría'); }
    else if (has('adulto', 'adult', 'grande')) { draftAgeStage = 'adult'; }

    // 8. Temperamento
    if (has('agresivo', 'malo', 'fiero', 'bravo', 'salvaje', 'territorial', 'aggressive', 'mean', 'fierce')) {
      draftTemp = 'aggressive'; changes.push('Agresivo');
    } else if (has('pacifico', 'pacifista', 'bueno', 'tierno', 'dulce', 'tranquilo', 'amigable', 'pacifist', 'peaceful', 'gentle')) {
      draftTemp = 'pacifist'; changes.push('Pacifista');
    } else if (has('equilibrado', 'balanced')) {
      draftTemp = 'balanced'; changes.push('Equilibrado');
    }

    syncMutationTags();
    return changes;
  }

  function refreshUI() {
    if (!draft) return;
    const t = Pecera.t;
    document.getElementById('ws-title').textContent = t('wsTitle');
    document.getElementById('ws-ai-lbl').textContent = t('wsAiLabel');
    document.getElementById('ws-ai-input').placeholder = t('wsAiPlaceholder');
    document.getElementById('ws-ai-btn').textContent = t('wsAiBtn');
    document.getElementById('ws-lbl-body').textContent = t('wsBody');
    document.getElementById('ws-lbl-tail').textContent = t('wsTail');
    document.getElementById('ws-lbl-limbs').textContent = t('wsLimbs');
    document.getElementById('ws-lbl-dorsal').textContent = t('wsDorsal');
    document.getElementById('ws-lbl-eyes').textContent = t('wsEyes');
    document.getElementById('ws-lbl-color').textContent = t('wsColor');
    document.getElementById('ws-lbl-size').textContent = t('wsSize');
    document.getElementById('ws-lbl-temp').textContent = t('wsTemp');
    document.getElementById('ws-lbl-jersey').textContent = t('wsJersey');
    document.getElementById('ws-lbl-backtext').textContent = t('wsBackText');
    document.getElementById('ws-backtext').placeholder = t('wsBackTextPh');
    document.getElementById('ws-backtext').value = draft.backText || '';
    document.getElementById('ws-lbl-mut').textContent = t('wsMut');
    document.getElementById('ws-random').textContent = t('wsRandom');
    document.getElementById('ws-cancel').textContent = t('adoptCancel');
    document.getElementById('ws-add').textContent = t('wsAdd');
    document.getElementById('ws-name').placeholder = t('namePlaceholder');

    const spKeys = ['pucho', 'blob', 'nerdo', 'pinzas', 'tortuga', 'depredador'];
    const setOpts = (id, items, val) => {
      const sel = document.getElementById(id);
      sel.innerHTML = '';
      items.forEach(([v, label]) => {
        const o = document.createElement('option'); o.value = v; o.textContent = label;
        sel.appendChild(o);
      });
      sel.value = val;
    };

    setOpts('ws-body', spKeys.map(k => [k, t('sp_' + k)]), draft.bodyKind);
    setOpts('ws-tail', [...spKeys.filter(k => k !== 'pinzas').map(k => [k, t('sp_' + k)]), ['pinzas', t('wsTailNone')]], draft.tailKind);
    setOpts('ws-limbs', [['pucho', t('wsLimbsFins')], ['pinzas', t('wsLimbsClaws')], ['tortuga', t('wsLimbsFlippers')]], (draft.limbKind === 'pinzas' || draft.limbKind === 'tortuga') ? draft.limbKind : 'pucho');
    setOpts('ws-dorsal', [['pucho', t('sp_pucho')], ['depredador', t('sp_depredador')], ['nerdo', t('sp_nerdo')], ['none', t('wsDorsalNone')]], ['pucho', 'depredador', 'nerdo'].includes(draft.dorsalKind) ? draft.dorsalKind : 'none');
    setOpts('ws-eyes', spKeys.map(k => [k, t('sp_' + k)]), draft.eyeKind);
    setOpts('ws-color', [
      ...spKeys.map(k => ['sp:' + k, t('sp_' + k)]),
      ['pal:0', t('wsPal0')], ['pal:1', t('wsPal1')], ['pal:2', t('wsPal2')], ['pal:3', t('wsPal3')], ['pal:4', t('wsPal4')]
    ], draft.mutantPalIdx >= 0 ? ('pal:' + draft.mutantPalIdx) : ('sp:' + draft.colorKind));
    setOpts('ws-size', [['tiny', t('wsSizeTiny')], ['normal', t('wsSizeNormal')], ['giant', t('wsSizeGiant')]], draft.sizeGene >= 1.15 ? 'giant' : (draft.sizeGene <= 0.86 ? 'tiny' : 'normal'));
    setOpts('ws-temp', [['pacifist', t('wsTempPac')], ['balanced', t('wsTempBal')], ['aggressive', t('wsTempAgg')]], draftTemp);
    setOpts('ws-stage', [['adult', t('wsStageAdult')], ['fry', t('wsStageFry')]], draftAgeStage);
    setOpts('ws-jersey', CLUBS.map(c => [c, t('wsClub_' + c)]), draft.jersey || 'none');

    document.getElementById('ws-mut-cig').checked = !!draft.cig;
    document.getElementById('ws-mut-glasses').checked = !!draft.glasses;
    document.getElementById('ws-mut-thirdEye').checked = !!draft.thirdEye;
    document.getElementById('ws-mut-horns').checked = !!draft.horns;
    document.getElementById('ws-mut-fangs').checked = !!draft.fangs;
    document.getElementById('ws-mut-shell').checked = !!draft.shellBack;

    document.getElementById('ws-lbl-cig').textContent = '🚬 ' + t('mut_cig');
    document.getElementById('ws-lbl-glasses').textContent = '👓 ' + t('mut_glasses');
    document.getElementById('ws-lbl-thirdEye').textContent = '👁️ ' + t('mut_thirdEye');
    document.getElementById('ws-lbl-horns').textContent = '😈 ' + t('mut_horns');
    document.getElementById('ws-lbl-fangs').textContent = '🦷 ' + t('mut_fangs');
    document.getElementById('ws-lbl-shell').textContent = Pecera.lang === 'en' ? '🛡️ Shell' : '🛡️ Caparazón';

    rebuildPreview();
  }

  function open(getUniqueNameFn) {
    isOpen = true;
    const kinds = ADN.SPECIES;
    makeFreshDraft(kinds[Math.floor(Math.random() * kinds.length)]);
    const inp = document.getElementById('ws-name');
    const baseName = ADN.defaultBabyName(draft);
    inp.value = getUniqueNameFn ? getUniqueNameFn(baseName) : baseName;
    document.getElementById('ws-ai-input').value = '';
    document.getElementById('ws-ai-msg').textContent = Pecera.t('wsAiDefault');
    document.getElementById('workshop-modal').classList.add('open');
    refreshUI();
    if (!rafId) rafId = requestAnimationFrame(animatePreview);
  }

  function close() {
    isOpen = false;
    document.getElementById('workshop-modal').classList.remove('open');
  }

  function syncFieldsToDraft() {
    if (!draft) return;
    draft.bodyKind = document.getElementById('ws-body').value;
    draft.tailKind = document.getElementById('ws-tail').value;
    draft.limbKind = document.getElementById('ws-limbs').value;
    draft.dorsalKind = document.getElementById('ws-dorsal').value;
    draft.eyeKind = document.getElementById('ws-eyes').value;

    const colVal = document.getElementById('ws-color').value;
    if (colVal.startsWith('pal:')) {
      draft.mutantPalIdx = parseInt(colVal.slice(4), 10);
    } else {
      draft.mutantPalIdx = -1;
      draft.colorKind = colVal.slice(3);
    }
    draft.colorTint = { r: 1, g: 1, b: 1 };

    const sz = document.getElementById('ws-size').value;
    draft.sizeGene = sz === 'giant' ? 1.24 : (sz === 'tiny' ? 0.78 : 1.0);
    draftTemp = document.getElementById('ws-temp').value;
    draftAgeStage = document.getElementById('ws-stage').value;
    draft.jersey = document.getElementById('ws-jersey').value || 'none';
    draft.backText = document.getElementById('ws-backtext').value.slice(0, 14);

    draft.cig = document.getElementById('ws-mut-cig').checked;
    draft.glasses = document.getElementById('ws-mut-glasses').checked;
    draft.thirdEye = document.getElementById('ws-mut-thirdEye').checked;
    draft.horns = document.getElementById('ws-mut-horns').checked;
    draft.fangs = document.getElementById('ws-mut-fangs').checked;
    draft.shellBack = document.getElementById('ws-mut-shell').checked;

    syncMutationTags();
  }

  function onFieldChange() {
    syncFieldsToDraft();
    rebuildPreview();
  }

  function onBackTextInput() {
    if (!draft) return;
    draft.backText = document.getElementById('ws-backtext').value.slice(0, 14);
    clearTimeout(textDebounce);
    textDebounce = setTimeout(rebuildPreview, 90);
  }

  function applyAiPrompt() {
    const inp = document.getElementById('ws-ai-input');
    const msgEl = document.getElementById('ws-ai-msg');
    const changes = interpretPrompt(inp.value);
    if (changes.length) {
      msgEl.textContent = Pecera.t('wsAiApplied', { summary: changes.join(' · ') });
      refreshUI();
    } else {
      msgEl.textContent = Pecera.t('wsAiNoMatch');
    }
  }

  function randomize(getUniqueNameFn) {
    const pick = arr => arr[Math.floor(Math.random() * arr.length)];
    const sp = ADN.SPECIES;
    draft = ADN.createPureGenome(pick(sp));
    draft.tailKind = pick(sp);
    draft.limbKind = pick(['pucho', 'pinzas', 'tortuga']);
    draft.dorsalKind = pick(['pucho', 'depredador', 'nerdo', 'none']);
    draft.eyeKind = pick(sp);
    if (Math.random() < 0.45) draft.mutantPalIdx = Math.floor(Math.random() * 5);
    else { draft.mutantPalIdx = -1; draft.colorKind = pick(sp); }
    draft.jersey = Math.random() < 0.35 ? pick(CLUBS.slice(1)) : 'none';
    draft.backText = '';
    draft.cig = Math.random() < 0.35;
    draft.glasses = Math.random() < 0.35;
    draft.thirdEye = Math.random() < 0.30;
    draft.horns = Math.random() < 0.30;
    draft.fangs = Math.random() < 0.40;
    draft.shellBack = Math.random() < 0.25;
    draft.sizeGene = pick([0.78, 1.0, 1.0, 1.24]);
    draftTemp = pick(['pacifist', 'balanced', 'aggressive']);
    draftAgeStage = Math.random() < 0.5 ? 'adult' : 'fry';
    syncMutationTags();
    const n = ADN.defaultBabyName(draft);
    document.getElementById('ws-name').value = getUniqueNameFn ? getUniqueNameFn(n) : n;
    document.getElementById('ws-ai-msg').textContent = Pecera.t('wsAiDefault');
    refreshUI();
  }

  function getBuildPayload() {
    if (!draft) return null;
    const g = JSON.parse(JSON.stringify(draft));
    const name = document.getElementById('ws-name').value.trim();
    return {
      genome: g,
      name,
      temp: draftTemp,
      stage: draftAgeStage
    };
  }

  Pecera.Taller = {
    open,
    close,
    onFieldChange,
    onBackTextInput,
    applyAiPrompt,
    randomize,
    getBuildPayload
  };
})();