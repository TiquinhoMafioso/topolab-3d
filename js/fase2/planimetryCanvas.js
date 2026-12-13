import {
  drawCartesianGrid,
  drawNorthCompass,
  drawPolygonFill,
  drawProjections,
  drawAzimuthArcs,
  drawTraverseLegsAndVertices,
} from './planimetryDraw.js';

/**
 * PlanimetryCanvas — Viewport Cartesiano 2D interativo (E/N) para a Fase 02.
 * Suporta:
 * - Clique em espaço vazio para lançar novo vértice (com snap opcional de 1 m)
 * - Arrasto de vértices P1..Pn existentes
 * - Pan com botão direito / botão do meio / Alt+arrasto e Zoom com roda do mouse
 */

export class PlanimetryCanvas {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = 800;
    this.height = 420;
    this.centerE = 122;
    this.centerN = 108;
    this.scale = 7.5; // px por metro

    this.state = null;
    this.survey = null;

    this.dragVertexIdx = -1;
    this.hoverVertexIdx = -1;
    this.panState = null;
    this.pointerDownPos = null;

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
    if (this.state && this.survey) this.render(this.state, this.survey);
  }

  worldToScreen(E, N) {
    return {
      x: this.width / 2 + (E - this.centerE) * this.scale,
      y: this.height / 2 - (N - this.centerN) * this.scale,
    };
  }

  screenToWorld(px, py) {
    return {
      E: this.centerE + (px - this.width / 2) / this.scale,
      N: this.centerN - (py - this.height / 2) / this.scale,
    };
  }

  fitToVertices(vertices) {
    if (!vertices || vertices.length === 0) return;
    if (vertices.length === 1) {
      this.centerE = vertices[0].E + 18;
      this.centerN = vertices[0].N + 8;
      this.scale = 7.5;
      if (this.state && this.survey) this.render(this.state, this.survey);
      return;
    }

    let minE = Infinity;
    let maxE = -Infinity;
    let minN = Infinity;
    let maxN = -Infinity;
    for (const v of vertices) {
      if (v.E < minE) minE = v.E;
      if (v.E > maxE) maxE = v.E;
      if (v.N < minN) minN = v.N;
      if (v.N > maxN) maxN = v.N;
    }
    const spanE = Math.max(24, maxE - minE);
    const spanN = Math.max(24, maxN - minN);
    this.centerE = (minE + maxE) / 2;
    this.centerN = (minN + maxN) / 2;
    const availW = Math.max(180, this.width - 130);
    const availH = Math.max(140, this.height - 100);
    this.scale = Math.max(2, Math.min(28, Math.min(availW / spanE, availH / spanN)));
    if (this.state && this.survey) this.render(this.state, this.survey);
  }

  _hitTestVertex(px, py) {
    if (!this.survey) return -1;
    for (let i = this.survey.vertices.length - 1; i >= 1; i--) {
      const v = this.survey.vertices[i];
      const sp = this.worldToScreen(v.E, v.N);
      if (Math.hypot(px - sp.x, py - sp.y) <= 13) return i - 1; // índice em points[]
    }
    return -1;
  }

  _snap(val) {
    return this.state && this.state.snapGrid ? Math.round(val) : Math.round(val * 10) / 10;
  }

  _bindEvents() {
    this.canvas.addEventListener('contextmenu', (e) => e.preventDefault());

    this.canvas.addEventListener('pointerdown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;

      // Pan com botão direito, botão do meio ou Alt + esquerdo
      if (e.button === 2 || e.button === 1 || (e.button === 0 && e.altKey)) {
        this.panState = { startX: px, startY: py, origE: this.centerE, origN: this.centerN };
        this.canvas.setPointerCapture(e.pointerId);
        this.canvas.style.cursor = 'grabbing';
        return;
      }

      if (e.button !== 0) return;

      const hitIdx = this._hitTestVertex(px, py);
      if (hitIdx >= 0) {
        this.dragVertexIdx = hitIdx;
        this.canvas.setPointerCapture(e.pointerId);
        this.canvas.style.cursor = 'grabbing';
        this.callbacks.onSelectLeg(hitIdx);
      } else {
        this.pointerDownPos = { px, py };
      }
    });

    this.canvas.addEventListener('pointermove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const px = e.clientX - rect.left;
      const py = e.clientY - rect.top;
      const world = this.screenToWorld(px, py);
      this.callbacks.onHoverCoords(this._snap(world.E), this._snap(world.N));

      if (this.panState) {
        this.centerE = this.panState.origE - (px - this.panState.startX) / this.scale;
        this.centerN = this.panState.origN + (py - this.panState.startY) / this.scale;
        if (this.state && this.survey) this.render(this.state, this.survey);
        return;
      }

      if (this.dragVertexIdx >= 0) {
        this.callbacks.onMoveVertex(this.dragVertexIdx, this._snap(world.E), this._snap(world.N));
        return;
      }

      const prevHover = this.hoverVertexIdx;
      this.hoverVertexIdx = this._hitTestVertex(px, py);
      this.canvas.style.cursor = this.hoverVertexIdx >= 0 ? 'grab' : 'crosshair';
      if (prevHover !== this.hoverVertexIdx && this.state && this.survey) {
        this.render(this.state, this.survey);
      }
    });

    const stop = (e) => {
      if (this.panState) {
        this.panState = null;
        this.canvas.style.cursor = 'crosshair';
        if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
        return;
      }

      if (this.dragVertexIdx >= 0) {
        this.dragVertexIdx = -1;
        this.canvas.style.cursor = 'crosshair';
        if (this.canvas.hasPointerCapture(e.pointerId)) this.canvas.releasePointerCapture(e.pointerId);
        return;
      }

      if (this.pointerDownPos && e.type === 'pointerup') {
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        if (Math.hypot(px - this.pointerDownPos.px, py - this.pointerDownPos.py) <= 5) {
          const w = this.screenToWorld(px, py);
          this.callbacks.onClickAddVertex(this._snap(w.E), this._snap(w.N));
        }
      }
      this.pointerDownPos = null;
    };

    this.canvas.addEventListener('pointerup', stop);
    this.canvas.addEventListener('pointercancel', stop);
    this.canvas.addEventListener('pointerleave', () => {
      if (!this.panState && this.dragVertexIdx < 0) {
        this.callbacks.onHoverCoords(null, null);
      }
    });

    // Zoom suave em torno do cursor
    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        const rect = this.canvas.getBoundingClientRect();
        const px = e.clientX - rect.left;
        const py = e.clientY - rect.top;
        const before = this.screenToWorld(px, py);
        const factor = e.deltaY < 0 ? 1.14 : 1 / 1.14;
        this.scale = Math.max(1.5, Math.min(40, this.scale * factor));
        const after = this.screenToWorld(px, py);
        this.centerE += before.E - after.E;
        this.centerN += before.N - after.N;
        if (this.state && this.survey) this.render(this.state, this.survey);
      },
      { passive: false }
    );
  }

  render(state, survey) {
    this.state = state;
    this.survey = survey;
    const ctx = this.ctx;

    ctx.clearRect(0, 0, this.width, this.height);
    ctx.fillStyle = '#fafbfd';
    ctx.fillRect(0, 0, this.width, this.height);

    drawCartesianGrid(ctx, this);
    drawPolygonFill(ctx, this, survey);
    if (state.showProjections) drawProjections(ctx, this, survey, state.selectedLegIdx);
    if (state.showAzimuths) drawAzimuthArcs(ctx, this, survey, state.selectedLegIdx);
    drawTraverseLegsAndVertices(ctx, this, survey, state.selectedLegIdx, this.hoverVertexIdx);
    drawNorthCompass(ctx, this.width - 28, 28);
  }
}
