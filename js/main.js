import { TerrainModel, WORLD_SIZE } from './terrain.js';
import { View3D } from './view3d.js';
import { View2D } from './view2d.js';
import { ViewProfile } from './viewProfile.js';
import { evaluateChallenge } from './challenges.js';
import { exportTerrainSTL, exportSheetPNG } from './exporter.js';
import { BuildingLibrary, getSectionBuildingSlices } from './buildings.js';
import { BuildingEditor } from './buildingEditor.js';
import { applyBuildingPlateau } from './implantation.js';
import { recordPhaseVisit } from './hub.js';
import { enforcePhaseAccess } from './phaseLocks.js';

enforcePhaseAccess('fase3').then((ok) => { if (ok) recordPhaseVisit('fase3'); });

/**
 * Estado global sincronizado entre Top Bar, Sidebar, Desafios e os 4 painéis.
 */
const state = {
  tool: 'escavar',       // 'escavar' | 'elevar' | 'aplainar'
  brushRadius: 12,       // metros (4..30)
  brushIntensity: 0.40,  // 0.05..1.0
  posAA: 0.5,            // 0..1 (posição Norte-Sul do corte longitudinal A-A')
  posBB: 0.5,            // 0..1 (posição Oeste-Leste do corte transversal B-B')
  contourInterval: 1,    // 1 m (mestra 5 m) ou 2 m (mestra 10 m)
  mode: 'free',          // 'free' | 'plateau' | 'ramp'
  rampSlopeLimit: 12,    // % limite de declividade média no Desafio 2
};

const terrain = new TerrainModel('colina_vale');
const buildingLib = new BuildingLibrary();

// Elementos de UI
const el = {
  // Top Bar
  modeTabs: document.querySelectorAll('.mode-tab[data-mode]'),
  btnOpenGuide: document.getElementById('btn-open-guide'),
  btnHelp: document.getElementById('btn-help'),
  btnReset: document.getElementById('btn-reset'),
  btnExportToggle: document.getElementById('btn-export-toggle'),
  exportMenu: document.getElementById('export-menu'),
  btnExportStl: document.getElementById('btn-export-stl'),
  btnExportPng: document.getElementById('btn-export-png'),

  // Sidebar — Bloco 1
  toolBtns: document.querySelectorAll('.tool-btn'),
  sliderRadius: document.getElementById('slider-radius'),
  valRadius: document.getElementById('val-radius'),
  sliderIntensity: document.getElementById('slider-intensity'),
  valIntensity: document.getElementById('val-intensity'),

  // Sidebar — Bloco 2
  sliderAA: document.getElementById('slider-aa'),
  valAA: document.getElementById('val-aa'),
  sliderBB: document.getElementById('slider-bb'),
  valBB: document.getElementById('val-bb'),
  subAA: document.getElementById('sub-aa'),
  subBB: document.getElementById('sub-bb'),

  // Sidebar — Bloco 3
  selectPreset: document.getElementById('select-preset'),
  selectInterval: document.getElementById('select-interval'),
  chkHypso: document.getElementById('chk-hypso'),
  chkPlanes: document.getElementById('chk-planes'),
  chkWireframe: document.getElementById('chk-wireframe'),

  // Sidebar — Bloco 4 (Métricas Didáticas)
  statCut: document.getElementById('stat-cut'),
  statFill: document.getElementById('stat-fill'),
  statNet: document.getElementById('stat-net'),
  statMinMaxMini: document.getElementById('stat-minmax-mini'),
  balanceBar: document.querySelector('.balance-bar'),
  barCut: document.getElementById('bar-cut'),
  barFill: document.getElementById('bar-fill'),
  didacticTip: document.getElementById('didactic-tip'),
  didacticTipText: document.getElementById('didactic-tip-text'),

  // Faixa de Desafios
  challengeBar: document.getElementById('challenge-bar'),
  challengeBadge: document.getElementById('challenge-badge'),
  challengeTitle: document.getElementById('challenge-title'),
  challengeDesc: document.getElementById('challenge-desc'),
  challengeMetrics: document.getElementById('challenge-metrics'),
  challengeRampCtrl: document.getElementById('challenge-ramp-ctrl'),
  selectRampLimit: document.getElementById('select-ramp-limit'),

  // Painel 1 (Controles 3D)
  btnCamIso: document.getElementById('btn-cam-iso'),
  btnModeOrbit: document.getElementById('btn-mode-orbit'),
  btnCurves3d: document.getElementById('btn-curves-3d'),
  btnGrid3d: document.getElementById('btn-grid-3d'),

  // HUDs, Modal e Toast
  hud3d: document.getElementById('hud-3d'),
  hud2d: document.getElementById('hud-2d'),
  guideModal: document.getElementById('guide-modal'),
  btnCloseGuide: document.getElementById('btn-close-guide'),
  btnGuideOk: document.getElementById('btn-guide-ok'),
  toastMsg: document.getElementById('toast-msg'),

  // Sidebar — Bloco 5 (Edificações)
  bldCountBadge: document.getElementById('bld-count-badge'),
  btnNewBuilding: document.getElementById('btn-new-building'),
  bldList: document.getElementById('bld-list'),
  bldInspector: document.getElementById('bld-inspector'),
  bldSelName: document.getElementById('bld-sel-name'),
  bldSelInfo: document.getElementById('bld-sel-info'),
  sliderBldX: document.getElementById('slider-bld-x'),
  valBldX: document.getElementById('val-bld-x'),
  sliderBldY: document.getElementById('slider-bld-y'),
  valBldY: document.getElementById('val-bld-y'),
  sliderBldRot: document.getElementById('slider-bld-rot'),
  valBldRot: document.getElementById('val-bld-rot'),
  sliderBldZ: document.getElementById('slider-bld-z'),
  valBldZ: document.getElementById('val-bld-z'),
  bldPresetBtns: document.querySelectorAll('.bld-preset-btn[data-z-preset]'),
  bldSupportBtns: document.querySelectorAll('.bld-seg-btn[data-support]'),
  sliderBldMargin: document.getElementById('slider-bld-margin'),
  valBldMargin: document.getElementById('val-bld-margin'),
  bldSlopeBtns: document.querySelectorAll('.bld-slope-btn[data-slope]'),
  btnApplyPlateau: document.getElementById('btn-apply-plateau'),
  btnUndoPlateau: document.getElementById('btn-undo-plateau'),
  chkBldTransparent: document.getElementById('chk-bld-transparent'),
};

