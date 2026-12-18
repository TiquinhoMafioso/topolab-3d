import { fmtBR } from './exerciseGenerator.js';

/**
 * SketchHighlights — Destaques didáticos estilo marca-texto sobre o croqui e no Passo a Passo:
 * destaca triângulos retângulos, ângulos internos (α / β) e os catetos opostos com cores coordenadas.
 */

const C1 = { fill: 'rgba(16, 185, 129, 0.14)', stroke: '#059669', text: '#047857' }; // Verde (Triângulo 1)
const C2 = { fill: 'rgba(245, 158, 11, 0.16)', stroke: '#d97706', text: '#b45309' }; // Âmbar (Triângulo 2)

function fillTriangle(ctx, x1, y1, x2, y2, x3, y3, fillColor) {
  ctx.save();
  ctx.fillStyle = fillColor;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.lineTo(x3, y3);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawBadge(ctx, text, x, y, color, align = 'center', size = 15) {
  ctx.save();
  ctx.font = `700 ${size}px "Patrick Hand", "Segoe Print", cursive`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  const w = ctx.measureText(text).width + 10;
  const h = size + 5;
  const rx = align === 'left' ? x - 5 : align === 'right' ? x - w + 5 : x - w / 2;
  ctx.fillStyle = 'rgba(255, 253, 247, 0.94)';
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.roundRect(rx, y - h / 2, w, h, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = color;
  ctx.fillText(text, x, y + 0.5);
  ctx.restore();
}

function drawInnerAngle(ctx, tx, eyeY, endAng, radius, label, palette, labelOffset = 14) {
  const ccw = endAng < 0;
  ctx.save();
  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(tx, eyeY, radius, 0, endAng, ccw);
  ctx.stroke();
  ctx.restore();

  const mid = endAng * 0.52;
  const lx = tx + Math.cos(mid) * (radius + labelOffset);
  const ly = eyeY + Math.sin(mid) * (radius + labelOffset);
  drawBadge(ctx, label, lx, ly, palette.text, 'left', 14.5);
}

function drawOppositeLeg(ctx, x, y1, y2, label, palette, labelX, align = 'right', labelY = (y1 + y2) / 2) {
  ctx.save();
  ctx.strokeStyle = palette.stroke;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y1);
  ctx.lineTo(x, y2);
  ctx.stroke();

  // Pequenos terminais horizontais indicando o segmento do cateto oposto
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x - 5, y1);
  ctx.lineTo(x + 4, y1);
  ctx.moveTo(x - 5, y2);
  ctx.lineTo(x + 4, y2);
  ctx.stroke();
  ctx.restore();

  drawBadge(ctx, label, labelX, labelY, palette.text, align, 15.5);
}

/**
 * Desenha os preenchimentos suaves dos triângulos (camada de fundo, abaixo das linhas).
 */
export function drawHighlightFills(ctx, ex, m) {
  const { tx, aimX, eyeY, bTopY, bBaseY } = m;
  const sit = ex.situation;

  if (sit === 'mid_two_triangles') {
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bTopY, C1.fill);
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bBaseY, C2.fill);
  } else if (sit === 'flat_rect_triangle') {
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bTopY, C1.fill);
    ctx.save();
    ctx.fillStyle = C2.fill;
    ctx.fillRect(tx, eyeY, aimX - tx, bBaseY - eyeY);
    ctx.restore();
  } else if (sit === 'below_building') {
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bTopY, 'rgba(16, 185, 129, 0.11)');
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bBaseY, C2.fill);
  } else if (sit === 'above_building') {
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bBaseY, 'rgba(16, 185, 129, 0.11)');
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bTopY, C2.fill);
  } else if (sit === 'level_with_top') {
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bBaseY, C1.fill);
  } else if (sit === 'level_with_base') {
    fillTriangle(ctx, tx, eyeY, aimX, eyeY, aimX, bTopY, C1.fill);
  }
}

/**
 * Desenha os ângulos internos (α / β) e os catetos opostos destacados com valores no croqui.
 */
