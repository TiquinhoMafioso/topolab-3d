import {
  drawSkyAndHorizon,
  drawAdaptiveGrid,
  drawGroundAndRuler,
  drawBuilding,
  drawHumanAndTheodolite,
} from './theodoliteDraw.js';
import {
  drawTriangleAndLabels,
  drawTelescopeScope,
} from './theodoliteOverlay.js';

/**
 * TheodoliteCanvas — Viewport 2D com auto-enquadramento dinâmico suave em escala métrica 1:1.
 * O conjunto (operador + teodolito + distância D + prédio H) ocupa ~70% da área útil,
 * congelando o zoom durante arrasto direto para precisão tátil e reenquadrando suavemente ao soltar.
 */

export class TheodoliteCanvas {
  constructor(canvas, callbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.callbacks = callbacks;

    this.width = 860;
    this.height = 440;

    // Câmera animada (escala métrica 1:1 em px/m e posição X da fachada do prédio)
    this.scale = 10;
    this.targetScale = 10;
    this.faceX = 620;
    this.targetFaceX = 620;
    this.groundY = 370;
    this._initializedCam = false;
    this._rafId = null;

    this.dragMode = null; // 'dist' | 'height' | 'angle' | null
    this.state = null;
    this.metrics = null;

    this._bindEvents();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.canvas.parentElement);
    this.resize();
  }

  getBuildingWidthMeters(H) {
    return Math.max(7.5, Math.min(13, 6.5 + H * 0.12));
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
    this.groundY = Math.round(h - 62);

    if (this.state && this.metrics) {
      this._computeAutoFrame(this.state, this.metrics, true);
      this._drawFrame();
    }
  }

  _computeAutoFrame(state, metrics, snapImmediately = false) {
    const bldW = this.getBuildingWidthMeters(state.H);

    // Envoltória métrica do conjunto (operador à esquerda de D até o prédio à direita)
    const leftMarginM = 3.2;
    const rightMarginM = bldW + 2.2;
    const subjectW = state.D + leftMarginM + rightMarginM;

    const visibleAimH = Math.min(Math.max(state.H + 8, state.H * 1.25), metrics.hTotal);
    const subjectH = Math.max(5.5, state.H, visibleAimH) + 2.0;

    // Reserva margem esquerda (visor da luneta), direita (cotas Δh/hᵢ) e base (régua D)
    const padLeft = Math.min(150, this.width * 0.17);
    const padRight = 108;
    const padTop = 34;
    const usableW = Math.max(220, this.width - padLeft - padRight);
    const usableH = Math.max(160, this.groundY - padTop);

    // Conjunto ocupa ~70% da largura/altura útil, sempre em proporção 1:1
    const rawScale = Math.min((usableW * 0.76) / subjectW, (usableH * 0.74) / subjectH);
    this.targetScale = Math.max(3.6, Math.min(40, rawScale));

    // Centraliza o conjunto dentro da área útil [padLeft .. width - padRight]
    const usableCenterX = padLeft + usableW * 0.5;
    const subjectMidRelFace = (rightMarginM - (state.D + leftMarginM)) * 0.5;
    this.targetFaceX = usableCenterX - subjectMidRelFace * this.targetScale;

    if (snapImmediately || !this._initializedCam) {
      this.scale = this.targetScale;
      this.faceX = this.targetFaceX;
      this._initializedCam = true;
    }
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
    const bldW = this.getBuildingWidthMeters(this.state.H) * this.scale;
    const aimY = Math.max(18, this.groundY - this.metrics.hTotal * this.scale);
    const target = { x: this.faceX, y: aimY };

    if (Math.hypot(px - target.x, py - target.y) <= 17) return 'angle';
    if (px >= roof.x - 6 && px <= roof.x + bldW + 10 && Math.abs(py - roof.y) <= 14) return 'height';
    if (Math.abs(px - inst.x) <= 24 && py >= inst.y - 24 && py <= base.y + 18) return 'dist';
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
      // Ao soltar o arrasto, reenquadra suavemente para o novo conjunto
      if (this.state && this.metrics) {
        this._computeAutoFrame(this.state, this.metrics, false);
        this._scheduleAnim();
      }
    };
    this.canvas.addEventListener('pointerup', stop);
    this.canvas.addEventListener('pointercancel', stop);
  }

  _scheduleAnim() {
    if (this._rafId !== null) return;
    const step = () => {
      this._rafId = null;
      if (!this.state || !this.metrics) return;

      if (!this.dragMode) {
        const ds = this.targetScale - this.scale;
        const dx = this.targetFaceX - this.faceX;
        if (Math.abs(ds) > 0.015 || Math.abs(dx) > 0.25) {
          this.scale += ds * 0.16;
          this.faceX += dx * 0.16;
          this._drawFrame();
          this._rafId = requestAnimationFrame(step);
          return;
        }
        this.scale = this.targetScale;
        this.faceX = this.targetFaceX;
      }
      this._drawFrame();
    };
    this._rafId = requestAnimationFrame(step);
  }

  render(state, metrics) {
    this.state = state;
    this.metrics = metrics;
    if (!this.dragMode) {
      this._computeAutoFrame(state, metrics, !this._initializedCam);
    }
    this._drawFrame();
    if (!this.dragMode && (Math.abs(this.targetScale - this.scale) > 0.015 || Math.abs(this.targetFaceX - this.faceX) > 0.25)) {
      this._scheduleAnim();
    }
  }

  _drawFrame() {
    const ctx = this.ctx;
    const state = this.state;
    const metrics = this.metrics;
    if (!state || !metrics) return;

    const bldW = this.getBuildingWidthMeters(state.H);

    ctx.clearRect(0, 0, this.width, this.height);
    drawSkyAndHorizon(ctx, this);
    if (state.showGrid) drawAdaptiveGrid(ctx, this);
    drawGroundAndRuler(ctx, this, state, bldW);
    drawBuilding(ctx, this, state, bldW);
    drawTriangleAndLabels(ctx, this, state, metrics, bldW);
    drawHumanAndTheodolite(ctx, this, state);
    drawTelescopeScope(ctx, state, metrics);
  }
}
