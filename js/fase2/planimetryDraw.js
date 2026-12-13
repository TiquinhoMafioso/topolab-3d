/**
 * PlanimetryDraw — Funções puras de desenho técnico da Prancheta Cartesiana 2D (Fase 02):
 * grade E/N adaptativa, rosa dos ventos, Marco M₀, poligonal fechada,
 * arcos de Azimute (Norte → Visada) e projeções pontilhadas ΔE / ΔN.
 */

function pickGridStep(pxPerMeter) {
  const candidates = [1, 2, 5, 10, 20, 50, 100];
  for (const step of candidates) {
    if (step * pxPerMeter >= 38) return step;
  }
  return 100;
}

export function drawCartesianGrid(ctx, vp) {
  const step = pickGridStep(vp.scale);
  const minE = vp.screenToWorld(0, vp.height).E;
  const maxE = vp.screenToWorld(vp.width, 0).E;
  const minN = vp.screenToWorld(0, vp.height).N;
  const maxN = vp.screenToWorld(vp.width, 0).N;

  const startE = Math.floor(minE / step) * step;
  const startN = Math.floor(minN / step) * step;

  ctx.save();
  ctx.font = '500 9.5px "Inter", "Segoe UI", system-ui, sans-serif';

  // Linhas verticais (Leste E)
  for (let e = startE; e <= maxE + step; e += step) {
    const { x } = vp.worldToScreen(e, 0);
    if (x < 0 || x > vp.width) continue;
    const isMajor = Math.abs(e % (step * 2)) < 1e-4;
    ctx.strokeStyle = isMajor ? '#dde5ef' : '#edf2f7';
    ctx.lineWidth = isMajor ? 1.05 : 0.75;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, vp.height);
    ctx.stroke();

    if (isMajor && x > 42 && x < vp.width - 24) {
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(`E ${Math.round(e)}`, x, vp.height - 6);
    }
  }

  // Linhas horizontais (Norte N)
  for (let n = startN; n <= maxN + step; n += step) {
    const { y } = vp.worldToScreen(0, n);
    if (y < 0 || y > vp.height) continue;
    const isMajor = Math.abs(n % (step * 2)) < 1e-4;
    ctx.strokeStyle = isMajor ? '#dde5ef' : '#edf2f7';
    ctx.lineWidth = isMajor ? 1.05 : 0.75;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(vp.width, y);
    ctx.stroke();

    if (isMajor && y > 18 && y < vp.height - 26) {
      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(`N ${Math.round(n)}`, 8, y);
    }
  }
  ctx.restore();
}

