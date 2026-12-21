import { buildMiraReadingSvg } from './altimetryMiraSvg.js';
import { genTacheoQuotaUp, genTacheoQuotaFlat, genTacheoQuotaDown } from './altimetryTacheoQuotaReview.js';

/**
 * AltimetryDrillGenerator — Gerador procedural 100% aleatório para a Revisão de Altimetria
 * (`altimetria-revisao.html`): 5 treinos rápidos de fundamentos + 2 Desafios (liberados após
 * 10 acertos), com `excludeType` para o botão "Pular exercício →" sempre trocar o estilo.
 */

const rndInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const fmtBR = (n, dec = 2) => Number(n).toFixed(dec).replace('.', ',');

function rndMiraReading(minCm = 45, maxCm = 325, stepMm = 5) {
  const steps = Math.floor(((maxCm - minCm) * 10) / stepMm);
  const mm = minCm * 10 + rndInt(0, steps) * stepMm;
  return Number((mm / 1000).toFixed(3));
}

// 1) Leitura Visual na Mira Falante (padrão "E")
function genMiraReading() {
  const readingM = rndMiraReading(55, 315, 5);
  return {
    type: 'mira_reading', helpTab: 0, title: 'Leitura Visual na Mira Falante',
    prompt: 'Observe o fio médio (FM) sobre a Mira Falante padrão "E" e digite a leitura em metros.',
    unit: 'm', answer: readingM, tol: 0.005, decs: 3, instantSvg: true,
    svg: buildMiraReadingSvg({ readingM, showStadia: false }),
  };
}

