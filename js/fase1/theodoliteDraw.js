/**
 * Funções puras de desenho 2D da cena de Trigonometria & Teodolito (Fase 01):
 * grade métrica, solo/régua, prédio estilizado, triângulo retângulo, ângulos e tripé.
 */

export function drawPill(ctx, canvasW, canvasH, cx, cy, text, fg, bg) {
  ctx.save();
  ctx.font = '700 10px "Inter", "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const bx = Math.max(8, Math.min(canvasW - tw - 16, cx - tw / 2 - 5));
  const by = Math.max(8, Math.min(canvasH - 20, cy - 8));
  ctx.fillStyle = bg;
  ctx.strokeStyle = `${fg}55`;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw + 10, 16, 4);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + 5, by + 8.5);
  ctx.restore();
}

export function drawMetricGrid(ctx, vp) {
  ctx.save();
  for (let m = 5; m <= 65; m += 5) {
    const y = vp.groundY - m * vp.scale;
    if (y < 14) break;
    const major = m % 10 === 0;
    ctx.strokeStyle = major ? '#e2e8f0' : '#f1f5f9';
    ctx.lineWidth = major ? 1 : 0.75;
    ctx.beginPath();
    ctx.moveTo(24, y);
    ctx.lineTo(vp.width - 20, y);
    ctx.stroke();
    if (major) {
      ctx.fillStyle = '#94a3b8';
      ctx.font = '500 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'right';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${m}m`, 38, y);
    }
  }
  for (let m = 0; m <= 85; m += 5) {
    const x = vp.faceX - m * vp.scale;
    if (x < 40) break;
    const major = m % 10 === 0;
    ctx.strokeStyle = major ? '#e2e8f0' : '#f1f5f9';
    ctx.lineWidth = major ? 1 : 0.75;
    ctx.beginPath();
    ctx.moveTo(x, 16);
    ctx.lineTo(x, vp.groundY);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGroundAndRuler(ctx, vp, state) {
  ctx.save();
  const grad = ctx.createLinearGradient(0, vp.groundY, 0, vp.height);
  grad.addColorStop(0, '#e9eef5');
  grad.addColorStop(1, '#f5f7fa');
  ctx.fillStyle = grad;
  ctx.fillRect(0, vp.groundY, vp.width, vp.height - vp.groundY);

  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(24, vp.groundY);
  ctx.lineTo(vp.width - 20, vp.groundY);
  ctx.stroke();

  ctx.font = '600 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  for (let m = 0; m <= 80; m += 10) {
    const x = vp.faceX - m * vp.scale;
    if (x < 36) break;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, vp.groundY);
    ctx.lineTo(x, vp.groundY + 6);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.fillText(`${m}m`, x, vp.groundY + 8);
  }

  // Cota de distância D abaixo da régua
  const instX = vp.faceX - state.D * vp.scale;
  const dimY = vp.groundY + 30;
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(instX, dimY);
  ctx.lineTo(vp.faceX, dimY);
  ctx.moveTo(instX, dimY - 4);
  ctx.lineTo(instX, dimY + 4);
  ctx.moveTo(vp.faceX, dimY - 4);
  ctx.lineTo(vp.faceX, dimY + 4);
  ctx.stroke();

  const dTxt = `D = ${state.D.toFixed(1)} m`;
  const tw = ctx.measureText(dTxt).width;
  const midX = (instX + vp.faceX) / 2;
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(midX - tw / 2 - 5, dimY - 7, tw + 10, 14);
  ctx.fillStyle = '#1d4ed8';
  ctx.textBaseline = 'middle';
  ctx.fillText(dTxt, midX, dimY);
  ctx.restore();
}

export function drawBuilding(ctx, vp, state) {
  const bldW = 11 * vp.scale;
  const bldH = state.H * vp.scale;
  const bx = vp.faceX;
  const by = vp.groundY - bldH;

  ctx.save();
  ctx.fillStyle = '#e2e8f0';
  ctx.fillRect(bx, by, bldW, bldH);

  // Faixa de altura do instrumento hᵢ na base da fachada
  const hiPx = state.hi * vp.scale;
  ctx.fillStyle = 'rgba(225, 29, 72, 0.14)';
  ctx.fillRect(bx, vp.groundY - hiPx, bldW, hiPx);

  // Andares (a cada 3 m) com janelas estilizadas
  const floorM = 3.0;
  const floors = Math.floor(state.H / floorM);
  for (let f = 1; f <= floors; f++) {
    const fy = vp.groundY - f * floorM * vp.scale;
    if (fy <= by + 3) continue;
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.45)';
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(bx, fy);
    ctx.lineTo(bx + bldW, fy);
    ctx.stroke();

    const winH = Math.min(7, floorM * vp.scale * 0.48);
    const winY = fy + (floorM * vp.scale - winH) * 0.42;
    if (winY + winH < vp.groundY - hiPx - 2 && bldW > 24) {
      ctx.fillStyle = '#ffffff';
      const pad = bldW * 0.12;
      const cellW = (bldW - pad * 2) / 3;
      for (let c = 0; c < 3; c++) {
        ctx.fillRect(bx + pad + c * cellW + 2, winY, Math.max(3, cellW - 4), winH);
      }
    }
  }

  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.8;
  ctx.strokeRect(bx, by, bldW, bldH);

  // Alça interativa no topo do prédio
  ctx.fillStyle = '#059669';
  ctx.beginPath();
  ctx.roundRect(bx + bldW / 2 - 14, by - 5, 28, 7, 3);
  ctx.fill();

  // Cota de altura real H à direita
  const dimX = bx + bldW + 14;
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(dimX, by);
  ctx.lineTo(dimX, vp.groundY);
  ctx.moveTo(dimX - 4, by);
  ctx.lineTo(dimX + 4, by);
  ctx.moveTo(dimX - 4, vp.groundY);
  ctx.lineTo(dimX + 4, vp.groundY);
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 10.5px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`H = ${state.H.toFixed(1)} m`, dimX + 6, by + bldH / 2);
  ctx.restore();
}

