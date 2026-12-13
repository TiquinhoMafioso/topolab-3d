import { MAX_ELEVATION, WORLD_SIZE } from './terrain.js';

/**
 * Cria um padrão de hachura diagonal em Canvas para diferenciar áreas de CORTE e ATERRO.
 */
function createDiagonalHatchPattern(ctx, bgColor, stripeColor, reverse = false) {
  const tile = document.createElement('canvas');
  const size = 9;
  tile.width = size;
  tile.height = size;
  const tctx = tile.getContext('2d');

  tctx.fillStyle = bgColor;
  tctx.fillRect(0, 0, size, size);

  tctx.strokeStyle = stripeColor;
  tctx.lineWidth = 1.25;
  tctx.beginPath();
  if (!reverse) {
    // Linhas diagonais / (CORTE)
    tctx.moveTo(-2, size + 2);
    tctx.lineTo(size + 2, -2);
    tctx.moveTo(-2, 2);
    tctx.lineTo(2, -2);
    tctx.moveTo(size - 2, size + 2);
    tctx.lineTo(size + 2, size - 2);
  } else {
    // Linhas diagonais \ (ATERRO)
    tctx.moveTo(-2, -2);
    tctx.lineTo(size + 2, size + 2);
    tctx.moveTo(size - 2, -2);
    tctx.lineTo(size + 2, 2);
    tctx.moveTo(-2, size - 2);
    tctx.lineTo(2, size + 2);
  }
  tctx.stroke();

  return ctx.createPattern(tile, 'repeat');
}

/**
 * ViewProfile — Painel de Perfil Topográfico (Corte Longitudinal A-A' ou Transversal B-B').
 * Exibe:
 * - Terreno natural em linha tracejada e terreno editado em linha sólida
 * - Hachuras diagonais diferenciando CORTE (-) em vermelho e ATERRO (+) em azul
 * - Anotações de Máxima Escavação e Máximo Aterro no perfil atual
 * - Linha de cruzamento com o eixo perpendicular e tooltip interativo
 */
export class ViewProfile {
  constructor(canvas, config) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.config = config; // { startLabel, endLabel, accent, crossLabel, crossAccent }

    this.profile = null;
    this.crossPos = 0.5;
    this.buildingSlices = [];
    this.hoverT = null;

    this.plotRect = { x: 48, y: 20, w: 300, h: 150 };

    this._cutPattern = createDiagonalHatchPattern(
      this.ctx,
      'rgba(217, 56, 41, 0.13)',
      'rgba(217, 56, 41, 0.52)',
      false
    );
    this._fillPattern = createDiagonalHatchPattern(
      this.ctx,
      'rgba(30, 102, 208, 0.13)',
      'rgba(30, 102, 208, 0.52)',
      true
    );
    this._plinthPattern = createDiagonalHatchPattern(
      this.ctx,
      'rgba(71, 85, 105, 0.24)',
      'rgba(51, 65, 85, 0.54)',
      false
    );