// 2) Sobe ou Desce? (Ré vs. Vante — croqui neutro sem spoiler + revelação pós-resposta)
function genSlopeDirection() {
  const mode = pick(['up', 'down', 'up', 'down', 'flat']);
  let re = rndMiraReading(80, 260, 10);
  let vante = re;
  if (mode === 'up') vante = Number(Math.max(0.35, re - rndInt(15, 95) / 100).toFixed(2));
  else if (mode === 'down') vante = Number(Math.min(3.45, re + rndInt(15, 95) / 100).toFixed(2));

  const reH = 44 + Math.min(110, re * 36);
  const vaH = 44 + Math.min(110, vante * 36);
  const gA = 46 + reH, gB = 46 + vaH;
  const gAt = (x) => (x <= 180 ? gA : x >= 360 ? gB : gA + (gB - gA) * ((x - 180) / 180));
  const yN = 166; // Altura neutra idêntica nas duas miras antes de responder (zero spoiler)

  const headerAndLevel = (yL, yC, yR) => `
    <line x1="48" y1="46" x2="492" y2="46" stroke="#dc2626" stroke-width="2" stroke-dasharray="7 5"/>
    <text x="270" y="34" text-anchor="middle" fill="#dc2626" font-size="14" font-weight="700">Plano Horizontal (Nível Óptico · Z = 90°)</text>
    <line x1="270" y1="50" x2="254" y2="${yL.toFixed(1)}" stroke="#334155" stroke-width="2.1"/>
    <line x1="270" y1="50" x2="270" y2="${yC.toFixed(1)}" stroke="#64748b" stroke-width="1.6"/>
    <line x1="270" y1="50" x2="286" y2="${yR.toFixed(1)}" stroke="#334155" stroke-width="2.1"/>
    <rect x="258" y="40" width="24" height="11" rx="2.5" fill="#0f766e" stroke="#1e293b" stroke-width="1.6"/>`;

  const neutralSvg = `<svg viewBox="0 0 540 265" aria-label="Comparação neutra entre Ré e Vante">
    ${headerAndLevel(yN, yN, yN)}
    <path d="M 54 ${yN} L 314 ${yN}" fill="none" stroke="#475569" stroke-width="2.6" stroke-linecap="round"/>
    <rect x="318" y="${yN - 16}" width="170" height="36" rx="8" fill="rgba(226,232,240,0.68)" stroke="#94a3b8" stroke-width="1.6" stroke-dasharray="6 4"/>
    <text x="366" y="${yN + 6}" text-anchor="middle" fill="#64748b" font-size="15" font-weight="800">Solo ?</text>
    <rect x="116" y="46" width="10" height="${yN - 46}" fill="#fffdf9" stroke="#1d4ed8" stroke-width="2"/>
    <rect x="414" y="46" width="10" height="${yN - 46}" fill="#fffdf9" stroke="#ea580c" stroke-width="2"/>
    <circle cx="121" cy="${yN}" r="4.5" fill="#1d4ed8"/>
    <circle cx="419" cy="${yN}" r="4.5" fill="#ea580c"/>
    <text x="121" y="${yN + 24}" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">Ponto A</text>
    <text x="419" y="${yN + 24}" text-anchor="middle" fill="#ea580c" font-size="16" font-weight="700">Ponto B (?)</text>
    <text x="136" y="${46 + (yN - 46) * 0.5}" fill="#1d4ed8" font-size="20" font-weight="700">Ré = ${fmtBR(re, 2)} m</text>
    <text x="404" y="${46 + (yN - 46) * 0.5}" text-anchor="end" fill="#ea580c" font-size="20" font-weight="700">Vante = ${fmtBR(vante, 2)} m</text>
  </svg>`;

  const dirTag = mode === 'up' ? '↗ Subiu' : mode === 'down' ? '↘ Desceu' : '→ Igual';
  const revealSvg = `<svg viewBox="0 0 540 265" aria-label="Perfil real revelado entre Ponto A e Ponto B">
    ${headerAndLevel(gAt(254), gAt(270), gAt(286))}
    <path d="M 54 ${gA.toFixed(1)} L 180 ${gA.toFixed(1)} L 360 ${gB.toFixed(1)} L 486 ${gB.toFixed(1)}" fill="none" stroke="#475569" stroke-width="2.8" stroke-linecap="round"/>
    <rect x="116" y="46" width="10" height="${(gA - 46).toFixed(1)}" fill="#fffdf9" stroke="#1d4ed8" stroke-width="2"/>
    <rect x="414" y="46" width="10" height="${(gB - 46).toFixed(1)}" fill="#fffdf9" stroke="#ea580c" stroke-width="2"/>
    <line x1="121" y1="${gA.toFixed(1)}" x2="462" y2="${gA.toFixed(1)}" stroke="#94a3b8" stroke-width="1.4" stroke-dasharray="5 4"/>
    <line x1="454" y1="${gA.toFixed(1)}" x2="454" y2="${gB.toFixed(1)}" stroke="#dc2626" stroke-width="2.2"/>
    <text x="462" y="${((gA + gB) * 0.5 + 5).toFixed(1)}" fill="#dc2626" font-size="14" font-weight="800">${dirTag}</text>
    <circle cx="121" cy="${gA.toFixed(1)}" r="4.5" fill="#1d4ed8"/>
    <circle cx="419" cy="${gB.toFixed(1)}" r="4.5" fill="#ea580c"/>
    <text x="121" y="${(gA + 22).toFixed(1)}" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">Ponto A</text>
    <text x="419" y="${(gB + 22).toFixed(1)}" text-anchor="middle" fill="#ea580c" font-size="16" font-weight="700">Ponto B</text>
    <text x="136" y="${(46 + (gA - 46) * 0.5).toFixed(1)}" fill="#1d4ed8" font-size="20" font-weight="700">Ré = ${fmtBR(re, 2)} m</text>
    <text x="404" y="${(46 + (gB - 46) * 0.5).toFixed(1)}" text-anchor="end" fill="#ea580c" font-size="20" font-weight="700">Vante = ${fmtBR(vante, 2)} m</text>
  </svg>`;

  return {
    type: 'slope_direction', helpTab: 1, inputMode: 'choice', title: 'Sobe ou Desce? (Ré vs. Vante)',
    prompt: 'Comparando as leituras de Ré (A) e Vante (B) com o Nível Óptico, o terreno de A para B:',
    answerChoice: mode,
    choices: [
      { value: 'up',   label: '↗ Subiu (Aclive)' },
      { value: 'down', label: '↘ Desceu (Declive)' },
      { value: 'flat', label: '→ Mesmo nível' },
    ],
    explainOk: mode === 'up'
      ? `Ré (${fmtBR(re, 2)} m) > Vante (${fmtBR(vante, 2)} m) → leitura menor em B significa terreno mais ALTO!`
      : mode === 'down'
        ? `Ré (${fmtBR(re, 2)} m) < Vante (${fmtBR(vante, 2)} m) → leitura maior em B significa terreno mais BAIXO!`
        : `Ré (${fmtBR(re, 2)} m) = Vante (${fmtBR(vante, 2)} m) → pontos A e B estão exatamente no mesmo nível!`,
    svg: neutralSvg,
    revealSvg,
  };
}

