// audio.js — sonido procedural de «GAYFOLK: Pride City» (Web Audio API, sin archivos).
// Uso: const audio = createAudio(); audio.init() tras un gesto; audio.update(dt) cada frame.

// ---------- utilidades ----------
const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
function mulberry32(a) {
  return function () {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const CHORDS = {
  M: [0, 4, 7], m: [0, 3, 7], M7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], sus: [0, 5, 7],
};
const PENT_MAJ = [0, 2, 4, 7, 9];
const PENT_MIN = [0, 3, 5, 7, 10];
const BASS_SEMIS = { 0: 0, 8: 12, 5: 7, 7: 10, 4: 5 };

// ---------- pistas (emisoras y modos) ----------
// Patrones de 16 pasos: 'x' fuerte, 'o' suave, '.' silencio. Bajo: '0' raíz, '8' octava, '5' quinta, '7' séptima menor.
const TRACKS = {
  // --- emisoras ---
  disco: {
    bpm: 120, seed: 11, key: 69, pent: PENT_MIN, vol: 1,
    prog: [[57, 'm7'], [50, '7'], [55, 'M7'], [48, 'M7']],
    k: 'x...x...x...x...', c: '....x.......x...', h: 'o.o.o.o.o.o.o.o.', o: '..x...x...x...x.',
    bass: { pat: '0.8.0.8.0.8.0.85', wave: 'sawtooth', vol: 0.3, cut: 700, len: 0.9 },
    chords: { mode: 'stab', pat: '..x..x....x..x..', wave: 'sawtooth', vol: 0.075, cut: 2200, len: 1.2 },
    mel: { wave: 'triangle', vol: 0.11, prob: 0.55 },
  },
  synth: {
    bpm: 110, seed: 23, key: 72, pent: PENT_MAJ, vol: 1,
    prog: [[48, 'M'], [55, 'M'], [57, 'm'], [53, 'M']],
    k: 'x.......x.x.....', s: '....x.......x...', h: 'o.o.o.o.o.o.o.o.',
    bass: { pat: '0.0.0.0.0.0.0.0.', wave: 'sawtooth', vol: 0.26, cut: 600, len: 0.8 },
    chords: { mode: 'arp', pat: 'xxxxxxxxxxxxxxxx', wave: 'square', vol: 0.05, cut: 1800, len: 0.9, oct: 12 },
    pad: { vol: 0.035, cut: 1400 },
    mel: { wave: 'sawtooth', vol: 0.07, prob: 0.5, cut: 2400 },
  },
  house: {
    bpm: 124, seed: 37, key: 65, pent: PENT_MIN, vol: 1,
    prog: [[53, 'm7'], [56, 'M7'], [51, 'M'], [49, 'M7']],
    k: 'x...x...x...x...', c: '....x.......x...', h: 'oooooooooooooooo', o: '..x...x...x...x.',
    bass: { pat: '..0...0...00..0.', wave: 'square', vol: 0.22, cut: 520, len: 1.2 },
    chords: { mode: 'stab', pat: 'x..x..x...x..x..', wave: 'triangle', vol: 0.1, cut: 3000, len: 1.0, oct: 12 },
    mel: { wave: 'sine', vol: 0.1, prob: 0.4 },
  },
  rumba: {
    bpm: 100, seed: 53, key: 69, pent: PENT_MIN, vol: 1, swing: 0.08,
    prog: [[57, 'm'], [55, 'M'], [53, 'M'], [52, 'M']],
    k: 'x.....o.x.....o.', c: 'x..x..x...x.x...', h: '..o...o...o...o.', p: '.o..o..oo..o.oo.',
    bass: { pat: '0.....5.0...8...', wave: 'triangle', vol: 0.34, cut: 900, len: 1.6 },
    chords: { mode: 'pluck', pat: 'x..x..xx.x.x..x.', wave: 'sawtooth', vol: 0.06, cut: 2600, len: 1.3 },
    mel: { wave: 'triangle', vol: 0.11, prob: 0.6 },
  },
  chill: {
    bpm: 80, seed: 71, key: 72, pent: PENT_MAJ, vol: 1, swing: 0.22, lp: 2600,
    prog: [[50, 'm7'], [55, '7'], [48, 'M7'], [57, 'm7']],
    k: 'x.........x.....', s: '....o.......o...', h: 'o.o.o.o.o.o.o.o.',
    bass: { pat: '0.........0..5..', wave: 'sine', vol: 0.34, cut: 500, len: 3 },
    chords: { mode: 'keys', pat: 'x.....x.........', wave: 'triangle', vol: 0.085, cut: 1500, len: 6 },
    mel: { wave: 'sine', vol: 0.09, prob: 0.3 },
  },
  // --- modos ---
  menu: {
    bpm: 96, seed: 5, key: 72, pent: PENT_MAJ, vol: 0.9,
    prog: [[48, 'M7'], [57, 'm7'], [53, 'M7'], [55, 'M']],
    h: '....o.......o...',
    chords: { mode: 'arp', pat: 'x.x.x.x.x.x.x.x.', wave: 'triangle', vol: 0.085, cut: 2600, len: 2.2, oct: 12 },
    pad: { vol: 0.06, cut: 1100 },
    mel: { wave: 'sine', vol: 0.07, prob: 0.3 },
  },
  foot: {
    bpm: 88, seed: 91, key: 72, pent: PENT_MAJ, vol: 0.8, bpc: 2, amb: 0.045, birds: true,
    prog: [[48, 'M7'], [53, 'M7'], [57, 'm7'], [55, 'sus']],
    pad: { vol: 0.07, cut: 900 },
    mel: { wave: 'sine', vol: 0.06, prob: 0.22, always: true },
  },
  night: {
    bpm: 66, seed: 97, key: 69, pent: PENT_MIN, vol: 0.7, bpc: 2, amb: 0.03, crickets: true, lp: 2200,
    prog: [[45, 'm7'], [53, 'M7'], [50, 'm7'], [52, 'm7']],
    pad: { vol: 0.07, cut: 650 },
    mel: { wave: 'sine', vol: 0.05, prob: 0.15, always: true },
  },
  combat: {
    bpm: 132, seed: 113, key: 64, pent: PENT_MIN, vol: 1,
    prog: [[52, 'm'], [48, 'M'], [50, 'M'], [47, 'm']],
    k: 'x...x...x...x.x.', s: '....x.......x...', h: 'oxooxoooxoooxoox',
    bass: { pat: '00800080008000858'.slice(0, 16), wave: 'sawtooth', vol: 0.24, cut: 800, len: 0.7 },
    chords: { mode: 'stab', pat: 'x.....x...x.....', wave: 'sawtooth', vol: 0.065, cut: 1800, len: 1.5 },
    mel: { wave: 'square', vol: 0.045, prob: 0.5, cut: 2000 },
  },
};

const STATIONS = [
  { id: 'disco', name: 'Disco Orgullo FM' },
  { id: 'synth', name: 'Neón 80' },
  { id: 'house', name: 'House Chueca' },
  { id: 'rumba', name: 'Rumba Pop' },
  { id: 'chill', name: 'Chill Arcoíris' },
];

const ENGINES = {
  car: { f0: 48, f1: 150, w1: 'sawtooth', w2: 'square', r2: 0.5, cut0: 260, cut1: 1300, vol: 0.11 },
  scooter: { f0: 85, f1: 250, w1: 'square', w2: 'sawtooth', r2: 1.5, cut0: 500, cut1: 2200, vol: 0.07 },
  bus: { f0: 34, f1: 92, w1: 'sawtooth', w2: 'sawtooth', r2: 0.502, cut0: 180, cut1: 700, vol: 0.15 },
};

// opts (opcional, para pruebas): { context: AudioContext|OfflineAudioContext, lookahead: s }
export function createAudio(opts = {}) {
  let AC = null, master = null, musicBus = null, sfxBus = null, engBus = null, noiseBuf = null;
  let enabled = true, mode = 'menu', radioIndex = 0;
  const lookahead = opts.lookahead || 0.14;
  const rnd = mulberry32(20261130); // azar no musical (ruido, pájaros…)

  // estado del secuenciador
  let curId = null, cur = null, trk = null; // trk = {out, gain}
  let step = 0, bar = 0, nextTime = 0, arpI = 0, melBar = null;
  // motor y ambiente
  let eng = null, amb = null;

  // ---------- init ----------
  function init() {
    if (AC) { if (AC.state === 'suspended' && AC.resume) AC.resume().catch(() => {}); return; }
    const Ctor = (typeof window !== 'undefined') && (window.AudioContext || window.webkitAudioContext);
    AC = opts.context || (Ctor ? new Ctor({ latencyHint: 'interactive' }) : null);
    if (!AC) return;
    // master: buses -> compresor -> saturación suave (límite) -> ganancia master
    master = AC.createGain();
    master.gain.value = enabled ? 1 : 0;
    const comp = AC.createDynamicsCompressor();
    comp.threshold.value = -18; comp.knee.value = 12; comp.ratio.value = 5;
    comp.attack.value = 0.004; comp.release.value = 0.2;
    const shaper = AC.createWaveShaper();
    const curve = new Float32Array(513);
    for (let i = 0; i < 513; i++) { const x = i / 256 - 1; curve[i] = Math.tanh(1.4 * x) * 0.9; }
    shaper.curve = curve;
    musicBus = AC.createGain(); musicBus.gain.value = 0.55;
    sfxBus = AC.createGain(); sfxBus.gain.value = 0.7;
    engBus = AC.createGain(); engBus.gain.value = 0.8;
    musicBus.connect(comp); sfxBus.connect(comp); engBus.connect(comp);
    comp.connect(shaper); shaper.connect(master); master.connect(AC.destination);
    // ruido blanco compartido (2 s)
    noiseBuf = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = rnd() * 2 - 1;
    if (AC.state === 'suspended' && AC.resume) AC.resume().catch(() => {});
    refresh();
  }

  function setEnabled(b) {
    enabled = !!b;
    if (!AC) return;
    const t = AC.currentTime;
    master.gain.cancelScheduledValues(t);
    master.gain.setTargetAtTime(enabled ? 1 : 0, t, 0.06);
    if (enabled) nextTime = 0; // resincroniza el secuenciador
  }

  // ---------- voces básicas (se liberan solas al terminar) ----------
  function free(src, ...nodes) {
    src.onended = () => { try { src.disconnect(); for (const n of nodes) n.disconnect(); } catch (e) { /* nada */ } };
  }

  // Tono con envolvente. o: {wave, vol, a, r, pluck, cut, f1 (glissando), det}
  function tone(dest, t, freq, dur, o) {
    const osc = AC.createOscillator(), g = AC.createGain();
    osc.type = o.wave || 'sine';
    osc.frequency.setValueAtTime(freq, t);
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t + dur);
    if (o.det) osc.detune.value = o.det;
    const a = o.a || 0.006, vol = o.vol || 0.1;
    let end;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    if (o.pluck) {
      g.gain.exponentialRampToValueAtTime(vol * 0.01, t + a + dur);
      end = t + a + dur + 0.02;
    } else {
      g.gain.setValueAtTime(vol, t + Math.max(a, dur));
      end = t + Math.max(a, dur) + (o.r || 0.05);
    }
    g.gain.linearRampToValueAtTime(0, end);
    let f = null;
    if (o.cut) {
      f = AC.createBiquadFilter(); f.type = 'lowpass'; f.Q.value = o.q || 1;
      f.frequency.setValueAtTime(o.cut, t);
      if (o.cutEnd) f.frequency.exponentialRampToValueAtTime(o.cutEnd, t + dur);
      osc.connect(f); f.connect(g);
    } else osc.connect(g);
    g.connect(dest);
    osc.start(t); osc.stop(end + 0.02);
    free(osc, g, ...(f ? [f] : []));
  }

  // Ráfaga de ruido filtrado. o: {type, f0, f1, q, vol, a}
  function noise(dest, t, dur, o) {
    const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
    src.buffer = noiseBuf;
    f.type = o.type || 'highpass'; f.Q.value = o.q || 0.7;
    f.frequency.setValueAtTime(o.f0, t);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t + dur);
    const a = o.a || 0.002, vol = o.vol || 0.1;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(vol, t + a);
    g.gain.exponentialRampToValueAtTime(vol * 0.01, t + a + dur);
    g.gain.linearRampToValueAtTime(0, t + a + dur + 0.015);
    src.connect(f); f.connect(g); g.connect(dest);
    src.start(t, rnd() * 1.2); src.stop(t + a + dur + 0.03);
    free(src, f, g);
  }

  // ---------- batería ----------
  function kick(d, t, v) {
    tone(d, t, 140, 0.22, { f1: 42, vol: 0.5 * v, a: 0.002, pluck: true });
  }
  function snare(d, t, v) {
    noise(d, t, 0.14, { type: 'bandpass', f0: 1900, q: 0.6, vol: 0.22 * v });
    tone(d, t, 190, 0.08, { wave: 'triangle', f1: 140, vol: 0.12 * v, pluck: true });
  }
  function clap(d, t, v) {
    noise(d, t, 0.012, { type: 'bandpass', f0: 1300, q: 1.2, vol: 0.16 * v });
    noise(d, t + 0.011, 0.012, { type: 'bandpass', f0: 1300, q: 1.2, vol: 0.16 * v });
    noise(d, t + 0.022, 0.11, { type: 'bandpass', f0: 1250, q: 1.0, vol: 0.2 * v });
  }
  function palma(d, t, v) { // palma seca flamenca
    noise(d, t, 0.045, { type: 'bandpass', f0: 1700, q: 1.6, vol: 0.14 * v });
  }
  function hat(d, t, v, open) {
    noise(d, t, open ? 0.2 : 0.035, { type: 'highpass', f0: 7500, vol: (open ? 0.055 : 0.045) * v });
  }

  // Acorde sostenido (pad): un filtro y una ganancia para todas las notas.
  function padChord(d, t, notes, dur, o) {
    const g = AC.createGain(), f = AC.createBiquadFilter();
    f.type = 'lowpass'; f.frequency.value = o.cut || 1000; f.Q.value = 0.5;
    const a = Math.min(0.6, dur * 0.3), end = t + dur + 0.9;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(o.vol, t + a);
    g.gain.setValueAtTime(o.vol, t + dur);
    g.gain.linearRampToValueAtTime(0, end);
    f.connect(g); g.connect(d);
    notes.forEach((m, i) => {
      const osc = AC.createOscillator();
      osc.type = i % 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = mtof(m);
      osc.detune.value = (i % 2 ? 7 : -7);
      osc.connect(f); osc.start(t); osc.stop(end + 0.02);
      if (i === 0) free(osc, f, g); else free(osc);
    });
  }

  // ---------- melodía pentatónica con semilla ----------
  function makeMelody(tr, b) {
    const r = mulberry32(tr.seed * 1000 + (b % 4) * 977 + Math.floor(b / 16) * 7919);
    const out = new Array(16).fill(null);
    let idx = 4 + Math.floor(r() * 3);
    const last = b % 4 === 3;
    for (let s = 0; s < 16; s += 2) {
      if (r() < tr.mel.prob * (last && s > 8 ? 0.3 : 1)) {
        idx = Math.max(0, Math.min(9, idx + Math.round((r() - 0.5) * 4)));
        out[s] = tr.key + tr.pent[idx % 5] + 12 * Math.floor(idx / 5);
      }
    }
    return out;
  }

  // ---------- secuenciador ----------
  function playStep(tr, d, s, b, t, sd) {
    const hit = (pat) => (pat ? pat[s] : '.');
    const v = (c) => (c === 'x' ? 1 : 0.5);
    let c;
    if ((c = hit(tr.k)) !== '.') kick(d, t, v(c));
    if ((c = hit(tr.s)) !== '.') snare(d, t, v(c));
    if ((c = hit(tr.c)) !== '.') clap(d, t, v(c));
    if ((c = hit(tr.p)) !== '.') palma(d, t, v(c));
    if ((c = hit(tr.o)) !== '.') hat(d, t, 1, true);
    else if ((c = hit(tr.h)) !== '.') hat(d, t, v(c), false);

    const bpc = tr.bpc || 1;
    const ch = tr.prog[Math.floor(b / bpc) % tr.prog.length];
    const root = ch[0], tones = CHORDS[ch[1]];

    if (tr.bass && (c = tr.bass.pat[s]) !== '.') {
      const m = root - 24 + (BASS_SEMIS[c] || 0);
      tone(d, t, mtof(m < 31 ? m + 12 : m), sd * tr.bass.len, {
        wave: tr.bass.wave, vol: tr.bass.vol, cut: tr.bass.cut * 2.2, cutEnd: tr.bass.cut, a: 0.008, r: 0.06,
      });
    }
    if (tr.pad && s === 0 && b % bpc === 0) {
      padChord(d, t, tones.map((x) => root + x), sd * 16 * bpc, tr.pad);
    }
    const cc = tr.chords;
    if (cc && cc.pat[s] !== '.') {
      const oct = cc.oct || 0, len = sd * cc.len;
      if (cc.mode === 'arp') {
        const n = tones.length, i = arpI++ % (n * 2 - 2 || 1);
        const k = i < n ? i : n * 2 - 2 - i; // sube y baja
        tone(d, t, mtof(root + oct + tones[k]), len, { wave: cc.wave, vol: cc.vol, cut: cc.cut, pluck: true });
      } else {
        // 'stab' | 'pluck' (rasgueo) | 'keys' (piano eléctrico)
        const strum = cc.mode === 'pluck' ? 0.012 : cc.mode === 'keys' ? 0.02 : 0;
        tones.forEach((x, i) => tone(d, t + i * strum, mtof(root + oct + x), len, {
          wave: cc.wave, vol: cc.vol, cut: cc.cut, cutEnd: cc.cut * 0.45, pluck: true, a: cc.mode === 'keys' ? 0.012 : 0.005,
        }));
      }
    }
    if (tr.mel) {
      if (s === 0) melBar = (tr.mel.always || Math.floor(b / 8) % 2 === 1) ? makeMelody(tr, b) : null;
      const m = melBar && melBar[s];
      if (m != null) {
        tone(d, t, mtof(m), sd * 3, { wave: tr.mel.wave, vol: tr.mel.vol, cut: tr.mel.cut, pluck: true, a: 0.01 });
      }
    }
    // detalles de ambiente
    if (tr.birds && s % 4 === 0 && rnd() < 0.05) {
      const f = 2300 + rnd() * 1400;
      for (let i = 0; i < 3; i++) tone(d, t + i * 0.09, f, 0.06, { f1: f * 1.3, vol: 0.012, pluck: true });
    }
    if (tr.crickets && s % 8 === 0 && rnd() < 0.5) {
      for (let i = 0; i < 4; i++) tone(d, t + i * 0.055, 4300, 0.03, { vol: 0.006, a: 0.008, r: 0.015 });
    }
  }

  function desiredId() {
    if (mode === 'drive') return radioIndex >= 0 ? STATIONS[radioIndex].id : null;
    return TRACKS[mode] ? mode : 'foot';
  }

  // Cambia de pista con fundido cruzado.
  function refresh() {
    if (!AC) return;
    const id = desiredId();
    if (id === curId) return;
    const t = AC.currentTime;
    if (trk) {
      const old = trk;
      old.gain.gain.cancelScheduledValues(t);
      old.gain.gain.setTargetAtTime(0, t, 0.22);
      setTimeout(() => { try { old.out.disconnect(); old.gain.disconnect(); } catch (e) { /* nada */ } }, 2500);
    }
    curId = id; cur = id ? TRACKS[id] : null; trk = null;
    if (cur) {
      const gain = AC.createGain();
      gain.gain.setValueAtTime(0, t);
      gain.gain.linearRampToValueAtTime(cur.vol, t + 0.5);
      let out = gain;
      if (cur.lp) { // filtro general (lo-fi / noche)
        out = AC.createBiquadFilter(); out.type = 'lowpass'; out.frequency.value = cur.lp;
        gain.connect(out);
      }
      out.connect(musicBus);
      trk = { gain, out };
      step = 0; bar = 0; arpI = 0; melBar = null; nextTime = t + 0.08;
    }
    setAmbience(cur && cur.amb ? cur.amb : 0, cur && cur.crickets ? 320 : 520);
  }

  // Ambiente de ciudad: ruido en bucle filtrado con vaivén lento.
  function setAmbience(level, cut) {
    const t = AC.currentTime;
    if (level > 0) {
      if (!amb) {
        const src = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain();
        const lfo = AC.createOscillator(), lg = AC.createGain();
        src.buffer = noiseBuf; src.loop = true;
        f.type = 'lowpass'; f.frequency.value = cut; f.Q.value = 0.3;
        g.gain.value = 0;
        lfo.frequency.value = 0.07; lg.gain.value = level * 0.35;
        lfo.connect(lg); lg.connect(g.gain);
        src.connect(f); f.connect(g); g.connect(musicBus);
        src.start(t); lfo.start(t);
        amb = { src, f, g, lfo, lg };
      }
      amb.g.gain.cancelScheduledValues(t);
      amb.g.gain.setTargetAtTime(level, t, 0.6);
      amb.f.frequency.setTargetAtTime(cut, t, 0.6);
      amb.lg.gain.setTargetAtTime(level * 0.35, t, 0.6);
    } else if (amb) {
      const a = amb; amb = null;
      a.g.gain.cancelScheduledValues(t);
      a.g.gain.setTargetAtTime(0, t, 0.3);
      a.lg.gain.setTargetAtTime(0, t, 0.3);
      a.src.stop(t + 2); a.lfo.stop(t + 2);
      free(a.src, a.f, a.g, a.lg);
    }
  }

  function setMode(m) {
    mode = m;
    refresh();
  }

  function update(/* dt */) {
    if (!AC || !enabled || !cur || !trk || AC.state === 'closed') return;
    const now = AC.currentTime;
    // tras una pausa larga (pestaña oculta) no intentamos recuperar los pasos perdidos
    if (nextTime < now - 0.25) nextTime = now + 0.05;
    const sd = 60 / cur.bpm / 4;
    let guard = 0;
    while (nextTime < now + lookahead && guard++ < 512) {
      const sw = step % 2 ? (cur.swing || 0) * sd : 0;
      playStep(cur, trk.gain, step, bar, Math.max(now, nextTime + sw), sd);
      nextTime += sd;
      if (++step >= 16) { step = 0; bar++; }
    }
  }

  // ---------- motor ----------
  function setEngine(on, speed01 = 0, type = 'car') {
    if (!AC) return;
    const t = AC.currentTime;
    if (!on) {
      if (eng) {
        const e = eng; eng = null;
        e.g.gain.cancelScheduledValues(t);
        e.g.gain.setTargetAtTime(0, t, 0.08);
        e.o1.stop(t + 0.6); e.o2.stop(t + 0.6); e.lfo.stop(t + 0.6);
        free(e.o1, e.f, e.g, e.lg); free(e.o2); free(e.lfo);
      }
      return;
    }
    const p = ENGINES[type] || ENGINES.car;
    if (eng && eng.type !== type) { setEngine(false); }
    if (!eng) {
      const o1 = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), g = AC.createGain();
      const lfo = AC.createOscillator(), lg = AC.createGain(), g2 = AC.createGain();
      o1.type = p.w1; o2.type = p.w2;
      o1.frequency.value = p.f0; o2.frequency.value = p.f0 * p.r2;
      f.type = 'lowpass'; f.Q.value = 1.5; f.frequency.value = p.cut0;
      g.gain.value = 0; g2.gain.value = 0.6;
      lfo.frequency.value = 9; lg.gain.value = 3; // traqueteo leve en el tono
      lfo.connect(lg); lg.connect(o1.frequency);
      o1.connect(f); o2.connect(g2); g2.connect(f); f.connect(g); g.connect(engBus);
      o1.start(t); o2.start(t); lfo.start(t);
      eng = { o1, o2, f, g, lfo, lg, type };
    }
    const s = Math.max(0, Math.min(1, speed01 || 0));
    const fr = p.f0 + (p.f1 - p.f0) * Math.pow(s, 0.8);
    eng.o1.frequency.setTargetAtTime(fr, t, 0.08);
    eng.o2.frequency.setTargetAtTime(fr * p.r2, t, 0.08);
    eng.f.frequency.setTargetAtTime(p.cut0 + (p.cut1 - p.cut0) * s, t, 0.1);
    eng.lfo.frequency.setTargetAtTime(8 + s * 22, t, 0.1);
    eng.g.gain.setTargetAtTime(p.vol * (0.55 + 0.45 * s), t, 0.1);
  }

  // ---------- efectos ----------
  // Secuencia de notas cortas (fanfarrias, monedas…)
  function seq(t, notes, stepT, dur, o) {
    notes.forEach((m, i) => { if (m != null) tone(sfxBus, t + i * stepT, mtof(m), dur, { pluck: true, ...o }); });
  }
  const SFX = {
    shoot(t, v) { // «piu» de purpurina
      tone(sfxBus, t, 1100, 0.13, { wave: 'square', f1: 260, vol: 0.09 * v, cut: 3200, pluck: true });
      noise(sfxBus, t, 0.05, { type: 'highpass', f0: 5000, vol: 0.05 * v });
    },
    hit(t, v) {
      noise(sfxBus, t, 0.09, { type: 'lowpass', f0: 1400, f1: 300, vol: 0.28 * v });
      tone(sfxBus, t, 210, 0.1, { wave: 'triangle', f1: 80, vol: 0.2 * v, pluck: true });
    },
    dissolve(t, v) { // destello descendente
      seq(t, [96, 91, 88, 84, 79, 76], 0.045, 0.16, { vol: 0.06 * v });
      noise(sfxBus, t, 0.4, { type: 'highpass', f0: 9000, f1: 3000, vol: 0.05 * v, a: 0.02 });
    },
    pickup(t, v) { seq(t, [76, 83], 0.07, 0.14, { wave: 'triangle', vol: 0.14 * v }); },
    coin(t, v) { seq(t, [83, 88], 0.065, 0.28, { wave: 'square', vol: 0.06 * v, cut: 4500 }); },
    hurt(t, v) {
      tone(sfxBus, t, 330, 0.22, { wave: 'sawtooth', f1: 110, vol: 0.13 * v, cut: 1400, pluck: true });
      noise(sfxBus, t, 0.06, { type: 'lowpass', f0: 900, vol: 0.14 * v });
    },
    jump(t, v) { tone(sfxBus, t, 280, 0.16, { f1: 620, wave: 'triangle', vol: 0.13 * v, pluck: true }); },
    land(t, v) {
      noise(sfxBus, t, 0.08, { type: 'lowpass', f0: 500, f1: 120, vol: 0.3 * v });
      tone(sfxBus, t, 110, 0.07, { f1: 55, vol: 0.18 * v, pluck: true });
    },
    step(t, v) { noise(sfxBus, t, 0.035, { type: 'bandpass', f0: 500 + rnd() * 250, q: 0.8, vol: 0.09 * v }); },
    door(t, v) {
      noise(sfxBus, t, 0.05, { type: 'lowpass', f0: 1800, f1: 400, vol: 0.16 * v });
      noise(sfxBus, t + 0.11, 0.09, { type: 'lowpass', f0: 600, f1: 150, vol: 0.3 * v });
      tone(sfxBus, t + 0.11, 95, 0.08, { f1: 60, vol: 0.16 * v, pluck: true });
    },
    horn(t, v) {
      const o = { wave: 'square', vol: 0.07 * v, cut: 1500, a: 0.015, r: 0.07 };
      tone(sfxBus, t, 392, 0.3, o); tone(sfxBus, t, 494, 0.3, o);
    },
    mission(t, v) { seq(t, [72, 76, 79, 84, null, 79, 84], 0.1, 0.32, { wave: 'triangle', vol: 0.13 * v }); },
    fail(t, v) { seq(t, [67, 63, 60, 55], 0.17, 0.4, { wave: 'triangle', vol: 0.13 * v }); },
    levelup(t, v) {
      seq(t, [72, 76, 79, 84, 88, 91, 96], 0.06, 0.3, { wave: 'triangle', vol: 0.11 * v });
      seq(t + 0.42, [84, 88, 91], 0, 0.7, { vol: 0.07 * v });
    },
    ui(t, v) { tone(sfxBus, t, 880, 0.05, { wave: 'triangle', vol: 0.08 * v, pluck: true }); },
    checkpoint(t, v) { seq(t, [79, 86], 0.09, 0.35, { vol: 0.14 * v }); },
    boss(t, v) { // aviso grave con barrido
      const o = { wave: 'sawtooth', vol: 0.11 * v, cut: 180, cutEnd: 1100, a: 0.25, r: 0.4 };
      tone(sfxBus, t, 55, 1.1, o); tone(sfxBus, t, 58.3, 1.1, o);
      seq(t + 0.2, [52, 51, 52], 0.3, 0.5, { wave: 'square', vol: 0.05 * v, cut: 1200 });
    },
    free(t, v) { // liberación: glissando alegre + destellos
      tone(sfxBus, t, 392, 0.35, { f1: 1568, wave: 'triangle', vol: 0.11 * v, pluck: true });
      seq(t + 0.2, [91, 96, 100, 103], 0.055, 0.3, { vol: 0.06 * v });
    },
    flag(t, v) { seq(t, [72, 74, 76, 79, 81, 84], 0.075, 0.3, { wave: 'triangle', vol: 0.11 * v }); }, // seis notas, seis colores
    splash(t, v) {
      noise(sfxBus, t, 0.5, { type: 'bandpass', f0: 2600, f1: 500, q: 0.6, vol: 0.26 * v, a: 0.01 });
      tone(sfxBus, t, 200, 0.18, { f1: 70, vol: 0.12 * v, pluck: true });
    },
  };

  function sfx(name, vol = 1) {
    if (!AC || !enabled || AC.state === 'closed') return;
    const fn = SFX[name];
    if (fn) fn(AC.currentTime + 0.004, Math.max(0, Math.min(1.5, vol)));
  }

  // ---------- radio ----------
  function tune() { // chasquido de dial al cambiar de emisora
    if (AC && enabled && mode === 'drive') {
      noise(sfxBus, AC.currentTime + 0.004, 0.09, { type: 'bandpass', f0: 2500, f1: 900, q: 2, vol: 0.07 });
    }
  }
  const radio = {
    stations: STATIONS,
    get index() { return radioIndex; },
    set index(i) { radio.set(i); },
    set(i) {
      const n = STATIONS.length;
      i = Math.floor(Number(i));
      radioIndex = Number.isFinite(i) && i >= 0 ? i % n : -1;
      tune(); refresh();
    },
    next() { radio.set(radioIndex + 1); },
    off() { radioIndex = -1; refresh(); },
  };

  return {
    init, setEnabled, sfx, setEngine, setMode, radio, update,
    get context() { return AC; },
  };
}
