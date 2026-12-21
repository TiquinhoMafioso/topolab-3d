/**
 * FieldTransitionAudio — Efeitos sonoros via Web Audio API para a transição do mapa:
 * papel abrindo, motor acelerando + cascalho, patinagem no barro, batida na árvore + folhas
 * e comentário curto do Prof. Netúlio (estilo Animal Crossing), com `stopAll()` imediato.
 */

export function createFieldTransitionAudio() {
  let ctx = null, master = null, noiseBuf = null, engine = null, stopped = false;
  const timers = [];

  const isMuted = () => {
    try { return localStorage.getItem('topolab_sound_muted') === '1'; } catch { return false; }
  };

  function ensureCtx() {
    if (stopped || isMuted()) return null;
    try {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.85;
        master.connect(ctx.destination);
      }
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      return ctx;
    } catch { return null; }
  }

  function getNoiseBuffer(c) {
    if (noiseBuf) return noiseBuf;
    const len = Math.floor(c.sampleRate * 1.5);
    noiseBuf = c.createBuffer(1, len, c.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    return noiseBuf;
  }

  function playNoiseBurst({ dur = 0.3, filterType = 'bandpass', freq = 1000, freqEnd = null, q = 1.4, vol = 0.14, delay = 0 }) {
    try {
      const c = ensureCtx(); if (!c || !master) return;
      const t0 = c.currentTime + delay, src = c.createBufferSource();
      src.buffer = getNoiseBuffer(c); src.loop = true;
      const filt = c.createBiquadFilter(); filt.type = filterType; filt.Q.value = q; filt.frequency.setValueAtTime(freq, t0);
      if (freqEnd) filt.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), t0 + dur);
      const g = c.createGain();
      g.gain.setValueAtTime(0.0001, t0); g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.04, dur * 0.25));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filt).connect(g).connect(master); src.start(t0); src.stop(t0 + dur + 0.03);
    } catch { /* silencioso */ }
  }

  function playMapUnfold() {
    playNoiseBurst({ dur: 0.36, filterType: 'bandpass', freq: 820, freqEnd: 1750, q: 1.3, vol: 0.14 });
    playNoiseBurst({ dur: 0.18, filterType: 'bandpass', freq: 1400, freqEnd: 920, q: 1.8, vol: 0.08, delay: 0.22 });
  }

  function startEngine() {
    try {
      const c = ensureCtx(); if (!c || !master || engine) return;
      const t0 = c.currentTime, osc = c.createOscillator(), lp = c.createBiquadFilter(), engGain = c.createGain();
      osc.type = 'sawtooth'; osc.frequency.setValueAtTime(52, t0);
      lp.type = 'lowpass'; lp.frequency.setValueAtTime(240, t0); lp.Q.value = 1.8;
      engGain.gain.setValueAtTime(0.0001, t0); engGain.gain.linearRampToValueAtTime(0.085, t0 + 0.25);
      osc.connect(lp).connect(engGain).connect(master); osc.start(t0);

      const gravel = c.createBufferSource(), bp = c.createBiquadFilter(), gGain = c.createGain();
      gravel.buffer = getNoiseBuffer(c); gravel.loop = true;
      bp.type = 'bandpass'; bp.frequency.setValueAtTime(480, t0); bp.Q.value = 1.1;
      gGain.gain.setValueAtTime(0.0001, t0); gGain.gain.linearRampToValueAtTime(0.026, t0 + 0.3);
      gravel.connect(bp).connect(gGain).connect(master); gravel.start(t0);
      engine = { osc, lp, engGain, gravel, gGain };
    } catch { /* silencioso */ }
  }

  function updateEngine(progress) {
    if (!engine || !ctx || stopped) return;
    try {
      const t = ctx.currentTime;
      const accel = progress < 0.82 ? progress / 0.82 : Math.max(0.2, 1 - (progress - 0.82) * 3.5);
      const rev = 54 + accel * 48 + Math.sin(progress * Math.PI * 4) * 6;
      engine.osc.frequency.setTargetAtTime(rev, t, 0.06);
      engine.lp.frequency.setTargetAtTime(250 + accel * 270, t, 0.06);
    } catch { /* silencioso */ }
  }

  function stopEngine() {
    if (!engine || !ctx) return;
    try {
      const t = ctx.currentTime;
      engine.engGain.gain.setTargetAtTime(0.0001, t, 0.04);
      engine.gGain.gain.setTargetAtTime(0.0001, t, 0.04);
      const old = engine;
      engine = null;
      const id = setTimeout(() => {
        try { old.osc.stop(); old.gravel.stop(); } catch { /* noop */ }
      }, 180);
      timers.push(id);
    } catch { engine = null; }
  }

  function playMudStuck() {
    stopEngine();
    try {
      const c = ensureCtx(); if (!c || !master) return;
      const t0 = c.currentTime, splat = c.createOscillator(), sg = c.createGain();
      splat.type = 'sine'; splat.frequency.setValueAtTime(160, t0); splat.frequency.exponentialRampToValueAtTime(48, t0 + 0.18);
      sg.gain.setValueAtTime(0.16, t0); sg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.2);
      splat.connect(sg).connect(master); splat.start(t0); splat.stop(t0 + 0.22);
      playNoiseBurst({ dur: 0.22, filterType: 'bandpass', freq: 520, freqEnd: 240, q: 2.2, vol: 0.14 });
      [0.24, 0.56, 0.88].forEach((off) => {
        const osc = c.createOscillator(), lp = c.createBiquadFilter(), g = c.createGain();
        osc.type = 'sawtooth'; lp.type = 'lowpass'; lp.frequency.value = 380;
        osc.frequency.setValueAtTime(68, t0 + off); osc.frequency.linearRampToValueAtTime(132, t0 + off + 0.13); osc.frequency.linearRampToValueAtTime(76, t0 + off + 0.26);
        g.gain.setValueAtTime(0.0001, t0 + off); g.gain.linearRampToValueAtTime(0.08, t0 + off + 0.05); g.gain.exponentialRampToValueAtTime(0.0001, t0 + off + 0.27);
        osc.connect(lp).connect(g).connect(master); osc.start(t0 + off); osc.stop(t0 + off + 0.29);
        playNoiseBurst({ dur: 0.22, filterType: 'bandpass', freq: 640, freqEnd: 340, q: 1.8, vol: 0.075, delay: off + 0.03 });
      });
    } catch { /* silencioso */ }
  }

  function playTreeCrash() {
    stopEngine();
    try {
      const c = ensureCtx(); if (!c || !master) return;
      const t0 = c.currentTime, thud = c.createOscillator(), tg = c.createGain();
      thud.type = 'triangle'; thud.frequency.setValueAtTime(185, t0); thud.frequency.exponentialRampToValueAtTime(42, t0 + 0.14);
      tg.gain.setValueAtTime(0.24, t0); tg.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.16);
      thud.connect(tg).connect(master); thud.start(t0); thud.stop(t0 + 0.18);
      playNoiseBurst({ dur: 0.1, filterType: 'lowpass', freq: 900, vol: 0.18 });
      playNoiseBurst({ dur: 0.28, filterType: 'highpass', freq: 2100, freqEnd: 3200, q: 0.9, vol: 0.085, delay: 0.09 });
    } catch { /* silencioso */ }
  }

  function playMascotComment(mood = 'debochado') {
    try {
      const c = ensureCtx(); if (!c || !master) return;
      const t0 = c.currentTime + 0.12, isBravo = mood === 'bravo';
      const notes = isBravo ? [315, 390, 350, 425, 370] : [220, 248, 198, 232], step = isBravo ? 0.078 : 0.105;
      notes.forEach((f, i) => {
        const s = t0 + i * step, osc = c.createOscillator(), bp = c.createBiquadFilter(), g = c.createGain();
        osc.type = 'triangle'; osc.frequency.setValueAtTime(f, s); osc.frequency.exponentialRampToValueAtTime(f * (isBravo ? 1.09 : 0.93), s + step * 0.72);
        bp.type = 'bandpass'; bp.frequency.value = f * 2.1; bp.Q.value = 1.6;
        g.gain.setValueAtTime(0.0001, s); g.gain.linearRampToValueAtTime(0.085, s + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, s + step * 0.85);
        osc.connect(bp).connect(g).connect(master); osc.start(s); osc.stop(s + step);
      });
    } catch { /* silencioso */ }
  }

  function stopAll() {
    stopped = true;
    timers.forEach(clearTimeout);
    timers.length = 0;
    try {
      if (engine) {
        try { engine.osc.stop(); engine.gravel.stop(); } catch { /* noop */ }
        engine = null;
      }
      if (master && ctx) master.gain.setValueAtTime(0.0001, ctx.currentTime);
      if (ctx) { const old = ctx; ctx = null; master = null; old.close().catch(() => {}); }
    } catch { /* silencioso */ }
  }

  return { playMapUnfold, startEngine, updateEngine, stopEngine, playMudStuck, playTreeCrash, playMascotComment, stopAll };
}
