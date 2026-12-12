window.Pecera = window.Pecera || {};

(function() {
  let nextEyeStencilId = 20;

  const JERSEYS = {
    argentina:     { type: 'vstripes', c1: '#75b8ff', c2: '#ffffff', trim: '#f2c94c', text: '#0b2242' },
    boca:          { type: 'hband',    c1: '#0c2c6e', c2: '#f7c815', trim: '#f7c815', text: '#0b1838' },
    river:         { type: 'sash',     c1: '#ffffff', c2: '#de1b24', trim: '#151515', text: '#111111' },
    racing:        { type: 'vstripes', c1: '#65b7ff', c2: '#ffffff', trim: '#0d2e5c', text: '#0b2242' },
    independiente: { type: 'solid',    c1: '#d91624', c2: '#ffffff', trim: '#ffffff', text: '#ffffff' },
    sanlorenzo:    { type: 'vstripes', c1: '#14347a', c2: '#d91c2b', trim: '#ffffff', text: '#ffffff' },
    central:       { type: 'vstripes', c1: '#0e2d6d', c2: '#f7c815', trim: '#f7c815', text: '#ffffff' },
    newells:       { type: 'halves',   c1: '#d91624', c2: '#151515', trim: '#ffffff', text: '#ffffff' },
    barca:         { type: 'vstripes', c1: '#0f367a', c2: '#a81234', trim: '#f7c815', text: '#ffdf4d' },
    madrid:        { type: 'solid',    c1: '#f7f7f2', c2: '#d4af37', trim: '#56298f', text: '#151515' },
    brazil:        { type: 'solid',    c1: '#f7d117', c2: '#009c3b', trim: '#009c3b', text: '#006b27' }
  };

  function drawJerseyZone(cx, W, H, xStart, xEnd, style) {
    const yTop = 54, yBot = 428;
    cx.save();
    cx.beginPath();
    cx.rect(xStart, yTop, xEnd - xStart, yBot - yTop);
    cx.clip();

    cx.fillStyle = style.c1;
    cx.fillRect(xStart, yTop, xEnd - xStart, yBot - yTop);

    if (style.type === 'vstripes') {
      cx.fillStyle = style.c2;
      const stripeW = 24;
      for (let x = xStart; x < xEnd; x += stripeW * 2) {
        cx.fillRect(x, yTop, stripeW, yBot - yTop);
      }
    } else if (style.type === 'hband') {
      cx.fillStyle = style.c2;
      cx.fillRect(xStart, 185, xEnd - xStart, 118);
      cx.strokeStyle = '#0b0d0a'; cx.lineWidth = 4;
      cx.beginPath(); cx.moveTo(xStart, 185); cx.lineTo(xEnd, 185); cx.moveTo(xStart, 303); cx.lineTo(xEnd, 303); cx.stroke();
    } else if (style.type === 'sash') {
      cx.fillStyle = style.c2;
      cx.beginPath();
      cx.moveTo(xStart - 20, yTop);
      cx.lineTo(xStart + 70, yTop);
      cx.lineTo(xEnd + 20, yBot);
      cx.lineTo(xEnd - 70, yBot);
      cx.closePath();
      cx.fill();
      cx.strokeStyle = '#0b0d0a'; cx.lineWidth = 4; cx.stroke();
    } else if (style.type === 'halves') {
      cx.fillStyle = style.c2;
      const mid = (xStart + xEnd) * 0.5;
      cx.fillRect(mid, yTop, xEnd - mid, yBot - yTop);
      cx.strokeStyle = '#0b0d0a'; cx.lineWidth = 4;
      cx.beginPath(); cx.moveTo(mid, yTop); cx.lineTo(mid, yBot); cx.stroke();
    }

    // Cuello y borde inferior estilo cómic
    cx.fillStyle = style.trim || style.c2;
    cx.fillRect(xStart, yTop, xEnd - xStart, 16);
    cx.fillRect(xStart, yBot - 16, xEnd - xStart, 16);

    cx.strokeStyle = '#0b0d0a';
    cx.lineWidth = 5;
    cx.strokeRect(xStart + 2, yTop + 2, (xEnd - xStart) - 4, (yBot - yTop) - 4);
    cx.restore();
  }

  function drawBackTextAt(cx, centerX, centerY, maxW, text, fillCol) {
    const clean = String(text || '').trim().slice(0, 14);
    if (!clean) return;
    cx.save();
    let size = 34;
    cx.font = `bold ${size}px Bangers, "Arial Black", sans-serif`;
    while (size > 16 && cx.measureText(clean).width > maxW) {
      size -= 2;
      cx.font = `bold ${size}px Bangers, "Arial Black", sans-serif`;
    }
    cx.textAlign = 'center';
    cx.textBaseline = 'middle';
    cx.lineJoin = 'round';
    cx.strokeStyle = '#0b0d0a';
    cx.lineWidth = 7;
    cx.strokeText(clean, centerX, centerY);
    cx.fillStyle = fillCol || '#fffef5';
    cx.fillText(clean, centerX, centerY);
    cx.restore();
  }

  function createSkinTex(topCol, midCol, botCol, withScales = true, spotCol = 'rgba(130, 48, 10, 0.14)', opts = {}) {
    const W = 512, H = 512;
    const c = document.createElement('canvas');
    c.width = W; c.height = H;
    const cx = c.getContext('2d');
    const grad = cx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, topCol); grad.addColorStop(0.5, midCol); grad.addColorStop(1, botCol);
    cx.fillStyle = grad; cx.fillRect(0, 0, W, H);

    for (let i = 0; i < 65; i++) {
      cx.fillStyle = i % 2 === 0 ? spotCol : 'rgba(255, 240, 235, 0.14)';
      cx.beginPath(); cx.arc(Math.random() * W, Math.random() * H, 10 + Math.random() * 34, 0, 7); cx.fill();
    }
    if (withScales) {
      cx.strokeStyle = 'rgba(45, 20, 5, 0.30)'; cx.lineWidth = 3;
      for (let row = 4; row < 13; row++) {
        for (let col = 0; col < 12; col++) {
          cx.beginPath(); cx.arc(col * 46 + (row % 2) * 23, row * 34, 16, -0.7, 0.7); cx.stroke();
        }
      }
    }
    cx.fillStyle = 'rgba(75, 20, 35, 0.28)';
    for (let i = 0; i < 36; i++) {
      cx.beginPath(); cx.arc(Math.random() * W, 120 + Math.random() * 260, 2 + Math.random() * 4, 0, 7); cx.fill();
    }

    const jerseyKey = opts && opts.jersey;
    const jerseyStyle = jerseyKey && JERSEYS[jerseyKey] ? JERSEYS[jerseyKey] : null;
    if (jerseyStyle) {
      // Estampa ambos costados del torso dejando el rostro/boca (x: 202..310) con piel natural
      drawJerseyZone(cx, W, H, 14, 198, jerseyStyle);
      drawJerseyZone(cx, W, H, 314, 498, jerseyStyle);
    }

    const backText = opts && opts.backText;
    if (backText && String(backText).trim()) {
      const txtCol = jerseyStyle ? jerseyStyle.text : '#fffef5';
      // Escrito en la parte alta del lomo de ambos costados para leerlo siempre de frente
      drawBackTextAt(cx, 108, 138, 165, backText, txtCol);
      drawBackTextAt(cx, 404, 138, 165, backText, txtCol);
    }

    return new THREE.CanvasTexture(c);
  }

  function outlineMat(thick = 0.038, stencilId = 0) {
    const mat = new THREE.ShaderMaterial({
      uniforms: { thick: { value: thick } },
      vertexShader: `
        uniform float thick;
        void main() {
          vec3 n = length(normal) > 0.001 ? normalize(normal) : vec3(0.0, 1.0, 0.0);
          vec3 dir = length(position) > 0.001 ? mix(n, normalize(position), 0.18) : n;
          vec3 p = position + normalize(dir) * thick;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `void main() { gl_FragColor = vec4(0.05, 0.05, 0.05, 1.0); }`,
      side: THREE.BackSide
    });
    if (stencilId > 0) {
      mat.stencilWrite = true;
      mat.stencilWriteMask = 0x00;
      mat.stencilRef = stencilId;
      mat.stencilFunc = THREE.NotEqualStencilFunc;
      mat.stencilFail = THREE.KeepStencilOp;
      mat.stencilZFail = THREE.KeepStencilOp;
      mat.stencilZPass = THREE.KeepStencilOp;
      mat.depthWrite = false;
    }
    return mat;
  }

  function applyStencilWrite(mat, id) {
    mat.stencilWrite = true;
    mat.stencilWriteMask = 0xff;
    mat.stencilRef = id;
    mat.stencilFunc = THREE.AlwaysStencilFunc;
    mat.stencilFail = THREE.KeepStencilOp;
    mat.stencilZFail = THREE.KeepStencilOp;
    mat.stencilZPass = THREE.ReplaceStencilOp;
  }

  function addSeamlessSkin(parent, geo, matOpts, fishId, outlineThick = 0.042, orderBase = 1) {
    const grp = new THREE.Group();
    const mat = new THREE.MeshToonMaterial(matOpts);
    applyStencilWrite(mat, fishId);

    const frontMesh = new THREE.Mesh(geo, mat);
    frontMesh.renderOrder = orderBase;
    grp.add(frontMesh);

    if (outlineThick > 0) {
      const outMesh = new THREE.Mesh(geo, outlineMat(outlineThick, fishId));
      outMesh.renderOrder = orderBase + 1;
      grp.add(outMesh);
    }
    parent.add(grp);
    return { grp, mat, frontMesh };
  }

  function addDetailPart(parent, geo, matOpts, outlineThick = 0.026) {
    const grp = new THREE.Group();
    const m = new THREE.Mesh(geo, new THREE.MeshToonMaterial(matOpts));
    m.renderOrder = 5;
    grp.add(m);
    if (outlineThick > 0) {
      const o = new THREE.Mesh(geo, outlineMat(outlineThick, 0));
      o.renderOrder = 5;
      grp.add(o);
    }
    parent.add(grp);
    return grp;
  }

  function makeExtrudedFin(points, depth = 0.04) {
    const s = new THREE.Shape();
    s.moveTo(points[0][0], points[0][1]);
    for (let i = 1; i < points.length; i++) {
      const p = points[i];
      if (p.length === 4) s.quadraticCurveTo(p[0], p[1], p[2], p[3]);
      else s.lineTo(p[0], p[1]);
    }
    s.closePath();
    const geo = new THREE.ExtrudeGeometry(s, {
      depth, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.022, bevelSegments: 3
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
  }

  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, 0.05);
  heartShape.bezierCurveTo(0, 0.12, -0.11, 0.12, -0.11, 0.03);
  heartShape.bezierCurveTo(-0.11, -0.04, 0, -0.08, 0, -0.13);
  heartShape.bezierCurveTo(0, -0.08, 0.11, -0.04, 0.11, 0.03);
  heartShape.bezierCurveTo(0.11, 0.12, 0, 0.12, 0, 0.05);
  const heartGeo = new THREE.ExtrudeGeometry(heartShape, {
    depth: 0.03, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.012, bevelSegments: 2
  });
  heartGeo.translate(0, 0, -0.015);

  function createSealedEye(parent, { x, y, z, er, lidColor, lowerLidColor, bagColor, browColor, side }) {
    const eyeId = nextEyeStencilId++;
    const eyeGrp = new THREE.Group();
    eyeGrp.position.set(x, y, z);
    parent.add(eyeGrp);

    addSeamlessSkin(eyeGrp, new THREE.SphereGeometry(er, 16, 14), { color: 0xf8f9e4 }, eyeId, er * 0.095, 3);

    const { grp: rearCup } = addSeamlessSkin(
      eyeGrp,
      new THREE.SphereGeometry(er * 1.14, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.56),
      { color: lidColor, side: THREE.DoubleSide },
      eyeId, er * 0.075, 3
    );
    rearCup.rotation.z = Math.PI / 2;

    const bagGrp = new THREE.Group();
    bagGrp.position.set(er * 0.14, -er * 0.55, 0);
    eyeGrp.add(bagGrp);
    const bagMesh = addDetailPart(bagGrp, new THREE.TorusGeometry(er * 0.93, er * 0.085, 8, 14, Math.PI * 0.68), { color: bagColor }, 0);
    bagMesh.rotation.x = Math.PI / 2;
    bagMesh.rotation.z = -Math.PI * 0.34;

    const pupilPivot = new THREE.Group();
    eyeGrp.add(pupilPivot);
    const pupMat = new THREE.MeshBasicMaterial({ color: 0x111111 });
    applyStencilWrite(pupMat, eyeId);
    const pup = new THREE.Mesh(new THREE.SphereGeometry(er * 0.32, 10, 10), pupMat);
    pup.position.set(er * 0.75, 0, side * er * 0.12); pup.renderOrder = 3;
    pupilPivot.add(pup);

    const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    applyStencilWrite(shineMat, eyeId);
    const shine = new THREE.Mesh(new THREE.SphereGeometry(er * 0.088, 8, 8), shineMat);
    shine.position.set(er * 0.98, er * 0.11, side * er * 0.18); shine.renderOrder = 3;
    pupilPivot.add(shine);

    const { grp: upperLid } = addSeamlessSkin(
      eyeGrp,
      new THREE.SphereGeometry(er * 1.22, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
      { color: lidColor, side: THREE.DoubleSide },
      eyeId, er * 0.085, 3
    );
    const lashLine = new THREE.Mesh(
      new THREE.TorusGeometry(er * 1.22, er * 0.055, 6, 18, Math.PI * 0.88),
      new THREE.MeshBasicMaterial({ color: 0x151515 })
    );
    lashLine.rotation.x = Math.PI / 2;
    lashLine.rotation.z = -Math.PI * 0.44;
    lashLine.position.y = -er * 0.16;
    lashLine.renderOrder = 5;
    upperLid.add(lashLine);

    const { grp: lowerLid } = addSeamlessSkin(
      eyeGrp,
      new THREE.SphereGeometry(er * 1.18, 14, 10, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
      { color: lowerLidColor, side: THREE.DoubleSide },
      eyeId, er * 0.075, 3
    );

    const browGeo = makeExtrudedFin([
      [-er * 0.5, -er * 0.08], [0, er * 0.24, er * 0.54, -er * 0.04],
      [er * 0.46, -er * 0.20], [0, er * 0.04, -er * 0.46, -er * 0.20]
    ], er * 0.22);
    const brow = addDetailPart(eyeGrp, browGeo, { color: browColor }, er * 0.075);
    brow.rotation.y = (side || 1) * (Math.PI / 2 - 0.35);
    brow.position.set(er * 0.15, er + er * 0.28, side * er * 0.12);

    return { eyeGrp, pupilPivot, pup, upperLid, lowerLid, brow, side: side || 1, baseBrowY: er + er * 0.28 };
  }

  function carveMouthPocket(nx, ny, nz) {
    return Math.max(0, (nx - 0.36) / 0.64)
         * Math.exp(-Math.pow((ny + 0.27) / 0.17, 2))
         * Math.exp(-Math.pow(nz / 0.62, 2));
  }

  function addMouthBackWall(parent, fishId, x, y, scaleX, scaleY, scaleZ) {
    const mat = new THREE.MeshBasicMaterial({ color: 0x3b0f18 });
    applyStencilWrite(mat, fishId);
    const geo = new THREE.SphereGeometry(0.28, 14, 12);
    geo.scale(scaleX, scaleY, scaleZ);
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, 0);
    m.renderOrder = 1;
    parent.add(m);
  }

  function spineWaveAt(x, phase, amp) {
    const w = Math.max(0, Math.min(1, (0.35 - x) / 1.25));
    return Math.sin(phase - (0.35 - x) * 2.1) * (w * w * amp * 1.4);
  }

  Pecera.Estilo = {
    JERSEYS,
    createSkinTex, outlineMat, applyStencilWrite,
    addSeamlessSkin, addDetailPart, makeExtrudedFin,
    heartGeo, createSealedEye, carveMouthPocket,
    addMouthBackWall, spineWaveAt
  };
})();