import { renderExerciseSketch } from './sketchDraw.js';
import { playPencilSketchSound, playEraserSound, playWriteSound } from './paperAudio.js';

/**
 * SketchAnimator — Animação artesanal de desenho à mão no caderno (lápis -> traços -> anotações)
 * e efeito de borracha escolar apagando o croqui anterior antes de redesenhar (TopoLab 3D).
 */

const activeRuns = new WeakMap();

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const easeInOut = (t) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2);

function makeLayerCanvas(W, H, dpr) {
  const c = document.createElement('canvas');
  c.width = Math.round(W * dpr);
  c.height = Math.round(H * dpr);
  return c;
}

function drawPencilCursor(ctx, x, y, wobble = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.62 + wobble * 0.08);
  ctx.shadowColor = 'rgba(15, 23, 42, 0.22)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 5;

  // Ponta de grafite tocando (0, 0)
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(10, -4);
  ctx.lineTo(10, 4);
  ctx.closePath();
  ctx.fillStyle = '#e7c9a9';
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(4.2, -1.7);
  ctx.lineTo(4.2, 1.7);
  ctx.closePath();
  ctx.fillStyle = '#1f2937';
  ctx.fill();

  // Corpo amarelo do lápis
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(10, -4.2, 46, 8.4);
  ctx.fillStyle = '#fbbf24';
  ctx.fillRect(10, -1.5, 46, 3);

  // Virola metálica + borrachinha na ponta
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(56, -4.2, 6, 8.4);
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(62, -4, 7, 8);
  ctx.restore();
}

function drawPenCursor(ctx, x, y, wobble = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.56 + wobble * 0.06);
  ctx.shadowColor = 'rgba(15, 23, 42, 0.2)';
  ctx.shadowBlur = 5;
  ctx.shadowOffsetX = 3;
  ctx.shadowOffsetY = 4;

  // Ponta metálica da caneta esferográfica azul
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(11, -3.4);
  ctx.lineTo(11, 3.4);
  ctx.closePath();
  ctx.fillStyle = '#e2e8f0';
  ctx.fill();

  ctx.beginPath();
  ctx.arc(0.8, 0, 1.3, 0, Math.PI * 2);
  ctx.fillStyle = '#1d4ed8';
  ctx.fill();

  // Corpo azul translúcido
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(11, -3.6, 50, 7.2);
  ctx.fillStyle = '#60a5fa';
  ctx.fillRect(11, -1.2, 50, 2.2);
  ctx.fillStyle = '#1e3a8a';
  ctx.fillRect(61, -3.6, 6, 7.2);
  ctx.restore();
}

function drawEraserCursor(ctx, x, y, tilt = 0) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.32 + tilt * 0.12);
  ctx.shadowColor = 'rgba(15, 23, 42, 0.26)';
  ctx.shadowBlur = 7;
  ctx.shadowOffsetX = 4;
  ctx.shadowOffsetY = 6;

  // Borracha escolar bicolor (rosa + azul)
  ctx.fillStyle = '#f472b6';
  ctx.beginPath();
  ctx.roundRect(-22, -11, 28, 22, [4, 0, 0, 4]);
  ctx.fill();

  ctx.fillStyle = '#3b82f6';
  ctx.beginPath();
  ctx.roundRect(6, -11, 16, 22, [0, 4, 4, 0]);
  ctx.fill();

  ctx.strokeStyle = 'rgba(15, 23, 42, 0.22)';
  ctx.lineWidth = 1.2;
  ctx.strokeRect(-22, -11, 44, 22);
  ctx.restore();
}

function samplePolyline(pts, t) {
  const segs = pts.length - 1;
  const scaled = clamp01(t) * segs;
  const idx = Math.min(segs - 1, Math.floor(scaled));
  const local = scaled - idx;
  const [x1, y1] = pts[idx];
  const [x2, y2] = pts[idx + 1];
  return [x1 + (x2 - x1) * local, y1 + (y2 - y1) * local];
}

export function cancelSketchAnimation(canvas) {
  const prev = activeRuns.get(canvas);
  if (prev) {
    prev.cancelled = true;
    if (prev.raf) cancelAnimationFrame(prev.raf);
    activeRuns.delete(canvas);
  }
}