// ===== INICIALIZAÇÃO DOS 4 PAINÉIS =====
const viewAA = new ViewProfile(document.getElementById('canvas-aa'), {
  startLabel: 'A',
  endLabel: "A'",
  accent: '#d93829',
  crossLabel: "B-B'",
  crossAccent: '#1e66d0',
});

const viewBB = new ViewProfile(document.getElementById('canvas-bb'), {
  startLabel: 'B',
  endLabel: "B'",
  accent: '#1e66d0',
  crossLabel: "A-A'",
  crossAccent: '#d93829',
});

let view3d;
let view2d;
let latestStats = terrain.getStats();
let latestChallenge = { mode: 'free', passed: false };
let lastPlateauSnapshot = null;

function handleHover(source, u, v) {
  if (u === null || v === null) {
    el.hud3d.hidden = true;
    el.hud2d.hidden = true;
    if (source === '3d' && view2d) {
      view2d.setExternalHover(null);
    }
    return;
  }

  const x = (u * WORLD_SIZE).toFixed(1);
  const y = (v * WORLD_SIZE).toFixed(1);
  const zCurr = terrain.sampleCurrent(u, v);
  const zOrig = terrain.sampleOriginal(u, v);
  const delta = zCurr - zOrig;
  const deltaStr = Math.abs(delta) >= 0.05 ? ` (${delta > 0 ? '+' : ''}${delta.toFixed(1)} m)` : '';
  const text = `X: ${x} m · Y: ${y} m · Cota: ${zCurr.toFixed(1)} m${deltaStr}`;

  if (source === '3d') {
    el.hud3d.textContent = text;
    el.hud3d.hidden = false;
    el.hud2d.hidden = true;
    if (view2d) view2d.setExternalHover({ u, v });
  } else {
    el.hud2d.textContent = text;
    el.hud2d.hidden = false;
    el.hud3d.hidden = true;
  }
}

