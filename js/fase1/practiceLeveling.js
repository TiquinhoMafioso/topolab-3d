import { Tribrach3D, LEG_DIRS } from './tribrach3d.js';
import { playLatchSound, playScrewTickSound, playEndStopSound } from './paperAudio.js';

/**
 * PracticeLeveling — Controlador unificado do nivelamento 3D (Fase 01):
 * - Pernas telescópicas (ajuste grosseiro, atualiza hᵢ oculto) e 3 parafusos calantes
 *   (ajuste fino com curso limitado) disponíveis simultaneamente desde o início.
 * - Scroll = APENAS zoom da câmera; arraste travado na peça (activeDrag) até pointerup.
 * - Conclusão: bolha centralizada por 0,6 s E todas as 3 pernas travadas.
 */

const FIELD_TIP =
  'Use as pernas do tripé para aproximar a bolha e os parafusos calantes para centralizar. Lembre-se de travar todas as pernas.';

const LEG_GAIN = 0.72;
const SCREW_GAIN = 0.24;
const FINE_TOL = 0.105;
const HOLD_REQUIRED_MS = 600;

export class PracticeLeveling {
  constructor(mountEl, els, callbacks) {
    this.els = els;
    this.callbacks = callbacks || {}; // { onHiChange }
    this.tribrach = new Tribrach3D(mountEl);

    this.viewMode = 'adjust';
    this.active = false;
    this.baseHi = 1.5;
    this.initTilt = { x: 0.72, z: -0.45 };
    this.legHeights = [0, 0, 0];
    this.legUnlocked = [false, false, false];
    this.screwHeights = [0, 0, 0];
    this.screwTickAccum = [0, 0, 0];
    this.screwAtLimit = [false, false, false];

    this.holdMs = 0;
    this.isLeveled = false;
    this.activeDrag = null;
    this.warnTimer = null;
    this.lastTime = performance.now();
    this._raf = null;

    this._bindEvents();
  }

  /**
   * Sorteia um estado inicial completo por estação (orientação 0..2π, pernas desiguais,
   * parafusos ±35% e desnível garantindo desafio real impossível só nos parafusos e 100% solucionável).
   */
  randomizeInitialState(baseHi = 1.5) {
    this.baseHi = baseHi;
    const rand = (min, max) => min + Math.random() * (max - min);

    let accepted = false;
    for (let tries = 0; tries < 90; tries++) {
      const gAng = rand(0, Math.PI * 2);
      const gMag = rand(0.32, 0.72); // sempre dentro da folga segura das pernas (inraio ~1,06)
      const gx = Math.cos(gAng) * gMag;
      const gz = Math.sin(gAng) * gMag;
      const legs = [rand(-0.55, 0.55), rand(-0.55, 0.55), rand(-0.55, 0.55)];
      const screws = [rand(-0.35, 0.35), rand(-0.35, 0.35), rand(-0.35, 0.35)];

      // Exige diferença visível entre as pernas e garante que só os parafusos (alcance máx 0,48) não bastem
      const legSpread = Math.max(...legs) - Math.min(...legs);
      if (legSpread < 0.28) continue;

      let lx = gx;
      let lz = gz;
      let sx = 0;
      let sz = 0;
      for (let i = 0; i < 3; i++) {
        lx += LEG_DIRS[i].x * legs[i] * LEG_GAIN;
        lz += LEG_DIRS[i].z * legs[i] * LEG_GAIN;
        sx += LEG_DIRS[i].x * screws[i] * SCREW_GAIN;
        sz += LEG_DIRS[i].z * screws[i] * SCREW_GAIN;
      }
      const legTiltMag = Math.hypot(lx, lz);
      const bubbleMag = Math.hypot(lx + sx, lz + sz);

      if (legTiltMag >= 0.68 && legTiltMag <= 1.12 && bubbleMag >= 0.66 && bubbleMag <= 1.18) {
        this.initTilt = { x: gx, z: gz };
        this.legHeights = legs;
        this.screwHeights = screws;
        accepted = true;
        break;
      }
    }

    if (!accepted) {
      const ang = rand(0, Math.PI * 2);
      this.initTilt = { x: Math.cos(ang) * 0.62, z: Math.sin(ang) * 0.62 };
      this.legHeights = [-0.32, 0.26, -0.14];
      this.screwHeights = [rand(-0.3, 0.3), rand(-0.3, 0.3), rand(-0.3, 0.3)];
    }

    this.legUnlocked = [false, false, false];
    this.screwTickAccum = [0, 0, 0];
    this.screwAtLimit = [false, false, false];
    this.holdMs = 0;
    this.isLeveled = false;

    // Rotação inicial aleatória (0..2π) para nunca repetir a orientação visual do tripé
    this.tribrach.setInitialYaw(rand(0, Math.PI * 2));
    this.els.tipText.textContent = FIELD_TIP;
    this.setViewMode('adjust', true, true);
    this._hideWarn();
    this._updateHiddenHi();
    this._applyPhysics();
    this._syncUI();
  }

