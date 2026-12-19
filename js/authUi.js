import {
  signUpUser,
  signInUser,
  signOutUser,
  getCurrentProfile,
  getCachedProfile,
  onAuthChange,
  fetchLeaderboard,
  normalizeUsername,
  isAdminProfile,
} from './supabaseClient.js';

/**
 * AuthUi — Badge compacto de Perfil/Ranking na Top Bar e modal unificado
 * com abas "Entrar / Criar Conta" (ou Perfil) e "Ranking da Turma".
 */

function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function fmtPos(idx) {
  if (idx === 0) return '1º 🥇';
  if (idx === 1) return '2º 🥈';
  if (idx === 2) return '3º 🥉';
  return `${idx + 1}º`;
}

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
            <div class="auth-mode-switch">
              <button type="button" class="auth-mode-btn active" data-auth-mode="login">Entrar</button>
              <button type="button" class="auth-mode-btn" data-auth-mode="signup">Criar Conta</button>
            </div>
            <form class="auth-form" id="auth-form">
              <div class="auth-field">
                <label for="auth-in-user">Usuário</label>
                <input id="auth-in-user" type="text" autocomplete="username" placeholder="ex.: joao.silva" required />
                <span class="auth-hint" id="auth-user-hint">Sem espaços ou acentos (não precisa de e-mail real).</span>
              </div>
              <div class="auth-field" id="auth-field-name" hidden>
                <label for="auth-in-name">Nome de Exibição (aparece no Ranking)</label>
                <input id="auth-in-name" type="text" autocomplete="name" placeholder="ex.: João Silva" maxlength="48" />
              </div>
              <div class="auth-field">
                <label for="auth-in-pass">Senha</label>
                <input id="auth-in-pass" type="password" autocomplete="current-password" placeholder="Mínimo 6 caracteres" minlength="6" required />
              </div>
              <div class="auth-notice">
                Os resultados das medições são registrados de forma anônima/acadêmica para acompanhar sua evolução.
              </div>
              <div class="auth-msg" id="auth-form-msg" hidden></div>
              <button type="submit" class="auth-primary-btn" id="auth-btn-submit">Entrar na Conta</button>
              <button type="button" class="auth-guest-btn" id="auth-btn-guest">Continuar como Convidado (somente neste navegador)</button>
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

  modalEls = {
    backdrop,
    btnClose: backdrop.querySelector('#auth-btn-close'),
    tabs: backdrop.querySelectorAll('.auth-tab'),
    paneAccount: backdrop.querySelector('#auth-pane-account'),
    paneRanking: backdrop.querySelector('#auth-pane-ranking'),
    loggedOutView: backdrop.querySelector('#auth-logged-out-view'),
    loggedInView: backdrop.querySelector('#auth-logged-in-view'),
    modeBtns: backdrop.querySelectorAll('.auth-mode-btn'),
    form: backdrop.querySelector('#auth-form'),
    inUser: backdrop.querySelector('#auth-in-user'),
    fieldName: backdrop.querySelector('#auth-field-name'),
    inName: backdrop.querySelector('#auth-in-name'),
    inPass: backdrop.querySelector('#auth-in-pass'),
    formMsg: backdrop.querySelector('#auth-form-msg'),
    btnSubmit: backdrop.querySelector('#auth-btn-submit'),
    btnGuest: backdrop.querySelector('#auth-btn-guest'),
    btnRefreshLb: backdrop.querySelector('#auth-btn-refresh-lb'),
    lbContent: backdrop.querySelector('#auth-lb-content'),
  };

  modalEls.btnClose.addEventListener('click', closeAuthModal);
  modalEls.btnGuest.addEventListener('click', closeAuthModal);
  backdrop.addEventListener('click', (e) => { if (e.target === backdrop) closeAuthModal(); });
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !backdrop.hidden) closeAuthModal();
  });

  modalEls.tabs.forEach((btn) => {
    btn.addEventListener('click', () => setModalTab(btn.dataset.authTab));
  });
  modalEls.modeBtns.forEach((btn) => {
    btn.addEventListener('click', () => setAuthSubMode(btn.dataset.authMode));
  });
  modalEls.btnRefreshLb.addEventListener('click', loadLeaderboardView);

  modalEls.form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const userRaw = modalEls.inUser.value;
    const pass = modalEls.inPass.value;
    const name = modalEls.inName.value;
    setFormMessage('', false);
    modalEls.btnSubmit.disabled = true;
    modalEls.btnSubmit.textContent = authSubMode === 'signup' ? 'Criando perfil...' : 'Entrando...';

    const res = authSubMode === 'signup'
      ? await signUpUser(userRaw, name, pass)
      : await signInUser(userRaw, pass);

    modalEls.btnSubmit.disabled = false;
    setAuthSubMode(authSubMode);

    if (!res.ok) {
      setFormMessage(res.error || 'Erro ao autenticar.', true);
      return;
    }
    modalEls.inPass.value = '';
    setFormMessage('Sessão conectada com sucesso!', false);
    renderAccountPane();
  });

  modalMounted = true;
  return modalEls;
}

function setFormMessage(text, isErr) {
  if (!modalEls) return;
  if (!text) { modalEls.formMsg.hidden = true; return; }
  modalEls.formMsg.hidden = false;
  modalEls.formMsg.className = `auth-msg ${isErr ? 'is-err' : 'is-ok'}`;
  modalEls.formMsg.textContent = text;
}

