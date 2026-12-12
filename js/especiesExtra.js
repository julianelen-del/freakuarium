window.Pecera = window.Pecera || {};

(function() {
  const E = Pecera.Estilo;
  const EXTRA_SPECIES = ['estrella', 'caracol', 'medusa', 'linterna', 'foca', 'cocodrilo', 'ballena', 'pulpo', 'ciclope', 'rey'];
  const UNLOCK_SCHEDULE = { 10: 'estrella', 20: 'caracol', 30: 'medusa', 40: 'linterna', 50: 'foca', 60: 'cocodrilo', 70: 'ballena', 80: 'pulpo', 90: 'ciclope', 100: 'rey' };

  const EXTRA_PALETTES = {
    estrella:  { top: '#d9481e', mid: '#ff6f3c', bot: '#ffba75', scales: false, spot: 'rgba(130,20,5,0.22)', lip: 0xf25b29, jaw: 0xff8c5a, lid: 0xe65322, lowerLid: 0xff8c5a, bag: 0x992e14, brow: 0x6b1708, fin: 0xff7747, dorsal: 0xff8c5a, tail: 0xf25b29 },
    caracol:   { top: '#5e7330', mid: '#8ca349', bot: '#d0de8c', scales: false, spot: 'rgba(40,55,15,0.22)', lip: 0x7e9440, jaw: 0xa8bd64, lid: 0x7e9440, lowerLid: 0xa8bd64, bag: 0x4b5c22, brow: 0x3b4719, fin: 0x8ca349, dorsal: 0xb87635, tail: 0x7e9440 },
    medusa:    { top: '#a638c9', mid: '#e06bff', bot: '#ffd4ff', scales: false, spot: 'rgba(255,255,255,0.24)', lip: 0xc952eb, jaw: 0xeb8cff, lid: 0xc952eb, lowerLid: 0xeb8cff, bag: 0x751f94, brow: 0x561070, fin: 0xf28fff, dorsal: 0xd866ff, tail: 0xf28fff },
    linterna:  { top: '#131c3d', mid: '#253973', bot: '#6078ad', scales: false, spot: 'rgba(70,255,235,0.20)', lip: 0x1e3063, jaw: 0x4b639e, lid: 0x1b2b59, lowerLid: 0x3d548f, bag: 0x0a1026, brow: 0x47ffea, fin: 0x3bfae6, dorsal: 0x253973, tail: 0x1e3063 },
    foca:      { top: '#5b6770', mid: '#8a98a3', bot: '#dce3e8', scales: false, spot: 'rgba(40,48,55,0.20)', lip: 0x788691, jaw: 0xaab7c2, lid: 0x788691, lowerLid: 0xb6c2cc, bag: 0x48535c, brow: 0x2c3338, fin: 0x6f7c87, dorsal: 0x788691, tail: 0x6f7c87 },
    cocodrilo: { top: '#2b541c', mid: '#48822e', bot: '#a8cf6b', scales: true,  spot: 'rgba(20,42,12,0.28)', lip: 0x3e7326, jaw: 0x7da84c, lid: 0x3e7326, lowerLid: 0x69993d, bag: 0x214015, brow: 0x1a3310, fin: 0x3e7326, dorsal: 0x2b541c, tail: 0x3e7326 },
    ballena:   { top: '#274363', mid: '#426b96', bot: '#d9e5f2', scales: false, spot: 'rgba(20,38,58,0.20)', lip: 0x385e85, jaw: 0xc2d4e8, lid: 0x385e85, lowerLid: 0x618ab5, bag: 0x1d344d, brow: 0x16273b, fin: 0x385e85, dorsal: 0x274363, tail: 0x385e85 },
    pulpo:     { top: '#8c2250', mid: '#c94079', bot: '#ff9ec4', scales: false, spot: 'rgba(90,10,45,0.24)', lip: 0xb5356a, jaw: 0xe66598, lid: 0xb5356a, lowerLid: 0xf08bb3, bag: 0x691438, brow: 0x3d0920, fin: 0xc94079, dorsal: 0x2e2b33, tail: 0xb5356a },
    ciclope:   { top: '#3c9926', mid: '#7cf238', bot: '#e8ff9c', scales: false, spot: 'rgba(130,20,180,0.24)', lip: 0x62cf25, jaw: 0xaef754, lid: 0x5ac421, lowerLid: 0x9ef04d, bag: 0x3c1b66, brow: 0x8f24d6, fin: 0xa638ff, dorsal: 0xb838ff, tail: 0x62cf25 },
    rey:       { top: '#1c428c', mid: '#3875cc', bot: '#99d1ff', scales: true,  spot: 'rgba(255,215,60,0.22)', lip: 0x2b62b3, jaw: 0x66a3eb, lid: 0x25569e, lowerLid: 0x5c94db, bag: 0x143069, brow: 0xf2f6ff, fin: 0x458be0, dorsal: 0xffd147, tail: 0x2b62b3 }
  };

  function addStandardJaw(bodyPivot, fishId, pal, cfg) {
    E.addMouthBackWall(bodyPivot, fishId, cfg.bx, cfg.by, cfg.sx, cfg.sy, cfg.sz);
    const ul = E.addSeamlessSkin(bodyPivot, new THREE.TorusGeometry(cfg.lr, cfg.lt, 10, 18, Math.PI * 0.85), { color: pal.lip }, fishId, 0.028).grp;
    ul.position.set(cfg.lx, cfg.ly, 0); ul.rotation.x = Math.PI / 2; ul.rotation.z = -Math.PI * 0.425;
    const jawGroup = new THREE.Group(); jawGroup.position.set(cfg.jx, cfg.jy, 0); bodyPivot.add(jawGroup);
    const j = E.addSeamlessSkin(jawGroup, new THREE.SphereGeometry(cfg.jr, 14, 10), { color: pal.jaw }, fishId, 0.030).grp;
    j.scale.set(cfg.jsx || 1.12, cfg.jsy || 0.36, cfg.jsz || 0.88); j.position.set(cfg.jox || 0.14, -0.04, 0);
    const mi = new THREE.Mesh(new THREE.SphereGeometry(cfg.jr * 0.76, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3b0f18 }));
    mi.scale.set(1, 0.32, 0.72); mi.position.set(cfg.jox || 0.14, 0, 0); mi.renderOrder = 5; jawGroup.add(mi);
    const mouthTarget = new THREE.Object3D(); mouthTarget.position.set(cfg.tx, cfg.ty, 0); bodyPivot.add(mouthTarget);
    const mouthInside = new THREE.Object3D(); mouthInside.position.set(cfg.ix, cfg.iy, 0); bodyPivot.add(mouthInside);
    return { jawGroup, mouthTarget, mouthInside };
  }

  function buildExtraBody(kind, pal, fishId) {
    const bodyPivot = new THREE.Group();
    let geo, waveAxis = 'x', skinMat, jawData, sockets, extraFins = [];
    const tex = E.createSkinTex(pal.top, pal.mid, pal.bot, pal.scales, pal.spot);

    if (kind === 'estrella') {
      waveAxis = 'none';
      const pts = [];
      for (let i = 0; i < 10; i++) { const a = (i * Math.PI / 5) - Math.PI / 2 + 0.35, r = i % 2 === 0 ? 0.92 : 0.40; pts.push([Math.cos(a) * r, Math.sin(a) * r]); }
      geo = E.makeExtrudedFin(pts, 0.26);
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.040).mat;
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.28, by: -0.08, sx: 0.55, sy: 0.45, sz: 0.65, lr: 0.20, lt: 0.05, lx: 0.30, ly: -0.04, jx: 0.22, jy: -0.10, jr: 0.20, tx: 0.52, ty: -0.08, ix: 0.34, iy: -0.08 });
      sockets = { eye: { x: 0.16, y: 0.18, z: 0.24, er: 0.16 }, thirdEye: { x: 0.05, y: 0.42, z: 0, er: 0.12 }, glasses: { x: 0.24, y: 0.18, z: 0, s: 0.85 }, tail: { x: -0.62, y: -0.12, z: 0, wx: -0.6 }, dorsal: { x: -0.1, y: 0.52, z: 0, wx: -0.1 }, head: { x: 0.05, y: 0.62, z: 0 }, fin: { x: 0.10, y: -0.14, z: 0.26 }, cig: { x: 0.38, y: -0.05, z: 0.15 }, fangs: { x: 0.26, y: 0.02, zSpan: 0.06 } };
    } else if (kind === 'caracol') {
      waveAxis = 'none';
      geo = new THREE.SphereGeometry(0.68, 28, 20); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); x *= 1.32; y = y < 0 ? y * 0.28 : y * 0.46; z *= 0.65; p.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.040).mat;
      const sh1 = E.addDetailPart(bodyPivot, new THREE.SphereGeometry(0.46, 18, 14), { color: 0xc47e35 }, 0.030); sh1.position.set(-0.22, 0.40, 0); sh1.scale.set(1.08, 1.0, 0.88);
      const sh2 = E.addDetailPart(bodyPivot, new THREE.TorusGeometry(0.24, 0.10, 10, 18), { color: 0x8f521a }, 0.022); sh2.position.set(-0.22, 0.42, 0.30);
      const sh3 = E.addDetailPart(bodyPivot, new THREE.TorusGeometry(0.24, 0.10, 10, 18), { color: 0x8f521a }, 0.022); sh3.position.set(-0.22, 0.42, -0.30);
      [1, -1].forEach(side => { const st = E.addSeamlessSkin(bodyPivot, new THREE.CylinderGeometry(0.035, 0.048, 0.42, 8), { color: pal.mid }, fishId, 0.02).grp; st.position.set(0.54, 0.34, side * 0.16); st.rotation.z = -0.25; });
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.60, by: -0.04, sx: 0.52, sy: 0.42, sz: 0.62, lr: 0.22, lt: 0.055, lx: 0.62, ly: 0.0, jx: 0.52, jy: -0.08, jr: 0.22, tx: 0.88, ty: -0.05, ix: 0.68, iy: -0.06 });
      sockets = { eye: { x: 0.60, y: 0.56, z: 0.18, er: 0.145 }, thirdEye: { x: 0.42, y: 0.36, z: 0, er: 0.11 }, glasses: { x: 0.66, y: 0.56, z: 0, s: 0.80 }, tail: { x: -0.82, y: 0.02, z: 0, wx: -0.8 }, dorsal: { x: -0.22, y: 0.78, z: 0, wx: -0.2 }, head: { x: 0.32, y: 0.34, z: 0 }, fin: { x: 0.20, y: -0.05, z: 0.42 }, cig: { x: 0.74, y: -0.02, z: 0.15 }, fangs: { x: 0.28, y: 0.02, zSpan: 0.06 } };
    } else if (kind === 'medusa') {
      waveAxis = 'y';
      geo = new THREE.SphereGeometry(0.76, 30, 22, 0, Math.PI * 2, 0, Math.PI * 0.62); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * 0.92, p.getY(i) * 0.95 + 0.16, p.getZ(i) * 0.92);
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.040).mat;
      const frill = E.addSeamlessSkin(bodyPivot, new THREE.TorusGeometry(0.60, 0.09, 10, 22), { color: pal.lip }, fishId, 0.028).grp; frill.rotation.x = Math.PI / 2; frill.position.y = -0.04;
      const tentGeo = E.makeExtrudedFin([[0, 0.04], [0.12, -0.35, -0.10, -0.78], [0.06, -0.82, -0.06, -0.35]], 0.03);
      [[-0.22, 0.28], [0.22, 0.28], [0, -0.32], [-0.26, -0.16], [0.26, -0.16]].forEach(([tx, tz], idx) => {
        const tj = new THREE.Group(); tj.position.set(tx, -0.04, tz); bodyPivot.add(tj);
        E.addDetailPart(tj, tentGeo, { color: idx % 2 === 0 ? pal.fin : pal.jaw }, 0.02); extraFins.push({ joint: tj, side: idx % 2 === 0 ? 1 : -1 });
      });
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.34, by: -0.06, sx: 0.55, sy: 0.45, sz: 0.65, lr: 0.20, lt: 0.05, lx: 0.36, ly: -0.02, jx: 0.28, jy: -0.10, jr: 0.20, tx: 0.62, ty: -0.08, ix: 0.42, iy: -0.08 });
      sockets = { eye: { x: 0.46, y: 0.36, z: 0.30, er: 0.17 }, thirdEye: { x: 0.38, y: 0.68, z: 0, er: 0.12 }, glasses: { x: 0.54, y: 0.36, z: 0, s: 0.90 }, tail: { x: -0.10, y: -0.20, z: 0, wx: -0.2 }, dorsal: { x: -0.10, y: 0.84, z: 0, wx: 0.2 }, head: { x: 0.05, y: 0.86, z: 0 }, fin: { x: 0.15, y: -0.06, z: 0.52 }, cig: { x: 0.48, y: -0.04, z: 0.16 }, fangs: { x: 0.26, y: 0.02, zSpan: 0.06 } };
    } else if (kind === 'linterna') {
      geo = new THREE.SphereGeometry(0.84, 34, 24); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = x / 0.84;
        x *= 1.15; const tp = nx < 0 ? Math.max(0.32, 1 - Math.pow(-nx, 1.4) * 0.68) : 1.04;
        y *= tp * 0.92; z *= tp * 0.86; x -= E.carveMouthPocket(nx, y / 0.84, z / 0.84) * 0.34; p.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.044).mat;
      const rod1 = E.addDetailPart(bodyPivot, new THREE.CylinderGeometry(0.028, 0.042, 0.65, 8), { color: 0x16224a }, 0.015); rod1.position.set(0.45, 0.78, 0); rod1.rotation.z = -0.65;
      const rod2 = E.addDetailPart(bodyPivot, new THREE.CylinderGeometry(0.022, 0.028, 0.52, 8), { color: 0x16224a }, 0.014); rod2.position.set(0.90, 0.76, 0); rod2.rotation.z = 0.72;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), new THREE.MeshBasicMaterial({ color: 0x62fff2 })); bulb.position.set(1.12, 0.54, 0); bulb.renderOrder = 5; bodyPivot.add(bulb);
      const glow = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), new THREE.MeshBasicMaterial({ color: 0x62fff2, transparent: true, opacity: 0.28 })); glow.position.copy(bulb.position); glow.renderOrder = 5; bodyPivot.add(glow);
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.56, by: -0.20, sx: 0.90, sy: 0.65, sz: 0.95, lr: 0.34, lt: 0.075, lx: 0.58, ly: -0.10, jx: 0.42, jy: -0.24, jr: 0.38, jsx: 1.24, jsy: 0.40, jsz: 0.95, jox: 0.22, tx: 0.96, ty: -0.20, ix: 0.70, iy: -0.20 });
      for (let k = -2; k <= 2; k++) { const th = E.addDetailPart(jawData.jawGroup, new THREE.ConeGeometry(0.045, 0.16, 6), { color: 0xf7f5d0 }, 0.014); th.position.set(0.46 - Math.abs(k) * 0.03, 0.09, k * 0.10); }
      sockets = { eye: { x: 0.56, y: 0.26, z: 0.40, er: 0.22 }, thirdEye: { x: 0.42, y: 0.58, z: 0, er: 0.14 }, glasses: { x: 0.64, y: 0.26, z: 0, s: 1.1 }, tail: { x: -0.84, y: 0, z: 0, wx: -0.80 }, dorsal: { x: -0.24, y: 0.54, z: 0, wx: -0.25 }, head: { x: 0.22, y: 0.62, z: 0 }, fin: { x: 0.12, y: -0.24, z: 0.56 }, cig: { x: 0.76, y: -0.14, z: 0.26 }, fangs: { x: 0.46, y: 0.08, zSpan: 0.10 } };
    } else if (kind === 'foca') {
      geo = new THREE.SphereGeometry(0.80, 32, 24); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = x / 0.80;
        x *= 1.32; const tp = nx < 0 ? Math.max(0.28, 1 - Math.pow(-nx, 1.35) * 0.72) : 0.95;
        y *= tp * 0.84; z *= tp * 0.80; if (nx > 0.45) { y += 0.14; x -= 0.08; } p.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.042).mat;
      E.addDetailPart(bodyPivot, new THREE.SphereGeometry(0.11, 10, 8), { color: 0x1a1a1a }, 0.015).position.set(1.02, 0.14, 0);
      for (const side of [1, -1]) for (let w = -1; w <= 1; w++) {
        const wh = E.addDetailPart(bodyPivot, new THREE.CylinderGeometry(0.01, 0.01, 0.34, 6), { color: 0xf7f7e8 }, 0.006);
        wh.position.set(0.92, 0.02 + w * 0.04, side * 0.24); wh.rotation.x = side * Math.PI / 2; wh.rotation.z = w * 0.25;
      }
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.72, by: -0.08, sx: 0.65, sy: 0.48, sz: 0.72, lr: 0.26, lt: 0.06, lx: 0.76, ly: -0.02, jx: 0.62, jy: -0.10, jr: 0.26, tx: 1.04, ty: -0.06, ix: 0.82, iy: -0.08 });
      sockets = { eye: { x: 0.68, y: 0.32, z: 0.34, er: 0.195 }, thirdEye: { x: 0.50, y: 0.56, z: 0, er: 0.12 }, glasses: { x: 0.78, y: 0.32, z: 0, s: 1.0 }, tail: { x: -0.96, y: -0.04, z: 0, wx: -0.9 }, dorsal: { x: -0.15, y: 0.56, z: 0, wx: -0.15 }, head: { x: 0.36, y: 0.56, z: 0 }, fin: { x: 0.22, y: -0.28, z: 0.54 }, cig: { x: 0.88, y: -0.04, z: 0.18 }, fangs: { x: 0.30, y: 0.03, zSpan: 0.07 } };
    } else if (kind === 'cocodrilo') {
      geo = new THREE.SphereGeometry(0.76, 32, 22); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) {
        let x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = x / 0.76;
        x *= 1.48; const tp = nx < 0 ? Math.max(0.25, 1 - Math.pow(-nx, 1.3) * 0.75) : 1.0;
        y *= tp * 0.62; z *= tp * 0.74; if (nx > 0.38) { y = Math.max(-0.18, y * 0.52); z *= 0.72; x += 0.15; } p.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.042).mat;
      for (let k = -2; k <= 1; k++) E.addDetailPart(bodyPivot, new THREE.ConeGeometry(0.08, 0.22, 6), { color: 0x244718 }, 0.018).position.set(k * 0.26, 0.44, 0);
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.76, by: -0.10, sx: 0.95, sy: 0.45, sz: 0.72, lr: 0.32, lt: 0.06, lx: 0.82, ly: -0.02, jx: 0.55, jy: -0.14, jr: 0.36, jsx: 1.55, jsy: 0.30, jsz: 0.75, jox: 0.34, tx: 1.24, ty: -0.10, ix: 0.94, iy: -0.10 });
      for (let k = -2; k <= 2; k++) { const th = E.addDetailPart(jawData.jawGroup, new THREE.ConeGeometry(0.038, 0.11, 6), { color: 0xf7f5d0 }, 0.012); th.position.set(0.55 - Math.abs(k) * 0.05, 0.06, (k % 2 === 0 ? 1 : -1) * 0.18); }
      sockets = { eye: { x: 0.50, y: 0.34, z: 0.24, er: 0.17 }, thirdEye: { x: 0.32, y: 0.46, z: 0, er: 0.11 }, glasses: { x: 0.58, y: 0.34, z: 0, s: 0.86 }, tail: { x: -1.04, y: -0.02, z: 0, wx: -1.0 }, dorsal: { x: -0.15, y: 0.45, z: 0, wx: -0.15 }, head: { x: 0.28, y: 0.44, z: 0 }, fin: { x: 0.28, y: -0.22, z: 0.46 }, cig: { x: 1.05, y: -0.06, z: 0.18 }, fangs: { x: 0.62, y: 0.05, zSpan: 0.07 } };
    } else if (kind === 'ballena') {
      geo = new THREE.SphereGeometry(0.90, 34, 24); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = x / 0.90; x *= 1.42; const tp = nx < 0 ? Math.max(0.26, 1 - Math.pow(-nx, 1.4) * 0.74) : 1.0; y *= tp * 0.94; z *= tp * 0.86; p.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.044).mat;
      const spout = E.addDetailPart(bodyPivot, new THREE.TorusGeometry(0.10, 0.035, 8, 14), { color: 0x1a2c42 }, 0.015); spout.rotation.x = Math.PI / 2; spout.position.set(0.32, 0.82, 0);
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.78, by: -0.22, sx: 0.85, sy: 0.55, sz: 0.92, lr: 0.38, lt: 0.075, lx: 0.82, ly: -0.12, jx: 0.60, jy: -0.26, jr: 0.42, jsx: 1.25, jsy: 0.38, jsz: 0.92, jox: 0.22, tx: 1.22, ty: -0.22, ix: 0.92, iy: -0.22 });
      sockets = { eye: { x: 0.68, y: 0.14, z: 0.56, er: 0.155 }, thirdEye: { x: 0.50, y: 0.64, z: 0, er: 0.13 }, glasses: { x: 0.76, y: 0.14, z: 0, s: 1.35 }, tail: { x: -1.18, y: 0, z: 0, wx: -1.1 }, dorsal: { x: -0.22, y: 0.72, z: 0, wx: -0.22 }, head: { x: 0.18, y: 0.80, z: 0 }, fin: { x: 0.18, y: -0.34, z: 0.64 }, cig: { x: 1.04, y: -0.16, z: 0.28 }, fangs: { x: 0.52, y: 0.05, zSpan: 0.11 } };
    } else if (kind === 'pulpo') {
      waveAxis = 'y';
      geo = new THREE.SphereGeometry(0.68, 30, 24); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = y / 0.68; y = y * 1.12 + 0.22; const bulge = 0.82 + ny * 0.28; x *= bulge; z *= bulge; p.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.042).mat;
      const hat = E.addDetailPart(bodyPivot, new THREE.CylinderGeometry(0.42, 0.34, 0.14, 14), { color: 0x2c2933 }, 0.022); hat.position.set(-0.08, 0.94, 0); hat.rotation.z = 0.22;
      E.addDetailPart(bodyPivot, new THREE.SphereGeometry(0.08, 8, 8), { color: 0x2c2933 }, 0.015).position.set(-0.14, 1.04, 0);
      const tentGeo = E.makeExtrudedFin([[0, 0.05], [0.16, -0.34, -0.14, -0.78], [0.06, -0.82, -0.08, -0.32]], 0.06);
      [[-0.32, 0.28], [0.18, 0.34], [-0.36, -0.22], [0.16, -0.32], [-0.08, 0.42], [-0.08, -0.42]].forEach(([tx, tz], idx) => {
        const tj = new THREE.Group(); tj.position.set(tx, -0.22, tz); bodyPivot.add(tj);
        E.addDetailPart(tj, tentGeo, { color: pal.mid }, 0.024).rotation.y = idx * 0.5; extraFins.push({ joint: tj, side: idx % 2 === 0 ? 1 : -1 });
      });
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.46, by: -0.04, sx: 0.55, sy: 0.45, sz: 0.68, lr: 0.22, lt: 0.055, lx: 0.50, ly: 0.0, jx: 0.38, jy: -0.08, jr: 0.22, tx: 0.76, ty: -0.05, ix: 0.54, iy: -0.06 });
      sockets = { eye: { x: 0.46, y: 0.34, z: 0.30, er: 0.19 }, thirdEye: { x: 0.42, y: 0.68, z: 0, er: 0.13 }, glasses: { x: 0.54, y: 0.34, z: 0, s: 0.96 }, tail: { x: -0.58, y: -0.10, z: 0, wx: -0.4 }, dorsal: { x: -0.35, y: 0.50, z: 0, wx: 0.2 }, head: { x: 0.05, y: 0.88, z: 0 }, fin: { x: 0.10, y: -0.12, z: 0.54 }, cig: { x: 0.62, y: -0.02, z: 0.18 }, fangs: { x: 0.28, y: 0.02, zSpan: 0.06 } };
    } else if (kind === 'ciclope') {
      geo = new THREE.SphereGeometry(0.82, 34, 24); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = x / 0.82; x *= 1.18; const tp = nx < 0 ? Math.max(0.36, 1 - Math.pow(-nx, 1.4) * 0.64) : 1.02; y *= tp * 0.94; z *= tp * 0.86; x -= E.carveMouthPocket(nx, y / 0.82, z / 0.82) * 0.32; p.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.044).mat;
      [1, -1].forEach(side => {
        const ant = E.addDetailPart(bodyPivot, new THREE.CylinderGeometry(0.025, 0.04, 0.36, 8), { color: 0xa638ff }, 0.015); ant.position.set(0.15, 0.82, side * 0.22); ant.rotation.x = side * 0.28; ant.rotation.z = -0.15;
        E.addDetailPart(bodyPivot, new THREE.SphereGeometry(0.075, 10, 8), { color: 0xffe44a }, 0.014).position.set(0.20, 0.98, side * 0.27);
      });
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.56, by: -0.24, sx: 0.85, sy: 0.65, sz: 0.95, lr: 0.34, lt: 0.08, lx: 0.56, ly: -0.15, jx: 0.42, jy: -0.26, jr: 0.34, tx: 0.88, ty: -0.22, ix: 0.66, iy: -0.24 });
      sockets = { singleEye: true, eye: { x: 0.54, y: 0.26, z: 0, er: 0.34 }, thirdEye: { x: 0.35, y: 0.66, z: 0, er: 0.14 }, glasses: { x: 0.66, y: 0.26, z: 0, s: 1.05 }, tail: { x: -0.82, y: 0, z: 0, wx: -0.80 }, dorsal: { x: -0.28, y: 0.50, z: 0, wx: -0.30 }, head: { x: 0.16, y: 0.62, z: 0 }, fin: { x: 0.12, y: -0.22, z: 0.56 }, cig: { x: 0.74, y: -0.18, z: 0.24 }, fangs: { x: 0.38, y: 0.04, zSpan: 0.09 } };
    } else {
      geo = new THREE.SphereGeometry(0.84, 36, 26); const p = geo.attributes.position;
      for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i), nx = x / 0.84; x *= 1.28; const tp = nx < 0 ? Math.max(0.30, 1 - Math.pow(-nx, 1.35) * 0.70) : 1.02; y *= tp * 0.92; z *= tp * 0.82; x -= E.carveMouthPocket(nx, y / 0.84, z / 0.84) * 0.32; p.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: tex }, fishId, 0.044).mat;
      const crown = E.addDetailPart(bodyPivot, new THREE.ConeGeometry(0.24, 0.30, 5), { color: 0xffd147 }, 0.024); crown.position.set(0.32, 0.82, 0); crown.rotation.z = -0.18;
      const staff = E.addDetailPart(bodyPivot, new THREE.CylinderGeometry(0.032, 0.032, 1.38, 8), { color: 0xffd147 }, 0.015); staff.position.set(0.26, 0.08, 0.62); staff.rotation.z = -0.30;
      const fork = E.addDetailPart(bodyPivot, E.makeExtrudedFin([[0, 0], [-0.15, 0.26], [0, 0.14], [0, 0.34], [0.06, 0.14], [0.18, 0.26], [0.08, 0]], 0.035), { color: 0xffd147 }, 0.016); fork.position.set(0.46, 0.68, 0.62); fork.rotation.z = -0.30;
      jawData = addStandardJaw(bodyPivot, fishId, pal, { bx: 0.62, by: -0.20, sx: 0.85, sy: 0.65, sz: 0.90, lr: 0.32, lt: 0.075, lx: 0.64, ly: -0.10, jx: 0.48, jy: -0.22, jr: 0.34, tx: 0.96, ty: -0.20, ix: 0.72, iy: -0.20 });
      const beard = E.addDetailPart(jawData.jawGroup, new THREE.ConeGeometry(0.22, 0.42, 7), { color: 0xe6f0fa }, 0.020); beard.position.set(0.22, -0.24, 0); beard.rotation.z = Math.PI + 0.18;
      sockets = { eye: { x: 0.62, y: 0.25, z: 0.40, er: 0.22 }, thirdEye: { x: 0.45, y: 0.58, z: 0, er: 0.13 }, glasses: { x: 0.70, y: 0.25, z: 0, s: 1.12 }, tail: { x: -0.92, y: 0, z: 0, wx: -0.88 }, dorsal: { x: -0.24, y: 0.56, z: 0, wx: -0.24 }, head: { x: 0.18, y: 0.62, z: 0 }, fin: { x: 0.16, y: -0.24, z: 0.54 }, cig: { x: 0.80, y: -0.14, z: 0.26 }, fangs: { x: 0.40, y: 0.04, zSpan: 0.10 } };
    }

    return { bodyPivot, geo, baseBodyPos: Float32Array.from(geo.attributes.position.array), waveAxis, skinMat, jawGroup: jawData.jawGroup, mouthTarget: jawData.mouthTarget, mouthInside: jawData.mouthInside, eyeParent: bodyPivot, headParent: bodyPivot, neckGroup: null, legs: [], sockets, extraFins };
  }

  Pecera.EspeciesExtra = { EXTRA_SPECIES, EXTRA_PALETTES, UNLOCK_SCHEDULE, buildExtraBody };
})();