window.Pecera = window.Pecera || {};

(function() {
  const BASE_TRUST = { pucho: -0.08, blob: 0.22, nerdo: -0.32, pinzas: -0.18, tortuga: 0.14, depredador: 0.05 };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

  function ensureBrain(f) {
    if (f.brain && f.brain.weights && typeof f.brain.weights.bootAffinity === 'number') return f.brain;
    const k = (f.genome && f.genome.bodyKind) || f.kind || 'pucho';
    const brain = {
      weights: {
        cursorTrust: clamp((BASE_TRUST[k] || 0) + (Math.random() - 0.5) * 0.16, -0.9, 0.9),
        wormPref: 0.06 + (Math.random() - 0.5) * 0.24,
        flakePref: 0.06 + (Math.random() - 0.5) * 0.24,
        bootAffinity: k === 'nerdo' ? 0.45 : 0.0
      },
      cursorAlert: 0
    };
    f.brain = brain;
    if (f.passport) f.passport.brain = brain;
    return brain;
  }

  function reinforce(f, stimulus, reward, memoryNote) {
    const b = ensureBrain(f), w = b.weights, lr = 0.24;
    const map = { cursor: 'cursorTrust', worm: 'wormPref', flake: 'flakePref', boot: 'bootAffinity' };
    const key = map[stimulus];
    if (key) w[key] = clamp(w[key] + lr * reward * (1 - Math.sign(reward) * w[key] * 0.35), -1.0, 1.0);
    if (memoryNote && f.passport && Array.isArray(f.passport.memories)) {
      f.passport.memories.unshift(memoryNote);
      if (f.passport.memories.length > 10) f.passport.memories.pop();
    }
  }

  function scoreFood(f, foodType) {
    const w = ensureBrain(f).weights;
    const pref = foodType === 'flake' ? w.flakePref : w.wormPref;
    return clamp(1.0 + pref * 0.75 * (f.vida.hunger > 78 ? 0.35 : 1.0), 0.35, 1.85);
  }

  function computeSteer(f, p, dt) {
    const b = ensureBrain(f), w = b.weights;
    const stress = f.vida.stress / 100, pleasure = f.vida.pleasure / 100;

    if (p.cursorActive && !f.sleeping) {
      const dx = f.x - p.cursorX, dy = f.y - p.cursorY, d = Math.hypot(dx, dy) || 0.01;
      if (d < 2.2) {
        const fear = Math.max(0, Math.tanh((-w.cursorTrust - 0.14 + stress * 0.40) * 2.1));
        const love = Math.max(0, Math.tanh((w.cursorTrust - 0.22 + pleasure * 0.20) * 1.9));
        if (fear > 0.28) {
          b.cursorAlert = Math.min(1, b.cursorAlert + dt * 3);
          const sp = 1.6 + fear * 1.8;
          return { drive: 'fleeCursor', vx: (dx / d) * sp, vy: f.isBottomWalker ? 0 : (dy / d) * sp, vz: 0.35 };
        }
        if (love > 0.30 && d > 0.55) {
          const sp = 0.8 + love * 1.1;
          return { drive: 'seekCursor', vx: (-dx / d) * sp, vy: f.isBottomWalker ? 0 : (-dy / d) * sp, vz: 0.25 };
        }
      }
    }
    b.cursorAlert = Math.max(0, b.cursorAlert - dt * 1.5);

    // Refugio seguro por encima y detras del radio solido de la bota para evitar trabas
    if (p.bootEnabled && !f.sleeping && !f.isBottomWalker && (f.mood === 'shock' || f.vida.stress > 68)) {
      const sway = Math.sin(performance.now() * 0.0014 + (f.phase || 0)) * 0.48;
      const bx = (p.bootX + sway) - f.x;
      const by = (p.bootY + 1.12) - f.y;
      const bz = Math.max(-1.02, p.bootZ - 1.02) - f.z;
      const dist = Math.hypot(bx, by, bz) || 1;
      if (dist > 0.55) {
        return { drive: 'seekBoot', vx: (bx / dist) * 1.5, vy: (by / dist) * 1.5, vz: (bz / dist) * 1.5 };
      }
    }
    return null;
  }

  Pecera.Cerebro = { ensureBrain, reinforce, scoreFood, computeSteer };
})();