function setAuthSubMode(mode) {
  authSubMode = mode === 'signup' ? 'signup' : 'login';
  if (!modalEls) return;
  const isSignup = authSubMode === 'signup';
  modalEls.modeBtns.forEach((b) => b.classList.toggle('active', b.dataset.authMode === authSubMode));
  modalEls.fieldName.hidden = !isSignup;
  modalEls.inName.required = isSignup;
  modalEls.inPass.autocomplete = isSignup ? 'new-password' : 'current-password';
  modalEls.btnSubmit.textContent = isSignup ? 'Criar Conta e Entrar' : 'Entrar na Conta';
  setFormMessage('', false);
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
  const bestTxt = profile.best_error_cm === null || profile.best_error_cm === undefined
    ? '—'
    : `${profile.best_error_cm} cm`;
  const completed = Number(profile.completed_count) || 0;
  const score = Number(profile.score) || 0;

  const isAdm = isAdminProfile(profile);
  const statsHtml = isAdm
    ? `<div class="auth-adm-banner"><strong>🛡️ Modo Administrador (ADM) ativo</strong><br/>Tudo desbloqueado para demonstração e testes (Prática 3D, Exercícios e Escritório). Sua conta fica oculta do Ranking da Turma e seus testes não são registrados na base de pesquisa.</div>`
    : `<div class="auth-stats-grid">
        <div class="auth-stat-box"><span>Concluídos</span><strong>${completed}</strong></div>
        <div class="auth-stat-box"><span>Melhor Precisão</span><strong>${bestTxt}</strong></div>
        <div class="auth-stat-box"><span>Pontuação</span><strong>${score}</strong></div>
      </div>
      <div class="auth-notice">
        Seu desbloqueio da Prática de Campo e pontuação ficam salvos automaticamente no seu perfil para acesso em qualquer computador.
      </div>`;

  modalEls.loggedInView.innerHTML = `
    <div class="auth-prof-head">
      <div>
        <div class="auth-prof-name">${isAdm ? '<span class="auth-adm-pill">ADM</span> ' : '👤 '}${esc(profile.display_name || profile.username)}</div>
        <div class="auth-prof-user">@${esc(normalizeUsername(profile.username))} · ${isAdm ? 'Acesso total liberado' : 'Progresso sincronizado na nuvem'}</div>
      </div>
    </div>
    ${statsHtml}
    <button type="button" class="auth-logout-btn" id="auth-btn-logout">Sair da Conta</button>
  `;
  modalEls.loggedInView.querySelector('#auth-btn-logout')?.addEventListener('click', async () => {
    await signOutUser();
    renderAccountPane();
  });
}

async function loadLeaderboardView() {
  if (!modalEls) return;
  modalEls.lbContent.innerHTML = '<div class="auth-lb-empty">Carregando ranking da turma...</div>';
  const res = await fetchLeaderboard(20);
  if (!res.ok) {
    modalEls.lbContent.innerHTML = `<div class="auth-lb-empty">${esc(res.error || 'Não foi possível carregar o ranking.')}</div>`;
    return;
  }
  if (res.rows.length === 0) {
    modalEls.lbContent.innerHTML = '<div class="auth-lb-empty">Nenhum resultado registrado ainda. Seja o primeiro a entregar um relatório!</div>';
    return;
  }
  const meId = getCachedProfile()?.id || null;
  const rowsHtml = res.rows.map((r, i) => {
    const isMe = meId && r.id === meId;
    const best = r.best_error_cm === null || r.best_error_cm === undefined ? '—' : `${r.best_error_cm} cm`;
    return `
      <tr class="${isMe ? 'is-me' : ''}">
        <td>${fmtPos(i)}</td>
        <td>${esc(r.display_name || r.username)}${isMe ? ' (você)' : ''}</td>
        <td class="auth-lb-num">${Number(r.completed_count) || 0}</td>
        <td class="auth-lb-num">${best}</td>
        <td class="auth-lb-num"><strong>${Number(r.score) || 0}</strong></td>
      </tr>
    `;
  }).join('');

  const admNote = isAdminProfile()
    ? '<div class="auth-adm-banner" style="margin-bottom:10px">🛡️ Sua conta <strong>ADM</strong> está oculta automaticamente deste ranking.</div>'
    : '';
  modalEls.lbContent.innerHTML = `${admNote}
    <table class="auth-lb-table">
      <thead>
        <tr>
          <th>#</th>
          <th>Aluno</th>
          <th class="auth-lb-num">Concluídos</th>
          <th class="auth-lb-num">Melhor</th>
          <th class="auth-lb-num">Pontos</th>
        </tr>
      </thead>
      <tbody>${rowsHtml}</tbody>
    </table>
  `;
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
    setTimeout(() => els.inUser?.focus(), 40);
  }
}

export function closeAuthModal() {
  if (modalEls) modalEls.backdrop.hidden = true;
}

export function isAuthModalOpen() {
  return Boolean(modalEls && !modalEls.backdrop.hidden);
}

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

  btn.addEventListener('click', (e) => {
    const wantsRank = Boolean(e.target.closest('[data-open-rank]'));
    openAuthModal(wantsRank ? 'ranking' : 'account');
  });

  renderBadge(getCachedProfile());
  onAuthChange((profile) => {
    renderBadge(profile);
    if (isAuthModalOpen() && activeTab === 'account') renderAccountPane();
    if (onProfileSync) onProfileSync(profile);
  });

  // Sincroniza sessão e desbloqueios na nuvem ao carregar a página
  getCurrentProfile().then((profile) => {
    renderBadge(profile);
    if (onProfileSync) onProfileSync(profile);
  });

  return { openAuthModal, closeAuthModal, isAuthModalOpen };
}
