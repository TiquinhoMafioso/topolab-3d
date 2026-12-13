import { drawBadge, drawTelescopeScope } from './scopeView.js';

/**
 * TrigOverlay — Camada técnica 2D nítida sobreposta à cena Three.js 2.5D.
 * Projeta coordenadas 3D→2D no plano Z = 0 para desenhar o triângulo retângulo (D, Δh, L),
 * arcos de ângulo α e zenital Z, régua métrica e badges sem colisão.
 */

export class TrigOverlay {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.width = 800;
    this.height = 420;

    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.canvas.parentElement);
    this.resize();
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w === 0 || h === 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.width = w;
    this.height = h;
  }

  render(scene25d, state, metrics) {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.width, this.height);

    const bldW = scene25d.getBuildingWidth(state.H);
    const p = (x, y, z = 0) => scene25d.project(x, y, z);

    const inst = p(-state.D, state.hi, 0);
    const baseInst = p(-state.D, 0, 0);
    const corner = p(0, state.hi, 0);
    const baseFace = p(0, 0, 0);
    const target = p(0, metrics.hTotal, 0);
    const roofL = p(0, state.H, 0);
    const roofR = p(bldW, state.H, 0);
    const baseRight = p(bldW, 0, 0);
    const hiRight = p(bldW, state.hi, 0);
    const targetRight = p(bldW, metrics.hTotal, 0);

    const pxPerM = Math.max(2, (baseFace.x - baseInst.x) / Math.max(1, state.D));

    if (state.showGrid) this._drawProjectedGrid(ctx, p, pxPerM, state, bldW);
    this._drawGroundRuler(ctx, p, pxPerM, state, baseInst, baseFace);
    this._drawRightTriangle(ctx, state, metrics, pxPerM, scene25d.biome, {
      inst, corner, target, roofL, roofR, baseRight, hiRight, targetRight,
    });
    drawTelescopeScope(ctx, this.width, this.height, state, metrics, scene25d.biome);
  }

  _drawProjectedGrid(ctx, p, pxPerM, state, bldW) {
    let step = 20;
    for (const s of [2, 5, 10, 20]) {
      if (s * pxPerM >= 40) { step = s; break; }
    }
    const maxY = Math.min(70, Math.ceil(Math.max(state.H, 24) / step) * step + step);
    const minX = -Math.ceil((state.D + 12) / step) * step;
    const maxX = Math.ceil((bldW + 12) / step) * step;

    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.11)';
    ctx.lineWidth = 0.85;
    for (let y = step; y <= maxY; y += step) {
      const a = p(minX, y, 0);
      const b = p(maxX, y, 0);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    for (let x = minX; x <= maxX; x += step) {
      const a = p(x, 0, 0);
      const b = p(x, maxY, 0);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
    }
    ctx.restore();
  }

  _drawGroundRuler(ctx, p, pxPerM, state, baseInst, baseFace) {
    let step = 20;
    for (const s of [2, 5, 10, 20]) {
      if (s * pxPerM >= 42) { step = s; break; }
    }

    ctx.save();
    ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    const maxM = Math.ceil((state.D + 8) / step) * step;
    for (let m = 0; m <= maxM; m += step) {
      const pt = p(-m, 0, 6.4);
      if (pt.x < 24 || pt.x > this.width - 24) continue;
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(pt.x, pt.y - 3); ctx.lineTo(pt.x, pt.y + 4); ctx.stroke();
      ctx.fillStyle = 'rgba(15, 23, 42, 0.82)';
      ctx.fillText(`${m}m`, pt.x, pt.y + 6);
    }

    const dimY = Math.min(this.height - 20, Math.max(baseInst.y, baseFace.y) + 34);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(baseInst.x, dimY); ctx.lineTo(baseFace.x, dimY);
    ctx.moveTo(baseInst.x, dimY - 5); ctx.lineTo(baseInst.x, dimY + 5);
    ctx.moveTo(baseFace.x, dimY - 5); ctx.lineTo(baseFace.x, dimY + 5);
    ctx.stroke();

    const spanPx = baseFace.x - baseInst.x;
    const dTxt = state.showTrig && spanPx > 145
      ? `Cat. Adjacente · D = ${state.D.toFixed(1)} m`
      : `D = ${state.D.toFixed(1)} m`;
    drawBadge(ctx, this.width, this.height, (baseInst.x + baseFace.x) / 2, dimY, dTxt, '#f0f9ff', 'rgba(15, 23, 42, 0.84)', '#38bdf8');
    ctx.restore();
  }

  _drawRightTriangle(ctx, state, metrics, pxPerM, biome, pts) {
    const { inst, corner, target, roofL, roofR, baseRight, hiRight, targetRight } = pts;
    const w = this.width;
    const h = this.height;
    const clampedTargetY = Math.max(14, target.y);

    ctx.save();
    ctx.fillStyle = 'rgba(251, 191, 36, 0.16)';
    ctx.beginPath();
    ctx.moveTo(inst.x, inst.y);
    ctx.lineTo(corner.x, corner.y);
    ctx.lineTo(target.x, clampedTargetY);
    ctx.closePath();
    ctx.fill();

    // Cateto adjacente (D)
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([7, 4]);
    ctx.beginPath(); ctx.moveTo(inst.x, inst.y); ctx.lineTo(corner.x, corner.y); ctx.stroke();
    ctx.setLineDash([]);

    // Cateto oposto (Δh)
    ctx.strokeStyle = '#10b981';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(corner.x, corner.y); ctx.lineTo(target.x, clampedTargetY); ctx.stroke();

    // Hipotenusa / Visada (L)
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.moveTo(inst.x, inst.y); ctx.lineTo(target.x, clampedTargetY); ctx.stroke();

    // Símbolo de ângulo reto 90°
    const sq = Math.min(13, Math.max(6, (corner.x - inst.x) * 0.14, Math.abs(corner.y - clampedTargetY) * 0.14));
    if (sq >= 5.5) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(corner.x - sq, corner.y);
      ctx.lineTo(corner.x - sq, corner.y - sq);
      ctx.lineTo(corner.x, corner.y - sq);
      ctx.stroke();
    }

    // Arco de elevação α
    const angScreen = Math.atan2(inst.y - clampedTargetY, Math.max(1, target.x - inst.x));
    const spanPx = corner.x - inst.x;
    const arcR = Math.min(44, Math.max(20, spanPx * 0.24));

    ctx.fillStyle = 'rgba(245, 158, 11, 0.28)';
    ctx.beginPath(); ctx.moveTo(inst.x, inst.y); ctx.arc(inst.x, inst.y, arcR, 0, -angScreen, true); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#fbbf24';
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.arc(inst.x, inst.y, arcR, 0, -angScreen, true); ctx.stroke();

    const midA = -angScreen / 2;
    const tight = spanPx < 105 || state.alphaDeg < 14;
    const ax = tight ? inst.x + Math.cos(midA) * (arcR + 12) - 24 : inst.x + Math.cos(midA) * (arcR + 30);
    const ay = tight ? inst.y - Math.max(26, arcR + 10) : inst.y + Math.sin(midA) * (arcR + 22);
    drawBadge(ctx, w, h, ax, ay, `α = ${state.alphaDeg.toFixed(1)}°`, '#fef3c7', 'rgba(15, 23, 42, 0.84)', '#f59e0b');

    if (state.showZenith) {
      const zR = arcR + 12;
      ctx.strokeStyle = '#a78bfa';
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 4]);
      ctx.beginPath(); ctx.moveTo(inst.x, inst.y); ctx.lineTo(inst.x, Math.max(22, inst.y - zR - 26)); ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath(); ctx.arc(inst.x, inst.y, zR, -Math.PI / 2, -angScreen, false); ctx.stroke();
      const midZ = (-Math.PI / 2 - angScreen) / 2;
      drawBadge(ctx, w, h, inst.x + Math.cos(midZ) * (zR + 28), inst.y + Math.sin(midZ) * (zR + 22), `Z = ${metrics.zenithDeg.toFixed(1)}°`, '#ede9fe', 'rgba(30, 27, 75, 0.86)', '#a78bfa');
    }

    // Badge externo de L na normal superior-esquerda
    const dxL = target.x - inst.x;
    const dyL = clampedTargetY - inst.y;
    const lenL = Math.hypot(dxL, dyL) || 1;
    const offL = Math.min(28, Math.max(18, pxPerM * 1.4));
    const lTxt = state.showTrig && lenL > 130 ? `Hipotenusa · L = ${metrics.L.toFixed(2)} m` : `L = ${metrics.L.toFixed(2)} m`;
    drawBadge(ctx, w, h, (inst.x + target.x) / 2 + (dyL / lenL) * offL, (inst.y + clampedTargetY) / 2 + (-dxL / lenL) * offL, lTxt, '#fef3c7', 'rgba(15, 23, 42, 0.84)', '#f59e0b');

    // Cotas externas à direita do prédio (hᵢ e Δh sem colisão)
    const rightX = Math.min(w - 92, baseRight.x + 18);
    ctx.strokeStyle = '#fb7185';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rightX, baseRight.y); ctx.lineTo(rightX, hiRight.y);
    ctx.moveTo(rightX - 4, baseRight.y); ctx.lineTo(rightX + 4, baseRight.y);
    ctx.moveTo(rightX - 4, hiRight.y); ctx.lineTo(rightX + 4, hiRight.y);
    ctx.stroke();

    const hiMidY = Math.min(baseRight.y - 8, (baseRight.y + hiRight.y) / 2);
    drawBadge(ctx, w, h, rightX + 44, hiMidY, `hᵢ = ${state.hi.toFixed(2)} m`, '#ffe4e6', 'rgba(15, 23, 42, 0.84)', '#fb7185');

    const clampedRightTopY = Math.max(16, targetRight.y);
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(rightX, hiRight.y); ctx.lineTo(rightX, clampedRightTopY);
    ctx.moveTo(rightX - 4, clampedRightTopY); ctx.lineTo(rightX + 4, clampedRightTopY);
    ctx.stroke();

    const dhY = Math.min(hiMidY - 24, (hiRight.y + clampedRightTopY) / 2);
    drawBadge(ctx, w, h, rightX + 44, dhY, `Δh = ${metrics.deltaH.toFixed(2)} m`, '#d1fae5', 'rgba(15, 23, 42, 0.84)', '#34d399');

    // Alça do topo do prédio + badge H com nome do alvo do bioma
    const roofMidX = (roofL.x + roofR.x) / 2;
    ctx.fillStyle = '#10b981';
    ctx.beginPath(); ctx.roundRect(roofMidX - 14, roofL.y - 5, 28, 6, 3); ctx.fill();
    const targetName = biome ? biome.targetLabel : 'Prédio';
    drawBadge(ctx, w, h, roofMidX, Math.max(16, roofL.y - 20), `${targetName} H = ${state.H.toFixed(1)} m`, '#f8fafc', 'rgba(15, 23, 42, 0.84)', '#94a3b8');

    // Alvo arrastável da luneta
    const aligned = Math.abs(metrics.diffRoof) <= 0.12;
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = aligned ? '#10b981' : '#f59e0b';
    ctx.lineWidth = 2.6;
    ctx.beginPath(); ctx.arc(target.x, clampedTargetY, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = aligned ? '#10b981' : '#f59e0b';
    ctx.beginPath(); ctx.arc(target.x, clampedTargetY, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}