// 3) Ocular — Fios da Mira (FS, FM, FI)
function genStadiaCheck() {
  const halfCm = rndInt(12, 46);
  const fmCm = rndInt(80 + halfCm, 290 - halfCm);
  const fs = Number(((fmCm + halfCm) / 100).toFixed(2));
  const fm = Number((fmCm / 100).toFixed(2));
  const fi = Number(((fmCm - halfCm) / 100).toFixed(2));
  const ask = pick(['FM', 'FS', 'FI']);
  const ans = ask === 'FM' ? fm : ask === 'FS' ? fs : fi;

  return {
    type: 'stadia_check', helpTab: 2, title: `Ocular — Fios da Mira (${ask})`,
    prompt: `Na ocular da luneta (K = 100), use FM = (FS + FI) ÷ 2 para encontrar o fio faltante ${ask} = ? em metros.`,
    askHtml: `${ask} =`, unit: 'm', answer: ans, tol: 0.01, decs: 2,
    svg: `<svg viewBox="0 0 540 265" aria-label="Ocular da luneta com fios FS, FM e FI">
      <circle cx="195" cy="132" r="96" fill="rgba(226,232,240,0.45)" stroke="#1e293b" stroke-width="2.6"/>
      <rect x="172" y="42" width="46" height="180" rx="2" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
      <line x1="195" y1="36" x2="195" y2="228" stroke="#64748b" stroke-width="1.2"/>
      <line x1="126" y1="84" x2="264" y2="84" stroke="#1d4ed8" stroke-width="2.4"/>
      <line x1="106" y1="132" x2="284" y2="132" stroke="#dc2626" stroke-width="2.8"/>
      <line x1="126" y1="180" x2="264" y2="180" stroke="#b45309" stroke-width="2.4"/>
      <text x="195" y="248" text-anchor="middle" fill="#475569" font-size="14" font-weight="700">Ocular · K = 100</text>
      <text x="314" y="90" fill="${ask === 'FS' ? '#dc2626' : '#1d4ed8'}" font-size="22" font-weight="700">FS = ${ask === 'FS' ? '?' : `${fmtBR(fs, 2)} m`}</text>
      <text x="314" y="139" fill="#dc2626" font-size="23" font-weight="700">FM = ${ask === 'FM' ? '?' : `${fmtBR(fm, 2)} m`}</text>
      <text x="314" y="186" fill="${ask === 'FI' ? '#dc2626' : '#b45309'}" font-size="22" font-weight="700">FI = ${ask === 'FI' ? '?' : `${fmtBR(fi, 2)} m`}</text>
    </svg>`,
  };
}

