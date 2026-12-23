import { isAdminSession, onAuthChange } from '../supabaseClient.js';
import { openAuthModal } from '../authUi.js';

/**
 * PracticePauseMenu — Menu de Pausa (ESC) em estilo Caderneta Espiral Pautada,
 * centralizando Tela Cheia, Perfil/Ranking, navegação, câmera e controles ADM
 * (troca manual de Mapa e Bioma visível exclusivamente para is_admin === true).
 */

const CAM_PREFS_KEY = 'topolab_cam_prefs_v1';

const DEFAULT_CONTROLS = [
  ['WASD', 'Andar'],
  ['Espaço', 'Pular degraus'],
  ['Esq/Dir', 'Girar câmera'],
  ['Scroll', 'Zoom da câmera'],
  ['E', 'Armar / Usar aparelho'],
  ['T', 'Trena · R Recolher'],
  ['F', 'Anotar leitura'],
  ['C', 'Caderneta · V/X Rádio'],
];

function loadCamPrefs() {
  try {
    const raw = localStorage.getItem(CAM_PREFS_KEY);
    if (!raw) return { sensitivity: 1.0, pointerLock: false };
    const p = JSON.parse(raw);
    const sens = Math.max(0.5, Math.min(2.0, Number(p.sensitivity) || 1.0));
    return { sensitivity: Math.round(sens * 10) / 10, pointerLock: Boolean(p.pointerLock) };
  } catch {
    return { sensitivity: 1.0, pointerLock: false };
  }
}

function saveCamPrefs(prefs) {
  try { localStorage.setItem(CAM_PREFS_KEY, JSON.stringify(prefs)); } catch { /* silencioso */ }
}

