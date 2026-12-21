import { generateLighthouseExercise, diagnoseLighthouseExercise } from './altimetryLighthouseExercise.js';
import { buildSectionLevelMarkerSvg } from './altimetryLevelSymbolSvg.js';

/**
 * AltimetryExerciseGenerator — Gerador procedural 100% aleatório para o Caderno
 * de Exercícios da Fase 02 (Altimetria & Mira Falante), focado em problemas aplicados:
 *  1) Nivelamento Geométrico Simples (Δh = Ré − Vante ou Cota B)
 *  2) Nivelamento Geométrico Composto (2 lances A → M1 → B, nível Desafio)
 *  3) Farol Distante (Cota da Base e Serviço Completo Cota + H em 2 Triângulos)
 * (Fios da Mira e Taqueometria isolada foram movidos para `altimetria-revisao.html`.)
 */

const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const fmtBR = (n, dec = 2) => Number(n).toFixed(dec).replace('.', ',');

export const ALTIMETRY_HELP_FORMULAS = [
  { label: 'Desnível (Nivelamento Simples)', formula: 'Δh = Ré − Vante' },
  { label: 'Altura do Instrumento & Cota B', formula: 'AI = Cota A + Ré   |   Cota B = AI − Vante' },
  { label: 'Nivelamento Composto (2+ lances)', formula: 'Cota B = Cota A + (Ré₁ + Ré₂) − (Vante₁ + Vante₂)' },
  { label: 'Taqueometria & Farol (K = 100)', formula: 'Dₕ = 100 × (FS − FI) × sen²(Z)' },
];

/** Desenha uma mini régua graduada (padrão "E" vermelho/preto) para os croquis SVG. */
function drawMiniMira(x, topY, h, width = 18) {
  const segs = 6;
  const sh = h / segs;
  const parts = [`<rect x="${x}" y="${topY}" width="${width}" height="${h}" fill="#ffffff" stroke="#1e293b" stroke-width="1.8"/>`];
  for (let i = 0; i < segs; i++) {
    const col = i < segs / 2 ? '#dc2626' : '#0f172a';
    const sy = topY + i * sh;
    if (i % 2 === 0) parts.push(`<rect x="${x + width * 0.45}" y="${sy.toFixed(1)}" width="${(width * 0.55).toFixed(1)}" height="${sh.toFixed(1)}" fill="${col}"/>`);
    else parts.push(`<rect x="${x + 1}" y="${sy.toFixed(1)}" width="${(width * 0.5).toFixed(1)}" height="${sh.toFixed(1)}" fill="${col}"/>`);
  }
  return parts.join('');
}

