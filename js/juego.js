window.Pecera = window.Pecera || {};

(function() {
  const E = Pecera.Estilo, C = Pecera.Criaturas, A = Pecera.Accesorios, T = Pecera.Tiempo, S = Pecera.Audio;
  const V = Pecera.Vida, ADN = Pecera.ADN, B = Pecera.Cerebro, Eco = Pecera.Ecosistema, G = Pecera.Guardado, ED = Pecera.Editor, COM = Pecera.Comunidad;

  const canvas = document.getElementById('c3d'), glassCanvas = document.getElementById('glass-fx'), gctx = glassCanvas.getContext('2d');
  const clockEl = document.getElementById('clock-pill'), pillsEl = document.getElementById('stage-pills'), climEl = document.getElementById('climate-pill');
  const roomPillEl = document.getElementById('room-pill');
  const overEl = document.getElementById('overpop-pill'), unlockEl = document.getElementById('unlock-banner'), bgImgEl = document.getElementById('bg-img');

  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, stencil: true });
  renderer.setSize(960, 540, false); renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(36, 960 / 540, 0.1, 100);
  const tankFog = new THREE.Fog(0x568278, 11.5, 25.0);
  const ambLight = new THREE.AmbientLight(0xdff5ec, 0.85); scene.add(ambLight);
  const dirLight = new THREE.DirectionalLight(0xfff4d4, 0.90); dirLight.position.set(3, 6, 7); scene.add(dirLight);

  let mode = 'tank', activeCharIdx = 0, tool = 'food', simSpeed = 1, nextStencilFishId = 7, nextRemoteStencil = 20;
  let studioYaw = -0.25, studioPitch = 0.05, dragging = false, activePtrId = null, lastMX = 0, lastMY = 0;
  let pendingAdoptGenome = null, renamingFish = null, hatchTargetFish = null, hatchFadeTimer = null;
  let workshopPreviewRig = null, workshopPropMesh = null, draggedProp = null, selectedProp = null;
  let activeTank = 'clasica', customTanks = {}, customProps = [], lastUnlockDay = 1, autoSaveAcc = 0, hasRealTankImg = true;
  const hoverPtr = { x: 0, y: 0, active: false }, cursorWorld = new THREE.Vector3();
  const BOUNDS = { yTop: 1.85, yBot: -2.06, zMin: -1.15, zMax: 1.05 }, TANK_SCALE = 0.66;
  const TANK_TINTS = { clasica: null, futbol: [40, 145, 70], rock: [130, 45, 165], nuclear: [115, 195, 30], carcel: [70, 95, 105], cabaret: [195, 30, 105], espacio: [25, 55, 140], oficina: [95, 125, 130] };

  function getCreatorName() { try { return localStorage.getItem('pecera_creator') || Pecera.t('creatorDefault'); } catch { return Pecera.t('creatorDefault'); } }
  function saveCreatorName(v) { const c = (v || '').trim(); if (c) try { localStorage.setItem('pecera_creator', c); } catch {} return c || getCreatorName(); }
  function getRoomScaleMult() { return (mode === 'tank' && COM.isCollective()) ? 0.80 : 1.0; }

  function visualMaxX(y, z) {
    const t = Math.max(0, Math.min(1, (y - BOUNDS.yBot) / (BOUNDS.yTop - BOUNDS.yBot)));
    return (11.5 - z) * 0.57763 * (0.620 + t * 0.085);
  }

  function getTankYLimits(z) {
    const halfH = (11.5 - z) * 0.32492;
    return {
      yTop: Math.min(BOUNDS.yTop, 0.15 + halfH * 0.54),
      yBot: Math.max(BOUNDS.yBot, 0.15 - halfH * 0.57)
    };
  }

  function getFishMargins(f) {
    const sc = TANK_SCALE * getRoomScaleMult() * V.getStageScale(f.vida) * (f.sizeGene || 1);
    const inf = 1 + (f.inflateAmt || 0) * 0.34;
    const b = f.meshBounds || { halfSpan: 1.15, top: 0.65, bot: 0.45 };
    const baseMx = (f.genome?.limbKind === 'pinzas') ? 1.32 : (f.genome?.bodyKind === 'depredador' ? 1.24 : 1.12);
    const baseTop = f.genome?.bodyKind === 'nerdo' ? 1.05 : 0.62;
    const baseBot = f.genome?.bodyKind === 'nerdo' ? 0.68 : 0.42;
    return {
      sc,
      mx: Math.max(baseMx, b.halfSpan) * sc * inf,
      myTop: Math.max(baseTop, b.top) * sc * inf,
      myBot: Math.max(baseBot, b.bot) * sc * inf
    };
  }

  function measureMeshBounds(f) {
    f.rig.root.position.set(0, 0, 0);
    f.rig.root.rotation.set(0, 0, 0);
    f.rig.root.scale.setScalar(1);
    f.rig.root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(f.rig.root);
    const hx = Math.max(Math.abs(box.min.x), Math.abs(box.max.x), 0.90);
    const hz = Math.max(Math.abs(box.min.z), Math.abs(box.max.z), 0.45);
    f.meshBounds = {
      halfSpan: Math.min(2.2, Math.max(hx, hz) * 1.08),
      top: Math.min(1.6, Math.max(0.55, box.max.y * 1.05)),
      bot: Math.min(1.4, Math.max(0.40, Math.abs(box.min.y) * 1.05))
    };
    f.rig.root.position.set(f.x, f.y, f.z);
  }

  function clampFishToTank(f) {
    if (!f || f.dyingTimer > 0 || f.beingEaten) return;
    if (!Number.isFinite(f.x)) f.x = 0;
    if (!Number.isFinite(f.y)) f.y = 0;
    if (!Number.isFinite(f.z)) f.z = 0;
    const mrg = getFishMargins(f);
    f.z = Math.max(BOUNDS.zMin, Math.min(BOUNDS.zMax, f.z));
    const yLim = getTankYLimits(f.z);
    if (f.isWallCrawler) {
      f.z = -0.18;
      const yLimW = getTankYLimits(f.z);
      f.y = Math.max(yLimW.yBot + 0.16 * mrg.sc, Math.min(yLimW.yTop - 0.35, f.y));
      const lxW = Math.max(0.35, visualMaxX(f.y, f.z) - Math.max(0.28 * mrg.sc, mrg.mx * 0.55));
      f.x = Math.max(-lxW, Math.min(lxW, f.x));
    } else {
      if (f.isBottomWalker) {
        f.y = yLim.yBot + Math.max(0.34 * getRoomScaleMult() * V.getStageScale(f.vida) * (f.sizeGene || 1), mrg.myBot);
      } else {
        const minY = yLim.yBot + mrg.myBot;
        const maxY = Math.max(minY + 0.05, yLim.yTop - mrg.myTop);
        if (f.y < minY) { f.y = minY; if (f.vy < 0) f.vy = Math.abs(f.vy) * 0.4; }
        if (f.y > maxY) { f.y = maxY; if (f.vy > 0) f.vy = -Math.abs(f.vy) * 0.4; }
      }
      const lx = Math.max(0.35, visualMaxX(f.y, f.z) - mrg.mx);
      if (f.x < -lx) { f.x = -lx; if (f.vx < 0) f.vx = Math.abs(f.vx) * 0.5; }
      if (f.x > lx) { f.x = lx; if (f.vx > 0) f.vx = -Math.abs(f.vx) * 0.5; }
    }
    f.rig.root.position.set(f.x, f.y, f.z);
  }

  function initFishProps(f, idx, sizeGene = 1.0) {
    f.awakeOverride = 0; f.yawnTimer = 0; f.nextYawnWait = 4 + Math.random() * 8; f.zzzTimer = 0.5 + Math.random();
    f.isNocturnal = (f.kind === 'pinzas' || f.kind === 'depredador' || f.kind === 'linterna');
    f.beatDir = idx % 2 === 0 ? 1 : -1; f.wasFrenzyClack = false; f.sizeGene = sizeGene; f.beingEaten = false; f.chompStep = 0; f.coughTimer = 0; f._coughed = false;
    f.crawlZRot = 0; if (f.isWallCrawler) f.z = -0.18;
    f._lastChaseFood = null; f._chaseFoodT = 0; f._foodSkip = new WeakMap(); f._socialCd = 0;
    f._netId = f._netId || ('f_' + Math.random().toString(36).slice(2, 8) + '_' + idx);

    measureMeshBounds(f);
    B.ensureBrain(f); scene.add(f.rig.root);
    clampFishToTank(f);
    return f;
  }

  const fishes = [], remoteFishes = [], remoteFishMap = new Map();
  const foods = [], eggs = [], smokes = [], bubbles = [], hearts = [], zzzList = [];
  const bootProp = A.createBootProp(); bootProp.rig.root.rotation.y = -0.14; scene.add(bootProp.rig.root);

  function spawnDefaultStarterFishes() {
    [['Don Pucho', 'pucho', -2.2, 0.50, 0.25, 0.95, false, 165, 1.0], ['Blobberto', 'blob', -0.4, 0.15, -0.35, -0.8, true, 140, 1.0], ['Nerdo Mar', 'nerdo', 1.4, 0.65, 0.2, -0.7, true, 115, 1.0],
     ['Don Pinzas', 'pinzas', -0.6, BOUNDS.yBot + 0.34, 0.25, 0.65, false, 210, 1.0], ['Tortugón', 'tortuga', 0.6, -0.55, -0.15, 0.5, true, 350, 1.05], ['Mordelón', 'depredador', 2.2, 0.10, -0.25, -1.1, false, 155, 1.0]]
    .forEach(([n, k, x, y, z, vx, sd, age, sg], i) => fishes.push(initFishProps(C.makeFishState(n, k, C.buildByKind(k, i + 1), x, y, z, vx, sd, { age }), i, sg)));
  }

  function applyTankBackground(id, notifyMissing = false) {
    activeTank = id || 'clasica'; document.getElementById('sel-tank').value = activeTank;
    if (customTanks[activeTank]) { hasRealTankImg = true; bgImgEl.onerror = null; bgImgEl.src = customTanks[activeTank]; return; }
    hasRealTankImg = true;
    const baseName = activeTank === 'clasica' ? 'assets/pecera_vacia' : 'assets/pecera_' + activeTank;
    bgImgEl.onerror = () => {
      if (bgImgEl.src.endsWith('.png')) bgImgEl.src = baseName + '.jpg';
      else if (!bgImgEl.src.includes('pecera_vacia')) {
        hasRealTankImg = false;
        if (notifyMissing) showAlert(Pecera.t('missingTankAlert', { theme: Pecera.t('tk_' + activeTank), id: activeTank }));
        bgImgEl.onerror = () => { bgImgEl.src = 'assets/pecera_vacia.jpg'; }; bgImgEl.src = 'assets/pecera_vacia.png';
      }
    };
    bgImgEl.src = baseName + '.png';
  }
  bgImgEl.onload = () => { bgImgEl.style.display = 'block'; };

  const saved = G.loadNow();
  if (saved && saved.fishes && saved.fishes.length) {
    T.state.day = saved.day || 1; T.state.hour = saved.hour || 10.5; lastUnlockDay = T.state.day;
    if (saved.climate) Object.assign(V.climate, saved.climate);
    if (saved.unlocked) saved.unlocked.forEach(s => ADN.unlockedSpecies.add(s));
    if (saved.graveyard) V.graveyard.push(...saved.graveyard);
    if (saved.customTanks) customTanks = saved.customTanks;
    if (saved.customProps) saved.customProps.forEach(p => { const mp = ED.createPropMesh(p); scene.add(mp.root); customProps.push(mp); });
    saved.fishes.forEach((sf, i) => {
      const id = (i % 18) + 1; if (id >= nextStencilFishId) nextStencilFishId = id + 1;
      const g = sf.genome && sf.genome.bodyKind ? sf.genome : ADN.createPureGenome(sf.kind || 'pucho');
      let fx = Number.isFinite(sf.x) ? sf.x : (-2.0 + (i % 5) * 1.0), fy = Number.isFinite(sf.y) ? sf.y : (i % 2 === 0 ? 0.5 : -0.3);
      if (Math.hypot(fx - bootProp.x, fy - bootProp.y) < 1.35) { fx = -2.2 + (i % 5) * 1.1; fy = (i % 2 === 0 ? 0.55 : -0.25); }
      const f = C.makeFishState(sf.name, sf.kind || g.bodyKind, C.buildFromGenome(g, id), fx, fy, Number.isFinite(sf.z) ? sf.z : (i % 2 === 0 ? 0.3 : -0.3), sf.vx || (i % 2 === 0 ? 0.9 : -0.9), sf.sadDefault, Object.assign({}, sf.passport, { genome: g }));
      f.vida = Object.assign(f.vida, sf.vida); initFishProps(f, i, sf.sizeGene || 1.0); fishes.push(f);
    });
    if (saved.eggs) saved.eggs.forEach(eg => { const em = new THREE.Group(), geo = new THREE.SphereGeometry(0.24, 16, 14); geo.scale(0.86, 1.15, 0.86); E.addDetailPart(em, geo, { color: 0xffe875 }, 0.024); em.position.set(eg.x, eg.y, eg.z); scene.add(em); eggs.push(Object.assign({ mesh: em }, eg)); });
    applyTankBackground(saved.activeTank || 'clasica', false);
  } else { spawnDefaultStarterFishes(); applyTankBackground('clasica', false); }

  const isNameTaken = n => fishes.some(f => f.name.toLowerCase() === n.toLowerCase()) || V.graveyard.some(g => g.name.toLowerCase() === n.toLowerCase());
  function getUniqueName(base) { if (!isNameTaken(base)) return base; for (const r of ['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']) if (!isNameTaken(`${base} ${r}`)) return `${base} ${r}`; return `${base} ${Math.floor(10 + Math.random() * 89)}`; }
  function worldToScreen(x, y, z) { const v = new THREE.Vector3(x, y, z).project(camera); return { x: (v.x * 0.5 + 0.5) * 960, y: (-v.y * 0.5 + 0.5) * 540 }; }
  function showAlert(txt) { unlockEl.textContent = txt; unlockEl.style.display = 'block'; }

  function syncRemoteFishes() {
    const snap = (COM.isCollective() && COM.getRemoteFishesSnapshot) ? COM.getRemoteFishesSnapshot() : [];
    const aliveKeys = new Set();
    for (const item of snap) {
      if (!item.remoteKey || !item.genome) continue;
      aliveKeys.add(item.remoteKey);
      let rf = remoteFishMap.get(item.remoteKey);
      if (!rf) {
        let rig;
        try {
          rig = C.buildFromGenome(item.genome, nextRemoteStencil);
        } catch {
          try { rig = C.buildByKind('pucho', nextRemoteStencil); } catch { continue; }
        }
        nextRemoteStencil++; if (nextRemoteStencil > 48) nextRemoteStencil = 20;
        const rx = Number.isFinite(item.x) ? item.x : (Math.random() - 0.5) * 3;
        const ry = Number.isFinite(item.y) ? item.y : 0.2;
        const rz = Number.isFinite(item.z) ? item.z : 0;
        rf = C.makeFishState(item.name || 'Amigo', item.kind || item.genome.bodyKind || 'pucho', rig, rx, ry, rz, item.vx || 0.6, false, { owner: item.owner || 'Amigo', genome: item.genome });
        rf.isRemote = true;
        rf.sizeGene = item.sizeGene || 1.0;
        rf.vida = { stage: item.stage || 'adult', hunger: 20, sickness: 0, stress: 10, pleasure: 60, stats: { pets: 0, pokes: 0, talents: 0 } };
        rf.beatDir = remoteFishes.length % 2 === 0 ? 1 : -1;
        rf.wasFrenzyClack = false;
        rf.jawOpen = 0; rf.squash = 1; rf.inflateAmt = 0; rf.inflateTimer = 0; rf.nervousTimer = 0; rf.hideTimer = 0; rf.clackTimer = 0; rf.moodT = 0; rf._socialCd = 0;
        rf.baseX = rx; rf.baseY = ry; rf.baseZ = rz;
        rf.sepX = 0; rf.sepY = 0; rf.sepZ = 0;
        rf.targetX = rx; rf.targetY = ry; rf.targetZ = rz;
        rf.targetYaw = Number.isFinite(item.yaw) ? item.yaw : 0;
        rf.targetInflate = item.inflateAmt || 0;
        measureMeshBounds(rf);
        scene.add(rf.rig.root);
        clampFishToTank(rf);
        remoteFishMap.set(item.remoteKey, rf);
        remoteFishes.push(rf);
      } else {
        rf.targetX = Number.isFinite(item.x) ? item.x : rf.baseX;
        rf.targetY = Number.isFinite(item.y) ? item.y : rf.baseY;
        rf.targetZ = Number.isFinite(item.z) ? item.z : rf.baseZ;
        rf.targetYaw = Number.isFinite(item.yaw) ? item.yaw : rf.yaw;
        rf.vx = Number.isFinite(item.vx) ? item.vx : rf.vx;
        rf.vz = Number.isFinite(item.vz) ? item.vz : rf.vz;
        rf.sleeping = !!item.sleeping;
        if (rf.moodT <= 0) rf.mood = item.mood || 'normal';
        rf.targetInflate = item.inflateAmt || 0;
        if (item.clack) rf.clackTimer = Math.max(rf.clackTimer || 0, 0.35);
        rf.vida.stage = item.stage || 'adult';
        rf.passport.owner = item.owner || rf.passport.owner;
      }
    }
    for (let i = remoteFishes.length - 1; i >= 0; i--) {
      const rf = remoteFishes[i];
      const k = Array.from(remoteFishMap.entries()).find(([, v]) => v === rf)?.[0];
      if (!k || !aliveKeys.has(k)) {
        scene.remove(rf.rig.root);
        if (k) remoteFishMap.delete(k);
        remoteFishes.splice(i, 1);
      }
    }
  }

  function animateRemoteFish(rf, rawDt, mus, wx, musicAwake) {
    const mrg = getFishMargins(rf), scNow = mrg.sc;
    rf.rig.root.scale.setScalar(scNow);
    rf._socialCd = Math.max(0, (rf._socialCd || 0) - rawDt);
    rf.moodT = Math.max(0, (rf.moodT || 0) - rawDt);
    if (rf.moodT <= 0 && (rf.mood === 'happy' || rf.mood === 'shock' || rf.mood === 'mad')) rf.mood = 'normal';
    rf.squash += (1 - (rf.squash || 1)) * Math.min(1, rawDt * 8);

    // Curiosidad por la comida local
    let foodLookYaw = null, tj = 0;
    if (!rf.sleeping && foods.length) {
      let nearF = null, bestD = 2.6;
      for (const fd of foods) {
        if (fd.eatenBy) continue;
        const d = Math.hypot(fd.mesh.position.x - rf.x, fd.mesh.position.y - rf.y, fd.mesh.position.z - rf.z);
        if (d < bestD) { bestD = d; nearF = fd; }
      }
      if (nearF) {
        const dx = nearF.mesh.position.x - rf.x, dy = nearF.mesh.position.y - rf.y, dz = nearF.mesh.position.z - rf.z;
        const len = Math.hypot(dx, dy, dz) || 1;
        rf.sepX += (dx / len) * 0.75 * rawDt;
        rf.sepY += (dy / len) * 0.55 * rawDt;
        rf.sepZ += (dz / len) * 0.75 * rawDt;
        foodLookYaw = -Math.atan2(dz, dx);
        if (bestD < 1.8) tj = -0.55;
      }
    }

    rf.baseX += (rf.targetX - rf.baseX) * Math.min(1, rawDt * 3.0);
    rf.baseY += (rf.targetY - rf.baseY) * Math.min(1, rawDt * 3.0);
    rf.baseZ += (rf.targetZ - rf.baseZ) * Math.min(1, rawDt * 3.0);
    const decay = Math.max(0, 1 - rawDt * 1.9);
    rf.sepX = Math.max(-1.4, Math.min(1.4, rf.sepX * decay));
    rf.sepY = Math.max(-0.9, Math.min(0.9, rf.sepY * decay));
    rf.sepZ = Math.max(-1.1, Math.min(1.1, rf.sepZ * decay));

    rf.x = rf.baseX + rf.sepX;
    rf.y = rf.baseY + rf.sepY;
    rf.z = rf.baseZ + rf.sepZ;
    clampFishToTank(rf);

    const goalYaw = foodLookYaw !== null ? foodLookYaw : rf.targetYaw;
    let df = goalYaw - rf.yaw;
    while (df > Math.PI) df -= Math.PI * 2;
    while (df < -Math.PI) df += Math.PI * 2;
    rf.yaw += df * Math.min(1, rawDt * 5.0);
    rf.rig.root.rotation.y = rf.yaw;

    const spd = Math.hypot(rf.vx || 0.5, rf.vz || 0);
    rf.phase += rawDt * (4.0 + spd * 2.2) * (rf.sleeping ? 0.38 : 1) * (1 + mus.intensity * 0.85);
    const amp = (0.08 + spd * 0.04) * (1 + mus.intensity * 0.35);
    if (rf.rig.waveAxis !== 'none') {
      const pa = rf.rig.bodyGeo.attributes.position, bs = rf.rig.baseBodyPos;
      for (let i = 0; i < pa.count; i++) pa.setXYZ(i, bs[i * 3], bs[i * 3 + 1], bs[i * 3 + 2] + E.spineWaveAt(rf.rig.waveAxis === 'y' ? bs[i * 3 + 1] : bs[i * 3], rf.phase, amp));
      pa.needsUpdate = true; rf.rig.bodyGeo.computeVertexNormals();
    }
    if (rf.rig.tailJoint) { rf.rig.tailJoint.position.z = E.spineWaveAt(rf.rig.tailX || -0.8, rf.phase, amp); rf.rig.tailJoint.rotation.y = Math.sin(rf.phase - 1.55) * 0.34; }
    if (rf.rig.dorsal) rf.rig.dorsal.position.z = E.spineWaveAt(rf.rig.dorsalX || -0.32, rf.phase, amp);
    if (rf.rig.glassesGrp) { rf.nervousTimer = Math.max(0, (rf.nervousTimer || 0) - rawDt); rf.rig.glassesGrp.rotation.x = rf.nervousTimer > 0 ? 0.08 + Math.sin(rf.nervousTimer * 28) * 0.16 : 0.08; }
    if (rf.rig.neckGroup) { rf.hideTimer = Math.max(0, (rf.hideTimer || 0) - rawDt); rf.rig.neckGroup.position.x += ((rf.hideTimer > 0 ? 0.18 : 0.68) - rf.rig.neckGroup.position.x) * Math.min(1, rawDt * 9); }
    if (rf.rig.legs?.length) for (const l of rf.rig.legs) l.joint.rotation.z = Math.sin(rf.phase * 2.4 + l.idx * 1.5) * 0.35 * (l.idx % 2 === 0 ? 1 : -1) * l.side;
    if (rf.rig.bigClaw) {
      rf.clackTimer = Math.max(0, (rf.clackTimer || 0) - rawDt);
      if (mus.intensity >= 0.9 && mus.beatPulse > 0.92 && !rf.wasFrenzyClack) { rf.clackTimer = 0.25; rf.wasFrenzyClack = true; }
      else if (mus.beatPulse < 0.5) rf.wasFrenzyClack = false;
      const cl = rf.clackTimer > 0;
      rf.rig.bigClaw.armJoint.rotation.z = cl ? 0.55 + Math.sin(rf.clackTimer * 18) * 0.22 : Math.sin(rf.phase * 0.6) * 0.10;
      rf.rig.bigClaw.thumbJoint.rotation.z = cl ? -Math.abs(Math.sin(rf.clackTimer * 18)) * 0.72 : -0.14;
    }
    for (const fn of rf.rig.fins) { fn.joint.rotation.y = Math.sin(rf.phase * 1.2) * (0.40 + mus.intensity * 0.25) * fn.side; fn.joint.rotation.z = Math.cos(rf.phase * 1.2) * 0.22; }

    if (rf.genome?.cig && rf.rig.ember && rf.puffWait > 0) {
      rf.puffWait -= rawDt;
      if (rf.puffWait <= 0) emitSmokeCurl(rf);
    }
    if (rf.genome?.bodyKind === 'blob') {
      if (rf.inflateTimer > 0) { rf.inflateTimer -= rawDt; rf.inflateAmt += (1 - rf.inflateAmt) * Math.min(1, rawDt * 8); if (rf.burpPending && rf.inflateTimer < 0.45) { rf.burpPending = false; S.playSfx('burp'); spawnParticle(rf.x, rf.y, rf.z, 0xdffeff, 0.12 * scNow, 0.9); } }
      else rf.inflateAmt += ((rf.targetInflate || 0) - rf.inflateAmt) * Math.min(1, rawDt * 6);
    } else {
      rf.inflateAmt += ((rf.targetInflate || 0) - rf.inflateAmt) * Math.min(1, rawDt * 6);
    }

    const hbz = musicAwake && !rf.sleeping ? -mus.beatPulse * mus.intensity * 0.24 : 0;
    const hbx = musicAwake && !rf.sleeping ? mus.beatPulse * mus.intensity * 0.16 * rf.beatDir : 0;
    const inf = 1 + rf.inflateAmt * 0.34, bsq = 1 + mus.beatPulse * mus.intensity * 0.08;
    rf.rig.bodyPivot.scale.set(rf.squash * inf * bsq, (2 - rf.squash) * inf / bsq, rf.squash * inf);
    rf.rig.bodyPivot.rotation.x += (hbx - rf.rig.bodyPivot.rotation.x) * Math.min(1, rawDt * 14);
    rf.rig.bodyPivot.rotation.z = hbz;

    if (mus.mode === 'metal' && tj === 0) tj = -0.28 * mus.beatPulse;
    rf.jawOpen = (rf.jawOpen || 0) + (tj - (rf.jawOpen || 0)) * Math.min(1, rawDt * 16);
    rf.rig.jawGroup.rotation.z = rf.jawOpen;
    if (rf.rig.cigPivot) rf.rig.cigPivot.rotation.z = rf.jawOpen * 0.35;

    if (rf.blinkProg < 0) { rf.blinkWait -= rawDt * (1 + wx.saltAmt * 2); if (rf.blinkWait <= 0) rf.blinkProg = 0; }
    else { rf.blinkProg += rawDt / 0.22; if (rf.blinkProg >= 1) { rf.blinkProg = -1; rf.blinkWait = 2.4 + Math.random() * 2; } }
    const ba = rf.sleeping ? 1 : (rf.blinkProg >= 0 ? Math.sin(rf.blinkProg * Math.PI) : 0);
    let tUp = 0.24, tLow = -0.40, tBt = 0.14;
    if (rf.mood === 'mad' || mus.mode === 'metal') { tUp = -0.22; tLow = -0.28; tBt = -0.45; }
    else if (rf.mood === 'shock' || mus.mode === 'electro') { tUp = 0.50; tLow = -0.60; tBt = 0.24; }
    else if (rf.mood === 'happy' || mus.mode === 'rock') { tUp = 0.16; tLow = 0.34; }
    for (const e of rf.rig.eyes) { e.upperLid.rotation.z = tUp + (-1.3 - tUp) * ba; e.lowerLid.rotation.z = tLow + (1.2 - tLow) * ba; e.brow.rotation.z = tBt * e.side; }
  }

  function softTankWash(rgb, alpha) {
    if (alpha <= 0.01) return;
    const g = gctx.createRadialGradient(480, 268, 170, 480, 268, 460);
    g.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`);
    g.addColorStop(0.75, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${(alpha * 0.72).toFixed(3)})`);
    g.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);
    gctx.fillStyle = g; gctx.fillRect(0, 0, 960, 540);
  }

  function drawGlassOverlay(timeSec, nightAmt, wx) {
    if (mode !== 'tank' && !ED.isGuideOn()) return;
    const W = 960, H = 540; gctx.clearRect(0, 0, W, H);
    if (mode === 'tank') {
      const tkRgb = TANK_TINTS[activeTank];
      if (tkRgb) softTankWash(tkRgb, hasRealTankImg ? 0.06 : 0.14);
      if (nightAmt > 0.05) { gctx.fillStyle = `rgba(10, 20, 52, ${nightAmt * 0.14})`; gctx.fillRect(0, 0, W, H); }
      if (wx.coldAmt > 0.05) softTankWash([85, 195, 255], wx.coldAmt * 0.13);
      if (wx.warmAmt > 0.05) softTankWash([255, 155, 55], wx.warmAmt * 0.12);
      if (wx.saltAmt > 0.05) softTankWash([45, 195, 165], wx.saltAmt * 0.10);
      if (wx.overRatio > 0.02) softTankWash([98, 172, 58], Math.min(0.20, wx.overRatio * 0.18));

      const sheen = gctx.createLinearGradient(140, 80, 340, 380);
      sheen.addColorStop(0, 'rgba(235, 255, 250, 0)'); sheen.addColorStop(0.5, 'rgba(235, 255, 250, 0.055)'); sheen.addColorStop(1, 'rgba(235, 255, 250, 0)');
      gctx.fillStyle = sheen; gctx.fillRect(110, 75, 740, 385);

      gctx.strokeStyle = 'rgba(215, 248, 240, 0.26)'; gctx.lineWidth = 2; gctx.beginPath();
      for (let x = 122; x <= 838; x += 16) { const y = 86 + Math.sin(x * 0.025 + timeSec * 2.1) * 2.2; if (x === 122) gctx.moveTo(x, y); else gctx.lineTo(x, y); }
      gctx.stroke();

      for (const z of zzzList) { gctx.save(); gctx.globalAlpha = Math.max(0, Math.min(1, z.life)); gctx.font = `bold 18px Bangers`; gctx.textAlign = 'center'; gctx.strokeStyle = '#0b0d0a'; gctx.lineWidth = 3; gctx.strokeText('Z', z.x, z.y); gctx.fillStyle = '#cbe2ff'; gctx.fillText('Z', z.x, z.y); gctx.restore(); }
      for (const f of fishes) if (!f.beingEaten && f.dyingTimer <= 0 && f.passport.pendingMessage) {
        const sp = worldToScreen(f.x, f.y + 0.65 * getRoomScaleMult() * V.getStageScale(f.vida) * (f.sizeGene || 1), f.z);
        gctx.font = 'bold 14px Bangers, sans-serif'; gctx.textAlign = 'center';
        gctx.strokeStyle = '#0b0d0a'; gctx.lineWidth = 3; gctx.strokeText('💌', sp.x, sp.y);
        gctx.fillStyle = '#fff59d'; gctx.fillText('💌', sp.x, sp.y);
      }
      if (COM.isCollective()) {
        for (const rf of remoteFishes) {
          const sc = getRoomScaleMult() * V.getStageScale(rf.vida) * (rf.sizeGene || 1);
          const sp = worldToScreen(rf.x, rf.y + 0.62 * sc, rf.z);
          const nearHover = hoverPtr.active && Math.hypot(cursorWorld.x - rf.x, cursorWorld.y - rf.y) < 1.15;
          const owner = rf.passport?.owner || 'Amigo';
          const lbl = nearHover ? `👤 ${owner} · ${rf.name}` : `👤 ${owner}`;
          gctx.font = 'bold 12.5px Bangers, sans-serif'; gctx.textAlign = 'center';
          gctx.strokeStyle = '#0b0d0a'; gctx.lineWidth = 3; gctx.strokeText(lbl, sp.x, sp.y);
          gctx.fillStyle = '#9effeb'; gctx.fillText(lbl, sp.x, sp.y);
        }
      }
    }
    if (ED.isGuideOn()) {
      gctx.save(); gctx.setLineDash([10, 7]); gctx.lineWidth = 3; gctx.strokeStyle = '#9eff4a';
      gctx.beginPath(); gctx.moveTo(108, 72); gctx.lineTo(855, 66); gctx.lineTo(812, 456); gctx.lineTo(152, 462); gctx.closePath(); gctx.stroke();
      gctx.strokeStyle = '#6be8ff'; gctx.beginPath(); gctx.moveTo(112, 88); gctx.lineTo(852, 86); gctx.stroke();
      gctx.strokeStyle = '#ffd34e'; gctx.beginPath(); gctx.moveTo(154, 422); gctx.lineTo(810, 420); gctx.stroke();
      gctx.setLineDash([]); gctx.font = 'bold 16px Bangers, sans-serif'; gctx.textAlign = 'center'; gctx.lineWidth = 4; gctx.strokeStyle = '#0b0d0a';
      [[480, 108, '#6be8ff', Pecera.t('guideWater')], [480, 260, '#9eff4a', Pecera.t('guideSwim')], [480, 410, '#ffd34e', Pecera.t('guideFloor')]].forEach(([tx, ty, col, txt]) => {
        gctx.strokeText(txt, tx, ty); gctx.fillStyle = col; gctx.fillText(txt, tx, ty);
      });
      gctx.restore();
    }
  }

  function updateVisibility() {
    const isTank = mode === 'tank', previewing = !!(workshopPreviewRig || workshopPropMesh);
    scene.fog = isTank ? tankFog : null; glassCanvas.style.display = (isTank || ED.isGuideOn()) ? 'block' : 'none';
    pillsEl.style.display = isTank ? 'flex' : 'none'; overEl.style.display = (isTank && fishes.length > V.HEALTHY_POPULATION) ? 'block' : 'none';
    bootProp.rig.root.visible = isTank && bootProp.enabled; customProps.forEach(p => { p.root.visible = isTank; }); eggs.forEach(eg => { eg.mesh.visible = isTank; });
    remoteFishes.forEach(rf => { rf.rig.root.visible = !previewing && isTank; });
    if (!isTank) { bgImgEl.style.filter = 'none'; Eco.clearBrawls(); Pecera.deselectProp(); }
    if (fishes.length > 0 && activeCharIdx >= fishes.length) activeCharIdx = 0;
    fishes.forEach((f, i) => {
      if (f.beingEaten) return;
      f.rig.root.visible = !previewing && (isTank || i === activeCharIdx);
      f.rig.root.scale.setScalar(isTank ? TANK_SCALE * getRoomScaleMult() * V.getStageScale(f.vida) * (f.sizeGene || 1) : 1.0);
      f.rig.eyes.forEach(e => e.eyeGrp.scale.setScalar(f.vida.stage === 'fry' ? 1.24 : 1.0));
    });
    const ab = document.getElementById('btn-adopt'); ab.disabled = fishes.length >= V.MAX_POPULATION; ab.classList.toggle('active', fishes.length < 2);
  }

  function setText(id, txt) { const el = document.getElementById(id); if (el) el.textContent = txt; }
  function setHtml(id, html) { const el = document.getElementById(id); if (el) el.innerHTML = html; }

  function updateTexts() {
    const t = Pecera.t;
    setText('btn-mode-tank', t('modeTank')); setText('btn-mode-studio', t('modeStudio'));
    document.getElementById('btn-mode-tank').classList.toggle('active', mode === 'tank'); document.getElementById('btn-mode-studio').classList.toggle('active', mode === 'studio');
    ['food', 'pet', 'poke', 'talent'].forEach(k => { setText('tool-' + k, t('tool' + k[0].toUpperCase() + k.slice(1))); });
    setText('btn-grave', `${t('btnGrave')} (${V.graveyard.length})`);
    setText('btn-adopt', t('btnAdopt')); setText('btn-save', t('btnSave'));
    setText('btn-load', t('btnLoad')); setText('btn-reset', t('btnReset')); setText('btn-help', t('btnHelp'));
    setText('btn-cfish', t('btnCreateFish')); setText('btn-cprop', t('btnCreateProp'));
    setText('btn-ctank', t('btnCreateTank')); setText('btn-msg', t('btnMsg')); setText('btn-recv', t('btnRecv'));
    setText('btn-gallery', t('btnGallery'));
    setText('gal-title', t('galTitle')); document.getElementById('gal-search').placeholder = t('galSearchPh');
    setText('gal-all', t('galAll')); setText('gal-fish', t('galFish'));
    setText('gal-prop', t('galProp')); setText('gal-tank', t('galTank'));
    setText('btn-social', t('btnSocial')); setText('btn-postal', t('btnPostal'));
    setText('splash-play', t('splashPlay')); setText('splash-help', t('btnHelp'));
    setText('splash-cafe', t('btnCafecito')); setText('help-cafe', t('btnCafecito'));
    setText('save-title', t('loadTitle')); setText('save-local-btn', t('loadLocalBtn'));
    setText('save-dl-btn', t('saveFileBtn')); setText('save-up-lbl', t('loadFileBtn'));
    setText('msg-title', t('msgTitle')); setHtml('msg-send-info', t('msgSendInfo'));
    const msgNote = document.getElementById('msg-note'); if (msgNote) msgNote.placeholder = t('msgNotePh');
    setText('msg-move-lbl', t('msgMoveOut'));
    setText('msg-wa-btn', t('msgWaBtn')); setText('msg-copy-btn', t('msgCopyBtn')); setText('msg-dl-btn', t('msgDlBtn'));
    const msgOut = document.getElementById('msg-code-out'); if (msgOut) msgOut.placeholder = t('msgOutPh');
    setHtml('msg-recv-info', t('msgRecvInfo'));
    const msgIn = document.getElementById('msg-code-in'); if (msgIn) msgIn.placeholder = t('msgInPh');
    setText('msg-in-btn', t('msgInBtn')); setText('msg-up-lbl', t('msgUpBtn'));

    const selTk = document.getElementById('sel-tank'); Array.from(selTk.options).forEach(o => { o.textContent = t('tk_' + o.value); });
    const bsx = document.getElementById('btn-sfx'); bsx.textContent = S.isSfxEnabled() ? t('sfxOn') : t('sfxOff'); bsx.classList.toggle('active', S.isSfxEnabled());
    const sel = document.getElementById('sel-music'); ['musNone', 'musAmbient', 'musRock', 'musElectro', 'musMetal'].forEach((k, i) => { sel.options[i].textContent = t(k); });
    setText('btn-lang', '🌐 ' + Pecera.lang.toUpperCase()); clockEl.title = t('clockTip'); climEl.title = t('climTip');
    if (Pecera.AyudaIA?.refreshLang) Pecera.AyudaIA.refreshLang();
    const ins = fishes[activeCharIdx];
    document.getElementById('hint').innerHTML = (mode === 'studio' && ins && !workshopPreviewRig && !workshopPropMesh)
      ? t('hintStudio', { name: ins.name, idx: activeCharIdx + 1, tot: fishes.length, mood: V.getMoodSummary(ins), dna: ADN.describeGenome(ins.genome), renameTip: t('renameTip'), treeBtn: t('treeBtn') })
      : t('hintTank', { healthy: V.HEALTHY_POPULATION, max: V.MAX_POPULATION });
  }

  function showHatchBanner(fish) { hatchTargetFish = fish; document.getElementById('hatch-input').value = fish.name; document.getElementById('hatch-banner').classList.add('open'); clearTimeout(hatchFadeTimer); hatchFadeTimer = setTimeout(() => document.getElementById('hatch-banner').classList.remove('open'), 14000); }
  Pecera.rerollHatch = () => { if (hatchTargetFish) document.getElementById('hatch-input').value = getUniqueName(ADN.defaultBabyName(hatchTargetFish.genome)); };
  Pecera.confirmHatchName = () => { const v = document.getElementById('hatch-input').value.trim(); if (hatchTargetFish && v) { hatchTargetFish.name = v; hatchTargetFish.passport.name = v; updateTexts(); G.saveNow(Pecera.API); } document.getElementById('hatch-banner').classList.remove('open'); hatchTargetFish = null; };
  function openNameModal(title, dnaTxt, defName, showCr) {
    const inp = document.getElementById('name-input'); document.getElementById('name-modal-title').textContent = title; document.getElementById('name-dna').textContent = dnaTxt;
    document.getElementById('name-cancel').textContent = Pecera.t('adoptCancel'); document.getElementById('name-ok').textContent = renamingFish ? Pecera.t('hatchOk') : Pecera.t('adoptOk');
    document.getElementById('creator-lbl').textContent = Pecera.t('creatorLabel'); document.getElementById('creator-input').value = getCreatorName();
    document.getElementById('creator-row').style.display = showCr ? 'flex' : 'none'; inp.value = defName;
    document.getElementById('name-modal').classList.add('open'); setTimeout(() => { inp.focus(); inp.select(); }, 30);
  }
  Pecera.closeNameModal = () => { document.getElementById('name-modal').classList.remove('open'); pendingAdoptGenome = null; renamingFish = null; };
  Pecera.rerollName = () => { const g = pendingAdoptGenome || renamingFish?.genome; if (g) document.getElementById('name-input').value = getUniqueName(ADN.defaultBabyName(g)); };
  Pecera.confirmNameModal = () => {
    const raw = document.getElementById('name-input').value.trim();
    if (renamingFish) { if (raw) { renamingFish.name = raw; renamingFish.passport.name = raw; updateTexts(); G.saveNow(Pecera.API); } Pecera.closeNameModal(); return; }
    if (pendingAdoptGenome && fishes.length < V.MAX_POPULATION) {
      const cr = saveCreatorName(document.getElementById('creator-input').value), g = pendingAdoptGenome, name = getUniqueName(raw || ADN.defaultBabyName(g)), id = nextStencilFishId++; if (nextStencilFishId > 18) nextStencilFishId = 7;
      const baby = C.makeFishState(name, g.bodyKind, C.buildFromGenome(g, id), (Math.random() - 0.5) * 2.4, (g.bodyKind === 'pinzas' || g.bodyKind === 'caracol') ? BOUNDS.yBot + 0.25 : 0.2, (Math.random() - 0.5) * 0.8, (Math.random() < 0.5 ? 1 : -1) * 0.8, false, { age: 0, creator: cr, owner: cr, genome: g });
      initFishProps(baby, fishes.length, g.sizeGene || 1.0); fishes.push(baby); S.playSfx('hatch'); updateVisibility(); updateTexts(); G.saveNow(Pecera.API);
    }
    Pecera.closeNameModal();
  };
  Pecera.renameActive = () => { const f = fishes[activeCharIdx]; if (!f) return; renamingFish = f; pendingAdoptGenome = null; openNameModal('✏️ ' + Pecera.t('renameTip'), ADN.describeGenome(f.genome), f.name, false); };
  Pecera.adoptBaby = () => { S.unlock(); if (fishes.length >= V.MAX_POPULATION) return; renamingFish = null; pendingAdoptGenome = ADN.createAdoptGenome(new Set(fishes.map(f => f.kind))); openNameModal(Pecera.t('adoptTitle'), ADN.describeGenome(pendingAdoptGenome), getUniqueName(ADN.defaultBabyName(pendingAdoptGenome)), true); };
  Pecera.prevChar = () => { if (!fishes.length) return; activeCharIdx = (activeCharIdx - 1 + fishes.length) % fishes.length; fishes[activeCharIdx].x = 0; fishes[activeCharIdx].y = 0; fishes[activeCharIdx].z = 0; updateVisibility(); updateTexts(); };
  Pecera.nextChar = () => { if (!fishes.length) return; activeCharIdx = (activeCharIdx + 1) % fishes.length; fishes[activeCharIdx].x = 0; fishes[activeCharIdx].y = 0; fishes[activeCharIdx].z = 0; updateVisibility(); updateTexts(); };
  Pecera.confirmReset = () => { if (confirm(Pecera.t('resetConfirm'))) G.resetSave(); };
  Pecera.deselectProp = () => { selectedProp = null; document.getElementById('prop-toolbar').classList.remove('open'); };
  Pecera.deleteSelectedProp = () => { if (!selectedProp) return; scene.remove(selectedProp.root); const idx = customProps.indexOf(selectedProp); if (idx !== -1) customProps.splice(idx, 1); Pecera.deselectProp(); G.saveNow(Pecera.API); };

  Pecera.openTree = () => {
    const f = fishes[activeCharIdx]; if (!f) return; const t = Pecera.t, p = f.passport;
    document.getElementById('tree-title').textContent = t('treeTitle'); document.getElementById('tree-close').textContent = t('graveClose');
    let h = `<div class="dna-tag">${t('treeMeta', { gen: p.generation, tribe: t('tribe_' + (f.genome?.tribe || 'underground')), creator: p.creator })} · ${ADN.describeGenome(f.genome)}</div>`;
    if (p.grandparents?.length) h += `<div class="tree-tier"><div class="tree-lbl">${t('treeGrandparents')}</div><div class="tree-row">${p.grandparents.map(n => `<div class="tree-node">${n}</div>`).join('')}</div><div>⬇️</div></div>`;
    h += p.parents?.length ? `<div class="tree-tier"><div class="tree-lbl">${t('treeParents')}</div><div class="tree-row">${p.parents.map(n => `<div class="tree-node">${n}</div>`).join('')}</div><div>⬇️</div></div>` : `<div style="text-align:center">${t('treeOrigin')}</div>`;
    h += `<div class="tree-tier"><div class="tree-lbl">${t('treeCurrent')}</div><div class="tree-row"><div class="tree-node main">${f.name}</div></div></div>`;
    const kids = [...fishes.filter(x => x.passport.parents.includes(f.name)).map(x => x.name), ...V.graveyard.filter(g => g.parents.includes(f.name)).map(g => g.name + ' 🪦')];
    if (kids.length) h += `<div class="tree-tier"><div>⬇️</div><div class="tree-lbl">${t('treeChildren')}</div><div class="tree-row">${kids.map(n => `<div class="tree-node">${n}</div>`).join('')}</div></div>`;
    document.getElementById('tree-body').innerHTML = h; document.getElementById('tree-modal').classList.add('open');
  };
  Pecera.closeTree = () => document.getElementById('tree-modal').classList.remove('open');
  Pecera.openGraveyard = () => {
    const t = Pecera.t; document.getElementById('grave-title').textContent = t('graveTitle'); document.getElementById('grave-close').textContent = t('graveClose');
    const grid = document.getElementById('grave-grid'); grid.innerHTML = V.graveyard.length ? '' : `<div style="grid-column:1/-1;text-align:center;padding:20px">${t('graveEmpty')}</div>`;
    V.graveyard.forEach(g => { const c = document.createElement('div'); c.className = 'tombstone'; c.innerHTML = `<div class="rip">R.I.P.</div><div class="tname">${g.name}</div><div style="font-size:12px">${t('graveMeta', { gen: g.generation, creator: g.creator, days: g.daysLived, day: g.dayDied })}</div>${g.parents.length ? `<div style="font-size:12px">${t('graveParents', { parents: g.parents.join(' × ') })}</div>` : ''}<div class="tepi">"${g.epitaph}"</div>`; grid.appendChild(c); });
    document.getElementById('grave-modal').classList.add('open');
  };
  Pecera.closeGraveyard = () => document.getElementById('grave-modal').classList.remove('open');
  Pecera.changeTank = id => { applyTankBackground(id, true); G.saveNow(Pecera.API); };
  Pecera.saveGame = () => { if (G.saveNow(Pecera.API)) { const b = document.getElementById('btn-save'); b.textContent = Pecera.t('savedMsg'); setTimeout(updateTexts, 1400); } };
  Pecera.cycleClimate = () => { S.unlock(); V.cycleClimate(); S.playSfx('bubble'); updateTexts(); };
  Pecera.toggleLang = () => { Pecera.lang = Pecera.lang === 'es' ? 'en' : 'es'; try { localStorage.setItem('pecera_lang', Pecera.lang); } catch {} updateTexts(); };
  Pecera.toggleSfx = () => { S.toggleSfx(); updateTexts(); };
  Pecera.changeMusic = val => { S.setMusicMode(val); fishes.forEach(f => { f.awakeOverride = val === 'ambient' ? 0 : 4; }); };
  Pecera.toggleSpeed = () => { S.unlock(); simSpeed = simSpeed === 1 ? 4 : 1; const b = document.getElementById('btn-speed'); b.textContent = `⏩ ${simSpeed}x`; b.classList.toggle('fast', simSpeed > 1); };
  Pecera.setMode = newMode => {
    S.unlock(); if (!fishes.length && newMode === 'studio' && !workshopPreviewRig && !workshopPropMesh) return;
    if (mode === newMode && mode === 'studio' && !workshopPreviewRig && !workshopPropMesh) { Pecera.nextChar(); return; }
    mode = newMode;
    if (mode === 'studio') { if (activeCharIdx >= fishes.length) activeCharIdx = 0; const f = fishes[activeCharIdx]; if (f) { f.x = 0; f.y = 0; f.z = 0; f.vx = 0; f.vy = 0; f.vz = 0; } canvas.style.cursor = 'grab'; }
    else { fishes.forEach((f, idx) => { if (f.x === 0 && f.y === 0) { f.x = -2.2 + (idx % 5) * 1.1; f.y = (f.isBottomWalker || f.isWallCrawler) ? BOUNDS.yBot + 0.3 : (idx % 2 === 0 ? 0.45 : -0.35); f.z = f.isWallCrawler ? -0.18 : (idx % 2 === 0 ? 0.35 : -0.35); f.vx = idx % 2 === 0 ? 0.9 : -0.9; } clampFishToTank(f); }); canvas.style.cursor = tool === 'food' ? 'crosshair' : 'default'; }
    updateVisibility(); updateTexts();
  };
  Pecera.triggerOrSet = t => {
    S.unlock(); tool = t; document.querySelectorAll('.bar button[id^="tool-"]').forEach(b => b.classList.remove('active')); document.getElementById('tool-' + t).classList.add('active');
    if (mode === 'studio' && fishes[activeCharIdx] && !workshopPreviewRig && !workshopPropMesh) {
      const f = fishes[activeCharIdx];
      if (t === 'food') spawnFoodAt(f.kind === 'nerdo' ? 1.15 : 1.25, f.kind === 'nerdo' ? 0.65 : 0.15, 0);
      else if (t === 'pet') applyPet(f); else if (t === 'poke') applyPoke(f); else if (t === 'talent') applyTalent(f);
    }
  };

  function applyTalent(f) {
    if (f.dyingTimer > 0 || f.beingEaten) return; f.awakeOverride = 10;
    if (f.vida?.stats) f.vida.stats.talents += 1;
    if (f.genome.cig) { f.puffWait = 0.18; S.playSfx('smoke'); }
    if (f.genome.bodyKind === 'blob') { f.inflateTimer = 2.0; f.burpPending = true; S.playSfx('inflate'); }
    else if (f.genome.glasses || f.kind === 'nerdo') { f.nervousTimer = 1.6; S.playSfx('nervous'); }
    else if (f.kind === 'tortuga') { f.hideTimer = 2.2; S.playSfx('bubble'); }
    else if (f.kind === 'depredador') { f.frenzyTimer = 1.4; f.mood = 'mad'; f.moodT = 1.5; S.playSfx('clack'); }
    else if (f.kind === 'ballena' || f.kind === 'linterna') { S.playSfx('bubble'); for (let i = 0; i < 6; i++) spawnParticle(f.x + (Math.random() - 0.5) * 0.3, f.y + 0.5, f.z, 0x62fff2, 0.055, 1.4); }
    if (f.rig.bigClaw) { f.clackTimer = 1.5; f.mood = 'mad'; f.moodT = 1.6; S.playSfx('clack'); }
  }
  function spawnFoodAt(x, y, z) {
    S.playSfx('dropFood'); const fs = mode === 'studio' ? 1.0 : 0.72;
    ['worm', 'flake'].forEach((fType, i) => {
      const w = new THREE.Group();
      if (fType === 'worm') { const m = E.addDetailPart(w, new THREE.SphereGeometry(0.10, 10, 10), { color: 0xff5a45 }, 0.022); m.scale.set(1.6, 0.78, 0.78); }
      else { const m = E.addDetailPart(w, new THREE.CylinderGeometry(0.11, 0.11, 0.05, 10), { color: 0xffe24a }, 0.020); m.rotation.x = 0.5; }
      w.scale.setScalar(fs);
      const fz = mode === 'studio' ? z : Math.max(BOUNDS.zMin + 0.15, Math.min(BOUNDS.zMax - 0.15, z));
      const fy = mode === 'studio' ? y : Math.max(getTankYLimits(fz).yBot + 0.25, Math.min(getTankYLimits(fz).yTop - 0.12, y));
      const lx = mode === 'studio' ? 2.5 : Math.max(0.3, visualMaxX(fy, fz) - 0.45);
      const fx = Math.max(-lx, Math.min(lx, x + (i === 0 ? -0.14 : 0.14)));
      w.position.set(fx, fy + (Math.random() - 0.5) * 0.08, fz); scene.add(w);
      foods.push({ mesh: w, type: fType, vy: mode === 'studio' ? -0.18 : -0.48, eatenBy: null, baseScale: fs, floorAge: 0 });
    });
    fishes.forEach(f => { f.awakeOverride = Math.max(f.awakeOverride, 8.0); });
  }
  function spawnHeart(x, y, z) { const grp = new THREE.Group(); grp.add(new THREE.Mesh(E.heartGeo, new THREE.MeshToonMaterial({ color: 0xff62a5 }))); grp.add(new THREE.Mesh(E.heartGeo, E.outlineMat(0.014, 0))); grp.position.set(x, y, z); const sc = mode === 'studio' ? 1.2 : 0.85; grp.scale.setScalar(sc); scene.add(grp); hearts.push({ mesh: grp, vy: 0.72, life: 1.45, phase: Math.random() * 6, baseScale: sc }); }
  function applyPet(f) { if (f.dyingTimer > 0 || f.beingEaten) return; S.playSfx('pet'); f.awakeOverride = 8; f.mood = 'happy'; f.moodT = 2.6; f.nuzzlePhase = 0; f.vida.pleasure = Math.min(100, f.vida.pleasure + 25); f.vida.stress = Math.max(0, f.vida.stress - 18); f.vida.stats.pets += 1; B.reinforce(f, 'cursor', 1.0, 'Mimos'); for (let i = 0; i < 4; i++) spawnHeart(f.x + (Math.random() - 0.5) * 0.7, f.y + 0.45, f.z + 0.2); }
  function applyPoke(f) { if (f.dyingTimer > 0 || f.beingEaten) return; S.playSfx('poke'); f.awakeOverride = 10; f.mood = 'shock'; f.moodT = 2.4; f.squash = 0.78; f.vida.stress = Math.min(100, f.vida.stress + 28); f.vida.pleasure = Math.max(0, f.vida.pleasure - 15); f.vida.stats.pokes += 1; B.reinforce(f, 'cursor', -1.0, 'Pinchazo'); if (f.genome.bodyKind === 'blob') { f.inflateTimer = 1.6; f.burpPending = true; S.playSfx('inflate'); } if (f.genome.glasses || f.kind === 'nerdo') { f.nervousTimer = 1.2; S.playSfx('nervous'); } if (f.kind === 'tortuga') f.hideTimer = 1.8; if (f.rig.bigClaw) { f.clackTimer = 1.1; f.mood = 'mad'; S.playSfx('clack'); } if (mode === 'tank' && !f.isWallCrawler) { f.vx = (f.vx >= 0 ? -1 : 1) * 2.5; f.vz = 1.0; } }
  function spawnEggBetween(a, b) {
    const g = ADN.crossGenomes(a.genome, b.genome), lin = ADN.buildLineage(a, b);
    const em = new THREE.Group(), eg = new THREE.SphereGeometry(0.24, 16, 14); eg.scale(0.86, 1.15, 0.86); E.addDetailPart(em, eg, { color: 0xffe875 }, 0.024);
    const ez = Math.max(BOUNDS.zMin + 0.15, Math.min(BOUNDS.zMax - 0.15, (a.z + b.z) / 2));
    const yLim = getTankYLimits(ez);
    const ey = Math.max(yLim.yBot + 0.24, Math.min(yLim.yTop - 0.25, (a.y + b.y) / 2));
    const lx = Math.max(0.4, visualMaxX(ey, ez) - 0.45);
    const ex = Math.max(-lx, Math.min(lx, (a.x + b.x) / 2));
    em.position.set(ex, ey, ez); scene.add(em);
    eggs.push({ mesh: em, genome: g, name: getUniqueName(ADN.defaultBabyName(g, [a.name, b.name])), generation: Math.max(a.passport.generation, b.passport.generation) + 1, parents: lin.parents, grandparents: lin.grandparents, timer: 7.0 });
    spawnHeart(em.position.x, em.position.y + 0.3, em.position.z);
  }
  function emitSmokeCurl(f) { if (!f.rig.ember) return; const wp = new THREE.Vector3(); f.rig.ember.getWorldPosition(wp); const fw = new THREE.Vector3(1, 0.2, 0).applyQuaternion(f.rig.root.quaternion).normalize(), sc = mode === 'studio' ? 1.0 : getFishMargins(f).sc; for (let i = 0; i < 5; i++) { const mat = new THREE.MeshBasicMaterial({ color: 0xe8efe2, transparent: true, opacity: 0.35 }), m = new THREE.Mesh(new THREE.SphereGeometry((0.042 + i * 0.012) * sc, 8, 8), mat); m.position.copy(wp).addScaledVector(fw, (0.06 + i * 0.06) * sc); scene.add(m); smokes.push({ mesh: m, mat, vx: fw.x * 0.28, vy: 0.50, vz: fw.z * 0.28, life: 1.25, phase: i }); } }
  function spawnParticle(x, y, z, color, r, vy) { const m = new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.52 })); m.position.set(x, y, z); scene.add(m); bubbles.push({ mesh: m, vy, life: 1.45 }); }

  const raycaster = new THREE.Raycaster(), pointer = new THREE.Vector2(), zPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  canvas.addEventListener('pointerdown', e => {
    S.unlock(); if (mode === 'studio') { dragging = true; activePtrId = e.pointerId; lastMX = e.clientX; lastMY = e.clientY; try { canvas.setPointerCapture(e.pointerId); } catch {} return; }
    const rect = canvas.getBoundingClientRect(); pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; raycaster.setFromCamera(pointer, camera);
    for (const p of customProps) if (raycaster.intersectObject(p.root, true).length > 0) {
      draggedProp = p; selectedProp = p; activePtrId = e.pointerId; canvas.style.cursor = 'grabbing';
      document.getElementById('prop-toolbar').classList.add('open');
      try { canvas.setPointerCapture(e.pointerId); } catch {} return;
    }
    for (const f of fishes) if (!f.beingEaten && f.passport.pendingMessage && raycaster.intersectObject(f.rig.root, true).length > 0) { showAlert(`💌 ${f.passport.senderName || 'Viajero'} → ${f.name}: "${f.passport.pendingMessage}"`); f.passport.pendingMessage = null; G.saveNow(Pecera.API); return; }
    if (tool === 'food') { const pt = new THREE.Vector3(); raycaster.ray.intersectPlane(zPlane, pt); if (Math.abs(pt.x) < visualMaxX(pt.y, 0) - 0.45 && pt.y <= BOUNDS.yTop - 0.05 && pt.y >= BOUNDS.yBot + 0.2) spawnFoodAt(pt.x, pt.y, (Math.random() - 0.5) * 0.7); }
    else {
      let hit = false; for (const f of fishes) if (!f.beingEaten && raycaster.intersectObject(f.rig.root, true).length > 0) { if (tool === 'pet') applyPet(f); else if (tool === 'poke') applyPoke(f); else if (tool === 'talent') applyTalent(f); hit = true; break; }
      if (!hit) {
        for (const rf of remoteFishes) if (raycaster.intersectObject(rf.rig.root, true).length > 0) {
          if (tool === 'pet') { S.playSfx('pet'); rf.mood = 'happy'; rf.moodT = 2.4; for (let i = 0; i < 3; i++) spawnHeart(rf.x + (Math.random() - 0.5) * 0.6, rf.y + 0.45, rf.z + 0.2); }
          else if (tool === 'poke') { S.playSfx('poke'); rf.mood = 'shock'; rf.moodT = 2.0; rf.squash = 0.78; rf.sepX += (rf.x >= 0 ? -0.6 : 0.6); }
          else if (tool === 'talent') applyTalent(rf);
          hit = true; break;
        }
      }
      if (!hit && bootProp.enabled && raycaster.intersectObject(bootProp.rig.root, true).length > 0) { bootProp.poke(); S.playSfx('boot'); }
    }
  });
  window.addEventListener('pointermove', e => {
    const rect = canvas.getBoundingClientRect(); hoverPtr.x = ((e.clientX - rect.left) / rect.width) * 2 - 1; hoverPtr.y = -((e.clientY - rect.top) / rect.height) * 2 + 1; hoverPtr.active = true;
    if (draggedProp && mode === 'tank' && e.pointerId === activePtrId) {
      raycaster.setFromCamera(hoverPtr, camera); const pt = new THREE.Vector3(); raycaster.ray.intersectPlane(zPlane, pt);
      const y = Math.max(BOUNDS.yBot + 0.02, Math.min(BOUNDS.yBot + 0.60, pt.y)), lx = Math.max(0.4, visualMaxX(y, -0.15) - 0.55);
      const x = Math.max(-lx, Math.min(lx, pt.x));
      draggedProp.root.position.set(x, y, -0.15); draggedProp.data.x = x; draggedProp.data.y = y; return;
    }
    if (!dragging || mode !== 'studio' || e.pointerId !== activePtrId) return;
    studioYaw += (e.clientX - lastMX) * 0.011; studioPitch = Math.max(-0.6, Math.min(0.6, studioPitch + (e.clientY - lastMY) * 0.009)); lastMX = e.clientX; lastMY = e.clientY;
  });
  const stopDrag = e => { if (e.pointerId === activePtrId) { if (draggedProp) { G.saveNow(Pecera.API); draggedProp = null; canvas.style.cursor = tool === 'food' ? 'crosshair' : 'default'; } dragging = false; activePtrId = null; } };
  window.addEventListener('pointerup', stopDrag); window.addEventListener('pointercancel', stopDrag);
  window.addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return; if (e.key === 'd' || e.key === 'D') COM.toggleDirector(); });

  Pecera.API = {
    renderFrame: () => renderer.render(scene, camera),
    getCreator: getCreatorName, getActiveTank: () => activeTank, getBgSrc: () => bgImgEl.src, getCustomTanks: () => customTanks,
    getCustomProps: () => customProps.map(p => p.data), getFishes: () => fishes, getEggs: () => eggs, getRenderNodes: () => ({ canvas, glassCanvas, bgImgEl }),
    getLocalFishStates: () => fishes
      .filter(f => f.dyingTimer <= 0 && !f.beingEaten)
      .slice(0, 6)
      .map((f, idx) => {
        if (!f._netId) f._netId = 'f_' + Math.random().toString(36).slice(2, 8) + '_' + idx;
        return {
          id: f._netId,
          name: f.name,
          kind: f.kind,
          genome: f.genome,
          sizeGene: +(f.sizeGene || 1).toFixed(2),
          stage: f.vida?.stage || 'adult',
          x: +f.x.toFixed(2),
          y: +f.y.toFixed(2),
          z: +f.z.toFixed(2),
          vx: +f.vx.toFixed(2),
          vz: +f.vz.toFixed(2),
          yaw: +f.yaw.toFixed(2),
          mood: f.mood || 'normal',
          sleeping: !!f.sleeping,
          inflateAmt: +(f.inflateAmt || 0).toFixed(2),
          clack: (f.clackTimer || 0) > 0
        };
      }),
    setCustomTankImage: (id, url) => { customTanks[id] = url; applyTankBackground(id, false); G.saveNow(Pecera.API); },
    addCustomProp: p => { const mp = ED.createPropMesh(p); scene.add(mp.root); customProps.push(mp); selectedProp = mp; document.getElementById('prop-toolbar').classList.add('open'); updateVisibility(); G.saveNow(Pecera.API); },
    previewWorkshopFish: g => { if (workshopPropMesh) { scene.remove(workshopPropMesh.root); workshopPropMesh = null; } if (workshopPreviewRig) scene.remove(workshopPreviewRig.root); workshopPreviewRig = C.buildFromGenome(g, 19); scene.add(workshopPreviewRig.root); Pecera.setMode('studio'); },
    previewWorkshopProp: p => { if (workshopPreviewRig) { scene.remove(workshopPreviewRig.root); workshopPreviewRig = null; } if (workshopPropMesh) scene.remove(workshopPropMesh.root); workshopPropMesh = ED.createPropMesh(p); workshopPropMesh.root.position.set(0, -0.45, 0); workshopPropMesh.root.scale.setScalar(1.45); scene.add(workshopPropMesh.root); Pecera.setMode('studio'); },
    clearWorkshopPreview: () => { if (workshopPreviewRig) { scene.remove(workshopPreviewRig.root); workshopPreviewRig = null; } if (workshopPropMesh) { scene.remove(workshopPropMesh.root); workshopPropMesh = null; } updateVisibility(); updateTexts(); },
    removeFish: idx => { const f = fishes[idx]; if (!f) return; scene.remove(f.rig.root); fishes.splice(idx, 1); updateVisibility(); updateTexts(); G.saveNow(Pecera.API); },
    addCustomFish: (name, g, cr) => {
      if (fishes.length >= V.MAX_POPULATION) return false;
      const id = nextStencilFishId++; if (nextStencilFishId > 18) nextStencilFishId = 7;
      const f = C.makeFishState(getUniqueName(name || 'Mutante'), g.bodyKind, C.buildFromGenome(g, id), -1.2, 0.2, 0.2, 0.85, false, { age: 120, creator: cr || getCreatorName(), owner: cr || getCreatorName(), genome: g });
      initFishProps(f, fishes.length, g.sizeGene || 1.0); fishes.push(f); S.playSfx('hatch'); updateVisibility(); updateTexts(); G.saveNow(Pecera.API); return true;
    },
    importMessengerFish: sf => {
      if (fishes.length >= V.MAX_POPULATION) return;
      const id = nextStencilFishId++; if (nextStencilFishId > 18) nextStencilFishId = 7;
      const f = C.makeFishState(getUniqueName(sf.name), sf.kind || sf.genome.bodyKind, C.buildFromGenome(sf.genome, id), 0, 0.3, 0.2, 0.85, sf.sadDefault, Object.assign({}, sf.passport, { genome: sf.genome }));
      if (sf.vida) f.vida = Object.assign(f.vida, sf.vida); if (sf.brain) f.brain = sf.brain;
      initFishProps(f, fishes.length, sf.sizeGene || 1.0); fishes.push(f); S.playSfx('hatch'); updateVisibility(); updateTexts(); G.saveNow(Pecera.API);
    }
  };

  const tmpMouth = new THREE.Vector3(), tmpInside = new THREE.Vector3(), tmpPrey = new THREE.Vector3(), tmpFoodGoal = new THREE.Vector3(), tmpBodyPos = new THREE.Vector3();
  let lastWx = V.getWaterEffects(6);

  function update(rawDt) {
    S.update(rawDt); const dt = rawDt * (mode === 'tank' ? simSpeed : 1);
    T.update(dt); V.updateClimate(dt, T.state.hour);
    autoSaveAcc += rawDt; if (autoSaveAcc > 10) { autoSaveAcc = 0; G.saveNow(Pecera.API); }

    syncRemoteFishes();

    if (T.state.day > lastUnlockDay) {
      lastUnlockDay = T.state.day; const unl = ADN.checkDayUnlocks(T.state.day);
      if (unl.length) { const u = unl[unl.length - 1]; S.playSfx('hatch'); showAlert(Pecera.t('unlockAlert', { day: u.day, name: Pecera.t('sp_' + u.species) })); G.saveNow(Pecera.API); }
    }

    const livingCount = fishes.filter(x => x.dyingTimer <= 0 && !x.beingEaten).length, wx = V.getWaterEffects(livingCount); lastWx = wx;
    const clk = T.formatClock(); clockEl.textContent = `${clk.icon} ${Pecera.t('dayPrefix')} ${clk.day} · ${clk.hhStr}:${clk.mmStr} · 🐟 ${fishes.length}/${V.HEALTHY_POPULATION}`;
    clockEl.classList.toggle('warn', fishes.length > V.HEALTHY_POPULATION); climEl.textContent = `${Pecera.t('clim_' + V.climate.mode)} · ${Math.round(V.climate.temp)}°C`;
    overEl.style.display = (mode === 'tank' && fishes.length > V.HEALTHY_POPULATION) ? 'block' : 'none';
    if (fishes.length > V.HEALTHY_POPULATION) overEl.textContent = Pecera.t('overpopWarn', { n: fishes.length, lim: V.HEALTHY_POPULATION });

    if (roomPillEl && COM.getRoomBadgeInfo) {
      const info = COM.getRoomBadgeInfo();
      if (mode === 'tank' && info.active) {
        roomPillEl.style.display = 'inline-block';
        const rLabel = info.roomType === 'privada' ? `🔒 ${info.roomCode}` : '🌎 Global';
        roomPillEl.textContent = `${rLabel} · 👥 ${info.peerCount}`;
        roomPillEl.title = Pecera.lang === 'en' ? 'Click to open Rooms / Chat or leave room' : 'Clic para abrir Salas / Chat o salir de la sala';
      } else {
        roomPillEl.style.display = 'none';
      }
    }

    const mus = S.getMusicState(), atm = T.getAtmosphere();
    if (mode === 'tank') {
      ambLight.color.copy(atm.ambientColor).lerp(new THREE.Color(0xffffff), 0.55);
      ambLight.intensity = Math.max(0.76, atm.ambientInt);
      dirLight.color.copy(atm.dirColor);
      dirLight.intensity = Math.max(0.70, atm.dirInt);
      tankFog.color.copy(atm.fogColor).lerp(new THREE.Color(0x568278), 0.45);
      if (wx.coldAmt > 0.05) tankFog.color.lerp(new THREE.Color(0x5a9ed1), wx.coldAmt * 0.30);
      if (wx.warmAmt > 0.05) tankFog.color.lerp(new THREE.Color(0xc48545), wx.warmAmt * 0.30);
      if (wx.overRatio > 0 || wx.saltAmt > 0) tankFog.color.lerp(new THREE.Color(0x4a8c6e), Math.min(0.40, wx.overRatio * 0.35 + wx.saltAmt * 0.30));
      bgImgEl.style.filter = `brightness(${Math.max(0.76, atm.bgBright).toFixed(2)}) hue-rotate(${atm.bgHue.toFixed(1)}deg)`;
    } else { ambLight.color.setHex(0xdff5ec); ambLight.intensity = 0.85; dirLight.color.setHex(0xfff4d4); dirLight.intensity = 0.90; }

    if (mode === 'tank' && hoverPtr.active) { raycaster.setFromCamera(hoverPtr, camera); raycaster.ray.intersectPlane(zPlane, cursorWorld); }
    if (mode === 'tank' && Math.random() < dt * (4.5 + wx.saltAmt * 14.0)) spawnParticle((Math.random() - 0.5) * 4.8, BOUNDS.yBot + 0.12, (Math.random() - 0.5) * 1.5, wx.overRatio > 0.2 ? 0xa3d468 : 0xdffeff, 0.04, 1.0 + wx.saltAmt * 0.4);
    if (mode === 'tank' && bootProp.enabled) {
      bootProp.bubbleTimer -= dt; if (bootProp.bubbleTimer <= 0) { bootProp.bubbleTimer = 0.9 + Math.random(); spawnParticle(bootProp.x - 0.14, bootProp.y + 0.58, bootProp.z, 0xdffeff, 0.036, 1.05); }
      bootProp.wobbleVel += (-bootProp.wobble * 24 - bootProp.wobbleVel * 4.5) * dt; bootProp.wobble += bootProp.wobbleVel * dt; bootProp.rig.pivot.rotation.z = bootProp.wobble;
    }
    if (mode === 'tank') customProps.forEach(p => { p.bubbleTimer -= dt; if (p.bubbleTimer <= 0) { p.bubbleTimer = 1.0 + Math.random(); spawnParticle(p.root.position.x, p.root.position.y + 0.7, p.root.position.z, 0xdffeff, 0.045, 1.1); } if (p.data.anim === 'wobble') p.pivot.rotation.z = Math.sin(performance.now() * 0.004) * 0.08; });

    if (mode === 'tank') for (let i = eggs.length - 1; i >= 0; i--) {
      const eg = eggs[i]; eg.timer -= dt;
      const floorEggY = getTankYLimits(eg.mesh.position.z).yBot + 0.18;
      if (eg.mesh.position.y > floorEggY) eg.mesh.position.y = Math.max(floorEggY, eg.mesh.position.y - 0.5 * dt);
      if (eg.timer <= 0) {
        if (fishes.length < V.MAX_POPULATION) {
          const g = eg.genome, id = nextStencilFishId++; if (nextStencilFishId > 18) nextStencilFishId = 7;
          const cr = getCreatorName(), baby = C.makeFishState(eg.name, g.bodyKind, C.buildFromGenome(g, id), eg.mesh.position.x, eg.mesh.position.y + 0.25, eg.mesh.position.z, 0.8, false, { age: 0, creator: cr, owner: cr, generation: eg.generation, parents: eg.parents, grandparents: eg.grandparents, genome: g });
          initFishProps(baby, fishes.length, g.sizeGene || 1.0); fishes.push(baby); S.playSfx('hatch'); updateVisibility(); showHatchBanner(baby); G.saveNow(Pecera.API);
        }
        scene.remove(eg.mesh); eggs.splice(i, 1);
      }
    }

    const propObs = mode === 'tank' ? (bootProp.enabled ? [{ x: bootProp.x, y: bootProp.y, z: bootProp.z }, ...customProps.map(p => p.root.position)] : customProps.map(p => p.root.position)) : [];
    for (let i = foods.length - 1; i >= 0; i--) {
      const fd = foods[i];
      if (fd.eatenBy && (!fishes.includes(fd.eatenBy) || fd.eatenBy.swallowingFood !== fd)) fd.eatenBy = null;
      if (!fd.eatenBy) {
        const fFloor = mode === 'studio' ? -1.1 : getTankYLimits(fd.mesh.position.z).yBot + 0.08;
        fd.mesh.position.y = Math.max(fFloor, fd.mesh.position.y + fd.vy * dt);
        fd.mesh.rotation.z += dt * 3;
        for (const o of propObs) {
          if (fd.mesh.position.y <= o.y + 0.95) {
            const dx = fd.mesh.position.x - o.x, dz = fd.mesh.position.z - o.z, d = Math.hypot(dx, dz) || 0.001;
            if (d < 0.95) { fd.mesh.position.x += (dx / d) * 1.4 * dt; fd.mesh.position.z += (dz / d) * 1.4 * dt; }
          }
        }
        if (mode === 'tank') {
          if (fd.mesh.position.y <= fFloor + 0.12) fd.floorAge = (fd.floorAge || 0) + Math.max(rawDt, dt * 0.5);
          if ((fd.floorAge || 0) > 7.0) {
            const shrink = Math.max(0, 1 - (fd.floorAge - 7.0) * 0.65);
            fd.mesh.scale.setScalar(fd.baseScale * shrink);
            if (fd.floorAge > 8.6) { scene.remove(fd.mesh); foods.splice(i, 1); }
          }
        }
      }
    }

    for (let i = bubbles.length - 1; i >= 0; i--) { const b = bubbles[i]; b.mesh.position.y += b.vy * rawDt; b.life -= rawDt * 0.65; b.mesh.material.opacity = Math.max(0, b.life * 0.45); if (b.life <= 0) { scene.remove(b.mesh); bubbles.splice(i, 1); } }
    for (let i = smokes.length - 1; i >= 0; i--) { const s = smokes[i]; s.mesh.position.y += s.vy * rawDt; s.life -= rawDt * 0.65; s.mat.opacity = Math.max(0, s.life * 0.30); if (s.life <= 0) { scene.remove(s.mesh); smokes.splice(i, 1); } }
    for (let i = hearts.length - 1; i >= 0; i--) { const h = hearts[i]; h.mesh.position.y += h.vy * rawDt; h.life -= rawDt * 0.7; if (h.life <= 0) { scene.remove(h.mesh); hearts.splice(i, 1); } }
    for (let i = zzzList.length - 1; i >= 0; i--) { const z = zzzList[i]; z.y -= 24 * rawDt; z.life -= rawDt * 0.65; if (z.life <= 0) zzzList.splice(i, 1); }

    if (mode === 'studio') { camera.position.lerp(new THREE.Vector3(0, 0.1, 4.35), Math.min(1, rawDt * 6)); camera.lookAt(0, 0, 0); }
    else { camera.position.lerp(new THREE.Vector3(0, 0.15, 11.5), Math.min(1, rawDt * 6)); camera.lookAt(0, 0.15, 0); }

    if (mode === 'studio' && (workshopPreviewRig || workshopPropMesh)) {
      remoteFishes.forEach(rf => { rf.rig.root.visible = false; });
      const target = workshopPreviewRig ? workshopPreviewRig.root : workshopPropMesh.root;
      target.rotation.y += (studioYaw - target.rotation.y) * Math.min(1, rawDt * 10);
      target.rotation.x += (studioPitch - target.rotation.x) * Math.min(1, rawDt * 10); return;
    }

    const activeList = mode === 'studio' ? (fishes[activeCharIdx] ? [fishes[activeCharIdx]] : []) : fishes;
    const isNight = T.state.hour >= 20.5 || T.state.hour < 6.2, isDusk = T.state.hour >= 18.0 && T.state.hour < 20.5, musicAwake = (mus.mode === 'rock' || mus.mode === 'electro' || mus.mode === 'metal');
    const percepts = { cursorActive: mode === 'tank' && hoverPtr.active && Math.abs(cursorWorld.x) < 4.5, cursorX: cursorWorld.x, cursorY: cursorWorld.y, bootEnabled: bootProp.enabled, bootX: bootProp.x, bootY: bootProp.y, bootZ: bootProp.z };
    if (mode === 'tank') Eco.update(fishes, dt, rawDt, bootProp, S.playSfx, isNight, scene);

    const nowMs = performance.now();
    for (let fi = activeList.length - 1; fi >= 0; fi--) {
      const f = activeList[fi]; if (f.beingEaten) continue;
      if (f.dyingTimer > 0) { f.dyingTimer -= rawDt; f.y += 0.55 * rawDt; f.rig.root.position.set(f.x, f.y, f.z); f.rig.root.rotation.x += 0.7 * rawDt; if (f.dyingTimer <= 0) { V.registerDeath(f, f.deathCause || 'oldAge', T.state.day); scene.remove(f.rig.root); fishes.splice(fishes.indexOf(f), 1); updateVisibility(); updateTexts(); G.saveNow(Pecera.API); } continue; }
      if (mode === 'tank') { const dc = V.updateNeeds(f, dt, livingCount); if (dc) { f.deathCause = dc; f.dyingTimer = 2.6; S.playSfx('rip'); continue; } }
      const mrg = getFishMargins(f), scNow = mode === 'studio' ? 1.0 : mrg.sc;
      if (mode === 'tank') f.rig.root.scale.setScalar(scNow);
      f._socialCd = Math.max(0, (f._socialCd || 0) - rawDt);
      f.awakeOverride = Math.max(0, f.awakeOverride - dt); f.huntCooldown = Math.max(0, f.huntCooldown - dt); f.squash += (1 - f.squash) * Math.min(1, rawDt * 8); f.moodT = Math.max(0, f.moodT - rawDt); if (f.moodT <= 0) f.mood = 'normal';
      f.sleeping = mode === 'tank' && !musicAwake && !f.inBrawl && !f.swallowingFood && !f.swallowingPrey && f.awakeOverride <= 0 && ((!f.isNocturnal && isNight) || (mus.mode === 'ambient' && f.awakeOverride <= 0 && !f.isNocturnal));
      if (f.sleeping) { f.zzzTimer -= rawDt; if (f.zzzTimer <= 0) { f.zzzTimer = 1.4; const sp = worldToScreen(f.x, f.y + 0.5 * scNow, f.z); zzzList.push({ x: sp.x, y: sp.y, life: 1.0 }); } }
      else if (mode === 'tank' && !musicAwake && (isDusk || wx.warmAmt > 0.35 || mus.mode === 'ambient') && f.mood === 'normal') { f.nextYawnWait -= dt * (1 + wx.warmAmt * 2.5); if (f.nextYawnWait <= 0) { f.yawnTimer = 0.95; f.nextYawnWait = wx.warmAmt > 0.3 ? 3 + Math.random() * 4 : 7 + Math.random() * 7; S.playSfx('yawn'); } }
      f.yawnTimer = Math.max(0, f.yawnTimer - rawDt); f.coughTimer = Math.max(0, (f.coughTimer || 0) - rawDt); if (f.coughTimer <= 0) f._coughed = false;

      const sick = Math.min(1, (f.vida.sickness || 0) / 100), tnt = f.colorTint;
      if (f.genome.bodyKind === 'blob') {
        if (f.inflateTimer > 0) { f.inflateTimer -= rawDt; f.inflateAmt += (1 - f.inflateAmt) * Math.min(1, rawDt * 8); if (f.burpPending && f.inflateTimer < 0.45) { f.burpPending = false; S.playSfx('burp'); spawnParticle(f.x, f.y, f.z, 0xdffeff, 0.14 * scNow, 0.9); } }
        else f.inflateAmt += (0 - f.inflateAmt) * Math.min(1, rawDt * 5);
        f.rig.skinMat.color.setRGB(tnt.r * (1 - sick * 0.28), (tnt.g - f.inflateAmt * 0.28) * (1 + sick * 0.14), (tnt.b - f.inflateAmt * 0.22) * (1 - sick * 0.3));
      } else f.rig.skinMat.color.setRGB(tnt.r * (1 - sick * 0.28), tnt.g * (1 + sick * 0.14), tnt.b * (1 - sick * 0.30));

      if (f.genome.cig && f.rig.ember) { if (f.puffWait > 0) { f.puffWait -= rawDt; if (f.puffWait <= 0) emitSmokeCurl(f); } f.smokeT -= rawDt; if (f.smokeT <= 0 && !f.sleeping) { f.smokeT = 0.5 + Math.random() * 0.3; const wp = new THREE.Vector3(); f.rig.ember.getWorldPosition(wp); spawnParticle(wp.x, wp.y, wp.z, 0xe4eadc, 0.028 * scNow, 0.45); } }
      if ((f.genome.glasses || f.kind === 'nerdo') && f.nervousTimer > 0) f.nervousTimer -= rawDt;
      if (f.rig.neckGroup) { f.hideTimer = Math.max(0, f.hideTimer - rawDt); f.rig.neckGroup.position.x += ((f.hideTimer > 0 ? 0.18 : 0.68) - f.rig.neckGroup.position.x) * Math.min(1, rawDt * 9); }
      if (f.rig.bigClaw) { f.clackTimer = Math.max(0, f.clackTimer - rawDt); if (mus.intensity >= 0.9 && mus.beatPulse > 0.92 && !f.wasFrenzyClack) { f.clackTimer = 0.25; f.wasFrenzyClack = true; } else if (mus.beatPulse < 0.5) f.wasFrenzyClack = false; }

      f.rig.mouthTarget.getWorldPosition(tmpMouth);
      if (f.coughTimer > 0.40 && !f._coughed) { f._coughed = true; S.playSfx('bubble'); for (let cb = 0; cb < 3; cb++) spawnParticle(tmpMouth.x, tmpMouth.y, tmpMouth.z, 0x9ce84a, 0.055 * scNow, 0.85); }

      if (!f._foodSkip) f._foodSkip = new WeakMap();
      let nearFood = null, minMouthD = 6.5, bestFoodScore = 999;
      for (const fd of foods) {
        if (fd.eatenBy) continue;
        if ((f._foodSkip.get(fd) || 0) > nowMs) continue;
        const d = tmpMouth.distanceTo(fd.mesh.position), sd = d / B.scoreFood(f, fd.type || 'worm');
        if (d < 6.5 && sd < bestFoodScore) { bestFoodScore = sd; minMouthD = d; nearFood = fd; }
      }
      if (nearFood && nearFood === f._lastChaseFood && !f.swallowingFood && !f.sleeping) {
        f._chaseFoodT = (f._chaseFoodT || 0) + Math.max(rawDt, dt * 0.5);
        if (f._chaseFoodT > 2.5) {
          f._foodSkip.set(nearFood, nowMs + 8500);
          nearFood = null; f._chaseFoodT = 0;
        }
      } else { f._lastChaseFood = nearFood; f._chaseFoodT = 0; }
      f._nearFood = nearFood; f._minMouthD = minMouthD;

      f.huntingTarget = null;
      if (mode === 'tank' && f.isPredator && !COM.isPeacefulRule() && !f.inBrawl && !f.swallowingPrey && f.huntCooldown <= 0 && !nearFood && livingCount > 2 && (livingCount >= 7 || f.vida.hunger > 72)) {
        let bp = null, bs = 999; for (const o of fishes) if (o !== f && o.dyingTimer <= 0 && !o.beingEaten && !o.isPredator && o.kind !== 'tortuga') { const sc = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z); if (sc < bs) { bs = sc; bp = o; } } f.huntingTarget = bp;
      }

      let nearMate = null, mateD = 99;
      if (mode === 'tank' && !f.inBrawl && !f.swallowingPrey && f.vida.libido >= 70 && fishes.length + eggs.length < V.MAX_POPULATION) for (const o of fishes) if (o !== f && o.dyingTimer <= 0 && !o.beingEaten && o.vida.libido >= 65) { const d = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z); if (d < mateD) { mateD = d; nearMate = o; } }

      const neuralSteer = mode === 'tank' && !f.isWallCrawler ? B.computeSteer(f, percepts, rawDt) : null;
      if (mode === 'studio') { f.x += (0 - f.x) * Math.min(1, rawDt * 4); f.y += (Math.sin(f.phase * 0.4) * 0.06 + mus.intensity * mus.beatPulse * 0.09 - f.y) * Math.min(1, rawDt * 6); f.rig.root.position.set(f.x, f.y, 0); f.rig.root.rotation.y += (studioYaw - f.rig.root.rotation.y) * Math.min(1, rawDt * 10); f.rig.root.rotation.x += (studioPitch - f.rig.root.rotation.x) * Math.min(1, rawDt * 10); f.rig.root.rotation.z = 0; }
      else if (f.isWallCrawler) {
        f.z = -0.18; const yLimW = getTankYLimits(f.z), wallMargin = Math.max(0.28 * scNow, mrg.mx * 0.55);
        const lx = Math.max(0.35, visualMaxX(f.y, f.z) - wallMargin), sp = 0.42 * wx.speedMult;
        let tz = 0;
        if (f.crawlState === 'floor') {
          f.x += f.crawlDir * sp * dt; f.y = yLimW.yBot + 0.16 * scNow + Math.sin(f.x * 0.85) * 0.045;
          f.yaw = f.crawlDir >= 0 ? 0 : Math.PI; tz = Math.cos(f.x * 0.85) * 0.045;
          if (f.x >= lx) { f.x = lx; if (Math.random() < 0.7) { f.crawlState = 'rightWall'; f.crawlDir = 1; } else f.crawlDir = -1; }
          else if (f.x <= -lx) { f.x = -lx; if (Math.random() < 0.7) { f.crawlState = 'leftWall'; f.crawlDir = 1; } else f.crawlDir = 1; }
        } else {
          f.y += f.crawlDir * sp * 0.85 * dt; f.x = f.crawlState === 'rightWall' ? visualMaxX(f.y, f.z) - wallMargin : -visualMaxX(f.y, f.z) + wallMargin;
          const wallSlant = 0.12;
          f.yaw = f.crawlState === 'rightWall' ? (f.crawlDir > 0 ? 0 : Math.PI) : (f.crawlDir > 0 ? Math.PI : 0);
          tz = f.crawlDir > 0 ? (Math.PI / 2 - wallSlant) : (-Math.PI / 2 + wallSlant);
          if (f.y >= yLimW.yTop - 0.55) f.crawlDir = -1;
          else if (f.y <= yLimW.yBot + 0.16 * scNow) { f.y = yLimW.yBot + 0.16 * scNow; f.crawlDir = f.crawlState === 'rightWall' ? -1 : 1; f.crawlState = 'floor'; }
        }
        f.crawlZRot += (tz - (f.crawlZRot || 0)) * Math.min(1, rawDt * 4.5);
        f.rig.root.position.set(f.x, f.y, f.z); f.rig.root.rotation.y = f.yaw; f.rig.root.rotation.z = f.crawlZRot;
      } else if (!f.inBrawl) {
        let dvx = f.vx, dvy = f.vy, dvz = f.vz, spd = (f.sleeping ? 0.16 : 0.95) * mus.speedMult * wx.speedMult;
        if (f.swallowingPrey) { dvx *= 0.25; dvy = 0; dvz *= 0.25; }
        else if (f.huntingTarget) { const pr = f.huntingTarget; tmpPrey.set(pr.x, pr.y, pr.z); const dv = tmpPrey.clone().sub(tmpMouth), dm = dv.length() || 1; dvx = (dv.x / dm) * 3.1; dvy = (dv.y / dm) * 3.1; dvz = (dv.z / dm) * 3.1; if (dm < 0.72 * scNow) { f.swallowingPrey = pr; f.preyTimer = 1.55; f.chompStep = 0; pr.beingEaten = true; f.huntingTarget = null; S.playSfx('poke'); } }
        else if (neuralSteer?.drive === 'fleeCursor') { dvx = neuralSteer.vx; dvy = neuralSteer.vy; dvz = neuralSteer.vz; }
        else if (f.hidingTimer > 0 && f.hideTarget && !f.sleeping) { const hd = f.hideTarget, dx = hd.x - f.x, dy = hd.y - f.y, dz = hd.z - f.z, d = Math.hypot(dx, dy, dz) || 1; if (d > 0.38) { dvx = (dx / d) * 2.1; dvy = f.isBottomWalker ? 0 : (dy / d) * 2.1; dvz = (dz / d) * 2.1; } }
        else if (nearFood && !f.swallowingFood && !f.sleeping) {
          const targetY = f.isBottomWalker ? f.y : Math.max(getTankYLimits(nearFood.mesh.position.z).yBot + mrg.myBot, nearFood.mesh.position.y);
          const horizBodyD = Math.hypot(nearFood.mesh.position.x - f.x, nearFood.mesh.position.z - f.z);
          tmpFoodGoal.set(nearFood.mesh.position.x, targetY, nearFood.mesh.position.z);
          if (horizBodyD > 0.55 * scNow) {
            tmpBodyPos.set(f.x, f.y, f.z);
            const d = tmpFoodGoal.sub(tmpBodyPos).normalize();
            dvx = d.x * 2.3; dvy = f.isBottomWalker ? 0 : d.y * 2.3; dvz = d.z * 2.3;
          } else {
            const d = tmpFoodGoal.sub(tmpMouth);
            const len = d.length() || 1;
            dvx = (d.x / len) * 1.4; dvy = f.isBottomWalker ? 0 : (d.y / len) * 1.6; dvz = (d.z / len) * 1.4;
          }
        }
        else if (nearMate && !f.sleeping) { dvx = (nearMate.x - f.x) * 1.1; dvy = f.isBottomWalker ? 0 : (nearMate.y - f.y) * 1.1; dvz = (nearMate.z - f.z) * 1.1; if (mateD < 1.1) { f.vida.libido = 0; nearMate.vida.libido = 0; f.vida.breedCooldown = 22; nearMate.vida.breedCooldown = 22; spawnEggBetween(f, nearMate); } }
        else if (f.sleeping) {
          const sleepY = BOUNDS.yBot + 0.72 + (fi % 4) * 0.34;
          dvx = Math.cos(f.phase * 0.25 + fi) * 0.20;
          dvy = f.isBottomWalker ? 0 : (sleepY - f.y) * 0.45;
        }
        else if (neuralSteer) { dvx = neuralSteer.vx; dvy = neuralSteer.vy; dvz = neuralSteer.vz; }
        else {
          f.wanderT -= dt * (1 + mus.intensity); if (f.wanderT <= 0) { f.wanderT = 1.6 + Math.random() * 2; const ang = Math.atan2(f.vz, f.vx) + (Math.random() - 0.5) * (1.6 + mus.intensity); dvx = Math.cos(ang) * spd; dvz = Math.sin(ang) * spd * 0.7; dvy = f.isBottomWalker ? 0 : (Math.random() - 0.5) * (0.6 + mus.intensity * 0.6); }
        }
        const yLim = getTankYLimits(f.z), lx = Math.max(0.35, visualMaxX(f.y, f.z) - mrg.mx);
        if (f.x < -lx + 0.45) dvx = Math.abs(dvx) + 0.9;
        if (f.x > lx - 0.45) dvx = -Math.abs(dvx) - 0.9;
        if (f.z < BOUNDS.zMin + 0.25) dvz = Math.abs(dvz) + 0.5;
        if (f.z > BOUNDS.zMax - 0.25) dvz = -Math.abs(dvz) - 0.5;
        if (!f.isBottomWalker) {
          if (f.y < yLim.yBot + mrg.myBot + 0.25) dvy = Math.abs(dvy) + 0.5;
          if (f.y > yLim.yTop - mrg.myTop - 0.22) dvy = -Math.abs(dvy) - 0.5;
        }
        const accel = 2.8 + mus.intensity * 2.2;
        if (!Number.isFinite(dvx)) dvx = 0.6;
        if (!Number.isFinite(dvy)) dvy = 0;
        if (!Number.isFinite(dvz)) dvz = 0.2;
        f.vx += (dvx - f.vx) * Math.min(1, dt * accel); f.vy += (dvy - f.vy) * Math.min(1, dt * accel); f.vz += (dvz - f.vz) * Math.min(1, dt * accel);
        if (!Number.isFinite(f.vx)) f.vx = 0.6;
        if (!Number.isFinite(f.vy)) f.vy = 0;
        if (!Number.isFinite(f.vz)) f.vz = 0.2;
        if (mode === 'tank' && !f.sleeping && !f.swallowingPrey && !f.swallowingFood && Math.hypot(f.vx, f.vz) < 0.08) {
          const ang = f.yaw || (Math.random() * Math.PI * 2);
          f.vx += Math.cos(ang) * 0.45 * dt * 8;
          f.vz += Math.sin(ang) * 0.45 * dt * 8;
        }
        f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt;
        clampFishToTank(f);
        const closeToFood = nearFood && Math.hypot(nearFood.mesh.position.x - f.x, nearFood.mesh.position.z - f.z) < 0.72 * scNow;
        const horiz = Math.hypot(f.vx, f.vz);
        if (horiz > 0.14 && !f.sleeping && !closeToFood) {
          let df = -Math.atan2(f.vz, f.vx) - f.yaw;
          while (df > Math.PI) df -= Math.PI * 2; while (df < -Math.PI) df += Math.PI * 2;
          f.yaw += df * Math.min(1, dt * 4.5);
        }
        f.rig.root.rotation.y = f.yaw; f.rig.root.rotation.z = Math.max(-0.35, Math.min(0.35, f.vy * 0.25));
      } else {
        clampFishToTank(f);
      }

      const spd = mode === 'studio' ? 0.9 : Math.hypot(f.vx, f.vz);
      f.phase += rawDt * (4.0 + spd * 2.2) * (f.sleeping ? 0.38 : 1) * (1 + mus.intensity * 0.85);
      const amp = (0.08 + spd * 0.04) * (1 + mus.intensity * 0.35);
      if (f.rig.waveAxis !== 'none') { const pa = f.rig.bodyGeo.attributes.position, bs = f.rig.baseBodyPos; for (let i = 0; i < pa.count; i++) pa.setXYZ(i, bs[i * 3], bs[i * 3 + 1], bs[i * 3 + 2] + E.spineWaveAt(f.rig.waveAxis === 'y' ? bs[i * 3 + 1] : bs[i * 3], f.phase, amp)); pa.needsUpdate = true; f.rig.bodyGeo.computeVertexNormals(); }
      if (f.rig.tailJoint) { f.rig.tailJoint.position.z = E.spineWaveAt(f.rig.tailX || -0.8, f.phase, amp); f.rig.tailJoint.rotation.y = Math.sin(f.phase - 1.55) * 0.34; }
      if (f.rig.dorsal) f.rig.dorsal.position.z = E.spineWaveAt(f.rig.dorsalX || -0.32, f.phase, amp);
      if (f.rig.glassesGrp) f.rig.glassesGrp.rotation.x = f.nervousTimer > 0 ? 0.08 + Math.sin(f.nervousTimer * 28) * 0.16 : 0.08;
      if (f.rig.legs?.length) for (const l of f.rig.legs) l.joint.rotation.z = Math.sin(f.phase * 2.4 + l.idx * 1.5) * 0.35 * (l.idx % 2 === 0 ? 1 : -1) * l.side;
      if (f.rig.bigClaw) { const cl = f.clackTimer > 0; f.rig.bigClaw.armJoint.rotation.z = cl ? 0.55 + Math.sin(f.clackTimer * 18) * 0.22 : Math.sin(f.phase * 0.6) * 0.10; f.rig.bigClaw.thumbJoint.rotation.z = cl ? -Math.abs(Math.sin(f.clackTimer * 18)) * 0.72 : -0.14; }
      for (const fn of f.rig.fins) { fn.joint.rotation.y = Math.sin(f.phase * 1.2) * (0.40 + mus.intensity * 0.25) * fn.side; fn.joint.rotation.z = Math.cos(f.phase * 1.2) * 0.22; }

      const hbz = musicAwake && !f.sleeping ? -mus.beatPulse * mus.intensity * 0.24 : 0, hbx = musicAwake && !f.sleeping ? mus.beatPulse * mus.intensity * 0.16 * f.beatDir : 0;
      const shiver = mode === 'tank' && wx.coldAmt > 0.2 ? Math.sin(performance.now() * 0.045 + f.phase) * 0.085 * wx.coldAmt : 0;
      const inf = 1 + f.inflateAmt * 0.34, bsq = 1 + mus.beatPulse * mus.intensity * 0.08, thin = f.vida.hunger > 80 ? 0.90 : 1.0;
      f.rig.bodyPivot.scale.set(f.squash * inf * bsq, (2 - f.squash) * inf * thin / bsq, f.squash * inf * thin);
      f.rig.bodyPivot.rotation.x += (hbx + shiver - f.rig.bodyPivot.rotation.x) * Math.min(1, rawDt * 14);
      f.rig.bodyPivot.rotation.z = f.coughTimer > 0 ? Math.sin(f.coughTimer * 28) * 0.18 : hbz;

      f.rig.mouthTarget.getWorldPosition(tmpMouth); f.rig.mouthInside.getWorldPosition(tmpInside);
      let tj = 0;
      if (f.swallowingPrey) {
        const pr = f.swallowingPrey; f.preyTimer -= rawDt; tj = -0.9 * Math.abs(Math.sin(f.preyTimer * 14));
        pr.x += (tmpInside.x - pr.x) * Math.min(1, rawDt * 18); pr.y += (tmpInside.y - pr.y) * Math.min(1, rawDt * 18); pr.z += (tmpInside.z - pr.z) * Math.min(1, rawDt * 18);
        pr.rig.root.position.set(pr.x, pr.y, pr.z); pr.rig.root.scale.setScalar(TANK_SCALE * Math.max(0.12, f.preyTimer / 1.15));
        if (f.preyTimer <= 0) { V.registerDeath(pr, 'predator', T.state.day); scene.remove(pr.rig.root); fishes.splice(fishes.indexOf(pr), 1); f.swallowingPrey = null; f.huntCooldown = 22; f.vida.hunger = Math.max(0, f.vida.hunger - 55); S.playSfx('burp'); updateVisibility(); updateTexts(); G.saveNow(Pecera.API); }
      } else if (f.swallowingFood) {
        f.eatTimer -= rawDt; tj = f.eatTimer > 0.2 ? -0.65 : 0; f.swallowingFood.mesh.position.lerp(tmpInside, Math.min(1, rawDt * 20));
        if (f.eatTimer <= 0) { const ft = f.swallowingFood.type || 'worm'; scene.remove(f.swallowingFood.mesh); foods.splice(foods.indexOf(f.swallowingFood), 1); f.swallowingFood = null; B.reinforce(f, ft, 1.0); f.vida.hunger = Math.max(0, f.vida.hunger - 42); S.playSfx('eat'); }
      } else if (nearFood && (minMouthD < 2.6 * scNow || Math.hypot(nearFood.mesh.position.x - f.x, nearFood.mesh.position.z - f.z) < 1.6 * scNow)) {
        tj = -0.82;
        const horizMouthD = Math.hypot(tmpMouth.x - nearFood.mesh.position.x, tmpMouth.z - nearFood.mesh.position.z);
        const vertMouthD = Math.abs(tmpMouth.y - nearFood.mesh.position.y);
        const horizCenterD = Math.hypot(f.x - nearFood.mesh.position.x, f.z - nearFood.mesh.position.z);
        const vertCenterD = Math.abs(f.y - nearFood.mesh.position.y);
        const canFloorScoop = (horizMouthD < 0.90 * scNow && vertMouthD < 1.65 * scNow) || (horizCenterD < 0.85 * scNow && vertCenterD < 1.65 * scNow);
        if ((minMouthD < 0.75 * scNow || canFloorScoop) && f.jawOpen < -0.22) {
          nearFood.eatenBy = f; f.swallowingFood = nearFood; f.eatTimer = 0.34; f._chaseFoodT = 0;
        }
      }
      else if (f.yawnTimer > 0) tj = -0.58 * Math.sin((f.yawnTimer / 0.95) * Math.PI);
      else if (mus.mode === 'metal') tj = -0.28 * mus.beatPulse;
      f.jawOpen += (tj - f.jawOpen) * Math.min(1, rawDt * 18); f.rig.jawGroup.rotation.z = f.jawOpen; if (f.rig.cigPivot) f.rig.cigPivot.rotation.z = f.jawOpen * 0.35;

      if (f.blinkProg < 0) { f.blinkWait -= rawDt * (1 + wx.saltAmt * 2); if (f.blinkWait <= 0) f.blinkProg = 0; } else { f.blinkProg += rawDt / 0.22; if (f.blinkProg >= 1) { f.blinkProg = -1; f.blinkWait = 2.4 + Math.random() * 2; } }
      const ba = f.sleeping ? 1 : (f.blinkProg >= 0 ? Math.sin(f.blinkProg * Math.PI) : 0);
      let tUp = 0.24, tLow = -0.40, tBt = 0.14;
      if (f.mood === 'mad' || mus.mode === 'metal') { tUp = -0.22; tLow = -0.28; tBt = -0.45; }
      else if (f.mood === 'shock' || mus.mode === 'electro') { tUp = 0.50; tLow = -0.60; tBt = 0.24; }
      else if (f.mood === 'happy' || mus.mode === 'rock') { tUp = 0.16; tLow = 0.34; }
      for (const e of f.rig.eyes) { e.upperLid.rotation.z = tUp + (-1.3 - tUp) * ba; e.lowerLid.rotation.z = tLow + (1.2 - tLow) * ba; e.brow.rotation.z = tBt * e.side; }
    }

    if (mode === 'tank') {
      for (const rf of remoteFishes) {
        rf.rig.root.visible = true;
        animateRemoteFish(rf, rawDt, mus, wx, musicAwake);
      }

      const scaleMult = getRoomScaleMult();
      const allPool = [...fishes, ...remoteFishes];
      for (let i = 0; i < allPool.length; i++) for (let j = i + 1; j < allPool.length; j++) {
        const a = allPool[i], b = allPool[j];
        if (a.dyingTimer > 0 || b.dyingTimer > 0 || a.beingEaten || b.beingEaten || a.inBrawl || b.inBrawl || a.isWallCrawler || b.isWallCrawler) continue;
        const eatingBusy = !!((!a.isRemote && (a._nearFood || a.swallowingFood)) || (!b.isRemote && (b._nearFood || b.swallowingFood)));
        const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz) || 0.001;
        const md = ((a.radius || 0.75) * V.getStageScale(a.vida) * (a.sizeGene || 1) + (b.radius || 0.75) * V.getStageScale(b.vida) * (b.sizeGene || 1)) * TANK_SCALE * scaleMult * 1.15;

        if (d < md * 1.6 && !eatingBusy) {
          const nx = dx / d, ny = dy / d, nz = dz / d, st = (1 - d / (md * 1.6)) * 4.5 * dt;
          if (!a.isRemote) { a.vx -= nx * st; a.vz -= nz * st * 1.4; if (!a.isBottomWalker) a.vy -= ny * st; }
          else { a.sepX -= nx * st * 0.25; a.sepZ -= nz * st * 0.25; }
          if (!b.isRemote) { b.vx += nx * st; b.vz += nz * st * 1.4; if (!b.isBottomWalker) b.vy += ny * st; }
          else { b.sepX += nx * st * 0.25; b.sepZ += nz * st * 0.25; }
        }
        if (d < md) {
          const nx = dx / d, ny = dy / d, nz = dz / d, ov = (md - d) * (eatingBusy ? 0.18 : 0.48);
          if (!a.isRemote) { a.x -= nx * ov; a.z -= nz * ov; if (!a.isBottomWalker) a.y -= ny * ov; }
          else { a.sepX -= nx * ov; a.sepZ -= nz * ov; if (!a.isBottomWalker) a.sepY -= ny * ov; }
          if (!b.isRemote) { b.x += nx * ov; b.z += nz * ov; if (!b.isBottomWalker) b.y += ny * ov; }
          else { b.sepX += nx * ov; b.sepZ += nz * ov; if (!b.isBottomWalker) b.sepY += ny * ov; }
        }

        // Interaccion social entre peces locales y visitantes
        if (a.isRemote !== b.isRemote && d < md * 1.35 && !a.sleeping && !b.sleeping && (a._socialCd || 0) <= 0 && (b._socialCd || 0) <= 0) {
          a._socialCd = 6.5; b._socialCd = 6.5;
          const loc = a.isRemote ? b : a, rem = a.isRemote ? a : b;
          const mx = (loc.x + rem.x) / 2, my = (loc.y + rem.y) / 2, mz = (loc.z + rem.z) / 2;
          if (COM.isPeacefulRule()) {
            loc.mood = 'happy'; loc.moodT = 1.8; rem.mood = 'happy'; rem.moodT = 1.8;
            spawnHeart(mx, my + 0.35, mz);
          } else {
            const agg = loc.isPredator || loc.kind === 'pinzas' || loc.kind === 'pucho' || rem.kind === 'depredador' || rem.kind === 'pinzas' || rem.kind === 'pucho';
            if (agg) {
              loc.mood = 'mad'; loc.moodT = 1.6; rem.mood = 'mad'; rem.moodT = 1.6;
              if (loc.rig.bigClaw) loc.clackTimer = 0.7;
              if (rem.rig.bigClaw) rem.clackTimer = 0.7;
              S.playSfx('clack');
              spawnParticle(mx, my, mz, 0xffe347, 0.075, 0.85);
              const nx = (loc.x - rem.x) / (d || 1);
              loc.vx += nx * 1.6; rem.sepX -= nx * 0.45;
            }
          }
        }
      }

      for (const f of allPool) {
        if (f.dyingTimer > 0 || f.beingEaten || f.inBrawl || f.isWallCrawler) continue;
        for (const o of propObs) {
          if (f.y > o.y + 1.0) continue;
          const bdx = f.x - o.x, bdz = f.z - o.z, bDist = Math.hypot(bdx, bdz) || 0.001, bm = f.isBottomWalker ? 1.05 : 0.90;
          if (!f.isRemote && bDist < bm * 1.45) { const st = (1 - bDist / (bm * 1.45)) * 6.0 * dt; f.vx += (bdx / bDist) * st; f.vz += (bdz / bDist) * st * 1.5; }
          if (bDist < bm) {
            const nx = bdx / bDist, nz = bdz / bDist, pu = bm - bDist;
            if (!f.isRemote) { f.x += nx * pu; f.z += nz * pu; }
            else { f.sepX += nx * pu; f.sepZ += nz * pu; }
          }
        }
      }
      for (const f of fishes) clampFishToTank(f);
      for (const rf of remoteFishes) {
        rf.x = rf.baseX + rf.sepX; rf.y = rf.baseY + rf.sepY; rf.z = rf.baseZ + rf.sepZ;
        clampFishToTank(rf);
      }
    } else {
      remoteFishes.forEach(rf => { rf.rig.root.visible = false; });
    }
    if (mode === 'studio') updateTexts();
  }

  updateVisibility(); updateTexts();
  let last = performance.now();
  function animate(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    update(dt); drawGlassOverlay(now * 0.001, mode === 'tank' ? T.getAtmosphere().nightAmt : 0, lastWx);
    renderer.render(scene, camera); COM.updateDirectorFrame(); requestAnimationFrame(animate);
  }
  requestAnimationFrame(animate);
})();