export function createPracticePauseMenu({
  container,
  topFullscreenBtn = null,
  escPillBtn = null,
  scene,
  exercisesUrl = 'fase1-exercicios.html',
  controls = DEFAULT_CONTROLS,
  adminTools = null,
  onOpenChange = null,
} = {}) {
  if (!container) return null;

  const prefs = loadCamPrefs();
  let openState = false;

  const controlsHtml = controls
    .map(([key, label]) => `<span><kbd>${key}</kbd> ${label}</span>`)
    .join('');

  const overlay = document.createElement('div');
  overlay.className = 'pm-backdrop';
  overlay.id = 'pr-pause-overlay';
  overlay.hidden = true;
  overlay.innerHTML = `
    <div class="pm-card is-notebook" role="dialog" aria-modal="true" aria-label="Caderneta de Pausa">
      <div class="pm-spiral" aria-hidden="true"></div>
      <div class="pm-scroll-body">
        <div class="pm-head">
          <div>
            <span class="pm-kicker">CADERNETA DE CAMPO · PAUSA</span>
            <h2>Pausa no Levantamento</h2>
          </div>
          <button type="button" class="pm-close" id="pm-btn-close" aria-label="Continuar">×</button>
        </div>

        <button type="button" class="pm-primary-btn" id="pm-btn-resume">▶ Continuar em Campo</button>

        <div class="pm-nav-grid">
          <button type="button" class="pm-action-btn" id="pm-btn-fullscreen">⛶ Tela Cheia</button>
          <button type="button" class="pm-action-btn" id="pm-btn-auth">👤 Perfil / 🏆 Ranking</button>
          <a href="${exercisesUrl}" class="pm-action-btn">📓 Voltar aos Exercícios</a>
          <a href="index.html" class="pm-action-btn">← Menu Principal</a>
        </div>

        <div class="pm-group">
          <label class="pm-toggle-row" for="pm-chk-lock">
            <div>
              <strong>🎯 Modo Câmera Livre (Travar Mouse)</strong>
              <span>Clique na cena para girar sem segurar botão · ESC libera o cursor</span>
            </div>
            <input type="checkbox" id="pm-chk-lock" class="pm-switch" />
          </label>
          <div class="pm-slider-row">
            <div class="pm-slider-head">
              <label for="pm-slider-sens">Sensibilidade da Câmera</label>
              <output id="pm-val-sens">1.0×</output>
            </div>
            <input type="range" id="pm-slider-sens" min="0.5" max="2.0" step="0.1" value="1.0" />
          </div>
        </div>

        <div class="adm-field-box" id="pm-adm-box" hidden></div>

        <div class="pm-controls-box">
          <h3>Resumo dos Controles</h3>
          <div class="pm-controls-grid">${controlsHtml}</div>
        </div>

        <div class="pm-foot">
          <span>TopoLab 3D · Prática de Campo</span>
          <span><kbd>ESC</kbd> para voltar</span>
        </div>
      </div>
    </div>
  `;
  container.appendChild(overlay);

  const relockPill = document.createElement('div');
  relockPill.className = 'pm-relock-pill';
  relockPill.textContent = 'Clique na tela para travar o cursor';
  relockPill.hidden = true;
  container.appendChild(relockPill);

  const syncRelockPill = () => {
    const dom = scene?.renderer?.domElement;
    const locked = Boolean(dom && document.pointerLockElement === dom);
    if (locked || !prefs.pointerLock || openState) relockPill.hidden = true;
  };

  const el = {
    btnClose: overlay.querySelector('#pm-btn-close'),
    btnResume: overlay.querySelector('#pm-btn-resume'),
    btnAuth: overlay.querySelector('#pm-btn-auth'),
    chkLock: overlay.querySelector('#pm-chk-lock'),
    sliderSens: overlay.querySelector('#pm-slider-sens'),
    valSens: overlay.querySelector('#pm-val-sens'),
    btnFull: overlay.querySelector('#pm-btn-fullscreen'),
    admBox: overlay.querySelector('#pm-adm-box'),
  };

  function renderAdminTools() {
    if (!el.admBox) return;
    if (!adminTools || !isAdminSession()) {
      el.admBox.hidden = true;
      el.admBox.innerHTML = '';
      return;
    }
    el.admBox.hidden = false;
    const activeMap = adminTools.getActiveMap?.() || null;
    const activeLvl = adminTools.getActiveLevel?.() || null;
    const activeBiome = adminTools.getActiveBiome?.() || null;

    const mapHtml = adminTools.maps?.length
      ? `<div class="adm-row"><span class="adm-row-lbl">${adminTools.mapsLabel || 'Mapa:'}</span><div class="adm-chips">${adminTools.maps
          .map((m) => `<button type="button" class="adm-chip ${m.id === activeMap ? 'is-active' : ''}" data-adm-map="${m.id}">${m.label}</button>`)
          .join('')}</div></div>`
      : '';

    const lvlHtml = adminTools.levels?.length
      ? `<div class="adm-row"><span class="adm-row-lbl">Nível do Farol:</span><div class="adm-chips">${adminTools.levels
          .map((l) => `<button type="button" class="adm-chip ${l.id === activeLvl ? 'is-active' : ''}" data-adm-lvl="${l.id}">${l.label}</button>`)
          .join('')}</div></div>`
      : '';

    const biomeHtml = adminTools.biomes?.length
      ? `<div class="adm-row"><span class="adm-row-lbl">Bioma:</span><div class="adm-chips">${adminTools.biomes
          .map((b) => `<button type="button" class="adm-chip ${b.id === activeBiome ? 'is-active' : ''}" data-adm-biome="${b.id}">${b.label}</button>`)
          .join('')}</div></div>`
      : '';

    el.admBox.innerHTML = `<span class="adm-stamp">🛡️ CONTROLE ADM</span>${mapHtml}${lvlHtml}${biomeHtml}`;
  }

  el.admBox.addEventListener('click', (e) => {
    const mBtn = e.target.closest('[data-adm-map]');
    if (mBtn && adminTools?.onSelectMap) { adminTools.onSelectMap(mBtn.dataset.admMap); renderAdminTools(); return; }
    const lBtn = e.target.closest('[data-adm-lvl]');
    if (lBtn && adminTools?.onSelectLevel) { adminTools.onSelectLevel(lBtn.dataset.admLvl); renderAdminTools(); return; }
    const bBtn = e.target.closest('[data-adm-biome]');
    if (bBtn && adminTools?.onSelectBiome) { adminTools.onSelectBiome(bBtn.dataset.admBiome); renderAdminTools(); }
  });

  function applyPrefsToScene() {
    el.chkLock.checked = prefs.pointerLock;
    el.sliderSens.value = prefs.sensitivity.toFixed(1);
    el.valSens.textContent = `${prefs.sensitivity.toFixed(1)}×`;
    scene?.setCameraPrefs?.({ sensitivity: prefs.sensitivity, pointerLock: prefs.pointerLock });
  }

  function syncFullscreenUi() {
    const isFull = Boolean(document.fullscreenElement);
    el.btnFull.textContent = isFull ? '⤢ Sair da Tela Cheia' : '⛶ Tela Cheia';
    if (topFullscreenBtn) {
      topFullscreenBtn.textContent = isFull ? '⤢' : '⛶';
      topFullscreenBtn.classList.toggle('is-active', isFull);
    }
  }

  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
      else await document.exitFullscreen();
    } catch { /* navegador bloqueou ou não suporta */ }
    syncFullscreenUi();
  }

  function open() {
    if (openState) return;
    openState = true;
    relockPill.hidden = true;
    scene?.releasePointerLock?.();
    scene?.keys?.clear();
    syncFullscreenUi();
    renderAdminTools();
    overlay.hidden = false;
    onOpenChange?.(true);
  }

  function tryRequestLockSync() {
    const dom = scene?.renderer?.domElement;
    if (!dom || document.pointerLockElement === dom || scene?.mode === 'level') return;
    try {
      const p = dom.requestPointerLock?.();
      if (p && typeof p.catch === 'function') {
        p.catch(() => { if (!openState && prefs.pointerLock) relockPill.hidden = false; });
      }
    } catch {
      if (!openState && prefs.pointerLock) relockPill.hidden = false;
    }
  }

  function close(tryLock = false) {
    if (!openState) return;
    openState = false;
    overlay.hidden = true;
    onOpenChange?.(false);
    if (!prefs.pointerLock || scene?.mode === 'level') { relockPill.hidden = true; return; }
    if (tryLock) {
      relockPill.hidden = true;
      tryRequestLockSync();
    } else {
      relockPill.hidden = false;
    }
  }

  function toggle() {
    if (openState) close(false);
    else open();
  }

  el.btnClose.addEventListener('click', () => close(true));
  el.btnResume.addEventListener('click', () => close(true));
  el.btnAuth.addEventListener('click', () => openAuthModal('account'));
  overlay.addEventListener('click', (e) => { if (e.target === overlay) close(false); });
  if (escPillBtn) escPillBtn.addEventListener('click', () => open());

  el.chkLock.addEventListener('change', () => {
    prefs.pointerLock = el.chkLock.checked;
    saveCamPrefs(prefs);
    applyPrefsToScene();
    if (!prefs.pointerLock) { relockPill.hidden = true; scene?.releasePointerLock?.(); }
  });

  el.sliderSens.addEventListener('input', () => {
    prefs.sensitivity = Math.round(Number(el.sliderSens.value) * 10) / 10;
    saveCamPrefs(prefs);
    applyPrefsToScene();
  });

  el.btnFull.addEventListener('click', toggleFullscreen);
  if (topFullscreenBtn) topFullscreenBtn.addEventListener('click', toggleFullscreen);
  document.addEventListener('fullscreenchange', syncFullscreenUi);
  document.addEventListener('pointerlockchange', syncRelockPill);
  onAuthChange(() => renderAdminTools());

  applyPrefsToScene();
  syncFullscreenUi();
  renderAdminTools();

  return {
    open,
    close,
    toggle,
    isOpen: () => openState,
    refreshAdminTools: renderAdminTools,
    getPrefs: () => ({ ...prefs }),
  };
}

