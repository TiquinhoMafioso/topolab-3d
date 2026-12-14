import { recordPhaseVisit } from '../hub.js';
import { getBiome, pickRandomBiome } from './biomes.js';
import { Scene25D } from './scene25d.js';
import { TrigOverlay } from './trigOverlay.js';
import { updateScopeHud } from './scopeView.js';
import { initPracticeMode } from './practiceApp.js';
import { mountCompanyUi } from '../companyUi.js';

/**
 * Fase 01 — Controlador do Laboratório de Trigonometria & Teodolito (2.5D HD-2D).
 * Conecta o seletor de biomas temáticos, controles da sidebar, Laboratório de Fórmulas
 * exato (Δh + hᵢ = H), cena Three.js 2.5D e overlay técnico 3D→2D.
 */

recordPhaseVisit('fase1');

const DEFAULTS = {
  D: 30.0,
  H: 22.0,
  hi: 1.5,
  lockToRoof: true,
  showZenith: false,
  showTrig: true,
  showGrid: true,
};

function computeExactLockAngleDeg(D, H, hi) {
  const dh = Math.max(0, H - hi);
  const deg = (Math.atan2(dh, D) * 180) / Math.PI;
  return Math.max(0, Math.min(82, deg));
}

const state = {
  ...DEFAULTS,
  alphaDeg: computeExactLockAngleDeg(DEFAULTS.D, DEFAULTS.H, DEFAULTS.hi),
  biomeMode: 'campus', // 'random' | 'campus' | 'lighthouse' | 'canyon' | 'ruins'
  activeBiome: getBiome('campus'),
};

const el = {
  biomePills: document.querySelectorAll('.biome-pill[data-biome]'),
  btnRollBiome: document.getElementById('btn-roll-biome'),
  biomeActiveMeta: document.getElementById('biome-active-meta'),
  sliderDist: document.getElementById('slider-dist'),
  valDist: document.getElementById('val-dist'),
  sliderHeight: document.getElementById('slider-height'),
  valHeight: document.getElementById('val-height'),
  sliderHi: document.getElementById('slider-hi'),
  valHi: document.getElementById('val-hi'),
  sliderAlpha: document.getElementById('slider-alpha'),
  valAlpha: document.getElementById('val-alpha'),
  chkLockRoof: document.getElementById('chk-lock-roof'),
  chkZenith: document.getElementById('chk-zenith'),
  chkTrig: document.getElementById('chk-trig'),
  chkGrid: document.getElementById('chk-grid'),
  btnReset: document.getElementById('btn-f1-reset'),
  aimStatusPill: document.getElementById('aim-status-pill'),
  zenithPill: document.getElementById('formula-zenith-pill'),
  scopeHud: document.getElementById('scope-hud'),
  scopeStatusPill: document.getElementById('scope-status-pill'),
  eqTanLive: document.getElementById('eq-tan-live'),
  eqHtotalLive: document.getElementById('eq-htotal-live'),
  eqRoofDiff: document.getElementById('eq-roof-diff'),
  eqHypLive: document.getElementById('eq-hyp-live'),
  eqSinCosLive: document.getElementById('eq-sincos-live'),
};

let latestMetrics = null;

function computeMetrics() {
  if (state.lockToRoof) {
    state.alphaDeg = computeExactLockAngleDeg(state.D, state.H, state.hi);
  }
  const rad = (state.alphaDeg * Math.PI) / 180;
  const tanA = state.lockToRoof && state.alphaDeg < 82
    ? Math.max(0, state.H - state.hi) / state.D
    : Math.tan(rad);
  const deltaH = state.D * tanA;
  const hTotal = deltaH + state.hi;
  const L = Math.hypot(state.D, deltaH);
  const sinA = L > 1e-9 ? deltaH / L : 0;
  const cosA = L > 1e-9 ? state.D / L : 1;
  const zenithDeg = 90 - state.alphaDeg;
  const diffRoof = hTotal - state.H;
  return { rad, tanA, sinA, cosA, deltaH, hTotal, L, zenithDeg, diffRoof };
}

const overlay = new TrigOverlay(document.getElementById('trig-overlay-canvas'));

const scene25d = new Scene25D(
  document.getElementById('scene-3d-mount'),
  document.getElementById('scope-canvas'),
  state.activeBiome,
  {
    onChangeDist: (d) => { state.D = d; syncAll(); },
    onChangeHeight: (h) => { state.H = h; syncAll(); },
    onChangeAngle: (deg) => { state.lockToRoof = false; state.alphaDeg = deg; syncAll(); },
    onFrame: (scene) => {
      if (latestMetrics) overlay.render(scene, state, latestMetrics);
    },
  }
);

function syncBiomeUI() {
  el.biomePills.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.biome === state.biomeMode);
  });
  const b = state.activeBiome;
  el.biomeActiveMeta.textContent = `${b.name} · ${b.subtitle}`;
}

function applyBiomeSelection(mode) {
  state.biomeMode = mode;
  state.activeBiome = mode === 'random'
    ? pickRandomBiome(state.activeBiome.id)
    : getBiome(mode);
  // Atualiza apenas cenário/texturas preservando D, H, hi e α intactos
  scene25d.setBiome(state.activeBiome);
  syncBiomeUI();
  syncAll();
}

