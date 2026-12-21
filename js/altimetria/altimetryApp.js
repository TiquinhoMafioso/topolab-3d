import { AltimetryScene } from './altimetryScene.js';
import { AltimetryNotebook } from './altimetryNotebook.js';
import { ALTIMETRY_TERRAIN_IDS, createAltimetryMission } from './altimetryMission.js';
import { createAltimetrySketchMode3d } from './altimetrySketchMode3d.js';
import { PracticeLeveling } from '../fase1/practiceLeveling.js';
import { createPracticeScenario } from '../fase1/practiceTerrains.js';
import { BIOME_IDS, ISLAND_BIOMES } from '../fase1/islandBiomes.js';
import { createWalkieTalkie } from '../fase1/walkieTalkie.js';
import { createPracticePauseMenu } from '../fase1/practicePauseMenu.js';
import { recordPhaseVisit, isAltimetryPracticeUnlocked } from '../hub.js';
import { enforcePhaseAccess } from '../phaseLocks.js';
import { isAuthModalOpen } from '../authUi.js';
import { getCurrentProfile, logResearchAttempt, saveProgressAndScore } from '../supabaseClient.js';

/**
 * AltimetryApp — Controlador principal da Fase 02 (`altimetria-pratica.html`):
 * Altimetria & Mira Falante nos 3 mapas elevados (Dois Platôs, Acrópole, Mirante),
 * troca de equipamento (Teodolito | Nível Óptico), ocular K = 100 (FS/FM/FI) e Walkie-Talkie.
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

function initAltimetryApp() {
  const $ = (id) => document.getElementById(id);
  const shell = $('practice-shell');
  if (!shell) return;

  const ui = {
    scenTitle: $('alt-scenario-title'), missionPill: $('alt-mission-pill'), controlsHint: $('pr-controls-hint'),
    promptsBar: $('pr-prompts-bar'), equipBar: $('alt-equip-bar'), equipBtns: document.querySelectorAll('.alt-equip-btn[data-equip]'),
    toast: $('pr-toast'), levelOverlay: $('pr-level-overlay'), levelMount: $('pr-level-3d-mount'),
    levelStatus: $('pr-level-status'), levelWarn: $('pr-level-warn'), levelTipText: $('pr-level-tip-text'),
    btnLvlAdjust: $('btn-lvl-adjust'), btnLvlInspect: $('btn-lvl-inspect'),
    btnConfirmLevel: $('btn-pr-confirm-level'), btnCancelLevel: $('btn-pr-cancel-level'),
    ocularOverlay: $('pr-ocular-overlay'), lcdModel: $('alt-lcd-model'), lcdZ: $('pr-lcd-z'), lcdZDms: $('pr-lcd-z-dms'),
    lcdHz: $('pr-lcd-hz'), lcdZoom: $('pr-lcd-zoom'), sliderZoom: $('pr-slider-zoom'), valZoom: $('pr-val-zoom'),
    btnExitOcular: $('btn-pr-exit-ocular'), btnJotOcular: $('btn-pr-jot-ocular'), hairFs: $('alt-hair-fs'), hairFi: $('alt-hair-fi'),
    internBubble: $('alt-intern-bubble'), btnShout: $('btn-alt-shout'),
    btnInternMira: $('btn-intern-mira'), btnInternLevel: $('btn-intern-level'), internBar: $('alt-intern-bar'),
  };

  const st = {
    active: true, scenario: null, mission: null, leveled: false, nearTripod: false,
    ocularAimInitialized: false, measuredHi: null, liveOcular: { z: 90, hz: 90 },
  };

  let toastTimer = null;
  const showToast = (msg) => {
    ui.toast.textContent = msg; ui.toast.hidden = false;
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { ui.toast.hidden = true; }, 3400);
  };

  let scene = null, leveling = null, notebook = null, pauseMenu = null, sketchMode = null;
  const walkie = createWalkieTalkie({
    container: shell,
    isBusy: () => !st.active || !scene || scene.mode === 'level' || !ui.levelOverlay.hidden || sketchMode?.isActive() || pauseMenu?.isOpen() || isAuthModalOpen() || isTypingInField(),
    onAnswer: () => scene?.releasePointerLock(),
  });
  getCurrentProfile().then(() => pauseMenu?.refreshAdminTools?.());
  let lastTerrainId = null, lastBiomeId = null;
  const pickRand = (arr, last) => {
    const pool = arr.filter((x) => x !== last);
    return pool[Math.floor(Math.random() * pool.length)] || arr[0];
  };

  function renderEquipmentUI() {
    if (!scene) return;
    const eq = scene.equipment;
    ui.equipBtns.forEach((b) => b.classList.toggle('active', b.dataset.equip === eq));
    if (ui.lcdModel) {
      ui.lcdModel.textContent = eq === 'level' ? 'NÍVEL ÓPTICO · Z=90°' : 'TEODOLITO · K=100';
    }
  }

  function renderPrompts() {
    if (!scene) return;
    if (scene.mode === 'level' || sketchMode?.isActive()) {
      ui.promptsBar.innerHTML = ''; ui.equipBar.hidden = true; ui.internBar.hidden = true;
      if (ui.internBubble && sketchMode?.isActive()) ui.internBubble.hidden = true;
      return;
    }
    if (scene.mode === 'ocular') {
      ui.equipBar.hidden = true; ui.internBar.hidden = true;
      ui.controlsHint.textContent = scene.equipment === 'level'
        ? 'Arrastar / A-D: Girar 360° (Z=90°) | Scroll: Zoom 12× | G: Gritar | C: Caderneta | Esc: Sair'
        : 'Arrastar / WASD: Mirar | Scroll: Zoom 12× | F: Anotar | G: Gritar | C: Caderneta | Esc: Sair';
      ui.promptsBar.innerHTML = '<button type="button" class="pr-chip-btn" data-act="exit-ocular"><kbd>E</kbd> / <kbd>Esc</kbd> Sair da Ocular</button>';
      return;
    }
    ui.controlsHint.textContent = 'WASD: Andar | Espaço: Pular | Q: Estagiário Mira | N: Nivelar | B: Croqui 3D | C: Caderneta | ESC: Menu';
    ui.equipBar.hidden = Boolean(scene.station) && !st.nearTripod;
    ui.internBar.hidden = false;

    const parts = [];
    if (!scene.station) {
      parts.push('<button type="button" class="pr-chip-btn is-amber" data-act="install"><kbd>E</kbd> Instalar Tripé aqui</button>');
    } else if (st.nearTripod) {
      parts.push(st.leveled
        ? `<button type="button" class="pr-chip-btn is-amber" data-act="ocular"><kbd>E</kbd> Usar ${scene.equipment === 'level' ? 'Nível Óptico' : 'Teodolito'}</button>`
        : '<button type="button" class="pr-chip-btn is-amber" data-act="level"><kbd>E</kbd> Nivelar Aparelho</button>');
      parts.push(`<button type="button" class="pr-chip-btn" data-act="v-tape"><kbd>T</kbd> ${scene.vTape?.isActive() ? 'Recolher Trena' : 'Medir hᵢ (Trena)'}</button>`,
        '<button type="button" class="pr-chip-btn" data-act="sketch-3d"><kbd>B</kbd> Croqui 3D</button>',
        '<button type="button" class="pr-chip-btn" data-act="pickup"><kbd>R</kbd> Recolher Tripé</button>');
    } else parts.push('<button type="button" class="pr-chip-btn" data-act="sketch-3d"><kbd>B</kbd> Croqui 3D</button>');
    ui.promptsBar.innerHTML = parts.join('');
  }

  function handleAction(act) {
    if (act === 'install') {
      const res = scene.installTripodAtPlayer();
      if (!res.ok) { showToast(res.reason); return; }
      st.leveled = false; st.ocularAimInitialized = false; st.measuredHi = null;
      leveling.randomizeInitialState(scene.hi);
      const rn = st.mission?.rn;
      showToast(rn
        ? (Math.abs(scene.station.y - rn.y) <= 0.08
          ? `✓ Estação na RN (Cota = ${rn.cota.toFixed(2).replace('.', ',')} m)! Pressione [E] para nivelar.`
          : '⚠️ Atenção: você está fora do nível da RN (Cota conhecida está no marco verde).')
        : 'Tripé montado! Pressione [E] para nivelar o aparelho.');
      renderPrompts();
    } else if (act === 'level') {
      scene.releasePointerLock(); scene.setMode('level');
      ui.levelOverlay.hidden = false; leveling.start(st.scenario?.biome?.id); renderPrompts();
    } else if (act === 'ocular') {
      const check = scene.isStationValid();
      if (!check.valid) { showToast(check.reason); return; }
      scene.setMode('ocular');
      if (!st.ocularAimInitialized) { scene.initOcularAim(); st.ocularAimInitialized = true; }
      ui.ocularOverlay.hidden = false; renderEquipmentUI(); renderPrompts();
      if (!scene.isMiraHeldByIntern()) showToast('Chame o estagiário com [Q] para segurar a mira no ponto desejado.');
    } else if (act === 'exit-ocular') {
      ui.ocularOverlay.hidden = true; scene.setMode('walk'); renderPrompts();
    } else if (act === 'pickup') {
      st.leveled = false; st.ocularAimInitialized = false; st.measuredHi = null;
      sketchMode?.resetSightMemory?.();
      scene.pickupTripod(); showToast('Tripé recolhido. Caminhe até outra estação e pressione [E] para montar.'); renderPrompts();
    } else if (act === 'v-tape') {
      const res = scene.toggleVerticalTape();
      if (!res.ok) return;
      if (res.active) {
        st.measuredHi = res.hi; notebook.setMeasuredHi(res.hi);
        showToast(`📏 Trena vertical: hᵢ = ${res.hi.toFixed(2).replace('.', ',')} m (anotado na Caderneta!)`);
      } else showToast('Trena vertical recolhida.');
      renderPrompts();
    } else if (act === 'sketch-3d') {
      if (scene.station && scene.mode === 'walk' && !notebook.isOpen() && ui.levelOverlay.hidden) {
        sketchMode?.toggle();
      }
    }
  }

  function startNewMission(forcedKind = null, biomeId = null, forcedVariant = null) {
    const chosenBiome = biomeId || pickRand(BIOME_IDS, lastBiomeId);
    lastTerrainId = 'hills'; lastBiomeId = chosenBiome;
    const hillsVariant = ['below', 'mid', 'above'].includes(forcedVariant)
      ? forcedVariant
      : pickRand(forcedKind === 'nivelamento' ? ['below', 'mid'] : ['below', 'mid', 'above']);
    st.scenario = createPracticeScenario('hills', chosenBiome, { hillsVariant });
    st.mission = createAltimetryMission(st.scenario, forcedKind);
    st.leveled = false; st.ocularAimInitialized = false; st.measuredHi = null;
    ui.levelOverlay.hidden = true; ui.ocularOverlay.hidden = true;
    leveling.stop(); leveling.setBiome(st.scenario.biome?.id);
    scene.setupMission(st.scenario, st.mission); sketchMode?.resetSightMemory?.(); notebook.resetForMission(st.mission);
    ui.scenTitle.textContent = st.scenario.title;
    ui.missionPill.textContent = st.mission.mode === 'nivelamento' ? 'NIVELAMENTO' : st.mission.badge;
    ui.missionPill.classList.toggle('is-niv', st.mission.mode === 'nivelamento');
    if (ui.btnInternMira) ui.btnInternMira.innerHTML = st.mission.mode === 'taqueometria' ? '<kbd>Q</kbd> Estagiário: Mira no Farol' : '<kbd>Q</kbd> Estagiário: Mira aqui';
    pauseMenu?.refreshAdminTools?.(); renderEquipmentUI(); renderPrompts();
    walkie?.triggerMissionBriefing(st.scenario.id, st.mission.briefing);
    showToast(`${st.mission.badge}: ${st.mission.shortDesc}`);
  }

  scene = new AltimetryScene($('practice-3d-mount'), {
    onProximityChange: (near) => { st.nearTripod = near; renderPrompts(); },
    onOcularChange: (hzDeg, zenithDeg, zoom, stadiaHalfPct) => {
      st.liveOcular = { z: zenithDeg, hz: hzDeg };
      ui.lcdZ.textContent = `${zenithDeg.toFixed(2)}°`;
      ui.lcdZDms.textContent = formatDMS(zenithDeg);
      ui.lcdHz.textContent = `${hzDeg.toFixed(1)}°`;
      ui.lcdZoom.textContent = `ZOOM ${zoom.toFixed(1)}×`;
      ui.sliderZoom.value = zoom.toFixed(1);
      ui.valZoom.textContent = `${zoom.toFixed(1)}×`;
      if (Number.isFinite(stadiaHalfPct) && ui.hairFs && ui.hairFi) {
        const clamped = Math.min(46, Math.max(0.8, stadiaHalfPct));
        ui.hairFs.style.top = `calc(50% - ${clamped.toFixed(3)}%)`;
        ui.hairFi.style.top = `calc(50% + ${clamped.toFixed(3)}%)`;
      }
      sketchMode?.recordAim?.({ station: scene.station, hi: scene.hi, aimHz: hzDeg, aimZ: zenithDeg, lighthouse: st.scenario?.lighthouse, miraHeld: scene.isMiraHeldByIntern(), miraPos: scene.mira.getPosition() });
    },
    onPointerLockEsc: () => {
      if (!notebook?.isOpen() && ui.levelOverlay.hidden && !walkie?.isOpen()) pauseMenu?.open();
    },
    onToast: showToast,
    onInternLeveled: () => { st.leveled = true; renderPrompts(); showToast('Estagiário nivelou o equipamento! Bolha centralizada.'); },
    onInternPrank: (prank) => {
      if (!ui.btnShout) return;
      ui.btnShout.hidden = !prank;
      ui.btnShout.classList.toggle('is-urgent', Boolean(prank));
    },
    onInternBubble: (pos, txt, isOcular) => {
      if (!ui.internBubble) return;
      if (!txt || (!pos && !isOcular)) { ui.internBubble.hidden = true; return; }
      ui.internBubble.hidden = false;
      ui.internBubble.textContent = `🎒 ${txt}`;
      ui.internBubble.classList.toggle('is-ocular-pos', isOcular);
      if (!isOcular && pos) {
        ui.internBubble.style.left = `${Math.max(70, Math.min(shell.clientWidth - 70, pos.x))}px`;
        ui.internBubble.style.top = `${Math.max(54, Math.min(shell.clientHeight - 80, pos.y))}px`;
      }
    },
  });

  sketchMode = createAltimetrySketchMode3d({
    scene: scene.scene, camera: scene.camera, renderer: scene.renderer, container: shell,
    worldGroup: scene.worldGroup, buildingGroup: scene.buildingGroup, theoGroup: scene.theo.group,
    playerGroup: scene.player.group, internGroup: scene.intern.char.group, miraGroup: scene.mira.root,
    getContext: () => ({
      station: scene.station, hi: scene.hi, equipment: scene.equipment,
      hasAimed: st.ocularAimInitialized, aimZ: scene.zenithDeg, aimHz: scene.hzDeg,
      miraHeld: scene.isMiraHeldByIntern(), miraPos: scene.mira.getPosition(), lighthouse: st.scenario?.lighthouse,
      rn: st.mission?.rn || null, missionKind: st.mission?.missionKind || null,
      targetBoxes: scene.staticBoxes, stakes: st.mission?.stakes || null,
      measuredHi: st.measuredHi, playerPos: { x: scene.player.x, y: scene.player.y, z: scene.player.z },
    }),
    getPrefs: () => ({ pointerLock: scene.pointerLockEnabled, sensitivity: scene.camSensitivity || 1 }),
    requestPointerLock: () => scene.requestPointerLock(),
    onStateChange: () => renderPrompts(),
  });
  scene.setSketchController(sketchMode);

  pauseMenu = createPracticePauseMenu({
    container: shell, escPillBtn: $('btn-hud-esc'), scene, exercisesUrl: 'altimetria-exercicios.html',
    controls: [
      ['WASD', 'Andar'], ['Espaço', 'Pular degraus'], ['Esq/Dir', 'Girar câmera'], ['Scroll', 'Zoom'],
      ['Q', 'Estagiário: Mira'], ['N', 'Estagiário: Nivelar'], ['T', 'Medir hᵢ (Trena)'], ['B', 'Modo Croqui 3D'], ['G', 'Gritar na ocular'],
    ],
    adminTools: {
      mapsLabel: 'Missão:',
      maps: [{ id: 'nivelamento', label: 'Nivelamento' }, { id: 'farol_altura', label: 'Farol: Altura' }, { id: 'farol_cota', label: 'Farol: Cota' }, { id: 'farol_completo', label: 'Farol: Completo' }],
      levels: [{ id: 'below', label: 'Abaixo' }, { id: 'mid', label: 'Meio' }, { id: 'above', label: 'Acima' }],
      biomes: BIOME_IDS.map((id) => ({ id, label: ISLAND_BIOMES[id].name })),
      getActiveMap: () => st.mission?.missionKind, getActiveLevel: () => st.scenario?.hillsVariant, getActiveBiome: () => st.scenario?.biome?.id,
      onSelectMap: (k) => startNewMission(k, st.scenario?.biome?.id || null, st.scenario?.hillsVariant || null),
      onSelectLevel: (v) => startNewMission(st.mission?.missionKind || 'farol_completo', st.scenario?.biome?.id || null, v),
      onSelectBiome: (bId) => startNewMission(st.mission?.missionKind || null, bId, st.scenario?.hillsVariant || null),
    },
  });
  leveling = new PracticeLeveling(ui.levelMount, {
    statusBadge: ui.levelStatus, warnText: ui.levelWarn, tipText: ui.levelTipText,
    btnViewAdjust: ui.btnLvlAdjust, btnViewInspect: ui.btnLvlInspect, btnConfirm: ui.btnConfirmLevel,
  }, {
    onHiChange: (actualHi) => scene.setInstrumentHeight(actualHi),
  });

  notebook = new AltimetryNotebook({
    drawer: $('pr-notebook-drawer'), toggleBtn: $('btn-pr-notebook'), btnClose: $('btn-nb-close'),
    tabGuide: $('nb-tab-guide'), tabNotes: $('nb-tab-notes'), paneGuide: $('nb-pane-guide'), paneNotes: $('nb-pane-notes'),
    missionCard: $('nb-mission-card'), taqBlock: $('alt-nb-taq'), nivBlock: $('alt-nb-niv'),
    inFs: $('alt-in-fs'), inFm: $('alt-in-fm'), inFi: $('alt-in-fi'), inZ: $('alt-in-z'), inDh: $('alt-in-dh'),
    lanceBody: $('alt-lance-body'), btnAddLance: $('btn-alt-add-lance'), lancePreview: $('alt-lance-preview'),
    answerLabel: $('alt-answer-label'), inAnswer: $('alt-in-answer'), btnSubmit: $('btn-nb-submit'),
    notesList: $('nb-notes-list'), notesEmpty: $('nb-notes-empty'),
    calcToggle: $('nb-calc-toggle'), calcBox: $('nb-calc-box'),
    feedbackBox: $('nb-feedback'), feedbackMsg: $('nb-feedback-msg'), feedbackDiag: $('nb-feedback-diag'),
    btnBackField: $('btn-nb-back-field'), btnNewMission: $('btn-nb-new-building'), btnGuideNew: $('btn-nb-guide-new'),
  }, {
    getDiagnosticTruth: () => scene.getDiagnosticTruth(),
    onNewMission: () => startNewMission(null),
    onSubmitted: (report) => {
      logResearchAttempt(report);
      if (report.isApproved) saveProgressAndScore({ unlockedLevel: 2, errorMeters: report.errorM });
    },
    onOpenChange: (isOpen) => {
      if (isOpen) { scene.releasePointerLock(); scene.keys.clear(); scene.triggerPlayerAction('write', 0.85); }
    },
    onToast: showToast,
  });

  ui.equipBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      st.ocularAimInitialized = false; sketchMode?.exit(true);
      scene.setEquipment(btn.dataset.equip); renderEquipmentUI(); renderPrompts();
      showToast(btn.dataset.equip === 'level'
        ? 'Nível Óptico acoplado (luneta horizontal travada em Z = 90°).'
        : 'Teodolito acoplado (leitura angular livre + taqueometria K = 100).');
    });
  });

  ui.promptsBar.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-act]');
    if (btn) handleAction(btn.dataset.act);
  });
  ui.btnConfirmLevel.addEventListener('click', () => {
    st.leveled = true; leveling.stop(); ui.levelOverlay.hidden = true; scene.setMode('walk');
    renderPrompts();
    showToast('Aparelho nivelado! Pressione [E] para olhar pela ocular ou [Q] para chamar o estagiário com a mira.');
  });
  ui.btnCancelLevel.addEventListener('click', () => {
    leveling.stop();
    leveling.setBiome(st.scenario.biome?.id); ui.levelOverlay.hidden = true; scene.setMode('walk'); renderPrompts();
  });
  ui.sliderZoom.addEventListener('input', (e) => scene.setOcularZoom(Number(e.target.value)));
  ui.btnExitOcular.addEventListener('click', () => handleAction('exit-ocular'));
  ui.btnShout?.addEventListener('click', () => scene.shoutAtIntern());
  ui.btnInternMira?.addEventListener('click', () => scene.commandInternHoldMira());
  ui.btnInternLevel?.addEventListener('click', () => scene.commandInternLevel(st.leveled));
  ui.btnJotOcular.addEventListener('click', () => {
    if (scene.mode === 'ocular') notebook.addOcularNote(st.liveOcular.z, st.liveOcular.hz, scene.equipment);
  });

  window.addEventListener('keydown', (e) => {
    if (!st.active) return;
    scene.shiftDown = e.shiftKey;
    const k = e.key.toLowerCase();
    if (isAuthModalOpen()) return;

    if (k === 'escape') {
      if (notebook.isOpen()) { notebook.close(); return; }
      if (sketchMode?.isActive()) { sketchMode.exit(false); return; }
      if (pauseMenu?.isOpen()) { pauseMenu.close(false); return; }
      if (walkie?.isOpen()) { walkie.handleKey(e); return; }
      if (scene.mode === 'ocular') { handleAction('exit-ocular'); return; }
      if (scene.mode === 'level') { ui.btnCancelLevel.click(); return; }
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
    if (k === 'f' && scene.mode === 'ocular') {
      e.preventDefault();
      notebook.addOcularNote(st.liveOcular.z, st.liveOcular.hz, scene.equipment);
      return;
    }
    if (scene.mode === 'level') return;
    if ((e.code === 'Space' || k === ' ') && scene.mode === 'walk' && !notebook.isOpen()) {
      e.preventDefault(); scene.requestJump(); return;
    }
    if (['w', 'a', 's', 'd', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) {
      e.preventDefault(); scene.keys.add(k); return;
    }
    if (scene.mode === 'ocular') {
      if (k === 'e') handleAction('exit-ocular');
      else if (k === 'g') { e.preventDefault(); scene.shoutAtIntern(); }
      else if (k === '+' || k === '=') scene.setOcularZoom(scene.zoom + 0.8);
      else if (k === '-') scene.setOcularZoom(scene.zoom - 0.8);
      return;
    }
    if (k === 'q') scene.commandInternHoldMira();
    else if (k === 'n') scene.commandInternLevel(st.leveled);
    else if (k === 't' && scene.station && st.nearTripod) handleAction('v-tape');
    else if (k === 'e') {
      if (!scene.station) handleAction('install');
      else if (st.nearTripod) handleAction(st.leveled ? 'ocular' : 'level');
    } else if (k === 'r' && scene.station && st.nearTripod) handleAction('pickup');
  });

  window.addEventListener('keyup', (e) => {
    scene.shiftDown = e.shiftKey;
    scene.keys.delete(e.key.toLowerCase());
  });
  window.addEventListener('blur', () => scene.keys.clear());

  scene.setActive(true);
  requestAnimationFrame(() => scene.resize());
  walkie?.setActive(true);
  startNewMission(null);
}

enforcePhaseAccess('altimetria').then(async (ok) => {
  if (!ok) return;
  if (!isAltimetryPracticeUnlocked()) await getCurrentProfile();
  if (!isAltimetryPracticeUnlocked()) {
    window.location.replace('altimetria-exercicios.html');
    return;
  }
  recordPhaseVisit('altimetria');
  initAltimetryApp();
});
