/**
 * TheodoliteOverlay — Triângulo retângulo com rótulos sem colisão e
 * Visor Circular da Luneta ("Visão da Luneta") com retículo estadimétrico ao vivo.
 */

function drawBadge(ctx, canvasW, canvasH, cx, cy, text, fg, bg) {
  ctx.save();
  ctx.font = '700 10px "Inter", "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const bx = Math.max(8, Math.min(canvasW - tw - 16, cx - tw / 2 - 5));
  const by = Math.max(8, Math.min(canvasH - 22, cy - 8.5));

  ctx.fillStyle = bg;
  ctx.strokeStyle = `${fg}66`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw + 10, 17, 4.5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + 5, by + 9);
  ctx.restore();
}

export function drawTriangleAndLabels(ctx, vp, state, metrics, bldWMeters) {
  const inst = vp.toScreen(state.D, state.hi);
  const corner = vp.toScreen(0, state.hi);
  const aimY = Math.max(14, vp.groundY - metrics.hTotal * vp.scale);
  const target = { x: vp.faceX, y: aimY };

  ctx.save();
  // Interior translúcido suave destacando o triângulo retângulo sobre o céu
  ctx.fillStyle = 'rgba(245, 158, 11, 0.11)';
  ctx.beginPath();
  ctx.moveTo(inst.x, inst.y);
  ctx.lineTo(corner.x, corner.y);
  ctx.lineTo(target.x, target.y);
  ctx.closePath();
  ctx.fill();

  // Cateto adjacente (D) — linha horizontal na altura hᵢ
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.1;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(inst.x, inst.y);
  ctx.lineTo(corner.x, corner.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cateto oposto (Δh) — linha vertical na fachada
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(corner.x, corner.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();

  // Hipotenusa / Linha de visada (L)
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(inst.x, inst.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();

  // Símbolo de ângulo reto (90°)
  const sq = Math.min(13, Math.max(6, (corner.x - inst.x) * 0.14, Math.abs(corner.y - target.y) * 0.14));
  if (sq >= 5.5) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.35;
    ctx.beginPath();
    ctx.moveTo(corner.x - sq, corner.y);
    ctx.lineTo(corner.x - sq, corner.y - sq);
    ctx.lineTo(corner.x, corner.y - sq);
    ctx.stroke();
  }

  // Arco do ângulo vertical α
  const alphaRad = (state.alphaDeg * Math.PI) / 180;
  const spanPx = corner.x - inst.x;
  const arcR = Math.min(44, Math.max(20, spanPx * 0.24));

  ctx.fillStyle = 'rgba(217, 119, 6, 0.20)';
  ctx.beginPath();
  ctx.moveTo(inst.x, inst.y);
  ctx.arc(inst.x, inst.y, arcR, 0, -alphaRad, true);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(inst.x, inst.y, arcR, 0, -alphaRad, true);
  ctx.stroke();

  // Posicionamento sem colisão para o rótulo de α
  const midA = -alphaRad / 2;
  const tightHorizontal = spanPx < 105 || state.alphaDeg < 14;
  const alphaLblX = tightHorizontal
    ? inst.x + Math.cos(midA) * (arcR + 14) - 24
    : inst.x + Math.cos(midA) * (arcR + 28);
  const alphaLblY = tightHorizontal
    ? inst.y - Math.max(26, arcR + 10)
    : inst.y + Math.sin(midA) * (arcR + 22);
  drawBadge(ctx, vp.width, vp.height, alphaLblX, alphaLblY, `α = ${state.alphaDeg.toFixed(1)}°`, '#b45309', '#fffbeb');

  // Ângulo Zenital opcional (Z = 90° - α)
  if (state.showZenith) {
    const zR = arcR + 12;
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 1.35;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(inst.x, inst.y);
    ctx.lineTo(inst.x, Math.max(24, inst.y - zR - 26));
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.beginPath();
    ctx.arc(inst.x, inst.y, zR, -Math.PI / 2, -alphaRad, false);
    ctx.stroke();

    const midZ = (-Math.PI / 2 - alphaRad) / 2;
    drawBadge(
      ctx, vp.width, vp.height,
      inst.x + Math.cos(midZ) * (zR + 26),
      inst.y + Math.sin(midZ) * (zR + 22),
      `Z = ${metrics.zenithDeg.toFixed(1)}°`,
      '#6d28d9',
      '#f5f3ff'
    );
  }

  // Rótulo externo de L (sempre pelo lado superior-esquerdo perpendicular à hipotenusa -> céu aberto)
  const dxL = target.x - inst.x;
  const dyL = target.y - inst.y;
  const lenL = Math.hypot(dxL, dyL) || 1;
  // Normal externa apontando para cima-esquerda
  const nx = dyL / lenL;
  const ny = -dxL / lenL;
  const offsetL = Math.min(26, Math.max(17, vp.scale * 1.4));
  const lLabel = state.showTrig && lenL > 130
    ? `Hipotenusa · L = ${metrics.L.toFixed(2)} m`
    : `L = ${metrics.L.toFixed(2)} m`;
  drawBadge(ctx, vp.width, vp.height, (inst.x + target.x) / 2 + nx * offsetL, (inst.y + target.y) / 2 + ny * offsetL, lLabel, '#b45309', '#fffbeb');

  // === COTAS EXTERNAS À DIREITA DO PRÉDIO (Δh e hᵢ SEM COLISÃO COM O TRIPÉ) ===
  const rightX = vp.faceX + bldWMeters * vp.scale + 16;

  // 1. Cota hᵢ (rosa) na base direita do prédio
  ctx.strokeStyle = '#e11d48';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(rightX, vp.groundY);
  ctx.lineTo(rightX, corner.y);
  ctx.moveTo(rightX - 4, vp.groundY);
  ctx.lineTo(rightX + 4, vp.groundY);
  ctx.moveTo(rightX - 4, corner.y);
  ctx.lineTo(rightX + 4, corner.y);
  ctx.stroke();

  const hiMidY = Math.min(vp.groundY - 9, (vp.groundY + corner.y) / 2);
  drawBadge(ctx, vp.width, vp.height, rightX + 44, hiMidY, `hᵢ = ${state.hi.toFixed(2)} m`, '#be123c', '#fff1f2');

  // 2. Cota Δh (esmeralda) logo acima de hᵢ na lateral direita (com espaçamento mínimo garantido)
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(rightX, corner.y);
  ctx.lineTo(rightX, target.y);
  ctx.moveTo(rightX - 4, target.y);
  ctx.lineTo(rightX + 4, target.y);
  ctx.stroke();

  const rawDhY = (corner.y + target.y) / 2;
  const dhY = Math.min(hiMidY - 22, rawDhY);
  const dhLabel = state.showTrig ? `Δh = ${metrics.deltaH.toFixed(2)} m` : `Δh = ${metrics.deltaH.toFixed(2)} m`;
  drawBadge(ctx, vp.width, vp.height, rightX + 44, dhY, dhLabel, '#047857', '#ecfdf5');

  // Alvo arrastável na ponta da linha de visada
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = Math.abs(metrics.diffRoof) <= 0.12 ? '#059669' : '#d97706';
  ctx.beginPath();
  ctx.arc(target.x, target.y, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Visor circular da Luneta ("Visão da Luneta") no canto superior esquerdo da cena:
 * mostra a região da fachada sob a cruzeta em zoom óptico, com fios estadimétricos
 * e indicador ao vivo de alinhamento com o topo do prédio.
 */
export function drawTelescopeScope(ctx, state, metrics) {
  const r = 52;
  const cx = 72;
  const cy = 78;
  const aimH = metrics.hTotal;
  const aligned = Math.abs(metrics.diffRoof) <= 0.12;

  ctx.save();

  // Etiqueta superior "VISÃO DA LUNETA"
  ctx.font = '800 9px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#475569';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('VISÃO DA LUNETA', cx, cy - r - 6);

  // Sombra externa e aro metálico
  ctx.shadowColor = 'rgba(15, 23, 42, 0.18)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.fill();
  ctx.shadowColor = 'transparent';

  // Recorte circular da lente óptica
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.clip();

  // Escala óptica ampliada (13 px por metro na mira)
  const zoomPx = 13;
  const elevToScopeY = (elevM) => cy - (elevM - aimH) * zoomPx;

  // Céu no fundo da lente
  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  sky.addColorStop(0, '#dbeafe');
  sky.addColorStop(1, '#f8fafc');
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  // Solo visível se a mira apontar perto do chão
  const groundScopeY = elevToScopeY(0);
  if (groundScopeY < cy + r) {
    ctx.fillStyle = '#84cc16';
    ctx.fillRect(cx - r, groundScopeY, r * 2, 4);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(cx - r, groundScopeY + 4, r * 2, r * 2);
  }

  // Fachada ampliada do prédio (lado direito a partir do eixo central cx - 6)
  const roofScopeY = elevToScopeY(state.H);
  const facadeLeft = cx - 4;
  if (roofScopeY < cy + r && groundScopeY > cy - r) {
    const topY = Math.max(cy - r - 4, roofScopeY);
    const botY = Math.min(cy + r + 4, groundScopeY);
    ctx.fillStyle = '#e2e8f0';
    ctx.fillRect(facadeLeft, topY, r + 8, botY - topY);

    // Linhas de pavimentos e janelas ampliadas a cada 3 m
    const startFloor = Math.max(1, Math.floor((aimH - 5) / 3));
    const endFloor = Math.min(Math.floor(state.H / 3), Math.ceil((aimH + 5) / 3));
    for (let f = startFloor; f <= endFloor; f++) {
      const fy = elevToScopeY(f * 3);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(facadeLeft, fy);
      ctx.lineTo(cx + r, fy);
      ctx.stroke();

      // Janela ampliada
      const winY = fy - 2.2 * zoomPx;
      if (winY > roofScopeY + 4) {
        ctx.fillStyle = '#bae6fd';
        ctx.strokeStyle = '#64748b';
        ctx.lineWidth = 0.8;
        ctx.fillRect(facadeLeft + 10, winY, 16, 1.3 * zoomPx);
        ctx.strokeRect(facadeLeft + 10, winY, 16, 1.3 * zoomPx);
        ctx.fillRect(facadeLeft + 32, winY, 16, 1.3 * zoomPx);
        ctx.strokeRect(facadeLeft + 32, winY, 16, 1.3 * zoomPx);
      }
    }

    // Platibanda do topo
    if (roofScopeY >= cy - r - 8 && roofScopeY <= cy + r + 8) {
      ctx.fillStyle = aligned ? '#059669' : '#334155';
      ctx.fillRect(facadeLeft - 2, roofScopeY - 2, r + 10, 5);
    }

    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(facadeLeft, topY);
    ctx.lineTo(facadeLeft, botY);
    ctx.stroke();
  }

  // Retículo topográfico (cruzeta central + fios estadimétricos superior e inferior)
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.82)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(cx - r, cy);
  ctx.lineTo(cx + r, cy);
  ctx.moveTo(cx, cy - r);
  ctx.lineTo(cx, cy + r);
  // Fios estadimétricos
  ctx.moveTo(cx - 10, cy - 16);
  ctx.lineTo(cx + 10, cy - 16);
  ctx.moveTo(cx - 10, cy + 16);
  ctx.lineTo(cx + 10, cy + 16);
  ctx.stroke();

  if (aligned) {
    ctx.strokeStyle = '#059669';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(cx, cy, 8, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Vinheta óptica sutil
  const vig = ctx.createRadialGradient(cx, cy, r * 0.68, cx, cy, r);
  vig.addColorStop(0, 'rgba(15, 23, 42, 0)');
  vig.addColorStop(1, 'rgba(15, 23, 42, 0.22)');
  ctx.fillStyle = vig;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  // Aro interno fino
  ctx.strokeStyle = aligned ? '#10b981' : '#64748b';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.stroke();

  // Indicador discreto abaixo da luneta
  const statusTxt = aligned
    ? 'ALVO NO TOPO'
    : aimH < state.H
      ? `MIRA: ${aimH.toFixed(1)} m`
      : `ACIMA (+${metrics.diffRoof.toFixed(1)} m)`;
  drawBadge(
    ctx,
    cx * 2 + 40,
    cy + r + 40,
    cx,
    cy + r + 15,
    statusTxt,
    aligned ? '#047857' : '#b45309',
    aligned ? '#ecfdf5' : '#fffbeb'
  );
  ctx.restore();
}
