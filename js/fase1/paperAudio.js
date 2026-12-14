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
