import {
  drawMetricGrid,
  drawGroundAndRuler,
  drawBuilding,
  drawTriangleAndAngles,
  drawTheodolite,
} from './theodoliteDraw.js';

/**
 * TheodoliteCanvas — Viewport 1:1 em escala métrica e manipulação direta
 * (arrastar teodolito no solo, topo do prédio ou alvo/luneta) da Fase 01.
 */

const WORLD_SPAN_X = 96;
const WORLD_SPAN_Y = 66;

export class TheodoliteCanvas {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = 800;
    this.height = 420;
    this.scale = 6;
    this.groundY = 360;
    this.faceX = 640;

    this.dragMode = null;
    this.state = null;
    this.metrics = null;

    this._bindEvents();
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

    const padLeft = 56;
    const padRight = 92;
    const padTop = 32;
    const padBottom = 56;
    const availW = Math.max(200, w - padLeft - padRight);
    const availH = Math.max(160, h - padTop - padBottom);
    this.scale = Math.min(availW / WORLD_SPAN_X, availH / WORLD_SPAN_Y);

    this.faceX = Math.round(w - padRight - 11 * this.scale);
    this.groundY = Math.round(h - padBottom);

    if (this.state && this.metrics) this.render(this.state, this.metrics);
  }

  toScreen(distFromFace, elevMeters) {
    return {
      x: this.faceX - distFromFace * this.scale,
      y: this.groundY - elevMeters * this.scale,
    };
  }

  _hitTest(px, py) {
    if (!this.state || !this.metrics) return null;
    const inst = this.toScreen(this.state.D, this.state.hi);
    const base = this.toScreen(this.state.D, 0);
    const roof = this.toScreen(0, this.state.H);
    const bldW = 11 * this.scale;
    const target = this.toScreen(0, Math.min(WORLD_SPAN_Y - 2, this.metrics.hTotal));

    if (Math.hypot(px - target.x, py - target.y) <= 16) return 'angle';
    if (px >= roof.x - 6 && px <= roof.x + bldW + 10 && Math.abs(py - roof.y) <= 13) return 'height';
    if (Math.abs(px - inst.x) <= 22 && py >= inst.y - 22 && py <= base.y + 18) return 'dist';
    return null;
  }

  _bindEvents() {
    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const rect = this.canvas.getBoundingClientRect();
      const hit = this._hitTest(e.clientX - rect.left, e.clientY - rect.top);
      if (!hit) return;
      this.dragMode = hit;
      this.canvas.setPointerCapture(e.pointerId);
      this.canvas.style.cursor = hit === 'dist' ? 'ew-resize' : hit === 'height' ? 'ns-resize' : 'grabbing';
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      if (!this.dragMode) {
        const hit = this._hitTest(px, py);
        this.canvas.style.cursor =
          hit === 'dist' ? 'ew-resize' : hit === 'height' ? 'ns-resize' : hit === 'angle' ? 'grab' : 'default';
        return;
      }

      if (this.dragMode === 'dist') {
        const d = Math.max(5, Math.min(80, Math.round(((this.faceX - px) / this.scale) * 2) / 2));
        this.callbacks.onChangeDist(d);
      } else if (this.dragMode === 'height') {
        const h = Math.max(4, Math.min(60, Math.round(((this.groundY - py) / this.scale) * 2) / 2));
        this.callbacks.onChangeHeight(h);
      } else if (this.dragMode === 'angle') {
        const inst = this.toScreen(this.state.D, this.state.hi);
        const dx = Math.max(4, px - inst.x);
        const dy = Math.max(0, inst.y - py);
        const deg = Math.max(0, Math.min(82, (Math.atan2(dy, dx) * 180) / Math.PI));
        this.callbacks.onChangeAngle(Math.round(deg * 10) / 10);
      }
    });

    const stop = (e) => {
      if (!this.dragMode) return;
      this.dragMode = null;
      this.canvas.style.cursor = 'default';
      if (this.canvas.hasPointerCapture(e.pointerId)) {
        this.canvas.releasePointerCapture(e.pointerId);
      }
    };
    this.canvas.addEventListener('pointerup', stop);
    this.canvas.addEventListener('pointercancel', stop);
  }

  render(state, metrics) {
    this.state = state;
    this.metrics = metrics;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = '#fafbfd';
    ctx.fillRect(0, 0, this.width, this.height);

    if (state.showGrid) drawMetricGrid(ctx, this);
    drawGroundAndRuler(ctx, this, state);
    drawBuilding(ctx, this, state);
    drawTriangleAndAngles(ctx, this, state, metrics, WORLD_SPAN_Y);
    drawTheodolite(ctx, this, state);
  }
}