let syncScheduled = false;
function scheduleTerrainSync() {
  if (syncScheduled) return;
  syncScheduled = true;
  requestAnimationFrame(() => {
    syncScheduled = false;
    syncAllViews(true);
  });
}

function handleSculpt(u, v, dt) {
  const changed = terrain.applyBrush(
    state.tool,
    u,
    v,
    state.brushRadius,
    state.brushIntensity,
    dt
  );
  if (changed) {
    scheduleTerrainSync();
  }
}

view3d = new View3D(document.getElementById('view3d-mount'), terrain, state, {
  onSculpt: (u, v, dt) => handleSculpt(u, v, dt),
  onHover: (u, v) => handleHover('3d', u, v),
});

view2d = new View2D(document.getElementById('canvas-2d'), terrain, state, {
  onSculpt: (u, v, dt) => handleSculpt(u, v, dt),
  onHover: (u, v) => handleHover('2d', u, v),
  onBuildingSelect: (id) => {
    buildingLib.select(id);
    syncBuildingsUI();
    syncBuildingsViews();
  },
  onBuildingMove: (id, x, y) => {
    buildingLib.patch(id, { x, y });
    syncBuildingInspectorValues();
    syncBuildingsViews();
  },
});

// Escultura contínua ao manter o mouse pressionado na Planta 2D
let last2DTime = performance.now();
function loop2DSculpt() {
  const now = performance.now();
  const dt = Math.min(2.2, (now - last2DTime) / 16.67);
  last2DTime = now;
  if (view2d.isSculpting && view2d.hoverUV) {
    handleSculpt(view2d.hoverUV.u, view2d.hoverUV.v, dt * 0.65);
  }
  requestAnimationFrame(loop2DSculpt);
}
requestAnimationFrame(loop2DSculpt);

// ===== SINCRONIZAÇÃO CENTRAL =====
function syncProfiles() {
  const profAA = terrain.getProfileAA(state.posAA, 120);
  const profBB = terrain.getProfileBB(state.posBB, 120);
  const slicesAA = getSectionBuildingSlices(
    buildingLib.items,
    'AA',
    state.posAA * WORLD_SIZE,
    buildingLib.selectedId
  );
  const slicesBB = getSectionBuildingSlices(
    buildingLib.items,
    'BB',
    state.posBB * WORLD_SIZE,
    buildingLib.selectedId
  );
  viewAA.update(profAA, state.posBB, slicesAA);
  // B fica no Sul (v=1) e B' no Norte (v=0), então o cruzamento com A-A' fica em 1 - posAA
  viewBB.update(profBB, 1 - state.posAA, slicesBB);
}

function syncBuildingsViews() {
  view3d.syncBuildings(buildingLib.items, buildingLib.selectedId);
  view2d.setBuildings(buildingLib.items, buildingLib.selectedId);
  view2d.render();
  syncProfiles();
}

function syncBuildingInspectorValues() {
  const sel = buildingLib.getSelected();
  if (!sel) {
    el.bldInspector.hidden = true;
    return;
  }
  el.bldInspector.hidden = false;
  el.bldSelName.textContent = sel.name;
  el.bldSelInfo.textContent = `${sel.area.toFixed(0)} m² · ${sel.floors} pav (${(sel.floors * sel.floorHeight).toFixed(1)} m)`;

  el.sliderBldX.value = sel.x.toFixed(1);
  el.valBldX.textContent = `${sel.x.toFixed(1)} m`;
  el.sliderBldY.value = sel.y.toFixed(1);
  el.valBldY.textContent = `${sel.y.toFixed(1)} m`;
  el.sliderBldRot.value = String(Math.round(sel.rotation));
  el.valBldRot.textContent = `${Math.round(sel.rotation)}°`;
  el.sliderBldZ.value = sel.z.toFixed(1);
  el.valBldZ.textContent = `+${sel.z.toFixed(1)} m`;
  el.chkBldTransparent.checked = sel.transparent3d;

  const mode = sel.supportMode || 'free';
  el.bldSupportBtns.forEach((btn) => btn.classList.toggle('active', btn.dataset.support === mode));

  const margin = typeof sel.plateauMargin === 'number' ? sel.plateauMargin : 2;
  el.sliderBldMargin.value = margin.toFixed(1);
  el.valBldMargin.textContent = `${margin.toFixed(1)} m`;

  const slope = typeof sel.slopeRatio === 'number' ? sel.slopeRatio : 1.5;
  el.bldSlopeBtns.forEach((btn) => btn.classList.toggle('active', Number(btn.dataset.slope) === slope));
  el.btnUndoPlateau.disabled = !lastPlateauSnapshot;
}