/** Tipo 1 — Nivelamento Geométrico Simples (Δh ou Cota B com Nível Óptico Z = 90°). */
function genNivelamentoSimples() {
  const cotaA = pick([100, 120, 150, 200]);
  const re = rndInt(55, 345) / 100;
  let vante = rndInt(45, 345) / 100;
  if (Math.abs(re - vante) < 0.25) vante = Number((re > 2 ? re - 0.85 : re + 0.85).toFixed(2));
  const deltaH = Number((re - vante).toFixed(2));
  const cotaB = Number((cotaA + deltaH).toFixed(2));
  const askCota = Math.random() < 0.6;
  const climbing = deltaH > 0;
  const yA = climbing ? 202 : 146;
  const yB = climbing ? 146 : 202;
  const sightY = 104;

  return {
    type: 'nivelamento_simples',
    isChallenge: false,
    title: askCota ? 'Nivelamento Geométrico Simples (Cota B)' : 'Nivelamento Geométrico Simples (Desnível Δh)',
    prompt: askCota
      ? `Com Cota A = ${fmtBR(cotaA)} m, Ré = ${fmtBR(re)} m e Vante = ${fmtBR(vante)} m, calcule a Cota do ponto B = ?.`
      : `Com Ré = ${fmtBR(re)} m na Estaca A e Vante = ${fmtBR(vante)} m na Estaca B, calcule o desnível Δh = ? (atenção ao sinal!).`,
    askLabel: askCota ? 'Cota B =' : 'Δh =',
    unit: 'm',
    answer: askCota ? cotaB : deltaH,
    tol: 0.02,
    isDecimal: true,
    meta: { cotaA, re, vante, deltaH, cotaB, askCota },
    steps: askCota
      ? [
          `1) Altura do Instrumento (AI) = Cota A + Ré = ${fmtBR(cotaA)} + ${fmtBR(re)} = ${fmtBR(cotaA + re)} m`,
          `2) Cota B = AI − Vante = ${fmtBR(cotaA + re)} − ${fmtBR(vante)} = ${fmtBR(cotaB)} m`,
        ]
      : [`Δh = Ré − Vante = ${fmtBR(re)} − ${fmtBR(vante)} = ${deltaH >= 0 ? '+' : ''}${fmtBR(deltaH)} m`],
    svg: `<svg viewBox="0 0 600 265" aria-label="Croqui nivelamento geométrico simples">
      <path d="M 16 ${yA} L 210 ${yA} L 380 ${yB} L 584 ${yB}" fill="none" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      ${buildSectionLevelMarkerSvg({ x: 88, y: yA, label: `+${fmtBR(cotaA)} m`, sublabel: 'Cota A', side: 'left', color: '#2E7D5B', stemH: 26, flagW: 68 })}
      ${buildSectionLevelMarkerSvg({ x: 512, y: yB, label: askCota ? '?' : 'B', sublabel: askCota ? 'Cota B' : 'Estaca B', side: 'right', color: askCota ? '#DC2626' : '#D97706', stemH: 26, flagW: 68 })}
      ${drawMiniMira(132, yA - 122, 122, 16)}
      ${drawMiniMira(448, yB - 122, 122, 16)}
      <line x1="148" y1="${sightY}" x2="448" y2="${sightY}" stroke="#1d4ed8" stroke-width="2.4" stroke-dasharray="7 4"/>
      <rect x="279" y="${sightY - 8}" width="32" height="16" rx="3" fill="#0f766e" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="295" y1="${sightY + 8}" x2="282" y2="${(yA + (yB - yA) * ((282 - 210) / 170)).toFixed(1)}" stroke="#1e293b" stroke-width="2"/>
      <line x1="295" y1="${sightY + 8}" x2="295" y2="${(yA + (yB - yA) * ((295 - 210) / 170)).toFixed(1)}" stroke="#475569" stroke-width="1.5"/>
      <line x1="295" y1="${sightY + 8}" x2="308" y2="${(yA + (yB - yA) * ((308 - 210) / 170)).toFixed(1)}" stroke="#1e293b" stroke-width="2"/>
      <text x="295" y="${sightY - 16}" text-anchor="middle" fill="#0f766e" font-size="15" font-weight="700">Nível (Z = 90°)</text>
      <circle cx="140" cy="${yA}" r="4.5" fill="#2563eb"/>
      <circle cx="456" cy="${yB}" r="4.5" fill="#ea580c"/>
      <text x="176" y="${sightY - 10}" fill="#1d4ed8" font-size="18" font-weight="700">Ré = ${fmtBR(re)} m</text>
      <text x="344" y="${sightY - 10}" fill="#1d4ed8" font-size="18" font-weight="700">Vante = ${fmtBR(vante)} m</text>
      ${!askCota ? `<text x="295" y="246" text-anchor="middle" fill="#dc2626" font-size="22" font-weight="700">Δh (A → B) = ?</text>` : ''}
    </svg>`,
  };
}

