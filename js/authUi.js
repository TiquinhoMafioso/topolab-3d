import {
  signUpUser, signInUser, signOutUser, getCurrentProfile,
  getCachedProfile, onAuthChange, fetchLeaderboard, normalizeUsername, isAdminProfile,
} from './supabaseClient.js';

/**
 * AuthUi — Badge compacto de Perfil/Ranking na Top Bar e modal unificado
 * com separação limpa entre estados Logado, Entrar (2 campos) e Criar Conta (4 campos).
 */

const EYE_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M1 12s4-7 11-7 11 7 11 7-4 7-11 7-11-7-11-7z"/><circle cx="12" cy="12" r="3"/></svg>';
const EYE_OFF_SVG = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.94 17.94A10.94 10.94 0 0 1 12 19c-7 0-11-7-11-7a21.8 21.8 0 0 1 5.06-5.94"/><path d="M9.9 4.24A10.94 10.94 0 0 1 12 5c7 0 11 7 11 7a21.8 21.8 0 0 1-2.16 3.19"/><line x1="1" y1="1" x2="23" y2="23"/></svg>';
const MISMATCH_MSG = 'As senhas não coincidem. Verifique e tente novamente.';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtPos = (i) => (i === 0 ? '1º 🥇' : i === 1 ? '2º 🥈' : i === 2 ? '3º 🥉' : `${i + 1}º`);

let modalMounted = false;
let modalEls = null;
let authSubMode = 'login'; // 'login' | 'signup'
let activeTab = 'account'; // 'account' | 'ranking'

