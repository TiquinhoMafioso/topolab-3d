import { drawSimpleSvg, drawCompoundSvg, drawTacheoSvg } from './altimetryLabDraw.js';
import { animateSvgSketch } from '../fase1/svgSketchAnimator.js';
import { enforcePhaseAccess } from '../phaseLocks.js';

/**
 * AltimetryLabApp — Controlador do TopoLab 3D de Altimetria (`altimetria-lab.html`).
 * Lê parâmetros da URL (enviados pelos exercícios da Fase 02), atualiza croqui SVG e
 * passo a passo colorido em tempo real nos 3 modos (Simples, Composto e Taqueometria).
 */

const DEG = Math.PI / 180;
const fmtBR = (n, d = 2) => Number(n).toFixed(d).replace('.', ',');
const tag = (cls, txt) => `<span class="hl-chip ${cls}">${txt}</span>`;
const $ = (id) => document.getElementById(id);

const DEFAULTS = {
  simple:   { cotaA: '100,00', re: '2,45', vante: '1,20' },
  compound: { cotaA: '150,00', re1: '2,60', va1: '1,10', re2: '2,35', va2: '0,95' },
  tacheo:   { fs: '2,40', fi: '1,80', z: '90,0' },
};

function parseNum(el) {
  const s = String(el?.value || '').trim().replace(/−/g, '-').replace(/,/g, '.');
  if (!s) return null;
  const v = Number(s);
  return Number.isFinite(v) ? v : null;
}

