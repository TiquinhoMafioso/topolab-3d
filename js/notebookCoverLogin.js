import { signInUser, signUpUser, getCurrentProfile, getCachedProfile, onAuthChange } from './supabaseClient.js';

/**
 * NotebookCoverLogin — Capa Fechada da Caderneta de Campo no Hub (`index.html`).
 * Usa @keyframes 3D com desaparecimento limpo após -100° (3 folhas pautadas em cascata),
 * encerramento garantido via `hidden` + `display: none` e fechamento reverso ao sair.
 */

const GUEST_SESSION_KEY = 'topolab_guest_opened_v1';
const LOGO_SVG = `<svg class="nb-cover-logo" viewBox="0 0 36 36" fill="none" aria-hidden="true">
  <rect x="2" y="2" width="32" height="32" rx="9" fill="#0f172a"/>
  <path d="M7 24C11.5 17 15 12.5 18.5 12.5C22 12.5 24.5 18.5 29 24" stroke="#f8fafc" stroke-width="2.1" stroke-linecap="round"/>
  <path d="M9 27.5C13 22.2 16.2 18.5 19 18.5C21.8 18.5 24.2 22.5 27.5 27.5" stroke="#34d399" stroke-width="1.8" stroke-linecap="round"/>
  <path d="M11.5 19.8C14.3 16.7 16.6 15.2 18.5 15.2C20.4 15.2 22.5 17 25 19.8" stroke="#fbbf24" stroke-width="1.5" stroke-linecap="round"/>
</svg>`;

function playCoverFlipSound(closing = false) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const strokes = closing ? [0.06] : [0.08, 0.34, 0.56, 0.78];
    strokes.forEach((delay, idx) => {
      const dur = closing ? 0.24 : (idx === 0 ? 0.26 : 0.14);
      const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * dur), ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < ch.length; i++) ch[i] = (Math.random() * 2 - 1) * Math.sin((i / ch.length) * Math.PI) * (idx === 0 ? 0.15 : 0.09);
      const src = ctx.createBufferSource(); src.buffer = buf;
      const flt = ctx.createBiquadFilter(); flt.type = 'bandpass'; flt.frequency.value = closing ? 680 : (860 + idx * 190); flt.Q.value = 1.1;
      src.connect(flt); flt.connect(ctx.destination); src.start(ctx.currentTime + delay);
    });
    setTimeout(() => { ctx.close().catch(() => {}); }, 1500);
  } catch { /* áudio opcional */ }
}

