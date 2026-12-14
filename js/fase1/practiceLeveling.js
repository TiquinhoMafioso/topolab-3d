/**
 * PracticeLeveling — Minigame 2D interativo de nivelamento do teodolito (Etapa 2).
 * Simula um nível de bolha esférico/tubular acionado por 3 parafusos calantes (P1, P2, P3):
 * - Girar P1 e P2 em sentidos opostos desloca a bolha no eixo horizontal (X);
 * - Girar P3 corrige o eixo perpendicular (Y).
 * Exige manter a bolha dentro do círculo central verde por 0,5 s para liberar confirmação.
 */

export class PracticeLeveling {
  constructor(canvas, els, onStatusChange) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.els = els; // { p1, p2, p3, v1, v2, v3, statusBadge, btnConfirm }
    this.onStatusChange = onStatusChange;

    this.offsetX = 0.45;
    this.offsetY = -0.35;
    this.p1 = 0;
    this.p2 = 0;
    this.p3 = 0;

    this.holdMs = 0;
    this.requiredHoldMs = 500;
    this.isLeveled = false;
    this.active = false;
    this.lastTime = performance.now();
    this._raf = null;

    this._bindControls();
  }

  resetRandom() {
    // Gera um desalinhamento aleatório garantidamente solucionável dentro dos sliders [-1..1]
    const ang = Math.random() * Math.PI * 2;
    const rad = 0.36 + Math.random() * 0.32;
    this.offsetX = Math.cos(ang) * rad;
    this.offsetY = Math.sin(ang) * rad;
    this.p1 = 0;
    this.p2 = 0;
    this.p3 = 0;
    this.holdMs = 0;
    this.isLeveled = false;

    this.els.p1.value = '0';
    this.els.p2.value = '0';
    this.els.p3.value = '0';
    this._updateLabels();
    this._notify(false);
    this.render();
  }

  start() {
    this.active = true;
    this.lastTime = performance.now();
    if (!this._raf) this._loop();
  }

  stop() {
    this.active = false;
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  _bindControls() {
    const sync = () => {
      this.p1 = Number(this.els.p1.value);
      this.p2 = Number(this.els.p2.value);
      this.p3 = Number(this.els.p3.value);
      this._updateLabels();
      this.render();
    };
    this.els.p1.addEventListener('input', sync);
    this.els.p2.addEventListener('input', sync);
    this.els.p3.addEventListener('input', sync);
  }

  _updateLabels() {
    const fmt = (v) => `${v >= 0 ? '+' : ''}${Math.round(v * 100)}`;
    this.els.v1.textContent = fmt(this.p1);
    this.els.v2.textContent = fmt(this.p2);
    this.els.v3.textContent = fmt(this.p3);
  }

  /**
   * Calcula posição normalizada (bx, by) da bolha a partir dos 3 parafusos calantes a 120°.
   */
  getBubblePos() {
    const bx = this.offsetX + (this.p2 - this.p1) * 0.65;
    const by = this.offsetY + this.p3 * 0.72 - (this.p1 + this.p2) * 0.25;
    const r = Math.hypot(bx, by);
    if (r > 0.92) {
      return { bx: (bx / r) * 0.92, by: (by / r) * 0.92, dist: r };
    }
    return { bx, by, dist: r };
  }

  _notify(ok) {
    this.els.btnConfirm.disabled = !ok;
    this.els.statusBadge.classList.toggle('is-ok', ok);
    this.els.statusBadge.textContent = ok ? 'Bolha Nivelada ✓' : 'Ajuste os parafusos';
    if (this.onStatusChange) this.onStatusChange(ok);
  }

  _loop() {
    if (!this.active) {
      this._raf = null;
      return;
    }
    const now = performance.now();
    const dt = Math.min(80, now - this.lastTime);
    this.lastTime = now;

    const { dist } = this.getBubblePos();
    const insideTarget = dist <= 0.13;

    if (insideTarget) {
      this.holdMs = Math.min(this.requiredHoldMs, this.holdMs + dt);
      if (this.holdMs >= this.requiredHoldMs && !this.isLeveled) {
        this.isLeveled = true;
        this._notify(true);
      }
    } else {
      this.holdMs = Math.max(0, this.holdMs - dt * 2.5);
      if (this.isLeveled) {
        this.isLeveled = false;
        this._notify(false);
      }
    }

    this.render();
    this._raf = requestAnimationFrame(() => this._loop());
  }

  render() {
    const ctx = this.ctx;
    const W = this.canvas.width;
    const H = this.canvas.height;
    const cx = W / 2;
    const cy = H / 2;
    const R = W * 0.43;

    ctx.clearRect(0, 0, W, H);

    // Fundo líquido esverdeado do nível esférico
    const bg = ctx.createRadialGradient(cx - 12, cy - 14, 10, cx, cy, R);
    bg.addColorStop(0, '#1e3a2f');
    bg.addColorStop(0.75, '#12261e');
    bg.addColorStop(1, '#0a1712');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // Eixos de referência (X: P1-P2, Y: P3)
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.25)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - R, cy); ctx.lineTo(cx + R, cy);
    ctx.moveTo(cx, cy - R); ctx.lineTo(cx, cy + R);
    ctx.stroke();

    // Anel intermediário e círculo alvo central verde
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.beginPath();
    ctx.arc(cx, cy, R * 0.55, 0, Math.PI * 2);
    ctx.stroke();

    const targetR = R * 0.22;
    ctx.strokeStyle = this.isLeveled ? '#10b981' : 'rgba(52, 211, 153, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(cx, cy, targetR, 0, Math.PI * 2);
    ctx.stroke();

    // Arco de progresso dos 0,5 s de estabilização
    if (this.holdMs > 0) {
      const frac = this.holdMs / this.requiredHoldMs;
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy, targetR + 6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac);
      ctx.stroke();
    }

    // Bolha luminosa
    const { bx, by, dist } = this.getBubblePos();
    const px = cx + bx * (R - 14);
    const py = cy - by * (R - 14);
    const bR = 13;

    const inZone = dist <= 0.13;
    const bubGrad = ctx.createRadialGradient(px - 4, py - 4, 2, px, py, bR);
    bubGrad.addColorStop(0, '#fef9c3');
    bubGrad.addColorStop(0.55, inZone ? '#34d399' : '#fbbf24');
    bubGrad.addColorStop(1, inZone ? '#059669' : '#d97706');

    ctx.fillStyle = bubGrad;
    ctx.beginPath();
    ctx.arc(px, py, bR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.65)';
    ctx.lineWidth = 1.2;
    ctx.stroke();

    // Posição dos 3 parafusos calantes na borda (P1, P2, P3)
    ctx.font = '700 10px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillStyle = '#94a3b8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('P3', cx, 11);
    ctx.fillText('P1', 16, H - 18);
    ctx.fillText('P2', W - 16, H - 18);
  }
}