function initLab() {
  const modeBtns = document.querySelectorAll('.tl-mode-btn[data-mode]');
  const panels = {
    simple: $('fields-simple'),
    compound: $('fields-compound'),
    tacheo: $('fields-tacheo'),
  };
  const inputs = {
    sCota: $('in-s-cota'), sRe: $('in-s-re'), sVa: $('in-s-va'),
    cCota: $('in-c-cota'), cRe1: $('in-c-re1'), cVa1: $('in-c-va1'), cRe2: $('in-c-re2'), cVa2: $('in-c-va2'),
    tFs: $('in-t-fs'), tFi: $('in-t-fi'), tZ: $('in-t-z'),
  };
  const ui = {
    pill: $('tl-detected-pill'),
    resLbl: $('tl-result-lbl'),
    resVal: $('tl-result-val'),
    title: $('tl-sheet-title'),
    svgWrap: $('alt-lab-svg'),
    steps: $('tl-steps-list'),
    btnReset: $('btn-lab-reset'),
  };

  let mode = 'simple';
  let inputDebounce = null;

  function renderSvg(svgHtml, { animate = false, erasePrev = false } = {}) {
    if (animate) animateSvgSketch(ui.svgWrap, svgHtml, { erasePrev });
    else ui.svgWrap.innerHTML = svgHtml;
  }

  function showWarn(msg) {
    ui.pill.textContent = msg;
    ui.pill.classList.add('is-warn');
    ui.resVal.textContent = '—';
    ui.steps.innerHTML = `<div class="is-err">⚠️ ${msg}</div>`;
  }

  function renderSimple(opts) {
    ui.title.textContent = 'Nivelamento Geométrico Simples';
    ui.resLbl.textContent = 'Cota B Encontrada';
    const cotaA = parseNum(inputs.sCota), re = parseNum(inputs.sRe), vante = parseNum(inputs.sVa);
    if (cotaA === null || re === null || vante === null) return showWarn('Preencha Cota A, Ré e Vante com números válidos.');
    if (re < 0 || vante < 0) return showWarn('As leituras de Ré e Vante na mira devem ser ≥ 0.');

    const deltaH = re - vante;
    const ai = cotaA + re;
    const cotaB = cotaA + deltaH;
    const sign = deltaH >= 0 ? '+' : '';
    const state = Math.abs(deltaH) < 0.005 ? 'Terreno em nível (Δh = 0)' : deltaH > 0 ? `Aclive (${sign}${fmtBR(deltaH)} m)` : `Declive (${fmtBR(deltaH)} m)`;

    ui.pill.classList.remove('is-warn');
    ui.pill.textContent = state;
    ui.resVal.textContent = `${fmtBR(cotaB)} m`;
    renderSvg(drawSimpleSvg({ cotaA, re, vante, deltaH, cotaB }), opts);
    ui.steps.innerHTML = [
      `<div class="hl-step is-t1">1) ${tag('is-t1', 'Visada de Ré (Estaca A)')}: ${tag('is-t1', `Ré = ${fmtBR(re)} m`)} → Altura do Instrumento: AI = ${fmtBR(cotaA)} + ${fmtBR(re)} = ${tag('is-t1', `${fmtBR(ai)} m`)}</div>`,
      `<div class="hl-step is-t2">2) ${tag('is-t2', 'Visada de Vante (Estaca B)')}: ${tag('is-t2', `Vante = ${fmtBR(vante)} m`)}</div>`,
      `<div class="hl-step is-final">3) Desnível: Δh = ${tag('is-t1', fmtBR(re))} − ${tag('is-t2', fmtBR(vante))} = <strong>${sign}${fmtBR(deltaH)} m</strong></div>`,
      `<div class="hl-step is-final">4) Cota final: Cota B = ${fmtBR(cotaA)} + (${sign}${fmtBR(deltaH)}) = <strong>${fmtBR(cotaB)} m</strong></div>`,
    ].join('');
  }

  function renderCompound(opts) {
    ui.title.textContent = 'Nivelamento Geométrico Composto (2 Lances)';
    ui.resLbl.textContent = 'Cota B Encontrada';
    const cotaA = parseNum(inputs.cCota);
    const re1 = parseNum(inputs.cRe1), va1 = parseNum(inputs.cVa1);
    const re2 = parseNum(inputs.cRe2), va2 = parseNum(inputs.cVa2);
    if ([cotaA, re1, va1, re2, va2].some((v) => v === null)) return showWarn('Preencha Cota A, Ré₁, Vante₁, Ré₂ e Vante₂.');
    if ([re1, va1, re2, va2].some((v) => v < 0)) return showWarn('As leituras na mira devem ser ≥ 0.');

    const sumRe = re1 + re2, sumVa = va1 + va2;
    const cotaPM = cotaA + (re1 - va1);
    const deltaH = sumRe - sumVa;
    const cotaB = cotaA + deltaH;
    const sign = deltaH >= 0 ? '+' : '';

    ui.pill.classList.remove('is-warn');
    ui.pill.textContent = `Cota PM = ${fmtBR(cotaPM)} m · Δh = ${sign}${fmtBR(deltaH)} m`;
    ui.resVal.textContent = `${fmtBR(cotaB)} m`;
    renderSvg(drawCompoundSvg({ cotaA, re1, va1, re2, va2, cotaPM, deltaH, cotaB }), opts);
    ui.steps.innerHTML = [
      `<div class="hl-step is-t1">1) ${tag('is-t1', 'Soma das Ré')}: ΣRé = ${fmtBR(re1)} + ${fmtBR(re2)} = ${tag('is-t1', `${fmtBR(sumRe)} m`)}</div>`,
      `<div class="hl-step is-t2">2) ${tag('is-t2', 'Soma das Vantes')}: ΣVante = ${fmtBR(va1)} + ${fmtBR(va2)} = ${tag('is-t2', `${fmtBR(sumVa)} m`)}</div>`,
      `<div class="hl-step is-final">3) Desnível total: Δh = ${tag('is-t1', fmtBR(sumRe))} − ${tag('is-t2', fmtBR(sumVa))} = <strong>${sign}${fmtBR(deltaH)} m</strong> (Cota PM = ${fmtBR(cotaPM)} m)</div>`,
      `<div class="hl-step is-final">4) Cota final: Cota B = ${fmtBR(cotaA)} + (${sign}${fmtBR(deltaH)}) = <strong>${fmtBR(cotaB)} m</strong></div>`,
    ].join('');
  }

  function renderTacheo(opts) {
    ui.title.textContent = 'Taqueometria & Mira Falante (K = 100)';
    ui.resLbl.innerHTML = 'Distância Horizontal (D<sub>H</sub>)';
    const fs = parseNum(inputs.tFs), fi = parseNum(inputs.tFi), zDeg = parseNum(inputs.tZ);
    if (fs === null || fi === null || zDeg === null) return showWarn('Preencha FS, FI e o ângulo Zenital Z.');
    if (fs <= fi) return showWarn('FS precisa ser maior que FI (FS > FI) para calcular a distância.');
    if (zDeg <= 0 || zDeg >= 180) return showWarn('Informe um ângulo Zenital Z entre 1° e 179°.');

    const fm = (fs + fi) / 2;
    const diff = fs - fi;
    const g100 = 100 * diff;
    const sinZ = Math.sin(zDeg * DEG);
    const sin2 = sinZ * sinZ;
    const dh = g100 * sin2;

    ui.pill.classList.remove('is-warn');
    ui.pill.textContent = Math.abs(zDeg - 90) < 0.05 ? `Visada Horizontal (Z = 90°) · FM = ${fmtBR(fm)} m` : `Visada Inclinada (Z = ${fmtBR(zDeg, 1)}°) · FM = ${fmtBR(fm)} m`;
    ui.resVal.textContent = `${fmtBR(dh)} m`;
    renderSvg(drawTacheoSvg({ fs, fm, fi, zDeg, dh }), opts);
    ui.steps.innerHTML = [
      `<div class="hl-step is-t1">1) ${tag('is-t1', 'Conferência e intervalo')}: FM = (${fmtBR(fs)} + ${fmtBR(fi)}) ÷ 2 = ${tag('is-t1', `${fmtBR(fm)} m`)} · FS − FI = ${tag('is-t1', `${fmtBR(diff)} m`)}</div>`,
      `<div class="hl-step is-t2">2) ${tag('is-t2', `Fator trigonométrico Z = ${fmtBR(zDeg, 1)}°`)}: sen(${fmtBR(zDeg, 1)}°) = ${sinZ.toFixed(4).replace('.', ',')} → ${tag('is-t2', `sen²(Z) = ${sin2.toFixed(4).replace('.', ',')}`)}</div>`,
      `<div class="hl-step is-final">3) Distância horizontal: D<sub>H</sub> = 100 × ${tag('is-t1', fmtBR(diff))} × ${tag('is-t2', sin2.toFixed(4).replace('.', ','))} = <strong>${fmtBR(dh)} m</strong></div>`,
    ].join('');
  }

  function update(opts = {}) {
    if (mode === 'simple') renderSimple(opts);
    else if (mode === 'compound') renderCompound(opts);
    else renderTacheo(opts);
  }

  function setMode(next, { animate = true, erasePrev = true } = {}) {
    clearTimeout(inputDebounce);
    mode = panels[next] ? next : 'simple';
    modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
    Object.entries(panels).forEach(([k, el]) => {
      const hide = k !== mode;
      el.hidden = hide;
      el.classList.toggle('is-hidden', hide);
    });
    update({ animate, erasePrev });
  }

  function applyDefaults(m) {
    clearTimeout(inputDebounce);
    const d = DEFAULTS[m];
    if (m === 'simple') { inputs.sCota.value = d.cotaA; inputs.sRe.value = d.re; inputs.sVa.value = d.vante; }
    else if (m === 'compound') {
      inputs.cCota.value = d.cotaA; inputs.cRe1.value = d.re1; inputs.cVa1.value = d.va1;
      inputs.cRe2.value = d.re2; inputs.cVa2.value = d.va2;
    } else { inputs.tFs.value = d.fs; inputs.tFi.value = d.fi; inputs.tZ.value = d.z; }
    update({ animate: true, erasePrev: true });
  }

  function hydrateFromUrl() {
    const p = new URLSearchParams(window.location.search);
    const m = p.get('mode');
    const setIf = (key, el, dec = 2) => {
      const raw = p.get(key);
      if (raw !== null && Number.isFinite(Number(raw))) el.value = fmtBR(Number(raw), dec);
    };
    if (m === 'simple') {
      setIf('cotaA', inputs.sCota); setIf('re', inputs.sRe); setIf('vante', inputs.sVa);
      setMode('simple', { animate: true, erasePrev: false });
    } else if (m === 'compound') {
      setIf('cotaA', inputs.cCota); setIf('re1', inputs.cRe1); setIf('va1', inputs.cVa1);
      setIf('re2', inputs.cRe2); setIf('va2', inputs.cVa2);
      setMode('compound', { animate: true, erasePrev: false });
    } else if (m === 'tacheo') {
      setIf('fs', inputs.tFs); setIf('fi', inputs.tFi); setIf('z', inputs.tZ, 1);
      setMode('tacheo', { animate: true, erasePrev: false });
    } else {
      setMode('simple', { animate: true, erasePrev: false });
    }
  }

  modeBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode, { animate: true, erasePrev: true })));
  Object.values(inputs).forEach((el) => el.addEventListener('input', () => {
    clearTimeout(inputDebounce);
    inputDebounce = setTimeout(() => update({ animate: false }), 320);
  }));
  ui.btnReset.addEventListener('click', () => applyDefaults(mode));
  hydrateFromUrl();
}

enforcePhaseAccess('altimetria').then((ok) => { if (ok) initLab(); });
