/**
 * TheodoliteDraw — Ambientação arquitetônica e desenho técnico da Fase 01:
 * céu diurno suave, grade métrica adaptativa, corte de solo hachurado,
 * prédio detalhado, teodolito em tripé com sapatas e silhueta de escala humana.
 */

let cachedSoilPattern = null;

function getSoilHatchPattern(ctx) {
  if (cachedSoilPattern) return cachedSoilPattern;
  const tile = document.createElement('canvas');
  tile.width = 10;
  tile.height = 10;
  const tctx = tile.getContext('2d');
  tctx.fillStyle = '#eef2f6';
  tctx.fillRect(0, 0, 10, 10);
  tctx.strokeStyle = 'rgba(148, 163, 184, 0.36)';
  tctx.lineWidth = 1;
  tctx.beginPath();
  tctx.moveTo(-2, 12); tctx.lineTo(12, -2);
  tctx.moveTo(-2, 2); tctx.lineTo(2, -2);
  tctx.moveTo(8, 12); tctx.lineTo(12, 8);
  tctx.stroke();
  cachedSoilPattern = ctx.createPattern(tile, 'repeat');
  return cachedSoilPattern;
}

function pickGridStep(scale) {
  for (const s of [1, 2, 5, 10, 20]) {
    if (s * scale >= 38) return s;
  }
  return 20;
}

export function drawSkyAndHorizon(ctx, vp) {
  const skyGrad = ctx.createLinearGradient(0, 0, 0, vp.groundY);
  skyGrad.addColorStop(0, '#eef5fc');
  skyGrad.addColorStop(0.62, '#f8fbff');
  skyGrad.addColorStop(1, '#ffffff');
  ctx.fillStyle = skyGrad;
  ctx.fillRect(0, 0, vp.width, vp.groundY);
  ctx.strokeStyle = 'rgba(148, 163, 184, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, vp.groundY - 3);
  ctx.lineTo(vp.width, vp.groundY - 3);
  ctx.stroke();
}

