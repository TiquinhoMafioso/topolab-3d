/**
 * SketchDoodleActors — Atores desenhados em estilo croqui a lápis para as animações
 * engraçadas da folha de exercícios: topógrafo (com pausa para o café), gato, pombo
 * e auxiliares de terreno/texto.
 */

export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const lerp = (a, b, t) => a + (b - a) * t;

export function sampleGround(pts, x) {
  if (!pts || pts.length < 2) return { y: 260, ang: 0 };
  for (let i = 0; i < pts.length - 1; i++) {
    const [x1, y1] = pts[i];
    const [x2, y2] = pts[i + 1];
    if (x <= x2 || i === pts.length - 2) {
      const t = clamp01((x - x1) / (x2 - x1 || 1));
      return { y: lerp(y1, y2, t), ang: Math.atan2(y2 - y1, x2 - x1) };
    }
  }
  const last = pts[pts.length - 1];
  return { y: last[1], ang: 0 };
}

export function miniText(ctx, text, x, y, alpha = 1, color = '#475569', size = 12.5) {
  if (alpha <= 0.02) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = `700 ${size}px "Patrick Hand", "Segoe Print", cursive`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

export function drawStickBase(ctx, x, y, opts = {}) {
  const { scale = 1, lean = 0, step = 0, arms = 'walk', headTilt = 0, color = '#334155' } = opts;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.9 / Math.max(0.75, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const hipY = -12;
  const shX = lean * 8;
  const shY = -25;
  const legA = Math.sin(step) * 5.5;

  ctx.beginPath();
  ctx.moveTo(0, hipY); ctx.lineTo(-3 - legA, 0);
  ctx.moveTo(0, hipY); ctx.lineTo(3 + legA, 0);
  ctx.moveTo(0, hipY); ctx.lineTo(shX, shY);
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(shX + headTilt * 2, shY - 5.5, 4.6, 0, Math.PI * 2);
  ctx.stroke();

  ctx.beginPath();
  if (arms === 'walk') {
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX - 5 + legA * 0.7, shY + 11);
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX + 5 - legA * 0.7, shY + 11);
  } else if (arms === 'scope') {
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX + 9, shY + 1);
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX + 7, shY + 8);
  } else if (arms === 'coffee') {
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX - 4, shY + 10);
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX + 7, shY - 3);
  } else if (arms === 'cheer') {
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX - 7, shY - 7);
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX + 7, shY - 7);
  } else if (arms === 'panic') {
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX - 8, shY - 6);
    ctx.moveTo(shX, shY + 2); ctx.lineTo(shX + 9, shY - 4);
  }
  ctx.stroke();
  ctx.restore();
}

/**
 * Topógrafo de palito observando no teodolito e parando de vez em quando para tomar café.
 */
