import { recordPhaseVisit } from '../hub.js';
import { fmtBR } from './exerciseGenerator.js';
import { renderExerciseSketch } from './sketchDraw.js';
import { animateSketch, cancelSketchAnimation } from './sketchAnimator.js';
import { buildHighlightedStepsHtml } from './sketchHighlights.js';

/**
 * TopoLab 3D (Fase 01) — Ferramenta prática de resolução em estilo folha de caderno + croqui.
 * Recebe apenas os dados essenciais na caderneta lateral (D, Z₁ e Z₂ ou hᵢ), identifica
 * automaticamente a situação topográfica, desenha o croqui ao vivo e exibe o passo a passo.
 */

recordPhaseVisit('fase1');

const $ = (id) => document.getElementById(id);
const toRad = (deg) => (deg * Math.PI) / 180;

const ui = {
  modeBtns: document.querySelectorAll('.tl-mode-btn[data-calc-mode]'),
  inD: $('tl-in-d'),
  inZ1: $('tl-in-z1'),
  inZ2: $('tl-in-z2'),
  inHi: $('tl-in-hi'),
  rowZ2: $('tl-row-z2'),
  rowHi: $('tl-row-hi'),
  btnReset: $('btn-tl-reset'),
  detectedPill: $('tl-detected-pill'),
  resultVal: $('tl-result-val'),
  sheetTitle: $('tl-sheet-title'),
  sheetSub: $('tl-sheet-sub'),
  canvas: $('tl-sketch-canvas'),
  stepsList: $('tl-steps-list'),
};

let calcMode = 'two_sights'; // 'two_sights' | 'flat'
let activeTargetId = 'building';
let lastSolvedEx = null;
let hasRenderedOnce = false;
let debounceTimer = null;
let lastCanvasW = 0;

function applyQueryParams() {
  const q = new URLSearchParams(window.location.search);
  const mode = q.get('mode');
  if (mode === 'flat' || mode === 'two_sights') {
    calcMode = mode;
    ui.modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.calcMode === mode));
    ui.rowZ2.hidden = mode === 'flat';
    ui.rowHi.hidden = mode !== 'flat';
  }
  const dVal = Number(q.get('D'));
  const z1Val = Number(q.get('Z1'));
  const z2Val = Number(q.get('Z2'));
  const hiVal = Number(q.get('hi'));
  if (q.has('D') && Number.isFinite(dVal) && dVal > 0) ui.inD.value = String(dVal).replace('.', ',');
  if (q.has('Z1') && Number.isFinite(z1Val)) ui.inZ1.value = fmtBR(z1Val, 1);
  if (q.has('Z2') && Number.isFinite(z2Val)) ui.inZ2.value = fmtBR(z2Val, 1);
  if (q.has('hi') && Number.isFinite(hiVal)) ui.inHi.value = fmtBR(hiVal, 2);
  const t = q.get('target');
  if (t) activeTargetId = t;
}

