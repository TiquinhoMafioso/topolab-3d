import { PracticeScene } from './practiceScene.js';
import { enforcePhaseAccess } from '../phaseLocks.js';
enforcePhaseAccess('fase1');
import { PracticeLeveling } from './practiceLeveling.js';
import { PracticeNotebook } from './practiceNotebook.js';
import { createWalkieTalkie } from './walkieTalkie.js';
import { createPracticePauseMenu } from './practicePauseMenu.js';
import { createSketchMode3d } from './sketchMode3d.js';
import { createPracticeScenario } from './practiceTerrains.js';
import { BIOME_IDS, ISLAND_BIOMES } from './islandBiomes.js';
import { isPracticeUnlocked } from '../hub.js';
import { isAuthModalOpen } from '../authUi.js';
import { getCurrentProfile, logResearchAttempt, saveProgressAndScore } from '../supabaseClient.js';

/**
 * PracticeApp — Controlador independente da Prática de Campo 3D (Fase 01) em `fase1-pratica.html`.
 * Restrito ao terreno plano (`flat`) para garantir medição real de distância horizontal na trena;
 * os terrenos elevados (`mid`, `below`, `above`) ficam preservados em `practiceTerrains.js` para a Fase 02 (Altimetria).
 */

function formatDMS(deg) {
  const norm = ((deg % 360) + 360) % 360;
  const d = Math.floor(norm);
  const mFull = (norm - d) * 60;
  const m = Math.floor(mFull);
  const s = Math.round((mFull - m) * 60);
  const sFix = s === 60 ? 0 : s;
  const mFix = s === 60 ? m + 1 : m;
  const dFix = mFix === 60 ? d + 1 : d;
  return `${String(dFix).padStart(2, '0')}° ${String(mFix % 60).padStart(2, '0')}' ${String(sFix).padStart(2, '0')}"`;
}

function isTypingInField() {
  const tag = document.activeElement?.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA';
}