export function drawAdaptiveGrid(ctx, vp) {
  const step = pickGridStep(vp.scale);
  const maxElevM = Math.ceil((vp.groundY - 12) / vp.scale);
  const minDistM = Math.floor((vp.faceX - vp.width) / vp.scale);
  const maxDistM = Math.ceil(vp.faceX / vp.scale);

  ctx.save();
  ctx.font = '500 9.5px "Inter", "Segoe UI", system-ui, sans-serif';

  // Linhas horizontais de cota
  for (let m = step; m <= maxElevM; m += step) {
    const y = vp.groundY - m * vp.scale;
    if (y < 14) break;
    const major = m % (step * 2) === 0;
    ctx.strokeStyle = major ? 'rgba(203, 213, 225, 0.65)' : 'rgba(226, 232, 240, 0.55)';
    ctx.lineWidth = major ? 1 : 0.75;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(vp.width, y);
    ctx.stroke();

    if (major && y > 148) {
      ctx.fillStyle = '#94a3b8';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`${m}m`, 8, y - 7);
    }
  }

  // Linhas verticais de distância (0 m na fachada)
  const startD = Math.floor(minDistM / step) * step;
  for (let d = startD; d <= maxDistM; d += step) {
    const x = vp.faceX - d * vp.scale;
    if (x < 0 || x > vp.width) continue;
    const major = Math.abs(d % (step * 2)) < 1e-4;
    ctx.strokeStyle = major ? 'rgba(203, 213, 225, 0.58)' : 'rgba(226, 232, 240, 0.45)';
    ctx.lineWidth = major ? 1 : 0.7;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, vp.groundY);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawGroundAndRuler(ctx, vp, state, bldWMeters) {
  ctx.save();
  // Subsolo com hachura técnica diagonal leve
  ctx.fillStyle = getSoilHatchPattern(ctx);
  ctx.fillRect(0, vp.groundY, vp.width, vp.height - vp.groundY);

  // Faixa de grama natural no nível 0,00 m
  ctx.fillStyle = '#84cc16';
  ctx.fillRect(0, vp.groundY, vp.width, 3.5);
  ctx.fillStyle = '#65a30d';
  ctx.fillRect(0, vp.groundY + 3.5, vp.width, 1.5);

  // Calçada/embasamento de concreto sob o prédio
  const bldW = bldWMeters * vp.scale;
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(vp.faceX - 6, vp.groundY, bldW + 18, 5);

  // Linha técnica do nível 0,00 m
  ctx.strokeStyle = '#475569';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(0, vp.groundY);
  ctx.lineTo(vp.width, vp.groundY);
  ctx.stroke();

  // Régua métrica adaptativa sob o solo
  const tickStep = pickGridStep(vp.scale);
  ctx.font = '600 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  const maxD = Math.ceil(vp.faceX / vp.scale);
  for (let m = 0; m <= maxD; m += tickStep) {
    const x = vp.faceX - m * vp.scale;
    if (x < 16 || x > vp.width - 16) continue;
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(x, vp.groundY + 5);
    ctx.lineTo(x, vp.groundY + 10);
    ctx.stroke();
    ctx.fillStyle = '#64748b';
    ctx.fillText(`${m}m`, x, vp.groundY + 12);
  }

  // Linha de cota da distância D (azul, abaixo da régua)
  const instX = vp.faceX - state.D * vp.scale;
  const dimY = vp.groundY + 38;
  ctx.strokeStyle = '#2563eb';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(instX, dimY);
  ctx.lineTo(vp.faceX, dimY);
  ctx.moveTo(instX, dimY - 5);
  ctx.lineTo(instX, dimY + 5);
  ctx.moveTo(vp.faceX, dimY - 5);
  ctx.lineTo(vp.faceX, dimY + 5);
  ctx.stroke();

  const spanPx = vp.faceX - instX;
  const dTxt = state.showTrig && spanPx > 148
    ? `Cat. Adjacente · D = ${state.D.toFixed(1)} m`
    : `D = ${state.D.toFixed(1)} m`;
  ctx.font = '700 10.5px "Inter", "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(dTxt).width;
  const midX = Math.max(tw / 2 + 12, Math.min(vp.width - tw / 2 - 12, (instX + vp.faceX) / 2));

  ctx.fillStyle = '#eff6ff';
  ctx.strokeStyle = '#93c5fd';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(midX - tw / 2 - 7, dimY - 9, tw + 14, 18, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1d4ed8';
  ctx.textBaseline = 'middle';
  ctx.fillText(dTxt, midX, dimY + 0.5);
  ctx.restore();
}

export function drawBuilding(ctx, vp, state, bldWMeters) {
  const bldW = bldWMeters * vp.scale;
  const bldH = state.H * vp.scale;
  const bx = vp.faceX;
  const by = vp.groundY - bldH;

  ctx.save();
  // Sombra arquitetônica suave projetada à direita
  const shadowGrad = ctx.createLinearGradient(bx + bldW, 0, bx + bldW + Math.min(26, bldW * 0.32), 0);
  shadowGrad.addColorStop(0, 'rgba(15, 23, 42, 0.14)');
  shadowGrad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = shadowGrad;
  ctx.fillRect(bx + bldW, by + 6, Math.min(26, bldW * 0.32), Math.max(0, bldH - 6));

  // Corpo principal do edifício
  const bodyGrad = ctx.createLinearGradient(bx, 0, bx + bldW, 0);
  bodyGrad.addColorStop(0, '#f1f5f9');
  bodyGrad.addColorStop(0.75, '#e2e8f0');
  bodyGrad.addColorStop(1, '#cbd5e1');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(bx, by, bldW, bldH);

  // Térreo diferenciado (3 m de pé-direito, tom pedra/concreto)
  const groundFloorH = Math.min(bldH, 3.0 * vp.scale);
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(bx, vp.groundY - groundFloorH, bldW, groundFloorH);

  // Porta envidraçada no térreo
  if (groundFloorH >= 14 && bldW >= 28) {
    const doorW = Math.min(bldW * 0.3, 2.2 * vp.scale);
    const doorH = Math.min(groundFloorH * 0.72, 2.3 * vp.scale);
    ctx.fillStyle = '#64748b';
    ctx.fillRect(bx + (bldW - doorW) / 2, vp.groundY - doorH, doorW, doorH);
    ctx.fillStyle = 'rgba(224, 242, 254, 0.72)';
    ctx.fillRect(bx + (bldW - doorW) / 2 + 1.5, vp.groundY - doorH + 1.5, doorW - 3, doorH - 2);
  }

  // Faixa translúcida da altura do instrumento hᵢ sobre a base da fachada
  const hiPx = state.hi * vp.scale;
  ctx.fillStyle = 'rgba(225, 29, 72, 0.13)';
  ctx.fillRect(bx, vp.groundY - hiPx, bldW, hiPx);
  ctx.strokeStyle = 'rgba(225, 29, 72, 0.45)';
  ctx.lineWidth = 1;
  ctx.setLineDash([3, 3]);
  ctx.beginPath();
  ctx.moveTo(bx, vp.groundY - hiPx);
  ctx.lineTo(bx + bldW, vp.groundY - hiPx);
  ctx.stroke();
  ctx.setLineDash([]);

  // Pavimentos superiores proporcionais a 3 m com janelas elegantes
  const floorM = 3.0;
  const totalFloors = Math.floor(state.H / floorM);
  const winGrad = ctx.createLinearGradient(0, by, 0, vp.groundY);
  winGrad.addColorStop(0, '#bae6fd');
  winGrad.addColorStop(1, '#e0f2fe');

  for (let f = 1; f <= totalFloors; f++) {
    const slabY = vp.groundY - f * floorM * vp.scale;
    if (slabY <= by + 3) continue;

    ctx.strokeStyle = 'rgba(100, 116, 139, 0.5)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(bx, slabY);
    ctx.lineTo(bx + bldW, slabY);
    ctx.stroke();

    // Janelas nos pavimentos acima do térreo
    const nextSlabY = Math.max(by + 3, slabY - floorM * vp.scale);
    const bandH = slabY - nextSlabY;
    if (bandH >= 10 && bldW >= 26) {
      const cols = bldW >= 64 ? 4 : 3;
      const padX = bldW * 0.11;
      const cellW = (bldW - padX * 2) / cols;
      const winW = Math.max(3, cellW * 0.62);
      const winH = Math.min(bandH * 0.52, 1.55 * vp.scale);
      const winY = nextSlabY + (bandH - winH) * 0.45;
      for (let c = 0; c < cols; c++) {
        const wx = bx + padX + c * cellW + (cellW - winW) / 2;
        ctx.fillStyle = winGrad;
        ctx.fillRect(wx, winY, winW, winH);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 0.75;
        ctx.strokeRect(wx, winY, winW, winH);
      }
    }
  }

  // Platibanda / cobertura definida
  const parapetH = Math.min(6, Math.max(3, 0.45 * vp.scale));
  ctx.fillStyle = '#475569';
  ctx.fillRect(bx - 2, by - 1, bldW + 4, parapetH);

  // Contorno limpo do prédio
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(bx, by, bldW, bldH);

  // Alça interativa de arrasto no topo da cobertura
  ctx.fillStyle = '#059669';
  ctx.beginPath();
  ctx.roundRect(bx + bldW / 2 - 15, by - 6, 30, 6, 3);
  ctx.fill();

  // Etiqueta de altura total do prédio H acima da cobertura
  const hTxt = `Prédio H = ${state.H.toFixed(1)} m`;
  ctx.font = '700 10px "Inter", "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(hTxt).width;
  const lx = Math.min(vp.width - tw - 14, Math.max(bx, bx + bldW / 2 - tw / 2 - 5));
  const ly = Math.max(8, by - 26);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(lx, ly, tw + 10, 17, 4);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(hTxt, lx + 5, ly + 9);
  ctx.restore();
}

export function drawHumanAndTheodolite(ctx, vp, state) {
  const inst = vp.toScreen(state.D, state.hi);
  const baseY = vp.groundY;
  const alphaRad = (state.alphaDeg * Math.PI) / 180;

  // === 1. SILHUETA ARQUITETÔNICA DO OPERADOR (1,72 m de altura real) ===
  const humanH = Math.max(18, 1.72 * vp.scale);
  const headR = Math.max(2.6, humanH * 0.085);
  const hx = inst.x - Math.max(13, 0.92 * vp.scale);

  ctx.save();
  ctx.fillStyle = 'rgba(71, 85, 105, 0.34)';
  ctx.strokeStyle = 'rgba(51, 65, 85, 0.52)';
  ctx.lineWidth = 1;

  // Cabeça
  const headCy = baseY - humanH + headR;
  ctx.beginPath();
  ctx.arc(hx, headCy, headR, 0, Math.PI * 2);
  ctx.fill();

  // Tronco + pernas estilizadas em silhueta limpa
  const shoulderY = headCy + headR + humanH * 0.03;
  const hipY = baseY - humanH * 0.48;
  const torsoW = Math.max(4.5, humanH * 0.2);

  ctx.beginPath();
  ctx.moveTo(hx - torsoW * 0.45, shoulderY);
  ctx.lineTo(hx + torsoW * 0.55, shoulderY);
  ctx.lineTo(hx + torsoW * 0.38, hipY);
  ctx.lineTo(hx + torsoW * 0.45, baseY);
  ctx.lineTo(hx + torsoW * 0.12, baseY);
  ctx.lineTo(hx, hipY + humanH * 0.06);
  ctx.lineTo(hx - torsoW * 0.12, baseY);
  ctx.lineTo(hx - torsoW * 0.44, baseY);
  ctx.lineTo(hx - torsoW * 0.36, hipY);
  ctx.closePath();
  ctx.fill();

  // Braço estendido em direção à luneta
  ctx.strokeStyle = 'rgba(71, 85, 105, 0.42)';
  ctx.lineWidth = Math.max(1.8, humanH * 0.065);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(hx + torsoW * 0.35, shoulderY + humanH * 0.05);
  ctx.lineTo(inst.x - 6, inst.y + 2);
  ctx.stroke();

  // === 2. TRIPÉ COM SAPATAS E TEODOLITO DETALHADO ===
  const spread = Math.max(9, Math.min(18, state.hi * vp.scale * 0.38));
  const headY = inst.y + 4;

  // 3 pernas do tripé
  ctx.strokeStyle = '#64748b';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(inst.x, headY);
  ctx.lineTo(inst.x - spread, baseY);
  ctx.moveTo(inst.x, headY);
  ctx.lineTo(inst.x + spread, baseY);
  ctx.moveTo(inst.x, headY);
  ctx.lineTo(inst.x, baseY);
  ctx.stroke();

  // Sapatas metálicas no solo
  ctx.fillStyle = '#334155';
  [inst.x - spread, inst.x, inst.x + spread].forEach((sx) => {
    ctx.fillRect(sx - 2.5, baseY - 2, 5, 2.5);
  });

  // Prato nivelante (base trípode) + alidade vertical
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(inst.x - 7, headY - 2, 14, 4);
  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(inst.x - 4.5, inst.y - 2, 9, 5);

  // Luneta giratória exatamente em α (com ocular e objetiva)
  ctx.translate(inst.x, inst.y);
  ctx.rotate(-alphaRad);
  ctx.fillStyle = '#d97706';
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 1.15;
  ctx.beginPath();
  ctx.roundRect(-9, -3.2, 22, 6.4, 2);
  ctx.fill();
  ctx.stroke();

  // Objetiva frontal (azul vidro) e ocular traseira
  ctx.fillStyle = '#38bdf8';
  ctx.fillRect(12.5, -2.5, 2.5, 5);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(-11.5, -2, 2.5, 4);
  ctx.restore();
}