function syncBuildingsUI() {
  const list = buildingLib.items;
  el.bldCountBadge.textContent = String(list.length);

  if (list.length === 0) {
    el.bldList.innerHTML = '<div class="bld-empty">Nenhuma edificação implantada.</div>';
    syncBuildingInspectorValues();
    return;
  }

  el.bldList.innerHTML = '';
  for (const b of list) {
    const row = document.createElement('div');
    row.className = `bld-item${b.id === buildingLib.selectedId ? ' selected' : ''}`;
    row.innerHTML = `
      <div class="bld-item-main">
        <span class="bld-swatch" style="background:${b.color}"></span>
        <div class="bld-item-copy">
          <strong></strong>
          <small>${b.area.toFixed(0)} m² · ${b.floors} pav · +${b.z.toFixed(1)} m</small>
        </div>
      </div>
      <div class="bld-item-actions">
        <button type="button" class="bld-icon-btn" data-act="focus" title="Focar no 3D e alinhar cortes">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/></svg>
        </button>
        <button type="button" class="bld-icon-btn" data-act="edit" title="Editar planta e pavimentos">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>
        </button>
        <button type="button" class="bld-icon-btn danger" data-act="delete" title="Apagar edificação">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/></svg>
        </button>
      </div>
    `;
    row.querySelector('.bld-item-copy strong').textContent = b.name;

    row.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) {
        buildingLib.select(b.id);
        syncBuildingsUI();
        syncBuildingsViews();
        return;
      }
      const act = btn.dataset.act;
      if (act === 'focus') {
        buildingLib.select(b.id);
        // Alinha cortes A-A' e B-B' passando pelo centro do bloco + foca câmera 3D
        state.posAA = Math.max(0, Math.min(1, b.y / WORLD_SIZE));
        state.posBB = Math.max(0, Math.min(1, b.x / WORLD_SIZE));
        el.sliderAA.value = (state.posAA * 100).toFixed(1);
        el.sliderBB.value = (state.posBB * 100).toFixed(1);
        const yM = Math.round(state.posAA * WORLD_SIZE);
        const xM = Math.round(state.posBB * WORLD_SIZE);
        el.valAA.textContent = `Y = ${yM} m`;
        el.subAA.textContent = `(Oeste-Leste · Y = ${yM} m)`;
        el.valBB.textContent = `X = ${xM} m`;
        el.subBB.textContent = `(Sul-Norte · X = ${xM} m)`;
        view3d.updateSectionLines();
        view3d.focusBuilding(b);
        syncBuildingsUI();
        syncBuildingsViews();
      } else if (act === 'edit') {
        buildingEditor.openEdit(b);
      } else if (act === 'delete') {
        buildingLib.remove(b.id);
        syncBuildingsUI();
        syncBuildingsViews();
        showToast(`Edificação "${b.name}" removida.`);
      }
    });

    el.bldList.appendChild(row);
  }

  syncBuildingInspectorValues();
}

