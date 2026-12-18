import { fmtBR } from './exerciseGenerator.js';
import { drawSketchedTarget } from './sketchTargets.js';
import { drawHighlightFills, drawHighlightMarks } from './sketchHighlights.js';

/**
 * SketchDraw — Renderizador 2D em estilo croqui à mão livre (lápis grafite + caneta azul/vermelha)
 * sobre folha de caderno pautado, com posicionamento de rótulos Z₁ / Z₂ / D livre de sobreposição.
 */

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function sketchLine(ctx, x1, y1, x2, y2, rng, { color = '#3f444e', width = 2, jitter = 1.2, passes = 1 } = {}) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const steps = Math.max(3, Math.round(dist / 26));
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let p = 0; p < passes; p++) {
    ctx.beginPath();
    ctx.moveTo(x1 + (rng() - 0.5) * jitter * 0.6, y1 + (rng() - 0.5) * jitter * 0.6);
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const j = (rng() - 0.5) * jitter * 2;
      const nx = -(y2 - y1) / (dist || 1);
      const ny = (x2 - x1) / (dist || 1);
      ctx.lineTo(x1 + (x2 - x1) * t + nx * j, y1 + (y2 - y1) * t + ny * j);
    }
    ctx.lineTo(x2 + (rng() - 0.5) * jitter * 0.6, y2 + (rng() - 0.5) * jitter * 0.6);
    ctx.stroke();
  }
  ctx.restore();
}

function sketchDashed(ctx, x1, y1, x2, y2, rng, { color = '#c53b3b', width = 2, dash = 18, gap = 11 } = {}) {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / (dist || 1);
  const uy = (y2 - y1) / (dist || 1);
  for (let d = 0; d < dist; d += dash + gap) {
    const end = Math.min(dist, d + dash);
    sketchLine(ctx, x1 + ux * d, y1 + uy * d, x1 + ux * end, y1 + uy * end, rng, {
      color, width, jitter: 0.85, passes: 1,
    });
  }
}

function sketchRect(ctx, x, y, w, h, rng, opts) {
  sketchLine(ctx, x, y, x + w, y, rng, opts);
  sketchLine(ctx, x + w, y, x + w, y + h, rng, opts);
  sketchLine(ctx, x + w, y + h, x, y + h, rng, opts);
  sketchLine(ctx, x, y + h, x, y, rng, opts);
}

function sketchGround(ctx, pts, rng) {
  ctx.save();
  ctx.strokeStyle = '#4b5563';
  ctx.lineWidth = 2.1;
  ctx.lineCap = 'round';
  for (let pass = 0; pass < 2; pass++) {
    ctx.globalAlpha = pass === 0 ? 0.9 : 0.42;
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1] + pass * 2);
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i][0] + pts[i + 1][0]) / 2;
      const my = (pts[i][1] + pts[i + 1][1]) / 2;
      ctx.quadraticCurveTo(pts[i][0] + (rng() - 0.5) * 3, pts[i][1] + (rng() - 0.5) * 3 + pass * 2, mx, my + pass * 2);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last[0], last[1] + pass * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function sketchTheodolite(ctx, tx, groundY, eyeY, rng) {
  sketchLine(ctx, tx, eyeY + 7, tx - 13, groundY, rng, { color: '#272c36', width: 2.1, jitter: 0.7 });
  sketchLine(ctx, tx, eyeY + 7, tx + 13, groundY, rng, { color: '#272c36', width: 2.1, jitter: 0.7 });
  sketchLine(ctx, tx, eyeY + 7, tx, groundY - 2, rng, { color: '#272c36', width: 1.5, jitter: 0.5 });
  sketchRect(ctx, tx - 8, eyeY - 6, 16, 12, rng, { color: '#1f2937', width: 2, jitter: 0.5 });
}

function drawHandLabel(ctx, text, x, y, color = '#1e293b', size = 16.5, align = 'center', withHalo = true) {
  ctx.save();
  ctx.font = `700 ${size}px "Patrick Hand", "Segoe Print", cursive`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (withHalo) {
    const w = ctx.measureText(text).width + 8;
    const h = size + 4;
    const rx = align === 'left' ? x - 4 : align === 'right' ? x - w + 4 : x - w / 2;
    ctx.fillStyle = 'rgba(250, 246, 238, 0.9)';
    ctx.fillRect(rx, y - h / 2, w, h);
  }
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
  ctx.restore();
}

