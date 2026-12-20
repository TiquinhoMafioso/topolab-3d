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
  {
    id: 'level_with_top',
    promptFn: (t) => `O teodolito está em um platô exatamente no nível do topo (Z₁ = 90,0°). A partir da distância horizontal D e da visada zenital à base Z₂, calcule a altura total H ${t.article}.`,
  },
  {
    id: 'level_with_base',
    promptFn: (t) => `O eixo óptico do teodolito ficou exatamente alinhado à base da estrutura (Z₂ = 90,0°). Calcule a altura total H ${t.article}.`,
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

export function generateExercise(forceType = null) {
  exerciseCounter += 1;
  const forced = forceType ? SITUATIONS.find((s) => s.id === forceType) : null;
  // Primeira vez inicia na situação clássica (dois triângulos); depois sempre aleatório sem repetir seguido
  const pool = forced
    ? [forced]
    : (exerciseCounter === 1 ? [SITUATIONS[0]] : SITUATIONS.filter((s) => s.id !== lastSitId));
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
    if (sitId === 'level_with_top') {
    const D = randInt(16, 48);
    const Z1 = 90;
    const Z2 = randStep(104, 134, 0.5);
    const a2 = Z2 - 90;
    const H = D * Math.tan(toRad(a2));
    return {
      id: `EX-${seed}`, seed, situation: sitId, target, meta, D, Z1, Z2, hi: null, h1: 0, h2: H,
      answerH: H,
      dataChips: [`D = ${D} m`, `Z₁ (topo) = 90,0°`, `Z₂ (base) = ${fmtBR(Z2, 1)}°`],
    };
  }

  if (sitId === 'level_with_base') {
    const D = randInt(16, 48);
    const Z1 = randStep(46, 76, 0.5);
    const Z2 = 90;
    const a1 = 90 - Z1;
    const H = D * Math.tan(toRad(a1));
    return {
      id: `EX-${seed}`, seed, situation: sitId, target, meta, D, Z1, Z2, hi: null, h1: H, h2: 0,
      answerH: H,
      dataChips: [`D = ${D} m`, `Z₁ (topo) = ${fmtBR(Z1, 1)}°`, `Z₂ (base) = 90,0°`],
    };
  }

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

  if (sitId === 'level_with_top') {
    const D = randInt(16, 48);
    const Z1 = 90;
    const Z2 = randStep(104, 134, 0.5);
    const a2 = Z2 - 90;
    const H = D * Math.tan(toRad(a2));
    return {
      id: `EX-${seed}`, seed, situation: sitId, target, meta, D, Z1, Z2, hi: null, h1: 0, h2: H,
      answerH: H,
      dataChips: [`D = ${D} m`, `Z₁ (topo) = 90,0°`, `Z₂ (base) = ${fmtBR(Z2, 1)}°`],
    };
  }

  if (sitId === 'level_with_base') {
    const D = randInt(16, 48);
    const Z1 = randStep(46, 76, 0.5);
    const Z2 = 90;
    const a1 = 90 - Z1;
    const H = D * Math.tan(toRad(a1));
    return {
      id: `EX-${seed}`, seed, situation: sitId, target, meta, D, Z1, Z2, hi: null, h1: H, h2: 0,
      answerH: H,
      dataChips: [`D = ${D} m`, `Z₁ (topo) = ${fmtBR(Z1, 1)}°`, `Z₂ (base) = 90,0°`],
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

  if (situation === 'level_with_top') {
    if (Math.abs(ans - Math.abs(D * Math.tan(toRad(Z2)))) <= 0.8 || Math.abs(ans - D * Math.tan(toRad(180 - Z2))) <= 0.8) {
      return 'Você usou Z₂ direto na tangente! Como Z₁ = 90°, basta usar o ângulo abaixo da horizontal: α = Z₂ − 90° e calcular H = D × tan(α).';
    }
    return 'Como Z₁ = 90°, a linha horizontal coincide com o topo: forme um único triângulo retângulo para baixo com α = Z₂ − 90° e calcule H = D × tan(α).';
  }

  if (situation === 'level_with_base') {
    if (Math.abs(ans - D * Math.tan(toRad(Z1))) <= 0.8) {
      return 'Você usou Z₁ direto na tangente! Como Z₂ = 90°, calcule o ângulo de elevação α = 90° − Z₁ e faça H = D × tan(α).';
    }
    return 'Como Z₂ = 90°, a linha horizontal coincide com a base: forme um único triângulo retângulo para cima com α = 90° − Z₁ e calcule H = D × tan(α).';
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
  if (situation === 'level_with_top') {
    const a2 = Z2 - 90;
    return [
      `1) Como Z₁ = 90,0°, a linha horizontal coincide exatamente com o topo (h₁ = 0 m).`,
      `2) Ângulo de depressão até a base: α = ${fmtBR(Z2, 1)}° − 90° = ${fmtBR(a2, 1)}°`,
      `3) Triângulo retângulo único: H = ${D} × tan(${fmtBR(a2, 1)}°) = ${fmtBR(answerH, 2)} m`,
    ];
  }
  if (situation === 'level_with_base') {
    const a1 = 90 - Z1;
    return [
      `1) Como Z₂ = 90,0°, a linha horizontal coincide exatamente com a base (h₂ = 0 m).`,
      `2) Ângulo de elevação até o topo: α = 90° − ${fmtBR(Z1, 1)}° = ${fmtBR(a1, 1)}°`,
      `3) Triângulo retângulo único: H = ${D} × tan(${fmtBR(a1, 1)}°) = ${fmtBR(answerH, 2)} m`,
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
