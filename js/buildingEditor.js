import {
  BUILDING_PALETTE,
  computePolygonArea,
  computePolygonPerimeter,
} from './buildings.js';

const BOARD_METERS = 40; // Prancheta 40×40 m (-20 m a +20 m)
const HALF_BOARD = BOARD_METERS / 2;

/**
 * BuildingEditor — Modal "Estúdio de Volumetria" com prancheta 2D quadriculada (40×40 m, snap 1 m).
 * Permite desenhar polígonos fechados por cliques, inserir retângulo rápido e configurar
 * nome, pavimentos (1..6), pé-direito e cor antes de salvar e implantar no terreno.
 */
export class BuildingEditor {
  constructor(options) {
    this.onSave = options.onSave;
    this.getDefaultName = options.getDefaultName;

    this.modal = document.getElementById('building-modal');
    this.canvas = document.getElementById('bld-draft-canvas');
    this.ctx = this.canvas.getContext('2d');

    this.el = {
      title: document.getElementById('bld-modal-title'),
      name: document.getElementById('bld-input-name'),
      floors: document.getElementById('bld-input-floors'),
      floorsOut: document.getElementById('bld-val-floors'),
      floorHeight: document.getElementById('bld-input-floor-height'),
      colorSwatches: document.getElementById('bld-color-swatches'),
      colorCustom: document.getElementById('bld-input-color'),
      statArea: document.getElementById('bld-stat-area'),
      statPerim: document.getElementById('bld-stat-perim'),
      statHeight: document.getElementById('bld-stat-height'),
      hint: document.getElementById('bld-draft-hint'),
      btnRect: document.getElementById('btn-bld-rect'),
      btnUndo: document.getElementById('btn-bld-undo'),
      btnClear: document.getElementById('btn-bld-clear'),
      btnClose: document.getElementById('btn-bld-close'),
      btnCancel: document.getElementById('btn-bld-cancel'),
      btnSave: document.getElementById('btn-bld-save'),
    };

    this.editingId = null;
    this.points = [];
    this.closed = false;
    this.hoverPt = null;
    this.selectedColor = BUILDING_PALETTE[0];
    this.boardSize = 360;

    this._initSwatches();
    this._bindEvents();
  }