function ensureModal() {
  if (modalMounted && modalEls) return modalEls;
  const backdrop = document.createElement('div');
  backdrop.id = 'auth-modal-backdrop';
  backdrop.className = 'auth-backdrop';
  backdrop.hidden = true;
  backdrop.innerHTML = `
    <div class="auth-modal" role="dialog" aria-modal="true" aria-label="Perfil e Ranking da Turma">
      <div class="auth-head">
        <div class="auth-tabs" role="tablist">
          <button type="button" class="auth-tab active" data-auth-tab="account">👤 Perfil / Conta</button>
          <button type="button" class="auth-tab" data-auth-tab="ranking">🏆 Ranking da Turma</button>
        </div>
        <button type="button" class="auth-close" id="auth-btn-close" aria-label="Fechar">×</button>
      </div>
      <div class="auth-body">
        <div id="auth-pane-account">
          <div id="auth-logged-out-view">
            <div class="auth-mode-switch" role="tablist">
              <button type="button" class="auth-mode-btn active" data-auth-mode="login">Entrar</button>
              <button type="button" class="auth-mode-btn" data-auth-mode="signup">Criar Conta</button>
            </div>
            <form class="auth-form" id="auth-form" novalidate>
              <div class="auth-field" id="auth-field-name" hidden>
                <label for="auth-in-name">Nome de Exibição <span class="auth-lbl-sub">(aparece no Ranking)</span></label>
                <input id="auth-in-name" type="text" autocomplete="name" placeholder="ex.: João Silva" maxlength="48" />
              </div>
              <div class="auth-field" id="auth-field-user">
                <label for="auth-in-user">Usuário</label>
                <input id="auth-in-user" type="text" autocomplete="username" placeholder="ex.: joao.silva" required />
                <span class="auth-hint" id="auth-user-hint" hidden>Sem espaços ou acentos — ex.: joao.silva</span>
              </div>
              <div class="auth-field">
                <label for="auth-in-pass">Senha</label>
                <div class="auth-pass-wrap">
                  <input id="auth-in-pass" type="password" autocomplete="current-password" placeholder="Digite sua senha" minlength="6" required />
                  <button type="button" class="auth-eye-btn" data-toggle-pass="auth-in-pass" aria-label="Mostrar ou ocultar senha">${EYE_SVG}</button>
                </div>
              </div>
              <div class="auth-field" id="auth-field-pass2" hidden>
                <label for="auth-in-pass2">Reescreva a Senha</label>
                <div class="auth-pass-wrap">
                  <input id="auth-in-pass2" type="password" autocomplete="new-password" placeholder="Digite a senha novamente" minlength="6" />
                  <button type="button" class="auth-eye-btn" data-toggle-pass="auth-in-pass2" aria-label="Mostrar ou ocultar confirmação de senha">${EYE_SVG}</button>
                </div>
              </div>
              <div class="auth-notice" id="auth-signup-notice" hidden>
                Os resultados das medições são registrados de forma anônima/acadêmica para acompanhar sua evolução.
              </div>
              <div class="auth-msg" id="auth-form-msg" hidden></div>
              <button type="submit" class="auth-primary-btn" id="auth-btn-submit">Entrar</button>
              <div class="auth-foot-links">
                <button type="button" class="auth-switch-link" id="auth-btn-switch">Não tem conta? <strong>Criar agora</strong></button>
                <button type="button" class="auth-guest-btn" id="auth-btn-guest">Continuar como Convidado</button>
              </div>
            </form>
          </div>
          <div id="auth-logged-in-view" class="auth-profile-card" hidden></div>
        </div>
        <div id="auth-pane-ranking" hidden>
          <div class="auth-lb-top">
            <h4>🏆 Ranking da Turma</h4>
            <button type="button" class="auth-refresh-btn" id="auth-btn-refresh-lb">↻ Atualizar</button>
          </div>
          <div id="auth-lb-content"></div>
        </div>
      </div>
    </div>
  `;
  document.body.appendChild(backdrop);

  const q = (sel) => backdrop.querySelector(sel);
  modalEls = {
    backdrop,
    btnClose: q('#auth-btn-close'),
    tabs: backdrop.querySelectorAll('.auth-tab'),
    paneAccount: q('#auth-pane-account'),
    paneRanking: q('#auth-pane-ranking'),
    loggedOutView: q('#auth-logged-out-view'),
    loggedInView: q('#auth-logged-in-view'),
    modeBtns: backdrop.querySelectorAll('.auth-mode-btn'),
    form: q('#auth-form'),
    fieldName: q('#auth-field-name'),
    inName: q('#auth-in-name'),
    inUser: q('#auth-in-user'),
    userHint: q('#auth-user-hint'),
    inPass: q('#auth-in-pass'),
    fieldPass2: q('#auth-field-pass2'),
    inPass2: q('#auth-in-pass2'),
    signupNotice: q('#auth-signup-notice'),
    formMsg: q('#auth-form-msg'),
    btnSubmit: q('#auth-btn-submit'),
    btnSwitch: q('#auth-btn-switch'),
    btnGuest: q('#auth-btn-guest'),
    btnRefreshLb: q('#auth-btn-refresh-lb'),
    lbContent: q('#auth-lb-content'),
  };

  modalEls.btnClose.addEventListener('click', closeAuthModal);
  modalEls.btnGuest.addEventListener('click', closeAuthModal);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeAuthModal(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !backdrop.hidden) closeAuthModal(); });

  modalEls.tabs.forEach((btn) => btn.addEventListener('click', () => setModalTab(btn.dataset.authTab)));
  modalEls.modeBtns.forEach((btn) => btn.addEventListener('click', () => setAuthSubMode(btn.dataset.authMode)));
  modalEls.btnSwitch.addEventListener('click', () => setAuthSubMode(authSubMode === 'login' ? 'signup' : 'login'));
  modalEls.btnRefreshLb.addEventListener('click', loadLeaderboardView);

  backdrop.querySelectorAll('[data-toggle-pass]').forEach((eyeBtn) => {
    eyeBtn.addEventListener('click', () => {
      const inp = q(`#${eyeBtn.dataset.togglePass}`);
      if (!inp) return;
      const show = inp.type === 'password';
      inp.type = show ? 'text' : 'password';
      eyeBtn.innerHTML = show ? EYE_OFF_SVG : EYE_SVG;
      eyeBtn.classList.toggle('is-visible', show);
    });
  });

  modalEls.inUser.addEventListener('input', () => {
    if (authSubMode !== 'signup') return;
    const raw = modalEls.inUser.value;
    const clean = normalizeUsername(raw);
    modalEls.userHint.textContent = raw && raw !== clean
      ? `Será salvo como: @${clean || '...'}`
      : 'Sem espaços ou acentos — ex.: joao.silva';
  });
  modalEls.inUser.addEventListener('blur', () => {
    if (authSubMode === 'signup' && modalEls.inUser.value.trim()) {
      modalEls.inUser.value = normalizeUsername(modalEls.inUser.value);
    }
  });

  const syncPasswordMatchUi = () => {
    if (authSubMode !== 'signup') return;
    if (modalEls.inPass.value === modalEls.inPass2.value) {
      modalEls.inPass2.classList.remove('input-error');
      if (modalEls.formMsg.textContent === MISMATCH_MSG) setFormMessage('', false);
    }
  };
  modalEls.inPass.addEventListener('input', syncPasswordMatchUi);
  modalEls.inPass2.addEventListener('input', syncPasswordMatchUi);

  modalEls.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const isSignup = authSubMode === 'signup';
    const userClean = normalizeUsername(modalEls.inUser.value);
    const name = modalEls.inName.value.trim();
    const pass = modalEls.inPass.value;
    const pass2 = modalEls.inPass2.value;

    setFormMessage('', false);
    modalEls.inPass2.classList.remove('input-error');

    if (isSignup && !name) { setFormMessage('Informe seu Nome de Exibição para aparecer no Ranking.', true); modalEls.inName.focus(); return; }
    if (!userClean || userClean.length < 3) { setFormMessage('Informe um usuário válido (mínimo 3 caracteres).', true); modalEls.inUser.focus(); return; }
    if (pass.length < 6) { setFormMessage('A senha deve ter pelo menos 6 caracteres.', true); modalEls.inPass.focus(); return; }
    if (isSignup && pass !== pass2) {
      modalEls.inPass2.classList.add('input-error');
      setFormMessage(MISMATCH_MSG, true);
      modalEls.inPass2.focus();
      return;
    }

    modalEls.btnSubmit.disabled = true;
    modalEls.btnSubmit.textContent = isSignup ? 'Criando conta...' : 'Entrando...';
    const res = isSignup ? await signUpUser(userClean, name, pass) : await signInUser(userClean, pass);
    modalEls.btnSubmit.disabled = false;
    modalEls.btnSubmit.textContent = isSignup ? 'Criar Conta' : 'Entrar';

    if (!res.ok) { setFormMessage(res.error || 'Erro ao autenticar.', true); return; }
    modalEls.inPass.value = '';
    modalEls.inPass2.value = '';
    setFormMessage('', false);
    renderAccountPane();
  });

  setAuthSubMode('login');
  modalMounted = true;
  return modalEls;
}

