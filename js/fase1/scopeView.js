/**
 * ScopeView — Visor Circular da Luneta ("Visão da Luneta") e badge HUD de alto contraste
 * para a camada 2D sobreposta ao cenário 2.5D da Fase 01.
 */

export function drawBadge(ctx, w, h, cx, cy, text, fg, bg, border) {
  ctx.save();
  ctx.font = '700 10px "Inter", "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const bx = Math.max(8, Math.min(w - tw - 16, cx - tw / 2 - 6));
  const by = Math.max(8, Math.min(h - 22, cy - 9));

  ctx.fillStyle = bg;
  ctx.strokeStyle = border || `${fg}88`;
  ctx.lineWidth = 1.1;
  ctx.shadowColor = 'rgba(15, 23, 42, 0.24)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw + 12, 18, 5);
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + 6, by + 9.5);
  ctx.restore();
}

export function drawTelescopeScope(ctx, canvasW, canvasH, state, metrics) {
  const r = 52;
  const cx = 72;
  const cy = 78;
  const aimH = metrics.hTotal;
  const aligned = Math.abs(metrics.diffRoof) <= 0.12;

  ctx.save();
  ctx.font = '800 9px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('VISÃO DA LUNETA', cx, cy - r - 6);

  ctx.shadowColor = 'rgba(15, 23, 42, 0.34)';
  ctx.shadowBlur = 12;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#0f172a';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  const zoomPx = 13;
  const elevY = (m) => cy - (m - aimH) * zoomPx;

  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  sky.addColorStop(0, '#93c5fd');
  sky.addColorStop(1, '#e0f2fe');
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  const gY = elevY(0);
  if (gY < cy + r) {
    ctx.fillStyle = '#65b347';
    ctx.fillRect(cx - r, gY, r * 2, 5);
    ctx.fillStyle = '#8d5b38';
    ctx.fillRect(cx - r, gY + 5, r * 2, r * 2);
  }

  // Fachada pixel-art ampliada (tijolo creme + janelas iluminadas)
  const rY = elevY(state.H);
  const fLeft = cx - 4;
  if (rY < cy + r && gY > cy - r) {
    const topY = Math.max(cy - r - 4, rY);
    const botY = Math.min(cy + r + 4, gY);
    ctx.fillStyle = '#e7d9c6';
    ctx.fillRect(fLeft, topY, r + 8, botY - topY);

    const fStart = Math.max(1, Math.floor((aimH - 5) / 3));
    const fEnd = Math.min(Math.floor(state.H / 3), Math.ceil((aimH + 5) / 3));
    for (let f = fStart; f <= fEnd; f++) {
      const fy = elevY(f * 3);
      ctx.fillStyle = '#b6a288';
      ctx.fillRect(fLeft, fy - 1, r + 8, 2);
      const wy = fy - 2.3 * zoomPx;
      if (wy > rY + 4) {
        [10, 32].forEach((ox) => {
          ctx.fillStyle = '#334155';
          ctx.fillRect(fLeft + ox, wy, 15, 18);
          ctx.fillStyle = '#64a6bd';
          ctx.fillRect(fLeft + ox + 2, wy + 2, 11, 14);
          ctx.fillStyle = '#fde68a';
          ctx.fillRect(fLeft + ox + 3, wy + 10, 9, 5);
        });
      }
    }
    if (rY >= cy - r - 8 && rY <= cy + r + 8) {
      ctx.fillStyle = aligned ? '#10b981' : '#334155';
      ctx.fillRect(fLeft - 2, rY - 3, r + 10, 6);
    }
  }

  // Retículo topográfico + fios estadimétricos
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.88)';
  ctx.lineWidth = 1.05;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy); ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r); ctx.lineTo(cx, cy + r);
  ctx.moveTo(cx - 10, cy - 16); ctx.lineTo(cx + 10, cy - 16);
  ctx.moveTo(cx - 10, cy + 16); ctx.lineTo(cx + 10, cy + 16);
  ctx.stroke();

  if (aligned) {
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = aligned ? '#10b981' : '#94a3b8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  const statusTxt = aligned
    ? 'ALVO NO TOPO'
    : aimH < state.H
      ? `MIRA: ${aimH.toFixed(1)} m`
      : `ACIMA (+${metrics.diffRoof.toFixed(1)} m)`;
  drawBadge(
    ctx,
    canvasW,
    canvasH,
    cx,
    cy + r + 15,
    statusTxt,
    aligned ? '#d1fae5' : '#fef3c7',
    aligned ? 'rgba(6, 78, 59, 0.92)' : 'rgba(15, 23, 42, 0.86)',
    aligned ? '#10b981' : '#f59e0b'
  );
  ctx.restore();
}
