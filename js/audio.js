window.Pecera = window.Pecera || {};

(function() {
  let ctx = null;
  let compressor = null;
  let masterGain = null;
  let sfxGain = null;
  let musicGain = null;
  let rockBus = null;
  let metalBus = null;
  let ambientNode = null;
  let ambientGain = null;

  let sfxEnabled = true;
  let musicMode = 'none';
  let stepIndex = 0;
  let stepAccum = 0;
  let beatPulse = 0;

  const MODES = {
    none:    { bpm: 0,   intensity: 0.0,  speedMult: 1.0,  subdiv: 4 },
    ambient: { bpm: 68,  intensity: 0.25, speedMult: 0.55, subdiv: 2 },
    rock:    { bpm: 118, intensity: 0.65, speedMult: 1.28, subdiv: 4 },
    electro: { bpm: 128, intensity: 0.88, speedMult: 1.58, subdiv: 4 },
    metal:   { bpm: 148, intensity: 1.00, speedMult: 1.85, subdiv: 4 }
  };

  function makeDistortionCurve(drive, asym = 1.0) {
    const n = 2048;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      curve[i] = x >= 0 ? Math.tanh(x * drive) : Math.tanh(x * drive * asym);
    }
    return curve;
  }

  function createGuitarBus(drive, asym, cabFreq, midFreq, midDb, vol) {
    const shaper = ctx.createWaveShaper();
    shaper.curve = makeDistortionCurve(drive, asym);
    shaper.oversample = '2x';

    const midEq = ctx.createBiquadFilter();
    midEq.type = 'peaking';
    midEq.frequency.value = midFreq;
    midEq.Q.value = 1.1;
    midEq.gain.value = midDb;

    const cab = ctx.createBiquadFilter();
    cab.type = 'lowpass';
    cab.frequency.value = cabFreq;
    cab.Q.value = 0.7;

    const busGain = ctx.createGain();
    busGain.gain.value = vol;

    shaper.connect(midEq);
    midEq.connect(cab);
    cab.connect(busGain);
    busGain.connect(musicGain);
    return shaper;
  }

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return true;
    }
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC();

      compressor = ctx.createDynamicsCompressor();
      compressor.threshold.value = -14;
      compressor.knee.value = 12;
      compressor.ratio.value = 6;
      compressor.attack.value = 0.004;
      compressor.release.value = 0.14;
      compressor.connect(ctx.destination);

      masterGain = ctx.createGain();
      masterGain.gain.value = 0.88;
      masterGain.connect(compressor);

      sfxGain = ctx.createGain();
      sfxGain.gain.value = sfxEnabled ? 0.9 : 0;
      sfxGain.connect(masterGain);

      musicGain = ctx.createGain();
      musicGain.gain.value = 0.52;
      musicGain.connect(masterGain);

      // Cadena de ampli para Rock (overdrive calido) y Heavy Metal (alta ganancia)
      rockBus = createGuitarBus(3.8, 0.96, 3300, 950, 3.2, 0.42);
      metalBus = createGuitarBus(10.5, 0.88, 2550, 720, -4.2, 0.40);

      startWaterAmbience();
      return true;
    } catch {
      return false;
    }
  }

  function startWaterAmbience() {
    if (!ctx || ambientNode) return;
    const bufSize = ctx.sampleRate * 2;
    const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
    const data = buf.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < bufSize; i++) {
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.02 * white) / 1.02;
      data[i] = lastOut * 2.2;
    }
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.loop = true;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 340;

    ambientGain = ctx.createGain();
    ambientGain.gain.value = sfxEnabled ? 0.14 : 0;

    src.connect(filter);
    filter.connect(ambientGain);
    ambientGain.connect(masterGain);
    src.start();
    ambientNode = src;
  }

  function tone(freqStart, freqEnd, dur, type = 'sine', vol = 0.25, dest = null, delay = 0, attack = 0.01) {
    if (!ensureContext()) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(25, freqStart), now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(25, freqEnd), now + dur);
    }
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + Math.min(attack, dur * 0.45));
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(g);
    g.connect(dest || sfxGain);
    osc.start(now);
    osc.stop(now + dur + 0.03);
  }

  function noiseBurst(dur, filterFreq, q, vol, dest = null, delay = 0, filterType = 'bandpass') {
    if (!ensureContext()) return;
    const now = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buf;
    const flt = ctx.createBiquadFilter();
    flt.type = filterType;
    flt.frequency.value = filterFreq;
    flt.Q.value = q;

    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(flt);
    flt.connect(g);
    g.connect(dest || sfxGain);
    src.start(now);
  }

  // --- Sintesis de bateria e instrumentos musicales ---

  function playKick(style = 'rock') {
    if (!ctx) return;
    if (style === 'metal') {
      // Bombo seco con click de pedal para doble bombo limpio
      tone(175, 46, 0.085, 'sine', 0.42, musicGain, 0, 0.003);
      noiseBurst(0.018, 3600, 1.4, 0.22, musicGain, 0, 'bandpass');
    } else if (style === 'electro') {
      tone(155, 38, 0.16, 'sine', 0.50, musicGain, 0, 0.003);
      tone(280, 60, 0.035, 'triangle', 0.18, musicGain, 0, 0.002);
    } else {
      tone(135, 42, 0.13, 'sine', 0.44, musicGain, 0, 0.004);
      noiseBurst(0.02, 2200, 1.0, 0.12, musicGain, 0, 'bandpass');
    }
  }

  function playSnare(style = 'rock') {
    if (!ctx) return;
    if (style === 'metal') {
      tone(210, 115, 0.09, 'triangle', 0.26, musicGain, 0, 0.002);
      noiseBurst(0.14, 2400, 0.9, 0.30, musicGain, 0, 'highpass');
    } else if (style === 'electro') {
      noiseBurst(0.11, 1800, 1.1, 0.24, musicGain, 0, 'bandpass');
      noiseBurst(0.08, 3200, 1.3, 0.16, musicGain, 0.014, 'highpass');
    } else {
      tone(185, 110, 0.10, 'triangle', 0.24, musicGain, 0, 0.002);
      noiseBurst(0.13, 1900, 0.9, 0.24, musicGain, 0, 'highpass');
    }
  }

  function playHat(open = false, vol = 0.10) {
    noiseBurst(open ? 0.20 : 0.038, 7200, 0.8, vol, musicGain, 0, 'highpass');
  }

  function playCrash(vol = 0.18) {
    noiseBurst(0.55, 5200, 0.6, vol, musicGain, 0, 'highpass');
  }

  function playPowerChord(rootFreq, dur, vol, bus, palmMute = false, withOctave = false) {
    if (!ctx || !bus) return;
    const now = ctx.currentTime;
    const noteFilter = ctx.createBiquadFilter();
    noteFilter.type = 'lowpass';
    noteFilter.Q.value = palmMute ? 1.8 : 0.7;

    const noteGain = ctx.createGain();
    const actualDur = palmMute ? Math.min(dur, 0.10) : dur;

    noteFilter.frequency.setValueAtTime(palmMute ? 520 : 3400, now);
    if (palmMute) {
      noteFilter.frequency.exponentialRampToValueAtTime(190, now + actualDur);
    }

    noteGain.gain.setValueAtTime(0.0001, now);
    noteGain.gain.linearRampToValueAtTime(vol, now + 0.006);
    noteGain.gain.exponentialRampToValueAtTime(0.0001, now + actualDur);

    noteFilter.connect(noteGain);
    noteGain.connect(bus);

    const ratios = withOctave ? [1, 1.4983, 2.0] : [1, 1.4983];
    ratios.forEach((ratio, idx) => {
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sawtooth';
      // Ligera desafinacion entre cuerdas para cuerpo de guitarra
      const detune = idx === 0 ? 0 : (idx === 1 ? 3 : -4);
      osc.frequency.setValueAtTime(rootFreq * ratio, now);
      osc.detune.setValueAtTime(detune, now);
      g.gain.value = idx === 2 ? 0.45 : 0.85;
      osc.connect(g);
      g.connect(noteFilter);
      osc.start(now);
      osc.stop(now + actualDur + 0.03);
    });
  }

  function playRockBass(freq, dur, vol = 0.24) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    flt.type = 'lowpass';
    flt.frequency.setValueAtTime(620, now);
    flt.frequency.exponentialRampToValueAtTime(220, now + dur);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(flt);
    flt.connect(g);
    g.connect(musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playAcidBass(freq, dur, vol = 0.24) {
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const flt = ctx.createBiquadFilter();
    const g = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, now);

    flt.type = 'lowpass';
    flt.Q.value = 5.5;
    flt.frequency.setValueAtTime(1650, now);
    flt.frequency.exponentialRampToValueAtTime(170, now + dur);

    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(vol, now + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    osc.connect(flt);
    flt.connect(g);
    g.connect(musicGain);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function playSfx(name) {
    if (!sfxEnabled) return;
    if (!ensureContext()) return;
    switch (name) {
      case 'dropFood':
        tone(520, 260, 0.10, 'sine', 0.16);
        tone(340, 620, 0.08, 'sine', 0.12, null, 0.06);
        break;
      case 'eat':
        tone(220, 440, 0.08, 'triangle', 0.24);
        tone(480, 760, 0.11, 'sine', 0.22, null, 0.07);
        break;
      case 'pet':
        tone(523, 523, 0.18, 'sine', 0.14);
        tone(659, 659, 0.22, 'sine', 0.14, null, 0.07);
        tone(784, 880, 0.26, 'sine', 0.12, null, 0.14);
        break;
      case 'poke':
        tone(460, 140, 0.18, 'sawtooth', 0.18);
        tone(180, 560, 0.14, 'square', 0.09, null, 0.05);
        break;
      case 'bubble':
        tone(380 + Math.random() * 140, 820 + Math.random() * 200, 0.07, 'sine', 0.09);
        break;
      case 'yawn':
        tone(310, 165, 0.65, 'sine', 0.12);
        break;
      case 'boot':
        tone(140, 68, 0.16, 'triangle', 0.28);
        tone(420, 840, 0.09, 'sine', 0.14, null, 0.05);
        break;
      case 'smoke':
        noiseBurst(0.24, 900, 1.5, 0.14);
        tone(350, 680, 0.09, 'sine', 0.12, null, 0.14);
        break;
      case 'inflate':
        tone(150, 440, 0.55, 'triangle', 0.18);
        break;
      case 'burp':
        tone(135, 72, 0.28, 'sawtooth', 0.20);
        tone(240, 460, 0.10, 'sine', 0.16, null, 0.18);
        break;
      case 'nervous':
        for (let i = 0; i < 4; i++) tone(740 + (i % 2) * 160, 680, 0.05, 'triangle', 0.14, null, i * 0.06);
        break;
      case 'clack':
        noiseBurst(0.04, 1900, 3.0, 0.32);
        tone(620, 210, 0.05, 'square', 0.16);
        noiseBurst(0.04, 2100, 3.0, 0.30, null, 0.11);
        tone(660, 220, 0.05, 'square', 0.16, null, 0.11);
        break;
      case 'hatch':
        tone(420, 640, 0.08, 'triangle', 0.20);
        tone(680, 1040, 0.14, 'sine', 0.22, null, 0.07);
        break;
      case 'rip':
        tone(392, 330, 0.25, 'sine', 0.16);
        tone(330, 262, 0.35, 'sine', 0.15, null, 0.22);
        tone(262, 196, 0.55, 'sine', 0.14, null, 0.50);
        break;
    }
  }

  function triggerMusicStep(step) {
    if (!ctx || musicMode === 'none') return;
    const cfg = MODES[musicMode];
    if (step % cfg.subdiv === 0) beatPulse = 1.0;

    if (musicMode === 'ambient') {
      const chords = [
        [261.63, 329.63, 392.00, 493.88], // Cmaj7
        [220.00, 261.63, 329.63, 392.00], // Am7
        [174.61, 220.00, 261.63, 329.63], // Fmaj7
        [196.00, 261.63, 293.66, 392.00]  // Gsus4
      ];
      if (step % 8 === 0) {
        const ch = chords[Math.floor(step / 8) % chords.length];
        ch.forEach(freq => {
          tone(freq, freq * 1.003, 3.2, 'sine', 0.075, musicGain, 0, 0.45);
          tone(freq * 0.5, freq * 0.5, 3.2, 'triangle', 0.035, musicGain, 0, 0.55);
        });
      }
      if (step % 8 === 3 || step % 8 === 6) {
        const chimes = [523.25, 659.25, 783.99, 587.33];
        const note = chimes[(step + Math.floor(step / 8)) % chimes.length];
        tone(note, note, 1.1, 'sine', 0.045, musicGain, 0, 0.03);
      }
      return;
    }

    const s16 = step % 16;
    const bar = Math.floor(step / 16) % 4;

    if (musicMode === 'rock') {
      // Progresion clasica: A5 - G5 - F5 - E5/G5
      const barRoots = [110.0, 98.0, 87.31, 82.41]; // A2, G2, F2, E2
      let root = barRoots[bar];
      if (bar === 3 && s16 >= 8) root = 98.0; // subida a G2

      // Bateria de rock
      if (s16 === 0 && bar === 0) playCrash(0.16);
      if (s16 === 0 || s16 === 6 || s16 === 8 || (bar === 3 && s16 === 14)) playKick('rock');
      if (s16 === 4 || s16 === 12) playSnare('rock');
      if (s16 % 2 === 0) playHat(s16 === 14, s16 % 4 === 0 ? 0.11 : 0.065);

      // Guitarra ritmica con overdrive (hits abiertos + chugs apagados)
      if (s16 === 0 || s16 === 6 || s16 === 12) {
        playPowerChord(root, 0.28, 0.50, rockBus, false, true);
      } else if (s16 === 3 || s16 === 8 || s16 === 10 || s16 === 14) {
        playPowerChord(root, 0.11, 0.36, rockBus, true, false);
      }

      // Bajo electrico siguiendo el groove
      if (s16 === 0 || s16 === 3 || s16 === 6 || s16 === 8 || s16 === 10 || s16 === 12 || s16 === 14) {
        playRockBass(root * 0.5, 0.16, 0.24);
      }

      // Licks pentatonicos sutiles en compases 2 y 4
      if ((bar === 1 || bar === 3) && (s16 === 8 || s16 === 10 || s16 === 12 || s16 === 14)) {
        const lick = bar === 1 ? [440, 523.25, 587.33, 659.25] : [659.25, 587.33, 523.25, 440];
        const note = lick[Math.floor((s16 - 8) / 2)];
        tone(note, note, 0.18, 'sawtooth', 0.12, rockBus, 0, 0.008);
      }
    } else if (musicMode === 'electro') {
      const bassNotes = [55.0, 65.41, 73.42, 61.74]; // A1, C2, D2, B1
      const arpScale = [220, 261.63, 329.63, 440, 392.0, 329.63, 523.25, 440];
      const root = bassNotes[bar];

      // Four-on-the-floor + clap + offbeat open hat
      if (s16 % 4 === 0) playKick('electro');
      if (s16 === 4 || s16 === 12) playSnare('electro');
      if (s16 % 4 === 2) playHat(true, 0.11);
      else if (s16 % 2 === 1) playHat(false, 0.04);

      // Bajo acido bombeado a contratiempo (efecto sidechain)
      if (s16 % 4 === 2 || s16 % 4 === 3) {
        const octaveJump = s16 % 4 === 3 ? 2 : 1;
        playAcidBass(root * octaveJump, 0.14, s16 % 4 === 2 ? 0.26 : 0.16);
      }

      // Arpegio synth
      if (s16 % 2 === 0) {
        const arp = arpScale[(s16 / 2 + bar * 2) % arpScale.length];
        tone(arp, arp * 1.003, 0.13, 'sawtooth', 0.085, musicGain, 0, 0.005);
        tone(arp * 0.5, arp * 0.5, 0.12, 'square', 0.04, musicGain, 0, 0.005);
      }
    } else if (musicMode === 'metal') {
      // Riff thrash/heavy en Mi Frigio (E2 = 82.41, F2 = 87.31, G2 = 98.0, A2 = 110.0, Bb2 = 116.54)
      const E2 = 82.41;
      const accentChords = [E2, 98.0, 87.31, 116.54]; // E5, G5, F5, Bb5
      const turnaround = [116.54, 110.0, 98.0, 87.31]; // Bb5 -> A5 -> G5 -> F5

      // Doble bombo con galope + caja agresiva en 2 y 4
      if (s16 === 0 && (bar === 0 || bar === 2)) playCrash(0.20);
      const isDoubleKickFill = bar === 3 && s16 >= 12;
      if (isDoubleKickFill || s16 === 0 || s16 === 2 || s16 === 3 || s16 === 6 || s16 === 8 || s16 === 10 || s16 === 14) {
        playKick('metal');
      }
      if (s16 === 4 || s16 === 12) playSnare('metal');
      if (s16 % 2 === 0) playHat(false, 0.075);

      if (bar === 3) {
        // Compas 4: bajada pesada cromatica + chug intermedio
        if (s16 % 4 === 0) {
          const ch = turnaround[s16 / 4];
          playPowerChord(ch, 0.24, 0.55, metalBus, false, true);
          playRockBass(ch * 0.5, 0.22, 0.26);
        } else if (s16 % 2 === 0) {
          playPowerChord(E2, 0.08, 0.42, metalBus, true, false);
          playRockBass(E2 * 0.5, 0.08, 0.22);
        }
      } else {
        // Compases 1-3: Power chords acentuados + galope palm-mute en Mi grave
        if (s16 === 0) {
          playPowerChord(E2, 0.22, 0.56, metalBus, false, true);
          playRockBass(E2 * 0.5, 0.20, 0.26);
        } else if (s16 === 8) {
          const ch = accentChords[bar];
          playPowerChord(ch, 0.22, 0.56, metalBus, false, true);
          playRockBass(ch * 0.5, 0.20, 0.26);
        } else if (s16 === 12 && bar === 2) {
          playPowerChord(98.0, 0.20, 0.52, metalBus, false, true);
          playRockBass(49.0, 0.18, 0.25);
        } else if (s16 === 2 || s16 === 3 || s16 === 4 || s16 === 6 || s16 === 7 || s16 === 10 || s16 === 11 || s16 === 14 || s16 === 15) {
          playPowerChord(E2, 0.075, 0.44, metalBus, true, false);
          playRockBass(E2 * 0.5, 0.075, 0.22);
        }
      }
    }
  }

  function update(dt) {
    beatPulse = Math.max(0, beatPulse - dt * 4.5);
    const cfg = MODES[musicMode] || MODES.none;
    if (cfg.bpm > 0 && ctx) {
      stepAccum += dt * ((cfg.bpm / 60) * cfg.subdiv);
      while (stepAccum >= 1) {
        stepAccum -= 1;
        triggerMusicStep(stepIndex++);
      }
    }
  }

  function toggleSfx() {
    ensureContext();
    sfxEnabled = !sfxEnabled;
    if (sfxGain && ctx) sfxGain.gain.setTargetAtTime(sfxEnabled ? 0.9 : 0, ctx.currentTime, 0.04);
    if (ambientGain && ctx) ambientGain.gain.setTargetAtTime(sfxEnabled ? 0.14 : 0, ctx.currentTime, 0.08);
    if (sfxEnabled) playSfx('bubble');
    return sfxEnabled;
  }

  function setMusicMode(mode) {
    ensureContext();
    musicMode = MODES[mode] ? mode : 'none';
    stepIndex = 0;
    stepAccum = 0;
    beatPulse = 0;
  }

  function getMusicState() {
    const cfg = MODES[musicMode] || MODES.none;
    return { mode: musicMode, bpm: cfg.bpm, intensity: cfg.intensity, speedMult: cfg.speedMult, beatPulse };
  }

  Pecera.Audio = {
    unlock: ensureContext,
    isSfxEnabled: () => sfxEnabled,
    toggleSfx,
    setMusicMode,
    getMusicState,
    playSfx,
    update
  };
})();