export function drawHighlightMarks(ctx, ex, m) {
  const { tx, aimX, eyeY, bTopY, bBaseY } = m;
  const sit = ex.situation;
  const ang1 = Math.atan2(bTopY - eyeY, aimX - tx);
  const ang2 = Math.atan2(bBaseY - eyeY, aimX - tx);

  if (sit === 'mid_two_triangles') {
    drawInnerAngle(ctx, tx, eyeY, ang1, 76, `α₁ = ${fmtBR(90 - ex.Z1, 1)}°`, C1, 10);
    drawInnerAngle(ctx, tx, eyeY, ang2, 76, `α₂ = ${fmtBR(ex.Z2 - 90, 1)}°`, C2, 10);
    drawOppositeLeg(ctx, aimX - 2, bTopY, eyeY, `h₁ = ${fmtBR(ex.h1, 2)} m`, C1, aimX - 11);
    drawOppositeLeg(ctx, aimX - 2, eyeY, bBaseY, `h₂ = ${fmtBR(ex.h2, 2)} m`, C2, aimX - 11);
  } else if (sit === 'flat_rect_triangle') {
    drawInnerAngle(ctx, tx, eyeY, ang1, 76, `α = ${fmtBR(90 - ex.Z1, 1)}°`, C1, 10);
    drawOppositeLeg(ctx, aimX - 2, bTopY, eyeY, `Δh = ${fmtBR(ex.h1, 2)} m`, C1, aimX - 11);
    drawOppositeLeg(ctx, aimX - 2, eyeY, bBaseY, `hᵢ = ${fmtBR(ex.hi, 2)} m`, C2, aimX - 11);
  } else if (sit === 'below_building') {
    drawInnerAngle(ctx, tx, eyeY, ang2, 86, `α₂ = ${fmtBR(90 - ex.Z2, 1)}°`, C2, 10);
    ctx.save();
    ctx.strokeStyle = C1.stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(tx, eyeY, 118, 0, ang1, true);
    ctx.stroke();
    ctx.restore();
    const mid1 = (ang1 + ang2) * 0.52;
    drawBadge(ctx, `α₁ = ${fmtBR(90 - ex.Z1, 1)}°`, tx + Math.cos(mid1) * 126, eyeY + Math.sin(mid1) * 126, C1.text, 'left', 14.5);

    drawOppositeLeg(ctx, aimX - 2, bBaseY, eyeY, `h_base = ${fmtBR(ex.h2, 2)} m`, C2, aimX - 12, 'right', (bBaseY + eyeY) / 2);
    drawOppositeLeg(ctx, aimX - 9, bTopY, eyeY, `h_topo = ${fmtBR(ex.h1, 2)} m`, C1, aimX - 18, 'right', (bTopY + bBaseY) / 2);
  } else if (sit === 'above_building') {
    drawInnerAngle(ctx, tx, eyeY, ang1, 86, `β₁ = ${fmtBR(ex.Z1 - 90, 1)}°`, C2, 10);
    ctx.save();
    ctx.strokeStyle = C1.stroke;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(tx, eyeY, 118, 0, ang2, false);
    ctx.stroke();
    ctx.restore();
    const mid2 = (ang1 + ang2) * 0.52;
    drawBadge(ctx, `β₂ = ${fmtBR(ex.Z2 - 90, 1)}°`, tx + Math.cos(mid2) * 126, eyeY + Math.sin(mid2) * 126, C1.text, 'left', 14.5);

    drawOppositeLeg(ctx, aimX - 2, eyeY, bTopY, `d_topo = ${fmtBR(ex.h1, 2)} m`, C2, aimX - 12, 'right', (eyeY + bTopY) / 2);
    drawOppositeLeg(ctx, aimX - 9, eyeY, bBaseY, `d_base = ${fmtBR(ex.h2, 2)} m`, C1, aimX - 18, 'right', (bTopY + bBaseY) / 2);
  } else if (sit === 'level_with_top') {
    drawInnerAngle(ctx, tx, eyeY, ang2, 82, `α = ${fmtBR(ex.Z2 - 90, 1)}°`, C1, 10);
    drawOppositeLeg(ctx, aimX - 2, bTopY, bBaseY, `H = ${fmtBR(ex.answerH, 2)} m`, C1, aimX - 11);
  } else if (sit === 'level_with_base') {
    drawInnerAngle(ctx, tx, eyeY, ang1, 82, `α = ${fmtBR(90 - ex.Z1, 1)}°`, C1, 10);
    drawOppositeLeg(ctx, aimX - 2, bTopY, bBaseY, `H = ${fmtBR(ex.answerH, 2)} m`, C1, aimX - 11);
  }
}

const tag = (cls, txt) => `<span class="hl-chip ${cls}">${txt}</span>`;

/**
 * Formata o Passo a Passo em HTML com cores sincronizadas ao croqui (verde = Triângulo 1, âmbar = Triângulo 2).
 */