  _initSwatches() {
    this.el.colorSwatches.innerHTML = '';
    BUILDING_PALETTE.forEach((hex) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'color-swatch';
      btn.style.background = hex;
      btn.dataset.color = hex;
      btn.title = hex;
      btn.addEventListener('click', () => this._setColor(hex));
      this.el.colorSwatches.appendChild(btn);
    });
  }

  _setColor(hex) {
    this.selectedColor = hex;
    this.el.colorCustom.value = hex;
    this.el.colorSwatches.querySelectorAll('.color-swatch').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.color.toLowerCase() === hex.toLowerCase());
    });
    this.render();
  }

  openCreate() {
    this.editingId = null;
    this.points = [];
    this.closed = false;
    this.hoverPt = null;

    this.el.title.textContent = 'Estúdio de Volumetria — Nova Edificação';
    this.el.name.value = this.getDefaultName ? this.getDefaultName() : 'Bloco A';
    this.el.floors.value = '2';
    this.el.floorsOut.textContent = '2 pav.';
    this.el.floorHeight.value = '3.0';
    this._setColor(BUILDING_PALETTE[0]);

    this.modal.hidden = false;
    this._resizeCanvas();
    this._updateMetrics();
    this.render();
  }

  openEdit(building) {
    this.editingId = building.id;
    this.points = building.polygon.map((p) => ({ x: Math.round(p.x), y: Math.round(p.y) }));
    this.closed = this.points.length >= 3;
    this.hoverPt = null;

    this.el.title.textContent = `Estúdio de Volumetria — Editar ${building.name}`;
    this.el.name.value = building.name;
    this.el.floors.value = String(building.floors);
    this.el.floorsOut.textContent = `${building.floors} pav.`;
    this.el.floorHeight.value = building.floorHeight.toFixed(1);
    this._setColor(building.color);

    this.modal.hidden = false;
    this._resizeCanvas();
    this._updateMetrics();
    this.render();
  }

  close() {
    this.modal.hidden = true;
  }

  isOpen() {
    return !this.modal.hidden;
  }

  _resizeCanvas() {
    const parent = this.canvas.parentElement;
    const cssSize = Math.max(260, Math.min(400, parent ? parent.clientWidth : 360));
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.boardSize = cssSize;
    this.canvas.width = Math.round(cssSize * dpr);
    this.canvas.height = Math.round(cssSize * dpr);
    this.canvas.style.width = `${cssSize}px`;
    this.canvas.style.height = `${cssSize}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  _toBoardXY(metersX, metersY) {
    const pad = 18;
    const span = this.boardSize - pad * 2;
    return {
      px: pad + ((metersX + HALF_BOARD) / BOARD_METERS) * span,
      py: pad + ((metersY + HALF_BOARD) / BOARD_METERS) * span,
    };
  }

  _clientToMeters(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    const pad = 18;
    const span = this.boardSize - pad * 2;
    const u = (clientX - rect.left - pad) / span;
    const v = (clientY - rect.top - pad) / span;
    const rawX = u * BOARD_METERS - HALF_BOARD;
    const rawY = v * BOARD_METERS - HALF_BOARD;
    const x = Math.max(-HALF_BOARD, Math.min(HALF_BOARD, Math.round(rawX)));
    const y = Math.max(-HALF_BOARD, Math.min(HALF_BOARD, Math.round(rawY)));
    return { x, y };
  }

  _isNearFirstPoint(pt) {
    if (this.points.length < 3 || this.closed) return false;
    const first = this.points[0];
    return Math.hypot(pt.x - first.x, pt.y - first.y) <= 1.2;
  }

  _bindEvents() {
    this.el.btnClose.addEventListener('click', () => this.close());
    this.el.btnCancel.addEventListener('click', () => this.close());
    this.modal.addEventListener('click', (e) => { if (e.target === this.modal) this.close(); });
    this.el.floors.addEventListener('input', () => { this.el.floorsOut.textContent = `${this.el.floors.value} pav.`; this._updateMetrics(); });
    this.el.floorHeight.addEventListener('input', () => this._updateMetrics());
    this.el.colorCustom.addEventListener('input', (e) => this._setColor(e.target.value));
    this.el.btnRect.addEventListener('click', () => {
      this.points = [{ x: -7, y: -5 }, { x: 7, y: -5 }, { x: 7, y: 5 }, { x: -7, y: 5 }];
      this.closed = true; this._updateMetrics(); this.render();
    });
    this.el.btnUndo.addEventListener('click', () => {
      if (this.closed) this.closed = false;
      else if (this.points.length > 0) this.points.pop();
      this._updateMetrics(); this.render();
    });
    this.el.btnClear.addEventListener('click', () => {
      this.points = []; this.closed = false; this._updateMetrics(); this.render();
    });
    this.canvas.addEventListener('pointermove', (e) => { this.hoverPt = this._clientToMeters(e.clientX, e.clientY); this.render(); });
    this.canvas.addEventListener('pointerleave', () => { this.hoverPt = null; this.render(); });

    this.canvas.addEventListener('click', (e) => {
      const pt = this._clientToMeters(e.clientX, e.clientY);
      if (this.closed) {
        // Reinicia desenho ao clicar com polígono já fechado
        this.points = [pt];
        this.closed = false;
      } else if (this._isNearFirstPoint(pt)) {
        this.closed = true;
      } else {
        const last = this.points[this.points.length - 1];
        if (!last || last.x !== pt.x || last.y !== pt.y) {
          this.points.push(pt);
        }
      }
      this._updateMetrics();
      this.render();
    });

    this.canvas.addEventListener('dblclick', () => {
      if (!this.closed && this.points.length >= 3) {
        this.closed = true;
        this._updateMetrics();
        this.render();
      }
    });

    this.el.btnSave.addEventListener('click', () => {
      if (!this.closed || this.points.length < 3) return;
      const area = computePolygonArea(this.points);
      if (area < 2) return;

      const payload = {
        name: this.el.name.value.trim() || 'Bloco',
        polygon: this.points.map((p) => ({ x: p.x, y: p.y })),
        floors: Number(this.el.floors.value) || 2,
        floorHeight: Number(this.el.floorHeight.value) || 3.0,
        color: this.selectedColor,
      };
      this.close();
      if (this.onSave) this.onSave(payload, this.editingId);
    });
  }

  _updateMetrics() {
    const area = this.closed ? computePolygonArea(this.points) : 0;
    const perim = this.closed
      ? computePolygonPerimeter(this.points)
      : this._openPathLength();
    const floors = Number(this.el.floors.value) || 1;
    const fh = Number(this.el.floorHeight.value) || 3.0;

    this.el.statArea.textContent = `${area.toFixed(1)} m²`;
    this.el.statPerim.textContent = `${perim.toFixed(1)} m`;
    this.el.statHeight.textContent = `${(floors * fh).toFixed(1)} m`;

    const canSave = this.closed && this.points.length >= 3 && area >= 2;
    this.el.btnSave.disabled = !canSave;

    if (this.closed) {
      this.el.hint.textContent = 'Polígono fechado. Clique em "Salvar e Implantar" ou clique na prancheta para redesenhar.';
    } else if (this.points.length === 0) {
      this.el.hint.textContent = 'Clique nos cruzamentos da grade (snap 1 m) para traçar a planta ou use "Retângulo Rápido".';
    } else if (this.points.length < 3) {
      this.el.hint.textContent = `${this.points.length} vértice(s). Adicione ao menos 3 vértices para fechar o bloco.`;
    } else {
      this.el.hint.textContent = 'Clique no primeiro vértice (ou clique duplo) para fechar o polígono.';
    }
  }

  _openPathLength() {
    let len = 0;
    for (let i = 0; i + 1 < this.points.length; i++) {
      len += Math.hypot(this.points[i + 1].x - this.points[i].x, this.points[i + 1].y - this.points[i].y);
    }
    return len;
  }

  _drawGrid(ctx, S, pad, span) {
    for (let m = -HALF_BOARD; m <= HALF_BOARD; m++) {
      const pos = pad + ((m + HALF_BOARD) / BOARD_METERS) * span;
      ctx.strokeStyle = m === 0 ? '#94a3b8' : m % 5 === 0 ? '#dbe3ee' : '#eef2f7';
      ctx.lineWidth = m === 0 ? 1.25 : m % 5 === 0 ? 0.95 : 0.65;
      ctx.beginPath();
      ctx.moveTo(pos, pad);
      ctx.lineTo(pos, S - pad);
      ctx.moveTo(pad, pos);
      ctx.lineTo(S - pad, pos);
      ctx.stroke();
    }
    ctx.fillStyle = '#94a3b8';
    ctx.font = '600 9px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    [-20, -10, 0, 10, 20].forEach((m) => {
      ctx.fillText(`${m}m`, pad + ((m + HALF_BOARD) / BOARD_METERS) * span, S - pad + 4);
    });
  }

  render() {
    const ctx = this.ctx;
    const S = this.boardSize;
    const pad = 18;
    const span = S - pad * 2;

    ctx.clearRect(0, 0, S, S);
    ctx.fillStyle = '#fafbfd';
    ctx.fillRect(0, 0, S, S);
    this._drawGrid(ctx, S, pad, span);

    if (this.points.length > 0) {
      ctx.save();
      ctx.beginPath();
      this.points.forEach((p, idx) => {
        const { px, py } = this._toBoardXY(p.x, p.y);
        if (idx === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      if (this.closed) {
        ctx.closePath();
        ctx.fillStyle = `${this.selectedColor}30`;
        ctx.fill();
      }
      ctx.strokeStyle = this.selectedColor;
      ctx.lineWidth = 2.2;
      ctx.lineJoin = 'round';
      ctx.stroke();

      // Cotas nos segmentos
      ctx.font = '600 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
      const edgeCount = this.closed ? this.points.length : this.points.length - 1;
      for (let i = 0; i < edgeCount; i++) {
        const a = this.points[i];
        const b = this.points[(i + 1) % this.points.length];
        const dist = Math.hypot(b.x - a.x, b.y - a.y);
        if (dist < 1) continue;
        const pA = this._toBoardXY(a.x, a.y);
        const pB = this._toBoardXY(b.x, b.y);
        const mx = (pA.px + pB.px) / 2;
        const my = (pA.py + pB.py) / 2;
        const txt = `${dist.toFixed(dist % 1 === 0 ? 0 : 1)}m`;
        const tw = ctx.measureText(txt).width;
        ctx.fillStyle = 'rgba(255,255,255,0.9)';
        ctx.fillRect(mx - tw / 2 - 3, my - 6, tw + 6, 12);
        ctx.fillStyle = '#334155';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(txt, mx, my);
      }

      // Guia até o cursor
      if (!this.closed && this.hoverPt) {
        const last = this.points[this.points.length - 1];
        const target = this._isNearFirstPoint(this.hoverPt) ? this.points[0] : this.hoverPt;
        const pLast = this._toBoardXY(last.x, last.y);
        const pCur = this._toBoardXY(target.x, target.y);
        ctx.strokeStyle = this.selectedColor;
        ctx.lineWidth = 1.5;
        ctx.setLineDash([4, 4]);
        ctx.beginPath();
        ctx.moveTo(pLast.px, pLast.py);
        ctx.lineTo(pCur.px, pCur.py);
        ctx.stroke();
        ctx.setLineDash([]);
        const dist = Math.hypot(target.x - last.x, target.y - last.y);
        if (dist >= 1) {
          ctx.fillStyle = '#0f172a';
          ctx.font = '700 9.5px "Inter", "Segoe UI", system-ui, sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(`${dist.toFixed(1)} m`, (pLast.px + pCur.px) / 2, (pLast.py + pCur.py) / 2 - 10);
        }
      }

      this.points.forEach((p, idx) => {
        const { px, py } = this._toBoardXY(p.x, p.y);
        const snapClose = idx === 0 && this.hoverPt && this._isNearFirstPoint(this.hoverPt);
        ctx.fillStyle = snapClose ? '#059669' : '#ffffff';
        ctx.strokeStyle = snapClose ? '#059669' : this.selectedColor;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(px, py, snapClose ? 5.5 : 3.8, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      });
      ctx.restore();
    }

    if (this.hoverPt) {
      const { px, py } = this._toBoardXY(this.hoverPt.x, this.hoverPt.y);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.stroke();
    }

    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1;
    ctx.strokeRect(pad, pad, span, span);
  }
}
