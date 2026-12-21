import { fmtBR } from './altimetryExerciseGenerator.js';
import { buildLighthouseStepsHtml, buildLighthouseSvgOverlay } from './altimetryLighthouseExercise.js';

/**
 * AltimetrySketchHighlights — Destaques didáticos estilo marca-texto sincronizados
 * entre o croqui SVG e o Passo a Passo colorido do Caderno de Altimetria (Fase 02).
 * Paleta idêntica à Fase 01: Verde (#059669 / is-t1) e Âmbar (#d97706 / is-t2).
 */

const DEG = Math.PI / 180;
const SVG_NS = 'http://www.w3.org/2000/svg';
const C1 = { fill: 'rgba(16, 185, 129, 0.17)', stroke: '#059669', text: '#047857' };
const C2 = { fill: 'rgba(245, 158, 11, 0.19)', stroke: '#d97706', text: '#b45309' };

const tag = (cls, txt) => `<span class="hl-chip ${cls}">${txt}</span>`;

function svgBadge(x, y, text, pal, w = 88) {
  const rx = x - w / 2;
  return `<g>
    <rect x="${rx.toFixed(1)}" y="${(y - 12).toFixed(1)}" width="${w}" height="23" rx="5" fill="rgba(255,253,247,0.95)" stroke="${pal.stroke}" stroke-width="1.6"/>
    <text x="${x.toFixed(1)}" y="${(y + 4).toFixed(1)}" text-anchor="middle" fill="${pal.text}" font-size="13.5" font-weight="800">${text}</text>
  </g>`;
}

/**
 * Formata o Passo a Passo em HTML com as mesmas classes `.hl-step` e `.hl-chip` da Fase 01.
 */