  setBiome(biomeId) { this.tribrach.setBiome(biomeId); }

  start(biomeId = null) {
    if (biomeId) this.tribrach.setBiome(biomeId);
    this.active = true;
    this.tribrach.resize();
    requestAnimationFrame(() => this.tribrach.resize());
    this.tribrach.renderer.domElement.dataset.cursor = 'orbit';
    this.lastTime = performance.now();
    if (!this._raf) this._loop();
  }

  stop() {
    this.active = false;
    this.activeDrag = null;
    delete this.tribrach.renderer.domElement.dataset.cursor;
    if (this._raf) {
      cancelAnimationFrame(this._raf);
      this._raf = null;
    }
  }

  setViewMode(mode, resetYaw = false, immediate = false) {
    this.viewMode = mode;
    this.tribrach.animateToPreset(mode, resetYaw, immediate);
    this.els.btnViewAdjust.classList.toggle('active', mode === 'adjust');
    this.els.btnViewInspect.classList.toggle('active', mode === 'inspect');
  }

  toggleViewMode() {
    this.setViewMode(this.viewMode === 'adjust' ? 'inspect' : 'adjust');
  }

  _showWarn(msg) {
    this.els.warnText.textContent = msg;
    this.els.warnText.hidden = false;
    clearTimeout(this.warnTimer);
    this.warnTimer = setTimeout(() => this._hideWarn(), 3000);
  }

  _hideWarn() {
    this.els.warnText.hidden = true;
  }

  _computeTilt() {
    let lx = this.initTilt.x;
    let lz = this.initTilt.z;
    let sx = 0;
    let sz = 0;
    for (let i = 0; i < 3; i++) {
      lx += LEG_DIRS[i].x * this.legHeights[i] * LEG_GAIN;
      lz += LEG_DIRS[i].z * this.legHeights[i] * LEG_GAIN;
      sx += LEG_DIRS[i].x * this.screwHeights[i] * SCREW_GAIN;
      sz += LEG_DIRS[i].z * this.screwHeights[i] * SCREW_GAIN;
    }
    const bx = lx + sx;
    const bz = lz + sz;
    return {
      legTilt: { x: lx, z: lz },
      screwTilt: { x: sx, z: sz },
      bubble: { x: bx, z: bz },
      dist: Math.hypot(bx, bz),
    };
  }

  _updateHiddenHi() {
    const meanLeg = (this.legHeights[0] + this.legHeights[1] + this.legHeights[2]) / 3;
    const raw = Math.max(1.28, Math.min(1.72, this.baseHi + meanLeg * 0.14));
    if (this.callbacks.onHiChange) this.callbacks.onHiChange(Math.round(raw * 100) / 100);
  }

