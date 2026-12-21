/**
 * AltimetryTacheoQuotaReview — 3 variações de Transporte de Cota por Taqueometria para a
 * Revisão de Altimetria (`altimetria-revisao.html`):
 *  1) Visada Ascendente (Aclive, Z < 90°)
 *  2) Visada Horizontal (Mesmo Nível, Z = 90°, Δh = 0)
 *  3) Visada Descendente (Declive, Z > 90°)
 * Inclui croqui SVG 2D consistente, diagnóstico de erros comuns e passos coloridos de ajuda.
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
const fmtBR = (n, d = 2) => Number(n).toFixed(d).replace('.', ',');

function buildQuotaSvg(m) {
  const { mode, cotaA, hi, fs, fm, fi, zDeg } = m;
  const tX = 112, mX = 412;
  const stG = mode === 'up' ? 204 : mode === 'down' ? 114 : 178;
  const eyeY = stG - 34;
  const mBaseY = mode === 'up' ? 142 : mode === 'down' ? 214 : (fm > hi ? 196 : 162);
  const mTopY = mBaseY - 76, mMidY = mode === 'flat' ? eyeY : mBaseY - 38;
  const isFlat = mode === 'flat';

  return `<svg viewBox="0 0 540 265" aria-label="Croqui 2D Transporte de Cota por Taqueometria">
    <!-- Terreno: platô da estação + rampa + platô da mira -->
    <path d="M 28 ${stG} L 182 ${stG} L 316 ${mBaseY} L 512 ${mBaseY}" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>
    <!-- Tripé plantado exatamente no platô stG + cota hᵢ -->
    <line x1="${tX}" y1="${eyeY}" x2="${tX - 11}" y2="${stG}" stroke="#1e293b" stroke-width="2"/>
    <line x1="${tX}" y1="${eyeY}" x2="${tX}" y2="${stG}" stroke="#475569" stroke-width="1.5"/>
    <line x1="${tX}" y1="${eyeY}" x2="${tX + 11}" y2="${stG}" stroke="#1e293b" stroke-width="2"/>
    <circle cx="${tX}" cy="${eyeY}" r="5" fill="#d97706" stroke="#0f172a" stroke-width="1.5"/>
    <line x1="${tX - 20}" y1="${eyeY}" x2="${tX - 20}" y2="${stG}" stroke="#b45309" stroke-width="1.5"/>
    <line x1="${tX - 24}" y1="${eyeY}" x2="${tX - 16}" y2="${eyeY}" stroke="#b45309" stroke-width="1.5"/>
    <line x1="${tX - 24}" y1="${stG}" x2="${tX - 16}" y2="${stG}" stroke="#b45309" stroke-width="1.5"/>
    <text x="${tX - 26}" y="${((eyeY + stG) / 2 + 4).toFixed(1)}" text-anchor="end" fill="#b45309" font-size="13.5" font-weight="800">hᵢ=${fmtBR(hi)}</text>
    <!-- Pílula verde Cota A sob o tripé -->
    <rect x="${tX - 68}" y="${stG + 7}" width="136" height="21" rx="5" fill="rgba(236,253,245,0.95)" stroke="#059669" stroke-width="1.4"/>
    <text x="${tX}" y="${stG + 21}" text-anchor="middle" fill="#047857" font-size="13" font-weight="800">Cota A = ${fmtBR(cotaA)} m</text>
    <!-- Zênite (0°) -->
    <line x1="${tX}" y1="${eyeY}" x2="${tX}" y2="${Math.max(18, eyeY - 44)}" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="4 3"/>
    <text x="${tX}" y="${Math.max(14, eyeY - 49)}" text-anchor="middle" fill="#1d4ed8" font-size="12.5" font-weight="800">Zênite (0°)</text>
    <!-- Mira Falante na direita -->
    <rect x="${mX - 8}" y="${mTopY}" width="16" height="76" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
    <line x1="${mX - 8}" y1="${mTopY + 24}" x2="${mX + 8}" y2="${mTopY + 24}" stroke="#dc2626" stroke-width="2.8"/>
    <line x1="${mX - 8}" y1="${mTopY + 50}" x2="${mX + 8}" y2="${mTopY + 50}" stroke="#dc2626" stroke-width="2.8"/>
    <!-- Feixe óptico + linha horizontal Dₕ -->
    ${isFlat
      ? `<line x1="${tX}" y1="${eyeY}" x2="${mX - 8}" y2="${eyeY}" stroke="#2e7d5b" stroke-width="2.6"/>
         <line x1="${tX}" y1="${eyeY}" x2="${mX - 8}" y2="${mTopY + 12}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
         <line x1="${tX}" y1="${eyeY}" x2="${mX - 8}" y2="${mBaseY - 12}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
         <text x="258" y="${eyeY - 10}" text-anchor="middle" fill="#047857" font-size="15" font-weight="800">Z = 90° (Δh = 0)</text>
         <text x="258" y="${eyeY + 18}" text-anchor="middle" fill="#dc2626" font-size="15" font-weight="800">D<tspan dy="3" font-size="0.72em">H</tspan></text>`
      : `<polygon points="${tX},${eyeY} ${mX - 8},${eyeY} ${mX - 8},${mMidY}" fill="rgba(46,125,91,0.13)"/>
         <line x1="${tX}" y1="${eyeY}" x2="${mX - 8}" y2="${eyeY}" stroke="#dc2626" stroke-width="2" stroke-dasharray="6 4"/>
         <line x1="${tX}" y1="${eyeY}" x2="${mX - 8}" y2="${mMidY}" stroke="#1d4ed8" stroke-width="2.4"/>
         <line x1="${tX}" y1="${eyeY}" x2="${mX - 8}" y2="${mTopY + 12}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
         <line x1="${tX}" y1="${eyeY}" x2="${mX - 8}" y2="${mBaseY - 12}" stroke="#64748b" stroke-width="1.2" stroke-dasharray="3 3"/>
         <line x1="${mX - 8}" y1="${eyeY}" x2="${mX - 8}" y2="${mMidY}" stroke="#d97706" stroke-width="2.4"/>
         <text x="${tX + 34}" y="${mode === 'up' ? eyeY - 12 : eyeY + 18}" fill="#1d4ed8" font-size="15.5" font-weight="800">Z = ${zDeg}°</text>
         <text x="260" y="${eyeY + (mode === 'up' ? 17 : -8)}" text-anchor="middle" fill="#dc2626" font-size="15.5" font-weight="800">D<tspan dy="3" font-size="0.72em">H</tspan></text>
         <text x="${mX - 18}" y="${((eyeY + mMidY) / 2 + 4).toFixed(1)}" text-anchor="end" fill="#b45309" font-size="14" font-weight="800">Δh</text>`}
    <!-- Leituras FS/FM/FI e Cota B = ? -->
    <text x="${mX + 16}" y="${mTopY + 14}" fill="#1d4ed8" font-size="15" font-weight="700">FS=${fmtBR(fs)}</text>
    <text x="${mX + 16}" y="${mMidY + 5}" fill="#b45309" font-size="15.5" font-weight="800">FM=${fmtBR(fm)}</text>
    <text x="${mX + 16}" y="${mBaseY - 4}" fill="#1d4ed8" font-size="15" font-weight="700">FI=${fmtBR(fi)}</text>
    <rect x="${mX - 42}" y="${mBaseY + 7}" width="84" height="21" rx="5" fill="rgba(254,242,242,0.96)" stroke="#dc2626" stroke-width="1.4"/>
    <text x="${mX}" y="${mBaseY + 21}" text-anchor="middle" fill="#dc2626" font-size="13.5" font-weight="800">Cota B = ?</text>
  </svg>`;
}

function makeQuotaDrill(mode) {
  const cotaA = Number((rndInt(200, 360) * 0.5).toFixed(2)); // 100,00..180,00 m
  const hi = Number((rndInt(145, 175) / 100).toFixed(2));
  const half = rndInt(18, 36) / 100;
  let fm = Number((rndInt(115, 255) / 100).toFixed(2));
  if (mode === 'flat' && Math.abs(fm - hi) < 0.35) fm = hi > 1.6 ? Number((hi - 0.45).toFixed(2)) : Number((hi + 0.55).toFixed(2));
  const fs = Number((fm + half).toFixed(2));
  const fi = Number((fm - half).toFixed(2));

  const zDeg = mode === 'up' ? rndInt(76, 85) : mode === 'down' ? rndInt(95, 104) : 90;
  const sinZ = Math.sin(zDeg * DEG);
  const dh = Number((100 * (fs - fi) * sinZ * sinZ).toFixed(2));
  const deltaH = mode === 'flat' ? 0 : Number((dh * Math.tan((90 - zDeg) * DEG)).toFixed(2));
  const cotaB = Number((cotaA + hi + deltaH - fm).toFixed(2));

  const labels = {
    up: { type: 'tacheo_cota_up', title: 'Transporte de Cota — Visada Ascendente (Z < 90°)' },
    flat: { type: 'tacheo_cota_flat', title: 'Transporte de Cota — Visada Horizontal (Z = 90°)' },
    down: { type: 'tacheo_cota_down', title: 'Transporte de Cota — Visada Descendente (Z > 90°)' },
  }[mode];

  const meta = { isCota: true, mode, cotaA, hi, fs, fm, fi, zDeg, dh, deltaH, cotaB };
  return {
    type: labels.type, helpTab: 3, has3dViewer: true,
    title: labels.title,
    prompt: `Com Cota A = ${fmtBR(cotaA)} m, hᵢ = ${fmtBR(hi)} m, Z = ${zDeg}° e Mira (FS = ${fmtBR(fs)}, FM = ${fmtBR(fm)}, FI = ${fmtBR(fi)} m), calcule a Cota B = ? em metros.`,
    askHtml: 'Cota B =', unit: 'm', answer: cotaB, tol: 0.05, decs: 2,
    meta, svg: buildQuotaSvg(meta),
  };
}

export const genTacheoQuotaUp = () => makeQuotaDrill('up');
export const genTacheoQuotaFlat = () => makeQuotaDrill('flat');
export const genTacheoQuotaDown = () => makeQuotaDrill('down');

export function diagnoseTacheoQuota(drill, userVal) {
  const m = drill.meta;
  if (Math.abs(userVal - (m.cotaB - m.hi)) <= 0.08) return `Você esqueceu de somar a altura do aparelho (hᵢ = ${fmtBR(m.hi)} m)! Use Cota B = Cota A + hᵢ + Δh − FM.`;
  if (Math.abs(userVal - (m.cotaB + m.fm)) <= 0.08) return `Você esqueceu de subtrair o Fio Médio (FM = ${fmtBR(m.fm)} m)!`;
  if (Math.abs(userVal - (m.cotaB + 2 * m.fm)) <= 0.1) return `Você somou o Fio Médio (FM) em vez de subtrair! A mira é sempre subtraída (− FM).`;
  if (m.mode !== 'flat' && Math.abs(userVal - (m.cotaA + m.hi - m.deltaH - m.fm)) <= 0.12) {
    return m.mode === 'down'
      ? 'Sinal de Δh invertido! Em declive (Z > 90°), o desnível é NEGATIVO (−).'
      : 'Sinal de Δh invertido! Em aclive (Z < 90°), o desnível é POSITIVO (+).';
  }
  const dhNoSin2 = 100 * (m.fs - m.fi);
  const cotaNoSin2 = m.cotaA + m.hi + dhNoSin2 * Math.tan((90 - m.zDeg) * DEG) - m.fm;
  if (m.mode !== 'flat' && Math.abs(userVal - cotaNoSin2) <= 0.12) {
    return 'Você esqueceu de multiplicar por sen²(Z) ao calcular Dₕ! Use Dₕ = 100 · (FS − FI) · sen²(Z).';
  }
  return 'Revise os 3 passos na folha de ajuda ("Preciso de ajuda?"): Dₕ, sinal de Δh e Cota B = Cota A + hᵢ ± Δh − FM.';
}

export function buildTacheoQuotaHelpOverrides(drill) {
  const m = drill.meta;
  const sin2 = (Math.sin(m.zDeg * DEG) ** 2).toFixed(4).replace('.', ',');
  const s1 = m.mode === 'flat'
    ? `<strong>Passo 1 (Verde):</strong> Como Z = 90° (sen² 90° = 1), <span class="help-var is-green">D<sub>H</sub></span> = 100 × (${fmtBR(m.fs)} − ${fmtBR(m.fi)}) = <strong>${fmtBR(m.dh)} m</strong>.`
    : `<strong>Passo 1 (Verde):</strong> <span class="help-var is-green">D<sub>H</sub></span> = 100 × (${fmtBR(m.fs)} − ${fmtBR(m.fi)}) × sen²(${m.zDeg}°) = 100 × ${fmtBR(m.fs - m.fi)} × ${sin2} = <strong>${fmtBR(m.dh)} m</strong>.`;
  const s2 = m.mode === 'flat'
    ? `<strong>Passo 2 (Âmbar):</strong> Visada horizontal (Z = 90°) → <span class="help-var is-violet">Δh = 0,00 m</span>.`
    : m.mode === 'up'
      ? `<strong>Passo 2 (Âmbar):</strong> Aclive (Z &lt; 90°) → <span class="help-var is-violet">Δh = +</span> ${fmtBR(m.dh)} × tan(90° − ${m.zDeg}°) = <strong>+${fmtBR(m.deltaH)} m</strong>.`
      : `<strong>Passo 2 (Âmbar):</strong> Declive (Z &gt; 90°) → <span class="help-var is-violet">Δh = −</span> ${fmtBR(m.dh)} × tan(${m.zDeg}° − 90°) = <strong>−${fmtBR(Math.abs(m.deltaH))} m</strong>.`;
  const sSign = m.deltaH >= 0 ? '+' : '−';
  const s3 = `<strong>Passo 3 (Fechamento):</strong> Cota B = ${fmtBR(m.cotaA)} + ${fmtBR(m.hi)} ${sSign} ${fmtBR(Math.abs(m.deltaH))} − ${fmtBR(m.fm)} = <strong>${fmtBR(m.cotaB)} m</strong>.`;
  return {
    formulas: [{ label: 'Transporte de Cota', expr: '<span class="help-var is-red">Cota B</span> = <span class="help-var is-green">Cota A</span> + h<sub>i</sub> ± <span class="help-var is-violet">Δh</span> − FM' }],
    steps: [s1, s2, s3],
  };
}