export function buildAltimetryStepsHtml(ex) {
  if (ex.type === 'farol_altura' || ex.type === 'farol_cota' || ex.type === 'farol_completo') return buildLighthouseStepsHtml(ex);
  const m = ex.meta || {};

  if (ex.type === 'mira_reading') {
    const { fs, fm, fi, askDh, missing } = m;
    if (askDh) {
      const diff = fs - fi;
      return [
        `<div class="hl-step is-t1">1) ${tag('is-t1', 'Intervalo na mira')}: FS − FI = ${fmtBR(fs)} − ${fmtBR(fi)} = ${tag('is-t1', `${fmtBR(diff)} m`)}</div>`,
        `<div class="hl-step is-t2">2) ${tag('is-t2', 'Constante K = 100')} (Z = 90°): D<sub>H</sub> = ${tag('is-t2', '100')} × ${tag('is-t1', fmtBR(diff))} = <strong>${fmtBR(ex.answer, 1)} m</strong></div>`,
      ].join('');
    }
    if (missing === 'fm') {
      return [
        `<div class="hl-step is-t1">1) ${tag('is-t1', 'Soma dos fios extremos')}: FS + FI = ${fmtBR(fs)} + ${fmtBR(fi)} = ${tag('is-t1', `${fmtBR(fs + fi)} m`)}</div>`,
        `<div class="hl-step is-t2">2) ${tag('is-t2', 'Média (÷ 2)')}: FM = ${tag('is-t1', fmtBR(fs + fi))} ÷ ${tag('is-t2', '2')} = <strong>${fmtBR(fm)} m</strong></div>`,
      ].join('');
    }
    const knownLbl = missing === 'fi' ? 'FS' : 'FI';
    const knownVal = missing === 'fi' ? fs : fi;
    const targetLbl = missing === 'fi' ? 'FI' : 'FS';
    return [
      `<div class="hl-step is-t1">1) ${tag('is-t1', 'Dobro do Fio Médio')}: 2 × FM = 2 × ${fmtBR(fm)} = ${tag('is-t1', `${fmtBR(2 * fm)} m`)}</div>`,
      `<div class="hl-step is-t2">2) ${tag('is-t2', `Subtraia ${knownLbl}`)}: ${targetLbl} = ${tag('is-t1', fmtBR(2 * fm))} − ${tag('is-t2', fmtBR(knownVal))} = <strong>${fmtBR(ex.answer)} m</strong></div>`,
    ].join('');
  }

  if (ex.type === 'taqueometria_dh') {
    const { fs, fm, fi, zDeg } = m;
    const diff = fs - fi;
    const g100 = 100 * diff;
    const sinZ = Math.sin(zDeg * DEG);
    const sin2 = sinZ * sinZ;
    return [
      `<div class="hl-step is-t1">1) ${tag('is-t1', 'Intervalo × K (100)')}: 100 × (${fmtBR(fs)} − ${fmtBR(fi)}) = ${tag('is-t1', `${fmtBR(g100, 1)} m`)}</div>`,
      `<div class="hl-step is-t2">2) ${tag('is-t2', `Ângulo Z = ${zDeg}°`)}: sen(${zDeg}°) = ${sinZ.toFixed(4).replace('.', ',')} → ${tag('is-t2', `sen²(${zDeg}°) = ${sin2.toFixed(4).replace('.', ',')}`)}</div>`,
      `<div class="hl-step is-final">3) Distância horizontal: D<sub>H</sub> = ${tag('is-t1', fmtBR(g100, 1))} × ${tag('is-t2', sin2.toFixed(4).replace('.', ','))} = <strong>${fmtBR(ex.answer)} m</strong></div>`,
    ].join('');
  }

  if (ex.type === 'nivelamento_simples') {
    const { cotaA, re, vante, deltaH, cotaB, askCota } = m;
    const sign = deltaH >= 0 ? '+' : '';
    const step1 = askCota
      ? `<div class="hl-step is-t1">1) ${tag('is-t1', 'Visada de Ré (Estaca A)')}: ${tag('is-t1', `Ré = ${fmtBR(re)} m`)} → AI = ${fmtBR(cotaA)} + ${fmtBR(re)} = ${tag('is-t1', `${fmtBR(cotaA + re)} m`)}</div>`
      : `<div class="hl-step is-t1">1) ${tag('is-t1', 'Visada de Ré (Estaca A)')}: ${tag('is-t1', `Ré = ${fmtBR(re)} m`)}</div>`;
    const step2 = `<div class="hl-step is-t2">2) ${tag('is-t2', 'Visada de Vante (Estaca B)')}: ${tag('is-t2', `Vante = ${fmtBR(vante)} m`)}</div>`;
    const step3 = askCota
      ? `<div class="hl-step is-final">3) Desnível e Cota B: Δh = ${tag('is-t1', fmtBR(re))} − ${tag('is-t2', fmtBR(vante))} = ${sign}${fmtBR(deltaH)} m → Cota B = ${fmtBR(cotaA)} + (${sign}${fmtBR(deltaH)}) = <strong>${fmtBR(cotaB)} m</strong></div>`
      : `<div class="hl-step is-final">3) Desnível: Δh = ${tag('is-t1', fmtBR(re))} − ${tag('is-t2', fmtBR(vante))} = <strong>${sign}${fmtBR(deltaH)} m</strong></div>`;
    return [step1, step2, step3].join('');
  }

  // Tipo 4 — Nivelamento Composto (2 lances)
  const { cotaA, re1, va1, re2, va2, deltaH, cotaB } = m;
  const sumRe = re1 + re2;
  const sumVa = va1 + va2;
  const sign = deltaH >= 0 ? '+' : '';
  return [
    `<div class="hl-step is-t1">1) ${tag('is-t1', 'Soma das Ré')}: ΣRé = ${fmtBR(re1)} + ${fmtBR(re2)} = ${tag('is-t1', `${fmtBR(sumRe)} m`)}</div>`,
    `<div class="hl-step is-t2">2) ${tag('is-t2', 'Soma das Vantes')}: ΣVante = ${fmtBR(va1)} + ${fmtBR(va2)} = ${tag('is-t2', `${fmtBR(sumVa)} m`)}</div>`,
    `<div class="hl-step is-final">3) Desnível total: Δh = ${tag('is-t1', fmtBR(sumRe))} − ${tag('is-t2', fmtBR(sumVa))} = <strong>${sign}${fmtBR(deltaH)} m</strong></div>`,
    `<div class="hl-step is-final">4) Cota final: Cota B = ${fmtBR(cotaA)} + (${sign}${fmtBR(deltaH)}) = <strong>${fmtBR(cotaB)} m</strong></div>`,
  ].join('');
}