function drawZenithArcWithLeader(ctx, tx, ty, radius, targetX, targetY, label, labelPos, color = '#1d4ed8', layers = { geometry: true, labels: true }) {
  const endAng = Math.atan2(targetY - ty, targetX - tx);
  if (layers.geometry) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.85;
    ctx.beginPath();
    ctx.arc(tx, ty, radius, -Math.PI / 2, endAng, false);
    ctx.stroke();

    // Linha-guia delicada ligando um ponto limpo do arco ao rótulo sem colisão
    const anchorAng = labelPos.arcAng;
    const ax = tx + Math.cos(anchorAng) * radius;
    const ay = ty + Math.sin(anchorAng) * radius;
    ctx.strokeStyle = color;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = 1.15;
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(labelPos.x - (labelPos.align === 'left' ? 5 : 0), labelPos.y);
    ctx.stroke();
    ctx.restore();
  }
  if (layers.labels) {
    drawHandLabel(ctx, label, labelPos.x, labelPos.y, color, 16, labelPos.align || 'left', true);
  }
}

export function renderExerciseSketch(canvas, ex, options = {}) {
  const layers = options.layers || { sketch: true, geometry: true, labels: true };
  const dpr = options.dpr || Math.min(window.devicePixelRatio || 1, 2);
  const W = options.width || canvas.clientWidth || 720;
  const H = options.height || canvas.clientHeight || 390;
  if (canvas.width !== Math.round(W * dpr) || canvas.height !== Math.round(H * dpr)) {
    canvas.width = Math.round(W * dpr);
    canvas.height = Math.round(H * dpr);
  }
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, W, H);

  const rng = mulberry32(ex.seed || 42);
  const tx = Math.round(W * 0.23);
  const bx = Math.round(W * (ex.solvedLabel ? 0.68 : 0.73));
  const bw = Math.round(Math.min(108, W * 0.145));

  let groundY_T, eyeY, bTopY, bBaseY, groundPts;

  if (ex.situation === 'mid_two_triangles') {
    groundY_T = H * 0.63;
    eyeY = groundY_T - 28;
    bTopY = H * 0.26;
    bBaseY = H * 0.87;
    groundPts = [
      [W * 0.04, groundY_T - 2], [tx, groundY_T], [tx + 36, groundY_T + 8],
      [W * 0.48, H * 0.82], [W * 0.64, H * 0.93], [bx, bBaseY], [W * 0.96, bBaseY + 2],
    ];
  } else if (ex.situation === 'level_with_top') {
    groundY_T = H * 0.44;
    eyeY = groundY_T - 28;
    bTopY = eyeY;
    bBaseY = H * 0.88;
    groundPts = [
      [W * 0.04, groundY_T - 2], [tx + 24, groundY_T], [W * 0.44, H * 0.62],
      [W * 0.58, H * 0.86], [bx, bBaseY], [W * 0.96, bBaseY + 2],
    ];
  } else if (ex.situation === 'level_with_base') {
    groundY_T = H * 0.88;
    eyeY = groundY_T - 28;
    bBaseY = eyeY;
    bTopY = H * 0.24;
    groundPts = [
      [W * 0.04, groundY_T], [tx + 28, groundY_T], [W * 0.46, H * 0.85],
      [W * 0.60, bBaseY + 4], [bx, bBaseY], [W * 0.96, bBaseY],
    ];
  } else if (ex.situation === 'flat_rect_triangle') {
    groundY_T = H * 0.83;
    eyeY = groundY_T - 34;
    bTopY = H * 0.24;
    bBaseY = groundY_T;
    groundPts = [[W * 0.04, groundY_T], [W * 0.5, groundY_T + 1], [W * 0.96, groundY_T]];
  } else if (ex.situation === 'below_building') {
    groundY_T = H * 0.86;
    eyeY = groundY_T - 28;
    bTopY = H * 0.16;
    bBaseY = H * 0.56;
    groundPts = [
      [W * 0.04, groundY_T], [tx + 20, groundY_T], [W * 0.44, H * 0.78],
      [W * 0.62, H * 0.59], [bx, bBaseY], [W * 0.96, bBaseY - 1],
    ];
  } else {
    groundY_T = H * 0.34;
    eyeY = groundY_T - 28;
    bTopY = H * 0.49;
    bBaseY = H * 0.89;
    groundPts = [
      [W * 0.04, groundY_T - 2], [tx + 24, groundY_T], [W * 0.44, H * 0.54],
      [W * 0.60, H * 0.84], [bx, bBaseY], [W * 0.96, bBaseY + 2],
    ];
  }

  // 1. Terreno a lápis + estrutura variada + teodolito (sempre calcula métricas; só desenha se layers.sketch)
  const targetTypeId = ex.target?.id || 'building';
  let aimX = bx;
  let rightX = bx + bw;
  if (layers.sketch) {
    sketchGround(ctx, groundPts, rng);
    const res = drawSketchedTarget(ctx, targetTypeId, bx, bTopY, bBaseY, bw, rng, { sketchLine, sketchRect });
    aimX = res.aimX;
    rightX = res.rightX;
    sketchTheodolite(ctx, tx, groundY_T, eyeY, rng);
  } else {
    // Mantém a mesma sequência de RNG e obtém aimX/rightX desenhando em contexto mudo ou calculando
    const dummy = document.createElement('canvas').getContext('2d');
    const res = drawSketchedTarget(dummy, targetTypeId, bx, bTopY, bBaseY, bw, rng, { sketchLine, sketchRect });
    aimX = res.aimX;
    rightX = res.rightX;
  }

  // 1b. Preenchimento suave dos triângulos (modo Passo a Passo / destaque didático)
  const metrics = { tx, aimX, eyeY, bTopY, bBaseY };
  if (options.highlightSteps && layers.geometry) {
    drawHighlightFills(ctx, ex, metrics);
  }

  // 2. Linha vertical tracejada azul do Zênite (0°)
  const zenithTopY = Math.max(24, eyeY - Math.min(H * 0.42, eyeY - 26));
  if (layers.geometry) {
    sketchDashed(ctx, tx, eyeY - 10, tx, zenithTopY, rng, { color: '#2b4cc4', width: 1.7, dash: 14, gap: 11 });
  }
  if (layers.labels) {
    drawHandLabel(ctx, 'Zênite (0°)', tx, zenithTopY - 10, '#2b4cc4', 14.5, 'center', true);
  }

  // 3. Linha horizontal tracejada vermelha (referência D)
  if (layers.geometry) {
    sketchDashed(ctx, tx + 10, eyeY, aimX - 4, eyeY, rng, { color: '#c53b3b', width: 2.1, dash: 18, gap: 11 });
  }
  const dLabelX = tx + (aimX - tx) * 0.62;
  const dLabelY = ex.situation === 'level_with_base' || ex.situation === 'below_building'
    ? eyeY + 17
    : options.highlightSteps && ex.situation === 'mid_two_triangles'
      ? eyeY
      : eyeY - 16;
  if (layers.labels) {
    drawHandLabel(ctx, `D = ${ex.D} m`, dLabelX, dLabelY, '#b91c1c', 17, 'center', true);
  }

  // 4. Visadas azuis sólidas + arcos Z₁ e Z₂ com rótulos totalmente separados
  if (layers.geometry && ex.situation !== 'level_with_top') {
    sketchLine(ctx, tx + 6, eyeY, aimX, bTopY, rng, { color: '#2b4cc4', width: 2.4, jitter: 0.9 });
  }
  const ang1 = Math.atan2(bTopY - eyeY, aimX - tx);

  if (ex.situation === 'flat_rect_triangle') {
    drawZenithArcWithLeader(ctx, tx, eyeY, 40, aimX, bTopY, `Z₁ = ${fmtBR(ex.Z1, 1)}°`, {
      arcAng: (-Math.PI / 2 + ang1) / 2,
      x: tx + 52,
      y: eyeY - 46,
      align: 'left',
    }, '#1d4ed8', layers);

    if (layers.geometry) {
      ctx.save();
      ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
      ctx.fillRect(tx, eyeY, aimX - tx, bBaseY - eyeY);
      ctx.restore();
      sketchLine(ctx, aimX - 12, eyeY, aimX - 12, eyeY - 12, rng, { color: '#c53b3b', width: 1.5, jitter: 0.4 });
      sketchLine(ctx, aimX - 12, eyeY - 12, aimX, eyeY - 12, rng, { color: '#c53b3b', width: 1.5, jitter: 0.4 });
    }
    if (layers.labels) {
      drawHandLabel(ctx, `hᵢ = ${fmtBR(ex.hi, 2)} m`, tx - 58, (eyeY + bBaseY) / 2, '#b45309', 16, 'center', true);
      if (!options.highlightSteps) {
        drawHandLabel(ctx, 'retângulo (hᵢ)', dLabelX, (eyeY + bBaseY) / 2 + 1, '#92400e', 14.5, 'center', false);
      }
    }
  } else {
    if (layers.geometry && ex.situation !== 'level_with_base') {
      sketchLine(ctx, tx + 6, eyeY, aimX, bBaseY, rng, { color: '#2b4cc4', width: 2.4, jitter: 0.9 });
    }
    const ang2 = Math.atan2(bBaseY - eyeY, aimX - tx);

    const z1Y = ex.situation === 'below_building' ? Math.max(30, eyeY - 94) : Math.max(34, eyeY - 58);
    drawZenithArcWithLeader(ctx, tx, eyeY, 34, aimX, bTopY, `Z₁ = ${fmtBR(ex.Z1, 1)}°`, {
      arcAng: Math.min(ang1 - 0.12, -Math.PI / 2 + 0.42),
      x: tx + 30,
      y: z1Y,
      align: 'left',
    }, '#1d4ed8', layers);

    // Z₂ posicionado fora do interior dos triângulos para ZERO sobreposição com α₁ / α₂ / β₁ / β₂
    const z2Pos = ex.situation === 'below_building'
      ? { arcAng: -Math.PI / 2 + 0.34, x: tx + 18, y: Math.max(54, eyeY - 64), align: 'left' }
      : ex.situation === 'level_with_base'
        ? { arcAng: -0.18, x: tx + 34, y: Math.min(H - 16, eyeY + 22), align: 'left' }
        : { arcAng: Math.max(0.14, ang2 * 0.85), x: tx + 34, y: Math.min(H - 18, eyeY + 56), align: 'left' };

    drawZenithArcWithLeader(ctx, tx, eyeY, 58, aimX, bBaseY, `Z₂ = ${fmtBR(ex.Z2, 1)}°`, z2Pos, '#1e40af', layers);

    if (layers.geometry) {
      if (ex.situation === 'below_building') {
        sketchDashed(ctx, aimX, bBaseY, aimX, eyeY, rng, { color: '#64748b', width: 1.4, dash: 7, gap: 6 });
      } else if (ex.situation === 'above_building') {
        sketchDashed(ctx, aimX, eyeY, aimX, bTopY, rng, { color: '#64748b', width: 1.4, dash: 7, gap: 6 });
      }
      const sqDir = (ex.situation === 'above_building' || ex.situation === 'level_with_top') ? 12 : -12;
      sketchLine(ctx, aimX - 12, eyeY, aimX - 12, eyeY + sqDir, rng, { color: '#c53b3b', width: 1.4, jitter: 0.4 });
      sketchLine(ctx, aimX - 12, eyeY + sqDir, aimX, eyeY + sqDir, rng, { color: '#c53b3b', width: 1.4, jitter: 0.4 });
    }
  }

  // 5. Cota incógnita "H = ?" (ou valor resolvido no TopoLab 3D) na lateral direita sem corte
  const hText = ex.solvedLabel || 'H = ?';
  const hFontSize = ex.solvedLabel ? 17 : 19;
  ctx.save();
  ctx.font = `700 ${hFontSize}px "Patrick Hand", "Segoe Print", cursive`;
  const textW = ctx.measureText(hText).width;
  ctx.restore();
  const rx = Math.min(W - textW - 22, rightX + 16);
  if (layers.geometry) {
    sketchLine(ctx, rx, bTopY, rx, bBaseY, rng, { color: '#0f172a', width: 1.6, jitter: 0.7 });
    sketchLine(ctx, rx - 5, bTopY, rx + 5, bTopY, rng, { color: '#0f172a', width: 1.6, jitter: 0.4 });
    sketchLine(ctx, rx - 5, bBaseY, rx + 5, bBaseY, rng, { color: '#0f172a', width: 1.6, jitter: 0.4 });
  }
  if (layers.labels) {
    drawHandLabel(ctx, hText, rx + 10, (bTopY + bBaseY) / 2, ex.solvedLabel ? '#047857' : '#0f172a', hFontSize, 'left', true);
    if (options.highlightSteps) {
      drawHighlightMarks(ctx, ex, metrics);
    }
  }
  return { W, H, tx, bx, bw, groundY_T, eyeY, bTopY, bBaseY, rightX, rx, groundPts };
}