/** Tipo 4 — Nivelamento Geométrico Composto (2 lances A → M1 → B, nível Desafio). */
function genNivelamentoComposto() {
  const cotaA = pick([100, 150, 200]);
  const re1 = rndInt(120, 340) / 100;
  const va1 = rndInt(45, 240) / 100;
  const re2 = rndInt(120, 340) / 100;
  const va2 = rndInt(45, 240) / 100;
  const deltaH = Number(((re1 + re2) - (va1 + va2)).toFixed(2));
  const cotaB = Number((cotaA + deltaH).toFixed(2));

  return {
    type: 'nivelamento_composto',
    isChallenge: true,
    title: 'Nivelamento Composto (2 Lances)',
    prompt: `Partindo de A (${fmtBR(cotaA)} m) com ponto de mudança M₁, calcule a Cota B = ? a partir dos dois lances.`,
    askLabel: 'Cota B =',
    unit: 'm',
    answer: cotaB,
    tol: 0.02,
    isDecimal: true,
    meta: { cotaA, re1, va1, re2, va2, deltaH, cotaB },
    steps: [
      `1) Soma das Ré: ΣRé = ${fmtBR(re1)} + ${fmtBR(re2)} = ${fmtBR(re1 + re2)} m`,
      `2) Soma das Vantes: ΣVante = ${fmtBR(va1)} + ${fmtBR(va2)} = ${fmtBR(va1 + va2)} m`,
      `3) Δh = ΣRé − ΣVante = ${fmtBR(re1 + re2)} − ${fmtBR(va1 + va2)} = ${deltaH >= 0 ? '+' : ''}${fmtBR(deltaH)} m`,
      `4) Cota B = ${fmtBR(cotaA)} + (${deltaH >= 0 ? '+' : ''}${fmtBR(deltaH)}) = ${fmtBR(cotaB)} m`,
    ],
    svg: `<svg viewBox="0 0 600 265" aria-label="Croqui nivelamento geométrico composto 2 lances">
      <path d="M 16 218 L 158 218 L 240 174 L 345 174 L 425 128 L 584 128" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>
      ${buildSectionLevelMarkerSvg({ x: 80, y: 218, label: `+${fmtBR(cotaA)} m`, sublabel: 'Cota A', side: 'left', color: '#2E7D5B', stemH: 26, flagW: 62 })}
      ${buildSectionLevelMarkerSvg({ x: 520, y: 128, label: '?', sublabel: 'Cota B', side: 'right', color: '#DC2626', stemH: 26, flagW: 62 })}
      ${drawMiniMira(96, 134, 84, 13)}
      ${drawMiniMira(288, 90, 84, 13)}
      ${drawMiniMira(474, 44, 84, 13)}
      <line x1="109" y1="152" x2="288" y2="152" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="6 4"/>
      <line x1="301" y1="106" x2="474" y2="106" stroke="#0f766e" stroke-width="2.2" stroke-dasharray="6 4"/>
      <!-- Tripés de E₁ e E₂ apoiados exatamente na rampa do terreno -->
      <line x1="197" y1="158" x2="187" y2="202.4" stroke="#1e293b" stroke-width="1.9"/>
      <line x1="197" y1="158" x2="197" y2="197.1" stroke="#475569" stroke-width="1.5"/>
      <line x1="197" y1="158" x2="207" y2="191.7" stroke="#1e293b" stroke-width="1.9"/>
      <line x1="386" y1="112" x2="376" y2="156.2" stroke="#1e293b" stroke-width="1.9"/>
      <line x1="386" y1="112" x2="386" y2="150.4" stroke="#475569" stroke-width="1.5"/>
      <line x1="386" y1="112" x2="396" y2="144.7" stroke="#1e293b" stroke-width="1.9"/>
      <rect x="185" y="146" width="24" height="12" rx="2.5" fill="#0f766e" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="374" y="100" width="24" height="12" rx="2.5" fill="#0f766e" stroke="#0f172a" stroke-width="1.5"/>
      <text x="197" y="140" text-anchor="middle" fill="#475569" font-size="13" font-weight="700">E₁</text>
      <text x="386" y="94" text-anchor="middle" fill="#475569" font-size="13" font-weight="700">E₂</text>
      <text x="120" y="145" fill="#1d4ed8" font-size="14.5" font-weight="700">Ré₁=${fmtBR(re1)}</text>
      <text x="220" y="145" fill="#1d4ed8" font-size="14.5" font-weight="700">V₁=${fmtBR(va1)}</text>
      <text x="308" y="99" fill="#0f766e" font-size="14.5" font-weight="700">Ré₂=${fmtBR(re2)}</text>
      <text x="410" y="99" fill="#0f766e" font-size="14.5" font-weight="700">V₂=${fmtBR(va2)}</text>
      <circle cx="102" cy="218" r="4" fill="#2563eb"/>
      <circle cx="294" cy="174" r="4" fill="#64748b"/>
      <circle cx="480" cy="128" r="4.2" fill="#dc2626"/>
      <text x="294" y="196" text-anchor="middle" fill="#475569" font-size="15" font-weight="700">M₁ (mudança)</text>
    </svg>`,
  };
}

