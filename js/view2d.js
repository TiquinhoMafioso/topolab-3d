import { GRID_SIZE, WORLD_SIZE, elevationToRGB } from './terrain.js';
import { extractContours } from './marchingSquares.js';
import { getWorldPolygon, pointInPolygon } from './buildings.js';
import { getExpandedPolygon } from './implantation.js';

const TOOL_HEX = {
  escavar: '#d93829',
  elevar: '#1e66d0',
  aplainar: '#d97706',
};

/**
 * View2D — Planta Baixa Topográfica 2D com curvas de nível (Marching Squares),
 * setas arquitetônicas de direção de visada nos cortes A-A' e B-B',
 * legenda técnica ao vivo no canto inferior direito, rosa dos ventos,
 * escala gráfica, demarcação de desafios e escultura direta no mapa.
 */
export class View2D {
  constructor(canvas, terrain, state, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.terrain = terrain;
    this.state = state;
    this.callbacks = callbacks;

    this.showHypsometric = true;
    this.contours = [];
    this.stats = terrain.getStats();
    this.challengeResult = null;
    this.buildings = [];
    this.selectedBuildingId = null;
    this.draggingBuilding = null;
    this.previewPlateauMargin = false;
    this.hoverUV = null;
    this.isSculpting = false;

    // Offscreen 60x60 para tintura hipsométrica suave
    this._tintCanvas = document.createElement('canvas');
    this._tintCanvas.width = GRID_SIZE;
    this._tintCanvas.height = GRID_SIZE;
    this._tintCtx = this._tintCanvas.getContext('2d');
    this._tintImageData = this._tintCtx.createImageData(GRID_SIZE, GRID_SIZE);

    this.mapRect = { x: 0, y: 0, size: 100 };

    this._bindEvents();
    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.canvas.parentElement);

