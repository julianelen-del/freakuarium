window.Pecera = window.Pecera || {};

(function() {
  const EX = Pecera.EspeciesExtra;
  const BASE_SPECIES = ['pucho', 'blob', 'nerdo', 'pinzas', 'tortuga', 'depredador'];
  const ALL_SPECIES = [...BASE_SPECIES, ...EX.EXTRA_SPECIES];
  const TRIBES = ['underground', 'pop', 'abisal', 'psico', 'chatarra'];
  const unlockedSpecies = new Set(BASE_SPECIES);

  const PALETTES = Object.assign({
    pucho: { top: '#c95e18', mid: '#f28c28', bot: '#ffd075', scales: true, spot: 'rgba(130, 48, 10, 0.16)', lip: 0xe67924, jaw: 0xf4a038, lid: 0xe67a22, lowerLid: 0xf09230, bag: 0x9e546d, brow: 0x62249c, fin: 0xf49635, dorsal: 0xe86c1c, tail: 0xe86c1c },
    blob: { top: '#df789c', mid: '#f4a2be', bot: '#ffcfe0', scales: false, spot: 'rgba(160, 40, 80, 0.16)', lip: 0xec78a2, jaw: 0xec78a2, lid: 0xe684a6, lowerLid: 0xf4a0be, bag: 0xa84768, brow: 0xb33b66, fin: 0xec78a2, dorsal: 0xec78a2, tail: 0xec78a2 },
    nerdo: { top: '#c99f18', mid: '#f2cf46', bot: '#fff09c', scales: false, spot: 'rgba(140, 100, 10, 0.15)', lip: 0xf2cf46, jaw: 0xe8be32, lid: 0xe6be32, lowerLid: 0xf6db64, bag: 0x9c7f28, brow: 0x6b5212, fin: 0xf7e072, dorsal: 0xf7e072, tail: 0xe6be32 },
    pinzas: { top: '#b83414', mid: '#e86125', bot: '#ff9d62', scales: false, spot: 'rgba(110, 20, 5, 0.22)', lip: 0xd94d1e, jaw: 0xee7838, lid: 0xe86125, lowerLid: 0xf28246, bag: 0x992e14, brow: 0x451208, fin: 0xee5a1e, dorsal: 0xd94d1e, tail: 0xd94d1e },
    tortuga: { top: '#3b5c26', mid: '#5a8238', bot: '#9eb86b', scales: true, spot: 'rgba(30, 48, 18, 0.28)', lip: 0x6b9442, jaw: 0x99bd6a, lid: 0x6f9945, lowerLid: 0x91ba66, bag: 0x4b692c, brow: 0xd9ddd6, fin: 0x7da852, dorsal: 0x6b9442, tail: 0x6b9442 },
    depredador: { top: '#243463', mid: '#3b589e', bot: '#b6c9f2', scales: false, spot: 'rgba(18, 24, 52, 0.30)', lip: 0x3b589e, jaw: 0x5d7dc7, lid: 0x2f4682, lowerLid: 0x4d6bb5, bag: 0x1a264d, brow: 0xff3b58, fin: 0x4b6db8, dorsal: 0x27396b, tail: 0x27396b }
  }, EX.EXTRA_PALETTES);

  const MUTANT_PALETTES = [
    { top: '#2c8a22', mid: '#7cf238', bot: '#eaff8f', scales: true, spot: 'rgba(130, 15, 190, 0.25)', lip: 0x82e62e, jaw: 0xaaf553, lid: 0x6cd424, lowerLid: 0xa4f25a, bag: 0x4b2478, brow: 0xc227de, fin: 0xa6ff47, dorsal: 0x8b2be2, tail: 0x76e030 },
    { top: '#4b1682', mid: '#963be0', bot: '#ff8fe3', scales: false, spot: 'rgba(35, 235, 220, 0.26)', lip: 0xa84de8, jaw: 0xc973ff, lid: 0x8f38d4, lowerLid: 0xbf75f5, bag: 0x2d0d4d, brow: 0x45ffea, fin: 0xd478ff, dorsal: 0x30ebd5, tail: 0x9c3de3 },
    { top: '#0c7075', mid: '#26d6cf', bot: '#d4fffb', scales: true, spot: 'rgba(255, 55, 140, 0.24)', lip: 0x22c7bf, jaw: 0x62ede6, lid: 0x1fb3ab, lowerLid: 0x5ce3dc, bag: 0x0b4c52, brow: 0xff3d8e, fin: 0x4df0e6, dorsal: 0xff4596, tail: 0x1fc4bc },
    { top: '#781414', mid: '#e63922', bot: '#ffca45', scales: false, spot: 'rgba(20, 10, 10, 0.28)', lip: 0xd9351e, jaw: 0xf77036, lid: 0xd12e19, lowerLid: 0xf56e45, bag: 0x4f0c0c, brow: 0xffe44d, fin: 0xff6f2b, dorsal: 0x2e2b2b, tail: 0xe03d22 }
  ];

  const TRIBE_PALETTES = {
    pop: { top: '#ff70a6', mid: '#ff9ebb', bot: '#fff0f6', scales: false, spot: 'rgba(255, 220, 80, 0.28)', lip: 0xff5c97, jaw: 0xffb3cd, lid: 0xff70a6, lowerLid: 0xffbfd6, bag: 0xc94277, brow: 0x47c9ff, fin: 0x70e4ff, dorsal: 0xffe066, tail: 0xff70a6 },
    abisal: { top: '#0c1633', mid: '#1c2f5c', bot: '#3e619e', scales: true, spot: 'rgba(70, 255, 235, 0.24)', lip: 0x192a54, jaw: 0x2b4580, lid: 0x142245, lowerLid: 0x2c4782, bag: 0x070d1f, brow: 0x47ffea, fin: 0x29e3d0, dorsal: 0x3bfae6, tail: 0x1e386e },
    psico: { top: '#ff38b8', mid: '#924dff', bot: '#42fff2', scales: false, spot: 'rgba(255, 240, 30, 0.32)', lip: 0xe62ea6, jaw: 0xb370ff, lid: 0xd438ff, lowerLid: 0x78fff5, bag: 0x5c1180, brow: 0xfff036, fin: 0xfff036, dorsal: 0x42fff2, tail: 0xff38b8 },
    chatarra: { top: '#594233', mid: '#8c6549', bot: '#b89b7a', scales: false, spot: 'rgba(40, 38, 36, 0.34)', lip: 0x7d583d, jaw: 0x99795f, lid: 0x6b4b34, lowerLid: 0x9c7c62, bag: 0x332419, brow: 0xd9a13b, fin: 0x7a858c, dorsal: 0xc96428, tail: 0x7a858c }
  };

  const ALL_MUTATIONS = ['thirdEye', 'horns', 'neon', 'cig', 'glasses', 'fangs', 'claws', 'giant', 'tiny'];
  const FIRST_NAMES = ['Tito', 'Chola', 'Cacho', 'Lucho', 'Beto', 'Mimi', 'Pocho', 'Rulo', 'Fito', 'Nena', 'Pibe', 'Kiko', 'Coco', 'Zuzu', 'Bomba'];
  const pick = (a, b) => Math.random() < 0.5 ? a : b;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function checkDayUnlocks(day) {
    const newlyUnlocked = [];
    for (const dStr in EX.UNLOCK_SCHEDULE) {
      if (day >= Number(dStr)) {
        const sp = EX.UNLOCK_SCHEDULE[dStr];
        if (!unlockedSpecies.has(sp)) { unlockedSpecies.add(sp); newlyUnlocked.push({ day: Number(dStr), species: sp }); }
      }
    }
    return newlyUnlocked;
  }

  function createPureGenome(kind, tribe = 'underground') {
    return {
      isHybrid: false, roots: [kind], tribe, bodyKind: kind, colorKind: kind, eyeKind: kind,
      tailKind: kind, dorsalKind: kind, limbKind: kind,
      cig: kind === 'pucho', fangs: kind === 'pucho' || kind === 'pinzas' || kind === 'depredador' || kind === 'linterna' || kind === 'cocodrilo',
      glasses: kind === 'nerdo', thirdEye: kind === 'blob', shellBack: kind === 'tortuga', horns: false,
      sizeGene: 1.0, colorTint: { r: 1, g: 1, b: 1 }, mutantPalIdx: -1, mutations: []
    };
  }

  function applyMutation(g, mut) {
    if (!g.mutations.includes(mut)) g.mutations.push(mut);
    if (mut === 'thirdEye') g.thirdEye = true;
    else if (mut === 'horns') g.horns = true;
    else if (mut === 'neon') g.mutantPalIdx = Math.floor(Math.random() * MUTANT_PALETTES.length);
    else if (mut === 'cig') g.cig = true;
    else if (mut === 'glasses') g.glasses = true;
    else if (mut === 'fangs') g.fangs = true;
    else if (mut === 'claws') g.limbKind = 'pinzas';
    else if (mut === 'giant') g.sizeGene = clamp(g.sizeGene * 1.22, 0.78, 1.30);
    else if (mut === 'tiny') g.sizeGene = clamp(g.sizeGene * 0.80, 0.75, 1.25);
  }

  function crossGenomes(gA, gB) {
    const bodyKind = pick(gA.bodyKind, gB.bodyKind), other = bodyKind === gA.bodyKind ? gB : gA;
    const roots = Array.from(new Set([...(gA.roots || [gA.bodyKind]), ...(gB.roots || [gB.bodyKind])])).slice(0, 3);
    let tribe = pick(gA.tribe || 'underground', gB.tribe || 'underground');
    if (Math.random() < 0.22) tribe = TRIBES[Math.floor(Math.random() * TRIBES.length)];

    const g = {
      isHybrid: gA.bodyKind !== gB.bodyKind || gA.isHybrid || gB.isHybrid, roots, tribe, bodyKind,
      colorKind: pick(gA.colorKind, gB.colorKind), eyeKind: pick(gA.eyeKind, gB.eyeKind),
      tailKind: pick(gA.tailKind, gB.tailKind), dorsalKind: pick(gA.dorsalKind, gB.dorsalKind), limbKind: pick(gA.limbKind, gB.limbKind),
      cig: (gA.cig && gB.cig) || ((gA.cig || gB.cig) && Math.random() < 0.55),
      fangs: (gA.fangs && gB.fangs) || ((gA.fangs || gB.fangs) && Math.random() < 0.55),
      glasses: (gA.glasses && gB.glasses) || ((gA.glasses || gB.glasses) && Math.random() < 0.55),
      thirdEye: (gA.thirdEye && gB.thirdEye) || ((gA.thirdEye || gB.thirdEye) && Math.random() < 0.55),
      shellBack: (gA.shellBack && gB.shellBack) || ((gA.shellBack || gB.shellBack) && Math.random() < 0.45),
      horns: (gA.horns && gB.horns) || ((gA.horns || gB.horns) && Math.random() < 0.5),
      sizeGene: clamp(((gA.sizeGene || 1) + (gB.sizeGene || 1)) / 2 + (Math.random() - 0.5) * 0.16, 0.80, 1.24),
      colorTint: {
        r: clamp(((gA.colorTint?.r || 1) + (gB.colorTint?.r || 1)) / 2 + (Math.random() - 0.5) * 0.24, 0.72, 1.22),
        g: clamp(((gA.colorTint?.g || 1) + (gB.colorTint?.g || 1)) / 2 + (Math.random() - 0.5) * 0.24, 0.72, 1.22),
        b: clamp(((gA.colorTint?.b || 1) + (gB.colorTint?.b || 1)) / 2 + (Math.random() - 0.5) * 0.24, 0.72, 1.22)
      },
      mutantPalIdx: (gA.mutantPalIdx >= 0 && Math.random() < 0.45) ? gA.mutantPalIdx : (gB.mutantPalIdx >= 0 && Math.random() < 0.45 ? gB.mutantPalIdx : -1),
      mutations: []
    };
    if (g.isHybrid && other.bodyKind !== bodyKind) {
      let diffs = 0;
      if (g.tailKind !== bodyKind) diffs++; if (g.limbKind !== bodyKind) diffs++;
      if (g.colorKind !== bodyKind) diffs++; if (g.dorsalKind !== bodyKind) diffs++;
      if (diffs < 2) { g.tailKind = other.tailKind; g.limbKind = other.limbKind; if (Math.random() < 0.65) g.colorKind = other.colorKind; }
    }
    if (Math.random() < (g.isHybrid ? 0.55 : 0.28)) applyMutation(g, ALL_MUTATIONS[Math.floor(Math.random() * ALL_MUTATIONS.length)]);
    if (Math.random() < 0.18) applyMutation(g, ALL_MUTATIONS[Math.floor(Math.random() * ALL_MUTATIONS.length)]);
    return g;
  }

  function createAdoptGenome(presentKinds) {
    const pool = Array.from(unlockedSpecies);
    const missing = pool.filter(k => !presentKinds.has(k));
    if (missing.length > 0 && Math.random() < 0.55) {
      const k = missing[Math.floor(Math.random() * missing.length)];
      const tr = Math.random() < 0.30 ? TRIBES[Math.floor(Math.random() * TRIBES.length)] : 'underground';
      const g = createPureGenome(k, tr);
      g.sizeGene = 0.90 + Math.random() * 0.22;
      g.colorTint = { r: 0.85 + Math.random() * 0.3, g: 0.85 + Math.random() * 0.3, b: 0.85 + Math.random() * 0.3 };
      if (Math.random() < 0.30) applyMutation(g, ALL_MUTATIONS[Math.floor(Math.random() * ALL_MUTATIONS.length)]);
      return g;
    }
    const a = pool[Math.floor(Math.random() * pool.length)];
    let b = pool[Math.floor(Math.random() * pool.length)];
    if (b === a) b = pool[(pool.indexOf(a) + 1) % pool.length];
    return crossGenomes(createPureGenome(a, TRIBES[Math.floor(Math.random() * TRIBES.length)]), createPureGenome(b, TRIBES[Math.floor(Math.random() * TRIBES.length)]));
  }

  function getPalette(g) {
    if (g && g.mutantPalIdx >= 0 && MUTANT_PALETTES[g.mutantPalIdx]) return MUTANT_PALETTES[g.mutantPalIdx];
    if (g && g.tribe && TRIBE_PALETTES[g.tribe]) return TRIBE_PALETTES[g.tribe];
    return PALETTES[(g && g.colorKind) || 'pucho'] || PALETTES.pucho;
  }

  function defaultBabyName(g, parents) {
    if (parents && parents.length >= 2) {
      const p1 = parents[0].split(' ')[0], p2 = parents[1].split(' ')[1] || parents[1].split(' ')[0];
      return p1 !== p2 ? `${p1}-${p2} Jr.` : `${p1} Jr.`;
    }
    const fn = FIRST_NAMES[Math.floor(Math.random() * FIRST_NAMES.length)];
    const sp = Pecera.t('sp_' + g.bodyKind).split(' ').pop();
    return `${fn} ${sp}`;
  }

  function describeGenome(g) {
    const t = Pecera.t;
    const roots = (g.roots && g.roots.length ? g.roots : [g.bodyKind]).map(k => t('sp_' + k));
    let txt = g.isHybrid && roots.length > 1 ? `${t('hybridLabel')} (${roots.join(' × ')})` : `${t('pureLabel')} (${roots[0]})`;
    if (g.tribe && g.tribe !== 'underground') txt += ` · ${t('tribe_' + g.tribe)}`;
    if (g.mutations && g.mutations.length) txt += ` · ${t('mutLabel')}: ${g.mutations.map(m => t('mut_' + m)).join(', ')}`;
    return txt;
  }

  function buildLineage(a, b) {
    const gp = [];
    if (a.passport && a.passport.parents) gp.push(...a.passport.parents);
    if (b.passport && b.passport.parents) gp.push(...b.passport.parents);
    return { parents: [a.name, b.name], grandparents: gp.slice(0, 4) };
  }

  Pecera.ADN = { BASE_SPECIES, ALL_SPECIES, TRIBES, PALETTES, unlockedSpecies, checkDayUnlocks, createPureGenome, applyMutation, crossGenomes, createAdoptGenome, getPalette, defaultBabyName, describeGenome, buildLineage };
})();