/** Diagnóstico específico de erros conceituais de Altimetria. */
export function diagnoseAltimetryAnswer(ex, userVal, field = 'cota') {
  if (ex.type === 'farol_altura' || ex.type === 'farol_cota' || ex.type === 'farol_completo') {
    return diagnoseLighthouseExercise(ex, userVal, field);
  }
  const m = ex.meta || {};
  if (ex.type === 'taqueometria_dh') {
    const sinZ = Math.sin(m.zDeg * DEG);
    const noSin2 = 100 * (m.fs - m.fi);
    const oneSin = noSin2 * sinZ;
    const usedCos = noSin2 * Math.cos(m.zDeg * DEG) ** 2;
    if (Math.abs(userVal - noSin2) <= 0.35) return 'Você esqueceu de multiplicar por sen²(Z)! Em terreno inclinado, Dₕ = 100·(FS−FI)·sen²(Z).';
    if (Math.abs(userVal - oneSin) <= 0.35) return 'Você usou sen(Z) simples — lembre de elevar ao quadrado: sen²(Z)!';
    if (Math.abs(userVal - usedCos) <= 0.35) return 'Com ângulo Zenital (Z), usa-se sen²(Z) — cos² só é usado com ângulo de elevação α.';
    if (Math.abs(userVal * 100 - ex.answer) <= 0.4) return 'Esqueceu de multiplicar pela constante estadimétrica K = 100!';
    return 'Revise Dₕ = 100 · (FS − FI) · sen²(Z) mantendo a TopoCalc FX em modo DEG (±0,15 m).';
  }
  if (ex.type === 'nivelamento_simples') {
    if (m.askCota && Math.abs(userVal - (m.cotaA - m.deltaH)) <= 0.05) return 'Você inverteu Vante − Ré em vez de Ré − Vante!';
    if (m.askCota && Math.abs(userVal - m.deltaH) <= 0.05) return `Você calculou apenas o Δh — some à Cota A (${fmtBR(m.cotaA)} m) para achar Cota B!`;
    if (!m.askCota && Math.abs(userVal + m.deltaH) <= 0.05) return 'Sinal trocado! A fórmula correta é Δh = Ré − Vante (e não Vante − Ré).';
    return 'Confira a regra Δh = Ré − Vante e Cota B = Cota A + Δh (atenção ao sinal!).';
  }
  if (ex.type === 'nivelamento_composto') {
    if (Math.abs(userVal - (m.cotaA - m.deltaH)) <= 0.05) return 'Sinal invertido! Use ΣRé − ΣVante (nunca ΣVante − ΣRé).';
    if (Math.abs(userVal - m.deltaH) <= 0.05) return `Você informou apenas o Δh total — lembre de somar à Cota A (${fmtBR(m.cotaA)} m)!`;
    return 'Some todas as leituras de Ré, subtraia a soma de todas as Vantes e adicione à Cota A.';
  }
  return m.askDh
    ? 'Em terreno plano (Z = 90°), use Dₕ = 100 × (FS − FI).'
    : 'Lembre que o Fio Médio está sempre na metade exata: FM = (FS + FI) ÷ 2.';
}

const GENERATORS = [
  { type: 'nivelamento_simples', fn: genNivelamentoSimples },
  { type: 'nivelamento_composto', fn: genNivelamentoComposto },
  { type: 'farol_exercise', fn: generateLighthouseExercise },
];

let lastType = null;
let exCounter = 0;

export function generateAltimetryExercise(forceType = null, excludeType = null) {
  const normForce = forceType === 'farol_cota' || forceType === 'farol_completo' || forceType === 'farol_altura' ? 'farol_exercise' : forceType;
  const normExclude = excludeType === 'farol_cota' || excludeType === 'farol_completo' || excludeType === 'farol_altura' ? 'farol_exercise' : excludeType;
  const forced = normForce && normForce !== normExclude ? GENERATORS.find((g) => g.type === normForce) : null;
  const pool = forced ? [forced] : GENERATORS.filter((g) => g.type !== lastType && g.type !== normExclude);
  const chosen = pick(pool.length ? pool : GENERATORS);
  lastType = chosen.type;
  exCounter += 1;
  return { ...chosen.fn(), number: exCounter };
}