    this.recomputeContours();
    this.resize();
  }

  recomputeContours() {
    this.contours = extractContours(
      this.terrain.heights,
      this.terrain.gridSize,
      this.state.contourInterval,
      5
    );
    this._updateTintTexture();
    return this.contours;
  }

  setStats(stats) {
    this.stats = stats;
  }

  setChallengeResult(result) {
    this.challengeResult = result;
  }

  setBuildings(buildings, selectedId = null) {
    this.buildings = buildings || [];
    this.selectedBuildingId = selectedId;
  }

  setPreviewPlateauMargin(active) {
    this.previewPlateauMargin = Boolean(active);
    this.render();
  }

  _hitTestBuilding(u, v) {
    if (!this.buildings || this.buildings.length === 0) return null;
    const wx = u * WORLD_SIZE;
    const wy = v * WORLD_SIZE;

    // Prioriza a edificação já selecionada para facilitar o arrasto
    if (this.selectedBuildingId) {
      const sel = this.buildings.find((b) => b.id === this.selectedBuildingId);
      if (sel && pointInPolygon(wx, wy, getWorldPolygon(sel))) return sel;
    }
    for (let i = this.buildings.length - 1; i >= 0; i--) {
      const b = this.buildings[i];
      if (pointInPolygon(wx, wy, getWorldPolygon(b))) return b;
    }
    return null;
  }

  _updateTintTexture() {
    const data = this._tintImageData.data;
    const heights = this.terrain.heights;
    for (let k = 0; k < heights.length; k++) {
      const [r, g, b] = elevationToRGB(heights[k]);
      const p = k * 4;
      data[p] = Math.round(r * 255);
      data[p + 1] = Math.round(g * 255);
      data[p + 2] = Math.round(b * 255);
      data[p + 3] = 255;
    }
    this._tintCtx.putImageData(this._tintImageData, 0, 0);
  }

  setShowHypsometric(enabled) {
    this.showHypsometric = enabled;
    this.render();
  }

  setExternalHover(uv) {
    this.hoverUV = uv;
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

    // Margens generosas para badges A/A'/B/B', setas de visada e legenda lateral
    const padX = 52;
    const padTop = 32;
    const padBottom = 36;
    const availW = Math.max(80, w - padX * 2);
    const availH = Math.max(80, h - padTop - padBottom);
    const size = Math.min(availW, availH);

    // Se houver espaço horizontal sobrando, desloca levemente para a esquerda para dar espaço limpo à legenda no canto inferior direito
    const extraW = availW - size;
    const shiftLeft = extraW > 130 ? Math.min(54, extraW * 0.28) : 0;
    const x = Math.round((w - size) / 2 - shiftLeft);
    const y = Math.round(padTop + (availH - size) / 2);

    this.mapRect = { x, y, size };
    this.render();
  }

  _clientToUV(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const { x, y, size } = this.mapRect;
    const u = (px - x) / size;
    const v = (py - y) / size;
    if (u < 0 || u > 1 || v < 0 || v > 1) return null;
    return { u, v };
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const uv = this._clientToUV(e.clientX, e.clientY);
      if (!uv) return;

      // Verifica se o clique atingiu uma edificação para selecionar/arrastar
      const hitBld = this._hitTestBuilding(uv.u, uv.v);
      if (hitBld) {
        const wx = uv.u * WORLD_SIZE;
        const wy = uv.v * WORLD_SIZE;
        this.draggingBuilding = {
          id: hitBld.id,
          offsetX: wx - hitBld.x,
          offsetY: wy - hitBld.y,
        };
        this.canvas.setPointerCapture(e.pointerId);
        this.canvas.style.cursor = 'grabbing';
        if (this.callbacks.onBuildingSelect) {
          this.callbacks.onBuildingSelect(hitBld.id);
        }
        return;
      }

      this.isSculpting = true;
      this.hoverUV = uv;
      this.canvas.setPointerCapture(e.pointerId);
      this.terrain.beginStroke(this.state.tool, uv.u, uv.v);
      this.callbacks.onSculpt(uv.u, uv.v, 1.0);
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const uv = this._clientToUV(e.clientX, e.clientY);

      if (this.draggingBuilding) {
        const rect = this.canvas.getBoundingClientRect();
        const { x, y, size } = this.mapRect;
        const rawU = (e.clientX - rect.left - x) / size;
        const rawV = (e.clientY - rect.top - y) / size;
        const nx = Math.max(0, Math.min(WORLD_SIZE, rawU * WORLD_SIZE - this.draggingBuilding.offsetX));
        const ny = Math.max(0, Math.min(WORLD_SIZE, rawV * WORLD_SIZE - this.draggingBuilding.offsetY));
        if (this.callbacks.onBuildingMove) {
          this.callbacks.onBuildingMove(this.draggingBuilding.id, nx, ny);
        }
        return;
      }

      this.hoverUV = uv;
      this.callbacks.onHover(uv ? uv.u : null, uv ? uv.v : null);
      if (this.isSculpting && uv) {
        this.callbacks.onSculpt(uv.u, uv.v, 0.72);
      } else {
        const hitBld = uv ? this._hitTestBuilding(uv.u, uv.v) : null;
        this.canvas.style.cursor = hitBld ? 'grab' : 'crosshair';
        this.render();
      }
    });

    const stop = (e) => {
      if (this.draggingBuilding) {
        this.draggingBuilding = null;
        this.canvas.style.cursor = 'crosshair';
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
        return;
      }
      if (this.isSculpting) {
        this.isSculpting = false;
        this.terrain.endStroke();
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      }
    };

    this.canvas.addEventListener('pointerup', stop);
    this.canvas.addEventListener('pointercancel', stop);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.isSculpting && !this.draggingBuilding) {
        this.hoverUV = null;
        this.canvas.style.cursor = 'crosshair';
        this.callbacks.onHover(null, null);
        this.render();
      }
    });
  }

  render() {
    const ctx = this.ctx;
    if (!this.width || !this.height) return;

    const { x, y, size } = this.mapRect;

    // Fundo limpo do card técnico
    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, this.width, this.height);

    // Moldura do terreno
    ctx.save();
    ctx.beginPath();
    ctx.rect(x, y, size, size);
    ctx.clip();

    // Fundo base cartográfico
    ctx.fillStyle = '#fdfcf9';
    ctx.fillRect(x, y, size, size);

    // Tintura hipsométrica suave
    if (this.showHypsometric) {
      ctx.save();
      ctx.globalAlpha = 0.34;
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this._tintCanvas, x, y, size, size);
      ctx.restore();
    }

    // Grade métrica de referência (a cada 20 m)
    ctx.strokeStyle = 'rgba(71, 85, 105, 0.11)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let m = 20; m < WORLD_SIZE; m += 20) {
      const t = m / WORLD_SIZE;
      const gx = x + t * size;
      const gy = y + t * size;
      ctx.moveTo(gx, y);
      ctx.lineTo(gx, y + size);
      ctx.moveTo(x, gy);
      ctx.lineTo(x + size, gy);
    }
    ctx.stroke();

    // 1. Curvas Intermediárias
    ctx.strokeStyle = '#9c7858';
    ctx.lineWidth = 0.9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let c = 0; c < this.contours.length; c++) {
      const layer = this.contours[c];
      if (layer.isMaster) continue;
      const segs = layer.segments;
      for (let s = 0; s < segs.length; s++) {
        const seg = segs[s];
        ctx.moveTo(x + seg[0] * size, y + seg[1] * size);
        ctx.lineTo(x + seg[2] * size, y + seg[3] * size);
      }
    }
    ctx.stroke();

    // 2. Curvas Mestras
    ctx.strokeStyle = '#6c3511';
    ctx.lineWidth = 2.0;
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
    ctx.beginPath();
    for (let c = 0; c < this.contours.length; c++) {
      const layer = this.contours[c];
      if (!layer.isMaster) continue;
      const polys = layer.polylines;
      for (let p = 0; p < polys.length; p++) {
        const poly = polys[p];
        if (poly.length < 2) continue;
        ctx.moveTo(x + poly[0][0] * size, y + poly[0][1] * size);
        for (let k = 1; k < poly.length; k++) {
          ctx.lineTo(x + poly[k][0] * size, y + poly[k][1] * size);
        }
      }
    }
    ctx.stroke();

    // 3. Rótulos de cota nas curvas mestras
    this._drawMasterLabels(ctx, x, y, size);

    // 4. Ponto culminante (triângulo de cota máxima)
    if (this.stats && typeof this.stats.maxU === 'number') {
      const px = x + this.stats.maxU * size;
      const py = y + this.stats.maxV * size;
      ctx.save();
      ctx.fillStyle = '#334155';
      ctx.beginPath();
      ctx.moveTo(px, py - 4.5);
      ctx.lineTo(px + 4, py + 3);
      ctx.lineTo(px - 4, py + 3);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 5. Sobreposição de Desafios (Platô ou Rampa)
    if (this.challengeResult && this.challengeResult.mode !== 'free') {
      this._drawChallengeOverlay(ctx, x, y, size);
    }

    // 5b. Projeção das Edificações (com rótulo N.P. e destaque de seleção)
    if (this.buildings && this.buildings.length > 0) {
      this._drawBuildings(ctx, x, y, size);
    }

    // 6. Cursor de pincel 2D (oculto enquanto passa sobre/arrasta edificação)
    if (this.hoverUV && !this.draggingBuilding && !this._hitTestBuilding(this.hoverUV.u, this.hoverUV.v)) {
      const cx = x + this.hoverUV.u * size;
      const cy = y + this.hoverUV.v * size;
      const radPx = (this.state.brushRadius / WORLD_SIZE) * size;
      const color = TOOL_HEX[this.state.tool] || '#d93829';

      ctx.save();
      ctx.strokeStyle = color;
      ctx.fillStyle = `${color}1a`;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([4, 3]);
      ctx.beginPath();
      ctx.arc(cx, cy, radPx, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.setLineDash([]);

      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(cx, cy, 2.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore(); // fim do clip da área do terreno

    // Borda nítida da planta
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 1.15;
    ctx.strokeRect(x, y, size, size);

    // 7. Linhas de Corte A-A' e B-B' com setas arquitetônicas de direção de visada
    this._drawSectionOverlay(ctx, x, y, size);

    // 8. Rosa dos Ventos (Norte) no topo direito do mapa
    this._drawNorthArrow(ctx, x + size - 18, y + 20);

    // 9. Barra de Escala no canto inferior esquerdo do painel
    this._drawScaleBar(ctx, 14, this.height - 16, size);

    // 10. Legenda técnica limpa no canto inferior direito
    this._drawLegendBox(ctx);
  }

  _drawBuildings(ctx, x, y, size) {
    for (const b of this.buildings) {
      const poly = getWorldPolygon(b);
      if (poly.length < 3) continue;
      const isSel = b.id === this.selectedBuildingId;

      ctx.save();

      // Perímetro tracejado sutil indicando a folga do platô (quando aplicado ou ao ajustar folga)
      if (b.hasPlateau || (isSel && this.previewPlateauMargin)) {
        const margin = b.plateauMargin || 2;
        const expanded = getExpandedPolygon(poly, margin);
        ctx.beginPath();
        expanded.forEach((p, idx) => {
          const px = x + (p.x / WORLD_SIZE) * size;
          const py = y + (p.y / WORLD_SIZE) * size;
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.closePath();
        ctx.strokeStyle = isSel && this.previewPlateauMargin ? '#d97706' : 'rgba(71, 85, 105, 0.58)';
        ctx.lineWidth = isSel && this.previewPlateauMargin ? 1.55 : 1.1;
        ctx.setLineDash([5, 4]);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      ctx.beginPath();
      poly.forEach((p, idx) => {
        const px = x + (p.x / WORLD_SIZE) * size;
        const py = y + (p.y / WORLD_SIZE) * size;
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.closePath();

      ctx.fillStyle = `${b.color}${isSel ? '4a' : '30'}`;
      ctx.fill();

      ctx.strokeStyle = isSel ? '#0f172a' : b.color;
      ctx.lineWidth = isSel ? 2.1 : 1.5;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Vértices sutis quando selecionado
      if (isSel) {
        ctx.fillStyle = '#ffffff';
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1.4;
        for (const p of poly) {
          const px = x + (p.x / WORLD_SIZE) * size;
          const py = y + (p.y / WORLD_SIZE) * size;
          ctx.beginPath();
          ctx.arc(px, py, 2.8, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        }
      }

      // Rótulo central com nome e Nível do Piso (N.P.)
      const cx = x + (b.x / WORLD_SIZE) * size;
      const cy = y + (b.y / WORLD_SIZE) * size;
      const line1 = b.name;
      const line2 = `N.P. +${b.z.toFixed(1)} m`;

      ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
      const w1 = ctx.measureText(line1).width;
      ctx.font = '600 8.5px "Inter", "Segoe UI", system-ui, sans-serif';
      const w2 = ctx.measureText(line2).width;
      const pillW = Math.max(w1, w2) + 10;
      const pillH = 24;

      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = isSel ? '#0f172a' : '#cbd5e1';
      ctx.lineWidth = isSel ? 1.2 : 0.9;
      ctx.beginPath();
      ctx.roundRect(cx - pillW / 2, cy - pillH / 2, pillW, pillH, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#0f172a';
      ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(line1, cx, cy - 5);

      ctx.fillStyle = '#334155';
      ctx.font = '600 8.5px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.fillText(line2, cx, cy + 6);
      ctx.restore();
    }
  }

  _drawChallengeOverlay(ctx, x, y, size) {
    const res = this.challengeResult;
    const strokeCol = res.passed ? '#059669' : '#d97706';
    const fillCol = res.passed ? 'rgba(5, 150, 105, 0.14)' : 'rgba(217, 119, 6, 0.13)';

    if (res.mode === 'plateau') {
      const { uMin, uMax, vMin, vMax } = res.zone;
      const rx = x + uMin * size;
      const ry = y + vMin * size;
      const rw = (uMax - uMin) * size;
      const rh = (vMax - vMin) * size;

      ctx.save();
      ctx.fillStyle = fillCol;
      ctx.fillRect(rx, ry, rw, rh);

      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.strokeRect(rx, ry, rw, rh);
      ctx.setLineDash([]);

      // Rótulo do platô
      const label = `PLATÔ · Alvo ${res.targetH.toFixed(1)}m`;
      ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.beginPath();
      ctx.roundRect(rx + (rw - tw) / 2 - 5, ry + 5, tw + 10, 15, 4);
      ctx.fill();

      ctx.fillStyle = strokeCol;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, rx + rw / 2, ry + 12.5);
      ctx.restore();
    } else if (res.mode === 'ramp') {
      const { p1, p2, corridorWidthMeters } = res.path;
      const x1 = x + p1.u * size;
      const y1 = y + p1.v * size;
      const x2 = x + p2.u * size;
      const y2 = y + p2.v * size;
      const corridorPx = (corridorWidthMeters / WORLD_SIZE) * size;

      ctx.save();
      // Faixa do corredor
      ctx.strokeStyle = fillCol;
      ctx.lineWidth = corridorPx;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();

      // Eixo tracejado da rampa
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 2;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.setLineDash([]);

      // Marcadores P1 e P2
      const drawPin = (px, py, txt) => {
        ctx.fillStyle = strokeCol;
        ctx.beginPath();
        ctx.arc(px, py, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 1.8;
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.font = '700 9px "Inter", "Segoe UI", system-ui, sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, px, py + 0.5);
      };
      drawPin(x1, y1, 'P1');
      drawPin(x2, y2, 'P2');

      // Pill de declividade média no ponto médio
      const mx = (x1 + x2) / 2;
      const my = (y1 + y2) / 2;
      const tag = `Decliv. ${res.avgSlope.toFixed(1)}%`;
      ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
      const tw = ctx.measureText(tag).width;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
      ctx.strokeStyle = strokeCol;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.roundRect(mx - tw / 2 - 6, my - 19, tw + 12, 16, 4);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = strokeCol;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tag, mx, my - 11);
      ctx.restore();
    }
  }

  _drawMasterLabels(ctx, x, y, size) {
    const placed = [];
    const minDistSq = 34 * 34;

    ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    for (let c = 0; c < this.contours.length; c++) {
      const layer = this.contours[c];
      if (!layer.isMaster || !layer.polylines) continue;

      const labelText = `${Math.round(layer.level)}m`;
      const polys = layer.polylines;

      for (let p = 0; p < polys.length; p++) {
        const poly = polys[p];
        if (poly.length < 7) continue;

        const count = poly.length > 44 ? 2 : 1;
        for (let k = 0; k < count; k++) {
          const frac = count === 1 ? 0.5 : k === 0 ? 0.33 : 0.68;
          const idx = Math.min(poly.length - 2, Math.max(1, Math.floor(poly.length * frac)));
          const pt = poly[idx];
          const px = x + pt[0] * size;
          const py = y + pt[1] * size;

          if (px < x + 18 || px > x + size - 18 || py < y + 14 || py > y + size - 14) {
            continue;
          }

          let overlaps = false;
          for (let q = 0; q < placed.length; q++) {
            const dx = placed[q][0] - px;
            const dy = placed[q][1] - py;
            if (dx * dx + dy * dy < minDistSq) {
              overlaps = true;
              break;
            }
          }
          if (overlaps) continue;

          const pPrev = poly[Math.max(0, idx - 2)];
          const pNext = poly[Math.min(poly.length - 1, idx + 2)];
          let angle = Math.atan2(pNext[1] - pPrev[1], pNext[0] - pPrev[0]);
          if (angle > Math.PI / 2) angle -= Math.PI;
          if (angle < -Math.PI / 2) angle += Math.PI;

          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(angle);

          const textW = ctx.measureText(labelText).width;
          ctx.fillStyle = 'rgba(253, 252, 249, 0.88)';
          ctx.fillRect(-textW / 2 - 2.5, -5.5, textW + 5, 11);

          ctx.fillStyle = '#5a290b';
          ctx.fillText(labelText, 0, 0.5);
          ctx.restore();

          placed.push([px, py]);
        }
      }
    }
  }

  _drawArrow(ctx, x1, y1, x2, y2, color) {
    const angle = Math.atan2(y2 - y1, x2 - x1);
    const headLen = 6.5;

    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 1.8;
    ctx.lineCap = 'round';

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x2, y2);
    ctx.lineTo(x2 - headLen * Math.cos(angle - Math.PI / 6), y2 - headLen * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(x2 - headLen * Math.cos(angle + Math.PI / 6), y2 - headLen * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  _drawSectionOverlay(ctx, x, y, size) {
    const yAA = y + this.state.posAA * size;
    const xBB = x + this.state.posBB * size;

    const drawBadge = (bx, by, label, color) => {
      ctx.save();
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(bx, by, 10.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = '700 10.5px "Inter", "Segoe UI", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, bx, by + 0.5);
      ctx.restore();
    };

    // === LINHA A-A' (Oeste -> Leste, vermelha) ===
    ctx.save();
    ctx.strokeStyle = '#d93829';
    ctx.lineWidth = 1.9;
    ctx.setLineDash([7, 4, 2, 4]);
    ctx.beginPath();
    ctx.moveTo(x - 10, yAA);
    ctx.lineTo(x + size + 10, yAA);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Setas arquitetônicas de visada para o Norte (acima dos marcadores A e A')
    const axLeft = x - 22;
    const axRight = x + size + 22;
    drawBadge(axLeft, yAA, 'A', '#d93829');
    drawBadge(axRight, yAA, "A'", '#d93829');
    this._drawArrow(ctx, axLeft, yAA - 12, axLeft, yAA - 27, '#d93829');
    this._drawArrow(ctx, axRight, yAA - 12, axRight, yAA - 27, '#d93829');

    // === LINHA B-B' (Sul -> Norte, azul) ===
    ctx.save();
    ctx.strokeStyle = '#1e66d0';
    ctx.lineWidth = 1.9;
    ctx.setLineDash([7, 4, 2, 4]);
    ctx.beginPath();
    ctx.moveTo(xBB, y - 8);
    ctx.lineTo(xBB, y + size + 8);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // B fica no Sul (embaixo) e B' no Norte (em cima), com setas de visada para Oeste (esquerda)
    const byTop = y - 16;
    const byBot = y + size + 17;
    drawBadge(xBB, byBot, 'B', '#1e66d0');
    drawBadge(xBB, byTop, "B'", '#1e66d0');
    this._drawArrow(ctx, xBB - 12, byBot, xBB - 27, byBot, '#1e66d0');
    this._drawArrow(ctx, xBB - 12, byTop, xBB - 27, byTop, '#1e66d0');

    // Interseção A-A' ∩ B-B'
    ctx.save();
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(xBB, yAA, 3.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  _drawNorthArrow(ctx, cx, cy) {
    ctx.save();
    ctx.translate(cx, cy);

    ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(0, 0, 13.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#1e293b';
    ctx.beginPath();
    ctx.moveTo(0, -9.5);
    ctx.lineTo(4.2, 3.5);
    ctx.lineTo(0, 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#94a3b8';
    ctx.beginPath();
    ctx.moveTo(0, -9.5);
    ctx.lineTo(-4.2, 3.5);
    ctx.lineTo(0, 1);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0f172a';
    ctx.font = '800 8px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('N', 0, 3.5);
    ctx.restore();
  }

  _drawScaleBar(ctx, sx, sy, mapSize) {
    // Barra fiel à escala cartográfica: 40 m (= 1/3 da largura do terreno de 120 m)
    const totalMeters = 40;
    const barPx = Math.max(54, Math.min(110, (totalMeters / WORLD_SIZE) * mapSize));
    const halfPx = barPx / 2;

    ctx.save();
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(sx, sy - 6, halfPx, 4.5);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(sx + halfPx, sy - 6, halfPx, 4.5);
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = 1.1;
    ctx.strokeRect(sx, sy - 6, barPx, 4.5);

    ctx.fillStyle = '#475569';
    ctx.font = '600 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'left';
    ctx.fillText('0m', sx, sy + 1);
    ctx.textAlign = 'center';
    ctx.fillText('20m', sx + halfPx, sy + 1);
    ctx.textAlign = 'right';
    ctx.fillText('40m', sx + barPx, sy + 1);
    ctx.restore();
  }

  _drawLegendBox(ctx) {
    const inter = this.state.contourInterval;
    const master = inter * 5;
    const maxH = this.stats ? this.stats.maxH.toFixed(1) : '—';
    const minH = this.stats ? this.stats.minH.toFixed(1) : '—';

    const boxW = 148;
    const boxH = 74;
    const bx = this.width - boxW - 10;
    const by = this.height - boxH - 10;

    ctx.save();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.94)';
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.roundRect(bx, by, boxW, boxH, 7);
    ctx.fill();
    ctx.stroke();

    ctx.font = '500 10px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';

    // Linha 1: Curva Mestra
    const y1 = by + 14;
    ctx.strokeStyle = '#6c3511';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(bx + 10, y1);
    ctx.lineTo(bx + 24, y1);
    ctx.stroke();
    ctx.fillStyle = '#334155';
    ctx.fillText(`Curva Mestra (${master} m)`, bx + 30, y1 + 0.5);

    // Linha 2: Curva Intermediária
    const y2 = by + 30;
    ctx.strokeStyle = '#9c7858';
    ctx.lineWidth = 1.1;
    ctx.beginPath();
    ctx.moveTo(bx + 10, y2);
    ctx.lineTo(bx + 24, y2);
    ctx.stroke();
    ctx.fillStyle = '#475569';
    ctx.fillText(`Curva Interm. (${inter} m)`, bx + 30, y2 + 0.5);

    // Linha 3: Cota Máxima
    const y3 = by + 47;
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.moveTo(bx + 17, y3 - 3.5);
    ctx.lineTo(bx + 20.5, y3 + 3);
    ctx.lineTo(bx + 13.5, y3 + 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '600 10px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(`Cota Máxima: ${maxH} m`, bx + 30, y3 + 0.5);

    // Linha 4: Cota Mínima
    const y4 = by + 62;
    ctx.fillStyle = '#64748b';
    ctx.beginPath();
    ctx.moveTo(bx + 17, y4 + 3.5);
    ctx.lineTo(bx + 20.5, y4 - 3);
    ctx.lineTo(bx + 13.5, y4 - 3);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.fillText(`Cota Mínima: ${minH} m`, bx + 30, y4 + 0.5);

    ctx.restore();
  }
}