export function drawNorthCompass(ctx, cx, cy) {
  ctx.save();
  ctx.translate(cx, cy);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  ctx.arc(0, 0, 18, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = '#1e293b';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(5, 4);
  ctx.lineTo(0, 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#94a3b8';
  ctx.beginPath();
  ctx.moveTo(0, -12);
  ctx.lineTo(-5, 4);
  ctx.lineTo(0, 1);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#0f172a';
  ctx.font = '800 9px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'top';
  ctx.fillText('N', 0, 4.5);
  ctx.restore();
}

export function drawPolygonFill(ctx, vp, survey) {
  if (!survey.isClosed || survey.vertices.length < 3) return;

  ctx.save();
  ctx.beginPath();
  survey.vertices.forEach((v, idx) => {
    const p = vp.worldToScreen(v.E, v.N);
    if (idx === 0) ctx.moveTo(p.x, p.y);
    else ctx.lineTo(p.x, p.y);
  });
  ctx.closePath();
  ctx.fillStyle = 'rgba(37, 99, 235, 0.09)';
  ctx.fill();

  // Rótulo central de Área (m²)
  if (survey.gauss.areaM2 > 0.5) {
    const c = vp.worldToScreen(survey.centroid.E, survey.centroid.N);
    const txt = `Área: ${survey.gauss.areaM2.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m²`;
    ctx.font = '700 11px "Inter", "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(txt).width;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = '#bfdbfe';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(c.x - tw / 2 - 8, c.y - 11, tw + 16, 22, 6);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1d4ed8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(txt, c.x, c.y + 0.5);
  }
  ctx.restore();
}

export function drawProjections(ctx, vp, survey, selectedLegIdx) {
  ctx.save();
  for (const leg of survey.legs) {
    if (leg.distance < 0.1) continue;
    const isSel = leg.legIndex === selectedLegIdx;
    const a = vp.worldToScreen(leg.from.E, leg.from.N);
    const b = vp.worldToScreen(leg.to.E, leg.to.N);
    // Canto do triângulo retângulo de transporte: (to.E, from.N)
    const corner = vp.worldToScreen(leg.to.E, leg.from.N);

    ctx.lineWidth = isSel ? 1.8 : 1.1;
    ctx.setLineDash([4, 3]);

    // ΔE horizontal (verde-esmeralda)
    ctx.strokeStyle = isSel ? '#059669' : 'rgba(5, 150, 105, 0.45)';
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(corner.x, corner.y);
    ctx.stroke();

    // ΔN vertical (rosa/vermelho)
    ctx.strokeStyle = isSel ? '#e11d48' : 'rgba(225, 29, 72, 0.45)';
    ctx.beginPath();
    ctx.moveTo(corner.x, corner.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);

    if (isSel) {
      ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const signE = leg.dE >= 0 ? '+' : '';
      const signN = leg.dN >= 0 ? '+' : '';
      const lblE = `ΔE ${signE}${leg.dE.toFixed(1)}m`;
      const lblN = `ΔN ${signN}${leg.dN.toFixed(1)}m`;

      const mxE = (a.x + corner.x) / 2;
      const myE = corner.y + (leg.dN >= 0 ? 11 : -11);
      ctx.fillStyle = '#047857';
      ctx.fillText(lblE, mxE, myE);

      const mxN = corner.x + (leg.dE >= 0 ? 34 : -34);
      const myN = (corner.y + b.y) / 2;
      ctx.fillStyle = '#be123c';
      ctx.fillText(lblN, mxN, myN);
    }
  }
  ctx.restore();
}

export function drawAzimuthArcs(ctx, vp, survey, selectedLegIdx) {
  ctx.save();
  for (const leg of survey.legs) {
    if (leg.distance < 0.2) continue;
    const isSel = leg.legIndex === selectedLegIdx;
    const o = vp.worldToScreen(leg.from.E, leg.from.N);
    const r = isSel ? 28 : 20;

    // Meridiano Norte (linha tracejada vertical para cima)
    ctx.strokeStyle = isSel ? '#64748b' : 'rgba(100, 116, 139, 0.48)';
    ctx.lineWidth = isSel ? 1.3 : 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.lineTo(o.x, o.y - r - 12);
    ctx.stroke();
    ctx.setLineDash([]);

    // Arco horário a partir do Norte (-PI/2) até -PI/2 + AzRad
    const startA = -Math.PI / 2;
    const azRad = (leg.az * Math.PI) / 180;
    const endA = startA + azRad;

    ctx.fillStyle = isSel ? 'rgba(217, 119, 6, 0.18)' : 'rgba(217, 119, 6, 0.08)';
    ctx.beginPath();
    ctx.moveTo(o.x, o.y);
    ctx.arc(o.x, o.y, r, startA, endA, false);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = isSel ? '#d97706' : 'rgba(217, 119, 6, 0.72)';
    ctx.lineWidth = isSel ? 1.9 : 1.25;
    ctx.beginPath();
    ctx.arc(o.x, o.y, r, startA, endA, false);
    ctx.stroke();

    // Rótulo do Azimute
    const midA = startA + azRad / 2;
    const lr = r + (isSel ? 16 : 12);
    ctx.font = `${isSel ? 700 : 600} ${isSel ? 10 : 8.5}px "Inter", "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = isSel ? '#b45309' : '#92400e';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(`${leg.az.toFixed(1)}°`, o.x + Math.cos(midA) * lr, o.y + Math.sin(midA) * lr);
  }
  ctx.restore();
}

export function drawTraverseLegsAndVertices(ctx, vp, survey, selectedLegIdx, hoverVertexIdx) {
  ctx.save();

  // Segmentos da poligonal + cotas de distância
  for (const leg of survey.legs) {
    const a = vp.worldToScreen(leg.from.E, leg.from.N);
    const b = vp.worldToScreen(leg.to.E, leg.to.N);
    const isSel = leg.legIndex === selectedLegIdx;

    ctx.strokeStyle = isSel ? '#0f172a' : leg.isClosing ? '#6366f1' : '#2563eb';
    ctx.lineWidth = isSel ? 3 : 2.1;
    if (leg.isClosing) ctx.setLineDash([7, 4]);
    ctx.beginPath();
    ctx.moveTo(a.x, a.y);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
    ctx.setLineDash([]);

    // Rótulo de distância no meio do lado
    if (leg.distance >= 0.5) {
      const mx = (a.x + b.x) / 2;
      const my = (a.y + b.y) / 2;
      const txt = `${leg.distance.toFixed(2)} m`;
      ctx.font = `${isSel ? 700 : 600} 9.5px "Inter", "Segoe UI", system-ui, sans-serif`;
      const tw = ctx.measureText(txt).width;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.fillRect(mx - tw / 2 - 4, my - 7, tw + 8, 14);
      ctx.fillStyle = isSel ? '#0f172a' : '#334155';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(txt, mx, my + 0.5);
    }
  }

  // Vértices P1..Pn e Marco M₀
  for (const v of survey.vertices) {
    const p = vp.worldToScreen(v.E, v.N);
    if (v.isMarco) {
      // Marco Geodésico M₀ (triângulo com halo)
      ctx.fillStyle = 'rgba(37, 99, 235, 0.16)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 13, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#1d4ed8';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y - 9);
      ctx.lineTo(p.x + 8.5, p.y + 6.5);
      ctx.lineTo(p.x - 8.5, p.y + 6.5);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '800 10.5px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`M₀ (${v.E.toFixed(0)}, ${v.N.toFixed(0)})`, p.x, p.y + 11);
    } else {
      const isHover = v.index - 1 === hoverVertexIdx;
      ctx.fillStyle = isHover ? '#0f172a' : '#2563eb';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(p.x, p.y, isHover ? 7.5 : 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 10px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.fillText(v.label, p.x, p.y - 9);
    }
  }
  ctx.restore();
}
