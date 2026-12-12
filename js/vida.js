window.Pecera = window.Pecera || {};

(function() {
  const SPECIES_LIFESPAN = {
    nerdo: 340, blob: 420, pucho: 500, depredador: 480, pinzas: 620, tortuga: 1120,
    estrella: 480, caracol: 400, medusa: 420, linterna: 520, foca: 640,
    cocodrilo: 780, ballena: 980, pulpo: 560, ciclope: 460, rey: 820
  };

  const HEALTHY_POPULATION = 10;
  const MAX_POPULATION = 14;
  const graveyard = [];
  const climate = { mode: 'auto', temp: 24, salt: 45 };

  function cycleClimate() {
    const order = ['auto', 'cold', 'warm', 'salty'];
    climate.mode = order[(order.indexOf(climate.mode) + 1) % order.length];
    return climate.mode;
  }

  function updateClimate(dt, hour) {
    let targetTemp = 24 + Math.sin(((hour - 6) / 24) * Math.PI * 2) * 1.8, targetSalt = 45;
    if (climate.mode === 'cold') targetTemp = 15;
    else if (climate.mode === 'warm') targetTemp = 32;
    else if (climate.mode === 'salty') targetSalt = 86;
    climate.temp += (targetTemp - climate.temp) * Math.min(1, dt * 0.65);
    climate.salt += (targetSalt - climate.salt) * Math.min(1, dt * 0.65);
  }

  function getWaterEffects(popCount) {
    const overRatio = Math.max(0, (popCount - HEALTHY_POPULATION) / (MAX_POPULATION - HEALTHY_POPULATION));
    const coldAmt = Math.max(0, (20 - climate.temp) / 6), warmAmt = Math.max(0, (climate.temp - 28) / 5), saltAmt = Math.max(0, (climate.salt - 62) / 28);
    return { isOvercrowded: popCount > HEALTHY_POPULATION, overRatio, coldAmt, warmAmt, saltAmt, speedMult: Math.max(0.68, 1 - coldAmt * 0.28 + warmAmt * 0.14 - overRatio * 0.15) };
  }

  function createVitalState(kind, customLifespan) {
    const base = SPECIES_LIFESPAN[kind] || 480;
    const lifespan = customLifespan || Math.round(base * (0.90 + Math.random() * 0.22));
    return {
      age: 0, lifespan, stage: 'fry', hunger: 18, energy: 92, stress: 6, pleasure: 45,
      libido: 0, breedCooldown: 12, starveTimer: 0, sickness: 0, sickTimer: 0,
      coughWait: 4 + Math.random() * 6, stats: { eaten: 0, pets: 0, pokes: 0, talents: 0, babies: 0 }
    };
  }

  // Crecimiento continuo y orgánico sin saltos bruscos
  function getStageScale(v) {
    if (!v || typeof v === 'string') return v === 'fry' ? 0.48 : v === 'juvenile' ? 0.74 : v === 'elder' ? 0.96 : 1.0;
    const pct = Math.max(0, Math.min(1, v.age / (v.lifespan || 480)));
    if (pct < 0.30) {
      const t = pct / 0.30;
      const smooth = t * t * (3 - 2 * t);
      return 0.44 + 0.56 * smooth;
    }
    if (pct > 0.85) return 1.0 - ((pct - 0.85) / 0.15) * 0.05;
    return 1.0;
  }

  function updateNeeds(f, dt, popCount) {
    const v = f.vida;
    v.age += dt; v.breedCooldown = Math.max(0, v.breedCooldown - dt);
    const pct = v.age / v.lifespan;
    v.stage = pct < 0.12 ? 'fry' : pct < 0.28 ? 'juvenile' : pct < 0.80 ? 'adult' : 'elder';

    const wx = getWaterEffects(popCount), crowdHunger = wx.isOvercrowded ? (1 + wx.overRatio * 0.75) : 1.0;
    const hungerRate = (f.sleeping ? 0.12 : (f.kind === 'tortuga' ? 0.18 : 0.30)) * crowdHunger;
    v.hunger = Math.min(100, v.hunger + dt * hungerRate);
    if (popCount <= 4 && v.hunger > 80) v.hunger = 80;

    v.energy = Math.max(0, Math.min(100, v.energy + dt * (f.sleeping ? 4.5 : -0.35)));
    v.stress = Math.max(0, Math.min(100, v.stress + dt * ((wx.coldAmt + wx.warmAmt + wx.saltAmt) * 0.45 - (f.sleeping ? 2.4 : 1.0))));
    v.pleasure = Math.max(0, v.pleasure - dt * 0.65);

    const sickGain = (wx.isOvercrowded ? (0.75 + wx.overRatio * 1.1) : 0) + (wx.coldAmt * 0.4 + wx.saltAmt * 0.35) + (v.hunger > 82 ? 0.45 : 0);
    if (sickGain > 0.2) v.sickness = Math.min(100, v.sickness + dt * sickGain);
    else v.sickness = Math.max(0, v.sickness - dt * 1.4);

    if (v.sickness > 32) {
      v.coughWait -= dt;
      if (v.coughWait <= 0) { v.coughWait = Math.max(2.2, 8.5 - (v.sickness / 100) * 5.5 + Math.random() * 2.5); f.coughTimer = 0.55; }
    }

    if (v.stage === 'adult' && v.breedCooldown <= 0 && v.hunger < 72 && v.stress < 50 && v.sickness < 45 && v.energy > 30) v.libido = Math.min(100, v.libido + dt * 7.5);
    else v.libido = Math.max(0, v.libido - dt * 3);

    v.starveTimer = v.hunger >= 99 ? v.starveTimer + dt : Math.max(0, v.starveTimer - dt * 2);
    v.sickTimer = v.sickness >= 98 ? v.sickTimer + dt : Math.max(0, v.sickTimer - dt * 2);

    if (pct >= 1.0) return 'oldAge';
    if (v.starveTimer >= 26) return 'starved';
    if (v.sickTimer >= 22) return 'sick';
    return null;
  }

  function getMoodSummary(f) {
    const t = Pecera.t, v = f.vida, stageTxt = t('stage_' + v.stage);
    let st = t('feelNormal');
    if (f.dyingTimer > 0) st = t('feelDying');
    else if (f.huntingTarget) st = t('feelHunting');
    else if (v.sickness > 42) st = t('feelSick');
    else if (f.sleeping) st = t('feelSleeping');
    else if (v.hunger > 70) st = t('feelHungry');
    else if (v.stress > 55) st = t('feelStressed');
    else if (v.libido > 70) st = t('feelLove');
    else if (v.pleasure > 65) st = t('feelHappy');
    else if (v.stage === 'elder') st = t('feelOld');
    return `${stageTxt} · ${st}`;
  }

  function generateEpitaph(f, cause) {
    const t = Pecera.t, st = f.vida.stats;
    if (cause === 'predator') return t('epiPredator');
    if (cause === 'sick') return t('epiSick');
    if (cause === 'starved') return t('epiStarved');
    if (st.pets >= 4 && st.pets >= st.pokes) return t('epiLoved', { n: st.pets });
    if (st.pokes >= 3) return t('epiPoked');
    if (st.babies >= 1) return t('epiParent', { n: st.babies });
    return t('epiDefault');
  }

  function registerDeath(f, cause, dayNumber) {
    graveyard.unshift({
      name: f.name, kind: f.kind, generation: f.passport.generation, creator: f.passport.creator,
      parents: f.passport.parents.slice(), daysLived: Math.max(0.1, f.vida.age / 120).toFixed(1),
      dayDied: dayNumber, epitaph: generateEpitaph(f, cause)
    });
  }

  Pecera.Vida = {
    HEALTHY_POPULATION, MAX_POPULATION, graveyard, climate,
    cycleClimate, updateClimate, getWaterEffects, createVitalState,
    getStageScale, updateNeeds, getMoodSummary, registerDeath
  };
})();