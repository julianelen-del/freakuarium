window.Pecera = window.Pecera || {};

(function() {
  const SAVE_KEY = 'pecera_mutante_save_v1';

  function serializeFish(f) {
    return {
      name: f.name, kind: f.kind, genome: f.genome, vida: f.vida,
      passport: f.passport, brain: f.brain, sizeGene: f.sizeGene || 1.0,
      x: f.x, y: f.y, z: f.z, vx: f.vx, sadDefault: f.sadDefault
    };
  }

  function saveNow(api) {
    if (!api) return false;
    try {
      const payload = {
        v: 1,
        day: Pecera.Tiempo.state.day,
        hour: Pecera.Tiempo.state.hour,
        climate: { mode: Pecera.Vida.climate.mode, temp: Pecera.Vida.climate.temp, salt: Pecera.Vida.climate.salt },
        unlocked: Array.from(Pecera.ADN.unlockedSpecies),
        graveyard: Pecera.Vida.graveyard,
        activeTank: api.getActiveTank(),
        customProps: api.getCustomProps(),
        customTanks: api.getCustomTanks(),
        fishes: api.getFishes().filter(f => f.dyingTimer <= 0 && !f.beingEaten).map(serializeFish),
        eggs: api.getEggs().map(eg => ({
          genome: eg.genome, name: eg.name, generation: eg.generation,
          parents: eg.parents, grandparents: eg.grandparents, timer: eg.timer,
          x: eg.mesh.position.x, y: eg.mesh.position.y, z: eg.mesh.position.z
        }))
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
      return true;
    } catch { return false; }
  }

  function loadNow() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch { return null; }
  }

  function resetSave() {
    try { localStorage.removeItem(SAVE_KEY); } catch {}
    location.reload();
  }

  function exportFishPayload(f, senderMsg, senderName) {
    const data = serializeFish(f);
    data.passport = Object.assign({}, data.passport, {
      pendingMessage: (senderMsg || '').trim() || null,
      senderName: senderName || data.passport.creator || 'Viajero'
    });
    return { tipo: 'pecera_mutante_pez', v: 1, pez: data };
  }

  function encodeFishCode(payload) {
    const json = JSON.stringify(payload);
    return 'PM3D:' + btoa(unescape(encodeURIComponent(json)));
  }

  function parseFishImport(text) {
    const trimmed = (text || '').trim();
    if (!trimmed) return null;
    try {
      const jsonStr = trimmed.startsWith('PM3D:')
        ? decodeURIComponent(escape(atob(trimmed.slice(5))))
        : trimmed;
      const obj = JSON.parse(jsonStr);
      if (obj && obj.tipo === 'pecera_mutante_pez' && obj.pez && obj.pez.genome) return obj.pez;
      if (obj && obj.genome && obj.name) return obj;
      return null;
    } catch { return null; }
  }

  Pecera.Guardado = { saveNow, loadNow, resetSave, exportFishPayload, encodeFishCode, parseFishImport };
})();