function syncTelemetry(stats) {
  const cut = Math.round(stats.cutVol);
  const fill = Math.round(stats.fillVol);
  const net = Math.round(stats.netVol);
  const total = stats.totalVol;

  el.statCut.textContent = `${cut.toLocaleString('pt-BR')} m³`;
  el.statFill.textContent = `${fill.toLocaleString('pt-BR')} m³`;
  el.statMinMaxMini.textContent = `Cotas: ${stats.minH.toFixed(1)} – ${stats.maxH.toFixed(1)} m`;

  el.didacticTip.classList.remove('tip-balanced', 'tip-cut', 'tip-fill');

  if (total < 8) {
    el.statNet.textContent = '0 m³ (Terreno Natural)';
    el.balanceBar.classList.add('is-neutral');
    el.barCut.style.width = '50%';
    el.barFill.style.width = '50%';
    el.didacticTipText.innerHTML =
      '<strong>Dica Didática:</strong> Um balanço próximo a zero reduz o custo e o impacto ambiental da obra.';
  } else {
    el.balanceBar.classList.remove('is-neutral');
    const cutPct = Math.max(4, Math.min(96, (stats.cutVol / total) * 100));
    const fillPct = 100 - cutPct;
    el.barCut.style.width = `${cutPct.toFixed(1)}%`;
    el.barFill.style.width = `${fillPct.toFixed(1)}%`;

    const ratio = Math.abs(stats.netVol) / total;
    const isBalanced = Math.abs(net) <= 40 || ratio <= 0.12;

    if (isBalanced) {
      el.statNet.textContent = `${net > 0 ? '+' : ''}${net.toLocaleString('pt-BR')} m³ (Equilibrado)`;
      el.didacticTip.classList.add('tip-balanced');
      el.didacticTipText.innerHTML =
        '<strong>Dica Didática:</strong> Excelente equilíbrio! O corte compensa quase todo o aterro, evitando transporte externo de terra.';
    } else if (net > 0) {
      el.statNet.textContent = `+${net.toLocaleString('pt-BR')} m³ (Excesso de Terra)`;
      el.didacticTip.classList.add('tip-cut');
      el.didacticTipText.innerHTML =
        '<strong>Dica Didática:</strong> Há excesso de escavação (bota-fora). Tente usar o solo escavado para aterrar áreas mais baixas.';
    } else {
      el.statNet.textContent = `${net.toLocaleString('pt-BR')} m³ (Déficit de Terra)`;
      el.didacticTip.classList.add('tip-fill');
      el.didacticTipText.innerHTML =
        '<strong>Dica Didática:</strong> Há déficit de solo (empréstimo externo). Escave pontos mais altos para equilibrar o balanço.';
    }
  }
}

function syncChallenge(stats) {
  latestChallenge = evaluateChallenge(state.mode, terrain, stats, state.rampSlopeLimit);
  view2d.setChallengeResult(latestChallenge);
  view3d.updateChallengeOverlay(latestChallenge);

  if (state.mode === 'free') {
    el.challengeBar.hidden = true;
    return;
  }

  el.challengeBar.hidden = false;
  el.challengeBar.classList.toggle('passed', latestChallenge.passed);
  el.challengeBadge.textContent = latestChallenge.passed ? 'Concluído' : 'Em andamento';
  el.challengeTitle.textContent = latestChallenge.title;
  el.challengeDesc.textContent = latestChallenge.summary;
  el.challengeRampCtrl.hidden = state.mode !== 'ramp';

  if (latestChallenge.mode === 'plateau') {
    const netAbs = Math.round(latestChallenge.absNet).toLocaleString('pt-BR');
    el.challengeMetrics.innerHTML = `
      <span class="c-pill">Cota Alvo: ${latestChallenge.targetH.toFixed(1)} m</span>
      <span class="c-pill ${latestChallenge.flatOk ? 'ok' : 'warn'}">Nivelado: ${latestChallenge.flatPct.toFixed(0)}% (máx ±${latestChallenge.maxDev.toFixed(2)} m)</span>
      <span class="c-pill ${latestChallenge.balanceOk ? 'ok' : 'warn'}">Desequilíbrio: ${netAbs} m³</span>
    `;
  } else if (latestChallenge.mode === 'ramp') {
    el.challengeMetrics.innerHTML = `
      <span class="c-pill">Trajeto: ${latestChallenge.totalDist.toFixed(0)} m (P1 ${latestChallenge.hStart.toFixed(1)}m → P2 ${latestChallenge.hEnd.toFixed(1)}m)</span>
      <span class="c-pill ${latestChallenge.avgOk ? 'ok' : 'warn'}">Decliv. Média: ${latestChallenge.avgSlope.toFixed(1)}% / ≤ ${latestChallenge.slopeLimit}%</span>
      <span class="c-pill ${latestChallenge.localOk ? 'ok' : 'warn'}">Trecho Máx: ${latestChallenge.maxLocalSlope.toFixed(1)}%</span>
    `;
  }
}