export function drawTriangleAndAngles(ctx, vp, state, metrics, worldSpanY) {
  const inst = vp.toScreen(state.D, state.hi);
  const corner = vp.toScreen(0, state.hi);
  const target = vp.toScreen(0, Math.min(worldSpanY + 4, metrics.hTotal));

  ctx.save();
  ctx.fillStyle = 'rgba(217, 119, 6, 0.08)';
  ctx.beginPath();
  ctx.moveTo(inst.x, inst.y);
  ctx.lineTo(corner.x, corner.y);
  ctx.lineTo(target.x, target.y);
  ctx.closePath();
  ctx.fill();

  // Cateto adjacente (D)
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 2.2;
  ctx.setLineDash([6, 4]);
  ctx.beginPath();
  ctx.moveTo(inst.x, inst.y);
  ctx.lineTo(corner.x, corner.y);
  ctx.stroke();
  ctx.setLineDash([]);

  // Cateto oposto (Δh)
  ctx.strokeStyle = '#059669';
  ctx.lineWidth = 2.8;
  ctx.beginPath();
  ctx.moveTo(corner.x, corner.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();

  // Hipotenusa / Visada (L)
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(inst.x, inst.y);
  ctx.lineTo(target.x, target.y);
  ctx.stroke();

  // Símbolo de ângulo reto 90°
  const sq = Math.min(13, Math.max(7, (corner.x - inst.x) * 0.16, Math.abs(corner.y - target.y) * 0.16));
  if (sq >= 6) {
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(corner.x - sq, corner.y);
    ctx.lineTo(corner.x - sq, corner.y - sq);
    ctx.lineTo(corner.x, corner.y - sq);
    ctx.stroke();
  }

  // Arco de elevação α
  const alphaRad = (state.alphaDeg * Math.PI) / 180;
  const arcR = Math.min(44, Math.max(22, (corner.x - inst.x) * 0.25));
  ctx.fillStyle = 'rgba(217, 119, 6, 0.18)';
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

  const midA = -alphaRad / 2;
  drawPill(ctx, vp.width, vp.height, inst.x + Math.cos(midA) * (arcR + 24), inst.y + Math.sin(midA) * (arcR + 18) - 4, `α = ${state.alphaDeg.toFixed(1)}°`, '#b45309', '#fffbeb');

  // Ângulo Zenital Z = 90° - α
  if (state.showZenith) {
    const zR = arcR + 12;
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 1.4;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(inst.x, inst.y);
    ctx.lineTo(inst.x, Math.max(20, inst.y - zR - 26));
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath();
    ctx.arc(inst.x, inst.y, zR, -Math.PI / 2, -alphaRad, false);
    ctx.stroke();
    const midZ = (-Math.PI / 2 - alphaRad) / 2;
    drawPill(ctx, vp.width, vp.height, inst.x + Math.cos(midZ) * (zR + 24), inst.y + Math.sin(midZ) * (zR + 18), `Z = ${metrics.zenithDeg.toFixed(1)}°`, '#6d28d9', '#f5f3ff');
  }

  if (state.showTrig) {
    drawPill(ctx, vp.width, vp.height, (inst.x + corner.x) / 2, corner.y + 13, `Cat. Adjacente · D = ${state.D.toFixed(1)} m`, '#1d4ed8', '#eff6ff');
    if (Math.abs(corner.y - target.y) > 22) {
      drawPill(ctx, vp.width, vp.height, corner.x - 56, (corner.y + target.y) / 2, `Δh = ${metrics.deltaH.toFixed(2)} m`, '#047857', '#ecfdf5');
    }
    drawPill(ctx, vp.width, vp.height, (inst.x + target.x) / 2 - 18, (inst.y + target.y) / 2 - 14, `L = ${metrics.L.toFixed(2)} m`, '#b45309', '#fffbeb');
  }

  drawPill(ctx, vp.width, vp.height, inst.x - 36, vp.groundY - (state.hi * vp.scale) / 2 - 8, `hᵢ = ${state.hi.toFixed(2)} m`, '#be123c', '#fff1f2');

  // Alvo arrastável da luneta
  ctx.fillStyle = '#ffffff';
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(target.x, target.y, 6, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#d97706';
  ctx.beginPath();
  ctx.arc(target.x, target.y, 2.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawTheodolite(ctx, vp, state) {
  const inst = vp.toScreen(state.D, state.hi);
  const alphaRad = (state.alphaDeg * Math.PI) / 180;

  ctx.save();
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(inst.x, inst.y + 4);
  ctx.lineTo(inst.x - 10, vp.groundY);
  ctx.moveTo(inst.x, inst.y + 4);
  ctx.lineTo(inst.x + 10, vp.groundY);
  ctx.moveTo(inst.x, inst.y + 4);
  ctx.lineTo(inst.x, vp.groundY);
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.fillRect(inst.x - 6, inst.y - 2, 12, 7);

  ctx.translate(inst.x, inst.y);
  ctx.rotate(-alphaRad);
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.roundRect(-8, -3.5, 22, 7, 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}