/**
 * Executa a animação completa do croqui:
 *  - Se `eraseFirst: true` e já houver desenho anterior: borracha apagando + farelos + som
 *  - Fase 1 (Lápis): terreno + estrutura + teodolito
 *  - Fase 2 (Traços): zênite + linha D + visadas + arcos
 *  - Fase 3 (Informações): cotas e ângulos escritos por último
 */
export function animateSketch(canvas, ex, opts = {}) {
  cancelSketchAnimation(canvas);

  const {
    eraseFirst = false,
    sound = true,
    highlightSteps = false,
    onLabelsStart = null,
    onDone = null,
  } = opts;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const W = canvas.clientWidth || 720;
  const H = canvas.clientHeight || 390;
  const targetW = Math.round(W * dpr);
  const targetH = Math.round(H * dpr);

  // Snapshot do croqui anterior antes de redimensionar/limpar (para efeito borracha)
  let prevLayer = null;
  if (eraseFirst && canvas.width > 0 && canvas.height > 0) {
    prevLayer = makeLayerCanvas(W, H, dpr);
    const pctx = prevLayer.getContext('2d');
    pctx.drawImage(canvas, 0, 0, prevLayer.width, prevLayer.height);
  }

  if (canvas.width !== targetW || canvas.height !== targetH) {
    canvas.width = targetW;
    canvas.height = targetH;
  }

  // Pré-renderiza as 3 camadas offscreen com a mesma semente RNG
  const cSketch = makeLayerCanvas(W, H, dpr);
  const cGeom = makeLayerCanvas(W, H, dpr);
  const cLabels = makeLayerCanvas(W, H, dpr);
  const m = renderExerciseSketch(cSketch, ex, { width: W, height: H, dpr, highlightSteps, layers: { sketch: true, geometry: false, labels: false } });
  renderExerciseSketch(cGeom, ex, { width: W, height: H, dpr, highlightSteps, layers: { sketch: false, geometry: true, labels: false } });
  renderExerciseSketch(cLabels, ex, { width: W, height: H, dpr, highlightSteps, layers: { sketch: false, geometry: false, labels: true } });

  const eraseDur = prevLayer ? 420 : 0;
  const sketchDur = prevLayer ? 450 : 540;
  const geomDur = prevLayer ? 330 : 400;
  const labelDur = prevLayer ? 340 : 400;

  const t0Erase = 0;
  const t0Sketch = eraseDur;
  const t0Geom = t0Sketch + sketchDur;
  const t0Label = t0Geom + geomDur;
  const totalDur = t0Label + labelDur;

  // Caminho zig-zag da borracha cobrindo toda a folha útil
  const erasePts = [
    [W * 0.08, H * 0.14], [W * 0.92, H * 0.22],
    [W * 0.10, H * 0.42], [W * 0.92, H * 0.50],
    [W * 0.08, H * 0.72], [W * 0.94, H * 0.84],
  ];
  const crumbs = [];

  const run = { cancelled: false, raf: 0 };
  activeRuns.set(canvas, run);

  const ctx = canvas.getContext('2d');
  const startTime = performance.now();
  let soundStage = -1;
  let labelsNotified = false;
  let lastEraseT = 0;

  function step(now) {
    if (run.cancelled) return;
    const elapsed = now - startTime;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);

    // FASE 0: Borracha apagando o croqui anterior
    if (elapsed < t0Sketch && prevLayer) {
      if (soundStage < 0) {
        soundStage = 0;
        if (sound) playEraserSound(eraseDur / 1000);
      }
      const p = clamp01((elapsed - t0Erase) / eraseDur);
      const [exX, exY] = samplePolyline(erasePts, p);
      const [prevX, prevY] = samplePolyline(erasePts, lastEraseT);
      lastEraseT = p;

      const ectx = prevLayer.getContext('2d');
      ectx.save();
      ectx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ectx.globalCompositeOperation = 'destination-out';
      ectx.lineCap = 'round';
      ectx.lineJoin = 'round';
      ectx.lineWidth = Math.max(96, H * 0.30);
      const segs = erasePts.length - 1;
      const iPrev = Math.min(segs - 1, Math.floor(lastEraseT * segs));
      const iCurr = Math.min(segs - 1, Math.floor(p * segs));
      ectx.beginPath();
      ectx.moveTo(prevX, prevY);
      for (let i = iPrev + 1; i <= iCurr; i++) {
        ectx.lineTo(erasePts[i][0], erasePts[i][1]);
      }
      ectx.lineTo(exX, exY);
      ectx.stroke();
      if (p > 0.96) ectx.clearRect(0, 0, W, H);
      ectx.restore();

      ctx.drawImage(prevLayer, 0, 0, W, H);

      // Farelos sutis de borracha caindo
      if (Math.random() < 0.65) {
        crumbs.push({
          x: exX + (Math.random() - 0.5) * 26,
          y: exY + (Math.random() - 0.5) * 16,
          vy: 0.4 + Math.random() * 0.8,
          r: 1.3 + Math.random() * 1.5,
          a: 0.55,
        });
      }
      ctx.save();
      for (const c of crumbs) {
        c.y += c.vy;
        c.a *= 0.94;
        ctx.fillStyle = `rgba(148, 163, 184, ${c.a.toFixed(2)})`;
        ctx.beginPath();
        ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      drawEraserCursor(ctx, exX, exY, Math.sin(p * Math.PI * 10));
      run.raf = requestAnimationFrame(step);
      return;
    }

    // FASE 1: Lápis desenhando terreno + teodolito + estrutura
    if (elapsed < t0Geom) {
      if (soundStage < 1) {
        soundStage = 1;
        if (sound) playPencilSketchSound(sketchDur / 1000);
      }
      const p = easeInOut(clamp01((elapsed - t0Sketch) / sketchDur));
      const clipX = W * (0.02 + p * 0.96);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, clipX, H);
      ctx.clip();
      ctx.drawImage(cSketch, 0, 0, W, H);
      ctx.restore();

      // Ponta do lápis acompanhando a região sendo esboçada (solo -> teodolito -> prédio)
      const isBuilding = clipX > m.bx - 12 && clipX < m.rightX + 18;
      const penY = isBuilding
        ? m.bTopY + (m.bBaseY - m.bTopY) * (0.5 + 0.42 * Math.sin(p * Math.PI * 14))
        : m.eyeY + 22 + Math.sin(p * Math.PI * 10) * 18;
      drawPencilCursor(ctx, Math.min(W - 20, clipX), penY, Math.sin(p * Math.PI * 16));
      run.raf = requestAnimationFrame(step);
      return;
    }

    // FASE 2: Traços geométricos (zênite, linha D, visadas e arcos)
    ctx.drawImage(cSketch, 0, 0, W, H);
    if (elapsed < t0Label) {
      if (soundStage < 2) {
        soundStage = 2;
        if (sound) playPencilSketchSound(geomDur / 1000);
      }
      const p = easeInOut(clamp01((elapsed - t0Geom) / geomDur));
      const sweepR = Math.hypot(W, H) * p * 0.92;

      ctx.save();
      ctx.beginPath();
      ctx.arc(m.tx, m.eyeY, sweepR, 0, Math.PI * 2);
      ctx.clip();
      ctx.drawImage(cGeom, 0, 0, W, H);
      ctx.restore();

      const penX = m.tx + (m.rx - m.tx) * p;
      const penY = m.eyeY + (m.bTopY - m.eyeY) * p * 0.65 + Math.sin(p * Math.PI * 6) * 14;
      drawPenCursor(ctx, Math.min(W - 24, penX), penY, Math.sin(p * Math.PI * 12));
      run.raf = requestAnimationFrame(step);
      return;
    }

    // FASE 3: Informações / cotas escritas após o croqui
    ctx.drawImage(cGeom, 0, 0, W, H);
    if (elapsed < totalDur) {
      if (soundStage < 3) {
        soundStage = 3;
        if (sound) playWriteSound();
      }
      if (!labelsNotified) {
        labelsNotified = true;
        onLabelsStart?.();
      }
      const p = easeInOut(clamp01((elapsed - t0Label) / labelDur));
      const clipX = W * (0.08 + p * 0.92);

      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, clipX, H);
      ctx.clip();
      ctx.drawImage(cLabels, 0, 0, W, H);
      ctx.restore();

      const penY = m.eyeY - 20 + Math.sin(p * Math.PI * 8) * 28;
      drawPenCursor(ctx, Math.min(W - 18, clipX), penY, Math.sin(p * Math.PI * 14));
      run.raf = requestAnimationFrame(step);
      return;
    }

    // Final: composição limpa definitiva
    if (!labelsNotified) {
      labelsNotified = true;
      onLabelsStart?.();
    }
    ctx.drawImage(cLabels, 0, 0, W, H);
    activeRuns.delete(canvas);
    onDone?.();
  }

  run.raf = requestAnimationFrame(step);
}