function syncAllViews(terrainChanged = true) {
  if (terrainChanged) {
    const contours = view2d.recomputeContours();
    latestStats = terrain.getStats();
    view2d.setStats(latestStats);
    view3d.updateTerrainGeometry(contours);
    if (buildingLib.items.length > 0) {
      view3d.syncBuildings(buildingLib.items, buildingLib.selectedId);
    }
    syncTelemetry(latestStats);
    syncChallenge(latestStats);
  } else {
    view3d.updateSectionLines();
  }
  view2d.render();
  syncProfiles();
}

// ===== TOAST DE FEEDBACK =====
let toastTimer = null;
function showToast(message) {
  el.toastMsg.textContent = message;
  el.toastMsg.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.toastMsg.hidden = true;
  }, 2800);
}

// ===== CONTROLES DA TOP BAR =====
function setMode(mode) {
  state.mode = mode;
  el.modeTabs.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.mode === mode);
  });
  syncChallenge(latestStats);
  view2d.render();
}

el.modeTabs.forEach((btn) => {
  btn.addEventListener('click', () => setMode(btn.dataset.mode));
});

el.selectRampLimit.addEventListener('change', (e) => {
  state.rampSlopeLimit = Number(e.target.value);
  syncChallenge(latestStats);
  view2d.render();
});

function openGuideModal() {
  el.guideModal.hidden = false;
}

function closeGuideModal() {
  el.guideModal.hidden = true;
}

el.btnOpenGuide.addEventListener('click', openGuideModal);
el.btnHelp.addEventListener('click', openGuideModal);
el.btnCloseGuide.addEventListener('click', closeGuideModal);
el.btnGuideOk.addEventListener('click', closeGuideModal);
el.guideModal.addEventListener('click', (e) => {
  if (e.target === el.guideModal) closeGuideModal();
});

// Dropdown Exportar STL / PNG
function closeExportMenu() {
  el.exportMenu.hidden = true;
  el.btnExportToggle.setAttribute('aria-expanded', 'false');
}

el.btnExportToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  const nextHidden = !el.exportMenu.hidden;
  el.exportMenu.hidden = nextHidden;
  el.btnExportToggle.setAttribute('aria-expanded', String(!nextHidden));
});

document.addEventListener('click', (e) => {
  if (!el.exportMenu.hidden && !el.exportMenu.contains(e.target) && e.target !== el.btnExportToggle) {
    closeExportMenu();
  }
});

el.btnExportStl.addEventListener('click', () => {
  closeExportMenu();
  const info = exportTerrainSTL(terrain, 'topolab-3d-terreno.stl');
  showToast(`Malha 3D exportada: topolab-3d-terreno.stl (${info.totalTriangles.toLocaleString('pt-BR')} triângulos)`);
});

el.btnExportPng.addEventListener('click', () => {
  closeExportMenu();
  exportSheetPNG(
    {
      terrain,
      view2d,
      viewAA,
      viewBB,
      state,
      stats: latestStats,
      challengeResult: latestChallenge,
      buildings: buildingLib.items,
    },
    'topolab-3d-prancha.png'
  );
  showToast('Prancha 2D exportada: topolab-3d-prancha.png');
});

el.btnReset.addEventListener('click', () => {
  terrain.reset();
  lastPlateauSnapshot = null;
  buildingLib.items.forEach((b) => { b.hasPlateau = false; });
  el.btnUndoPlateau.disabled = true;
  syncAllViews(true);
  showToast('Terreno restaurado para o relevo natural.');
});

// ===== CONTROLES DA BARRA LATERAL =====
function setTool(tool) {
  state.tool = tool;
  el.toolBtns.forEach((btn) => {
    btn.classList.toggle('active', btn.dataset.tool === tool);
  });
  setNavMode('sculpt');
  view2d.render();
}

function setNavMode(mode) {
  view3d.setNavMode(mode);
  el.btnModeOrbit.classList.toggle('active', mode === 'orbit');
}

el.toolBtns.forEach((btn) => {
  btn.addEventListener('click', () => setTool(btn.dataset.tool));
});

el.sliderRadius.addEventListener('input', (e) => {
  state.brushRadius = Number(e.target.value);
  el.valRadius.textContent = `${state.brushRadius} m`;
  view2d.render();
});

el.sliderIntensity.addEventListener('input', (e) => {
  const pct = Number(e.target.value);
  state.brushIntensity = pct / 100;
  el.valIntensity.textContent = `${pct}%`;
});