export function createPracticeApp({ onReturnToOffice, standalonePractice = false } = {}) {
  const $ = (id) => document.getElementById(id);
  const practiceShell = $('practice-shell');
  if (!practiceShell) return null;

  const ui = {
    controlsHint: $('pr-controls-hint'), promptsBar: $('pr-prompts-bar'),
    tapeMenu: $('pr-tape-menu'), btnTapeHi: $('btn-pr-tape-hi'), btnTapeD: $('btn-pr-tape-d'), btnTapeCancel: $('btn-pr-tape-cancel'),
    tapeBadge: $('pr-tape-badge'), tapeBadgeLabel: $('pr-tape-badge-label'), tapeBadgeVal: $('pr-tape-badge-val'),
    btnJotTape: $('btn-pr-jot-tape'), btnJotOcular: $('btn-pr-jot-ocular'), toast: $('pr-toast'),
    levelOverlay: $('pr-level-overlay'), levelMount: $('pr-level-3d-mount'),
    levelStatus: $('pr-level-status'), levelWarn: $('pr-level-warn'), levelTipText: $('pr-level-tip-text'),
    btnLvlAdjust: $('btn-lvl-adjust'), btnLvlInspect: $('btn-lvl-inspect'),
    btnConfirmLevel: $('btn-pr-confirm-level'), btnCancelLevel: $('btn-pr-cancel-level'),
    ocularOverlay: $('pr-ocular-overlay'), lcdZ: $('pr-lcd-z'), lcdZDms: $('pr-lcd-z-dms'), lcdHz: $('pr-lcd-hz'),
    lcdZoom: $('pr-lcd-zoom'), sliderZoom: $('pr-slider-zoom'), valZoom: $('pr-val-zoom'), btnExitOcular: $('btn-pr-exit-ocular'),
  };

  const st = {
    active: false, targetH: 22, scenario: null, leveled: false, nearTripod: false,
    tapeMenuOpen: false, ocularAimInitialized: false, liveTape: null, liveOcular: { z: 88, hz: 90 },
  };
  const scenTitleEl = $('pr-scenario-title');
  let lastBiomeId = null;
  const pickRandomBiomeId = () => { const p = BIOME_IDS.filter((b) => b !== lastBiomeId); return p[Math.floor(Math.random() * p.length)] || BIOME_IDS[0]; };

  let toastTimer = null;
  function showToast(msg) {
    ui.toast.textContent = msg;
    ui.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { ui.toast.hidden = true; }, 3200);
  }

  let scene = null, leveling = null, notebook = null, pauseMenu = null, sketchMode = null;
  const walkie = createWalkieTalkie({
    container: practiceShell,
    isBusy: () => !st.active || !scene || scene.mode === 'level' || !ui.levelOverlay.hidden || pauseMenu?.isOpen() || sketchMode?.isActive() || isAuthModalOpen() || isTypingInField(),
    onAnswer: () => scene?.releasePointerLock(),
  });
  getCurrentProfile().then(() => pauseMenu?.refreshAdminTools?.());

  function renderPrompts() {
    if (!scene) return;
    if (scene.mode === 'level' || sketchMode?.isActive()) {
      ui.promptsBar.innerHTML = ''; ui.tapeMenu.hidden = true; return;
    }
    if (scene.mode === 'ocular') {
      ui.controlsHint.textContent = 'Arrastar / WASD / Setas: Mirar  |  Shift: Fino  |  Scroll: Zoom  |  C: Caderneta  |  Esc: Sair';
      ui.tapeMenu.hidden = true;
      ui.promptsBar.innerHTML =
        '<button type="button" class="pr-chip-btn" data-act="exit-ocular"><kbd>E</kbd> / <kbd>Esc</kbd> Sair da Ocular</button>';
      return;
    }

    ui.controlsHint.textContent = 'WASD: Andar | Arrastar Mouse (Esq/Dir): Câmera | C: Caderneta | ESC: Menu';
    ui.tapeMenu.hidden = !st.tapeMenuOpen;
    if (st.tapeMenuOpen) { ui.promptsBar.innerHTML = ''; return; }

    const parts = [];
    if (scene.tapeMode !== 'none') {
      parts.push('<button type="button" class="pr-chip-btn is-amber" data-act="stow-tape"><kbd>T</kbd> / <kbd>Esc</kbd> Guardar Trena</button>');
    } else if (!scene.station) {
      parts.push('<button type="button" class="pr-chip-btn is-amber" data-act="install"><kbd>E</kbd> Instalar Tripé aqui</button>');
    } else if (st.nearTripod) {
      parts.push(st.leveled
        ? '<button type="button" class="pr-chip-btn is-amber" data-act="ocular"><kbd>E</kbd> Usar Teodolito</button>'
        : '<button type="button" class="pr-chip-btn is-amber" data-act="level"><kbd>E</kbd> Nivelar Teodolito</button>');
      parts.push('<button type="button" class="pr-chip-btn" data-act="tape-menu"><kbd>T</kbd> Puxar Trena</button>');
      parts.push('<button type="button" class="pr-chip-btn" data-act="sketch-3d"><kbd>B</kbd> Croqui 3D</button>');
      parts.push('<button type="button" class="pr-chip-btn" data-act="pickup"><kbd>R</kbd> Recolher Tripé</button>');
    } else {
      parts.push('<button type="button" class="pr-chip-btn" data-act="sketch-3d"><kbd>B</kbd> Croqui 3D</button>');
    }
    ui.promptsBar.innerHTML = parts.join('');
  }

  function handleAction(act) {
    if (act === 'install') {
      const res = scene.installTripodAtPlayer();
      if (!res.ok) { showToast(res.reason); return; }
      st.leveled = false; st.ocularAimInitialized = false;
      leveling.randomizeInitialState(scene.hi);
      showToast('Tripé montado! Pressione [E] para nivelar o teodolito.'); renderPrompts();
    } else if (act === 'level') {
      scene.releasePointerLock(); st.tapeMenuOpen = false; scene.setTapeMode('none'); scene.setMode('level');
      ui.levelOverlay.hidden = false; leveling.start(st.scenario?.biome?.id); renderPrompts();
    } else if (act === 'ocular') {
      const check = scene.isStationValid();
      if (!check.valid) { showToast(check.reason); return; }
      st.tapeMenuOpen = false;
      scene.setTapeMode('none');
      scene.setMode('ocular');
      if (!st.ocularAimInitialized) { scene.initOcularAim(); st.ocularAimInitialized = true; }
      ui.ocularOverlay.hidden = false;
      renderPrompts();
    } else if (act === 'exit-ocular') {
      ui.ocularOverlay.hidden = true;
      scene.setMode('walk');
      renderPrompts();
    } else if (act === 'tape-menu') {
      st.tapeMenuOpen = true;
      renderPrompts();
    } else if (act === 'stow-tape') {
      scene.setTapeMode('none');
      renderPrompts();
    } else if (act === 'pickup') {
      st.tapeMenuOpen = false; st.leveled = false; st.ocularAimInitialized = false;
      scene.pickupTripod(); showToast('Tripé recolhido. Caminhe até outro ponto e pressione [E] para montar.'); renderPrompts();
    } else if (act === 'sketch-3d') {
      if (scene.station && scene.mode === 'walk' && !notebook.isOpen() && ui.levelOverlay.hidden) {
        sketchMode?.toggle();
      }
    }
  }

  function startNewScenario(kind = 'flat', biomeId = null) {
    const resolvedKind = standalonePractice ? 'flat' : (kind === 'random' ? null : kind);
    const chosenBiome = biomeId || pickRandomBiomeId(); lastBiomeId = chosenBiome;
    st.scenario = createPracticeScenario(resolvedKind, chosenBiome);
    st.targetH = st.scenario.targetH; st.leveled = false; st.tapeMenuOpen = false; st.ocularAimInitialized = false;
    ui.levelOverlay.hidden = true; ui.ocularOverlay.hidden = true; ui.tapeBadge.hidden = true;
    leveling.stop(); leveling.setBiome(st.scenario.biome?.id); notebook.resetForNewBuilding(); scene.setupScenario(st.scenario);
    notebook.setContract({ title: st.scenario.title, shortTag: st.scenario.shortTag, desc: st.scenario.desc, scenarioId: st.scenario.id });
    if (scenTitleEl) scenTitleEl.textContent = st.scenario.title;
    pauseMenu?.refreshAdminTools?.(); renderPrompts();
    walkie?.triggerMissionBriefing(st.scenario.id);
    showToast(st.scenario.validStationZone
      ? `${st.scenario.title}: Por restrição do terreno inferior, estacione o teodolito no platô superior para realizar as visadas.`
      : `Cenário: ${st.scenario.title} — caminhe com WASD e pressione [E] para instalar o tripé.`);
  }

  scene = new PracticeScene($('practice-3d-mount'), {
    onProximityChange: (near) => {
      st.nearTripod = near;
      if (!near) st.tapeMenuOpen = false;
      renderPrompts();
    },
    onTapeReading: (info) => {
      st.liveTape = info;
      if (!info) { ui.tapeBadge.hidden = true; ui.tapeBadge.classList.remove('is-inclined'); return; }
      ui.tapeBadge.hidden = false;
      const incl = Boolean(info.isInclined);
      ui.tapeBadge.classList.toggle('is-inclined', incl);
      const warnEl = $('pr-tape-warn');
      if (warnEl) warnEl.hidden = !incl;
      ui.tapeBadgeLabel.textContent = info.mode === 'hi' ? 'Trena Vertical (solo → luneta)' : (incl ? '⚠️ Distância Inclinada (Dᵢ)' : 'Distância Horizontal (D)');
      ui.tapeBadgeVal.textContent = info.mode === 'hi' ? `hᵢ = ${info.value.toFixed(2)} m` : `${incl ? 'Dᵢ = ' : ''}${info.value.toFixed(2)} m`;
    },
    onOcularChange: (hzDeg, zenithDeg, zoom) => {
      st.liveOcular = { z: zenithDeg, hz: hzDeg };
      ui.lcdZ.textContent = `${zenithDeg.toFixed(2)}°`; ui.lcdZDms.textContent = formatDMS(zenithDeg);
      ui.lcdHz.textContent = `${hzDeg.toFixed(1)}°`; ui.lcdZoom.textContent = `ZOOM ${zoom.toFixed(1)}×`;
      ui.sliderZoom.value = zoom.toFixed(1); ui.valZoom.textContent = `${zoom.toFixed(1)}×`;
    },
    onPointerLockEsc: () => {
      if (!notebook?.isOpen() && ui.levelOverlay.hidden && !walkie?.isOpen()) pauseMenu?.open();
    },
  });
  sketchMode = createSketchMode3d({
    scene: scene.scene, camera: scene.camera, renderer: scene.renderer, container: practiceShell,
    worldGroup: scene.worldGroup, buildingGroup: scene.buildingGroup, theoGroup: scene.theo.group, playerGroup: scene.player.group,
    getContext: () => ({
      station: scene.station, hi: scene.hi, targetH: st.targetH, baseY: st.scenario?.buildingBaseY ?? 0,
      measured: notebook ? notebook.getActiveMeasurements() : { D: null, hi: null, z1: null },
      hasAimed: st.ocularAimInitialized, aimZ: scene.zenithDeg, aimHz: scene.hzDeg, targetBoxes: scene.staticBoxes,
      playerPos: { x: scene.player.x, y: scene.player.y, z: scene.player.z },
    }),
    getPrefs: () => ({ pointerLock: scene.pointerLockEnabled, sensitivity: scene.camSensitivity || 1 }),
    requestPointerLock: () => scene.requestPointerLock(),
    onStateChange: () => renderPrompts(),
  });
  scene.setSketchController(sketchMode);

  pauseMenu = createPracticePauseMenu({
    container: practiceShell, escPillBtn: $('btn-hud-esc'), scene, exercisesUrl: 'fase1-exercicios.html',
    controls: [
      ['WASD', 'Andar'], ['Espaço', 'Pular degraus'], ['Esq/Dir', 'Girar câmera'], ['Scroll', 'Zoom'],
      ['E', 'Armar / Usar Teodolito'], ['T', 'Puxar Trena · R Recolher'], ['B', 'Modo Croqui 3D'], ['F', 'Anotar · C Caderneta'],
    ],
    adminTools: {
      biomes: BIOME_IDS.map((id) => ({ id, label: ISLAND_BIOMES[id].name })),
      getActiveBiome: () => st.scenario?.biome?.id, onSelectBiome: (bId) => startNewScenario('flat', bId),
    },
  });

  leveling = new PracticeLeveling(ui.levelMount, {
    statusBadge: ui.levelStatus, warnText: ui.levelWarn, tipText: ui.levelTipText,
    btnViewAdjust: ui.btnLvlAdjust, btnViewInspect: ui.btnLvlInspect, btnConfirm: ui.btnConfirmLevel,
  }, {
    onHiChange: (actualHi) => scene.setInstrumentHeight(actualHi),
  });

  notebook = new PracticeNotebook({
    drawer: $('pr-notebook-drawer'), toggleBtn: $('btn-pr-notebook'), btnClose: $('btn-nb-close'),
    tabGuide: $('nb-tab-guide'), tabNotes: $('nb-tab-notes'), paneGuide: $('nb-pane-guide'), paneNotes: $('nb-pane-notes'),
    contractCard: $('nb-contract-card'), notesList: $('nb-notes-list'), notesEmpty: $('nb-notes-empty'),
    calcToggle: $('nb-calc-toggle'), calcBox: $('nb-calc-box'), inScratch: $('nb-in-scratch'), inTotal: $('nb-in-total'),
    btnSubmit: $('btn-nb-submit'), receipt: $('nb-receipt'), feedbackBox: $('nb-feedback'), feedbackMsg: $('nb-feedback-msg'),
    feedbackDiag: $('nb-feedback-diag'), btnBackField: $('btn-nb-back-field'), btnBackOffice: $('btn-nb-back-office'),
    btnNewBuilding: $('btn-nb-new-building'), btnGuideNew: $('btn-nb-guide-new'),
  }, {
    getGroundTruth: () => ({
      targetH: st.targetH, station: scene.station, hi: scene.hi, D: scene.getStationDistance(),
      buildingBaseY: st.scenario?.buildingBaseY ?? 0, scenarioId: st.scenario?.id || 'flat',
    }),
    standalonePractice: true,
    onReportSubmitted: (report) => {
      logResearchAttempt(report);
      if (report.isApproved) saveProgressAndScore({ unlockedLevel: 1, errorMeters: report.errorM });
    },
    onNewBuilding: () => startNewScenario('flat'),
    onReturnToOffice: () => { if (onReturnToOffice) onReturnToOffice(); },
    onOpenChange: (isOpen) => {
      if (isOpen) { scene.releasePointerLock(); scene.keys.clear(); scene.triggerPlayerAction('write', 0.85); }
    },
    onNotesChanged: () => sketchMode?.refresh?.(),
    onToast: (msg) => showToast(msg),
  });

  ui.sliderZoom.max = '6';

  ui.promptsBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (btn) handleAction(btn.dataset.act);
  });
  ui.btnTapeHi.addEventListener('click', () => { st.tapeMenuOpen = false; scene.setTapeMode('hi'); renderPrompts(); });
  ui.btnTapeD.addEventListener('click', () => { st.tapeMenuOpen = false; scene.setTapeMode('D'); renderPrompts(); });
  ui.btnTapeCancel.addEventListener('click', () => { st.tapeMenuOpen = false; renderPrompts(); });

  ui.btnConfirmLevel.addEventListener('click', () => {
    st.leveled = true; leveling.stop(); ui.levelOverlay.hidden = true; scene.setMode('walk'); renderPrompts();
    showToast('Teodolito nivelado! Pressione [E] para olhar pela ocular ou [T] para puxar a trena.');
  });
  ui.btnCancelLevel.addEventListener('click', () => {
    leveling.stop(); ui.levelOverlay.hidden = true; scene.setMode('walk'); renderPrompts();
  });

  ui.sliderZoom.addEventListener('input', (e) => scene.setOcularZoom(Number(e.target.value)));
  ui.btnExitOcular.addEventListener('click', () => handleAction('exit-ocular'));

  const jotLive = () => {
    if (scene.mode === 'ocular') {
      const check = scene.isStationValid();
      if (!check.valid) { showToast(check.reason); return; }
      notebook.addOcularNote(st.liveOcular.z, st.liveOcular.hz);
    } else if (st.liveTape) {
      notebook.addTapeNote(st.liveTape);
      scene.triggerPlayerAction('write', 0.9);
    }
  };
  ui.btnJotTape.addEventListener('click', jotLive);
  ui.btnJotOcular.addEventListener('click', jotLive);

  window.addEventListener('keydown', (e) => {
    if (!st.active) return;
    scene.shiftDown = e.shiftKey;
    const k = e.key.toLowerCase();
    const coModal = document.getElementById('co-modal-backdrop');
    if ((coModal && !coModal.hidden) || isAuthModalOpen()) return;

    if (k === 'escape') {
      if (notebook.isOpen()) { notebook.close(); return; }
      if (sketchMode?.isActive()) { sketchMode.exit(false); return; }
      if (pauseMenu?.isOpen()) { pauseMenu.close(false); return; }
      if (walkie?.isOpen()) { walkie.handleKey(e); return; }
      if (scene.mode === 'ocular') { handleAction('exit-ocular'); return; }
      if (scene.mode === 'level') { ui.btnCancelLevel.click(); return; }
      if (st.tapeMenuOpen) { st.tapeMenuOpen = false; renderPrompts(); return; }
      if (scene.tapeMode !== 'none') { handleAction('stow-tape'); return; }
      pauseMenu?.open();
      return;
    }

    if (pauseMenu?.isOpen() || isTypingInField()) return;
    if (k === 'c' || k === 'tab') { e.preventDefault(); notebook.toggle(); return; }
    if (k === 'b' && scene.station && scene.mode === 'walk' && !notebook.isOpen() && ui.levelOverlay.hidden) {
      e.preventDefault(); handleAction('sketch-3d'); return;
    }
    if (sketchMode?.isActive()) return;

    if (scene.mode !== 'level' && walkie?.handleKey(e)) return;
    if (k === 'f' && (scene.mode === 'ocular' || st.liveTape)) { e.preventDefault(); jotLive(); return; }
    if (scene.mode === 'level') return;

    // Pulo com Espaço somente andando livremente no terreno (sem conflito com caderno ou nivelamento)
    if ((e.code === 'Space' || k === ' ') && scene.mode === 'walk' && !notebook.isOpen() && ui.levelOverlay.hidden) {
      e.preventDefault();
      scene.requestJump();
      return;
    }

    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault();
      scene.keys.add(k);
      return;
    }
    if (scene.mode === 'ocular') {
      if (k === 'e') handleAction('exit-ocular');
      else if (k === '+' || k === '=') scene.setOcularZoom(scene.zoom + 0.4);
      else if (k === '-') scene.setOcularZoom(scene.zoom - 0.4);
      return;
    }
    if (st.tapeMenuOpen) {
      if (k === '1') ui.btnTapeHi.click();
      else if (k === '2') ui.btnTapeD.click();
      else if (k === 't') { st.tapeMenuOpen = false; renderPrompts(); }
      return;
    }
    if (k === 't') {
      if (scene.tapeMode !== 'none') handleAction('stow-tape');
      else if (scene.station && st.nearTripod) handleAction('tape-menu');
    } else if (k === 'e') {
      if (!scene.station) handleAction('install');
      else if (st.nearTripod && scene.tapeMode === 'none') handleAction(st.leveled ? 'ocular' : 'level');
    } else if (k === 'r' && scene.station && st.nearTripod && scene.tapeMode === 'none') {
      handleAction('pickup');
    }
  });

  window.addEventListener('keyup', (e) => {
    scene.shiftDown = e.shiftKey;
    scene.keys.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => scene.keys.clear());

  return {
    enterWithScenario(kind = null) {
      st.active = true;
      practiceShell.scrollTop = 0;
      scene.setActive(true);
      walkie?.setActive(true);
      startNewScenario(kind);
    },
    pause() {
      st.active = false;
      walkie?.setActive(false);
      leveling.stop();
      notebook.close();
      ui.levelOverlay.hidden = true;
      ui.ocularOverlay.hidden = true;
      ui.tapeBadge.hidden = true;
      scene.setActive(false);
    },
  };
}

// Auto-inicialização direta em `fase1-pratica.html` (desvinculada do escritório)
if (document.getElementById('pr-standalone-root')) {
  (async () => {
    if (!isPracticeUnlocked()) await getCurrentProfile();
    if (!isPracticeUnlocked()) {
      window.location.replace('fase1-exercicios.html');
    } else {
      const app = createPracticeApp({ standalonePractice: true });
      app?.enterWithScenario('flat');
    }
  })();
}
