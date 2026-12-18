/**
 * PaperAudio — Sintetizador leve em Web Audio API (sem arquivos externos)
 * para sons sutis de escrita no papel, risco de caneta e virar de folha.
 */

let audioCtx = null;
let noiseBuffer = null;

function getAudioContext() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function getPaperNoiseBuffer(ctx) {
  if (noiseBuffer && noiseBuffer.sampleRate === ctx.sampleRate) return noiseBuffer;
  const len = Math.floor(ctx.sampleRate * 0.6);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  let prev = 0;
  for (let i = 0; i < len; i++) {
    prev = prev * 0.38 + (Math.random() * 2 - 1) * 0.62;
    data[i] = prev;
  }
  noiseBuffer = buf;
  return buf;
}

/**
 * Rajada curta (~0,35 s) de ruído passa-faixa com micro-modulações simulando escrita no papel.
 */
export function playWriteSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.35;

    const src = ctx.createBufferSource();
    src.buffer = getPaperNoiseBuffer(ctx);
    src.playbackRate.value = 0.95 + Math.random() * 0.14;

    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(680, now);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.3, now);
    bp.frequency.setValueAtTime(2150, now);
    bp.frequency.linearRampToValueAtTime(2750, now + 0.11);
    bp.frequency.linearRampToValueAtTime(1950, now + 0.22);
    bp.frequency.linearRampToValueAtTime(2500, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    // 4 micro-traços simulando sílabas/números escritos à mão
    const strokes = [
      [0.015, 0.13], [0.065, 0.03],
      [0.095, 0.14], [0.155, 0.025],
      [0.185, 0.12], [0.245, 0.03],
      [0.275, 0.11], [dur, 0.0001],
    ];
    for (const [t, v] of strokes) {
      gain.gain.linearRampToValueAtTime(v, now + t);
    }

    src.connect(hp);
    hp.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.12, dur + 0.02);
  } catch {
    // Ignora silenciosamente se áudio estiver bloqueado pelo navegador
  }
}

/**
 * Traço rápido (~0,18 s) simulando riscar uma anotação antiga com caneta.
 */
export function playCrossOutSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.18;

    const src = ctx.createBufferSource();
    src.buffer = getPaperNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(2.0, now);
    bp.frequency.setValueAtTime(2600, now);
    bp.frequency.exponentialRampToValueAtTime(1150, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.16, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.15, dur + 0.02);
  } catch {
    // Silencioso
  }
}

/**
 * Som suave (~0,22 s) de folha virando ao abrir/fechar o caderno ou trocar de aba.
 */
export function playPageFlipSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.22;

    const src = ctx.createBufferSource();
    src.buffer = getPaperNoiseBuffer(ctx);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.1, now);
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1550, now + 0.09);
    bp.frequency.exponentialRampToValueAtTime(460, now + dur);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.06);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.15, dur + 0.02);
  } catch {
    // Silencioso
  }
}

/**
 * Clique mecânico curto da trava/alavanca das pernas do tripé (Passo 1).
 */
export function playLatchSound(unlocked = true) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(unlocked ? 540 : 340, now);
    osc.frequency.exponentialRampToValueAtTime(unlocked ? 220 : 620, now + 0.065);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.14, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.08);
  } catch {
    // Silencioso
  }
}

/**
 * Clique tátil bem discreto da rosca ao girar os parafusos calantes (Passo 2).
 */
export function playScrewTickSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(920 + Math.random() * 140, now);
    osc.frequency.exponentialRampToValueAtTime(360, now + 0.028);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.06, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.036);
  } catch {
    // Silencioso
  }
}

/**
 * Batente mecânico discreto quando o parafuso calante atinge o fim de curso da rosca.
 */
export function playEndStopSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(175, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.045);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.05);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + 0.055);
  } catch {
    // Silencioso
  }
}

/**
 * Som curto de carimbo + acorde agradável de recompensa ao aprovar um contrato.
 */
