import { generateLighthouseExercise, diagnoseLighthouseExercise } from './altimetryLighthouseExercise.js';

/**
 * AltimetryExerciseGenerator — Gerador procedural 100% aleatório para o Caderno
 * de Exercícios da Fase 02 (Altimetria & Mira Falante):
 *  1) Leitura na Mira Falante (FS, FM, FI ou D_H com Z = 90°)
 *  2) Taqueometria em Terreno Inclinado (D_H = 100·(FS−FI)·sen²(Z))
 *  3) Nivelamento Geométrico Simples (Δh = Ré − Vante ou Cota B)
 *  4) Nivelamento Geométrico Composto (2 lances A → M1 → B, nível Desafio)
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const fmtBR = (n, dec = 2) => Number(n).toFixed(dec).replace('.', ',');

export const ALTIMETRY_HELP_FORMULAS = [
  { label: 'Verificação dos fios', formula: 'FM = (FS + FI) ÷ 2' },
  { label: 'Distância horizontal (terreno plano, Z = 90°)', formula: 'Dₕ = 100 × (FS − FI)' },
  { label: 'Taqueometria (terreno inclinado)', formula: 'Dₕ = 100 × (FS − FI) × sen²(Z)' },
  { label: 'Desnível (Nivelamento Simples)', formula: 'Δh = Ré − Vante' },
  { label: 'Altura do Instrumento & Cota B', formula: 'AI = Cota A + Ré   |   Cota B = AI − Vante' },
  { label: 'Nivelamento Composto (2+ lances)', formula: 'Cota B = Cota A + (Ré₁ + Ré₂) − (Vante₁ + Vante₂)' },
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

/** Tipo 1 — Leitura na Mira Falante (Verificação FM=(FS+FI)/2 ou D_H em Z = 90°). */
function genMiraReading() {
  const half = rndInt(12, 48) / 100; // 0,12..0,48 m
  const fm = rndInt(110, 290) / 100;
  const fs = Number((fm + half).toFixed(2));
  const fi = Number((fm - half).toFixed(2));
  const askDh = Math.random() < 0.5;

  let askLabel, askHtml, answer, tol, unit, title, prompt, steps, fsTxt, fmTxt, fiTxt, missing = null;
  if (askDh) {
    askLabel = 'Dₕ =';
    askHtml = 'D<sub>H</sub> =';
    answer = Number((100 * (fs - fi)).toFixed(2));
    tol = 0.1;
    unit = 'm';
    title = 'Leitura na Mira Falante (Z = 90°)';
    prompt = `Na visada horizontal (Z = 90°, K = 100), calcule a distância horizontal Dₕ = ? a partir dos fios estadimétricos.`;
    fsTxt = `FS = ${fmtBR(fs)} m`;
    fmTxt = `FM = ${fmtBR(fm)} m`;
    fiTxt = `FI = ${fmtBR(fi)} m`;
    steps = [
      `1) Intervalo estadimétrico: FS − FI = ${fmtBR(fs)} − ${fmtBR(fi)} = ${fmtBR(fs - fi)} m`,
      `2) Como Z = 90° (sen 90° = 1): Dₕ = 100 × ${fmtBR(fs - fi)} = ${fmtBR(answer, 1)} m`,
    ];
  } else {
    missing = pick(['fm', 'fi', 'fs']);
    title = 'Conferência dos Fios na Mira (FS, FM, FI)';
    unit = 'm';
    tol = 0.01;
    if (missing === 'fm') {
      askLabel = 'FM ='; answer = fm;
      prompt = 'Sabendo FS e FI lidos na Mira Falante, encontre o Fio Médio (FM = ?).';
      fsTxt = `FS = ${fmtBR(fs)} m`; fmTxt = 'FM = ?'; fiTxt = `FI = ${fmtBR(fi)} m`;
      steps = [`FM = (FS + FI) ÷ 2 = (${fmtBR(fs)} + ${fmtBR(fi)}) ÷ 2 = ${fmtBR(fm)} m`];
    } else if (missing === 'fi') {
      askLabel = 'FI ='; answer = fi;
      prompt = 'Sabendo FS e FM lidos na Mira Falante, encontre o Fio Inferior (FI = ?).';
      fsTxt = `FS = ${fmtBR(fs)} m`; fmTxt = `FM = ${fmtBR(fm)} m`; fiTxt = 'FI = ?';
      steps = [
        `Como FM = (FS + FI) ÷ 2, temos FI = 2·FM − FS`,
        `FI = 2 × ${fmtBR(fm)} − ${fmtBR(fs)} = ${fmtBR(fi)} m`,
      ];
    } else {
      askLabel = 'FS ='; answer = fs;
      prompt = 'Sabendo FM e FI lidos na Mira Falante, encontre o Fio Superior (FS = ?).';
      fsTxt = 'FS = ?'; fmTxt = `FM = ${fmtBR(fm)} m`; fiTxt = `FI = ${fmtBR(fi)} m`;
      steps = [
        `Como FM = (FS + FI) ÷ 2, temos FS = 2·FM − FI`,
        `FS = 2 × ${fmtBR(fm)} − ${fmtBR(fi)} = ${fmtBR(fs)} m`,
      ];
    }
  }

  const colFs = fsTxt.includes('?') ? '#dc2626' : '#1d4ed8';
  const colFm = fmTxt.includes('?') ? '#dc2626' : '#1d4ed8';
  const colFi = fiTxt.includes('?') ? '#dc2626' : '#1d4ed8';

  return {
    type: 'mira_reading',
    isChallenge: false,
    title,
    prompt,
    askLabel,
    askHtml: askHtml || askLabel,
    unit,
    answer,
    tol,
    isDecimal: true,
    meta: { fs, fm, fi, askDh, missing },
    steps,
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui ocular sobre Mira Falante">
      <circle cx="195" cy="132" r="102" fill="rgba(248,250,252,0.85)" stroke="#1e293b" stroke-width="3"/>
      ${drawMiniMira(178, 44, 176, 34)}
      <line x1="195" y1="36" x2="195" y2="228" stroke="#0f172a" stroke-width="1.3" stroke-dasharray="4 3"/>
      <line x1="120" y1="84" x2="270" y2="84" stroke="${colFs}" stroke-width="2.6"/>
      <line x1="98" y1="132" x2="292" y2="132" stroke="${colFm}" stroke-width="2.6"/>
      <line x1="120" y1="180" x2="270" y2="180" stroke="${colFi}" stroke-width="2.6"/>
      <line x1="270" y1="84" x2="324" y2="84" stroke="${colFs}" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="292" y1="132" x2="324" y2="132" stroke="${colFm}" stroke-width="1.5" stroke-dasharray="4 3"/>
      <line x1="270" y1="180" x2="324" y2="180" stroke="${colFi}" stroke-width="1.5" stroke-dasharray="4 3"/>
      <text x="332" y="89" fill="${colFs}" font-size="21" font-weight="700">${fsTxt}</text>
      <text x="332" y="137" fill="${colFm}" font-size="21" font-weight="700">${fmTxt}</text>
      <text x="332" y="185" fill="${colFi}" font-size="21" font-weight="700">${fiTxt}</text>
      ${askDh ? `<text x="332" y="228" fill="#dc2626" font-size="22" font-weight="700">Z = 90° · D<tspan dy="4" font-size="0.72em">H</tspan><tspan dy="-4"> = ?</tspan></text>` : `<text x="332" y="226" fill="#475569" font-size="16" font-weight="700">Ocular · K = 100</text>`}
    </svg>`,
  };
}

/** Tipo 2 — Taqueometria em Terreno Inclinado (D_H = 100·(FS−FI)·sen²(Z)). */
function genTaqueometria() {
  const half = rndInt(15, 45) / 100;
  const fm = rndInt(130, 260) / 100;
  const fs = Number((fm + half).toFixed(2));
  const fi = Number((fm - half).toFixed(2));
  const zDeg = Math.random() < 0.55 ? rndInt(96, 115) : rndInt(72, 84);
  const sinZ = Math.sin(zDeg * DEG);
  const dh = 100 * (fs - fi) * sinZ * sinZ;
  const lookingDown = zDeg > 90;

  const tX = 112, tY = lookingDown ? 86 : 182;
  const mX = 398, mBaseY = lookingDown ? 218 : 112;
  const mTopY = mBaseY - 76;
  const mMidY = mTopY + 38;

  return {
    type: 'taqueometria_dh',
    isChallenge: false,
    title: 'Taqueometria em Terreno Inclinado',
    prompt: `Com Z = ${zDeg}° (K = 100) e leituras FS = ${fmtBR(fs)} m, FM = ${fmtBR(fm)} m e FI = ${fmtBR(fi)} m na Mira, calcule a distância horizontal Dₕ = ?.`,
    askLabel: 'Dₕ =',
    askHtml: 'D<sub>H</sub> =',
    unit: 'm',
    answer: Number(dh.toFixed(2)),
    tol: 0.15,
    isDecimal: true,
    meta: { fs, fm, fi, zDeg },
    steps: [
      `1) Intervalo na mira: FS − FI = ${fmtBR(fs)} − ${fmtBR(fi)} = ${fmtBR(fs - fi)} m`,
      `2) sen(${zDeg}°) = ${sinZ.toFixed(4).replace('.', ',')}  ⇒  sen²(${zDeg}°) = ${(sinZ * sinZ).toFixed(4).replace('.', ',')}`,
      `3) Dₕ = 100 × ${fmtBR(fs - fi)} × ${(sinZ * sinZ).toFixed(4).replace('.', ',')} = ${fmtBR(dh)} m`,
    ],
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui taqueometria terreno inclinado">
      <path d="M 38 ${tY + 38} L 185 ${tY + 38} L 285 ${mBaseY} L 495 ${mBaseY}" fill="none" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${tX}" y1="${tY}" x2="${tX - 12}" y2="${tY + 38}" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="${tX}" y1="${tY}" x2="${tX + 12}" y2="${tY + 38}" stroke="#1e293b" stroke-width="2.2"/>
      <circle cx="${tX}" cy="${tY}" r="5.5" fill="#d97706" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="${tX}" y1="${tY}" x2="${tX}" y2="${tY - 46}" stroke="#0f172a" stroke-width="1.7" stroke-dasharray="4 3"/>
      <text x="${tX - 5}" y="${tY - 52}" fill="#0f172a" font-size="14" font-weight="700">Zênite</text>
      ${drawMiniMira(mX - 8, mTopY, 76, 16)}
      <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mMidY}" stroke="#1d4ed8" stroke-width="2.4" stroke-dasharray="6 4"/>
      <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mTopY + 14}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
      <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mBaseY - 14}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
      <path d="M ${tX} ${tY - 26} A 26 26 0 0 1 ${(tX + 26 * Math.sin(zDeg * DEG)).toFixed(1)} ${(tY - 26 * Math.cos(zDeg * DEG)).toFixed(1)}" fill="none" stroke="#1d4ed8" stroke-width="2.6"/>
      <text x="${tX + 30}" y="${tY - 12}" fill="#1d4ed8" font-size="18" font-weight="700">Z = ${zDeg}°</text>
      <line x1="${tX}" y1="242" x2="${mX}" y2="242" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="6 4"/>
      <line x1="${tX}" y1="234" x2="${tX}" y2="249" stroke="#dc2626" stroke-width="2"/>
      <line x1="${mX}" y1="234" x2="${mX}" y2="249" stroke="#dc2626" stroke-width="2"/>
      <text x="255" y="236" text-anchor="middle" fill="#dc2626" font-size="21" font-weight="700">D<tspan dy="4" font-size="0.72em">H</tspan><tspan dy="-4"> = ?</tspan></text>
      <text x="424" y="${mTopY + 14}" fill="#1d4ed8" font-size="16" font-weight="700">FS=${fmtBR(fs)}</text>
      <text x="424" y="${mMidY + 5}" fill="#0f172a" font-size="16" font-weight="700">FM=${fmtBR(fm)}</text>
      <text x="424" y="${mBaseY - 6}" fill="#1d4ed8" font-size="16" font-weight="700">FI=${fmtBR(fi)}</text>
    </svg>`,
  };
}

