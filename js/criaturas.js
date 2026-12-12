window.Pecera = window.Pecera || {};

(function() {
  const E = Pecera.Estilo, ADN = Pecera.ADN, EX = Pecera.EspeciesExtra;

  function buildBaseBody(bodyKind, pal, fishId) {
    const bodyPivot = new THREE.Group();
    let geo, waveAxis = 'x', skinMat, jawGroup, mouthTarget, mouthInside;
    let eyeParent = bodyPivot, headParent = bodyPivot, neckGroup = null, legs = [], sockets;

    if (bodyKind === 'pucho') {
      geo = new THREE.SphereGeometry(0.78, 36, 26); const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = x / 0.78, ny = y / 0.78, nz = z / 0.78;
        x *= 1.24; const t = nx < 0 ? Math.max(0.32, 1 - Math.pow(-nx, 1.35) * 0.68) : 1.0; y *= t * 0.94; z *= t * 0.78;
        if (nx > -0.2 && ny < 0) y -= Math.pow(-ny, 1.1) * 0.12 * (1 - Math.abs(nx - 0.2));
        if (nx > 0.45) { x -= (nx - 0.45) * 0.14; if (ny < 0.2 && ny > -0.4) z *= 1.10; }
        const pk = E.carveMouthPocket(nx, ny, nz); x -= pk * 0.34; z *= (1 - pk * 0.28); pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: E.createSkinTex(pal.top, pal.mid, pal.bot, pal.scales, pal.spot) }, fishId, 0.044).mat;
      E.addMouthBackWall(bodyPivot, fishId, 0.56, -0.21, 0.85, 0.68, 0.95);
      const ul = new THREE.Group(); ul.position.set(0.56, -0.10, 0); ul.rotation.z = -0.14; bodyPivot.add(ul);
      const lm = E.addSeamlessSkin(ul, new THREE.TorusGeometry(0.32, 0.078, 12, 22, Math.PI * 0.88), { color: pal.lip }, fishId, 0.036).grp; lm.rotation.x = Math.PI / 2; lm.rotation.z = -Math.PI * 0.44;
      const sf = E.addSeamlessSkin(ul, new THREE.SphereGeometry(0.28, 14, 10), { color: pal.lip }, fishId, 0.028).grp; sf.scale.set(1.0, 0.30, 0.88); sf.position.set(0.02, 0.03, 0);
      const cr = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.015, 6, 18, Math.PI * 0.82), new THREE.MeshBasicMaterial({ color: 0x1a0c06 })); cr.rotation.x = Math.PI / 2; cr.rotation.z = -Math.PI * 0.41; cr.position.set(0.01, -0.05, 0); cr.renderOrder = 5; ul.add(cr);
      jawGroup = new THREE.Group(); jawGroup.position.set(0.42, -0.22, 0); bodyPivot.add(jawGroup);
      const j = E.addSeamlessSkin(jawGroup, new THREE.SphereGeometry(0.34, 18, 12), { color: pal.jaw }, fishId, 0.038).grp; j.scale.set(1.16, 0.36, 0.88); j.position.set(0.16, -0.06, 0);
      const mi = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshBasicMaterial({ color: 0x3b0f18 })); mi.scale.set(1, 0.28, 0.72); mi.position.set(0.18, 0, 0); mi.renderOrder = 5; jawGroup.add(mi);
      const tn = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), new THREE.MeshToonMaterial({ color: 0xee5a7c })); tn.scale.set(1, 0.25, 0.68); tn.position.set(0.20, 0.01, 0); tn.renderOrder = 5; jawGroup.add(tn);
      mouthTarget = new THREE.Object3D(); mouthTarget.position.set(0.84, -0.20, 0); bodyPivot.add(mouthTarget);
      mouthInside = new THREE.Object3D(); mouthInside.position.set(0.66, -0.21, 0); bodyPivot.add(mouthInside);
      sockets = { eye: { x: 0.55, y: 0.23, z: 0.39, er: 0.255 }, thirdEye: { x: 0.38, y: 0.56, z: 0, er: 0.14 }, tail: { x: -0.82, y: 0, z: 0, wx: -0.80 }, dorsal: { x: -0.32, y: 0.44, z: 0, wx: -0.32 }, head: { x: 0.20, y: 0.54, z: 0 }, fin: { x: 0.14, y: -0.22, z: 0.54 }, cig: { x: 0.68, y: -0.15, z: 0.25 }, fangs: { x: 0.41, y: 0.04, zSpan: 0.11 } };
    } else if (bodyKind === 'blob') {
      geo = new THREE.SphereGeometry(0.84, 38, 28); const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = x / 0.84, ny = y / 0.84, nz = z / 0.84;
        x *= 1.14; const rt = nx < 0 ? Math.max(0.36, 1 - Math.pow(-nx, 1.5) * 0.64) : 1.0; y *= rt * 0.86; z *= rt * (ny < 0 ? 1.12 : 0.88);
        if (ny < -0.2) y = -0.2 * 0.86 + (y + 0.2 * 0.86) * 0.58; if (nx > 0.35) x -= (nx - 0.35) * 0.16;
        const nd = Math.hypot((nx - 0.88) * 1.45, (ny - 0.04) * 1.35, nz * 1.75), nb = Math.exp(-nd * nd * 3.1); x += nb * 0.34; y -= nb * 0.06;
        const pk = E.carveMouthPocket(nx, ny, nz); x -= pk * 0.34; z *= (1 - pk * 0.30); pos.setXYZ(i, x, y, z);
      }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: E.createSkinTex(pal.top, pal.mid, pal.bot, pal.scales, pal.spot) }, fishId, 0.044).mat;
      E.addMouthBackWall(bodyPivot, fishId, 0.52, -0.26, 0.90, 0.72, 1.0);
      const ul = new THREE.Group(); ul.position.set(0.50, -0.17, 0); ul.rotation.z = -0.24; bodyPivot.add(ul);
      const lm = E.addSeamlessSkin(ul, new THREE.TorusGeometry(0.35, 0.090, 12, 22, Math.PI * 0.90), { color: pal.lip }, fishId, 0.036).grp; lm.rotation.x = Math.PI / 2; lm.rotation.z = -Math.PI * 0.45;
      const sf = E.addSeamlessSkin(ul, new THREE.SphereGeometry(0.30, 12, 10), { color: pal.lip }, fishId, 0.030).grp; sf.scale.set(1.0, 0.30, 0.88); sf.position.set(0.02, 0.02, 0);
      const cr = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.016, 6, 20, Math.PI * 0.85), new THREE.MeshBasicMaterial({ color: 0x3b0f18 })); cr.rotation.x = Math.PI / 2; cr.rotation.z = -Math.PI * 0.425; cr.position.set(0.01, -0.05, 0); cr.renderOrder = 5; ul.add(cr);
      jawGroup = new THREE.Group(); jawGroup.position.set(0.38, -0.28, 0); bodyPivot.add(jawGroup);
      const j = E.addSeamlessSkin(jawGroup, new THREE.SphereGeometry(0.36, 18, 12), { color: pal.jaw }, fishId, 0.036).grp; j.scale.set(1.12, 0.38, 0.92); j.position.set(0.14, -0.06, 0);
      const mi = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), new THREE.MeshBasicMaterial({ color: 0x3b0f18 })); mi.scale.set(1, 0.30, 0.72); mi.position.set(0.16, 0, 0); mi.renderOrder = 5; jawGroup.add(mi);
      const tn = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), new THREE.MeshToonMaterial({ color: 0xff8ab0 })); tn.scale.set(1.05, 0.26, 0.74); tn.position.set(0.20, 0.01, 0); tn.renderOrder = 5; jawGroup.add(tn);
      mouthTarget = new THREE.Object3D(); mouthTarget.position.set(0.84, -0.25, 0); bodyPivot.add(mouthTarget);
      mouthInside = new THREE.Object3D(); mouthInside.position.set(0.62, -0.27, 0); bodyPivot.add(mouthInside);
      sockets = { eye: { x: 0.56, y: 0.25, z: 0.38, er: 0.23 }, thirdEye: { x: 0.40, y: 0.56, z: 0, er: 0.145 }, tail: { x: -0.78, y: -0.05, z: 0, wx: -0.80 }, dorsal: { x: -0.26, y: 0.46, z: 0, wx: -0.32 }, head: { x: 0.16, y: 0.52, z: 0 }, fin: { x: 0.10, y: -0.24, z: 0.62 }, cig: { x: 0.66, y: -0.21, z: 0.24 }, fangs: { x: 0.38, y: 0.04, zSpan: 0.11 } };
    } else if (bodyKind === 'nerdo') {
      waveAxis = 'y'; geo = new THREE.SphereGeometry(0.56, 30, 24); const tp = geo.attributes.position;
      for (let i = 0; i < tp.count; i++) { let x = tp.getX(i), y = tp.getY(i), z = tp.getZ(i), ny = y / 0.56; y *= 1.35; const cx = Math.cos(ny * 1.4) * 0.14 - ny * ny * 0.08, gr = 0.65 + Math.cos(ny * 1.35) * 0.35; x = x * 0.72 * gr + cx; z *= 0.62 * gr; tp.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: E.createSkinTex(pal.top, pal.mid, pal.bot, pal.scales, pal.spot) }, fishId, 0.042).mat;
      const hg = new THREE.SphereGeometry(0.36, 24, 18), hp = hg.attributes.position;
      for (let i = 0; i < hp.count; i++) { let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i), nx = x / 0.36, ny = y / 0.36, nz = z / 0.36; x *= 1.15; y *= 1.05; z *= 0.92; x -= Math.max(0, (nx - 0.35) / 0.65) * Math.exp(-Math.pow((ny + 0.25) / 0.25, 2)) * Math.exp(-Math.pow(nz / 0.65, 2)) * 0.18; hp.setXYZ(i, x, y, z); }
      hg.computeVertexNormals();
      E.addSeamlessSkin(bodyPivot, hg, { color: pal.lip }, fishId, 0.036).grp.position.set(0.08, 0.66, 0);
      E.addSeamlessSkin(bodyPivot, E.makeExtrudedFin([[-0.12, 0], [-0.04, 0.24, 0.12, 0.22], [0.06, 0.10, 0.16, 0]], 0.05), { color: pal.dorsal }, fishId, 0.028).grp.position.set(0.04, 0.98, 0);
      const sn = E.addSeamlessSkin(bodyPivot, new THREE.CylinderGeometry(0.075, 0.13, 0.42, 12), { color: pal.lip }, fishId, 0.030).grp; sn.rotation.z = -Math.PI / 2 + 0.14; sn.position.set(0.50, 0.61, 0);
      E.addMouthBackWall(bodyPivot, fishId, 0.36, 0.56, 0.55, 0.42, 0.55);
      jawGroup = new THREE.Group(); jawGroup.position.set(0.32, 0.54, 0); bodyPivot.add(jawGroup);
      const ls = E.addSeamlessSkin(jawGroup, new THREE.CylinderGeometry(0.055, 0.095, 0.38, 12), { color: pal.jaw }, fishId, 0.028).grp; ls.rotation.z = -Math.PI / 2; ls.position.set(0.18, -0.02, 0);
      mouthTarget = new THREE.Object3D(); mouthTarget.position.set(0.75, 0.57, 0); bodyPivot.add(mouthTarget);
      mouthInside = new THREE.Object3D(); mouthInside.position.set(0.46, 0.56, 0); bodyPivot.add(mouthInside);
      sockets = { eye: { x: 0.24, y: 0.75, z: 0.25, er: 0.175 }, thirdEye: { x: 0.14, y: 0.96, z: 0, er: 0.115 }, tail: { x: -0.04, y: -0.58, z: 0, wx: -0.58 }, dorsal: { x: -0.34, y: 0.05, z: 0, wx: 0.05 }, head: { x: 0.04, y: 0.96, z: 0 }, fin: { x: 0.02, y: 0.62, z: 0.30 }, cig: { x: 0.52, y: 0.56, z: 0.08 }, fangs: { x: 0.30, y: 0.02, zSpan: 0.045 } };
    } else if (bodyKind === 'pinzas') {
      waveAxis = 'none'; geo = new THREE.SphereGeometry(0.70, 32, 24); const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) { let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = x / 0.70, ny = y / 0.70, nz = z / 0.70; x *= 0.92; y *= 0.46; z *= 1.18; if (ny > -0.1 && ny < 0.2) { x *= 1.06; z *= 1.06; } x -= Math.max(0, (nx - 0.30) / 0.70) * Math.exp(-Math.pow((ny + 0.15) / 0.45, 2)) * Math.exp(-Math.pow(nz / 0.55, 2)) * 0.24; pos.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: E.createSkinTex(pal.top, pal.mid, pal.bot, pal.scales, pal.spot) }, fishId, 0.042).mat;
      E.addMouthBackWall(bodyPivot, fishId, 0.40, -0.04, 0.65, 0.45, 0.85);
      const ul = new THREE.Group(); ul.position.set(0.42, 0.02, 0); bodyPivot.add(ul);
      const lm = E.addSeamlessSkin(ul, new THREE.TorusGeometry(0.24, 0.055, 10, 18, Math.PI * 0.85), { color: pal.lip }, fishId, 0.030).grp; lm.rotation.x = Math.PI / 2; lm.rotation.z = -Math.PI * 0.425;
      jawGroup = new THREE.Group(); jawGroup.position.set(0.32, -0.10, 0); bodyPivot.add(jawGroup);
      const j = E.addSeamlessSkin(jawGroup, new THREE.SphereGeometry(0.24, 14, 10), { color: pal.jaw }, fishId, 0.030).grp; j.scale.set(1.1, 0.36, 0.95); j.position.set(0.12, -0.04, 0);
      const mi = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3b0f18 })); mi.scale.set(1, 0.35, 0.8); mi.position.set(0.14, 0, 0); mi.renderOrder = 5; jawGroup.add(mi);
      mouthTarget = new THREE.Object3D(); mouthTarget.position.set(0.68, -0.05, 0); bodyPivot.add(mouthTarget);
      mouthInside = new THREE.Object3D(); mouthInside.position.set(0.50, -0.06, 0); bodyPivot.add(mouthInside);
      [1, -1].forEach(side => { const st = E.addSeamlessSkin(bodyPivot, new THREE.CylinderGeometry(0.055, 0.075, 0.32, 10), { color: pal.mid }, fishId, 0.026).grp; st.position.set(0.34, 0.32, side * 0.22); st.rotation.z = -0.25; st.rotation.x = side * 0.15; });
      const legGeo = E.makeExtrudedFin([[0, 0.03], [0.06, -0.22, 0.02, -0.46], [-0.06, -0.42, -0.08, -0.15], [-0.04, 0.02, 0, 0.03]], 0.045);
      for (const side of [1, -1]) for (let k = 0; k < 3; k++) { const lj = new THREE.Group(); lj.position.set(0.10 - k * 0.26, -0.10, side * 0.68); lj.rotation.y = side * Math.PI / 2; lj.rotation.x = side * 0.30; bodyPivot.add(lj); E.addSeamlessSkin(lj, legGeo, { color: pal.lip }, fishId, 0.024); legs.push({ joint: lj, side, idx: k }); }
      sockets = { eye: { x: 0.40, y: 0.49, z: 0.25, er: 0.175 }, thirdEye: { x: 0.32, y: 0.33, z: 0, er: 0.125 }, tail: { x: -0.56, y: 0, z: 0, wx: -0.60 }, dorsal: { x: -0.10, y: 0.30, z: 0, wx: -0.10 }, head: { x: 0.08, y: 0.30, z: 0 }, fin: { x: 0.36, y: -0.02, z: 0.64 }, cig: { x: 0.52, y: -0.02, z: 0.18 }, fangs: { x: 0.29, y: 0.02, zSpan: 0.09 } };
    } else if (bodyKind === 'tortuga') {
      waveAxis = 'none'; geo = new THREE.SphereGeometry(0.84, 32, 22); const sp = geo.attributes.position;
      for (let i = 0; i < sp.count; i++) { let x = sp.getX(i), y = sp.getY(i), z = sp.getZ(i), ny = y / 0.84; x *= 1.12; z *= 0.92; y = ny < -0.05 ? -0.05 * 0.84 + (y + 0.05 * 0.84) * 0.32 : y * 0.82; sp.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: E.createSkinTex(pal.top, pal.mid, pal.bot, pal.scales, pal.spot) }, fishId, 0.042).mat;
      const rim = E.addSeamlessSkin(bodyPivot, new THREE.TorusGeometry(0.76, 0.09, 10, 24), { color: 0xd9c275 }, fishId, 0.030).grp; rim.rotation.x = Math.PI / 2; rim.scale.set(1.12, 0.92, 1); rim.position.y = -0.06;
      neckGroup = new THREE.Group(); neckGroup.position.set(0.68, 0.02, 0); bodyPivot.add(neckGroup); eyeParent = neckGroup; headParent = neckGroup;
      const hg = new THREE.SphereGeometry(0.38, 26, 20), hp = hg.attributes.position;
      for (let i = 0; i < hp.count; i++) { let x = hp.getX(i), y = hp.getY(i), z = hp.getZ(i); x *= 1.25; y *= 0.88; z *= 0.92; x -= E.carveMouthPocket(x / 0.38, y / 0.38, z / 0.38) * 0.22; hp.setXYZ(i, x, y, z); }
      hg.computeVertexNormals(); E.addSeamlessSkin(neckGroup, hg, { color: pal.fin }, fishId, 0.036); E.addMouthBackWall(neckGroup, fishId, 0.24, -0.08, 0.65, 0.48, 0.72);
      const ul = E.addSeamlessSkin(neckGroup, new THREE.TorusGeometry(0.22, 0.055, 10, 18, Math.PI * 0.85), { color: pal.lip }, fishId, 0.028).grp; ul.position.set(0.28, -0.03, 0); ul.rotation.x = Math.PI / 2; ul.rotation.z = -Math.PI * 0.425;
      jawGroup = new THREE.Group(); jawGroup.position.set(0.18, -0.10, 0); neckGroup.add(jawGroup);
      const j = E.addSeamlessSkin(jawGroup, new THREE.SphereGeometry(0.22, 14, 10), { color: pal.jaw }, fishId, 0.028).grp; j.scale.set(1.15, 0.34, 0.88); j.position.set(0.10, -0.04, 0);
      const mi = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0x3b0f18 })); mi.scale.set(1, 0.3, 0.7); mi.position.set(0.12, 0, 0); mi.renderOrder = 5; jawGroup.add(mi);
      mouthTarget = new THREE.Object3D(); mouthTarget.position.set(0.54, -0.08, 0); neckGroup.add(mouthTarget);
      mouthInside = new THREE.Object3D(); mouthInside.position.set(0.36, -0.09, 0); neckGroup.add(mouthInside);
      sockets = { eye: { x: 0.24, y: 0.14, z: 0.24, er: 0.165 }, thirdEye: { x: 0.12, y: 0.33, z: 0, er: 0.11 }, tail: { x: -0.88, y: -0.08, z: 0, wx: -0.88 }, dorsal: { x: -0.12, y: 0.65, z: 0, wx: -0.15 }, head: { x: 0.02, y: 0.32, z: 0 }, fin: { x: 0.32, y: -0.14, z: 0.64 }, cig: { x: 0.34, y: -0.04, z: 0.16 }, fangs: { x: 0.24, y: 0.02, zSpan: 0.07 } };
    } else {
      geo = new THREE.SphereGeometry(0.80, 36, 26); const pos = geo.attributes.position;
      for (let i = 0; i < pos.count; i++) { let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i), nx = x / 0.80, ny = y / 0.80, nz = z / 0.80; x *= 1.38; const t = nx < 0 ? Math.max(0.28, 1 - Math.pow(-nx, 1.3) * 0.72) : 1.0; y *= t * 0.88; z *= t * 0.72; if (nx > 0.40 && ny < 0) y -= 0.10; const pk = E.carveMouthPocket(nx, ny, nz); x -= pk * 0.38; z *= (1 - pk * 0.30); pos.setXYZ(i, x, y, z); }
      geo.computeVertexNormals();
      skinMat = E.addSeamlessSkin(bodyPivot, geo, { color: 0xffffff, map: E.createSkinTex(pal.top, pal.mid, pal.bot, pal.scales, pal.spot) }, fishId, 0.044).mat;
      E.addMouthBackWall(bodyPivot, fishId, 0.62, -0.22, 0.90, 0.70, 0.92);
      const ul = E.addSeamlessSkin(bodyPivot, new THREE.TorusGeometry(0.32, 0.072, 10, 20, Math.PI * 0.88), { color: pal.lip }, fishId, 0.034).grp; ul.position.set(0.64, -0.10, 0); ul.rotation.x = Math.PI / 2; ul.rotation.z = -Math.PI * 0.44;
      jawGroup = new THREE.Group(); jawGroup.position.set(0.46, -0.22, 0); bodyPivot.add(jawGroup);
      const j = E.addSeamlessSkin(jawGroup, new THREE.SphereGeometry(0.36, 16, 12), { color: pal.jaw }, fishId, 0.036).grp; j.scale.set(1.22, 0.38, 0.88); j.position.set(0.20, -0.06, 0);
      const mi = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshBasicMaterial({ color: 0x450b18 })); mi.scale.set(1.05, 0.30, 0.72); mi.position.set(0.22, 0, 0); mi.renderOrder = 5; jawGroup.add(mi);
      mouthTarget = new THREE.Object3D(); mouthTarget.position.set(0.96, -0.20, 0); bodyPivot.add(mouthTarget);
      mouthInside = new THREE.Object3D(); mouthInside.position.set(0.72, -0.21, 0); bodyPivot.add(mouthInside);
      sockets = { eye: { x: 0.56, y: 0.22, z: 0.36, er: 0.22 }, thirdEye: { x: 0.38, y: 0.54, z: 0, er: 0.135 }, tail: { x: -0.94, y: 0, z: 0, wx: -0.90 }, dorsal: { x: -0.12, y: 0.50, z: 0, wx: -0.12 }, head: { x: 0.22, y: 0.50, z: 0 }, fin: { x: 0.18, y: -0.22, z: 0.50 }, cig: { x: 0.78, y: -0.14, z: 0.22 }, fangs: { x: 0.46, y: 0.08, zSpan: 0.10 } };
    }
    return { bodyPivot, geo, baseBodyPos: Float32Array.from(geo.attributes.position.array), waveAxis, skinMat, jawGroup, mouthTarget, mouthInside, eyeParent, headParent, neckGroup, legs, sockets, extraFins: [] };
  }

  function buildClaw(bodyPivot, pos, side, sc, col) {
    const aj = new THREE.Group(); aj.position.set(pos.x, pos.y, side * pos.z); bodyPivot.add(aj);
    const as = E.addDetailPart(aj, new THREE.SphereGeometry(0.14 * sc, 12, 10), { color: col }, 0.024); as.scale.set(1.5, 0.85, 0.85); as.position.set(0.15 * sc, 0.05 * sc, side * 0.05);
    const pg = new THREE.Group(); pg.position.set(0.34 * sc, 0.14 * sc, side * 0.08); aj.add(pg);
    E.addDetailPart(pg, E.makeExtrudedFin([[-0.08, -0.05], [0.10, 0.24, 0.42, 0.18], [0.22, 0.02, 0.02, 0], [-0.08, -0.05]], 0.14 * sc), { color: col }, 0.028).scale.setScalar(sc);
    const tj = new THREE.Group(); tj.position.set(0.05 * sc, -0.04 * sc, 0); pg.add(tj);
    E.addDetailPart(tj, E.makeExtrudedFin([[-0.04, 0.04], [0.16, -0.02, 0.34, -0.06], [0.18, -0.18, -0.04, -0.12]], 0.10 * sc), { color: col }, 0.024).scale.setScalar(sc);
    return { armJoint: aj, thumbJoint: tj };
  }

  function buildFromGenome(g, fishId) {
    const pal = ADN.getPalette(g), eyePal = ADN.PALETTES[g.eyeKind] || pal;
    const root = new THREE.Group();
    const b = ADN.BASE_SPECIES.includes(g.bodyKind) ? buildBaseBody(g.bodyKind, pal, fishId) : EX.buildExtraBody(g.bodyKind, pal, fishId);
    root.add(b.bodyPivot); const s = b.sockets;

    const eyes = s.singleEye
      ? [E.createSealedEye(b.eyeParent, { x: s.eye.x, y: s.eye.y, z: 0, er: s.eye.er, lidColor: pal.lid, lowerLidColor: pal.lowerLid, bagColor: eyePal.bag, browColor: eyePal.brow, side: 1 })]
      : [1, -1].map(side => E.createSealedEye(b.eyeParent, { x: s.eye.x, y: s.eye.y, z: side * s.eye.z, er: s.eye.er, lidColor: pal.lid, lowerLidColor: pal.lowerLid, bagColor: eyePal.bag, browColor: eyePal.brow, side }));
    if (g.thirdEye && !s.singleEye) eyes.push(E.createSealedEye(b.eyeParent, { x: s.thirdEye.x, y: s.thirdEye.y, z: 0, er: s.thirdEye.er, lidColor: pal.lid, lowerLidColor: pal.lowerLid, bagColor: eyePal.bag, browColor: eyePal.brow, side: 1 }));

    if (g.tribe === 'abisal') {
      const stem = E.addDetailPart(b.headParent, new THREE.CylinderGeometry(0.024, 0.032, 0.45, 8), { color: 0x182b57 }, 0.014); stem.position.set(s.head.x + 0.15, s.head.y + 0.18, 0); stem.rotation.z = -0.55;
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), new THREE.MeshBasicMaterial({ color: 0x4affea })); bulb.position.set(s.head.x + 0.30, s.head.y + 0.35, 0); bulb.renderOrder = 5; b.headParent.add(bulb);
    } else if (g.tribe === 'chatarra') {
      for (const side of [1, -1]) { const bolt = E.addDetailPart(b.bodyPivot, new THREE.CylinderGeometry(0.06, 0.06, 0.10, 6), { color: 0x9aa3a8 }, 0.016); bolt.rotation.x = Math.PI / 2; bolt.position.set(0.05, 0.08, side * 0.56); }
    } else if (g.tribe === 'pop') {
      for (const side of [1, -1]) { const blush = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff528e })); blush.scale.set(1.2, 0.7, 0.4); blush.position.set(s.eye.x + 0.05, s.eye.y - s.eye.er * 1.15, side * (s.eye.z + 0.05)); blush.renderOrder = 5; b.eyeParent.add(blush); }
    }

    let cigPivot = null, ember = null, glassesGrp = null, dorsal = null, tailJoint = null, bigClaw = null, smallClaw = null;
    if (g.cig) {
      cigPivot = new THREE.Group(); cigPivot.position.set(s.cig.x, s.cig.y, s.cig.z); b.headParent.add(cigPivot);
      const cg = new THREE.Group(); cg.rotation.z = -0.28; cg.rotation.y = -0.20; cigPivot.add(cg);
      const cf = E.addDetailPart(cg, new THREE.CylinderGeometry(0.042, 0.042, 0.15, 10), { color: 0xd98e3b }, 0.018); cf.rotation.z = Math.PI / 2; cf.position.x = 0.02;
      const cp = E.addDetailPart(cg, new THREE.CylinderGeometry(0.040, 0.040, 0.36, 10), { color: 0xf7f7f2 }, 0.018); cp.rotation.z = Math.PI / 2; cp.position.x = 0.27;
      ember = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff511a })); ember.position.x = 0.46; ember.renderOrder = 5; cg.add(ember);
    }
    if (g.fangs) for (let k = -2; k <= 2; k++) { const cone = E.addDetailPart(b.jawGroup, new THREE.ConeGeometry(0.042, 0.12, 6), { color: 0xf7f5d0 }, 0.014); cone.position.set(s.fangs.x - Math.abs(k) * 0.022, s.fangs.y, k * s.fangs.zSpan); }

    // Lentes montados siempre bien por delante de los ojos reales (s.eye)
    if (g.glasses) {
      const er = s.eye.er, fs = Math.max(0.22, er * 1.32);
      glassesGrp = new THREE.Group();
      glassesGrp.position.set(s.eye.x + er * 1.18, s.eye.y, 0);
      glassesGrp.rotation.x = 0.08;
      b.eyeParent.add(glassesGrp);
      const sides = s.singleEye ? [0] : [1, -1];
      for (const side of sides) {
        const zPos = side * s.eye.z;
        E.addDetailPart(glassesGrp, new THREE.BoxGeometry(0.045, fs, fs), { color: 0x151515 }, 0.01).position.set(0, 0, zPos);
        const lens = new THREE.Mesh(new THREE.BoxGeometry(0.055, fs * 0.76, fs * 0.76), new THREE.MeshBasicMaterial({ color: 0xcff6ff, transparent: true, opacity: 0.48 }));
        lens.position.set(0, 0, zPos); lens.renderOrder = 6; glassesGrp.add(lens);
        const armZ = side === 0 ? fs * 0.5 : side * (s.eye.z + fs * 0.45);
        E.addDetailPart(glassesGrp, new THREE.BoxGeometry(er * 1.8, 0.036, 0.036), { color: 0x151515 }, 0.008).position.set(-er * 0.9, fs * 0.2, armZ);
      }
      if (!s.singleEye) E.addDetailPart(glassesGrp, new THREE.BoxGeometry(0.045, 0.04, Math.max(0.18, s.eye.z * 2 - fs * 0.5)), { color: 0x151515 }, 0.008).position.set(0, 0.04, 0);
    }

    if (g.dorsalKind === 'pucho') {
      [[[0.05, 0], [-0.15, 0.38, -0.55, 0.35], [-0.35, 0.15, -0.30, -0.02]], [[-0.18, -0.04], [-0.45, 0.40, -0.88, 0.28], [-0.62, 0.10, -0.52, -0.06]]].forEach((pts, idx) => {
        const h = E.addDetailPart(b.headParent, E.makeExtrudedFin(pts, 0.11 - idx * 0.02), { color: (g.mutantPalIdx >= 0 || g.tribe !== 'underground') ? pal.dorsal : 0x8a38de }, 0.026);
        h.position.set(s.head.x, s.head.y, (idx - 0.5) * 0.12);
      });
      dorsal = E.addSeamlessSkin(b.bodyPivot, E.makeExtrudedFin([[0.12, -0.06], [-0.05, 0.38, -0.28, 0.32], [-0.25, 0.12, -0.22, -0.06]], 0.04), { color: pal.dorsal }, fishId, 0.030).grp;
      dorsal.position.set(s.dorsal.x, s.dorsal.y, 0);
    } else if (g.dorsalKind === 'depredador' || g.dorsalKind === 'rey' || g.dorsalKind === 'linterna') {
      dorsal = E.addSeamlessSkin(b.bodyPivot, E.makeExtrudedFin([[0.18, -0.06], [0.05, 0.54, -0.34, 0.58], [-0.18, 0.24, -0.25, -0.06]], 0.045), { color: pal.dorsal }, fishId, 0.032).grp;
      dorsal.position.set(s.dorsal.x, s.dorsal.y, 0);
    } else if (g.dorsalKind === 'nerdo') {
      dorsal = E.addSeamlessSkin(b.bodyPivot, E.makeExtrudedFin([[0, 0.24], [-0.28, 0.34, -0.34, 0.02], [-0.26, -0.22, 0, -0.18]], 0.025), { color: pal.dorsal }, fishId, 0.026).grp;
      dorsal.position.set(s.dorsal.x, s.dorsal.y, 0);
    }

    if (g.horns) for (const side of [1, -1]) { const horn = E.addDetailPart(b.headParent, new THREE.ConeGeometry(0.08, 0.32, 8), { color: 0xf7e36d }, 0.022); horn.position.set(s.head.x + 0.04, s.head.y + 0.14, side * 0.18); horn.rotation.z = -0.32; horn.rotation.x = side * 0.26; }
    if (g.shellBack && g.bodyKind !== 'tortuga') { const cap = E.addSeamlessSkin(b.bodyPivot, new THREE.SphereGeometry(0.62, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.48), { color: 0x5a8238 }, fishId, 0.032).grp; cap.scale.set(1.15, 0.72, 0.92); cap.position.set(-0.08, 0.22, 0); }

    const noTailKinds = ['pinzas', 'estrella', 'caracol', 'pulpo', 'medusa'];
    if (!noTailKinds.includes(g.tailKind)) {
      const tailShape = (g.tailKind === 'depredador' || g.tailKind === 'cocodrilo')
        ? E.makeExtrudedFin([[0.10, 0.12], [-0.28, 0.44, -0.78, 0.68], [-0.46, 0.22, -0.34, 0], [-0.46, -0.22, -0.76, -0.62], [-0.28, -0.44, 0.10, -0.12]], 0.05)
        : (g.tailKind === 'ballena' || g.tailKind === 'foca')
          ? E.makeExtrudedFin([[0.08, 0.08], [-0.25, 0.16, -0.56, 0.42], [-0.40, 0, -0.56, -0.42], [-0.25, -0.16, 0.08, -0.08]], 0.05)
          : g.tailKind === 'tortuga'
            ? E.makeExtrudedFin([[0.08, 0.05], [-0.22, 0.08, -0.30, -0.04], [-0.15, -0.10, 0.08, -0.05]], 0.035)
            : E.makeExtrudedFin([[0.10, 0.11], [-0.24, 0.34, -0.68, 0.56], [-0.50, 0.20, -0.38, 0], [-0.50, -0.20, -0.66, -0.52], [-0.24, -0.34, 0.10, -0.11]], 0.055);
      tailJoint = new THREE.Group(); tailJoint.position.set(s.tail.x, s.tail.y, s.tail.z); b.bodyPivot.add(tailJoint);
      const tm = E.addSeamlessSkin(tailJoint, tailShape, { color: pal.tail }, fishId, 0.034).grp;
      if (g.tailKind === 'ballena') tm.rotation.x = Math.PI / 2;
    }

    const fins = [...(b.extraFins || [])];
    if (g.limbKind === 'pinzas') {
      bigClaw = buildClaw(b.bodyPivot, s.fin, 1, 1.15, pal.fin);
      smallClaw = buildClaw(b.bodyPivot, s.fin, -1, 0.72, 0x4585de);
    } else if (!['estrella', 'caracol', 'medusa', 'pulpo'].includes(g.limbKind)) {
      const pg = E.makeExtrudedFin([[0, 0.04], [-0.28, 0.15, -0.44, -0.16], [-0.28, -0.34, -0.05, -0.22], [0.02, -0.08, 0, 0.04]], 0.025);
      for (const side of [1, -1]) { const fj = new THREE.Group(); fj.position.set(s.fin.x, s.fin.y, side * s.fin.z); b.bodyPivot.add(fj); E.addDetailPart(fj, pg, { color: pal.fin }, 0.024).rotation.y = side * 0.35; fins.push({ joint: fj, side }); }
    }

    return { root, bodyPivot: b.bodyPivot, bodyGeo: b.geo, baseBodyPos: b.baseBodyPos, waveAxis: b.waveAxis, skinMat: b.skinMat, jawGroup: b.jawGroup, mouthTarget: b.mouthTarget, mouthInside: b.mouthInside, neckGroup: b.neckGroup, cigPivot, ember, glassesGrp, tailJoint, dorsal, dorsalX: s.dorsal.wx, tailX: s.tail.wx, fins, legs: b.legs, bigClaw, smallClaw, eyes };
  }

  function buildByKind(kind, fishId) { return buildFromGenome(ADN.createPureGenome(kind), fishId); }

  function makeFishState(name, kind, rig, x, y, z, vx, sadDefault = false, opts = {}) {
    const genome = opts.genome || ADN.createPureGenome(kind);
    const vida = Pecera.Vida.createVitalState(kind, opts.lifespan);
    vida.age = opts.age !== undefined ? opts.age : 130;
    return {
      name, kind, genome, rig, vida, colorTint: opts.colorTint || genome.colorTint || { r: 1, g: 1, b: 1 },
      passport: { id: opts.id || ('pez_' + Math.random().toString(36).slice(2, 9)), name, creator: opts.creator || 'Oficial', owner: opts.owner || '', generation: opts.generation || 1, parents: opts.parents || [], grandparents: opts.grandparents || [], pendingMessage: opts.pendingMessage || null, memories: opts.memories || [] },
      x, y, z, vx, vy: 0, vz: 0.15, yaw: vx >= 0 ? 0 : -Math.PI,
      radius: genome.bodyKind === 'blob' || genome.bodyKind === 'ballena' ? 0.96 : (genome.bodyKind === 'nerdo' ? 0.72 : 0.90),
      isBottomWalker: genome.bodyKind === 'pinzas' && genome.tailKind === 'pinzas',
      isWallCrawler: genome.bodyKind === 'caracol', crawlState: 'floor', crawlDir: vx >= 0 ? 1 : -1, crawlZRot: 0,
      isPredator: genome.bodyKind === 'depredador',
      phase: Math.random() * 6.28, wanderT: 1 + Math.random() * 2, blinkWait: 1.5 + Math.random() * 3, blinkProg: -1,
      mood: 'normal', moodT: 0, sadDefault, jawOpen: 0, squash: 1, smokeT: 0, puffWait: 0,
      inflateTimer: 0, inflateAmt: 0, burpPending: false, nervousTimer: 0, clackTimer: 0, hideTimer: 0, frenzyTimer: 0,
      huntCooldown: 18, huntingTarget: null, swallowingPrey: null, preyTimer: 0, dyingTimer: 0, swallowingFood: null, eatTimer: 0,
      upLidRot: 0.24, lowLidRot: -0.40, browTilt: sadDefault ? 0.22 : -0.18, browY: 0, nuzzlePhase: 0
    };
  }

  Pecera.Criaturas = { buildFromGenome, buildByKind, makeFishState };
})();