export function playRewardSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    // Batida suave de carimbo no papel
    const thud = ctx.createOscillator();
    const tGain = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(160, now);
    thud.frequency.exponentialRampToValueAtTime(65, now + 0.07);
    tGain.gain.setValueAtTime(0.0001, now);
    tGain.gain.linearRampToValueAtTime(0.16, now + 0.008);
    tGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);
    thud.connect(tGain);
    tGain.connect(ctx.destination);
    thud.start(now);
    thud.stop(now + 0.09);

    // Arpejo curto de recompensa (C5 -> E5 -> G5)
    [523.25, 659.25, 783.99].forEach((freq, idx) => {
      const t0 = now + 0.07 + idx * 0.075;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.09, t0 + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.24);
      osc.connect(g);
      g.connect(ctx.destination);
      osc.start(t0);
      osc.stop(t0 + 0.26);
    });
  } catch {
    // Silencioso
  }
}

/**
 * Toque discreto de telefone de mesa (duplo trinado suave).
 */
export function playPhoneRingSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    [0, 0.22].forEach((offset) => {
      const t0 = now + offset;
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      const g = ctx.createGain();
      oscA.type = 'sine';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(660, t0);
      oscB.frequency.setValueAtTime(880, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(0.06, t0 + 0.015);
      g.gain.linearRampToValueAtTime(0.045, t0 + 0.14);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.18);
      oscA.connect(g);
      oscB.connect(g);
      g.connect(ctx.destination);
      oscA.start(t0);
      oscB.start(t0);
      oscA.stop(t0 + 0.19);
      oscB.stop(t0 + 0.19);
    });
  } catch {
    // Silencioso
  }
}

/**
 * Som suave de pilha de papéis sendo folheados na mesa.
 */
export function playPaperRustleSound() {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const dur = 0.24;
    const src = ctx.createBufferSource();
    src.buffer = getPaperNoiseBuffer(ctx);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.4, now);
    bp.frequency.setValueAtTime(950, now);
    bp.frequency.exponentialRampToValueAtTime(2100, now + 0.1);
    bp.frequency.exponentialRampToValueAtTime(750, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.15, dur + 0.02);
  } catch {
    // Silencioso
  }
}

/** Som de lápis rabiscando croqui no papel (~0,45–0,65 s). */
export function playPencilSketchSound(dur = 0.52) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getPaperNoiseBuffer(ctx);
    src.loop = true;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(950, now);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.9, now);
    bp.frequency.setValueAtTime(2100, now);
    bp.frequency.linearRampToValueAtTime(2950, now + dur * 0.45);
    bp.frequency.linearRampToValueAtTime(2250, now + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    for (let i = 0; i < 5; i++) {
      gain.gain.linearRampToValueAtTime(0.09 + (i % 2) * 0.025, now + ((i + 0.45) / 5) * dur);
      gain.gain.linearRampToValueAtTime(i === 4 ? 0.0001 : 0.022, now + Math.min(dur, ((i + 0.92) / 5) * dur));
    }
    src.connect(hp); hp.connect(bp); bp.connect(gain); gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.2);
    src.stop(now + dur + 0.03);
  } catch { /* silencioso */ }
}

/** Som de borracha escolar esfregando no papel (~0,42 s). */
export function playEraserSound(dur = 0.42) {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;
    const now = ctx.currentTime;
    const src = ctx.createBufferSource();
    src.buffer = getPaperNoiseBuffer(ctx);
    src.loop = true;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.setValueAtTime(1.3, now);
    bp.frequency.setValueAtTime(720, now);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1900, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    for (let i = 0; i < 4; i++) {
      const tP = ((i + 0.35) / 4) * dur;
      bp.frequency.linearRampToValueAtTime(i % 2 === 0 ? 960 : 640, now + tP);
      gain.gain.linearRampToValueAtTime(0.16, now + tP);
      gain.gain.linearRampToValueAtTime(i === 3 ? 0.0001 : 0.03, now + Math.min(dur, ((i + 0.9) / 4) * dur));
    }
    src.connect(bp); bp.connect(lp); lp.connect(gain); gain.connect(ctx.destination);
    src.start(now, Math.random() * 0.2);
    src.stop(now + dur + 0.03);
  } catch { /* silencioso */ }
}