function setFormMessage(text, isErr) {
  if (!modalEls) return;
  if (!text) { modalEls.formMsg.hidden = true; modalEls.formMsg.textContent = ''; return; }
  modalEls.formMsg.hidden = false;
  modalEls.formMsg.className = `auth-msg ${isErr ? 'is-err' : 'is-ok'}`;
  modalEls.formMsg.textContent = text;
}

function resetPasswordVisibility() {
  if (!modalEls) return;
  [modalEls.inPass, modalEls.inPass2].forEach((inp) => { if (inp) inp.type = 'password'; });
  modalEls.backdrop.querySelectorAll('[data-toggle-pass]').forEach((b) => {
    b.innerHTML = EYE_SVG;
    b.classList.remove('is-visible');
  });
}

function setAuthSubMode(mode) {
  authSubMode = mode === 'signup' ? 'signup' : 'login';
  if (!modalEls) return;
  const isSignup = authSubMode === 'signup';
  modalEls.modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.authMode === authSubMode));
  modalEls.fieldName.hidden = !isSignup;
  modalEls.userHint.hidden = !isSignup;
  modalEls.fieldPass2.hidden = !isSignup;
  modalEls.signupNotice.hidden = !isSignup;
  modalEls.inPass.autocomplete = isSignup ? 'new-password' : 'current-password';
  modalEls.inPass.placeholder = isSignup ? 'Mínimo 6 caracteres' : 'Digite sua senha';
  modalEls.inPass2.value = '';
  modalEls.inPass2.classList.remove('input-error');
  modalEls.btnSubmit.textContent = isSignup ? 'Criar Conta' : 'Entrar';
  modalEls.btnSwitch.innerHTML = isSignup ? 'Já tem conta? <strong>Entrar</strong>' : 'Não tem conta? <strong>Criar agora</strong>';
  resetPasswordVisibility();
  setFormMessage('', false);
  setTimeout(() => (isSignup ? modalEls.inName : modalEls.inUser)?.focus(), 20);
}

