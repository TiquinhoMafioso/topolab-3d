import { createDialogueDeck } from './walkieDialogues.js';
import { playRadioRingSound, playRadioClickSound, playRadioVoiceBlip } from './paperAudio.js';

/**
 * WalkieTalkie — Controlador e interface do rádio comunicador interativo em campo (Fase 01).
 * Temporizador inteligente (55–85 s), adiamento em momentos críticos, chamadas insistentes/bravas
 * após 2+ chamadas ignoradas, efeito typewriter com bipes indie e modo silencioso permanente.
 */

const MUTE_STORAGE_KEY = 'topolab_walkie_muted_v1';
const MIN_INTERVAL_MS = 55000;
const MAX_INTERVAL_MS = 85000;
const BUSY_RETRY_MS = 7000;
const RING_TIMEOUT_MS = 10000;
const REPLY_CLOSE_MS = 3500;

function readSavedMute() {
  try { return localStorage.getItem(MUTE_STORAGE_KEY) === '1'; } catch { return false; }
}
function saveMute(val) {
  try { localStorage.setItem(MUTE_STORAGE_KEY, val ? '1' : '0'); } catch { /* silencioso */ }
}

export function createWalkieTalkie({ container, isBusy = () => false, onAnswer = null } = {}) {
  if (!container) return null;

  const deck = createDialogueDeck();
  const st = {
    active: false,
    muted: readSavedMute(),
    phase: 'idle', // 'idle' | 'ringing' | 'convo' | 'reply'
    ignoredCount: 0,
    currentCall: null,
    isInsistent: false,
    fullText: '',
    typingDone: true,
  };

  let scheduleTimer = null;
  let ringExpireTimer = null;
  let ringSecondBeepTimer = null;
  let closeReplyTimer = null;
  let typeTimer = null;

  // --- Monta o HUD do Walkie-Talkie dinamicamente dentro do palco ---
  const hudBtn = document.createElement('button');
  hudBtn.type = 'button';
  hudBtn.className = 'wk-hud-btn';
  hudBtn.innerHTML = '<span class="wk-hud-dot"></span><span class="wk-hud-lbl">📻 Rádio</span>';

  const ringCard = document.createElement('div');
  ringCard.className = 'wk-ring-card';
  ringCard.hidden = true;
  ringCard.innerHTML = `
    <div class="wk-ring-head">
      <span class="wk-led-wrap"><span class="wk-led" id="wk-ring-led"></span><span id="wk-ring-title">📻 Chamada no Rádio</span></span>
      <span class="wk-ch-tag">CH-04</span>
    </div>
    <div class="wk-ring-caller">
      <div class="wk-avatar" id="wk-ring-icon">📻</div>
      <div>
        <div class="wk-caller-name" id="wk-ring-name"></div>
        <div class="wk-caller-sub" id="wk-ring-sub">Chamando no walkie-talkie...</div>
      </div>
    </div>
    <div class="wk-ring-actions">
      <button type="button" class="wk-btn wk-btn-answer" id="wk-btn-answer"><kbd>V</kbd> Atender</button>
      <button type="button" class="wk-btn wk-btn-silence" id="wk-btn-silence"><kbd>X</kbd> Silenciar</button>
    </div>
    <div class="wk-timer-bar"><div class="wk-timer-fill" id="wk-ring-fill"></div></div>
  `;

  const convoCard = document.createElement('div');
  convoCard.className = 'wk-convo-card';
  convoCard.hidden = true;
  convoCard.innerHTML = `
    <div class="wk-convo-head">
      <div class="wk-convo-id">
        <span class="wk-led is-solid" id="wk-convo-led"></span>
        <span id="wk-convo-icon">📻</span>
        <span class="wk-convo-name" id="wk-convo-name"></span>
      </div>
      <span class="wk-ch-tag">CH-04 · CAMPO</span>
    </div>
    <div class="wk-screen" id="wk-screen" title="Clique para mostrar o texto completo">
      <div class="wk-you-tag" id="wk-you-tag" hidden></div>
      <p class="wk-msg-text" id="wk-msg-text"></p>
    </div>
    <div class="wk-options" id="wk-options"></div>
    <div class="wk-convo-foot" id="wk-convo-foot" hidden>
      <button type="button" class="wk-btn wk-btn-close" id="wk-btn-close">Câmbio, desligo <kbd>Esc</kbd></button>
    </div>
    <div class="wk-timer-bar" id="wk-reply-bar" hidden><div class="wk-timer-fill" id="wk-reply-fill"></div></div>
  `;

  container.append(hudBtn, ringCard, convoCard);

  const el = {
    hudLbl: hudBtn.querySelector('.wk-hud-lbl'),
    ringLed: ringCard.querySelector('#wk-ring-led'),
    ringTitle: ringCard.querySelector('#wk-ring-title'),
    ringIcon: ringCard.querySelector('#wk-ring-icon'),
    ringName: ringCard.querySelector('#wk-ring-name'),
    ringSub: ringCard.querySelector('#wk-ring-sub'),
    ringFill: ringCard.querySelector('#wk-ring-fill'),
    btnAnswer: ringCard.querySelector('#wk-btn-answer'),
    btnSilence: ringCard.querySelector('#wk-btn-silence'),
    convoLed: convoCard.querySelector('#wk-convo-led'),
    convoIcon: convoCard.querySelector('#wk-convo-icon'),
    convoName: convoCard.querySelector('#wk-convo-name'),
    screen: convoCard.querySelector('#wk-screen'),
    youTag: convoCard.querySelector('#wk-you-tag'),
    msgText: convoCard.querySelector('#wk-msg-text'),
    options: convoCard.querySelector('#wk-options'),
    foot: convoCard.querySelector('#wk-convo-foot'),
    btnClose: convoCard.querySelector('#wk-btn-close'),
    replyBar: convoCard.querySelector('#wk-reply-bar'),
    replyFill: convoCard.querySelector('#wk-reply-fill'),
  };

  function clearAllTimers() {
    clearTimeout(scheduleTimer); scheduleTimer = null;
    clearTimeout(ringExpireTimer); ringExpireTimer = null;
    clearTimeout(ringSecondBeepTimer); ringSecondBeepTimer = null;
    clearTimeout(closeReplyTimer); closeReplyTimer = null;
    clearInterval(typeTimer); typeTimer = null;
  }

  function updateHudButton() {
    hudBtn.classList.toggle('is-muted', st.muted);
    el.hudLbl.textContent = st.muted ? '🔇 Rádio: Mudo' : '📻 Rádio';
    hudBtn.title = st.muted
      ? 'Modo Silencioso Permanente ativo — clique para reativar o walkie-talkie'
      : 'Walkie-Talkie ativo — clique para ativar Modo Silencioso Permanente';
  }

  function animateBar(barEl, durationMs) {
    barEl.style.transition = 'none';
    barEl.style.transform = 'scaleX(1)';
    void barEl.offsetWidth;
    barEl.style.transition = `transform ${durationMs}ms linear`;
    barEl.style.transform = 'scaleX(0)';
  }

  function scheduleNext(customMs = null) {
    clearTimeout(scheduleTimer);
    scheduleTimer = null;
    if (!st.active || st.muted || st.phase !== 'idle') return;
    const delay = customMs ?? (MIN_INTERVAL_MS + Math.random() * (MAX_INTERVAL_MS - MIN_INTERVAL_MS));
    scheduleTimer = setTimeout(tryTriggerCall, delay);
  }

  function tryTriggerCall() {
    scheduleTimer = null;
    if (!st.active || st.muted || st.phase !== 'idle') return;
    if (isBusy()) {
      scheduleNext(BUSY_RETRY_MS);
      return;
    }
    startIncomingCall();
  }

  function startIncomingCall() {
    st.isInsistent = st.ignoredCount >= 2;
    st.currentCall = st.isInsistent ? deck.nextAngry() : deck.nextNormal();
    st.phase = 'ringing';

    ringCard.classList.toggle('is-insistent', st.isInsistent);
    el.ringLed.classList.toggle('is-red', st.isInsistent);
    el.ringTitle.textContent = st.isInsistent ? '📻 Chamada Insistente!' : '📻 Chamada no Rádio';
    el.ringIcon.textContent = st.currentCall.icon || '📻';
    el.ringName.textContent = st.currentCall.caller;
    el.ringSub.textContent = st.isInsistent
      ? 'Tentando contato novamente...'
      : 'Chamando no walkie-talkie...';

    ringCard.hidden = false;
    animateBar(el.ringFill, RING_TIMEOUT_MS);
    playRadioRingSound(st.isInsistent);

    // Segundo toque suave na metade do tempo (ou mais cedo se insistente)
    ringSecondBeepTimer = setTimeout(() => {
      if (st.phase === 'ringing' && !st.muted) playRadioRingSound(st.isInsistent);
    }, st.isInsistent ? 3400 : 4800);

    ringExpireTimer = setTimeout(() => {
      if (st.phase === 'ringing') ignoreCall(false);
    }, RING_TIMEOUT_MS);
  }

  function ignoreCall(withClick = true) {
    clearTimeout(ringExpireTimer); ringExpireTimer = null;
    clearTimeout(ringSecondBeepTimer); ringSecondBeepTimer = null;
    if (withClick) playRadioClickSound();
    ringCard.hidden = true;
    st.phase = 'idle';
    st.currentCall = null;
    st.ignoredCount += 1;
    scheduleNext();
  }

  function startTypewriter(text, voicePitch, onComplete = null) {
    clearInterval(typeTimer);
    st.fullText = text;
    st.typingDone = false;
    el.msgText.textContent = '';
    el.msgText.classList.add('is-typing');
    const isQuestion = text.includes('?');
    let idx = 0;

    typeTimer = setInterval(() => {
      idx += 1;
      el.msgText.textContent = text.slice(0, idx);
      const ch = text[idx - 1];
      // Fala contínua estilo Animal Crossing a cada 2 caracteres alfanuméricos (~46 ms/sílaba)
      if (idx % 2 === 1 && ch && /[a-zA-ZÀ-ÿ0-9]/.test(ch)) {
        const nearQuestion = isQuestion && idx > text.length * 0.72;
        playRadioVoiceBlip(voicePitch || 300, ch, nearQuestion);
      }
      if (idx >= text.length) {
        clearInterval(typeTimer);
        typeTimer = null;
        st.typingDone = true;
        el.msgText.classList.remove('is-typing');
        if (onComplete) onComplete();
      }
    }, 23);
  }

  function finishTypingInstant() {
    if (st.typingDone) return;
    clearInterval(typeTimer);
    typeTimer = null;
    st.typingDone = true;
    el.msgText.textContent = st.fullText;
    el.msgText.classList.remove('is-typing');
    if (st.phase === 'reply') armReplyAutoClose();
  }

  function answerCall() {
    if (st.phase !== 'ringing' || !st.currentCall) return;
    clearTimeout(ringExpireTimer); ringExpireTimer = null;
    clearTimeout(ringSecondBeepTimer); ringSecondBeepTimer = null;
    playRadioClickSound();
    ringCard.hidden = true;

    st.phase = 'convo';
    const call = st.currentCall;
    convoCard.classList.toggle('is-angry', st.isInsistent);
    el.convoLed.classList.toggle('is-red', st.isInsistent);
    el.convoIcon.textContent = call.icon || '📻';
    el.convoName.textContent = call.caller;
    el.youTag.hidden = true;
    el.foot.hidden = true;
    el.replyBar.hidden = true;

    el.options.innerHTML = call.options
      .map((opt, idx) => `<button type="button" class="wk-opt-btn" data-opt="${idx}"><kbd>${idx + 1}</kbd><span>${opt.label}</span></button>`)
      .join('');
    el.options.hidden = false;
    convoCard.hidden = false;

    if (onAnswer) onAnswer();
    startTypewriter(call.text, call.pitch || 300);
  }

  function armReplyAutoClose() {
    clearTimeout(closeReplyTimer);
    el.replyBar.hidden = false;
    animateBar(el.replyFill, REPLY_CLOSE_MS);
    closeReplyTimer = setTimeout(() => closeConversation(false), REPLY_CLOSE_MS);
  }

  function pickOption(index) {
    if (st.phase !== 'convo' || !st.currentCall) return;
    const opt = st.currentCall.options[index];
    if (!opt) return;

    playRadioClickSound();
    st.ignoredCount = 0; // Atendeu e respondeu -> zera contador de chamadas ignoradas
    st.phase = 'reply';

    el.options.hidden = true;
    el.youTag.textContent = `Você: "${opt.label}"`;
    el.youTag.hidden = false;
    el.foot.hidden = false;
    el.convoLed.classList.remove('is-red');

    startTypewriter(opt.reply, st.currentCall.pitch || 300, () => {
      if (st.phase === 'reply') armReplyAutoClose();
    });
  }

  function closeConversation(withClick = true) {
    clearInterval(typeTimer); typeTimer = null;
    clearTimeout(closeReplyTimer); closeReplyTimer = null;
    if (withClick) playRadioClickSound();
    convoCard.hidden = true;
    el.replyBar.hidden = true;
    st.phase = 'idle';
    st.currentCall = null;
    st.isInsistent = false;
    scheduleNext();
  }

  function togglePermanentMute() {
    st.muted = !st.muted;
    saveMute(st.muted);
    playRadioClickSound();
    updateHudButton();
    if (st.muted) {
      clearAllTimers();
      ringCard.hidden = true;
      convoCard.hidden = true;
      st.phase = 'idle';
      st.currentCall = null;
    } else {
      scheduleNext();
    }
  }

  // --- Eventos de interface ---
  hudBtn.addEventListener('click', togglePermanentMute);
  el.btnAnswer.addEventListener('click', answerCall);
  el.btnSilence.addEventListener('click', () => ignoreCall(true));
  el.btnClose.addEventListener('click', () => closeConversation(true));
  el.screen.addEventListener('click', finishTypingInstant);
  el.options.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-opt]');
    if (btn) pickOption(Number(btn.dataset.opt));
  });

  updateHudButton();

  return {
    setActive(active) {
      st.active = Boolean(active);
      clearAllTimers();
      ringCard.hidden = true;
      convoCard.hidden = true;
      st.phase = 'idle';
      st.currentCall = null;
      if (st.active && !st.muted) scheduleNext();
    },
    isOpen() {
      return st.phase === 'convo' || st.phase === 'reply';
    },
    handleKey(e) {
      const k = e.key.toLowerCase();
      if (st.phase === 'ringing') {
        if (k === 'v') { e.preventDefault(); answerCall(); return true; }
        if (k === 'x') { e.preventDefault(); ignoreCall(true); return true; }
        return false;
      }
      if (st.phase === 'convo') {
        if (k === '1') { e.preventDefault(); pickOption(0); return true; }
        if (k === '2') { e.preventDefault(); pickOption(1); return true; }
        if (k === 'escape') { e.preventDefault(); closeConversation(true); return true; }
        return false;
      }
      if (st.phase === 'reply') {
        if (k === 'escape') { e.preventDefault(); closeConversation(true); return true; }
        return false;
      }
      return false;
    },
    triggerNowForTest() {
      if (st.active && !st.muted && st.phase === 'idle') startIncomingCall();
    },
  };
}
