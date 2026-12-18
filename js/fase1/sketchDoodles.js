import { renderExerciseSketch } from './sketchDraw.js';
import {
  lerp, sampleGround, miniText, drawStickBase,
  drawSurveyor, drawSketchedPigeon, drawSketchedCat,
} from './sketchDoodleActors.js';

/**
 * SketchDoodles — Cenas cômicas raras (~1x por minuto) em estilo croqui a lápis,
 * com entradas e saídas naturais pelas bordas da folha:
 *  - Pombo chega voando e pousa no topo; gato entra pela lateral, escala a torre, dá o bote e erra;
 *  - Pessoa entra pela lateral, tropeça numa pedrinha e rola ladeira abaixo, depois sai andando;
 *  - Criança entra correndo com papelão, escorrega no barranco, comemora e sai correndo.
 */

function drawCatPigeonGag(ctx, m, ex, p, tSec) {
  const { W, bx, rightX, bTopY, bBaseY, groundPts } = m;
  const canClimb = !['wind_turbine', 'windmill'].includes(ex.target?.id);
  const roofY = canClimb ? (ex.target?.id === 'lighthouse' ? bTopY + 21 : bTopY - 1) : bBaseY;
  const perchX = canClimb ? bx + 16 : bx - 52;
  const climbX = canClimb ? rightX + 1 : bx - 4;
  const edgeX = W + 28;

  // --- POMBO: entra voando da borda esquerda -> pousa no topo -> escapa voando pela esquerda ---
  if (p < 0.78) {
    let px, py, pDir = 1, flap = 0, peck = 0;
    if (p < 0.20) {
      // Voa e plana vindo de fora da tela à esquerda até pousar no topo
      const fp = p / 0.20;
      px = lerp(-24, perchX, fp);
      py = lerp(Math.max(24, roofY - 52), roofY, fp * fp) - Math.sin(fp * Math.PI) * 16;
      flap = fp < 0.78 ? Math.sin(fp * Math.PI * 10) : 0.2;
    } else if (p < 0.56) {
      // Bica tranquilo em cima da torre/prédio
      px = perchX;
      py = roofY;
      pDir = 1;
      peck = Math.max(0, Math.sin(tSec * 7.5) - 0.52) * 2;
    } else {
      // Dá um voo tranquilo por cima do bote do gato e vai embora pela esquerda
      const ep = (p - 0.56) / 0.22;
      px = lerp(perchX, -28, ep);
      py = roofY - Math.sin(Math.min(1, ep * 1.4) * Math.PI * 0.5) * 44 - ep * 18;
      pDir = -1;
      flap = Math.sin(ep * Math.PI * 14);
      if (ep < 0.45) miniText(ctx, 'pruu!', px, py - 20, 0.9, '#1d4ed8', 11.5);
    }
    drawSketchedPigeon(ctx, px, py, pDir, flap, peck);
  }

  // --- GATO: entra pela direita -> escala a parede -> espreita -> bote fracassado -> desce e sai ---
  if (p > 0.14) {
    const gRightY = sampleGround(groundPts, edgeX).y;
    let cx = edgeX, cy = gRightY, cDir = -1, pose = 'creep', rot = 0;

    if (p < 0.28) {
      // Caminha entrando da borda direita até a base da torre
      const wp = (p - 0.14) / 0.14;
      cx = lerp(edgeX, climbX, wp);
      cy = sampleGround(groundPts, cx).y;
    } else if (canClimb && p < 0.42) {
      // Escala a lateral da torre/prédio até o topo!
      const cp = (p - 0.28) / 0.14;
      cx = climbX;
      cy = lerp(bBaseY, roofY, cp);
      rot = Math.PI / 2;
      cDir = -1;
    } else if (p < 0.50) {
      // Anda na ponta do telhado e agacha balançando o rabo
      const sp = (p - (canClimb ? 0.42 : 0.28)) / (canClimb ? 0.08 : 0.22);
      const waitX = lerp(climbX, perchX, 0.46);
      cx = lerp(climbX - 4, waitX, Math.min(1, sp * 1.5));
      cy = roofY;
      pose = sp > 0.55 ? 'crouch' : 'creep';
    } else if (p < 0.62) {
      // Dá o bote parabólico na direção do pombo (que já levantou voo!)
      const lp = (p - 0.50) / 0.12;
      cx = lerp(lerp(climbX, perchX, 0.46), perchX - 2, lp);
      cy = roofY - Math.sin(lp * Math.PI) * 20;
      pose = 'leap';
    } else if (p < 0.76) {
      // Cai estatelado na ponta do telhado
      cx = perchX - 2;
      cy = roofY;
      pose = 'splat';
      miniText(ctx, 'ploft! ...', cx, cy - 18, 0.9, '#b91c1c', 11.5);
    } else if (p < 0.84) {
      // Levanta e volta trotando até a borda direita do telhado
      const rp = (p - 0.76) / 0.08;
      cx = lerp(perchX - 2, climbX - 3, rp);
      cy = roofY;
      cDir = 1;
    } else if (canClimb && p < 0.92) {
      // Desce a parede da torre
      const dp = (p - 0.84) / 0.08;
      cx = climbX;
      cy = lerp(roofY, bBaseY, dp);
      rot = Math.PI / 2;
      cDir = 1;
    } else {
      // Sai andando para fora da folha à direita
      const op = (p - (canClimb ? 0.92 : 0.84)) / (canClimb ? 0.08 : 0.16);
      cx = lerp(climbX, edgeX, op);
      cy = sampleGround(groundPts, cx).y;
      cDir = 1;
    }

    ctx.save();
    ctx.translate(cx, cy);
    if (rot) ctx.rotate(rot);
    drawSketchedCat(ctx, 0, 0, cDir, pose, tSec);
    ctx.restore();
  }
}