    this._bindEvents();
    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.canvas.parentElement);
    this.resize();
  }

  update(profile, crossPos, buildingSlices = []) {
    this.profile = profile;
    this.crossPos = crossPos;
    this.buildingSlices = buildingSlices || [];
    this.render();
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = parent.clientWidth;
    const h = parent.clientHeight;
    if (w === 0 || h === 0) return;

    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    this.width = w;
    this.height = h;
    this.plotRect = {
      x: 48,
      y: 20,
      w: Math.max(80, w - 66),
      h: Math.max(60, h - 44),
    };
    this.render();
  }

  _bindEvents() {
    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const { x, y, w, h } = this.plotRect;
      if (px >= x && px <= x + w && py >= y && py <= y + h) {
        this.hoverT = (px - x) / w;
      } else {
        this.hoverT = null;
      }
      this.render();
    });

    this.canvas.addEventListener('pointerleave', () => {
      this.hoverT = null;
      this.render();
    });
  }

  render() {
    const ctx = this.ctx;
    if (!this.width || !this.height || !this.profile) return;

    const { x, y, w, h } = this.plotRect;
    const { original, current } = this.profile;
    const n = current.length;
    const yMax = Math.ceil(MAX_ELEVATION / 5) * 5; // 45 m

    const toX = (t) => x + t * w;
    const toY = (elev) => y + h - (elev / yMax) * h;

    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, this.width, this.height);

    // Área do gráfico
    ctx.fillStyle = '#fafbfd';
    ctx.fillRect(x, y, w, h);

    // Grade horizontal (cotas a cada 5 m)
    ctx.font = '500 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    for (let elev = 0; elev <= yMax; elev += 5) {
      const py = toY(elev);
      const isMajor = elev % 10 === 0;

      ctx.strokeStyle = isMajor ? '#e2e8f0' : '#f1f5f9';
      ctx.lineWidth = isMajor ? 1.05 : 0.8;
      ctx.beginPath();
      ctx.moveTo(x, py);
      ctx.lineTo(x + w, py);
      ctx.stroke();

      if (isMajor || h > 155) {
        ctx.fillStyle = isMajor ? '#475569' : '#94a3b8';
        ctx.textAlign = 'right';
        ctx.textBaseline = 'middle';
        ctx.fillText(`${elev} m`, x - 6, py);
      }
    }

    // Grade vertical (distância a cada 20 m)
    for (let m = 0; m <= WORLD_SIZE; m += 20) {
      const px = toX(m / WORLD_SIZE);
      ctx.strokeStyle = '#f1f5f9';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, y);
      ctx.lineTo(px, y + h);
      ctx.stroke();

      ctx.fillStyle = '#64748b';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      ctx.fillText(`${m}m`, px, y + h + 5);
    }

    // Preenchimento sutil de subsolo sob o perfil editado
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(toX(0), toY(0));
    for (let k = 0; k < n; k++) {
      ctx.lineTo(toX(k / (n - 1)), toY(current[k]));
    }
    ctx.lineTo(toX(1), toY(0));
    ctx.closePath();
    const soilGrad = ctx.createLinearGradient(0, y, 0, y + h);
    soilGrad.addColorStop(0, 'rgba(148, 163, 184, 0.14)');
    soilGrad.addColorStop(1, 'rgba(226, 232, 240, 0.08)');
    ctx.fillStyle = soilGrad;
    ctx.fill();
    ctx.restore();

    // Calcular extremos de corte e aterro no perfil atual
    let maxCutVal = 0; // negativo
    let maxCutIdx = -1;
    let maxFillVal = 0; // positivo
    let maxFillIdx = -1;

    for (let k = 0; k < n; k++) {
      const diff = current[k] - original[k];
      if (diff < maxCutVal) {
        maxCutVal = diff;
        maxCutIdx = k;
      }
      if (diff > maxFillVal) {
        maxFillVal = diff;
        maxFillIdx = k;
      }
    }

    // Hachuras diagonais entre terreno natural e editado (CORTE vermelho / ATERRO azul)
    ctx.save();
    for (let k = 0; k < n - 1; k++) {
      const t0 = k / (n - 1);
      const t1 = (k + 1) / (n - 1);
      const o0 = original[k];
      const o1 = original[k + 1];
      const c0 = current[k];
      const c1 = current[k + 1];

      const d0 = c0 - o0;
      const d1 = c1 - o1;
      if (Math.abs(d0) < 0.01 && Math.abs(d1) < 0.01) continue;

      const x0 = toX(t0);
      const x1 = toX(t1);

      if ((d0 >= 0 && d1 >= 0) || (d0 <= 0 && d1 <= 0)) {
        const isFill = d0 + d1 > 0;
        ctx.fillStyle = isFill ? this._fillPattern : this._cutPattern;
        ctx.beginPath();
        ctx.moveTo(x0, toY(o0));
        ctx.lineTo(x1, toY(o1));
        ctx.lineTo(x1, toY(c1));
        ctx.lineTo(x0, toY(c0));
        ctx.closePath();
        ctx.fill();
      } else {
        const frac = Math.abs(d0) / (Math.abs(d0) + Math.abs(d1));
        const xm = x0 + (x1 - x0) * frac;
        const ym = toY(o0 + (o1 - o0) * frac);

        ctx.fillStyle = d0 > 0 ? this._fillPattern : this._cutPattern;
        ctx.beginPath();
        ctx.moveTo(x0, toY(o0));
        ctx.lineTo(xm, ym);
        ctx.lineTo(x0, toY(c0));
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = d1 > 0 ? this._fillPattern : this._cutPattern;
        ctx.beginPath();
        ctx.moveTo(xm, ym);
        ctx.lineTo(x1, toY(o1));
        ctx.lineTo(x1, toY(c1));
        ctx.closePath();
        ctx.fill();
      }
    }
    ctx.restore();

    // Linha vertical de cruzamento com o eixo perpendicular
    const crossX = toX(this.crossPos);
    ctx.save();
    ctx.strokeStyle = this.config.crossAccent;
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.25;
    ctx.setLineDash([3, 3]);
    ctx.beginPath();
    ctx.moveTo(crossX, y);
    ctx.lineTo(crossX, y + h);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.globalAlpha = 0.92;
    ctx.fillStyle = this.config.crossAccent;
    ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'bottom';
    ctx.fillText(this.config.crossLabel, crossX, y - 3);
    ctx.restore();

    // Linha TRACEJADA do Terreno Natural (Original)
    ctx.save();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 1.65;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    for (let k = 0; k < n; k++) {
      const px = toX(k / (n - 1));
      const py = toY(original[k]);
      if (k === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Linha SÓLIDA do Terreno Editado (colorida por intervenção: vermelho=corte, azul=aterro, neutro=natural)
    ctx.save();
    ctx.lineWidth = 2.35;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    for (let k = 0; k < n - 1; k++) {
      const dMid = 0.5 * ((current[k] - original[k]) + (current[k + 1] - original[k + 1]));
      if (dMid < -0.05) {
        ctx.strokeStyle = '#d93829';
      } else if (dMid > 0.05) {
        ctx.strokeStyle = '#1e66d0';
      } else {
        ctx.strokeStyle = '#334155';
      }
      ctx.beginPath();
      ctx.moveTo(toX(k / (n - 1)), toY(current[k]));
      ctx.lineTo(toX((k + 1) / (n - 1)), toY(current[k + 1]));
      ctx.stroke();
    }
    ctx.restore();

    // Rótulos inline discretos CORTE (-) e ATERRO (+) sobre as regiões hachuradas
    if (maxCutVal < -0.55 && maxCutIdx >= 0) {
      const cx = toX(maxCutIdx / (n - 1));
      const cy = toY(current[maxCutIdx]) + 13;
      this._drawZoneTag(ctx, cx, Math.min(y + h - 10, cy), 'CORTE (-)', '#b91c1c', x, w);
    }
    if (maxFillVal > 0.55 && maxFillIdx >= 0) {
      const fx = toX(maxFillIdx / (n - 1));
      const fy = toY(original[maxFillIdx]) + 13;
      this._drawZoneTag(ctx, fx, Math.min(y + h - 10, fy), 'ATERRO (+)', '#1d4ed8', x, w);
    }

    // Secções das edificações interceptadas pela linha de corte
    if (this.buildingSlices.length > 0) {
      this._drawBuildingSlices(ctx, toX, toY);
    }

    // Borda do gráfico
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.05;
    ctx.strokeRect(x, y, w, h);

    // Badges de extremidade (A / A' ou B / B')
    this._drawEndBadge(ctx, x + 14, y + 14, this.config.startLabel, this.config.accent);
    this._drawEndBadge(ctx, x + w - 14, y + 14, this.config.endLabel, this.config.accent);

    // Anotação discreta de Máxima Escavação e Máximo Aterro no perfil atual
    if (maxCutVal < -0.05 || maxFillVal > 0.05) {
      this._drawExtremaCallout(ctx, maxCutVal, maxFillVal);
    }

    // Rótulo vertical "Cota (m)"
    ctx.save();
    ctx.translate(12, y + h / 2);
    ctx.rotate(-Math.PI / 2);
    ctx.fillStyle = '#64748b';
    ctx.font = '600 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Cota (m)', 0, 0);
    ctx.restore();

    // Tooltip interativo
    if (this.hoverT !== null) {
      this._drawHoverReadout(ctx, toX, toY, n);
    }
  }

  _drawBuildingSlices(ctx, toX, toY) {
    const { x, y, w, h } = this.plotRect;
    const current = this.profile.current;
    const n = current.length;

    const sampleCurrentAt = (t) => {
      const clamped = Math.max(0, Math.min(1, t));
      const f = clamped * (n - 1);
      const i0 = Math.floor(f);
      const i1 = Math.min(n - 1, i0 + 1);
      return current[i0] + (current[i1] - current[i0]) * (f - i0);
    };

    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, w, h);
    ctx.clip();

    for (const s of this.buildingSlices) {
      const x0 = toX(s.t0);
      const x1 = toX(s.t1);
      const rw = Math.max(2, x1 - x0);
      const yTop = toY(s.zTop);
      const yBase = toY(s.zBase);
      const rh = Math.max(2, yBase - yTop);

      // Apoio estrutural sob a edificação no corte (Embasamento hachurado ou Pilotis)
      if (s.supportMode === 'plinth') {
        const steps = Math.max(8, Math.round((s.t1 - s.t0) * 80));
        let hasGap = false;
        const pts = [];
        for (let k = 0; k <= steps; k++) {
          const t = s.t0 + (s.t1 - s.t0) * (k / steps);
          const gZ = sampleCurrentAt(t);
          if (gZ < s.zBase - 0.05) hasGap = true;
          pts.push({ px: toX(t), py: toY(Math.min(s.zBase, gZ)) });
        }
        if (hasGap) {
          ctx.beginPath();
          ctx.moveTo(x0, yBase);
          ctx.lineTo(x1, yBase);
          for (let k = pts.length - 1; k >= 0; k--) {
            ctx.lineTo(pts[k].px, pts[k].py);
          }
          ctx.closePath();
          ctx.fillStyle = this._plinthPattern;
          ctx.fill();
          ctx.strokeStyle = '#475569';
          ctx.lineWidth = 1.3;
          ctx.stroke();
        }
      } else if (s.supportMode === 'pilotis') {
        const spanM = (s.t1 - s.t0) * WORLD_SIZE;
        const insetT = Math.min(0.45, spanM * 0.14) / WORLD_SIZE;
        const tStart = s.t0 + insetT;
        const tEnd = s.t1 - insetT;
        const cols = spanM < 3.5 ? 2 : Math.max(2, Math.round(spanM / 6) + 1);

        ctx.fillStyle = '#475569';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 0.85;
        for (let c = 0; c < cols; c++) {
          const frac = cols === 1 ? 0.5 : c / (cols - 1);
          const tc = tStart + (tEnd - tStart) * frac;
          const gZ = sampleCurrentAt(tc);
          if (s.zBase - gZ > 0.08) {
            const cx = toX(tc);
            const gy = toY(gZ);
            ctx.fillRect(cx - 1.8, yBase, 3.6, Math.max(1, gy - yBase));
            ctx.strokeRect(cx - 1.8, yBase, 3.6, Math.max(1, gy - yBase));
          }
        }
      }

      // Volume em corte (preenchimento translúcido)
      ctx.fillStyle = `${s.color}${s.selected ? '40' : '2c'}`;
      ctx.fillRect(x0, yTop, rw, rh);

      // Linhas horizontais internas representando as lajes de cada pavimento
      if (s.floors > 1) {
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
        ctx.lineWidth = 1;
        ctx.setLineDash([4, 2]);
        ctx.beginPath();
        for (let f = 1; f < s.floors; f++) {
          const fy = toY(s.zBase + f * s.floorHeight);
          ctx.moveTo(x0, fy);
          ctx.lineTo(x0 + rw, fy);
        }
        ctx.stroke();
        ctx.setLineDash([]);
      }

      // Contorno arquitetônico da secção
      ctx.strokeStyle = s.selected ? '#0f172a' : s.color;
      ctx.lineWidth = s.selected ? 2 : 1.5;
      ctx.strokeRect(x0, yTop, rw, rh);

      // Linha reforçada da laje de piso / cota de soleira (Z)
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(x0 - 2, yBase);
      ctx.lineTo(x0 + rw + 2, yBase);
      ctx.stroke();

      // Etiqueta compacta sobre a cobertura
      if (rw >= 18) {
        const label = `${s.name} · +${s.zBase.toFixed(1)}m`;
        ctx.font = '700 9px "Inter", "Segoe UI", system-ui, sans-serif';
        const tw = ctx.measureText(label).width;
        const cx = Math.max(x + tw / 2 + 5, Math.min(x + w - tw / 2 - 5, x0 + rw / 2));
        const ly = Math.max(y + 10, yTop - 9);

        ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
        ctx.beginPath();
        ctx.roundRect(cx - tw / 2 - 4, ly - 6.5, tw + 8, 13, 3);
        ctx.fill();

        ctx.fillStyle = s.selected ? '#0f172a' : '#334155';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, cx, ly + 0.5);
      }
    }

    ctx.restore();
  }

  _drawZoneTag(ctx, cx, cy, text, color, plotX, plotW) {
    ctx.save();
    ctx.font = '700 9px "Inter", "Segoe UI", system-ui, sans-serif';
    const tw = ctx.measureText(text).width;
    const clampedX = Math.max(plotX + tw / 2 + 6, Math.min(plotX + plotW - tw / 2 - 6, cx));

    ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
    ctx.beginPath();
    ctx.roundRect(clampedX - tw / 2 - 4, cy - 6.5, tw + 8, 13, 3);
    ctx.fill();

    ctx.fillStyle = color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, clampedX, cy + 0.5);
    ctx.restore();
  }

  _drawExtremaCallout(ctx, maxCutVal, maxFillVal) {
    const { x, y, w } = this.plotRect;
    const cutText = `Máx Escavação: ${maxCutVal < -0.05 ? `${maxCutVal.toFixed(1)} m` : '0.0 m'}`;
    const fillText = `Máx Aterro: ${maxFillVal > 0.05 ? `+${maxFillVal.toFixed(1)} m` : '0.0 m'}`;

    ctx.save();
    ctx.font = '600 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    const w1 = ctx.measureText(cutText).width;
    const w2 = ctx.measureText(fillText).width;
    const boxW = Math.max(w1, w2) + 18;
    const boxH = 34;
    const bx = x + w - boxW - 32;
    const by = y + 7;

    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.shadowColor = 'rgba(15, 23, 42, 0.08)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();
    ctx.stroke();

    ctx.shadowColor = 'transparent';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';

    ctx.fillStyle = maxCutVal < -0.05 ? '#b91c1c' : '#64748b';
    ctx.fillText(cutText, bx + 9, by + 6);

    ctx.fillStyle = maxFillVal > 0.05 ? '#1d4ed8' : '#64748b';
    ctx.fillText(fillText, bx + 9, by + 19);
    ctx.restore();
  }

  _drawEndBadge(ctx, bx, by, label, color) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(bx, by, 9, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#ffffff';
    ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, bx, by + 0.5);
    ctx.restore();
  }

  _drawHoverReadout(ctx, toX, toY, n) {
    const { x, y, w, h } = this.plotRect;
    const t = Math.max(0, Math.min(1, this.hoverT));
    const idx = Math.min(n - 1, Math.round(t * (n - 1)));
    const origH = this.profile.original[idx];
    const currH = this.profile.current[idx];
    const diff = currH - origH;
    const dist = t * WORLD_SIZE;

    const px = toX(t);
    const pyOrig = toY(origH);
    const pyCurr = toY(currH);

    ctx.save();
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(px, y);
    ctx.lineTo(px, y + h);
    ctx.stroke();

    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.arc(px, pyOrig, 3, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = diff < -0.05 ? '#d93829' : diff > 0.05 ? '#1e66d0' : '#334155';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(px, pyCurr, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    const sign = diff >= 0 ? '+' : '';
    const line1 = `Dist: ${dist.toFixed(1)} m`;
    const line2 = `Edit: ${currH.toFixed(1)} m  |  Nat: ${origH.toFixed(1)} m`;
    const line3 = `Δ Cota: ${sign}${diff.toFixed(1)} m`;

    const boxW = 148;
    const boxH = 48;
    const bx = px + 10 + boxW > x + w ? px - boxW - 10 : px + 10;
    const by = y + 6;

    ctx.fillStyle = 'rgba(15, 23, 42, 0.90)';
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 6);
    ctx.fill();

    ctx.fillStyle = '#e2e8f0';
    ctx.font = '600 10px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(line1, bx + 8, by + 6);
    ctx.fillStyle = '#cbd5e1';
    ctx.font = '500 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(line2, bx + 8, by + 19);

    ctx.fillStyle = Math.abs(diff) < 0.05 ? '#94a3b8' : diff > 0 ? '#60a5fa' : '#f87171';
    ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(line3, bx + 8, by + 32);
    ctx.restore();
  }
}
