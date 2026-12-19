import { recordPhaseVisit } from '../hub.js';
import { enforcePhaseAccess } from '../phaseLocks.js';
import {
  EXAMPLE_OFFSETS,
  transportPoint,
  buildTraverseSurvey,
} from './planimetryMath.js';
import { PlanimetryCanvas } from './planimetryCanvas.js';

/**
 * Fase 02 — Controlador do Laboratório de Planimetria & Marco (M₀).
 * Gerencia marco de referência, lançamento de vértices (Azimute/Distância ou clique),
 * caderneta de campo clicável, box de fórmulas (Transporte & Gauss) e Canvas 2D.
 */

enforcePhaseAccess('fase2').then((ok) => { if (ok) recordPhaseVisit('fase2'); });

const state = {
  marco: { E: 100, N: 100 },
  points: [], // [{ E, N }, ...] para P1, P2, ...
  selectedLegIdx: 0,
  showAzimuths: true,
  showProjections: true,
  closePolygon: true,
  snapGrid: true,
};

const el = {
  inputE0: document.getElementById('input-e0'),
  inputN0: document.getElementById('input-n0'),
  inputAz: document.getElementById('input-az'),
  inputDist: document.getElementById('input-dist'),
  previewNextPt: document.getElementById('preview-next-pt'),
  btnAddVertex: document.getElementById('btn-add-vertex'),
  btnLoadExample: document.getElementById('btn-load-example'),
  btnFitView: document.getElementById('btn-fit-view'),
  btnClearPoints: document.getElementById('btn-clear-points'),
  chkAzimuths: document.getElementById('chk-azimuths'),
  chkProjections: document.getElementById('chk-projections'),
  chkClose: document.getElementById('chk-close'),
  chkSnap: document.getElementById('chk-snap'),
  statAreaM2: document.getElementById('stat-area-m2'),
  statAreaHa: document.getElementById('stat-area-ha'),
  statPerimeter: document.getElementById('stat-perimeter'),
  statVertices: document.getElementById('stat-vertices'),
  hudCoords: document.getElementById('hud-coords'),
  cadernetaBody: document.getElementById('caderneta-body'),
  formulaLegTitle: document.getElementById('formula-leg-title'),
  formulaTransportLive: document.getElementById('formula-transport-live'),
  formulaGaussLive: document.getElementById('formula-gauss-live'),
};

function getLastOrigin() {
  if (state.points.length === 0) return state.marco;
  return state.points[state.points.length - 1];
}

function updateNextPointPreview() {
  const origin = getLastOrigin();
  const az = Number(el.inputAz.value) || 0;
  const dist = Math.max(0.5, Number(el.inputDist.value) || 0);
  const res = transportPoint(origin.E, origin.N, az, dist);
  const nextLbl = `P${state.points.length + 1}`;
  el.previewNextPt.textContent = `${nextLbl}: E ${res.E.toFixed(2)} m · N ${res.N.toFixed(2)} m`;
}

const mapView = new PlanimetryCanvas(document.getElementById('planimetry-canvas'), {
  onClickAddVertex: (E, N) => {
    state.points.push({ E, N });
    state.selectedLegIdx = state.points.length - 1;
    syncAll();
  },
  onMoveVertex: (pointIdx, E, N) => {
    if (!state.points[pointIdx]) return;
    state.points[pointIdx].E = E;
    state.points[pointIdx].N = N;
    state.selectedLegIdx = pointIdx;
    syncAll();
  },
  onSelectLeg: (legIdx) => {
    state.selectedLegIdx = legIdx;
    syncAll();
  },
  onHoverCoords: (E, N) => {
    if (E === null || N === null) {
      el.hudCoords.hidden = true;
    } else {
      el.hudCoords.textContent = `E: ${E.toFixed(1)} m · N: ${N.toFixed(1)} m`;
      el.hudCoords.hidden = false;
    }
  },
});