el.sliderAA.addEventListener('input', (e) => {
  state.posAA = Number(e.target.value) / 100;
  const meters = Math.round(state.posAA * WORLD_SIZE);
  el.valAA.textContent = `Y = ${meters} m`;
  el.subAA.textContent = `(Oeste-Leste · Y = ${meters} m)`;
  syncAllViews(false);
});

el.sliderBB.addEventListener('input', (e) => {
  state.posBB = Number(e.target.value) / 100;
  const meters = Math.round(state.posBB * WORLD_SIZE);
  el.valBB.textContent = `X = ${meters} m`;
  el.subBB.textContent = `(Sul-Norte · X = ${meters} m)`;
  syncAllViews(false);
});

el.selectPreset.addEventListener('change', (e) => {
  terrain.loadPreset(e.target.value);
  lastPlateauSnapshot = null;
  buildingLib.items.forEach((b) => { b.hasPlateau = false; });
  el.btnUndoPlateau.disabled = true;
  syncAllViews(true);
});

el.selectInterval.addEventListener('change', (e) => {
  state.contourInterval = Number(e.target.value);
  const contours = view2d.recomputeContours();
  view3d.updateSurfaceTexture(contours);
  view2d.render();
});

el.chkHypso.addEventListener('change', (e) => {
  view2d.setShowHypsometric(e.target.checked);
  view3d.setShowHypsometric(e.target.checked);
});

el.chkPlanes.addEventListener('change', (e) => {
  view3d.setShowSectionPlanes(e.target.checked);
});

el.chkWireframe.addEventListener('change', (e) => {
  view3d.setWireframe(e.target.checked);
});

// ===== CONTROLES DISCRETOS DO PAINEL 1 (3D) =====
el.btnCamIso.addEventListener('click', () => {
  view3d.resetCamera();
});

el.btnModeOrbit.addEventListener('click', () => {
  const next = view3d.navMode === 'orbit' ? 'sculpt' : 'orbit';
  setNavMode(next);
});

el.btnCurves3d.addEventListener('click', () => {
  const next = !view3d.showContours;
  view3d.setShowContours(next);
  el.btnCurves3d.classList.toggle('active', next);
});

el.btnGrid3d.addEventListener('click', () => {
  const next = !view3d.showBaseGrid;
  view3d.setShowBaseGrid(next);
  el.btnGrid3d.classList.toggle('active', next);
});

// ===== ESTÚDIO DE VOLUMETRIA E CONTROLES DE EDIFICAÇÕES =====
const buildingEditor = new BuildingEditor({
  getDefaultName: () => buildingLib.nextDefaultName(),
  onSave: (payload, editingId) => {
    if (editingId) {
      const updated = buildingLib.updateGeometry(editingId, payload);
      if (updated) showToast(`Edificação "${updated.name}" atualizada.`);
    } else {
      const created = buildingLib.add(payload, terrain);
      showToast(`"${created.name}" implantado no centro (N.P. +${created.z.toFixed(1)} m).`);
    }
    syncBuildingsUI();
    syncBuildingsViews();
  },
});

el.btnNewBuilding.addEventListener('click', () => {
  buildingEditor.openCreate();
});

el.sliderBldX.addEventListener('input', (e) => {
  const sel = buildingLib.getSelected();
  if (!sel) return;
  buildingLib.patch(sel.id, { x: Number(e.target.value) });
  el.valBldX.textContent = `${sel.x.toFixed(1)} m`;
  syncBuildingsViews();
});

el.sliderBldY.addEventListener('input', (e) => {
  const sel = buildingLib.getSelected();
  if (!sel) return;
  buildingLib.patch(sel.id, { y: Number(e.target.value) });
  el.valBldY.textContent = `${sel.y.toFixed(1)} m`;
  syncBuildingsViews();
});

el.sliderBldRot.addEventListener('input', (e) => {
  const sel = buildingLib.getSelected();
  if (!sel) return;
  buildingLib.patch(sel.id, { rotation: Number(e.target.value) });
  el.valBldRot.textContent = `${Math.round(sel.rotation)}°`;
  syncBuildingsViews();
});

