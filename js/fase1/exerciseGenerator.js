import { pickRandomTarget } from './sketchTargets.js';

/**
 * ExerciseGenerator — Gerador 100% aleatório de exercícios trigonométricos (Fase 01)
 * com ângulos zenitais (Z₁, Z₂) em 4 situações reais e estruturas variadas (edifício,
 * torre eólica, moinho, farol, castelo, muralha e torre de observação).
 */

export const SITUATIONS = [
  {
    id: 'mid_two_triangles',
    promptFn: (t) => `O teodolito foi estacionado em uma cota intermediária do terreno. Com base no croqui e nos ângulos zenitais abaixo, calcule a altura total H ${t.article}.`,
  },
  {
    id: 'flat_rect_triangle',
    promptFn: (t) => `Em terreno plano e nivelado, foi feita a visada zenital ao topo e medida a altura do instrumento hᵢ. Calcule a altura total H ${t.article}.`,
  },
  {
    id: 'below_building',
    promptFn: (t) => `O teodolito está em um ponto mais baixo do terreno. A partir das duas visadas zenitais ao topo e à base, calcule a altura total H ${t.article}.`,
  },
  {
    id: 'above_building',
    promptFn: (t) => `O teodolito foi instalado em um ponto elevado (mirante). A partir das leituras zenitais ao topo e à base, calcule a altura total H ${t.article}.`,
  },
];

let exerciseCounter = 0;
let lastSitId = null;
let lastTargetId = null;

const toRad = (deg) => (deg * Math.PI) / 180;
const randInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const randStep = (min, max, step) => {
  const n = Math.floor((max - min) / step);
  return Number((min + Math.floor(Math.random() * (n + 1)) * step).toFixed(2));
};
export const fmtBR = (n, dec = 2) => Number(n).toFixed(dec).replace('.', ',');

export function generateExercise() {
  exerciseCounter += 1;
  // Primeira vez inicia na situação clássica (dois triângulos); depois sempre aleatório sem repetir seguido
  const pool = exerciseCounter === 1
    ? [SITUATIONS[0]]
    : SITUATIONS.filter((s) => s.id !== lastSitId);
  const sit = pool[Math.floor(Math.random() * pool.length)];
  const sitId = sit.id;
  lastSitId = sitId;

  const target = pickRandomTarget(lastTargetId);
  lastTargetId = target.id;
  const meta = {
    title: `Exercício #${String(exerciseCounter).padStart(2, '0')} — ${target.name}`,
    prompt: sit.promptFn(target),
  };
  const seed = Math.floor(Math.random() * 99999) + 1;

  if (sitId === 'mid_two_triangles') {
    const D = randInt(16, 48);
    const Z1 = randStep(54, 78, 0.5);
    const Z2 = randStep(100, 122, 0.5);
    const a1 = 90 - Z1;
    const a2 = Z2 - 90;
    const h1 = D * Math.tan(toRad(a1));
    const h2 = D * Math.tan(toRad(a2));
    return {
      id: `EX-${seed}`, seed, situation: sitId, target, meta, D, Z1, Z2, hi: null, h1, h2,
      answerH: h1 + h2,
      dataChips: [`D = ${D} m`, `Z₁ (topo) = ${fmtBR(Z1, 1)}°`, `Z₂ (base) = ${fmtBR(Z2, 1)}°`],
    };
  }

  if (sitId === 'flat_rect_triangle') {
    const D = randInt(15, 50);
    const Z1 = randStep(48, 76, 0.5);
    const hi = randStep(1.35, 1.70, 0.05);
    const dh = D * Math.tan(toRad(90 - Z1));
    return {
      id: `EX-${seed}`, seed, situation: sitId, target, meta, D, Z1, Z2: null, hi, h1: dh, h2: hi,
      answerH: dh + hi,
      dataChips: [`D = ${D} m`, `Z₁ (topo) = ${fmtBR(Z1, 1)}°`, `hᵢ (instrumento) = ${fmtBR(hi, 2)} m`],
    };
  }

  if (sitId === 'below_building') {
    const D = randInt(18, 46);
    const Z2 = randStep(70, 82, 0.5);
    const Z1 = randStep(42, Math.min(64, Z2 - 12), 0.5);
    const hTop = D * Math.tan(toRad(90 - Z1));
    const hBase = D * Math.tan(toRad(90 - Z2));
    return {
      id: `EX-${seed}`, seed, situation: sitId, target, meta, D, Z1, Z2, hi: null, h1: hTop, h2: hBase,
      answerH: hTop - hBase,
      dataChips: [`D = ${D} m`, `Z₁ (topo) = ${fmtBR(Z1, 1)}°`, `Z₂ (base) = ${fmtBR(Z2, 1)}°`],
    };
  }

  const D = randInt(18, 46);
  const Z1 = randStep(98, 112, 0.5);
  const Z2 = randStep(Math.max(118, Z1 + 12), 138, 0.5);
  const dTop = D * Math.tan(toRad(Z1 - 90));
  const dBase = D * Math.tan(toRad(Z2 - 90));
  return {
    id: `EX-${seed}`, seed, situation: 'above_building', target, meta, D, Z1, Z2, hi: null, h1: dTop, h2: dBase,
    answerH: dBase - dTop,
    dataChips: [`D = ${D} m`, `Z₁ (topo) = ${fmtBR(Z1, 1)}°`, `Z₂ (base) = ${fmtBR(Z2, 1)}°`],
  };
}