function drawTripGag(ctx, m, p, tSec) {
  const { W, tx, bx, groundPts } = m;
  const yLeft = sampleGround(groundPts, tx + 30).y;
  const yRight = sampleGround(groundPts, bx - 20).y;
  const goRight = yRight >= yLeft - 6;
  const enterX = goRight ? -24 : W + 24;
  const exitX = goRight ? W + 26 : -26;
  const dir = goRight ? 1 : -1;
  const rockX = goRight ? lerp(tx + 36, bx - 30, 0.28) : lerp(bx - 30, tx + 36, 0.28);
  const stopX = goRight ? bx - 34 : tx + 40;
  const rockG = sampleGround(groundPts, rockX);

  // Pedrinha discreta na ladeira (surge e some suavemente nas pontas da cena)
  const rockAlpha = p < 0.08 ? p / 0.08 : p > 0.92 ? (1 - p) / 0.08 : 1;
  ctx.save();
  ctx.globalAlpha = rockAlpha;
  ctx.strokeStyle = '#475569';
  ctx.fillStyle = '#cbd5e1';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.ellipse(rockX, rockG.y - 2, 4.2, 2.5, 0, 0, Math.PI * 2);
  ctx.fill(); ctx.stroke();
  ctx.restore();

  if (p < 0.34) {
    // Entra andando desde a borda externa da folha até a pedrinha
    const wp = p / 0.34;
    const x = lerp(enterX, rockX - dir * 5, wp);
    const g = sampleGround(groundPts, x);
    drawStickBase(ctx, x, g.y, { scale: 0.85, lean: dir * 0.14, step: wp * 26, arms: 'walk' });
  } else if (p < 0.43) {
    // Tropeço na pedrinha
    const tp = (p - 0.34) / 0.09;
    const x = lerp(rockX - dir * 4, rockX + dir * 16, tp);
    const g = sampleGround(groundPts, x);
    drawStickBase(ctx, x, g.y - Math.sin(tp * Math.PI) * 10, { scale: 0.85, lean: dir * 0.85, step: 3, arms: 'panic' });
    miniText(ctx, 'opa!', x, g.y - 40, 0.95, '#b91c1c', 12.5);
  } else if (p < 0.68) {
    // Rola cambalhotas ladeira abaixo
    const rp = (p - 0.43) / 0.25;
    const x = lerp(rockX + dir * 16, stopX, rp);
    const g = sampleGround(groundPts, x);
    ctx.save();
    ctx.translate(x, g.y - 10);
    ctx.rotate(dir * rp * Math.PI * 5.2);
    drawStickBase(ctx, 0, 12, { scale: 0.82, lean: 0.2, step: rp * 20, arms: 'panic' });
    ctx.restore();
    ctx.save();
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(x - dir * 8, g.y - 11, 12, 0.3, 1.5);
    ctx.stroke();
    ctx.restore();
  } else if (p < 0.82) {
    // Sentado tonto por um instante
    const g = sampleGround(groundPts, stopX);
    drawStickBase(ctx, stopX, g.y + 4, { scale: 0.82, lean: -dir * 0.15, step: 0, arms: 'walk' });
    miniText(ctx, '✦', stopX + Math.cos(tSec * 8) * 7, g.y - 29 + Math.sin(tSec * 8) * 2.5, 0.9, '#d97706', 11);
    miniText(ctx, 'ai...', stopX, g.y - 38, 0.85, '#64748b', 11.5);
  } else {
    // Levanta e sai andando para fora da folha
    const op = (p - 0.82) / 0.18;
    const x = lerp(stopX, exitX, op);
    const g = sampleGround(groundPts, x);
    drawStickBase(ctx, x, g.y, { scale: 0.85, lean: dir * 0.14, step: op * 18, arms: 'walk' });
  }
}

