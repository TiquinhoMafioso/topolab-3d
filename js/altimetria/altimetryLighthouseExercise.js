/**
 * AltimetryLighthouseExercise — Exercício do Farol distante para o Caderno da Fase 02
 * (`altimetria-exercicios.html`), com 3 níveis (`below`, `mid`, `above`), Cota A + hᵢ
 * matematicamente consistentes entre visada na base (Z₂) e visada na Mira (Z − FM),
 * formatos Cota do Farol e Serviço Completo (Cota Farol + H), croqui SVG 2D e passo a passo.
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const fmtBR = (n, d = 2) => Number(n).toFixed(d).replace('.', ',');
const tag = (cls, txt) => `<span class="hl-chip ${cls}">${txt}</span>`;

const C1 = { fill: 'rgba(16, 185, 129, 0.17)', stroke: '#059669', text: '#047857' };
const C2 = { fill: 'rgba(245, 158, 11, 0.19)', stroke: '#d97706', text: '#b45309' };

function svgBadge(x, y, text, pal, w = 116) {
  return `<g><rect x="${(x - w / 2).toFixed(1)}" y="${(y - 11).toFixed(1)}" width="${w}" height="22" rx="5" fill="rgba(255,253,247,0.95)" stroke="${pal.stroke}" stroke-width="1.5"/><text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" fill="${pal.text}" font-size="13" font-weight="800">${text}</text></g>`;
}

function buildLighthouseSvg(m) {
  const { variant, askHeight, z1, z2, cotaA, hi } = m;
  const tX = 104, lhX = 428;
  const stG = variant === 'above' ? 86 : variant === 'mid' ? 168 : 206;
  const eyeY = stG - 28;
  const baseY = variant === 'below' ? 146 : variant === 'mid' ? 186 : 210;
  const topY = variant === 'above' ? 132 : variant === 'below' ? 44 : 52;
  const lhH = baseY - topY;
  const miraX = lhX - 38;
  const miraY = baseY - 32;

  return `<svg viewBox="0 0 540 265" aria-label="Croqui 2D do Farol distante com Cota A, hi e Mira Falante">
    <!-- Colina esquerda + mar central + rochedo do Farol -->
    <path d="M 18 ${stG} L 160 ${stG} L 194 232 L 364 232 L 388 ${baseY} L 522 ${baseY}" fill="none" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>
    <path d="M 192 232 Q 236 225 280 232 T 366 232" fill="none" stroke="#3b82f6" stroke-width="2" stroke-dasharray="6 4"/>
    <!-- Tripé, Teodolito e cota vertical hᵢ -->
    <line x1="${tX}" y1="${eyeY}" x2="${tX - 10}" y2="${stG}" stroke="#1e293b" stroke-width="2"/>
    <line x1="${tX}" y1="${eyeY}" x2="${tX + 10}" y2="${stG}" stroke="#1e293b" stroke-width="2"/>
    <circle cx="${tX}" cy="${eyeY}" r="5" fill="#d97706" stroke="#0f172a" stroke-width="1.5"/>
    <line x1="${tX - 18}" y1="${eyeY}" x2="${tX - 18}" y2="${stG}" stroke="#b45309" stroke-width="1.5"/>
    <line x1="${tX - 22}" y1="${eyeY}" x2="${tX - 14}" y2="${eyeY}" stroke="#b45309" stroke-width="1.5"/>
    <line x1="${tX - 22}" y1="${stG}" x2="${tX - 14}" y2="${stG}" stroke="#b45309" stroke-width="1.5"/>
    <text x="${tX - 24}" y="${((eyeY + stG) / 2 + 4).toFixed(1)}" text-anchor="end" fill="#b45309" font-size="13.5" font-weight="800">hᵢ = ${fmtBR(hi)} m</text>
    <!-- Marcador verde Cota A sob o tripé -->
    <rect x="${tX - 66}" y="${stG + 6}" width="132" height="21" rx="5" fill="rgba(236,253,245,0.95)" stroke="#059669" stroke-width="1.4"/>
    <text x="${tX}" y="${stG + 20}" text-anchor="middle" fill="#047857" font-size="13" font-weight="800">Cota A = ${fmtBR(cotaA)} m</text>
    <!-- Zênite e linha horizontal -->
    <line x1="${tX}" y1="${eyeY}" x2="${tX}" y2="${Math.max(18, eyeY - 44)}" stroke="#1d4ed8" stroke-width="1.6" stroke-dasharray="4 3"/>
    <text x="${tX}" y="${Math.max(14, eyeY - 49)}" text-anchor="middle" fill="#1d4ed8" font-size="12.5" font-weight="800">Zênite (0°)</text>
    <line x1="${tX}" y1="${eyeY}" x2="${lhX}" y2="${eyeY}" stroke="#2e7d5b" stroke-width="2" stroke-dasharray="6 4"/>
    <!-- Mira Falante na base do Farol (sem cruzar visadas) -->
    <rect x="${miraX - 4}" y="${miraY}" width="8" height="32" fill="#fffdf9" stroke="#1e293b" stroke-width="1.6"/>
    <line x1="${miraX - 4}" y1="${miraY + 10}" x2="${miraX + 4}" y2="${miraY + 10}" stroke="#dc2626" stroke-width="2.5"/>
    <line x1="${miraX - 4}" y1="${miraY + 22}" x2="${miraX + 4}" y2="${miraY + 22}" stroke="#dc2626" stroke-width="2.5"/>
    <text x="${miraX}" y="${baseY + 15}" text-anchor="middle" fill="#b91c1c" font-size="11.5" font-weight="800">Mira</text>
    <!-- Farol estilizado -->
    <polygon points="${lhX - 14},${baseY} ${lhX + 14},${baseY} ${lhX + 9},${topY + 14} ${lhX - 9},${topY + 14}" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
    <rect x="${lhX - 11}" y="${(baseY - lhH * 0.42).toFixed(1)}" width="22" height="${(lhH * 0.16).toFixed(1)}" fill="#dc2626" opacity="0.82"/>
    <polygon points="${lhX - 10},${topY + 14} ${lhX + 10},${topY + 14} ${lhX},${topY}" fill="#dc2626" stroke="#1e293b" stroke-width="1.6"/>
    <!-- Visadas -->
    <line x1="${tX}" y1="${eyeY}" x2="${lhX}" y2="${baseY}" stroke="#b45309" stroke-width="2.1"/>
    ${askHeight
      ? `<line x1="${tX}" y1="${eyeY}" x2="${lhX}" y2="${topY}" stroke="#1d4ed8" stroke-width="2.2"/>
         <text x="${tX + 34}" y="${eyeY - 12}" fill="#1d4ed8" font-size="14" font-weight="800">Z₁=${fmtBR(z1, 1)}°</text>
         <text x="${tX + 34}" y="${eyeY + 18}" fill="#b45309" font-size="14" font-weight="800">Z₂=${fmtBR(z2, 1)}°</text>
         <line x1="${lhX + 30}" y1="${topY}" x2="${lhX + 30}" y2="${baseY}" stroke="#dc2626" stroke-width="2"/>
         <line x1="${lhX + 25}" y1="${topY}" x2="${lhX + 35}" y2="${topY}" stroke="#dc2626" stroke-width="2"/>
         <line x1="${lhX + 25}" y1="${baseY}" x2="${lhX + 35}" y2="${baseY}" stroke="#dc2626" stroke-width="2"/>
         <text x="${lhX + 41}" y="${((topY + baseY) / 2 + 6).toFixed(1)}" fill="#dc2626" font-size="17" font-weight="800">H = ?</text>`
      : `<text x="${tX + 36}" y="${variant === 'below' ? eyeY - 10 : eyeY + 18}" fill="#b45309" font-size="14.5" font-weight="800">Z₂ = ${fmtBR(z2, 1)}°</text>`}
    <rect x="${lhX - 38}" y="${baseY + 6}" width="76" height="21" rx="5" fill="rgba(254,242,242,0.96)" stroke="#dc2626" stroke-width="1.4"/>
    <text x="${lhX}" y="${baseY + 20}" text-anchor="middle" fill="#dc2626" font-size="13.5" font-weight="800">Cota = ?</text>
  </svg>`;
}

export function generateLighthouseExercise() {
  const variant = pick(['below', 'mid', 'above']);
  const askHeight = Math.random() < 0.55; // ~55% Serviço Completo (Cota Farol + H), ~45% Cota do Farol
  const cotaA = Number((rndInt(200, 360) * 0.5).toFixed(2)); // 100,00 m a 180,00 m (passo 0,50 m)
  const hi = Number((rndInt(145, 175) / 100).toFixed(2));     // 1,45 m a 1,75 m
  const cotaLuneta = Number((cotaA + hi).toFixed(2));

  const half = rndInt(18, 34) / 100;
  const fm = rndInt(140, 240) / 100;
  const fs = Number((fm + half).toFixed(2));
  const fi = Number((fm - half).toFixed(2));

  // Define Z da mira coerente com o cenário e deriva cotaFarol, Z₂ (base) e Z₁ (topo) da mesma geometria
  const zMira = variant === 'below' ? rndInt(77, 83) : variant === 'mid' ? rndInt(91, 95) : rndInt(101, 108);
  const sinZ = Math.sin(zMira * DEG);
  const dh = Number((100 * (fs - fi) * sinZ * sinZ).toFixed(2));
  const deltaHMira = Number((dh * Math.tan((90 - zMira) * DEG)).toFixed(2));
  const cotaFarol = Number((cotaLuneta + deltaHMira - fm).toFixed(2));
  const dyBase = cotaFarol - cotaLuneta;
  const z2 = Number((90 - Math.atan2(dyBase, dh) / DEG).toFixed(1));
  const deltaHBase = Number((dh * Math.tan((90 - z2) * DEG)).toFixed(2));

  const rawH = variant === 'above' ? rndInt(6, 9) : variant === 'below' ? rndInt(12, 18) : rndInt(14, 21);
  const topCota = variant === 'above' ? Math.min(cotaFarol + rawH, cotaLuneta - 1.5) : cotaFarol + rawH;
  const z1 = Number((90 - Math.atan2(topCota - cotaLuneta, dh) / DEG).toFixed(1));
  const h1 = Math.abs(dh * Math.tan((90 - z1) * DEG));
  const h2 = Math.abs(dh * Math.tan((90 - z2) * DEG));
  const targetH = Number((variant === 'mid' ? h1 + h2 : variant === 'below' ? h1 - h2 : h2 - h1).toFixed(2));

  const meta = {
    variant, askHeight, isCota: !askHeight,
    cotaA, hi, cotaLuneta, cotaFarol, cotaRN: cotaA, cotaB: cotaFarol,
    fs, fm, fi, zMira, z1, z2, dh, deltaH: deltaHBase, deltaHMira, h1, h2, targetH,
    stG: cotaA, eyeY: cotaLuneta, baseY: cotaFarol,
  };
  const vLbl = variant === 'below' ? 'Abaixo' : variant === 'above' ? 'Acima' : 'Intermediário';

  const baseChips = [
    `Cota A = <strong>${fmtBR(cotaA)} m</strong>`,
    `h<sub>i</sub> = <strong>${fmtBR(hi)} m</strong>`,
    `Mira: FS=<strong>${fmtBR(fs)}</strong> · FM=<strong>${fmtBR(fm)}</strong> · FI=<strong>${fmtBR(fi)}</strong> · Z=<strong>${fmtBR(zMira, 1)}°</strong>`,
  ];

  if (askHeight) {
    return {
      type: 'farol_completo', isChallenge: false, has3dViewer: true,
      title: `Farol Distante — Cota & Altura (${vLbl})`,
      prompt: 'A partir da Cota A, de hᵢ e das leituras na Mira Falante (K = 100), determine a Cota da base do Farol e sua altura total H.',
      dataChips: [...baseChips, `Z<sub>1</sub> (topo) = <strong>${fmtBR(z1, 1)}°</strong>`, `Z<sub>2</sub> (base) = <strong>${fmtBR(z2, 1)}°</strong>`],
      askLabel: 'Cota Farol =', askHtml: 'Cota Farol =', unit: 'm', answer: cotaFarol, tol: 0.25, isDecimal: true,
      dualAnswer: { label: 'H =', html: 'H =', unit: 'm', answer: targetH, tol: 0.25 },
      meta, svg: buildLighthouseSvg(meta),
    };
  }

  return {
    type: 'farol_cota', isChallenge: false, has3dViewer: true,
    title: `Farol Distante — Cota da Base (${vLbl})`,
    prompt: 'A partir da Cota A, da altura do aparelho hᵢ e das leituras na Mira Falante (K = 100), calcule a Cota da base do Farol.',
    dataChips: [...baseChips, `Z<sub>2</sub> (base) = <strong>${fmtBR(z2, 1)}°</strong>`],
    askLabel: 'Cota Farol =', askHtml: 'Cota Farol =', unit: 'm', answer: cotaFarol, tol: 0.25, isDecimal: true,
    meta, svg: buildLighthouseSvg(meta),
  };
}

export function buildLighthouseStepsHtml(ex) {
  const m = ex.meta;
  const sin2 = (Math.sin(m.zMira * DEG) ** 2).toFixed(4).replace('.', ',');
  const alpha2 = 90 - m.z2;
  const sSign = m.deltaH >= 0 ? '+' : '−';
  const absDh = fmtBR(Math.abs(m.deltaH));

  const s1 = `<div class="hl-step is-t1">1) ${tag('is-t1', 'Distância pela Mira (K = 100)')}: D<sub>H</sub> = 100 × (${fmtBR(m.fs)} − ${fmtBR(m.fi)}) × sen²(${fmtBR(m.zMira, 1)}°) = 100 × ${fmtBR(m.fs - m.fi)} × ${sin2} = ${tag('is-t1', `${fmtBR(m.dh)} m`)}</div>`;
  const s2 = `<div class="hl-step is-t2">2) ${tag('is-t2', `Desnível até a base (90° − Z<sub>2</sub> = ${alpha2 >= 0 ? '+' : '−'}${fmtBR(Math.abs(alpha2), 1)}°)`) }: Δh = ${tag('is-t1', fmtBR(m.dh))} × tan(${alpha2 >= 0 ? '' : '−'}${fmtBR(Math.abs(alpha2), 1)}°) = ${tag('is-t2', `${sSign}${absDh} m`)}</div>`;
  const s3 = `<div class="hl-step is-final">3) Cota Farol = ${tag('is-t1', fmtBR(m.cotaA))} + ${fmtBR(m.hi)} ${sSign} ${tag('is-t2', absDh)} = <strong>${fmtBR(m.cotaFarol)} m</strong> <small>(confere pela mira: Cota A + h<sub>i</sub> + Δh<sub>mira</sub> − FM = ${fmtBR(m.cotaFarol)} m)</small></div>`;

  if (!m.askHeight) return [s1, s2, s3].join('');

  const a1 = Math.abs(90 - m.z1), a2 = Math.abs(90 - m.z2);
  const op = m.variant === 'mid' ? '+' : '−';
  const expr = m.variant === 'above' ? `${tag('is-t2', fmtBR(m.h2))} − ${tag('is-t1', fmtBR(m.h1))}` : `${tag('is-t1', fmtBR(m.h1))} ${op} ${tag('is-t2', fmtBR(m.h2))}`;
  const s4 = `<div class="hl-step is-final">4) Altura H (2 Triângulos): h<sub>1</sub> = ${fmtBR(m.dh)} × tan(${fmtBR(a1, 1)}°) = ${tag('is-t1', `${fmtBR(m.h1)} m`)} · h<sub>2</sub> = ${fmtBR(m.dh)} × tan(${fmtBR(a2, 1)}°) = ${tag('is-t2', `${fmtBR(m.h2)} m`)} → H = ${expr} = <strong>${fmtBR(m.targetH)} m</strong></div>`;
  return [s1, s2, s3, s4].join('');
}

export function buildLighthouseSvgOverlay(ex) {
  const m = ex.meta;
  const sSign = m.deltaH >= 0 ? '+' : '−';
  return [
    svgBadge(262, 130, `Dₕ = ${fmtBR(m.dh)} m`, C1, 114),
    svgBadge(334, 174, `Δh = ${sSign}${fmtBR(Math.abs(m.deltaH))} m`, C2, 122),
  ].join('');
}

export function diagnoseLighthouseExercise(ex, userVal, field = 'cota') {
  const m = ex.meta;
  if (field === 'height') {
    const wrong = m.variant === 'mid' ? Math.abs(m.h1 - m.h2) : m.h1 + m.h2;
    if (Math.abs(userVal - wrong) <= 0.45) {
      return m.variant === 'mid' ? 'Em H, você subtraiu em vez de somar! Com Z₁ < 90° e Z₂ > 90°, use H = h₁ + h₂.' : 'Em H, você somou em vez de subtrair! Confira o regime de Z₁ e Z₂.';
    }
    return 'Revise Dₕ = 100·(FS−FI)·sen²(Z) e os catetos h₁ e h₂ em modo DEG.';
  }
  if (Math.abs(userVal - (m.cotaFarol - m.hi)) <= 0.35) return 'Você esqueceu de somar a altura do aparelho (hᵢ)! Use Cota Farol = Cota A + hᵢ + Δh.';
  if (Math.abs(userVal - (m.cotaFarol + m.fm)) <= 0.35) return 'Pelo método da Mira, lembre de subtrair o Fio Médio (FM)!';
  if (Math.abs(userVal - (m.cotaA + m.hi - m.deltaH)) <= 0.45) return 'Sinal de Δh invertido! Quando Z₂ > 90°, o desnível desce (−).';
  return 'Revise Dₕ = 100·(FS−FI)·sen²(Z) e Cota Farol = Cota A + hᵢ + Dₕ·tan(90°−Z₂) (ou pela mira − FM).';
}