export function drawSurveyor(ctx, m, tSec) {
  const sx = m.tx - 19;
  const sy = m.groundY_T;
  const cycle = tSec % 18;

  let lean = 0.65;
  let arms = 'scope';
  let coffeeSip = 0;

  if (cycle > 13.5 && cycle < 16.9) {
    const cp = (cycle - 13.5) / 3.4;
    const easeUp = cp < 0.16 ? cp / 0.16 : cp > 0.84 ? (1 - cp) / 0.16 : 1;
    lean = lerp(0.65, -0.05, easeUp);
    arms = easeUp > 0.45 ? 'coffee' : 'walk';
    coffeeSip = easeUp;
  } else {
    lean = 0.62 + Math.sin(tSec * 2.2) * 0.06;
  }

  drawStickBase(ctx, sx, sy, { scale: 0.96, lean, step: 0, arms, headTilt: lean > 0.3 ? 1.1 : 0 });

  if (coffeeSip > 0.45) {
    const sipLift = Math.sin(tSec * 4.5) * 1.6;
    const mx = sx + 7;
    const my = sy - 27 + sipLift;
    ctx.save();
    ctx.strokeStyle = '#78350f';
    ctx.fillStyle = '#fef3c7';
    ctx.lineWidth = 1.5;
    ctx.fillRect(mx - 3, my - 3.5, 6.5, 6.5);
    ctx.strokeRect(mx - 3, my - 3.5, 6.5, 6.5);
    ctx.beginPath();
    ctx.arc(mx + 3.8, my - 0.3, 2, -Math.PI / 2, Math.PI / 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(100, 116, 139, 0.72)';
    ctx.lineWidth = 1.15;
    for (let i = 0; i < 2; i++) {
      const ph = ((tSec * 1.4 + i * 0.5) % 1);
      const wy = my - 5 - ph * 11;
      const wx = mx + (i === 0 ? -1.5 : 2) + Math.sin(ph * Math.PI * 3) * 2;
      ctx.globalAlpha = (1 - ph) * 0.85;
      ctx.beginPath();
      ctx.moveTo(wx, wy + 3);
      ctx.quadraticCurveTo(wx + 2.5, wy, wx - 1, wy - 3.5);
      ctx.stroke();
    }
    ctx.restore();
    if (cycle > 14.6 && cycle < 16.3) {
      miniText(ctx, 'café ☕', sx - 2, sy - 46, Math.min(1, (16.3 - cycle) * 1.4), '#92400e', 11.5);
    }
  }
}

export function drawSketchedPigeon(ctx, x, y, dir = -1, flap = 0, peck = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.strokeStyle = '#334155';
  ctx.fillStyle = '#e2e8f0';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';

  ctx.beginPath();
  ctx.moveTo(-1, -4); ctx.lineTo(-2, 0);
  ctx.moveTo(2, -4); ctx.lineTo(2, 0);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, -6.5, 6.2, 4.2, -0.15, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-5.5, -6); ctx.lineTo(-10, -8.5); ctx.lineTo(-7.5, -4);
  ctx.stroke();

  const hx = 5.5 + peck * 1.5;
  const hy = -10.5 + peck * 4.5;
  ctx.beginPath();
  ctx.arc(hx, hy, 3.1, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx + 3, hy); ctx.lineTo(hx + 6.5, hy + 1); ctx.lineTo(hx + 3, hy + 1.8);
  ctx.stroke();

  if (Math.abs(flap) > 0.05) {
    ctx.beginPath();
    ctx.moveTo(-1, -8);
    ctx.quadraticCurveTo(1, -16 - flap * 7, -7, -14 - flap * 5);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawSketchedCat(ctx, x, y, dir = 1, pose = 'creep', t = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(dir, 1);
  ctx.strokeStyle = '#1f2937';
  ctx.fillStyle = '#cbd5e1';
  ctx.lineWidth = 1.7;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const bodyY = pose === 'splat' ? -3.5 : pose === 'crouch' ? -6.5 : -9;
  const bodyRx = pose === 'splat' ? 11.5 : pose === 'leap' ? 10.5 : 8.5;
  const bodyRy = pose === 'splat' ? 3 : 4.2;

  ctx.beginPath();
  const tailWag = Math.sin(t * 14) * (pose === 'crouch' ? 5 : 2.5);
  ctx.moveTo(-bodyRx + 1, bodyY);
  ctx.quadraticCurveTo(-bodyRx - 6, bodyY - 6 + tailWag, -bodyRx - 9, bodyY - 11 + tailWag);
  ctx.stroke();

  ctx.beginPath();
  ctx.ellipse(0, bodyY, bodyRx, bodyRy, pose === 'leap' ? -0.28 : 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();

  ctx.beginPath();
  if (pose === 'leap') {
    ctx.moveTo(6, bodyY); ctx.lineTo(13, bodyY - 5);
    ctx.moveTo(-6, bodyY + 1); ctx.lineTo(-12, bodyY + 5);
  } else if (pose === 'splat') {
    ctx.moveTo(9, -2); ctx.lineTo(15, -1);
    ctx.moveTo(-9, -2); ctx.lineTo(-14, -1);
  } else {
    const w = Math.sin(t * 12) * 2.5;
    ctx.moveTo(-5, bodyY + 3); ctx.lineTo(-5 - w, 0);
    ctx.moveTo(5, bodyY + 3); ctx.lineTo(5 + w, 0);
  }
  ctx.stroke();

  const hx = bodyRx - 1;
  const hy = bodyY - (pose === 'splat' ? 2.5 : 4.5);
  ctx.beginPath();
  ctx.arc(hx, hy, 4.3, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(hx - 3, hy - 3); ctx.lineTo(hx - 3.5, hy - 8); ctx.lineTo(hx - 0.3, hy - 4);
  ctx.moveTo(hx + 0.5, hy - 4); ctx.lineTo(hx + 3.2, hy - 8); ctx.lineTo(hx + 3.5, hy - 2.8);
  ctx.stroke();
  ctx.restore();
}