el.sliderBldZ.addEventListener('input', (e) => {
  const sel = buildingLib.getSelected();
  if (!sel) return;
  buildingLib.patch(sel.id, { z: Number(e.target.value) });
  el.valBldZ.textContent = `+${sel.z.toFixed(1)} m`;
  syncBuildingsUI();
  syncBuildingsViews();
});

el.bldPresetBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const sel = buildingLib.getSelected();
    if (!sel) return;
    buildingLib.applyElevationPreset(sel.id, btn.dataset.zPreset, terrain);
    syncBuildingsUI();
    syncBuildingsViews();
  });
});

el.chkBldTransparent.addEventListener('change', (e) => {
  const sel = buildingLib.getSelected();
  if (!sel) return;
  buildingLib.patch(sel.id, { transparent3d: e.target.checked });
  syncBuildingsViews();
});

el.bldSupportBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const sel = buildingLib.getSelected();
    if (!sel) return;
    buildingLib.patch(sel.id, { supportMode: btn.dataset.support });
    syncBuildingInspectorValues();
    syncBuildingsViews();
  });
});

el.sliderBldMargin.addEventListener('pointerdown', () => view2d.setPreviewPlateauMargin(true));
el.sliderBldMargin.addEventListener('focus', () => view2d.setPreviewPlateauMargin(true));
el.sliderBldMargin.addEventListener('input', (e) => {
  const sel = buildingLib.getSelected();
  if (!sel) return;
  const val = Number(e.target.value);
  buildingLib.patch(sel.id, { plateauMargin: val });
  el.valBldMargin.textContent = `${val.toFixed(1)} m`;
  view2d.setPreviewPlateauMargin(true);
});
const stopMarginPreview = () => view2d.setPreviewPlateauMargin(false);
el.sliderBldMargin.addEventListener('pointerup', stopMarginPreview);
el.sliderBldMargin.addEventListener('change', stopMarginPreview);
el.sliderBldMargin.addEventListener('blur', stopMarginPreview);

el.bldSlopeBtns.forEach((btn) => {
  btn.addEventListener('click', () => {
    const sel = buildingLib.getSelected();
    if (!sel) return;
    buildingLib.patch(sel.id, { slopeRatio: Number(btn.dataset.slope) });
    syncBuildingInspectorValues();
  });
});

el.btnApplyPlateau.addEventListener('click', () => {
  const sel = buildingLib.getSelected();
  if (!sel) return;
  const prevHasPlateau = sel.hasPlateau;
  const res = applyBuildingPlateau(terrain, sel, {
    margin: sel.plateauMargin,
    slopeRatio: sel.slopeRatio,
  });
  lastPlateauSnapshot = {
    heights: res.prevHeights,
    buildingId: sel.id,
    prevHasPlateau,
  };
  el.btnUndoPlateau.disabled = false;
  syncAllViews(true);
  showToast(
    `Platô gerado sob "${sel.name}" em +${sel.z.toFixed(1)} m (folga ${res.margin.toFixed(1)} m, talude 1:${res.slopeRatio}).`
  );
});

el.btnUndoPlateau.addEventListener('click', () => {
  if (!lastPlateauSnapshot) return;
  terrain.heights.set(lastPlateauSnapshot.heights);
  const bld = buildingLib.getById(lastPlateauSnapshot.buildingId);
  if (bld) bld.hasPlateau = Boolean(lastPlateauSnapshot.prevHasPlateau);
  lastPlateauSnapshot = null;
  el.btnUndoPlateau.disabled = true;
  syncAllViews(true);
  showToast('Último platô desfeito.');
});

// Atalhos de teclado
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeGuideModal();
    closeExportMenu();
    if (buildingEditor.isOpen()) buildingEditor.close();
    return;
  }
  if (buildingEditor.isOpen()) return;
  if (e.target.tagName === 'INPUT' || e.target.tagName === 'SELECT') return;
  if (e.key === '1') setTool('escavar');
  else if (e.key === '2') setTool('elevar');
  else if (e.key === '3') setTool('aplainar');
  else if (e.key === 'r' || e.key === 'R') {
    terrain.reset();
    syncAllViews(true);
  }
});

// Render inicial sincronizado
syncBuildingsUI();
syncBuildingsViews();
syncAllViews(true);