function renderAccountPane() {
  if (!modalEls) return;
  const profile = getCachedProfile();
  if (!profile) {
    modalEls.loggedOutView.hidden = false;
    modalEls.loggedInView.hidden = true;
    return;
  }
  modalEls.loggedOutView.hidden = true;
  modalEls.loggedInView.hidden = false;

  const bestTxt = profile.best_error_cm === null || profile.best_error_cm === undefined ? '—' : `${profile.best_error_cm} cm`;
  const completed = Number(profile.completed_count) || 0;
  const score = Number(profile.score) || 0;
  const isAdm = isAdminProfile(profile);

  const statsHtml = isAdm
    ? `<div class="auth-adm-banner"><strong>🛡️ Modo Administrador (ADM) ativo</strong><br/>Tudo desbloqueado para demonstração e testes. Conta oculta do Ranking e fora da base de pesquisa.</div>`
    : `<div class="auth-stats-grid">
        <div class="auth-stat-box"><span>Concluídos</span><strong>${completed}</strong></div>
        <div class="auth-stat-box"><span>Melhor Precisão</span><strong>${bestTxt}</strong></div>
        <div class="auth-stat-box"><span>Pontuação</span><strong>${score}</strong></div>
      </div>`;

  modalEls.loggedInView.innerHTML = `
    <div class="auth-prof-head">
      <div>
        <div class="auth-prof-name">${isAdm ? '<span class="auth-adm-pill">ADM</span> ' : '👤 '}${esc(profile.display_name || profile.username)}</div>
        <div class="auth-prof-user">@${esc(normalizeUsername(profile.username))} · ${isAdm ? 'Acesso total liberado' : 'Progresso sincronizado na nuvem'}</div>
      </div>
    </div>
    ${statsHtml}
    <button type="button" class="auth-logout-btn" id="auth-btn-logout">Sair / Trocar de conta</button>
  `;
  modalEls.loggedInView.querySelector('#auth-btn-logout')?.addEventListener('click', async () => {
    await signOutUser();
    setAuthSubMode('login');
    renderAccountPane();
  });
}