// 4b) Taqueometria em Terreno Inclinado (Dₕ = 100 · (FS − FI) · sen²(Z)) com Ver em 3D
function genTacheoInclined() {
  const half = rndInt(18, 42) / 100;
  const fm = rndInt(140, 260) / 100;
  const fs = Number((fm + half).toFixed(2));
  const fi = Number((fm - half).toFixed(2));
  const isUp = Math.random() < 0.5;
  const zDeg = isUp ? rndInt(74, 84) : rndInt(96, 108);
  const sinZ = Math.sin((zDeg * Math.PI) / 180);
  const dh = Number((100 * (fs - fi) * sinZ * sinZ).toFixed(2));
  const tX = 96, tY = isUp ? 168 : 96, mX = 406;
  const mBaseY = isUp ? 124 : 210, mTopY = mBaseY - 78, mMidY = mBaseY - 39;

  return {
    type: 'tacheo_inclined', helpTab: 3, has3dViewer: true,
    title: 'Taqueometria em Terreno Inclinado',
    prompt: `Com Z = ${zDeg}° (K = 100) e leituras FS = ${fmtBR(fs, 2)} m, FM = ${fmtBR(fm, 2)} m e FI = ${fmtBR(fi, 2)} m, calcule Dₕ = ? em metros.`,
    askHtml: 'D<sub>H</sub> =', unit: 'm', answer: dh, tol: 0.15, decs: 2,
    meta: { fs, fm, fi, zDeg, dh },
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui taqueometria em terreno inclinado">
      <path d="M 38 ${tY + 38} L 185 ${tY + 38} L 285 ${mBaseY} L 495 ${mBaseY}" fill="none" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${tX}" y1="${tY}" x2="${tX - 12}" y2="${tY + 38}" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="${tX}" y1="${tY}" x2="${tX + 12}" y2="${tY + 38}" stroke="#1e293b" stroke-width="2.2"/>
      <circle cx="${tX}" cy="${tY}" r="5.5" fill="#d97706" stroke="#0f172a" stroke-width="1.6"/>
      <line x1="${tX}" y1="${tY}" x2="${tX}" y2="${tY - 44}" stroke="#0f172a" stroke-width="1.7" stroke-dasharray="4 3"/>
      <text x="${tX}" y="${tY - 50}" text-anchor="middle" fill="#0f172a" font-size="13.5" font-weight="700">Zênite (0°)</text>
      <rect x="${mX - 8}" y="${mTopY}" width="16" height="78" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
      <line x1="${mX - 8}" y1="${mTopY + 26}" x2="${mX + 8}" y2="${mTopY + 26}" stroke="#dc2626" stroke-width="3"/>
      <line x1="${mX - 8}" y1="${mTopY + 52}" x2="${mX + 8}" y2="${mTopY + 52}" stroke="#dc2626" stroke-width="3"/>
      <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mMidY}" stroke="#1d4ed8" stroke-width="2.4" stroke-dasharray="6 4"/>
      <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mTopY + 12}" stroke="#64748b" stroke-width="1.3" stroke-dasharray="3 3"/>
      <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mBaseY - 12}" stroke="#64748b" stroke-width="1.3" stroke-dasharray="3 3"/>
      <text x="${tX + 30}" y="${tY - 10}" fill="#1d4ed8" font-size="17" font-weight="700">Z = ${zDeg}°</text>
      <line x1="${tX}" y1="242" x2="${mX - 8}" y2="242" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="6 4"/>
      <line x1="${tX}" y1="234" x2="${tX}" y2="249" stroke="#dc2626" stroke-width="2"/>
      <line x1="${mX - 8}" y1="234" x2="${mX - 8}" y2="249" stroke="#dc2626" stroke-width="2"/>
      <text x="248" y="236" text-anchor="middle" fill="#dc2626" font-size="21" font-weight="700">D<tspan dy="4" font-size="0.72em">H</tspan><tspan dy="-4"> = ?</tspan></text>
      <text x="424" y="${mTopY + 14}" fill="#1d4ed8" font-size="16" font-weight="700">FS=${fmtBR(fs, 2)}</text>
      <text x="424" y="${mMidY + 5}" fill="#0f172a" font-size="16" font-weight="700">FM=${fmtBR(fm, 2)}</text>
      <text x="424" y="${mBaseY - 6}" fill="#b45309" font-size="16" font-weight="700">FI=${fmtBR(fi, 2)}</text>
    </svg>`,
  };
}

// 4) Distância Rápida (K = 100, Z = 90°)
function genStadiaDist() {
  const diffCm = rndInt(14, 68);
  const fiCm = rndInt(55, 220);
  const fs = Number(((fiCm + diffCm) / 100).toFixed(3));
  const fi = Number((fiCm / 100).toFixed(3));
  const dh = Number((100 * (fs - fi)).toFixed(1));

  return {
    type: 'stadia_dist', helpTab: 3, title: 'Distância Rápida (K = 100)',
    prompt: 'Com a luneta perfeitamente nivelada (Z = 90°), calcule a distância horizontal Dₕ = ? até a mira.',
    unit: 'm', answer: dh, tol: 0.1, decs: 1,
    svg: `<svg viewBox="0 0 540 265" aria-label="Distância estadimétrica rápida">
      <line x1="42" y1="232" x2="476" y2="232" stroke="#475569" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="88" y1="146" x2="412" y2="54" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="6 4"/>
      <line x1="88" y1="146" x2="412" y2="146" stroke="#dc2626" stroke-width="2.6"/>
      <line x1="88" y1="146" x2="412" y2="222" stroke="#b45309" stroke-width="2" stroke-dasharray="6 4"/>
      <line x1="88" y1="146" x2="72" y2="232" stroke="#334155" stroke-width="2.2"/>
      <line x1="88" y1="146" x2="88" y2="232" stroke="#64748b" stroke-width="1.5"/>
      <line x1="88" y1="146" x2="104" y2="232" stroke="#334155" stroke-width="2.2"/>
      <rect x="78" y="139" width="20" height="12" rx="2" fill="#0f766e" stroke="#1e293b" stroke-width="1.6"/>
      <rect x="412" y="34" width="16" height="198" fill="#fffdf9" stroke="#1e293b" stroke-width="2.2"/>
      <text x="245" y="136" text-anchor="middle" fill="#dc2626" font-size="22" font-weight="700">D<tspan dy="4" font-size="0.72em">H</tspan><tspan dy="-4"> = ?  (Z = 90° · K = 100)</tspan></text>
      <text x="436" y="60" fill="#1d4ed8" font-size="20" font-weight="700">FS = ${fmtBR(fs, 3)} m</text>
      <text x="436" y="226" fill="#b45309" font-size="20" font-weight="700">FI = ${fmtBR(fi, 3)} m</text>
    </svg>`,
  };
}

// 5) Declividade (i%) e Rampas
function genGradePercent() {
  const askPercent = Math.random() < 0.55;
  const dh = pick([20, 25, 40, 50, 60, 80, 100]);
  const iPct = pick([2, 4, 5, 6, 8, 10, 12, 15]);
  const deltaH = Number(((iPct / 100) * dh).toFixed(2));

  return {
    type: 'grade_percent', helpTab: 4, title: askPercent ? 'Declividade da Rampa (i%)' : 'Desnível pela Declividade (i%)',
    prompt: askPercent
      ? `Uma rampa vence um desnível de ${fmtBR(deltaH, 2)} m em ${dh} m horizontais. Calcule a declividade i = ? %.`
      : `Uma rampa com declividade de ${iPct}% tem ${dh} m de projeção horizontal. Calcule o desnível Δh = ? m.`,
    unit: askPercent ? '%' : 'm', answer: askPercent ? iPct : deltaH, tol: 0.05, decs: 2,
    svg: `<svg viewBox="0 0 540 265" aria-label="Triângulo de rampa e declividade">
      <polygon points="96,214 434,214 434,76" fill="rgba(109,40,217,0.11)" stroke="#1e293b" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M 416 214 L 416 196 L 434 196" fill="none" stroke="#475569" stroke-width="1.8"/>
      <text x="265" y="242" text-anchor="middle" fill="#1d4ed8" font-size="21" font-weight="700">D<tspan dy="4" font-size="0.72em">H</tspan><tspan dy="-4"> = ${dh} m</tspan></text>
      <text x="446" y="152" fill="${askPercent ? '#1e293b' : '#dc2626'}" font-size="21" font-weight="700">Δh = ${askPercent ? `${fmtBR(deltaH, 2)} m` : '?'}</text>
      <text x="228" y="128" text-anchor="middle" fill="${askPercent ? '#dc2626' : '#6d28d9'}" font-size="22" font-weight="700">i = ${askPercent ? '?' : `${iPct}%`}</text>
    </svg>`,
  };
}

// 6) DESAFIO A — Leitura na Mira + Desnível (Δh = Ré − Vante)
function genChallengeMiraDh() {
  const miraIsRe = Math.random() < 0.5;
  const miraVal = rndMiraReading(65, 295, 10);
  const otherVal = rndMiraReading(65, 295, 10);
  const re = miraIsRe ? miraVal : otherVal;
  const vante = miraIsRe ? otherVal : miraVal;
  const dh = Number((re - vante).toFixed(3));

  return {
    type: 'challenge_mira_dh', helpTab: 5, isChallenge: true, instantSvg: true,
    title: 'Mira Falante + Desnível (Δh)',
    prompt: `Leia ${miraIsRe ? 'a Ré' : 'a Vante'} na ocular da mira abaixo e calcule Δh = Ré − Vante (com o sinal!).`,
    unit: 'm', answer: dh, tol: 0.01, decs: 2,
    helpMeta: { mode: 'mira_dh', miraIsRe, otherVal },
    svg: buildMiraReadingSvg({
      readingM: miraVal,
      showStadia: false,
      sideNote: {
        kicker: miraIsRe ? 'MIRA NA RÉ (PONTO A)' : 'MIRA NA VANTE (PONTO B)',
        line1: miraIsRe ? `Vante = ${fmtBR(vante, 3)} m` : `Ré = ${fmtBR(re, 3)} m`,
        line2: 'Δh = Ré − Vante = ?',
      },
    }),
  };
}

// 7) DESAFIO B — Rampa & Transporte de Cota
function genChallengeGradeCota() {
  const cotaA = rndInt(80, 220);
  const dh = pick([25, 40, 50, 60, 80, 100]);
  const iPct = pick([3, 4, 5, 6, 8, 10, 12]);
  const isUp = Math.random() < 0.5;
  const delta = Number(((iPct / 100) * dh).toFixed(2));
  const cotaB = Number((isUp ? cotaA + delta : cotaA - delta).toFixed(2));
  const yA = isUp ? 196 : 96, yB = isUp ? 96 : 196;

  return {
    type: 'challenge_grade_cota', helpTab: 5, isChallenge: true,
    title: 'Rampa & Transporte de Cota',
    prompt: `Partindo de A (Cota ${fmtBR(cotaA, 2)} m), uma rampa de ${iPct}% ${isUp ? 'SOBE (aclive)' : 'DESCE (declive)'} por Dₕ = ${dh} m. Calcule a Cota B.`,
    unit: 'm', answer: cotaB, tol: 0.05, decs: 2,
    helpMeta: { mode: 'grade_cota', cotaA, dh, iPct, isUp },
    svg: `<svg viewBox="0 0 540 265" aria-label="Rampa e transporte de cota">
      <line x1="88" y1="${yA}" x2="438" y2="${yA}" stroke="#94a3b8" stroke-width="1.8" stroke-dasharray="6 4"/>
      <line x1="88" y1="${yA}" x2="438" y2="${yB}" stroke="#6d28d9" stroke-width="3.2" stroke-linecap="round"/>
      <line x1="438" y1="${yA}" x2="438" y2="${yB}" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 4"/>
      <circle cx="88" cy="${yA}" r="5" fill="#1d4ed8"/><circle cx="438" cy="${yB}" r="5" fill="#dc2626"/>
      <text x="88" y="${yA + 26}" text-anchor="middle" fill="#1d4ed8" font-size="18" font-weight="700">A = ${fmtBR(cotaA, 2)} m</text>
      <text x="438" y="${isUp ? yB - 14 : yB + 26}" text-anchor="middle" fill="#dc2626" font-size="19" font-weight="700">Cota B = ?</text>
      <text x="263" y="${yA + (isUp ? 22 : -10)}" text-anchor="middle" fill="#475569" font-size="18" font-weight="700">D<tspan dy="3" font-size="0.72em">H</tspan><tspan dy="-3"> = ${dh} m</tspan></text>
      <text x="263" y="${(yA + yB) / 2 - 12}" text-anchor="middle" fill="#6d28d9" font-size="20" font-weight="700">i = ${iPct}% (${isUp ? '↗ sobe' : '↘ desce'})</text>
    </svg>`,
  };
}

const GENERATORS = [
  { type: 'mira_reading', fn: genMiraReading },
  { type: 'slope_direction', fn: genSlopeDirection },
  { type: 'stadia_check', fn: genStadiaCheck },
  { type: 'stadia_dist', fn: genStadiaDist },
  { type: 'tacheo_inclined', fn: genTacheoInclined },
  { type: 'tacheo_cota_up', fn: genTacheoQuotaUp },
  { type: 'tacheo_cota_flat', fn: genTacheoQuotaFlat },
  { type: 'tacheo_cota_down', fn: genTacheoQuotaDown },
  { type: 'grade_percent', fn: genGradePercent },
  { type: 'challenge_mira_dh', isChallenge: true, fn: genChallengeMiraDh },
  { type: 'challenge_grade_cota', isChallenge: true, fn: genChallengeGradeCota },
];

let lastType = null;
let drillCounter = 0;

export function generateAltimetryDrill({ allowChallenge = false, forceType = null, excludeType = null } = {}) {
  const blocked = (t) => t === lastType || (excludeType && t === excludeType);
  let chosen = forceType && forceType !== excludeType ? GENERATORS.find((g) => g.type === forceType) : null;
  const chalPool = GENERATORS.filter((g) => g.isChallenge && !blocked(g.type));
  if (!chosen && allowChallenge && chalPool.length > 0 && Math.random() < 0.25) {
    chosen = pick(chalPool);
  } else if (!chosen) {
    const pool = GENERATORS.filter((g) => !g.isChallenge);
    const cands = pool.length > 1 ? pool.filter((g) => !blocked(g.type)) : pool;
    chosen = pick(cands.length ? cands : pool);
  }
  lastType = chosen.type;
  drillCounter += 1;
  return { isChallenge: false, inputMode: 'numeric', instantSvg: false, ...chosen.fn(), number: drillCounter };
}