  _applyPhysics() {
    const t = this._computeTilt();
    const anyOpen = this.legUnlocked.some(Boolean);
    const lockedOk = !anyOpen && (this.isLeveled || t.dist <= FINE_TOL);
    this.tribrach.applyState({
      legHeights: this.legHeights,
      legUnlocked: this.legUnlocked,
      screwHeights: this.screwHeights,
      legTilt: t.legTilt,
      screwTilt: t.screwTilt,
      bubble: t.bubble,
      lockedOk,
    });
    return t;
  }

  _syncUI() {
    const t = this._computeTilt();
    const anyOpen = this.legUnlocked.some(Boolean);
    const centered = t.dist <= FINE_TOL;

    this.els.btnConfirm.disabled = !(this.isLeveled && !anyOpen);
    this.els.statusBadge.classList.toggle('is-ok', this.isLeveled && !anyOpen);

    if (this.isLeveled && !anyOpen) {
      this.els.statusBadge.textContent = 'Bolha Nivelada ✓';
    } else if (centered && anyOpen) {
      this.els.statusBadge.textContent = 'Trave as pernas do tripé';
    } else if (this.holdMs > 0) {
      this.els.statusBadge.textContent = `Estabilizando... ${Math.round((this.holdMs / HOLD_REQUIRED_MS) * 100)}%`;
    } else if (anyOpen) {
      this.els.statusBadge.textContent = 'Perna destravada (arraste ↕)';
    } else {
      this.els.statusBadge.textContent = 'Centralize a bolha no anel';
    }
  }

  _adjustLeg(idx, delta) {
    this.legHeights[idx] = Math.max(-1, Math.min(1, this.legHeights[idx] + delta));
    this._updateHiddenHi();
    this._applyPhysics();
    this._syncUI();
  }

  _adjustScrew(idx, delta) {
    const prev = this.screwHeights[idx];
    const next = Math.max(-1, Math.min(1, prev + delta));
    if (next === prev) {
      if (!this.screwAtLimit[idx]) {
        this.screwAtLimit[idx] = true;
        playEndStopSound();
        this._showWarn('Fim de curso da rosca! Ajuste as pernas do tripé ou os outros parafusos.');
      }
      return;
    }
    this.screwAtLimit[idx] = false;
    this.screwHeights[idx] = next;
    this.screwTickAccum[idx] += Math.abs(next - prev);
    if (this.screwTickAccum[idx] >= 0.065) {
      this.screwTickAccum[idx] = 0;
      playScrewTickSound();
    }
    this._applyPhysics();
    this._syncUI();
  }

  _bindEvents() {
    const dom = this.tribrach.renderer.domElement;

    this.els.btnViewAdjust.addEventListener('click', () => this.setViewMode('adjust'));
    this.els.btnViewInspect.addEventListener('click', () => this.setViewMode('inspect'));

    window.addEventListener('keydown', (e) => {
      if (!this.active) return;
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') { e.preventDefault(); this.toggleViewMode(); }
      else if (e.key === '1') { e.preventDefault(); this.setViewMode('adjust'); }
      else if (e.key === '2') { e.preventDefault(); this.setViewMode('inspect'); }
    });

    dom.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !this.active) return;
      const hit = this.tribrach.raycast(e.clientX, e.clientY);

      if (hit && hit.part === 'latch') {
        this.legUnlocked[hit.idx] = !this.legUnlocked[hit.idx];
        playLatchSound(this.legUnlocked[hit.idx]);
        this._hideWarn();
        this._applyPhysics();
        this._syncUI();
        return;
      }

      if (hit && hit.part === 'leg') {
        if (!this.legUnlocked[hit.idx]) {
          this._showWarn('Clique na trava da perna para destravá-la antes de arrastar.');
          return;
        }
        this.activeDrag = { type: 'leg', idx: hit.idx, y: e.clientY, pointerId: e.pointerId };
        dom.setPointerCapture(e.pointerId);
        dom.dataset.cursor = 'leg';
        return;
      }