function buildOverlayMarkup(ex) {
  if (ex.type === 'farol_altura' || ex.type === 'farol_cota' || ex.type === 'farol_completo') return buildLighthouseSvgOverlay(ex);
  const m = ex.meta || {};

  if (ex.type === 'mira_reading') {
    const { fs, fm, fi, askDh, missing } = m;
    if (askDh) {
      return [
        `<rect x="120" y="84" width="150" height="96" rx="4" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2.2" stroke-dasharray="5 3"/>`,
        `<line x1="120" y1="84" x2="270" y2="84" stroke="${C1.stroke}" stroke-width="3.4"/>`,
        `<line x1="120" y1="180" x2="270" y2="180" stroke="${C1.stroke}" stroke-width="3.4"/>`,
        svgBadge(64, 132, `FS−FI=${fmtBR(fs - fi)}`, C1, 108),
        svgBadge(428, 222, `×100 → ${fmtBR(ex.answer, 1)} m`, C2, 128),
      ].join('');
    }
    const yMap = { fs: 84, fm: 132, fi: 180 };
    const tgtY = yMap[missing] || 132;
    const knownYs = ['fs', 'fm', 'fi'].filter((k) => k !== missing).map((k) => yMap[k]);
    return [
      ...knownYs.map((y) => `<line x1="115" y1="${y}" x2="275" y2="${y}" stroke="${C1.stroke}" stroke-width="4" opacity="0.85"/>`),
      `<rect x="108" y="${tgtY - 12}" width="174" height="24" rx="5" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2"/>`,
      svgBadge(64, 132, `${missing.toUpperCase()} = ${fmtBR(ex.answer)}`, C2, 102),
    ].join('');
  }

  if (ex.type === 'taqueometria_dh') {
    const { fs, fi, zDeg } = m;
    const lookingDown = zDeg > 90;
    const tX = 112, tY = lookingDown ? 86 : 182;
    const mX = 398, mBaseY = lookingDown ? 218 : 112;
    const mTopY = mBaseY - 76;
    const ex2 = tX + 34 * Math.sin(zDeg * DEG);
    const ey2 = tY - 34 * Math.cos(zDeg * DEG);
    const sin2 = (Math.sin(zDeg * DEG) ** 2).toFixed(4).replace('.', ',');
    return [
      `<rect x="${mX - 16}" y="${mTopY + 10}" width="32" height="${mBaseY - mTopY - 20}" rx="4" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2.4"/>`,
      svgBadge(mX - 4, mTopY - 14, `100·(FS−FI)=${fmtBR(100 * (fs - fi), 1)}`, C1, 146),
      `<path d="M ${tX} ${tY} L ${tX} ${tY - 34} A 34 34 0 0 1 ${ex2.toFixed(1)} ${ey2.toFixed(1)} Z" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2.2"/>`,
      svgBadge(tX + 68, tY + (lookingDown ? 24 : -26), `sen²(${zDeg}°)=${sin2}`, C2, 128),
    ].join('');
  }

  if (ex.type === 'nivelamento_simples') {
    const { re, vante, deltaH } = m;
    const climbing = deltaH > 0;
    const yA = climbing ? 202 : 146, yB = climbing ? 146 : 202, sightY = 104;
    return [
      `<rect x="128" y="${sightY}" width="24" height="${yA - sightY}" rx="3" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2.4"/>`,
      `<line x1="148" y1="${sightY}" x2="279" y2="${sightY}" stroke="${C1.stroke}" stroke-width="3.4"/>`,
      svgBadge(198, sightY + 26, `Ré = ${fmtBR(re)} m`, C1, 102),
      `<rect x="444" y="${sightY}" width="24" height="${yB - sightY}" rx="3" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2.4"/>`,
      `<line x1="311" y1="${sightY}" x2="448" y2="${sightY}" stroke="${C2.stroke}" stroke-width="3.4"/>`,
      svgBadge(396, sightY + 26, `Vante = ${fmtBR(vante)} m`, C2, 114),
    ].join('');
  }

  // Tipo 4 — Nivelamento Composto (2 lances)
  const { re1, va1, re2, va2 } = m;
  return [
    `<rect x="92" y="152" width="21" height="66" rx="3" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2.2"/>`,
    `<line x1="109" y1="152" x2="185" y2="152" stroke="${C1.stroke}" stroke-width="3.2"/>`,
    `<rect x="284" y="106" width="21" height="68" rx="3" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2.2"/>`,
    `<line x1="301" y1="106" x2="374" y2="106" stroke="${C1.stroke}" stroke-width="3.2"/>`,
    svgBadge(156, 200, `Ré₁=${fmtBR(re1)}`, C1, 86),
    svgBadge(348, 72, `Ré₂=${fmtBR(re2)}`, C1, 86),
    `<rect x="284" y="152" width="21" height="22" rx="3" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2.2"/>`,
    `<line x1="209" y1="152" x2="288" y2="152" stroke="${C2.stroke}" stroke-width="3.2"/>`,
    `<rect x="470" y="106" width="21" height="22" rx="3" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2.2"/>`,
    `<line x1="398" y1="106" x2="474" y2="106" stroke="${C2.stroke}" stroke-width="3.2"/>`,
    svgBadge(244, 132, `V₁=${fmtBR(va1)}`, C2, 80),
    svgBadge(438, 86, `V₂=${fmtBR(va2)}`, C2, 80),
  ].join('');
}

export function clearAltimetrySvgHighlights(svgContainerEl) {
  svgContainerEl?.querySelector('.alt-hl-overlay')?.remove();
}

export function applyAltimetrySvgHighlights(svgContainerEl, ex) {
  if (!svgContainerEl || !ex || ex.isBreather) return;
  const svg = svgContainerEl.querySelector('svg');
  if (!svg) return;
  clearAltimetrySvgHighlights(svgContainerEl);
  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('class', 'alt-hl-overlay');
  g.setAttribute('pointer-events', 'none');
  g.innerHTML = buildOverlayMarkup(ex);
  svg.appendChild(g);
}
