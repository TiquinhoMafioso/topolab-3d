/**
 * ScopeView — Visor Circular "VISTA DA LUNETA 🔭" temático por bioma
 * (cúpula do observatório, lanterna do farol, cabine da torre de madeira ou ameias da ruína)
 * e helper de badges HUD de alto contraste.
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

function drawThemedScopeTarget(ctx, biome, state, cx, cy, r, elevY, zoomPx, aligned) {
  const style = biome.building.style;
  const rY = elevY(state.H);
  const gY = elevY(0);
  if (rY > cy + r + 10 || gY < cy - r - 10) return;

  const fLeft = cx - 6;
  const fRight = cx + r + 8;
  const b = biome.building;

  if (style === 'lighthouse') {
    // Farol: lanterna amarela + cúpula vermelha + galeria + listras vermelho/branco
    const lanternH = Math.min(3.4, Math.max(1.5, state.H * 0.14)) * zoomPx;
    const capH = lanternH * 0.46;
    const glassH = lanternH * 0.54;
    const bodyTopY = rY + lanternH;

    // Corpo listrado
    const stripeH = 2.0 * zoomPx;
    let curY = bodyTopY;
    let red = false;
    while (curY < Math.min(cy + r + 6, gY)) {
      ctx.fillStyle = red ? b.facadeAlt : b.facadeBase;
      ctx.fillRect(fLeft + 4, curY, 44, stripeH);
      curY += stripeH;
      red = !red;
    }
    // Galeria escura
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(fLeft - 2, bodyTopY - 3, 56, 5);
    // Lanterna luminosa
    ctx.fillStyle = '#fef08a';
    ctx.fillRect(fLeft + 10, rY + capH, 32, glassH);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(fLeft + 10, rY + capH, 32, glassH);
    // Cúpula cônica vermelha no topo exato rY
    ctx.fillStyle = '#dc2626';
    ctx.beginPath();
    ctx.moveTo(fLeft + 26, rY);
    ctx.lineTo(fLeft + 46, rY + capH);
    ctx.lineTo(fLeft + 6, rY + capH);
    ctx.closePath();
    ctx.fill();
    return;
  }

  if (style === 'lookout') {
    // Torre de vigia em madeira: telhado inclinado + cabine envidraçada + vigas em X
    const cabinH = Math.min(3.6, Math.max(1.8, state.H * 0.18)) * zoomPx;
    const roofH = cabinH * 0.44;
    const bodyTopY = rY + cabinH;

    // Estrutura de madeira abaixo da cabine
    ctx.fillStyle = '#7d4d28';
    ctx.fillRect(fLeft + 6, bodyTopY, 40, Math.max(0, Math.min(cy + r + 6, gY) - bodyTopY));
    ctx.strokeStyle = '#a96c3a';
    ctx.lineWidth = 2;
    for (let y = bodyTopY; y < Math.min(cy + r, gY); y += 26) {
      ctx.beginPath();
      ctx.moveTo(fLeft + 6, y); ctx.lineTo(fLeft + 46, y + 26);
      ctx.moveTo(fLeft + 46, y); ctx.lineTo(fLeft + 6, y + 26);
      ctx.stroke();
    }
    // Plataforma + cabine com janelas
    ctx.fillStyle = '#5c3418';
    ctx.fillRect(fLeft - 2, bodyTopY - 3, 56, 5);
    ctx.fillStyle = '#93d5eb';
    ctx.fillRect(fLeft + 4, rY + roofH, 44, cabinH - roofH);
    ctx.strokeStyle = '#3b200e';
    ctx.lineWidth = 2;
    ctx.strokeRect(fLeft + 4, rY + roofH, 44, cabinH - roofH);
    // Telhado piramidal no topo exato rY
    ctx.fillStyle = '#7c2d12';
    ctx.beginPath();
    ctx.moveTo(fLeft + 26, rY);
    ctx.lineTo(fLeft + 52, rY + roofH);
    ctx.lineTo(fLeft, rY + roofH);
    ctx.closePath();
    ctx.fill();
    return;
  }

  // === OBSERVATÓRIO (campus) ou RUÍNAS HISTÓRICAS (ruins) ===
  const crownH = (style === 'observatory'
    ? Math.min(3.2, Math.max(1.4, state.H * 0.14))
    : Math.min(1.2, Math.max(0.65, state.H * 0.07))) * zoomPx;
  const bodyTopY = rY + crownH;
  const botY = Math.min(cy + r + 6, gY);

  if (botY > bodyTopY) {
    ctx.fillStyle = b.facadeBase;
    ctx.fillRect(fLeft, bodyTopY, fRight - fLeft, botY - bodyTopY);

    const fStart = Math.max(1, Math.floor((state.H - 8) / 3));
    const fEnd = Math.floor((state.H - crownH / zoomPx) / 3);
    for (let f = Math.max(1, fStart - 4); f <= fEnd; f++) {
      const fy = elevY(f * 3);
      if (fy < bodyTopY || fy > cy + r + 10) continue;
      ctx.fillStyle = b.mortar;
      ctx.fillRect(fLeft, fy - 1, fRight - fLeft, 2);
      const wy = fy - 2.3 * zoomPx;
      if (wy > bodyTopY + 3) {
        [10, 32].forEach((ox) => {
          ctx.fillStyle = b.windowFrame;
          ctx.fillRect(fLeft + ox, wy, style === 'ruins' ? 9 : 15, 18);
          ctx.fillStyle = b.windowGlass;
          ctx.fillRect(fLeft + ox + 2, wy + 2, style === 'ruins' ? 5 : 11, 14);
          if (style !== 'ruins') {
            ctx.fillStyle = b.windowGlow;
            ctx.fillRect(fLeft + ox + 3, wy + 10, 9, 5);
          }
        });
      }
    }
  }

  if (style === 'observatory') {
    // Cúpula branca do Observatório + fenda escura atingindo rY
    ctx.fillStyle = '#475569';
    ctx.fillRect(fLeft - 2, bodyTopY - 2, fRight - fLeft + 2, 4);
    ctx.fillStyle = '#f1f5f9';
    ctx.beginPath();
    ctx.ellipse(fLeft + 28, bodyTopY, 24, crownH, 0, Math.PI, 0, false);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.4;
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillRect(fLeft + 14, rY + 2, 6, crownH - 2);
  } else {
    // Ameias de pedra + musgo das ruínas atingindo rY
    ctx.fillStyle = '#6f7780';
    for (let ox = 0; ox < 52; ox += 16) {
      ctx.fillRect(fLeft + ox, rY, 10, crownH + 2);
      if (ox % 32 === 0) {
        ctx.fillStyle = '#65a30d';
        ctx.fillRect(fLeft + ox, rY, 6, 3);
        ctx.fillStyle = '#6f7780';
      }
    }
  }

  if (aligned) {
    ctx.fillStyle = '#10b981';
    ctx.fillRect(fLeft - 2, rY - 1.5, 54, 2.5);
  }
}

export function drawTelescopeScope(ctx, canvasW, canvasH, state, metrics, biome) {
  const r = 52;
  const cx = 74;
  const cy = 78;
  const aimH = metrics.hTotal;
  const aligned = Math.abs(metrics.diffRoof) <= 0.12;

  ctx.save();
  ctx.font = '800 9px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'bottom';
  ctx.fillText('VISTA DA LUNETA 🔭', cx, cy - r - 6);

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

  const zoomPx = 12;
  const elevY = (m) => cy - (m - aimH) * zoomPx;

  const sky = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  sky.addColorStop(0, biome.skyTop);
  sky.addColorStop(1, biome.skyBot);
  ctx.fillStyle = sky;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);

  const gY = elevY(0);
  if (gY < cy + r) {
    ctx.fillStyle = biome.terrain.topBase;
    ctx.fillRect(cx - r, gY, r * 2, 5);
    ctx.fillStyle = biome.terrain.layer1;
    ctx.fillRect(cx - r, gY + 5, r * 2, r * 2);
  }

  drawThemedScopeTarget(ctx, biome, state, cx, cy, r, elevY, zoomPx, aligned);

  // Retículo topográfico (cruzeta + fios estadimétricos)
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
