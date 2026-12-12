window.Pecera = window.Pecera || {};

(function() {
  const E = Pecera.Estilo;

  function buildOldBoot(propId = 15) {
    const root = new THREE.Group();
    // El pivot está en y=0 (la base de la suela apoyada en la grava)
    const pivot = new THREE.Group();
    root.add(pivot);

    const leatherTex = E.createSkinTex('#6b4d2e', '#85613b', '#4d3620', false, 'rgba(35, 22, 10, 0.22)');

    // Suela gruesa + taco apoyados en el piso (y = 0.04)
    const soleShape = E.makeExtrudedFin([
      [-0.42, 0.0], [-0.14, 0.0], [-0.12, 0.05], [0.16, 0.05],
      [0.46, 0.02], [0.48, 0.11], [-0.42, 0.12]
    ], 0.40);
    const { grp: sole } = E.addSeamlessSkin(pivot, soleShape, { color: 0x33271e }, propId, 0.030);
    sole.position.set(0, 0.02, 0);

    // Empeine + punta redondeada levantada (silueta clara de bota)
    const footGeo = new THREE.SphereGeometry(0.24, 20, 14);
    footGeo.scale(1.42, 0.85, 0.84);
    const { grp: foot } = E.addSeamlessSkin(pivot, footGeo, { color: 0xffffff, map: leatherTex }, propId, 0.034);
    foot.position.set(0.14, 0.24, 0);
    foot.rotation.z = 0.08;

    const heelGeo = new THREE.SphereGeometry(0.23, 18, 14);
    heelGeo.scale(1.05, 0.92, 0.86);
    const { grp: heel } = E.addSeamlessSkin(pivot, heelGeo, { color: 0xffffff, map: leatherTex }, propId, 0.034);
    heel.position.set(-0.18, 0.25, 0);

    // Caña alta torcida hacia atrás
    const shaftGeo = new THREE.CylinderGeometry(0.21, 0.23, 0.54, 16);
    const { grp: shaft } = E.addSeamlessSkin(pivot, shaftGeo, { color: 0xffffff, map: leatherTex }, propId, 0.034);
    shaft.position.set(-0.20, 0.56, 0);
    shaft.rotation.z = 0.10;

    // Puño doblado arriba de la bota
    const cuffGeo = new THREE.TorusGeometry(0.21, 0.055, 10, 18);
    const { grp: cuff } = E.addSeamlessSkin(pivot, cuffGeo, { color: 0x7a5937 }, propId, 0.026);
    cuff.rotation.x = Math.PI / 2;
    cuff.rotation.y = -0.10;
    cuff.position.set(-0.23, 0.81, 0);

    // Agujero oscuro adentro de la bota
    const hole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.14, 0.06, 14),
      new THREE.MeshBasicMaterial({ color: 0x1a140f })
    );
    hole.position.set(-0.23, 0.82, 0);
    hole.rotation.z = 0.10;
    hole.renderOrder = 3;
    pivot.add(hole);

    // Cordones amarillos en X pegados al empeine
    for (let i = 0; i < 2; i++) {
      const lace = E.addDetailPart(pivot, new THREE.BoxGeometry(0.04, 0.035, 0.24), { color: 0xdfc958 }, 0.012);
      lace.position.set(0.04 + i * 0.08, 0.40 - i * 0.07, 0);
      lace.rotation.z = 0.45;
    }

    return { root, pivot, hole };
  }

  function createBootProp() {
    const rig = buildOldBoot(15);
    const startX = 2.35;
    const startY = -2.14; // Apoyada directo en las piedras del fondo
    const startZ = -0.35;

    rig.root.position.set(startX, startY, startZ);
    rig.root.rotation.y = -0.32;
    rig.root.scale.setScalar(0.74);

    return {
      rig,
      enabled: true,
      x: startX,
      y: startY,
      z: startZ,
      wobble: 0,
      wobbleVel: 0,
      bubbleTimer: 0.6,
      poke() {
        this.wobbleVel += (Math.random() < 0.5 ? 1 : -1) * 4.2;
      }
    };
  }

  Pecera.Accesorios = { createBootProp };
})();