      if (hit && hit.part === 'screw') {
        this.activeDrag = { type: 'screw', idx: hit.idx, x: e.clientX, pointerId: e.pointerId };
        dom.setPointerCapture(e.pointerId);
        dom.dataset.cursor = 'screw';
        return;
      }

      // Fundo vazio -> órbita 3D livre
      this.tribrach.cancelCameraAnim();
      this.activeDrag = { type: 'orbit', x: e.clientX, y: e.clientY, pointerId: e.pointerId };
      dom.setPointerCapture(e.pointerId);
      dom.dataset.cursor = 'orbiting';
    });

    dom.addEventListener('pointerleave', () => {
      if (!this.activeDrag) delete dom.dataset.cursor;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.active) return;
      if (!this.activeDrag) {
        if (e.target !== dom) return;
        const hit = this.tribrach.raycast(e.clientX, e.clientY);
        this.tribrach.setHighlight(hit);
        if (!hit) dom.dataset.cursor = 'orbit';
        else if (hit.part === 'latch') dom.dataset.cursor = 'latch';
        else if (hit.part === 'leg') dom.dataset.cursor = this.legUnlocked[hit.idx] ? 'leg' : 'leg-locked';
        else if (hit.part === 'screw') dom.dataset.cursor = 'screw';
        return;
      }

      if (this.activeDrag.type === 'orbit') {
        const dx = e.clientX - this.activeDrag.x;
        const dy = e.clientY - this.activeDrag.y;
        this.activeDrag.x = e.clientX;
        this.activeDrag.y = e.clientY;
        this.tribrach.orbitBy(-dx * 0.0085, -dy * 0.0075);
      } else if (this.activeDrag.type === 'leg') {
        const dy = this.activeDrag.y - e.clientY; // cima = subir perna
        this.activeDrag.y = e.clientY;
        this._adjustLeg(this.activeDrag.idx, dy * 0.0065);
      } else if (this.activeDrag.type === 'screw') {
        const dx = e.clientX - this.activeDrag.x;
        this.activeDrag.x = e.clientX;
        this._adjustScrew(this.activeDrag.idx, dx * 0.006);
      }
    });

    const endDrag = (e) => {
      if (!this.activeDrag) return;
      const pid = this.activeDrag.pointerId;
      this.activeDrag = null;
      this.screwAtLimit.fill(false);
      dom.dataset.cursor = 'orbit';
      if (pid !== undefined && dom.hasPointerCapture(pid)) dom.releasePointerCapture(pid);
    };
    window.addEventListener('pointerup', endDrag);
    window.addEventListener('pointercancel', endDrag);

    // Scroll = EXCLUSIVAMENTE zoom da câmera 3D, independente de onde o cursor esteja
    dom.addEventListener('wheel', (e) => {
      if (!this.active) return;
      e.preventDefault();
      this.tribrach.zoomBy(e.deltaY * 0.004);
    }, { passive: false });
  }

  _loop() {
    if (!this.active) {
      this._raf = null;
      return;
    }
    const now = performance.now();
    const dtMs = Math.min(80, now - this.lastTime);
    this.lastTime = now;

    const { dist } = this._computeTilt();
    const anyOpen = this.legUnlocked.some(Boolean);
    if (dist <= FINE_TOL && !anyOpen) {
      this.holdMs = Math.min(HOLD_REQUIRED_MS, this.holdMs + dtMs);
      if (this.holdMs >= HOLD_REQUIRED_MS) this.isLeveled = true;
    } else {
      this.holdMs = Math.max(0, this.holdMs - dtMs * 2.2);
      this.isLeveled = false;
    }

    this._applyPhysics();
    this._syncUI();
    this.tribrach.render(dtMs / 1000);
    this._raf = requestAnimationFrame(() => this._loop());
  }
}