function drawCardboardKidGag(ctx, m, p) {
  const { W, tx, bx, groundPts } = m;
  const yLeft = sampleGround(groundPts, tx + 30).y;
  const yRight = sampleGround(groundPts, bx - 20).y;
  const goRight = yRight >= yLeft - 6;
  const enterX = goRight ? -22 : W + 22;
  const exitX = goRight ? W + 24 : -24;
  const dir = goRight ? 1 : -1;
  const crestX = goRight ? tx + 36 : bx - 28;
  const bottomX = goRight ? bx - 32 : tx + 40;

  if (p < 0.28) {
    // Entra correndo desde a borda externa da folha carregando o papelão
    const wp = p / 0.28;
    const x = lerp(enterX, crestX, wp);
    const g = sampleGround(groundPts, x);
    drawStickBase(ctx, x, g.y, { scale: 0.68, lean: dir * 0.18, step: wp * 28, arms: 'walk' });
    ctx.save();
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.fillRect(x + dir * 4 - 8, g.y - 12, 16, 4);
    ctx.strokeRect(x + dir * 4 - 8, g.y - 12, 16, 4);
    ctx.restore();
  } else if (p < 0.68) {
    // Escorrega no barranco em cima do papelão
    const sp = (p - 0.28) / 0.40;
    const ease = sp < 0.75 ? (sp / 0.75) * (sp / 0.75) * 0.82 : 0.82 + ((sp - 0.75) / 0.25) * 0.18;
    const x = lerp(crestX, bottomX, ease);
    const g = sampleGround(groundPts, x);

    ctx.save();
    ctx.translate(x, g.y - 2);
    ctx.rotate(g.ang);
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.5;
    ctx.fillRect(-13, -3.5, 26, 4.5);
    ctx.strokeRect(-13, -3.5, 26, 4.5);

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-2, -4); ctx.lineTo(dir * 7, -4);
    ctx.moveTo(-2, -4); ctx.lineTo(-dir * 4, -14);
    ctx.moveTo(-dir * 4, -12); ctx.lineTo(-dir * 9, -20);
    ctx.moveTo(-dir * 4, -12); ctx.lineTo(dir * 2, -21);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(-dir * 4.5, -18, 3.6, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-dir * 16, -6); ctx.lineTo(-dir * 26, -6);
    ctx.moveTo(-dir * 14, -12); ctx.lineTo(-dir * 22, -12);
    ctx.stroke();
    ctx.restore();

    if (sp > 0.16 && sp < 0.68) miniText(ctx, 'uhuu!', x, g.y - 34, 0.95, '#b45309', 12.5);
  } else if (p < 0.80) {
    // Pula comemorando ao chegar embaixo
    const jp = (p - 0.68) / 0.12;
    const g = sampleGround(groundPts, bottomX);
    const hop = Math.abs(Math.sin(jp * Math.PI * 2)) * 7;
    ctx.save();
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.3;
    ctx.fillRect(bottomX - 11, g.y - 3, 22, 3.5);
    ctx.strokeRect(bottomX - 11, g.y - 3, 22, 3.5);
    ctx.restore();
    drawStickBase(ctx, bottomX, g.y - 3 - hop, { scale: 0.68, lean: 0, step: 0, arms: 'cheer' });
  } else {
    // Pega o papelão de volta e sai correndo para fora da tela
    const op = (p - 0.80) / 0.20;
    const x = lerp(bottomX, exitX, op);
    const g = sampleGround(groundPts, x);
    drawStickBase(ctx, x, g.y, { scale: 0.68, lean: dir * 0.2, step: op * 24, arms: 'walk' });
    ctx.save();
    ctx.fillStyle = '#d97706';
    ctx.strokeStyle = '#78350f';
    ctx.lineWidth = 1.4;
    ctx.fillRect(x + dir * 4 - 8, g.y - 12, 16, 4);
    ctx.strokeRect(x + dir * 4 - 8, g.y - 12, 16, 4);
    ctx.restore();
  }
}