function renderCaderneta(survey) {
  el.cadernetaBody.innerHTML = '';

  // Linha inicial do Marco M0
  const trM0 = document.createElement('tr');
  trM0.innerHTML = `
    <td>M₀ (Marco)</td>
    <td>—</td><td>—</td><td>—</td><td>—</td>
    <td>${state.marco.E.toFixed(2)}</td>
    <td>${state.marco.N.toFixed(2)}</td>
    <td></td>
  `;
  el.cadernetaBody.appendChild(trM0);

  if (survey.legs.length === 0) {
    const empty = document.createElement('tr');
    empty.innerHTML = '<td colspan="8" style="text-align:center;color:#64748b;padding:12px;">Clique no mapa ou use "+ Adicionar Vértice" para iniciar a poligonal.</td>';
    el.cadernetaBody.appendChild(empty);
    return;
  }

  for (const leg of survey.legs) {
    const tr = document.createElement('tr');
    if (leg.legIndex === state.selectedLegIdx) tr.classList.add('is-selected');
    if (leg.isClosing) tr.classList.add('is-closing');

    const signE = leg.dE >= 0 ? '+' : '';
    const signN = leg.dN >= 0 ? '+' : '';
    const delBtn = leg.isClosing
      ? ''
      : `<button type="button" class="row-del-btn" data-del="${leg.pointIdx}" title="Remover ${leg.to.label}">&times;</button>`;

    tr.innerHTML = `
      <td>${leg.label}</td>
      <td>${leg.az.toFixed(1)}°</td>
      <td>${leg.distance.toFixed(2)}</td>
      <td class="c-emerald">${signE}${leg.dE.toFixed(2)}</td>
      <td class="c-rose">${signN}${leg.dN.toFixed(2)}</td>
      <td>${leg.to.E.toFixed(2)}</td>
      <td>${leg.to.N.toFixed(2)}</td>
      <td>${delBtn}</td>
    `;

    tr.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-del]');
      if (btn) {
        const idx = Number(btn.dataset.del);
        state.points.splice(idx, 1);
        state.selectedLegIdx = Math.max(0, Math.min(state.selectedLegIdx, state.points.length - 1));
        syncAll();
        return;
      }
      state.selectedLegIdx = leg.legIndex;
      syncAll();
    });

    el.cadernetaBody.appendChild(tr);
  }
}

function renderFormulas(survey) {
  const leg = survey.legs[state.selectedLegIdx] || survey.legs[0] || null;
  if (!leg) {
    el.formulaLegTitle.textContent = 'Nenhum trecho lançado';
    el.formulaTransportLive.textContent = 'Clique no mapa ou adicione um vértice por Azimute e Distância.';
  } else {
    const rad = (leg.az * Math.PI) / 180;
    const signE = leg.dE >= 0 ? '+' : '';
    const signN = leg.dN >= 0 ? '+' : '';
    el.formulaLegTitle.textContent = `Trecho ${leg.label} (Rumo ${leg.bearing})`;
    el.formulaTransportLive.innerHTML =
      `<span class="c-emerald">ΔE</span> = ${leg.distance.toFixed(2)} · sen(${leg.az.toFixed(1)}°) = ${leg.distance.toFixed(2)} · ${Math.sin(rad).toFixed(3)} = <strong class="c-emerald">${signE}${leg.dE.toFixed(2)} m</strong><br>` +
      `<span class="c-rose">ΔN</span> = ${leg.distance.toFixed(2)} · cos(${leg.az.toFixed(1)}°) = ${leg.distance.toFixed(2)} · ${Math.cos(rad).toFixed(3)} = <strong class="c-rose">${signN}${leg.dN.toFixed(2)} m</strong>`;
  }

  if (!survey.isClosed) {
    el.formulaGaussLive.textContent = 'Ative "Fechar Poligonal" com ao menos 3 vértices (M₀, P1, P2) para calcular a área.';
  } else {
    const g = survey.gauss;
    el.formulaGaussLive.innerHTML =
      `Σ(Eᵢ·Nᵢ₊₁) = <strong>${g.sumEN.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</strong> · ` +
      `Σ(Nᵢ·Eᵢ₊₁) = <strong>${g.sumNE.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}</strong><br>` +
      `A = ½ · |${g.diff.toLocaleString('pt-BR', { maximumFractionDigits: 1 })}| = <strong class="c-blue">${g.areaM2.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m²</strong> (${g.areaHa.toFixed(4)} ha)`;
  }
}