function syncAll() {
  const m = computeMetrics();
  latestMetrics = m;

  el.sliderDist.value = state.D.toFixed(1);
  el.valDist.textContent = `${state.D.toFixed(1)} m`;

  el.sliderHeight.value = state.H.toFixed(1);
  el.valHeight.textContent = `${state.H.toFixed(1)} m`;

  el.sliderHi.value = state.hi.toFixed(2);
  el.valHi.textContent = `${state.hi.toFixed(2)} m`;

  el.sliderAlpha.value = state.alphaDeg.toFixed(1);
  el.valAlpha.textContent = `${state.alphaDeg.toFixed(1)}°`;
  el.chkLockRoof.checked = state.lockToRoof;

  el.aimStatusPill.classList.toggle('is-free', !state.lockToRoof);
  el.aimStatusPill.textContent = state.lockToRoof
    ? 'Mira travada no topo'
    : `Mira livre (α = ${state.alphaDeg.toFixed(1)}°)`;

  el.zenithPill.hidden = !state.showZenith;
  el.zenithPill.textContent = `Ângulo Zenital: Z = 90° − ${state.alphaDeg.toFixed(1)}° = ${m.zenithDeg.toFixed(1)}°`;

  el.eqTanLive.innerHTML =
    `<span class="c-emerald">Δh</span> = <span class="c-blue">${state.D.toFixed(1)}</span> × tan(<span class="c-amber">${state.alphaDeg.toFixed(2)}°</span>) ` +
    `= ${state.D.toFixed(1)} × ${m.tanA.toFixed(4)} = <strong class="c-emerald">${m.deltaH.toFixed(2)} m</strong>`;

  el.eqHtotalLive.innerHTML =
    `H<sub>total</sub> = <span class="c-emerald">${m.deltaH.toFixed(2)} m</span> + ` +
    `<span class="c-rose hi-pill">${state.hi.toFixed(2)} m</span> = <strong class="c-dark">${m.hTotal.toFixed(2)} m</strong>`;

  const tgt = state.activeBiome.targetLabel.toLowerCase();
  if (Math.abs(m.diffRoof) <= 0.12) {
    el.eqRoofDiff.textContent = `Visada alinhada ao topo (${tgt}: H real = ${state.H.toFixed(2)} m).`;
  } else if (m.diffRoof > 0) {
    el.eqRoofDiff.textContent = `Mira ${m.diffRoof.toFixed(2)} m acima do topo (${state.H.toFixed(1)} m).`;
  } else {
    el.eqRoofDiff.textContent = `Mira ${Math.abs(m.diffRoof).toFixed(2)} m abaixo do topo (${state.H.toFixed(1)} m).`;
  }

  el.eqHypLive.innerHTML =
    `<span class="c-amber">L</span> = √(<span class="c-blue">${state.D.toFixed(1)}²</span> + ` +
    `<span class="c-emerald">${m.deltaH.toFixed(2)}²</span>) = <strong class="c-amber">${m.L.toFixed(2)} m</strong>`;

  el.eqSinCosLive.innerHTML =
    `<span>sen(α) = <b class="c-emerald">Δh</b>/<b class="c-amber">L</b> = ${m.sinA.toFixed(3)}</span>` +
    `<span>cos(α) = <b class="c-blue">D</b>/<b class="c-amber">L</b> = ${m.cosA.toFixed(3)}</span>`;

  updateScopeHud(el.scopeHud, el.scopeStatusPill, state, m);
  scene25d.update(state, m);
}

// Eventos de bioma
el.biomePills.forEach((btn) => {
  btn.addEventListener('click', () => applyBiomeSelection(btn.dataset.biome));
});

el.btnRollBiome.addEventListener('click', () => {
  state.activeBiome = pickRandomBiome(state.activeBiome.id);
  state.biomeMode = 'random';
  scene25d.setBiome(state.activeBiome);
  syncBiomeUI();
  syncAll();
});

// Eventos dos controles trigonométricos
el.sliderDist.addEventListener('input', (e) => { state.D = Number(e.target.value); syncAll(); });
el.sliderHeight.addEventListener('input', (e) => { state.H = Number(e.target.value); syncAll(); });
el.sliderHi.addEventListener('input', (e) => { state.hi = Number(e.target.value); syncAll(); });
el.sliderAlpha.addEventListener('input', (e) => { state.lockToRoof = false; state.alphaDeg = Number(e.target.value); syncAll(); });
el.chkLockRoof.addEventListener('change', (e) => { state.lockToRoof = e.target.checked; syncAll(); });
el.chkZenith.addEventListener('change', (e) => { state.showZenith = e.target.checked; syncAll(); });
el.chkTrig.addEventListener('change', (e) => { state.showTrig = e.target.checked; syncAll(); });
el.chkGrid.addEventListener('change', (e) => { state.showGrid = e.target.checked; syncAll(); });

el.btnReset.addEventListener('click', () => {
  Object.assign(state, DEFAULTS);
  el.chkZenith.checked = state.showZenith;
  el.chkTrig.checked = state.showTrig;
  el.chkGrid.checked = state.showGrid;
  syncAll();
});

syncBiomeUI();
syncAll();
mountCompanyUi(document.querySelector('.f1-top-actions'), 'prepend');
initPracticeMode();