export function initNotebookCoverLogin({ sheetEl, onAuthenticated, onCoverStateChange }) {
  if (!sheetEl) return null;

  const skipInitially = document.documentElement.classList.contains('hub-skip-cover')
    || Boolean(getCachedProfile())
    || sessionStorage.getItem(GUEST_SESSION_KEY) === '1';
  if (skipInitially) document.documentElement.classList.add('hub-skip-cover');

  const stage = document.createElement('div');
  stage.className = skipInitially ? 'nb-cover-stage is-open-done' : 'nb-cover-stage';
  stage.hidden = skipInitially;
  stage.innerHTML = `
    <div class="nb-cover-shadow" aria-hidden="true"></div>
    <div class="nb-leaf is-leaf-3" aria-hidden="true"></div>
    <div class="nb-leaf is-leaf-2" aria-hidden="true"></div>
    <div class="nb-leaf is-leaf-1" aria-hidden="true"></div>
    <div class="nb-cover-door">
      <div class="nb-cover-front">
        <div class="nb-cover-spiral" aria-hidden="true"></div>
        <div class="nb-cover-elastic" aria-hidden="true"></div>
        <div class="nb-cover-brand">
          ${LOGO_SVG}
          <h2 class="nb-cover-title">TopoLab 3D</h2>
          <p class="nb-cover-sub">Caderneta de Campo · Topografia Interativa</p>
        </div>
        <div class="nb-cover-label" role="region" aria-label="Identificação da Caderneta">
          <div class="nb-lbl-tabs" role="tablist">
            <button type="button" class="nb-lbl-tab active" data-nb-mode="login">Entrar</button>
            <button type="button" class="nb-lbl-tab" data-nb-mode="signup">Criar Conta</button>
          </div>
          <form class="nb-lbl-form" id="nb-cover-form" novalidate>
            <div class="nb-lbl-field" id="nb-f-name" hidden>
              <label for="nb-in-name">Nome de Exibição</label>
              <input id="nb-in-name" type="text" autocomplete="name" placeholder="ex.: João Silva" maxlength="48" />
            </div>
            <div class="nb-lbl-field">
              <label for="nb-in-user">Usuário</label>
              <input id="nb-in-user" type="text" autocomplete="username" placeholder="ex.: joao.silva" required />
            </div>
            <div class="nb-lbl-field">
              <label for="nb-in-pass">Senha</label>
              <input id="nb-in-pass" type="password" autocomplete="current-password" placeholder="Digite sua senha" minlength="6" required />
            </div>
            <div class="nb-lbl-field" id="nb-f-pass2" hidden>
              <label for="nb-in-pass2">Confirmar Senha</label>
              <input id="nb-in-pass2" type="password" autocomplete="new-password" placeholder="Repita a senha" minlength="6" />
            </div>
            <div class="nb-lbl-msg" id="nb-cover-msg" hidden></div>
            <button type="submit" class="nb-lbl-submit" id="nb-cover-submit">Abrir Caderneta →</button>
            <button type="button" class="nb-lbl-guest" id="nb-cover-guest">Continuar como Convidado</button>
          </form>
        </div>
        <div class="nb-cover-foot">IFPR · Edição 3D · Levantamento Topográfico</div>
      </div>
      <div class="nb-cover-back" aria-hidden="true"></div>
    </div>`;
  sheetEl.appendChild(stage);

  const q = (s) => stage.querySelector(s);
  const form = q('#nb-cover-form'), msgEl = q('#nb-cover-msg'), submitBtn = q('#nb-cover-submit');
  const inName = q('#nb-in-name'), inUser = q('#nb-in-user'), inPass = q('#nb-in-pass'), inPass2 = q('#nb-in-pass2');
  const fName = q('#nb-f-name'), fPass2 = q('#nb-f-pass2'), tabBtns = stage.querySelectorAll('.nb-lbl-tab');

  let mode = 'login', isOpen = skipInitially, hadSignedUser = Boolean(getCachedProfile()) || skipInitially;
  let initiatedFromCover = false, coverFinished = skipInitially, endTimer = null, revealTimer = null;
  const setMsg = (txt) => { msgEl.textContent = txt || ''; msgEl.hidden = !txt; };

  function setMode(next) {
    mode = next;
    tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.nbMode === mode));
    fName.hidden = mode !== 'signup'; fPass2.hidden = mode !== 'signup';
    submitBtn.textContent = mode === 'signup' ? 'Criar e Abrir Caderneta →' : 'Abrir Caderneta →';
    setMsg('');
  }

  function finishCoverOpen() {
    if (coverFinished) return;
    coverFinished = true;
    clearTimeout(endTimer); clearTimeout(revealTimer);
    initiatedFromCover = false;
    document.documentElement.classList.add('hub-skip-cover');
    document.documentElement.style.overflow = '';
    document.body.style.overflow = '';
    document.body.style.pointerEvents = '';
    stage.style.pointerEvents = 'none';
    stage.style.display = 'none';
    stage.classList.remove('is-opening', 'is-closing');
    stage.classList.add('is-open-done');
    stage.hidden = true;
    sheetEl.classList.remove('is-revealing');
    try { onCoverStateChange?.(false); } catch (err) { console.error('[Hub Signup]', err); }
  }

  function openNotebook(instant = false) {
    clearTimeout(endTimer); clearTimeout(revealTimer);
    if (instant) { isOpen = true; coverFinished = false; finishCoverOpen(); return; }
    if (isOpen) return;
    isOpen = true;
    coverFinished = false;
    document.documentElement.classList.remove('hub-skip-cover');
    playCoverFlipSound(false);
    stage.hidden = false;
    stage.style.display = '';
    stage.style.pointerEvents = 'none';
    stage.classList.remove('is-open-done', 'is-closing', 'is-opening');
    sheetEl.classList.remove('is-revealing');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!isOpen || coverFinished) return;
      stage.classList.add('is-opening');
      sheetEl.classList.add('is-revealing');
    }));
    revealTimer = setTimeout(() => { sheetEl.classList.remove('is-revealing'); }, 950);
    endTimer = setTimeout(finishCoverOpen, 1850);
  }

  function closeNotebook() {
    clearTimeout(endTimer); clearTimeout(revealTimer);
    isOpen = false;
    coverFinished = false;
    initiatedFromCover = false;
    document.documentElement.classList.remove('hub-skip-cover');
    try { onCoverStateChange?.(true); } catch (err) { console.error('[Hub Signup]', err); }
    sessionStorage.removeItem(GUEST_SESSION_KEY);
    form.reset(); setMode('login');
    playCoverFlipSound(true);
    sheetEl.classList.remove('is-revealing');
    stage.hidden = false;
    stage.style.display = '';
    stage.style.pointerEvents = '';
    stage.classList.remove('is-open-done', 'is-opening', 'is-closing');
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (isOpen) return;
      stage.classList.add('is-closing');
    }));
    endTimer = setTimeout(() => {
      if (!isOpen) { stage.classList.remove('is-closing'); inUser.focus(); }
    }, 780);
  }

  onCoverStateChange?.(!skipInitially);
  getCurrentProfile().then((prof) => {
    if (prof) {
      hadSignedUser = true;
      if (!initiatedFromCover) openNotebook(true);
    } else if (sessionStorage.getItem(GUEST_SESSION_KEY) !== '1' && skipInitially && !initiatedFromCover) {
      // Token salvo expirou ou foi limpo: exibe a capa fechada normalmente
      hadSignedUser = false;
      isOpen = false;
      document.documentElement.classList.remove('hub-skip-cover');
      stage.classList.remove('is-open-done', 'is-opening', 'is-closing');
      stage.hidden = false;
      onCoverStateChange?.(true);
    }
  });
  onAuthChange((prof) => {
    if (prof) {
      hadSignedUser = true;
      if (initiatedFromCover) openNotebook(false);
      else openNotebook(true);
    } else if (hadSignedUser) {
      hadSignedUser = false;
      closeNotebook();
    }
  });

  tabBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.nbMode)));
  q('#nb-cover-guest').addEventListener('click', () => {
    initiatedFromCover = true;
    sessionStorage.setItem(GUEST_SESSION_KEY, '1');
    openNotebook(false);
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault(); setMsg('');
    const user = inUser.value.trim(), pass = inPass.value;
    if (!user || !pass) { setMsg('Preencha usuário e senha para abrir a caderneta.'); return; }
    if (mode === 'signup') {
      if (pass.length < 6) { setMsg('A senha deve ter pelo menos 6 caracteres.'); return; }
      if (pass !== inPass2.value) { setMsg('As senhas não coincidem.'); return; }
    }
    submitBtn.disabled = true;
    initiatedFromCover = true;
    let res = null;
    try {
      res = mode === 'signup'
        ? await signUpUser(user, inName.value.trim() || user, pass)
        : await signInUser(user, pass);
    } catch (err) {
      console.error('[Hub Signup]', err);
      res = { error: 'Não foi possível concluir o acesso. Tente novamente.' };
    } finally {
      submitBtn.disabled = false;
    }
    if (res?.error) {
      initiatedFromCover = false;
      setMsg(typeof res.error === 'string' ? res.error : (res.error.message || 'Erro ao autenticar.'));
      return;
    }
    hadSignedUser = true;
    openNotebook(false);
    try { onAuthenticated?.(); } catch (err) { console.error('[Hub Signup]', err); }
  });

  return { openNotebook, closeNotebook };
}
