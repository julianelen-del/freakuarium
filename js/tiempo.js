window.Pecera = window.Pecera || {};

(function() {
  const state = {
    day: 1,
    hour: 10.5,        // Arranca 10:30 AM
    hoursPerSec: 0.20  // ~2 minutos reales = 24 horas del acuario
  };

  function lerpColor(hexA, hexB, t) {
    const a = new THREE.Color(hexA);
    const b = new THREE.Color(hexB);
    return a.lerp(b, Math.max(0, Math.min(1, t)));
  }

  function lerpNum(a, b, t) {
    return a + (b - a) * Math.max(0, Math.min(1, t));
  }

  function getPhase() {
    const h = state.hour;
    if (h >= 6 && h < 8) return 'dawn';
    if (h >= 8 && h < 17.5) return 'day';
    if (h >= 17.5 && h < 20.5) return 'sunset';
    return 'night';
  }

  // Devuelve colores e intensidades suaves según la hora actual
  function getAtmosphere() {
    const h = state.hour;
    const keyframes = [
      { h: 0,    amb: 0x3b4d7a, ambI: 0.56, dir: 0x6b8cff, dirI: 0.42, fog: 0x1b2640, bgBright: 0.46, bgHue: 18,  nightAmt: 1.0 },
      { h: 5.5,  amb: 0x455885, ambI: 0.58, dir: 0x7a96ff, dirI: 0.45, fog: 0x202d4a, bgBright: 0.50, bgHue: 15,  nightAmt: 0.9 },
      { h: 7.2,  amb: 0xe6baa8, ambI: 0.78, dir: 0xffb88c, dirI: 0.80, fog: 0x6b7075, bgBright: 0.85, bgHue: -6,  nightAmt: 0.25 },
      { h: 9.5,  amb: 0xdff5ec, ambI: 0.86, dir: 0xfff4d4, dirI: 0.92, fog: 0x568278, bgBright: 1.00, bgHue: 0,   nightAmt: 0.0 },
      { h: 16.5, amb: 0xdff5ec, ambI: 0.85, dir: 0xfff0c8, dirI: 0.90, fog: 0x568278, bgBright: 1.00, bgHue: 0,   nightAmt: 0.0 },
      { h: 18.8, amb: 0xd99bb0, ambI: 0.74, dir: 0xff9159, dirI: 0.78, fog: 0x695466, bgBright: 0.76, bgHue: -14, nightAmt: 0.35 },
      { h: 20.8, amb: 0x4a5b88, ambI: 0.60, dir: 0x7392ff, dirI: 0.46, fog: 0x212f4d, bgBright: 0.50, bgHue: 16,  nightAmt: 0.92 },
      { h: 24.0, amb: 0x3b4d7a, ambI: 0.56, dir: 0x6b8cff, dirI: 0.42, fog: 0x1b2640, bgBright: 0.46, bgHue: 18,  nightAmt: 1.0 }
    ];

    let a = keyframes[0], b = keyframes[keyframes.length - 1];
    for (let i = 0; i < keyframes.length - 1; i++) {
      if (h >= keyframes[i].h && h <= keyframes[i + 1].h) {
        a = keyframes[i]; b = keyframes[i + 1]; break;
      }
    }
    const span = (b.h - a.h) || 1;
    const t = (h - a.h) / span;

    return {
      ambientColor: lerpColor(a.amb, b.amb, t),
      ambientInt: lerpNum(a.ambI, b.ambI, t),
      dirColor: lerpColor(a.dir, b.dir, t),
      dirInt: lerpNum(a.dirI, b.dirI, t),
      fogColor: lerpColor(a.fog, b.fog, t),
      bgBright: lerpNum(a.bgBright, b.bgBright, t),
      bgHue: lerpNum(a.bgHue, b.bgHue, t),
      nightAmt: lerpNum(a.nightAmt, b.nightAmt, t)
    };
  }

  function formatClock() {
    const hh = Math.floor(state.hour);
    const mm = Math.floor((state.hour - hh) * 60);
    const p = getPhase();
    const icon = p === 'night' ? '🌙' : (p === 'sunset' ? '🌅' : (p === 'dawn' ? '🌤️' : '☀️'));
    return {
      icon,
      day: state.day,
      hhStr: String(hh).padStart(2, '0'),
      mmStr: String(mm).padStart(2, '0'),
      phase: p
    };
  }

  function update(dt) {
    state.hour += dt * state.hoursPerSec;
    if (state.hour >= 24) {
      state.hour -= 24;
      state.day += 1;
    }
  }

  // Clic en el reloj para saltar entre Día -> Atardecer -> Noche -> Mañana
  function skipNextPhase() {
    const h = state.hour;
    if (h >= 7 && h < 17.5) state.hour = 18.6;       // Atardecer
    else if (h >= 17.5 && h < 20.5) state.hour = 22.0; // Noche
    else {
      if (h >= 20.5) state.day += 1;
      state.hour = 10.0; // Mañana siguiente
    }
  }

  Pecera.Tiempo = { state, getPhase, getAtmosphere, formatClock, update, skipNextPhase };
})();