/**
 * AltimetryLighthouseExercise — Novo tipo de exercício do Farol distante para o Caderno
 * de Exercícios da Fase 02 (`altimetria-exercicios.html`), com 3 níveis (`below`, `mid`, `above`),
 * 2 formatos (Altura H em 2 Triângulos e Transporte de Cota RN → Base), croqui SVG 2D
 * e passo a passo colorido sincronizado.
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmtBR = (n, d = 2) => Number(n).toFixed(d).replace('.', ',');
const tag = (cls, txt) => `<span class="hl-chip ${cls}">${txt}</span>`;

const C1 = { fill: 'rgba(16, 185, 129, 0.17)', stroke: '#059669', text: '#047857' };
const C2 = { fill: 'rgba(245, 158, 11, 0.19)', stroke: '#d97706', text: '#b45309' };

function svgBadge(x, y, text, pal, w = 112) {
  return `<g><rect x="${(x - w / 2).toFixed(1)}" y="${(y - 11).toFixed(1)}" width="${w}" height="22" rx="5" fill="rgba(255,253,247,0.95)" stroke="${pal.stroke}" stroke-width="1.5"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" fill="${pal.text}" font-size="13" font-weight="800">${text}</text></g>`;
}

function buildLighthouseSvg(m) {
  const { variant, isCota, zMira, z1, z2, cotaRN, hi, fs, fm, fi } = m;
  // Layout coerente com `below` (estação baixa / farol alto), `mid` (intermediário), `above` (estação acima do topo)
  const tX = 94, lhX = 430;
  const stG = variant === 'above' ? 84 : variant === 'mid' ? 168 : 212;
  const eyeY = stG - 26;
  const baseY = variant === 'below' ? 142 : variant === 'mid' ? 186 : 214;
  const topY = variant === 'above' ? 132 : variant === 'below' ? 42 : 52;
  const lhH = baseY - topY;
  const miraX = lhX - 36;
  const miraY = baseY - 32;

  return `<svg viewBox="0 0 540 265" aria-label="Croqui 2D do Farol distante e Mira Falante">
    <!-- Colina esquerda + mar central + rochedo do Farol -->
    <path d="M 18 ${stG} L 154 ${stG} L 188 232 L 368 232 L 392 ${baseY} L 522 ${baseY}" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M 186 232 Q 230 225 278 232 T 370 232" fill="none" stroke="#3b82f6" stroke-width="2" stroke-dasharray="6 4"/>
    <!-- Tripé e Teodolito -->
    <line x1="${tX}" y1="${eyeY}" x2="${tX - 10}" y2="${stG}" stroke="#1e293b" stroke-width="2"/>
    <line x1="${tX}" y1="${eyeY}" x2="${tX + 10}" y2="${stG}" stroke="#1e293b" stroke-width="2"/>
    <circle cx="${tX}" cy="${eyeY}" r="5" fill="#d97706" stroke="#0f172a" stroke-width="1.5"/>
    <line x1="${tX}" y1="${eyeY}" x2="${tX}" y2="${Math.max(18, eyeY - 46)}" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="4 3"/>
    <text x="${tX}" y="${Math.max(14, eyeY - 51)}" text-anchor="middle" fill="#1d4ed8" font-size="13" font-weight="800">Zênite (0°)</text>
    <!-- Linha horizontal de referência -->
    <line x1="${tX}" y1="${eyeY}" x2="${lhX}" y2="${eyeY}" stroke="#2e7d5b" stroke-width="2" stroke-dasharray="6 4"/>
    <!-- Mira Falante na base do Farol -->
    <rect x="${miraX - 4}" y="${miraY}" width="8" height="32" fill="#fffdf9" stroke="#1e293b" stroke-width="1.6"/>
    <line x1="${miraX - 4}" y1="${miraY + 10}" x2="${miraX + 4}" y2="${miraY + 10}" stroke="#dc2626" stroke-width="2.5"/>
    <line x1="${miraX - 4}" y1="${miraY + 22}" x2="${miraX + 4}" y2="${miraY + 22}" stroke="#dc2626" stroke-width="2.5"/>
    <!-- Farol estilizado -->
    <polygon points="${lhX - 14},${baseY} ${lhX + 14},${baseY} ${lhX + 9},${topY + 14} ${lhX - 9},${topY + 14}" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
    <rect x="${lhX - 11}" y="${(baseY - lhH * 0.42).toFixed(1)}" width="22" height="${(lhH * 0.16).toFixed(1)}" fill="#dc2626" opacity="0.82"/>
    <polygon points="${lhX - 10},${topY + 14} ${lhX + 10},${topY + 14} ${lhX},${topY}" fill="#dc2626" stroke="#1e293b" stroke-width="1.6"/>
    <!-- Visadas -->
    ${isCota
      ? `<line x1="${tX}" y1="${eyeY}" x2="${miraX}" y2="${miraY + 16}" stroke="#1d4ed8" stroke-width="2.2"/>
         <text x="${tX + 38}" y="${eyeY - 8}" fill="#1d4ed8" font-size="15" font-weight="800">Z = ${fmtBR(zMira, 1)}°</text>
         <text x="${tX}" y="${stG + 18}" text-anchor="middle" fill="#047857" font-size="14" font-weight="800">RN = ${fmtBR(cotaRN)} m</text>
         <text x="${tX - 28}" y="${(eyeY + stG) / 2 + 4}" text-anchor="end" fill="#b45309" font-size="14" font-weight="800">hᵢ=${fmtBR(hi)}</text>
         <text x="${lhX}" y="${baseY + 20}" text-anchor="middle" fill="#dc2626" font-size="16" font-weight="800">Cota B = ?</text>`
      : `<line x1="${tX}" y1="${eyeY}" x2="${lhX}" y2="${topY}" stroke="#1d4ed8" stroke-width="2.2"/>
         <line x1="${tX}" y1="${eyeY}" x2="${lhX}" y2="${baseY}" stroke="#b45309" stroke-width="2"/>
         <text x="${tX + 34}" y="${eyeY - 12}" fill="#1d4ed8" font-size="14.5" font-weight="800">Z₁=${fmtBR(z1, 1)}°</text>
         <text x="${tX + 34}" y="${eyeY + 18}" fill="#b45309" font-size="14.5" font-weight="800">Z₂=${fmtBR(z2, 1)}°</text>
         <line x1="${lhX + 32}" y1="${topY}" x2="${lhX + 32}" y2="${baseY}" stroke="#dc2626" stroke-width="2"/>
         <line x1="${lhX + 27}" y1="${topY}" x2="${lhX + 37}" y2="${topY}" stroke="#dc2626" stroke-width="2"/>
         <line x1="${lhX + 27}" y1="${baseY}" x2="${lhX + 37}" y2="${baseY}" stroke="#dc2626" stroke-width="2"/>
         <text x="${lhX + 44}" y="${((topY + baseY) / 2 + 6).toFixed(1)}" fill="#dc2626" font-size="18" font-weight="800">H = ?</text>`}
    <text x="${miraX - 10}" y="${miraY - 6}" text-anchor="end" fill="#047857" font-size="13.5" font-weight="800">Mira (${fmtBR(fs)} / ${fmtBR(fi)})</text>
  </svg>`;
}

export function generateLighthouseExercise() {
  const variant = pick(['below', 'mid', 'above']);
  const isCota = Math.random() < 0.48;
  const half = rndInt(18, 36) / 100;
  const fm = rndInt(140, 250) / 100;
  const fs = Number((fm + half).toFixed(2));
  const fi = Number((fm - half).toFixed(2));
  const hi = Number((rndInt(140, 165) / 100).toFixed(2));
  const zMira = variant === 'below' ? rndInt(77, 84) : variant === 'mid' ? rndInt(91, 95) : rndInt(100, 108);

  const sinZ = Math.sin(zMira * DEG);
  const dh = Number((100 * (fs - fi) * sinZ * sinZ).toFixed(2));
  const deltaH = Number((dh * Math.tan((90 - zMira) * DEG)).toFixed(2));
  const stG = variant === 'above' ? 12.0 : variant === 'mid' ? 3.5 : 1.2;
  const eyeY = stG + hi;
  const baseY = eyeY + deltaH - fm;

  if (isCota) {
    const cotaRN = pick([100, 110, 120, 150, 200]);
    const cotaB = Number((cotaRN + hi + deltaH - fm).toFixed(2));
    const meta = { variant, isCota: true, fs, fm, fi, zMira, hi, dh, deltaH, cotaRN, cotaB, stG, eyeY, baseY, targetH: 14 };
    const vLbl = variant === 'below' ? 'Abaixo' : variant === 'above' ? 'Acima' : 'Intermediário';
    return {
      type: 'farol_cota', isChallenge: false, has3dViewer: true,
      title: `Farol Distante — Transporte de Cota (${vLbl})`,
      prompt: 'A partir do Marco RN e das leituras na Mira Falante na base do Farol (K = 100), calcule a Cota B = ?.',
      dataChips: [
        `RN = <strong>${fmtBR(cotaRN)} m</strong>`,
        `h<sub>i</sub> = <strong>${fmtBR(hi)} m</strong>`,
        `Mira: FS=<strong>${fmtBR(fs)}</strong> · FM=<strong>${fmtBR(fm)}</strong> · FI=<strong>${fmtBR(fi)}</strong>`,
        `Z = <strong>${fmtBR(zMira, 1)}°</strong>`,
      ],
      askLabel: 'Cota B =', askHtml: 'Cota B =', unit: 'm', answer: cotaB, tol: 0.25, isDecimal: true,
      meta, svg: buildLighthouseSvg(meta),
    };
  }

  // Formato A — Altura do Farol (H) com 2 Triângulos + Mira Falante
  const rawH = variant === 'above' ? rndInt(7, 9) : variant === 'below' ? rndInt(13, 20) : rndInt(14, 22);
  const safeTopY = variant === 'above' ? Math.min(baseY + rawH, eyeY - 1.4) : baseY + rawH;
  const z1 = Number((90 - Math.atan2(safeTopY - eyeY, dh) / DEG).toFixed(1));
  const z2 = Number((90 - Math.atan2(baseY - eyeY, dh) / DEG).toFixed(1));
  const h1 = Math.abs(dh * Math.tan((90 - z1) * DEG));
  const h2 = Math.abs(dh * Math.tan((90 - z2) * DEG));
  const answerH = Number((variant === 'mid' ? h1 + h2 : variant === 'below' ? h1 - h2 : h2 - h1).toFixed(2));
  const meta = { variant, isCota: false, fs, fm, fi, zMira, z1, z2, hi, dh, h1, h2, stG, eyeY, baseY, targetH: answerH };
  const vLbl = variant === 'below' ? 'Abaixo' : variant === 'above' ? 'Acima' : 'Meio';

  return {
    type: 'farol_altura', isChallenge: false, has3dViewer: true,
    title: `Farol Distante — 2 Triângulos (${vLbl})`,
    prompt: 'Calcule a distância horizontal Dₕ pela Mira Falante (K = 100) e use Z₁ (topo) e Z₂ (base) para encontrar a altura total H = ? do Farol.',
    dataChips: [
      `Mira: FS=<strong>${fmtBR(fs)} m</strong> · FI=<strong>${fmtBR(fi)} m</strong> · Z=<strong>${fmtBR(zMira, 1)}°</strong>`,
      `Z<sub>1</sub> (topo) = <strong>${fmtBR(z1, 1)}°</strong>`,
      `Z<sub>2</sub> (base) = <strong>${fmtBR(z2, 1)}°</strong>`,
    ],
    askLabel: 'H =', askHtml: 'H =', unit: 'm', answer: answerH, tol: 0.25, isDecimal: true,
    meta, svg: buildLighthouseSvg(meta),
  };
}

export function buildLighthouseStepsHtml(ex) {
  const m = ex.meta;
  const sin2 = (Math.sin(m.zMira * DEG) ** 2).toFixed(4).replace('.', ',');
  const s1 = `<div class="hl-step is-t1">1) ${tag('is-t1', 'Distância pela Mira (K = 100)')}: D<sub>H</sub> = 100 × (${fmtBR(m.fs)} − ${fmtBR(m.fi)}) × sen²(${fmtBR(m.zMira, 1)}°) = 100 × ${fmtBR(m.fs - m.fi)} × ${sin2} = ${tag('is-t1', `${fmtBR(m.dh)} m`)}</div>`;

  if (m.isCota) {
    const alpha = 90 - m.zMira;
    const sign = m.deltaH >= 0 ? '+' : '';
    return [
      s1,
      `<div class="hl-step is-t2">2) ${tag('is-t2', `Desnível (α = ${alpha >= 0 ? '' : '−'}${fmtBR(Math.abs(alpha), 1)}°)`) }: Δh = ${tag('is-t1', fmtBR(m.dh))} × tan(${alpha >= 0 ? '' : '−'}${fmtBR(Math.abs(alpha), 1)}°) = ${tag('is-t2', `${sign}${fmtBR(m.deltaH)} m`)}</div>`,
      `<div class="hl-step is-final">3) Cota B = ${fmtBR(m.cotaRN)} + ${fmtBR(m.hi)} + (${tag('is-t2', `${sign}${fmtBR(m.deltaH)}`)}) − ${fmtBR(m.fm)} = <strong>${fmtBR(m.cotaB)} m</strong></div>`,
    ].join('');
  }

  const a1 = Math.abs(90 - m.z1), a2 = Math.abs(90 - m.z2);
  const op = m.variant === 'mid' ? '+' : '−';
  const expr = m.variant === 'above' ? `${tag('is-t2', fmtBR(m.h2))} − ${tag('is-t1', fmtBR(m.h1))}` : `${tag('is-t1', fmtBR(m.h1))} ${op} ${tag('is-t2', fmtBR(m.h2))}`;
  return [
    s1,
    `<div class="hl-step is-t2">2) ${tag('is-t2', 'Catetos dos 2 triângulos')}: h<sub>1</sub> = ${fmtBR(m.dh)} × tan(${fmtBR(a1, 1)}°) = ${tag('is-t1', `${fmtBR(m.h1)} m`)} · h<sub>2</sub> = ${fmtBR(m.dh)} × tan(${fmtBR(a2, 1)}°) = ${tag('is-t2', `${fmtBR(m.h2)} m`)}</div>`,
    `<div class="hl-step is-final">3) Altura do Farol: H = ${expr} = <strong>${fmtBR(m.targetH)} m</strong></div>`,
  ].join('');
}

export function buildLighthouseSvgOverlay(ex) {
  const m = ex.meta;
  return [
    svgBadge(262, 134, `Dₕ = ${fmtBR(m.dh)} m`, C1, 114),
    m.isCota
      ? svgBadge(340, 174, `Δh = ${m.deltaH >= 0 ? '+' : ''}${fmtBR(m.deltaH)} m`, C2, 118)
      : svgBadge(340, 92, `h₁=${fmtBR(m.h1)} · h₂=${fmtBR(m.h2)}`, C2, 140),
  ].join('');
}

export function diagnoseLighthouseExercise(ex, userVal) {
  const m = ex.meta;
  if (m.isCota) {
    if (Math.abs(userVal - (m.cotaB - m.hi)) <= 0.35) return 'Você esqueceu de somar a altura do aparelho (hᵢ)! Use Cota B = Cota RN + hᵢ + Δh − FM.';
    if (Math.abs(userVal - (m.cotaB + m.fm)) <= 0.35) return 'Você esqueceu de subtrair o Fio Médio (FM) da Mira Falante!';
    if (Math.abs(userVal - (m.cotaRN + m.hi - m.deltaH - m.fm)) <= 0.45) return 'Sinal de Δh invertido! Quando Z > 90°, Δh é negativo (−).';
    return 'Revise Dₕ = 100·(FS−FI)·sen²(Z), Δh = Dₕ·tan(90°−Z) e Cota B = Cota RN + hᵢ + Δh − FM.';
  }
  const wrong = m.variant === 'mid' ? Math.abs(m.h1 - m.h2) : m.h1 + m.h2;
  if (Math.abs(userVal - wrong) <= 0.45) {
    return m.variant === 'mid' ? 'Você subtraiu os 2 triângulos em vez de somar! Com Z₁ < 90° e Z₂ > 90°, use H = h₁ + h₂.' : 'Você somou os 2 triângulos em vez de subtrair! Confira o regime dos ângulos Z₁ e Z₂.';
  }
  return 'Revise Dₕ = 100·(FS−FI)·sen²(Z), os catetos h₁ e h₂ em modo DEG e a combinação dos 2 triângulos.';
}