async function loadLeaderboardView() {
  if (!modalEls) return;
  modalEls.lbContent.innerHTML = '<div class="auth-lb-empty">Carregando ranking da turma...</div>';
  const res = await fetchLeaderboard(20);
  if (!res.ok) { modalEls.lbContent.innerHTML = `<div class="auth-lb-empty">${esc(res.error || 'Não foi possível carregar o ranking.')}</div>`; return; }
  if (res.rows.length === 0) { modalEls.lbContent.innerHTML = '<div class="auth-lb-empty">Nenhum resultado registrado ainda. Seja o primeiro a entregar um relatório!</div>'; return; }

  const meId = getCachedProfile()?.id || null;
  const rowsHtml = res.rows.map((r, i) => {
    const isMe = meId && r.id === meId;
    const seq = Math.max(0, Number(r.best_streak) || 0);
    const seqTxt = seq > 0 ? `🔥 ${seq}` : '—';
    return `<tr class="${isMe ? 'is-me' : ''}"><td>${fmtPos(i)}</td><td>${esc(r.display_name || r.username)}${isMe ? ' (você)' : ''}</td><td class="auth-lb-num">${Number(r.completed_count) || 0}</td><td class="auth-lb-num">${seqTxt}</td><td class="auth-lb-num"><strong>${Number(r.score) || 0}</strong></td></tr>`;
  }).join('');

  const admNote = isAdminProfile() ? '<div class="auth-adm-banner" style="margin-bottom:10px">🛡️ Sua conta <strong>ADM</strong> está oculta automaticamente deste ranking.</div>' : '';
  modalEls.lbContent.innerHTML = `${admNote}
    <table class="auth-lb-table">
      <thead><tr><th>#</th><th>Aluno</th><th class="auth-lb-num">Concluídos</th><th class="auth-lb-num" title="Maior sequência de acertos seguidos sem ajuda">Melhor Seq.</th><th class="auth-lb-num">Pontos</th></tr></thead>
      <tbody>${rowsHtml}</tbody>
    </table>`;
}

function setModalTab(tab) {
  activeTab = tab === 'ranking' ? 'ranking' : 'account';
  if (!modalEls) return;
  modalEls.tabs.forEach((b) => b.classList.toggle('active', b.dataset.authTab === activeTab));
  modalEls.paneAccount.hidden = activeTab !== 'account';
  modalEls.paneRanking.hidden = activeTab !== 'ranking';
  if (activeTab === 'account') renderAccountPane();
  else loadLeaderboardView();
}

export function openAuthModal(tab = 'account') {
  const els = ensureModal();
  setModalTab(tab);
  els.backdrop.hidden = false;
  if (tab === 'account' && !getCachedProfile()) {
    setTimeout(() => (authSubMode === 'signup' ? els.inName : els.inUser)?.focus(), 40);
  }
}

export function closeAuthModal() { if (modalEls) modalEls.backdrop.hidden = true; }
export function isAuthModalOpen() { return Boolean(modalEls && !modalEls.backdrop.hidden); }

export function initAuthUi({ mountEl, theme = 'light', onProfileSync = null } = {}) {
  if (!mountEl) return null;
  ensureModal();

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = `auth-badge ${theme === 'dark' ? 'is-dark' : ''}`;
  mountEl.classList.add('auth-slot');
  mountEl.innerHTML = '';
  mountEl.appendChild(btn);

  function renderBadge(profile) {
    if (!profile) {
      btn.innerHTML = '<span>👤 Entrar / Criar Perfil</span>';
      btn.title = 'Entrar ou criar perfil para salvar progresso na nuvem e ver o Ranking da Turma';
      return;
    }
    const shortName = String(profile.display_name || profile.username || 'Aluno').trim().slice(0, 18);
    const prefix = isAdminProfile(profile) ? '<span class="auth-adm-pill">ADM</span>' : '<span>👤</span>';
    btn.innerHTML = `${prefix}<span>${esc(shortName)}</span><span class="auth-badge-sep">|</span><span class="auth-badge-rank" data-open-rank="1">🏆 Ranking</span>`;
    btn.title = 'Abrir Perfil ou Ranking da Turma';
  }

  btn.addEventListener('click', (e) => openAuthModal(e.target.closest('[data-open-rank]') ? 'ranking' : 'account'));
  renderBadge(getCachedProfile());
  onAuthChange((profile) => {
    renderBadge(profile);
    if (isAuthModalOpen() && activeTab === 'account') renderAccountPane();
    if (onProfileSync) onProfileSync(profile);
  });
  getCurrentProfile().then((profile) => {
    renderBadge(profile);
    if (onProfileSync) onProfileSync(profile);
  });

  return { openAuthModal, closeAuthModal, isAuthModalOpen };
}