export function createSketchDoodleLoop() {
  let raf = 0;
  let baseCanvas = null;
  let targetCanvas = null;
  let currentEx = null;
  let metrics = null;
  let dpr = 1;
  let startTime = 0;
  let gagQueue = ['cat_pigeon', 'cardboard_kid', 'trip_slope'];
  let gagIdx = 0;
  let activeGag = null;
  let nextGagAt = 0;

  function buildBase(canvas, ex, opts = {}) {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = canvas.clientWidth || 720;
    const H = canvas.clientHeight || 390;
    baseCanvas = document.createElement('canvas');
    baseCanvas.width = Math.round(W * dpr);
    baseCanvas.height = Math.round(H * dpr);
    metrics = renderExerciseSketch(baseCanvas, ex, { ...opts, width: W, height: H, dpr });
  }

  function tick(now) {
    if (!targetCanvas || !baseCanvas || !metrics) return;
    const tSec = (now - startTime) / 1000;
    const { W, H } = metrics;
    const ctx = targetCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(baseCanvas, 0, 0, W, H);

    drawSurveyor(ctx, metrics, tSec);

    // Eventos bem raros (~1 vez por minuto se o aluno permanecer na cena)
    if (!activeGag && now >= nextGagAt) {
      const kind = gagQueue[gagIdx % gagQueue.length];
      gagIdx += 1;
      const dur = kind === 'cat_pigeon' ? 9600 : kind === 'trip_slope' ? 8400 : 8000;
      activeGag = { kind, startAt: now, dur };
    }
    if (activeGag) {
      const p = (now - activeGag.startAt) / activeGag.dur;
      if (p >= 1) {
        activeGag = null;
        nextGagAt = now + 55000 + Math.random() * 25000;
      } else if (activeGag.kind === 'cat_pigeon') {
        drawCatPigeonGag(ctx, metrics, currentEx, p, tSec);
      } else if (activeGag.kind === 'trip_slope') {
        drawTripGag(ctx, metrics, p, tSec);
      } else {
        drawCardboardKidGag(ctx, metrics, p);
      }
    }

    raf = requestAnimationFrame(tick);
  }

  return {
    start(canvas, ex, opts = {}) {
      this.stop();
      targetCanvas = canvas;
      currentEx = ex;
      buildBase(canvas, ex, opts);
      gagQueue = ['cat_pigeon', 'cardboard_kid', 'trip_slope'].sort(() => Math.random() - 0.5);
      gagIdx = 0;
      activeGag = null;
      startTime = performance.now();
      nextGagAt = startTime + 50000 + Math.random() * 20000; // ~50 a 70 s (~1 minuto)
      raf = requestAnimationFrame(tick);
    },
    refreshBase(canvas, ex, opts = {}) {
      if (!raf) {
        this.start(canvas, ex, opts);
        return;
      }
      targetCanvas = canvas;
      currentEx = ex;
      buildBase(canvas, ex, opts);
    },
    stop() {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      activeGag = null;
    },
  };
}