/** Tipo 3 — Nivelamento Geométrico Simples (Δh ou Cota B com Nível Óptico Z = 90°). */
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
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui nivelamento geométrico simples">
      <path d="M 48 ${yA} L 185 ${yA} L 350 ${yB} L 492 ${yB}" fill="none" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      ${drawMiniMira(102, yA - 122, 122, 16)}
      ${drawMiniMira(418, yB - 122, 122, 16)}
      <line x1="118" y1="${sightY}" x2="418" y2="${sightY}" stroke="#1d4ed8" stroke-width="2.4" stroke-dasharray="7 4"/>
      <rect x="252" y="${sightY - 8}" width="32" height="16" rx="3" fill="#0f766e" stroke="#0f172a" stroke-width="1.8"/>
      <line x1="268" y1="${sightY + 8}" x2="255" y2="${(yA + yB) / 2}" stroke="#1e293b" stroke-width="2"/>
      <line x1="268" y1="${sightY + 8}" x2="281" y2="${(yA + yB) / 2}" stroke="#1e293b" stroke-width="2"/>
      <text x="268" y="${sightY - 16}" text-anchor="middle" fill="#0f766e" font-size="15" font-weight="700">Nível (Z = 90°)</text>
      <circle cx="110" cy="${yA}" r="4.5" fill="#2563eb"/>
      <circle cx="426" cy="${yB}" r="4.5" fill="#ea580c"/>
      <text x="110" y="${yA + 22}" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">A (${fmtBR(cotaA)} m)</text>
      <text x="426" y="${yB + 22}" text-anchor="middle" fill="#dc2626" font-size="17" font-weight="700">${askCota ? 'B (Cota = ?)' : 'Estaca B'}</text>
      <text x="148" y="${sightY - 10}" fill="#1d4ed8" font-size="18" font-weight="700">Ré = ${fmtBR(re)} m</text>
      <text x="316" y="${sightY - 10}" fill="#1d4ed8" font-size="18" font-weight="700">Vante = ${fmtBR(vante)} m</text>
      ${!askCota ? `<text x="268" y="246" text-anchor="middle" fill="#dc2626" font-size="22" font-weight="700">Δh (A → B) = ?</text>` : ''}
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
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui nivelamento geométrico composto 2 lances">
      <path d="M 34 218 L 128 218 L 210 174 L 315 174 L 395 128 L 498 128" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>
      ${drawMiniMira(66, 134, 84, 13)}
      ${drawMiniMira(258, 90, 84, 13)}
      ${drawMiniMira(444, 44, 84, 13)}
      <line x1="79" y1="152" x2="258" y2="152" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="6 4"/>
      <line x1="271" y1="106" x2="444" y2="106" stroke="#0f766e" stroke-width="2.2" stroke-dasharray="6 4"/>
      <rect x="155" y="146" width="24" height="12" rx="2.5" fill="#0f766e" stroke="#0f172a" stroke-width="1.5"/>
      <rect x="344" y="100" width="24" height="12" rx="2.5" fill="#0f766e" stroke="#0f172a" stroke-width="1.5"/>
      <text x="167" y="140" text-anchor="middle" fill="#475569" font-size="13" font-weight="700">E₁</text>
      <text x="356" y="94" text-anchor="middle" fill="#475569" font-size="13" font-weight="700">E₂</text>
      <text x="90" y="145" fill="#1d4ed8" font-size="14.5" font-weight="700">Ré₁=${fmtBR(re1)}</text>
      <text x="184" y="168" fill="#1d4ed8" font-size="14.5" font-weight="700">V₁=${fmtBR(va1)}</text>
      <text x="278" y="99" fill="#0f766e" font-size="14.5" font-weight="700">Ré₂=${fmtBR(re2)}</text>
      <text x="372" y="122" fill="#0f766e" font-size="14.5" font-weight="700">V₂=${fmtBR(va2)}</text>
      <circle cx="72" cy="218" r="4" fill="#2563eb"/>
      <circle cx="264" cy="174" r="4" fill="#64748b"/>
      <circle cx="450" cy="128" r="4.2" fill="#dc2626"/>
      <text x="72" y="238" text-anchor="middle" fill="#1d4ed8" font-size="15" font-weight="700">A (${fmtBR(cotaA)}m)</text>
      <text x="264" y="196" text-anchor="middle" fill="#475569" font-size="15" font-weight="700">M₁ (mudança)</text>
      <text x="450" y="150" text-anchor="middle" fill="#dc2626" font-size="17" font-weight="700">B (Cota = ?)</text>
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
  { type: 'mira_reading', fn: genMiraReading },
  { type: 'taqueometria_dh', fn: genTaqueometria },
  { type: 'nivelamento_simples', fn: genNivelamentoSimples },
  { type: 'nivelamento_composto', fn: genNivelamentoComposto },
  { type: 'farol_exercise', fn: generateLighthouseExercise },
];

let lastType = null;
let exCounter = 0;

export function generateAltimetryExercise(forceType = null, excludeType = null) {
  const forced = forceType && forceType !== excludeType ? GENERATORS.find((g) => g.type === forceType) : null;
  const pool = forced ? [forced] : GENERATORS.filter((g) => g.type !== lastType && g.type !== excludeType);
  const chosen = pick(pool.length ? pool : GENERATORS);
  lastType = chosen.type;
  exCounter += 1;
  return { ...chosen.fn(), number: exCounter };
}
