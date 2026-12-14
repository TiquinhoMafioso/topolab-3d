import { PracticeScene } from './practiceScene.js';
import { PracticeLeveling } from './practiceLeveling.js';
import { PracticeNotebook } from './practiceNotebook.js';
import { generatePhase1Contract } from './contracts.js';
import { hasItem } from '../company.js';

/**
 * PracticeApp — Controlador do Modo Prática de Campo em 3ª Pessoa (Fase 01).
 * Conecta as abas na Top Bar (Laboratório ↔ Prática de Campo), os prompts contextuais
 * minimalistas, nivelamento, trena interativa, ocular sem auto-salvamento e caderneta manual.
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

export function initPracticeMode() {
  const $ = (id) => document.getElementById(id);
  const tabLab = $('tab-mode-lab');
  const tabPractice = $('tab-mode-practice');
  const labSidebar = $('lab-sidebar');
  const labWorkspace = $('lab-workspace');
  const labAimPill = $('aim-status-pill');
  const labResetBtn = $('btn-f1-reset');
  const practiceShell = $('practice-shell');
  if (!tabLab || !tabPractice || !practiceShell) return;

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
    activeMode: 'lab', targetH: 22, contract: null, leveled: false, nearTripod: false,
    tapeMenuOpen: false, ocularAimInitialized: false, liveTape: null, liveOcular: { z: 88, hz: 90 },
  };

  let scene = null;
  let leveling = null;
  let notebook = null;
  let toastTimer = null;

  function showToast(msg) {
    ui.toast.textContent = msg;
    ui.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { ui.toast.hidden = true; }, 3200);
  }

  function renderPrompts() {
    if (!scene) return;
    if (scene.mode === 'level') {
      ui.promptsBar.innerHTML = '';
      ui.tapeMenu.hidden = true;
      return;
    }

    if (scene.mode === 'ocular') {
      ui.controlsHint.textContent = 'Arrastar / WASD / Setas: Mirar  |  Shift: Fino  |  Scroll: Zoom  |  C: Caderneta  |  Esc: Sair';
      ui.tapeMenu.hidden = true;
      ui.promptsBar.innerHTML =
        '<button type="button" class="pr-chip-btn" data-act="exit-ocular"><kbd>E</kbd> / <kbd>Esc</kbd> Sair da Ocular</button>';
      return;
    }

    ui.controlsHint.textContent = 'WASD / Setas: Andar  |  Arrastar Mouse: Câmera  |  C: Caderneta';
    ui.tapeMenu.hidden = !st.tapeMenuOpen;
    if (st.tapeMenuOpen) {
      ui.promptsBar.innerHTML = '';
      return;
    }

    const parts = [];
    if (scene.tapeMode !== 'none') {
      parts.push('<button type="button" class="pr-chip-btn is-amber" data-act="stow-tape"><kbd>T</kbd> / <kbd>Esc</kbd> Guardar Trena</button>');
    } else if (!scene.station) {
      parts.push('<button type="button" class="pr-chip-btn is-amber" data-act="install"><kbd>E</kbd> Instalar Tripé aqui</button>');
    } else if (st.nearTripod) {
      if (!st.leveled) {
        parts.push('<button type="button" class="pr-chip-btn is-amber" data-act="level"><kbd>E</kbd> Nivelar Teodolito</button>');
      } else {
        parts.push('<button type="button" class="pr-chip-btn is-amber" data-act="ocular"><kbd>E</kbd> Usar Teodolito</button>');
      }
      parts.push('<button type="button" class="pr-chip-btn" data-act="tape-menu"><kbd>T</kbd> Puxar Trena</button>');
      parts.push('<button type="button" class="pr-chip-btn" data-act="pickup"><kbd>R</kbd> Recolher Tripé</button>');
    } else {
      parts.push('<span class="pr-chip-passive">Aproxime-se do tripé para usar, puxar a trena ou recolher</span>');
    }
    ui.promptsBar.innerHTML = parts.join('');
  }

  function handleAction(act) {
    if (!scene) return;
    if (act === 'install') {
      const res = scene.installTripodAtPlayer();
      if (!res.ok) { showToast(res.reason); return; }
      st.leveled = false;
      st.ocularAimInitialized = false;
      leveling.randomizeInitialState(scene.hi);
      showToast('Tripé montado! Pressione [E] para nivelar o teodolito.');
      renderPrompts();
    } else if (act === 'level') {
      st.tapeMenuOpen = false;
      scene.setTapeMode('none');
      scene.setMode('level');
      ui.levelOverlay.hidden = false;
      leveling.start();
      renderPrompts();
    } else if (act === 'ocular') {
      st.tapeMenuOpen = false;
      scene.setTapeMode('none');
      scene.setMode('ocular');
      if (!st.ocularAimInitialized) {
        scene.initOcularAim();
        st.ocularAimInitialized = true;
      }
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
      st.tapeMenuOpen = false;
      st.leveled = false;
      st.ocularAimInitialized = false;
      scene.pickupTripod();
      showToast('Tripé recolhido. Caminhe até outro ponto e pressione [E] para montar.');
      renderPrompts();
    }
  }

  function startNewExercise() {
    st.contract = generatePhase1Contract();
    st.targetH = st.contract.targetH;
    st.leveled = false;
    st.tapeMenuOpen = false;
    st.ocularAimInitialized = false;
    ui.levelOverlay.hidden = true;
    ui.ocularOverlay.hidden = true;
    ui.tapeBadge.hidden = true;
    if (leveling) leveling.stop();
    scene.setupExercise(st.targetH);
    notebook?.setContract(st.contract);
    renderPrompts();
    const tag = st.contract.isVip ? '⭐ Contrato VIP' : 'Nova Ordem de Serviço';
    showToast(`${tag}: ${st.contract.title} (abra [C] para detalhes).`);
  }

  function ensureInitialized() {
    if (scene) return;
    scene = new PracticeScene($('practice-3d-mount'), {
      onProximityChange: (near) => {
        st.nearTripod = near;
        if (!near) st.tapeMenuOpen = false;
        renderPrompts();
      },
      onTapeReading: (info) => {
        st.liveTape = info;
        if (!info) { ui.tapeBadge.hidden = true; return; }
        ui.tapeBadge.hidden = false;
        if (info.mode === 'hi') {
          ui.tapeBadgeLabel.textContent = 'Trena Vertical (solo → luneta)';
          ui.tapeBadgeVal.textContent = `hᵢ = ${info.value.toFixed(2)} m`;
        } else {
          ui.tapeBadgeLabel.textContent = 'Trena no Chão';
          ui.tapeBadgeVal.textContent = `${info.value.toFixed(2)} m`;
        }
      },
      onOcularChange: (hzDeg, zenithDeg, zoom) => {
        st.liveOcular = { z: zenithDeg, hz: hzDeg };
        ui.lcdZ.textContent = `${zenithDeg.toFixed(2)}°`;
        ui.lcdZDms.textContent = formatDMS(zenithDeg);
        ui.lcdHz.textContent = `${hzDeg.toFixed(1)}°`;
        ui.lcdZoom.textContent = `ZOOM ${zoom.toFixed(1)}×`;
        ui.sliderZoom.value = zoom.toFixed(1);
        ui.valZoom.textContent = `${zoom.toFixed(1)}×`;
      },
    });

    leveling = new PracticeLeveling(ui.levelMount, {
      statusBadge: ui.levelStatus, warnText: ui.levelWarn, tipText: ui.levelTipText,
      btnViewAdjust: ui.btnLvlAdjust, btnViewInspect: ui.btnLvlInspect,
      btnConfirm: ui.btnConfirmLevel,
    }, {
      onHiChange: (actualHi) => scene.setInstrumentHeight(actualHi),
    });

    notebook = new PracticeNotebook({
      drawer: $('pr-notebook-drawer'), toggleBtn: $('btn-pr-notebook'), btnClose: $('btn-nb-close'),
      tabGuide: $('nb-tab-guide'), tabNotes: $('nb-tab-notes'), paneGuide: $('nb-pane-guide'), paneNotes: $('nb-pane-notes'),
      contractCard: $('nb-contract-card'), notesList: $('nb-notes-list'), notesEmpty: $('nb-notes-empty'),
      calcToggle: $('nb-calc-toggle'), calcBox: $('nb-calc-box'), inScratch: $('nb-in-scratch'), inTotal: $('nb-in-total'),
      btnSubmit: $('btn-nb-submit'), receipt: $('nb-receipt'), feedbackBox: $('nb-feedback'), feedbackMsg: $('nb-feedback-msg'),
      feedbackDiag: $('nb-feedback-diag'), btnBackField: $('btn-nb-back-field'), btnNewBuilding: $('btn-nb-new-building'),
      btnGuideNew: $('btn-nb-guide-new'),
    }, {
      getGroundTruth: () => ({ targetH: st.targetH, station: scene.station, hi: scene.hi, D: scene.getStationDistance() }),
      onNewBuilding: () => startNewExercise(),
      onOpenChange: (isOpen) => { if (isOpen && scene) scene.keys.clear(); },
      onToast: (msg) => showToast(msg),
    });

    const syncZoomCap = () => { ui.sliderZoom.max = hasItem('ocular_8x') ? '8' : '5'; };
    syncZoomCap();
    window.addEventListener('topolab:company-change', syncZoomCap);
    startNewExercise();
  }

  function setMode(mode) {
    st.activeMode = mode;
    const isPractice = mode === 'practice';
    tabLab.classList.toggle('active', !isPractice);
    tabPractice.classList.toggle('active', isPractice);
    tabLab.setAttribute('aria-selected', String(!isPractice));
    tabPractice.setAttribute('aria-selected', String(isPractice));
    labSidebar.hidden = labWorkspace.hidden = labAimPill.hidden = labResetBtn.hidden = isPractice;
    practiceShell.hidden = !isPractice;
    document.body.classList.toggle('is-practice-mode', isPractice);
    if (isPractice) practiceShell.scrollTop = 0;

    if (isPractice) { ensureInitialized(); scene.setActive(true); }
    else { if (scene) scene.setActive(false); if (leveling) leveling.stop(); }
  }

  tabLab.addEventListener('click', () => setMode('lab'));
  tabPractice.addEventListener('click', () => setMode('practice'));

  ui.promptsBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (btn) handleAction(btn.dataset.act);
  });

  ui.btnTapeHi.addEventListener('click', () => {
    st.tapeMenuOpen = false;
    scene.setTapeMode('hi');
    renderPrompts();
  });
  ui.btnTapeD.addEventListener('click', () => {
    st.tapeMenuOpen = false;
    scene.setTapeMode('D');
    renderPrompts();
  });
  ui.btnTapeCancel.addEventListener('click', () => {
    st.tapeMenuOpen = false;
    renderPrompts();
  });

  ui.btnConfirmLevel.addEventListener('click', () => {
    st.leveled = true;
    leveling.stop();
    ui.levelOverlay.hidden = true;
    scene.setMode('walk');
    renderPrompts();
    showToast('Teodolito nivelado! Pressione [E] para olhar pela ocular ou [T] para puxar a trena.');
  });
  ui.btnCancelLevel.addEventListener('click', () => {
    leveling.stop();
    ui.levelOverlay.hidden = true;
    scene.setMode('walk');
    renderPrompts();
  });

  ui.sliderZoom.addEventListener('input', (e) => {
    if (scene) scene.setOcularZoom(Number(e.target.value));
  });
  ui.btnExitOcular.addEventListener('click', () => handleAction('exit-ocular'));
  const jotLive = () => {
    if (!scene || !notebook) return;
    if (scene.mode === 'ocular') notebook.addOcularNote(st.liveOcular.z, st.liveOcular.hz);
    else if (st.liveTape) notebook.addTapeNote(st.liveTape);
  };
  ui.btnJotTape.addEventListener('click', jotLive);
  ui.btnJotOcular.addEventListener('click', jotLive);

  // Atalhos globais do Modo Prática de Campo
  window.addEventListener('keydown', (e) => {
    if (st.activeMode !== 'practice' || !scene) return;
    scene.shiftDown = e.shiftKey;
    const k = e.key.toLowerCase();

    if (k === 'escape') {
      if (notebook?.isOpen()) { notebook.close(); return; }
      if (scene.mode === 'ocular') { handleAction('exit-ocular'); return; }
      if (scene.mode === 'level') { ui.btnCancelLevel.click(); return; }
      if (st.tapeMenuOpen) { st.tapeMenuOpen = false; renderPrompts(); return; }
      if (scene.tapeMode !== 'none') { handleAction('stow-tape'); return; }
      return;
    }

    if (isTypingInField()) return;

    if (k === 'c' || k === 'tab') {
      e.preventDefault();
      notebook?.toggle();
      return;
    }
    if (k === 'f' && (scene.mode === 'ocular' || st.liveTape)) {
      e.preventDefault();
      jotLive();
      return;
    }

    if (scene.mode === 'level') return;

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
      else if (st.nearTripod && scene.tapeMode === 'none') {
        handleAction(st.leveled ? 'ocular' : 'level');
      }
    } else if (k === 'r' && scene.station && st.nearTripod && scene.tapeMode === 'none') {
      handleAction('pickup');
    }
  });

  window.addEventListener('keyup', (e) => {
    if (!scene) return;
    scene.shiftDown = e.shiftKey;
    scene.keys.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => { if (scene) scene.keys.clear(); });
}