export function diagnoseExerciseError(ex, ans) {
  const tol = 0.35;
  const { D, Z1, Z2, hi, h1, h2, situation } = ex;

  if (situation === 'mid_two_triangles') {
    if (Math.abs(ans - Math.abs(h1 - h2)) <= tol) {
      return 'Você subtraiu os dois triângulos (h₁ − h₂). Como a linha horizontal corta o meio do prédio, a altura total é a SOMA: H = h₁ + h₂.';
    }
    const rawZ = D * Math.tan(toRad(Z1)) + Math.abs(D * Math.tan(toRad(Z2)));
    if (Math.abs(ans - rawZ) <= 0.8 || Math.abs(ans - (D * Math.tan(toRad(Z1)) + D * Math.tan(toRad(180 - Z2)))) <= 0.8) {
      return 'Você usou os ângulos zenitais direto na tangente! Converta primeiro para a linha horizontal: α₁ = 90° − Z₁ e α₂ = Z₂ − 90°.';
    }
    return 'Confira a conversão dos dois ângulos zenitais (α₁ = 90° − Z₁ e α₂ = Z₂ − 90°), calcule h₁ e h₂ com D × tan(α) e some H = h₁ + h₂.';
  }

  if (situation === 'flat_rect_triangle') {
    if (Math.abs(ans - h1) <= tol) {
      return 'Você esqueceu de somar a altura do retângulo inferior (hᵢ = altura do instrumento)! A tangente encontra apenas o desnível Δh acima da luneta.';
    }
    if (Math.abs(ans - (D * Math.tan(toRad(Z1)) + hi)) <= 0.8 || Math.abs(ans - D * Math.tan(toRad(Z1))) <= 0.8) {
      return 'Você usou o ângulo zenital Z₁ direto na tangente! Calcule primeiro o ângulo de elevação α = 90° − Z₁.';
    }
    return 'Revise a conta: converta Z₁ para α = 90° − Z₁, calcule Δh = D × tan(α) e some o retângulo inferior H = Δh + hᵢ.';
  }

  if (situation === 'below_building') {
    if (Math.abs(ans - (h1 + h2)) <= tol) {
      return 'Você somou os dois triângulos! Como o teodolito está ABAIXO da base do prédio, a altura da edificação é a DIFERENÇA: H = h_topo − h_base.';
    }
    return 'Como ambas as visadas sobem, calcule α₁ = 90° − Z₁ e α₂ = 90° − Z₂, encontre h_topo e h_base e subtraia: H = h_topo − h_base.';
  }

  // above_building
  if (Math.abs(ans - (h1 + h2)) <= tol) {
    return 'Você somou os dois desníveis! Como o teodolito está ACIMA do prédio, a altura da edificação é a DIFERENÇA: H = d_base − d_topo.';
  }
  return 'Como ambas as visadas descem, calcule β₁ = Z₁ − 90° e β₂ = Z₂ − 90°, encontre d_base e d_topo e subtraia: H = d_base − d_topo.';
}

