import { MOBILE_ICONS } from './mobileHudIcons.js';

/**
 * MobileControls — Controles touch estilo MOBA (Mobile Legends) para as Práticas de Campo 3D
 * (`fase1-pratica.html` e `altimetria-pratica.html`). Ativa automaticamente em dispositivos touch
 * ou com `?mobile=1` na URL (mantendo Desktop 100% intacto).
 */

function isMobileMode() {
  const forced = new URLSearchParams(window.location.search).get('mobile') === '1';
  if (forced) return true;
  return Boolean(window.matchMedia?.('(pointer: coarse)').matches || 'ontouchstart' in window);
}

function sendKey(code, key, type) {
  window.dispatchEvent(new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true }));
}
function tapKey(code, key = '') {
  sendKey(code, key || code.replace('Key', '').toLowerCase(), 'keydown');
  setTimeout(() => sendKey(code, key || code.replace('Key', '').toLowerCase(), 'keyup'), 45);
}

function initMobileHud() {
  if (!isMobileMode()) return;
  document.documentElement.classList.add('is-mobile-hud');
  document.body.classList.add('mobile-hud-active');
  const isPhase2 = Boolean(document.getElementById('alt-practice-root'));

  // 1. Aviso de orientação horizontal (portrait)
  const gate = document.createElement('div');
  gate.className = 'mh-portrait-gate';
  gate.innerHTML = `
    <div class="mh-portrait-icon">${MOBILE_ICONS.rotatePhone}</div>
    <h2>Gire o celular na horizontal</h2>
    <p>A Prática de Campo 3D usa controles de duas mãos (joystick + câmera). Vire o aparelho para o modo paisagem.</p>`;
  document.body.appendChild(gate);

  // 2. HUD MOBA (Joystick + Arco de Habilidades + Modo Luneta com D-pad fino)
  const root = document.createElement('div');
  root.className = 'mh-root';
  root.innerHTML = `
    <div class="mh-joy-zone" id="mh-joy-zone" aria-label="Joystick de movimento">
      <div class="mh-joy-knob" id="mh-joy-knob"></div>
    </div>

    <div class="mh-skills-arc" aria-label="Habilidades de campo">
      <button type="button" class="mh-btn is-main is-dim" id="mh-act-main" aria-label="Interagir ou Medir">
        ${MOBILE_ICONS.interact}<span class="mh-btn-lbl" id="mh-main-lbl">Interagir</span>
      </button>
      <button type="button" class="mh-btn is-skill-1" id="mh-sk-1" aria-label="${isPhase2 ? 'Mira Falante' : 'Trena'}">
        ${MOBILE_ICONS.tape}<span class="mh-btn-lbl">${isPhase2 ? 'Mira' : 'Trena'}</span>
      </button>
      <button type="button" class="mh-btn is-skill-2" id="mh-sk-2" aria-label="Luneta">
        ${MOBILE_ICONS.scope}<span class="mh-btn-lbl">Luneta</span>
      </button>
      <button type="button" class="mh-btn is-skill-3" id="mh-sk-3" aria-label="Teodolito ou Estação">
        ${MOBILE_ICONS.tripod}<span class="mh-btn-lbl">Estação</span>
      </button>
      <button type="button" class="mh-btn is-spell-1" id="mh-sp-nb" aria-label="Caderneta">
        ${MOBILE_ICONS.notebook}<span class="mh-btn-lbl">Caderno</span>
      </button>
      <button type="button" class="mh-btn is-spell-2" id="mh-sp-aux" aria-label="Croqui 3D">
        ${MOBILE_ICONS.sketch}<span class="mh-btn-lbl">Croqui</span>
      </button>
      <button type="button" class="mh-btn is-spell-3" id="mh-sp-jump" aria-label="Pular">
        ${MOBILE_ICONS.jump}<span class="mh-btn-lbl">Pular</span>
      </button>
    </div>

    <div class="mh-ocular-ui" aria-label="Controles de precisão da luneta">
      <div class="mh-dpad">
        <button type="button" class="mh-dpad-btn is-up" data-dpad="0,-1.6" aria-label="Subir visada">${MOBILE_ICONS.arrowUp}</button>
        <button type="button" class="mh-dpad-btn is-down" data-dpad="0,1.6" aria-label="Descer visada">${MOBILE_ICONS.arrowDown}</button>
        <button type="button" class="mh-dpad-btn is-left" data-dpad="-1.6,0" aria-label="Girar esquerda">${MOBILE_ICONS.arrowLeft}</button>
        <button type="button" class="mh-dpad-btn is-right" data-dpad="1.6,0" aria-label="Girar direita">${MOBILE_ICONS.arrowRight}</button>
      </div>
      <div class="mh-ocular-actions">
        <button type="button" class="mh-oc-btn is-confirm" id="mh-oc-jot">${MOBILE_ICONS.check}<span>Anotar Leitura</span></button>
        <button type="button" class="mh-oc-btn is-exit" id="mh-oc-exit">${MOBILE_ICONS.close}<span>Sair da Luneta</span></button>
      </div>
    </div>`;
  document.body.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const joyZone = $('#mh-joy-zone'), joyKnob = $('#mh-joy-knob');
  const btnMain = $('#mh-act-main'), mainLbl = $('#mh-main-lbl');
  const btnSk1 = $('#mh-sk-1'), btnSk2 = $('#mh-sk-2'), btnSk3 = $('#mh-sk-3');

  // ===== 3. JOYSTICK VIRTUAL MULTI-TOUCH -> WASD =====
  let joyPid = null;
  const activeKeys = { KeyW: false, KeyS: false, KeyA: false, KeyD: false };
  const setMoveKey = (code, pressed) => {
    if (activeKeys[code] === pressed) return;
    activeKeys[code] = pressed;
    sendKey(code, code.replace('Key', '').toLowerCase(), pressed ? 'keydown' : 'keyup');
  };
  const releaseJoy = () => {
    joyPid = null;
    joyKnob.style.transform = 'translate(0px, 0px)';
    Object.keys(activeKeys).forEach((k) => setMoveKey(k, false));
  };

  function updateJoy(clientX, clientY) {
    const r = joyZone.getBoundingClientRect();
    const cx = r.left + r.width * 0.5, cy = r.top + r.height * 0.5, maxR = r.width * 0.38;
    let dx = clientX - cx, dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
    joyKnob.style.transform = `translate(${dx.toFixed(1)}px, ${dy.toFixed(1)}px)`;
    const nx = dx / maxR, ny = dy / maxR, dead = 0.24;
    setMoveKey('KeyW', ny < -dead);
    setMoveKey('KeyS', ny > dead);
    setMoveKey('KeyA', nx < -dead);
    setMoveKey('KeyD', nx > dead);
  }

  joyZone.addEventListener('pointerdown', (e) => {
    if (joyPid !== null) return;
    e.preventDefault(); e.stopPropagation();
    joyPid = e.pointerId; joyZone.setPointerCapture(e.pointerId);
    updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPid) return;
    e.preventDefault(); updateJoy(e.clientX, e.clientY);
  });
  joyZone.addEventListener('pointerup', (e) => { if (e.pointerId === joyPid) releaseJoy(); });
  joyZone.addEventListener('pointercancel', (e) => { if (e.pointerId === joyPid) releaseJoy(); });
  window.addEventListener('blur', releaseJoy);

  // ===== 4. GIRO DE CÂMERA LIVRE MULTI-TOUCH (20% SENSIBILIDADE NA LUNETA) =====
  let camPid = null, lastX = 0, lastY = 0;
  window.addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'touch' && new URLSearchParams(location.search).get('mobile') !== '1') return;
    if (camPid !== null || e.pointerId === joyPid) return;
    if (e.target.closest('.mh-root, .pm-backdrop, .nb-sheet, .auth-backdrop, .lvl-modal, button, input, select, a')) return;
    const sc = window.__topolabActiveScene;
    if (!sc || !sc.active || sc.mode === 'level' || sc.sketchCtrl?.isActive?.()) return;
    camPid = e.pointerId; lastX = e.clientX; lastY = e.clientY;
  }, { passive: true });

  window.addEventListener('pointermove', (e) => {
    if (e.pointerId !== camPid) return;
    const sc = window.__topolabActiveScene;
    if (!sc || !sc._applyMobileDelta) return;
    const dx = e.clientX - lastX, dy = e.clientY - lastY;
    lastX = e.clientX; lastY = e.clientY;
    const mult = sc.mode === 'ocular' ? 0.20 : 1.0;
    sc._applyMobileDelta(dx * mult, dy * mult);
  }, { passive: true });

  const endCam = (e) => { if (e.pointerId === camPid) camPid = null; };
  window.addEventListener('pointerup', endCam);
  window.addEventListener('pointercancel', endCam);

  // ===== 5. AÇÕES DO ARCO DE SKILLS =====
  btnMain.addEventListener('click', () => {
    const sc = window.__topolabActiveScene;
    if (sc?.tapeMode && sc.tapeMode !== 'none') { tapKey('KeyF', 'f'); return; }
    tapKey('KeyE', 'e');
  });
  btnSk1.addEventListener('click', () => tapKey(isPhase2 ? 'KeyQ' : 'KeyT', isPhase2 ? 'q' : 't'));
  btnSk2.addEventListener('click', () => {
    const sc = window.__topolabActiveScene;
    if (sc?.mode === 'ocular') tapKey('Escape', 'Escape');
    else tapKey('KeyE', 'e');
  });
  btnSk3.addEventListener('click', () => {
    const sc = window.__topolabActiveScene;
    if (sc?.station && sc?.nearTripod) tapKey('KeyR', 'r');
    else tapKey(isPhase2 ? 'KeyN' : 'KeyE', isPhase2 ? 'n' : 'e');
  });
  $('#mh-sp-nb').addEventListener('click', () => tapKey('KeyC', 'c'));
  $('#mh-sp-aux').addEventListener('click', () => {
    const sc = window.__topolabActiveScene;
    if (sc?.station) tapKey('KeyB', 'b');
    else if (sc) { sc.camYaw = 0; sc.camPitch = 0.26; }
  });
  $('#mh-sp-jump').addEventListener('click', () => tapKey('Space', ' '));

  // ===== 6. MODO LUNETA: D-PAD DE AJUSTE FINO + ANOTAR + SAIR =====
  let dpadTimer = null;
  const stopDpad = () => { if (dpadTimer) { clearInterval(dpadTimer); dpadTimer = null; } };
  root.querySelectorAll('.mh-dpad-btn').forEach((btn) => {
    const [sx, sy] = btn.dataset.dpad.split(',').map(Number);
    const nudge = () => window.__topolabActiveScene?._applyMobileDelta?.(sx, sy);
    btn.addEventListener('pointerdown', (e) => {
      e.preventDefault(); stopDpad(); nudge();
      dpadTimer = setInterval(nudge, 60);
    });
    btn.addEventListener('pointerup', stopDpad);
    btn.addEventListener('pointercancel', stopDpad);
    btn.addEventListener('pointerleave', stopDpad);
  });
  $('#mh-oc-jot').addEventListener('click', () => tapKey('KeyF', 'f'));
  $('#mh-oc-exit').addEventListener('click', () => tapKey('Escape', 'Escape'));

  // ===== 7. SINCRONIZAÇÃO CONTEXTUAL DO HUD =====
  setInterval(() => {
    const sc = window.__topolabActiveScene;
    if (!sc) return;
    const inOcular = sc.mode === 'ocular';
    const inLevel = sc.mode === 'level';
    const pauseOpen = !document.getElementById('pr-pause-overlay')?.hidden;
    root.hidden = inLevel || pauseOpen;
    root.classList.toggle('is-ocular', inOcular);
    if (inOcular || inLevel || pauseOpen) releaseJoy();

    const hasTape = Boolean(sc.tapeMode && sc.tapeMode !== 'none');
    const canInteract = hasTape || Boolean(sc.nearTripod) || !sc.station;
    btnMain.classList.toggle('is-available', canInteract);
    btnMain.classList.toggle('is-dim', !canInteract);
    mainLbl.textContent = hasTape ? 'Anotar' : (sc.nearTripod ? 'Usar' : (!sc.station ? 'Armar' : 'Interagir'));
    btnSk2.classList.toggle('is-active', inOcular);
    btnSk1.classList.toggle('is-active', hasTape);
    btnSk3.classList.toggle('is-active', Boolean(sc.station));
  }, 240);
}

initMobileHud();
