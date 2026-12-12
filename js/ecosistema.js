window.Pecera = window.Pecera || {};

(function() {
  const E = Pecera.Estilo;
  const brawls = [];

  function getTemperament(f) {
    const g = f.genome || {};
    if (f.isPredator || g.bodyKind === 'depredador') return 'predator';
    if (g.bodyKind === 'pinzas' || g.limbKind === 'pinzas' || g.bodyKind === 'pucho') return 'territorial';
    if (g.bodyKind === 'nerdo' || g.glasses) return 'nervous';
    return 'peaceful';
  }

  function ensureEcoProps(f) {
    if (f._ecoReady) return;
    f._ecoReady = true;
    f.temperament = getTemperament(f);
    f.brawlCooldown = 10 + Math.random() * 12;
    f.inBrawl = false;
    f.hidingTimer = 0;
    f.hideCooldown = 0;
    f.hideTarget = null;
    f.chaseTarget = null;
    f.chaseTimer = 0;
  }

  function create3DBrawlCloud() {
    const grp = new THREE.Group();
    const puffs = [];
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2, r = k === 0 ? 0.05 : 0.34 + (k % 2) * 0.14;
      const pf = E.addDetailPart(grp, new THREE.SphereGeometry(0.28 + (k % 3) * 0.06, 12, 10), { color: k % 2 === 0 ? 0xf7f3dc : 0xe5dec2 }, 0.028);
      pf.position.set(Math.cos(a) * r, Math.sin(a) * r * 0.68, (k % 3 - 1) * 0.14);
      puffs.push({ mesh: pf, basePos: pf.position.clone(), phase: k * 1.1 });
    }
    const sparks = [];
    for (let s = 0; s < 3; s++) {
      const sp = E.addDetailPart(grp, new THREE.OctahedronGeometry(0.13, 0), { color: s === 1 ? 0xff4f38 : 0xffe347 }, 0.020);
      sparks.push({ mesh: sp, phase: s * 2.1 });
    }
    return { grp, puffs, sparks };
  }

  function startBrawl(a, b, playSfx, scene) {
    a.inBrawl = true; b.inBrawl = true;
    a.mood = 'mad'; b.mood = 'mad'; a.moodT = 1.8; b.moodT = 1.8;
    a.brawlCooldown = 26 + Math.random() * 14;
    b.brawlCooldown = 26 + Math.random() * 14;
    a.chaseTarget = null; b.chaseTarget = null;
    if (a.rig.bigClaw) a.clackTimer = 1.5;
    if (b.rig.bigClaw) b.clackTimer = 1.5;
    playSfx('clack');
    const cloud = create3DBrawlCloud();
    cloud.grp.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, Math.max(a.z, b.z) + 0.15);
    if (scene) scene.add(cloud.grp);
    brawls.push({
      a, b, cloud, scene,
      x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, z: (a.z + b.z) / 2,
      timer: 1.55, maxTimer: 1.55, sfxStep: 0
    });
  }

  function pickHideSpot(f, bootProp) {
    // Fuera de la zona de empuje de la bota (y > bootY + 1.0 o bien detras)
    if (bootProp && bootProp.enabled && (Math.random() < 0.65 || f.x > -0.4)) {
      return {
        x: bootProp.x + (Math.random() - 0.5) * 0.6,
        y: bootProp.y + 1.12,
        z: Math.max(-1.02, (bootProp.z || 0) - 0.98)
      };
    }
    return { x: -1.45, y: -1.05, z: -0.78 };
  }

  function update(fishes, dt, rawDt, bootProp, playSfx, isNight, scene) {
    for (const f of fishes) {
      ensureEcoProps(f);
      f.brawlCooldown = Math.max(0, f.brawlCooldown - dt);
      f.hidingTimer = Math.max(0, f.hidingTimer - dt);
      f.hideCooldown = Math.max(0, (f.hideCooldown || 0) - dt);
      f.chaseTimer = Math.max(0, f.chaseTimer - dt);
      if (f.chaseTimer <= 0 || !f.chaseTarget || f.chaseTarget.dyingTimer > 0 || f.chaseTarget.beingEaten) f.chaseTarget = null;
    }

    const now = performance.now() * 0.001;
    for (let i = brawls.length - 1; i >= 0; i--) {
      const br = brawls[i];
      br.timer -= rawDt;
      if (br.a.dyingTimer > 0 || br.b.dyingTimer > 0 || br.a.beingEaten || br.b.beingEaten) {
        br.a.inBrawl = false; br.b.inBrawl = false;
        if (br.scene) br.scene.remove(br.cloud.grp);
        brawls.splice(i, 1); continue;
      }
      const orbit = br.timer * 18;
      br.a.x = br.x + Math.cos(orbit) * 0.18; br.a.y = br.y + Math.sin(orbit * 1.3) * 0.12;
      br.b.x = br.x - Math.cos(orbit) * 0.18; br.b.y = br.y - Math.sin(orbit * 1.3) * 0.12;

      br.cloud.grp.position.set(br.x, br.y, br.z + 0.12);
      const popScale = Math.min(1, br.timer * 3.5) * (0.92 + Math.sin(now * 24) * 0.12);
      br.cloud.grp.scale.setScalar(popScale);
      br.cloud.grp.rotation.z = Math.sin(now * 16) * 0.25;
      for (const pf of br.cloud.puffs) {
        const s = 0.85 + Math.sin(now * 18 + pf.phase) * 0.28;
        pf.mesh.scale.setScalar(s);
        pf.mesh.position.set(pf.basePos.x + Math.cos(now * 14 + pf.phase) * 0.08, pf.basePos.y + Math.sin(now * 16 + pf.phase) * 0.08, pf.basePos.z);
      }
      for (const sp of br.cloud.sparks) {
        const sa = now * 9 + sp.phase, sr = 0.56 + Math.sin(now * 20 + sp.phase) * 0.12;
        sp.mesh.position.set(Math.cos(sa) * sr, Math.sin(sa) * sr * 0.72, 0.22);
        sp.mesh.rotation.y += rawDt * 12; sp.mesh.rotation.x += rawDt * 8;
      }

      const step = Math.floor((br.maxTimer - br.timer) * 3.5);
      if (step > br.sfxStep) { br.sfxStep = step; playSfx(step % 2 === 0 ? 'poke' : 'clack'); }

      if (br.timer <= 0) {
        br.a.inBrawl = false; br.b.inBrawl = false;
        if (br.scene) br.scene.remove(br.cloud.grp);
        const aWins = Math.random() < (br.a.temperament === 'predator' ? 0.72 : 0.5);
        const win = aWins ? br.a : br.b, lose = aWins ? br.b : br.a;
        win.mood = 'happy'; win.moodT = 1.6; win.vida.stress = Math.max(0, win.vida.stress - 10);
        lose.mood = 'shock'; lose.moodT = 2.0; lose.squash = 0.76; lose.vida.stress = Math.min(100, lose.vida.stress + 20);
        const dir = lose.x >= win.x ? 1 : -1;
        lose.vx = dir * 2.8; lose.vy = lose.isBottomWalker ? 0 : 1.1; lose.vz = -0.7;
        lose.hidingTimer = 2.5; lose.hideCooldown = 9.0; lose.hideTarget = pickHideSpot(lose, bootProp);
        brawls.splice(i, 1);
      }
    }

    for (let i = 0; i < fishes.length; i++) {
      const f = fishes[i];
      if (f.dyingTimer > 0 || f.beingEaten || f.inBrawl || f.sleeping || f.swallowingPrey || f.isWallCrawler) continue;
      for (let j = i + 1; j < fishes.length; j++) {
        const o = fishes[j];
        if (o.dyingTimer > 0 || o.beingEaten || o.inBrawl || o.sleeping || o.swallowingPrey || o.isWallCrawler) continue;
        const dist = Math.hypot(o.x - f.x, o.y - f.y, o.z - f.z);

        if (dist < 1.85) {
          const fThreat = f.huntingTarget || f.clackTimer > 0 || f.temperament === 'predator';
          const oThreat = o.huntingTarget || o.clackTimer > 0 || o.temperament === 'predator';
          if (fThreat && o.temperament === 'nervous' && o.hidingTimer <= 0 && o.hideCooldown <= 0) {
            o.mood = 'shock'; o.moodT = 1.8; o.nervousTimer = 1.4; o.hidingTimer = 2.8; o.hideCooldown = 9.0; o.hideTarget = pickHideSpot(o, bootProp);
          } else if (oThreat && f.temperament === 'nervous' && f.hidingTimer <= 0 && f.hideCooldown <= 0) {
            f.mood = 'shock'; f.moodT = 1.8; f.nervousTimer = 1.4; f.hidingTimer = 2.8; f.hideCooldown = 9.0; f.hideTarget = pickHideSpot(f, bootProp);
          }
          if ((fThreat && o.kind === 'tortuga') || (oThreat && f.kind === 'tortuga')) {
            const tur = o.kind === 'tortuga' ? o : f;
            if (tur.hideTimer <= 0) tur.hideTimer = 2.0;
          }
        }

        if (dist < 1.05 && f.brawlCooldown <= 0 && o.brawlCooldown <= 0 && f.vida.stage !== 'fry' && o.vida.stage !== 'fry') {
          const fAgg = f.temperament === 'territorial' || f.temperament === 'predator';
          const oAgg = o.temperament === 'territorial' || o.temperament === 'predator';
          const cranky = f.vida.hunger > 55 || o.vida.hunger > 55 || f.vida.stress > 45 || isNight;
          if (fAgg && oAgg && cranky && Math.random() < dt * 0.40) { startBrawl(f, o, playSfx, scene); break; }
        }

        if (dist < 1.9 && !f.chaseTarget && f.brawlCooldown <= 2 && f.temperament === 'territorial' && o.temperament !== 'predator' && o.hidingTimer <= 0 && o.hideCooldown <= 0) {
          if ((isNight || f.vida.hunger > 60 || f.vida.stress > 40) && Math.random() < dt * 0.14) {
            f.chaseTarget = o; f.chaseTimer = 2.4; f.mood = 'mad'; f.moodT = 2.0;
            if (f.rig.bigClaw) f.clackTimer = 1.0;
            o.mood = 'shock'; o.moodT = 2.0; o.hidingTimer = 2.5; o.hideCooldown = 9.0; o.hideTarget = pickHideSpot(o, bootProp);
          }
        }
      }
    }
  }

  function clearBrawls() {
    for (const br of brawls) { br.a.inBrawl = false; br.b.inBrawl = false; if (br.scene) br.scene.remove(br.cloud.grp); }
    brawls.length = 0;
  }

  Pecera.Ecosistema = { getTemperament, update, clearBrawls };
})();