export function buildSolutionSteps(ex) {
  const { D, Z1, Z2, hi, h1, h2, answerH, situation } = ex;
  if (situation === 'mid_two_triangles') {
    const a1 = 90 - Z1;
    const a2 = Z2 - 90;
    return [
      `1) Triângulo superior: α₁ = 90° − ${fmtBR(Z1, 1)}° = ${fmtBR(a1, 1)}° → h₁ = ${D} × tan(${fmtBR(a1, 1)}°) = ${fmtBR(h1, 2)} m`,
      `2) Triângulo inferior: α₂ = ${fmtBR(Z2, 1)}° − 90° = ${fmtBR(a2, 1)}° → h₂ = ${D} × tan(${fmtBR(a2, 1)}°) = ${fmtBR(h2, 2)} m`,
      `3) Soma dos dois triângulos: H = ${fmtBR(h1, 2)} + ${fmtBR(h2, 2)} = ${fmtBR(answerH, 2)} m`,
    ];
  }
  if (situation === 'flat_rect_triangle') {
    const a1 = 90 - Z1;
    return [
      `1) Ângulo de elevação: α = 90° − ${fmtBR(Z1, 1)}° = ${fmtBR(a1, 1)}°`,
      `2) Triângulo superior: Δh = ${D} × tan(${fmtBR(a1, 1)}°) = ${fmtBR(h1, 2)} m`,
      `3) Soma com o retângulo inferior (hᵢ): H = ${fmtBR(h1, 2)} + ${fmtBR(hi, 2)} = ${fmtBR(answerH, 2)} m`,
    ];
  }
  if (situation === 'below_building') {
    const a1 = 90 - Z1;
    const a2 = 90 - Z2;
    return [
      `1) Visada ao topo: α₁ = 90° − ${fmtBR(Z1, 1)}° = ${fmtBR(a1, 1)}° → h_topo = ${D} × tan(${fmtBR(a1, 1)}°) = ${fmtBR(h1, 2)} m`,
      `2) Visada à base: α₂ = 90° − ${fmtBR(Z2, 1)}° = ${fmtBR(a2, 1)}° → h_base = ${D} × tan(${fmtBR(a2, 1)}°) = ${fmtBR(h2, 2)} m`,
      `3) Diferença: H = ${fmtBR(h1, 2)} − ${fmtBR(h2, 2)} = ${fmtBR(answerH, 2)} m`,
    ];
  }
  const b1 = Z1 - 90;
  const b2 = Z2 - 90;
  return [
    `1) Visada ao topo: β₁ = ${fmtBR(Z1, 1)}° − 90° = ${fmtBR(b1, 1)}° → d_topo = ${D} × tan(${fmtBR(b1, 1)}°) = ${fmtBR(h1, 2)} m`,
    `2) Visada à base: β₂ = ${fmtBR(Z2, 1)}° − 90° = ${fmtBR(b2, 1)}° → d_base = ${D} × tan(${fmtBR(b2, 1)}°) = ${fmtBR(h2, 2)} m`,
    `3) Diferença: H = ${fmtBR(h2, 2)} − ${fmtBR(h1, 2)} = ${fmtBR(answerH, 2)} m`,
  ];
}
