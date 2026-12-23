/**
 * TabIntegrityGuard — Detector leve de aba dupla via BroadcastChannel.
 * Detecta Laboratório/Revisão abertos em paralelo aos Cadernos de Exercícios,
 * convertendo a questão atual em Modo Treino (0 pts) sem bloquear o estudo.
 */

const CHANNEL_NAME = 'topolab_tab_guard_v1';
const HEARTBEAT_MS = 3000;
const STALE_MS = 7000;
const SWEEP_MS = 2000;

function makeTabId() {
  try { if (crypto?.randomUUID) return crypto.randomUUID(); } catch { /* fallback */ }
  return `t_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

function openChannel() {
  try { return typeof BroadcastChannel !== 'undefined' ? new BroadcastChannel(CHANNEL_NAME) : null; }
  catch { return null; }
}

function safePost(ch, msg) {
  if (!ch) return;
  try { ch.postMessage(msg); } catch { /* canal fechado */ }
}

export function registerLabTab(sourceName = 'Laboratório') {
  const ch = openChannel();
  if (!ch) return { destroy() {} };
  const tabId = makeTabId(), source = String(sourceName || 'Laboratório');
  let destroyed = false;
  const announce = (type) => safePost(ch, { type, tabId, source, ts: Date.now() });
  announce('LAB_OPEN');
  const onMessage = (e) => { if (e?.data?.type === 'PING_LAB') announce('LAB_ALIVE'); };
  ch.addEventListener('message', onMessage);
  const hbTimer = setInterval(() => { if (!destroyed) announce('LAB_ALIVE'); }, HEARTBEAT_MS);
  const onExit = () => { if (!destroyed) announce('LAB_CLOSED'); };
  window.addEventListener('pagehide', onExit);
  window.addEventListener('beforeunload', onExit);
  return {
    destroy() {
      if (destroyed) return;
      destroyed = true;
      announce('LAB_CLOSED');
      clearInterval(hbTimer);
      ch.removeEventListener('message', onMessage);
      window.removeEventListener('pagehide', onExit);
      window.removeEventListener('beforeunload', onExit);
      try { ch.close(); } catch { /* noop */ }
    },
  };
}

function createBannerEl(mountBeforeEl) {
  if (!mountBeforeEl?.parentElement) return null;
  const el = document.createElement('div');
  el.className = 'tig-banner';
  el.setAttribute('role', 'status');
  el.setAttribute('aria-live', 'polite');
  el.hidden = true;
  el.innerHTML =
    '<img class="tig-avatar" src="assets/mascot/nene-cobrando.png" alt="Prof. Netúlio" width="36" height="36" />' +
    '<div class="tig-body"><span class="tig-badge">Modo Treino (0 pts)</span><p class="tig-msg"></p></div>';
  mountBeforeEl.parentElement.insertBefore(el, mountBeforeEl);
  return el;
}

export function initExerciseTabGuard({ mountBeforeEl = null, onStateChange = null } = {}) {
  const ch = openChannel();
  if (!ch) {
    return {
      isTainted: () => false, isLabOpen: () => false,
      getState: () => ({ isLabCurrentlyOpen: false, questionTainted: false, activeSources: [] }),
      resetQuestionGuard() {}, destroy() {},
    };
  }

  const tabId = makeTabId();
  const activeLabs = new Map();
  const bannerEl = createBannerEl(mountBeforeEl);
  const avatarEl = bannerEl?.querySelector('.tig-avatar') || null;
  const msgEl = bannerEl?.querySelector('.tig-msg') || null;

  let isLabCurrentlyOpen = false;
  let questionTainted = false;
  let lastSig = '';
  let destroyed = false;

  function renderBanner() {
    if (!bannerEl || !msgEl) return;
    if (!questionTainted) { bannerEl.hidden = true; bannerEl.classList.remove('is-open', 'is-closed-wait'); return; }
    bannerEl.hidden = false;
    bannerEl.classList.toggle('is-open', isLabCurrentlyOpen);
    bannerEl.classList.toggle('is-closed-wait', !isLabCurrentlyOpen);
    if (avatarEl) avatarEl.src = isLabCurrentlyOpen ? 'assets/mascot/nene-cobrando.png' : 'assets/mascot/nene-neutro.png';
    msgEl.textContent = isLabCurrentlyOpen
      ? 'Laboratório aberto em outra aba — esta questão vale como treino (0 pts no Ranking). Feche o Laboratório para voltar a pontuar na próxima!'
      : 'Laboratório fechado! Conclua ou avance para o próximo exercício para voltar a pontuar no Ranking.';
  }

  const getState = () => ({
    isLabCurrentlyOpen,
    questionTainted,
    activeSources: [...new Set([...activeLabs.values()].map((v) => v.source))],
  });

  function syncState(forceEmit = false) {
    isLabCurrentlyOpen = activeLabs.size > 0;
    if (isLabCurrentlyOpen) questionTainted = true;
    renderBanner();
    const sig = `${isLabCurrentlyOpen}|${questionTainted}|${activeLabs.size}`;
    if ((forceEmit || sig !== lastSig) && typeof onStateChange === 'function') {
      lastSig = sig;
      try { onStateChange(getState()); } catch { /* noop */ }
    } else {
      lastSig = sig;
    }
  }

  function sweepStale() {
    const now = Date.now();
    let changed = false;
    for (const [id, info] of activeLabs.entries()) {
      if (now - info.lastSeen > STALE_MS) { activeLabs.delete(id); changed = true; }
    }
    if (changed) syncState();
  }

  const onMessage = (e) => {
    const msg = e?.data;
    if (!msg || typeof msg !== 'object' || !msg.tabId) return;
    if (msg.type === 'LAB_OPEN' || msg.type === 'LAB_ALIVE') {
      activeLabs.set(msg.tabId, { source: msg.source || 'Laboratório', lastSeen: Date.now() });
      syncState();
    } else if (msg.type === 'LAB_CLOSED' && activeLabs.delete(msg.tabId)) {
      syncState();
    }
  };
  ch.addEventListener('message', onMessage);

  const sendPing = () => safePost(ch, { type: 'PING_LAB', tabId, ts: Date.now() });
  sendPing();

  const onVisible = () => { if (!destroyed && document.visibilityState === 'visible') { sweepStale(); sendPing(); } };
  document.addEventListener('visibilitychange', onVisible);
  const sweepTimer = setInterval(sweepStale, SWEEP_MS);

  return {
    isTainted: () => questionTainted,
    isLabOpen: () => isLabCurrentlyOpen,
    getState,
    resetQuestionGuard() {
      sweepStale();
      isLabCurrentlyOpen = activeLabs.size > 0;
      questionTainted = isLabCurrentlyOpen;
      syncState(true);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      clearInterval(sweepTimer);
      document.removeEventListener('visibilitychange', onVisible);
      ch.removeEventListener('message', onMessage);
      try { ch.close(); } catch { /* noop */ }
      bannerEl?.remove();
    },
  };
}