/**
 * Conecta controles de câmera ao canvas 3D: bloqueia menu de contexto (botão direito),
 * suporta arraste com botões esquerdo/direito, sensibilidade configurável e Pointer Lock opcional.
 */
export function bindSceneCameraInput(sc) {
  const dom = sc.renderer.domElement;
  const isSketch = () => Boolean(sc.sketchCtrl?.isActive?.());
  const isMobile = document.documentElement.classList.contains('is-mobile-hud')
    || window.matchMedia?.('(pointer: coarse)').matches
    || new URLSearchParams(window.location.search).get('mobile') === '1';
  if (isMobile) sc.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  dom.addEventListener('contextmenu', (e) => e.preventDefault());

  const applyDelta = (dx, dy) => {
    const s = sc.camSensitivity || 1.0;
    if (sc.mode === 'walk') {
      sc.camYaw -= dx * 0.0055 * s;
      sc.camPitch = Math.max(-0.58, Math.min(1.05, sc.camPitch + dy * 0.0042 * s));
    } else if (sc.mode === 'ocular') {
      const sens = (0.085 * s) / sc.zoom;
      sc.hzDeg = (sc.hzDeg - dx * sens + 360) % 360;
      sc.zenithDeg = sc.equipment === 'level' ? 90 : Math.max(5, Math.min(160, sc.zenithDeg - dy * sens));
      sc._applyOcularCamera();
      if (sc._emitOcular) sc._emitOcular();
      else sc.callbacks.onOcularChange(sc.hzDeg, sc.zenithDeg, sc.zoom);
    }
  };
  sc._applyMobileDelta = applyDelta;
  window.__topolabActiveScene = sc;

  const syncRendererSize = () => {
    if (!sc.renderer || !sc.camera) return;
    const vv = window.visualViewport;
    const w = Math.round((isMobile ? (vv?.width || window.innerWidth) : sc.mountEl?.clientWidth) || window.innerWidth || 1);
    const h = Math.round((isMobile ? (vv?.height || window.innerHeight) : sc.mountEl?.clientHeight) || window.innerHeight || 1);
    if (w < 2 || h < 2) return;
    sc.camera.aspect = w / h;
    sc.camera.updateProjectionMatrix();
    sc.renderer.setSize(w, h, true);
  };
  sc._syncRendererSize = syncRendererSize;
  const onOrient = () => { syncRendererSize(); setTimeout(syncRendererSize, 150); setTimeout(syncRendererSize, 400); };
  window.addEventListener('resize', syncRendererSize);
  window.visualViewport?.addEventListener('resize', syncRendererSize);
  if (typeof ResizeObserver !== 'undefined' && sc.mountEl) new ResizeObserver(syncRendererSize).observe(sc.mountEl);
  window.addEventListener('orientationchange', onOrient);
  window.matchMedia?.('(orientation: landscape)').addEventListener?.('change', onOrient);
  requestAnimationFrame(syncRendererSize);

  dom.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' && document.documentElement.classList.contains('is-mobile-hud')) return;
    if ((e.button !== 0 && e.button !== 2) || !sc.active || sc.mode === 'level' || isSketch()) return;
    if (sc.pointerLockEnabled && document.pointerLockElement !== dom && e.button === 0) {
      e.preventDefault();
      try { const p = dom.requestPointerLock?.(); p?.catch?.(() => {}); } catch { /* cooldown */ }
      return;
    }
    sc.dragState = { x: e.clientX, y: e.clientY, yaw: sc.camYaw, pitch: sc.camPitch, hz: sc.hzDeg, z: sc.zenithDeg };
    dom.setPointerCapture(e.pointerId);
    dom.style.cursor = 'grabbing';
  });

  dom.addEventListener('pointermove', (e) => {
    if (!sc.active || !sc.dragState || document.pointerLockElement === dom || isSketch()) return;
    const dx = (e.clientX - sc.dragState.x) * (sc.camSensitivity || 1.0);
    const dy = (e.clientY - sc.dragState.y) * (sc.camSensitivity || 1.0);
    if (sc.mode === 'walk') {
      sc.camYaw = sc.dragState.yaw - dx * 0.006;
      sc.camPitch = Math.max(-0.58, Math.min(1.05, sc.dragState.pitch + dy * 0.0045));
    } else if (sc.mode === 'ocular') {
      const sens = 0.085 / sc.zoom;
      sc.hzDeg = (sc.dragState.hz - dx * sens + 360) % 360;
      sc.zenithDeg = sc.equipment === 'level' ? 90 : Math.max(5, Math.min(160, sc.dragState.z - dy * sens));
      sc._applyOcularCamera();
      if (sc._emitOcular) sc._emitOcular();
      else sc.callbacks.onOcularChange(sc.hzDeg, sc.zenithDeg, sc.zoom);
    }
  });

  document.addEventListener('mousemove', (e) => {
    if (!sc.active || document.pointerLockElement !== dom || sc.mode === 'level' || isSketch()) return;
    applyDelta(e.movementX || 0, e.movementY || 0);
  });

  document.addEventListener('pointerlockchange', () => {
    const locked = document.pointerLockElement === dom;
    if (sc._wasLocked && !locked) {
      const suppressed = sc._suppressLockEsc;
      sc._suppressLockEsc = false;
      if (!suppressed && sc.active && !isSketch()) sc.callbacks.onPointerLockEsc?.();
    } else if (!locked) {
      sc._suppressLockEsc = false;
    }
    sc._wasLocked = locked;
  });

  const stop = (e) => {
    if (!sc.dragState) return;
    sc.dragState = null;
    dom.style.cursor = sc.mode === 'ocular' ? 'grab' : 'default';
    if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
  };
  dom.addEventListener('pointerup', stop);
  dom.addEventListener('pointercancel', stop);

  dom.addEventListener('wheel', (e) => {
    if (!sc.active || isSketch()) return;
    if (sc.mode === 'ocular') { e.preventDefault(); sc.setOcularZoom(sc.zoom + (e.deltaY < 0 ? 0.3 : -0.3)); }
    else if (sc.mode === 'walk') { e.preventDefault(); sc.camDist = Math.max(5.0, Math.min(24.0, sc.camDist + (e.deltaY > 0 ? 1.1 : -1.1))); }
  }, { passive: false });
}