function parseNum(inputEl) {
  const raw = (inputEl.value || '').replace(',', '.').trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

function showInvalid(msg) {
  ui.detectedPill.classList.add('is-warn');
  ui.detectedPill.textContent = 'Verifique os valores';
  ui.resultVal.textContent = 'H = —';
  ui.stepsList.innerHTML = `<div class="is-err">${msg}</div>`;
}

function computeAndRender(useEraseAnim = false) {
  const D = parseNum(ui.inD);
  const Z1 = parseNum(ui.inZ1);

  if (D === null || D <= 0) return showInvalid('Informe uma distância horizontal D maior que zero.');
  if (Z1 === null || Z1 <= 5 || Z1 >= 175) return showInvalid('Informe um ângulo zenital Z₁ válido (entre 5° e 175°).');

  let ex = null;
  let pillLabel = '';

  if (calcMode === 'flat') {
    const hi = parseNum(ui.inHi);
    if (Z1 >= 90) return showInvalid('Em terreno plano, o topo do prédio fica acima da luneta (Z₁ deve ser menor que 90°).');
    if (hi === null || hi < 0) return showInvalid('Informe a altura do instrumento hᵢ (ex.: 1,50 m).');
    const dh = D * Math.tan(toRad(90 - Z1));
    const H = dh + hi;
    ex = {
      seed: 101,
      situation: 'flat_rect_triangle',
      target: { id: activeTargetId },
      D, Z1, Z2: null, hi, h1: dh, h2: hi, answerH: H,
      solvedLabel: `H = ${fmtBR(H, 2)} m`,
    };
    pillLabel = 'Terreno Plano (Triângulo + Retângulo hᵢ)';
  } else {
    const Z2 = parseNum(ui.inZ2);
    if (Z2 === null || Z2 <= 5 || Z2 >= 175) return showInvalid('Informe um ângulo zenital da base Z₂ válido (entre 5° e 175°).');
    if (Z2 <= Z1) return showInvalid('A base está abaixo do topo: o ângulo zenital Z₂ (base) deve ser maior que Z₁ (topo).');

    if (Math.abs(Z1 - 90) < 1e-6) {
      const H = D * Math.tan(toRad(Z2 - 90));
      ex = {
        seed: 505,
        situation: 'level_with_top',
        target: { id: activeTargetId },
        D, Z1: 90, Z2, hi: null, h1: 0, h2: H, answerH: H,
        solvedLabel: `H = ${fmtBR(H, 2)} m`,
      };
      pillLabel = 'Nível do Topo (Z₁ = 90° · Triângulo Único)';
    } else if (Math.abs(Z2 - 90) < 1e-6) {
      const H = D * Math.tan(toRad(90 - Z1));
      ex = {
        seed: 606,
        situation: 'level_with_base',
        target: { id: activeTargetId },
        D, Z1, Z2: 90, hi: null, h1: H, h2: 0, answerH: H,
        solvedLabel: `H = ${fmtBR(H, 2)} m`,
      };
      pillLabel = 'Nível da Base (Z₂ = 90° · Triângulo Único)';
    } else if (Z1 < 90 && Z2 > 90) {
      const h1 = D * Math.tan(toRad(90 - Z1));
      const h2 = D * Math.tan(toRad(Z2 - 90));
      const H = h1 + h2;
      ex = {
        seed: 202,
        situation: 'mid_two_triangles',
        target: { id: activeTargetId },
        D, Z1, Z2, hi: null, h1, h2, answerH: H,
        solvedLabel: `H = ${fmtBR(H, 2)} m`,
      };
      pillLabel = 'Dois Triângulos (H = h₁ + h₂)';
    } else if (Z1 < 90 && Z2 < 90) {
      const hTop = D * Math.tan(toRad(90 - Z1));
      const hBase = D * Math.tan(toRad(90 - Z2));
      const H = hTop - hBase;
      ex = {
        seed: 303,
        situation: 'below_building',
        target: { id: activeTargetId },
        D, Z1, Z2, hi: null, h1: hTop, h2: hBase, answerH: H,
        solvedLabel: `H = ${fmtBR(H, 2)} m`,
      };
      pillLabel = 'Teodolito Abaixo (H = h_topo − h_base)';
    } else {
      const dTop = D * Math.tan(toRad(Z1 - 90));
      const dBase = D * Math.tan(toRad(Z2 - 90));
      const H = dBase - dTop;
      ex = {
        seed: 404,
        situation: 'above_building',
        target: { id: activeTargetId },
        D, Z1, Z2, hi: null, h1: dTop, h2: dBase, answerH: H,
        solvedLabel: `H = ${fmtBR(H, 2)} m`,
      };
      pillLabel = 'Teodolito Acima (H = d_base − d_topo)';
    }
  }

  lastSolvedEx = ex;
  ui.detectedPill.classList.remove('is-warn');
  ui.detectedPill.textContent = pillLabel;
  ui.sheetTitle.textContent = `Esquema — ${pillLabel}`;
  ui.sheetSub.textContent = `D = ${fmtBR(D, 1)} m · Z₁ = ${fmtBR(Z1, 1)}°` +
    (calcMode === 'flat' ? ` · hᵢ = ${fmtBR(ex.hi, 2)} m` : ` · Z₂ = ${fmtBR(ex.Z2, 1)}°`);

  const stepsHtml = buildHighlightedStepsHtml(ex);

  const shouldErase = useEraseAnim && hasRenderedOnce;
  hasRenderedOnce = true;

  ui.stepsList.classList.add('is-updating');
  if (!shouldErase) {
    ui.resultVal.textContent = `H = ${fmtBR(ex.answerH, 2)} m`;
    ui.stepsList.innerHTML = stepsHtml;
  }

  animateSketch(ui.canvas, ex, {
    eraseFirst: shouldErase,
    sound: true,
    highlightSteps: true,
    onLabelsStart: () => {
      ui.resultVal.textContent = `H = ${fmtBR(ex.answerH, 2)} m`;
      ui.stepsList.innerHTML = stepsHtml;
      ui.stepsList.classList.remove('is-updating');
    },
  });
}

function setCalcMode(mode) {
  calcMode = mode;
  clearTimeout(debounceTimer);
  ui.modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.calcMode === mode));
  ui.rowZ2.hidden = mode === 'flat';
  ui.rowHi.hidden = mode !== 'flat';
  computeAndRender(true);
}

ui.modeBtns.forEach((btn) => {
  btn.addEventListener('click', () => setCalcMode(btn.dataset.calcMode));
});

[ui.inD, ui.inZ1, ui.inZ2, ui.inHi].forEach((inp) => {
  inp.addEventListener('input', () => {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => computeAndRender(true), 280);
  });
});

ui.btnReset.addEventListener('click', () => {
  clearTimeout(debounceTimer);
  activeTargetId = 'building';
  ui.inD.value = '30';
  ui.inZ1.value = '64,0';
  ui.inZ2.value = '108,0';
  ui.inHi.value = '1,50';
  computeAndRender(true);
});

const ro = new ResizeObserver(() => {
  const w = ui.canvas.clientWidth;
  if (!lastSolvedEx || !w || w === lastCanvasW) return;
  lastCanvasW = w;
  cancelSketchAnimation(ui.canvas);
  ui.stepsList.classList.remove('is-updating');
  renderExerciseSketch(ui.canvas, lastSolvedEx, { highlightSteps: true });
});
ro.observe(ui.canvas.parentElement);

applyQueryParams();
lastCanvasW = ui.canvas.clientWidth;
(document.fonts?.ready || Promise.resolve()).then(() => {
  lastCanvasW = ui.canvas.clientWidth;
  computeAndRender(false);
});