export function buildHighlightedStepsHtml(ex) {
  const { D, Z1, Z2, hi, h1, h2, answerH, situation } = ex;

  if (situation === 'mid_two_triangles') {
    const a1 = 90 - Z1;
    const a2 = Z2 - 90;
    return [
      `<div class="hl-step is-t1">1) ${tag('is-t1', 'Triângulo superior')}: ${tag('is-t1', `α₁ = ${fmtBR(a1, 1)}°`)} (90° − ${fmtBR(Z1, 1)}°) → ${tag('is-t1', `h₁ = ${fmtBR(h1, 2)} m`)} (${D} × tan(${fmtBR(a1, 1)}°))</div>`,
      `<div class="hl-step is-t2">2) ${tag('is-t2', 'Triângulo inferior')}: ${tag('is-t2', `α₂ = ${fmtBR(a2, 1)}°`)} (${fmtBR(Z2, 1)}° − 90°) → ${tag('is-t2', `h₂ = ${fmtBR(h2, 2)} m`)} (${D} × tan(${fmtBR(a2, 1)}°))</div>`,
      `<div class="hl-step is-final">3) Soma dos catetos opostos: H = ${tag('is-t1', fmtBR(h1, 2))} + ${tag('is-t2', fmtBR(h2, 2))} = <strong>${fmtBR(answerH, 2)} m</strong></div>`,
    ].join('');
  }

  if (situation === 'flat_rect_triangle') {
    const a1 = 90 - Z1;
    return [
      `<div class="hl-step is-t1">1) ${tag('is-t1', 'Triângulo superior')}: ${tag('is-t1', `α = ${fmtBR(a1, 1)}°`)} (90° − ${fmtBR(Z1, 1)}°) → ${tag('is-t1', `Δh = ${fmtBR(h1, 2)} m`)} (${D} × tan(${fmtBR(a1, 1)}°))</div>`,
      `<div class="hl-step is-t2">2) ${tag('is-t2', 'Retângulo inferior')}: altura do instrumento ${tag('is-t2', `hᵢ = ${fmtBR(hi, 2)} m`)}</div>`,
      `<div class="hl-step is-final">3) Altura total: H = ${tag('is-t1', fmtBR(h1, 2))} + ${tag('is-t2', fmtBR(hi, 2))} = <strong>${fmtBR(answerH, 2)} m</strong></div>`,
    ].join('');
  }

  if (situation === 'below_building') {
    const a1 = 90 - Z1;
    const a2 = 90 - Z2;
    return [
      `<div class="hl-step is-t1">1) ${tag('is-t1', 'Triângulo maior (topo)')}: ${tag('is-t1', `α₁ = ${fmtBR(a1, 1)}°`)} (90° − ${fmtBR(Z1, 1)}°) → ${tag('is-t1', `h_topo = ${fmtBR(h1, 2)} m`)}</div>`,
      `<div class="hl-step is-t2">2) ${tag('is-t2', 'Triângulo menor (base)')}: ${tag('is-t2', `α₂ = ${fmtBR(a2, 1)}°`)} (90° − ${fmtBR(Z2, 1)}°) → ${tag('is-t2', `h_base = ${fmtBR(h2, 2)} m`)}</div>`,
      `<div class="hl-step is-final">3) Diferença dos catetos: H = ${tag('is-t1', fmtBR(h1, 2))} − ${tag('is-t2', fmtBR(h2, 2))} = <strong>${fmtBR(answerH, 2)} m</strong></div>`,
    ].join('');
  }

  if (situation === 'above_building') {
    const b1 = Z1 - 90;
    const b2 = Z2 - 90;
    return [
      `<div class="hl-step is-t2">1) ${tag('is-t2', 'Triângulo menor (topo)')}: ${tag('is-t2', `β₁ = ${fmtBR(b1, 1)}°`)} (${fmtBR(Z1, 1)}° − 90°) → ${tag('is-t2', `d_topo = ${fmtBR(h1, 2)} m`)}</div>`,
      `<div class="hl-step is-t1">2) ${tag('is-t1', 'Triângulo maior (base)')}: ${tag('is-t1', `β₂ = ${fmtBR(b2, 1)}°`)} (${fmtBR(Z2, 1)}° − 90°) → ${tag('is-t1', `d_base = ${fmtBR(h2, 2)} m`)}</div>`,
      `<div class="hl-step is-final">3) Diferença dos catetos: H = ${tag('is-t1', fmtBR(h2, 2))} − ${tag('is-t2', fmtBR(h1, 2))} = <strong>${fmtBR(answerH, 2)} m</strong></div>`,
    ].join('');
  }

  if (situation === 'level_with_top') {
    const a2 = Z2 - 90;
    return [
      `<div class="hl-step is-t1">1) Como Z₁ = 90,0°, a horizontal coincide com o topo (h₁ = 0 m).</div>`,
      `<div class="hl-step is-t1">2) ${tag('is-t1', 'Triângulo único')}: ${tag('is-t1', `α = ${fmtBR(a2, 1)}°`)} (${fmtBR(Z2, 1)}° − 90°) → ${tag('is-t1', `H = ${fmtBR(answerH, 2)} m`)} (${D} × tan(${fmtBR(a2, 1)}°))</div>`,
    ].join('');
  }

  const a1 = 90 - Z1;
  return [
    `<div class="hl-step is-t1">1) Como Z₂ = 90,0°, a horizontal coincide com a base (h₂ = 0 m).</div>`,
    `<div class="hl-step is-t1">2) ${tag('is-t1', 'Triângulo único')}: ${tag('is-t1', `α = ${fmtBR(a1, 1)}°`)} (90° − ${fmtBR(Z1, 1)}°) → ${tag('is-t1', `H = ${fmtBR(answerH, 2)} m`)} (${D} × tan(${fmtBR(a1, 1)}°))</div>`,
  ].join('');
}