function syncAll() {
  const survey = buildTraverseSurvey(state.marco, state.points, state.closePolygon);
  if (state.selectedLegIdx >= survey.legs.length) {
    state.selectedLegIdx = Math.max(0, survey.legs.length - 1);
  }

  // Resumo planimétrico na sidebar
  el.statAreaM2.textContent = survey.isClosed
    ? `${survey.gauss.areaM2.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} m²`
    : '—';
  el.statAreaHa.textContent = survey.isClosed ? `${survey.gauss.areaHa.toFixed(4)} ha` : 'Poligonal aberta';
  el.statPerimeter.textContent = `${survey.perimeter.toFixed(2)} m`;
  el.statVertices.textContent = `${survey.vertices.length} ${survey.vertices.length === 1 ? 'vértice (M₀)' : 'vértices'}`;

  updateNextPointPreview();
  renderCaderneta(survey);
  renderFormulas(survey);
  mapView.render(state, survey);
}

function loadExampleLot() {
  state.points = EXAMPLE_OFFSETS.map((o) => ({
    E: state.marco.E + o.dE,
    N: state.marco.N + o.dN,
  }));
  state.selectedLegIdx = 0;
  state.closePolygon = true;
  el.chkClose.checked = true;
  const survey = buildTraverseSurvey(state.marco, state.points, state.closePolygon);
  syncAll();
  mapView.fitToVertices(survey.vertices);
}

// Eventos
function updateMarco(newE, newN) {
  const dE = newE - state.marco.E;
  const dN = newN - state.marco.N;
  state.marco.E = newE;
  state.marco.N = newN;
  // Translada a poligonal junto com o Marco M₀ preservando azimutes e distâncias
  state.points.forEach((p) => {
    p.E += dE;
    p.N += dN;
  });
  const survey = buildTraverseSurvey(state.marco, state.points, state.closePolygon);
  syncAll();
  mapView.fitToVertices(survey.vertices);
}

el.inputE0.addEventListener('change', () => {
  const v = Number(el.inputE0.value);
  if (Number.isFinite(v)) updateMarco(v, state.marco.N);
});
el.inputN0.addEventListener('change', () => {
  const v = Number(el.inputN0.value);
  if (Number.isFinite(v)) updateMarco(state.marco.E, v);
});

el.inputAz.addEventListener('input', updateNextPointPreview);
el.inputDist.addEventListener('input', updateNextPointPreview);

el.btnAddVertex.addEventListener('click', () => {
  const origin = getLastOrigin();
  const az = Number(el.inputAz.value) || 0;
  const dist = Math.max(0.5, Number(el.inputDist.value) || 10);
  const res = transportPoint(origin.E, origin.N, az, dist);
  state.points.push({
    E: Math.round(res.E * 100) / 100,
    N: Math.round(res.N * 100) / 100,
  });
  state.selectedLegIdx = state.points.length - 1;
  const survey = buildTraverseSurvey(state.marco, state.points, state.closePolygon);
  syncAll();
  mapView.fitToVertices(survey.vertices);
});

el.btnLoadExample.addEventListener('click', loadExampleLot);
el.btnFitView.addEventListener('click', () => {
  const survey = buildTraverseSurvey(state.marco, state.points, state.closePolygon);
  mapView.fitToVertices(survey.vertices);
});
el.btnClearPoints.addEventListener('click', () => {
  state.points = [];
  state.selectedLegIdx = 0;
  const survey = buildTraverseSurvey(state.marco, state.points, state.closePolygon);
  syncAll();
  mapView.fitToVertices(survey.vertices);
});

el.chkAzimuths.addEventListener('change', (e) => { state.showAzimuths = e.target.checked; syncAll(); });
el.chkProjections.addEventListener('change', (e) => { state.showProjections = e.target.checked; syncAll(); });
el.chkClose.addEventListener('change', (e) => { state.closePolygon = e.target.checked; syncAll(); });
el.chkSnap.addEventListener('change', (e) => { state.snapGrid = e.target.checked; });

// Carrega o lote exemplo de 4 vértices na abertura para visualização imediata
loadExampleLot();
