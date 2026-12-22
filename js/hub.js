import { initAuthUi, openAuthModal } from './authUi.js';
import { initHubRanking } from './hubRanking.js';
import { initHubMascot } from './hubMascot.js';
import { initNotebookCoverLogin } from './notebookCoverLogin.js';
import { openStudentSummaryModal } from './studentSummaryModal.js';
import { launchFieldTransition } from './fieldTransition.js';
import { isAdminSession, getCachedProfile } from './supabaseClient.js';
import { getCachedPhaseLocks, fetchPhaseLocks, setPhaseLock } from './phaseLocks.js';
import { F1_EXERCISES_BASE, F2_ALT_EXERCISES_BASE, HUB_PROGRESS_BASE, readScopedJson, writeScopedJson } from './userStorage.js';

/**
 * TopoLab 3D — Hub Principal (2 Portais: Laboratório Didático vs. Escritório de Topografia).
 * Exporta recordPhaseVisit(phaseId) para uso pelas páginas das fases didáticas
 * e hidrata o Menu Inicial em index.html.
 */

const PRACTICE_RECOMMEND_MIN = 3;
const SKIP_PRACTICE_HINT_KEY = 'topolab_skip_practice_hint_v1';
const TOTAL_PHASES = 4;

export function isPracticeUnlocked() {
  return true;
}

export function getPhase1SolvedCount() {
  const n = Number(readScopedJson(F1_EXERCISES_BASE, { solved: 0 }).solved);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function getPhase2AltSolvedCount() {
  const n = Number(readScopedJson(F2_ALT_EXERCISES_BASE, { solved: 0 }).solved);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

export function isAltimetryPracticeUnlocked() {
  return true;
}

export function loadProgress() {
  const parsed = readScopedJson(HUB_PROGRESS_BASE, { visited: [], lastVisited: null });
  const visited = Array.isArray(parsed.visited)
    ? [...new Set(parsed.visited.filter((p) => typeof p === 'string'))]
    : [];
  return {
    visited,
    lastVisited: typeof parsed.lastVisited === 'string' ? parsed.lastVisited : null,
  };
}

export function saveProgress(data) {
  writeScopedJson(HUB_PROGRESS_BASE, data);
}

export function recordPhaseVisit(phaseId) {
  if (!phaseId) return;
  const current = loadProgress();
  if (!current.visited.includes(phaseId)) current.visited.push(phaseId);
  current.lastVisited = phaseId;
  saveProgress(current);
}

function renderPhase1PracticeUnlock() {
  const btn = document.getElementById('btn-f1-practice');
  const lbl = document.getElementById('btn-f1-practice-label');
  if (!btn || !lbl) return;

  const isAdm = isAdminSession();
  const researchLink = document.getElementById('hub-research-link');
  const officeLink = document.getElementById('hub-office-link');
  if (researchLink) researchLink.hidden = !isAdm;
  if (officeLink) officeLink.hidden = !isAdm;

  const phaseLocked = Boolean(phaseLocks.fase1) && !isAdm;
  btn.classList.toggle('is-locked', phaseLocked);
  btn.setAttribute('aria-disabled', String(phaseLocked));
  if (phaseLocked) {
    btn.removeAttribute('href');
    lbl.textContent = '🔒 Prática bloqueada';
    btn.title = 'Fase 01 bloqueada temporariamente pelo professor';
  } else {
    btn.href = 'fase1-pratica.html';
    lbl.innerHTML = isAdm ? '🧭 Prática de Campo 3D <span class="adm-mini-tag">ADM</span> →' : '🧭 Prática de Campo 3D →';
    btn.title = 'Abrir Prática de Campo 3D da Fase 01 (Terreno Plano)';
  }
}

function renderPhase2PracticeUnlock() {
  const btn = document.getElementById('btn-f2-practice');
  const lbl = document.getElementById('btn-f2-practice-label');
  if (!btn || !lbl) return;

  const isAdm = isAdminSession();
  const phaseLocked = Boolean(phaseLocks.altimetria) && !isAdm;

  btn.classList.toggle('is-locked', phaseLocked);
  btn.setAttribute('aria-disabled', String(phaseLocked));
  if (phaseLocked) {
    btn.removeAttribute('href');
    lbl.textContent = '🔒 Prática bloqueada';
    btn.title = 'Fase 02 bloqueada temporariamente pelo professor';
  } else {
    btn.href = 'altimetria-pratica.html';
    lbl.innerHTML = isAdm ? '🧭 Prática de Campo 3D <span class="adm-mini-tag">ADM</span> →' : '🧭 Prática de Campo 3D →';
    btn.title = 'Abrir Prática de Campo 3D da Fase 02 (Altimetria & Mira Falante)';
  }
}

function showPracticeHintModal({ practiceUrl, exerciseUrl }) {
  let backdrop = document.getElementById('practice-hint-backdrop');
  if (!backdrop) {
    backdrop = document.createElement('div');
    backdrop.id = 'practice-hint-backdrop';
    backdrop.className = 'ph-backdrop';
    backdrop.innerHTML = `
      <div class="ph-modal" role="dialog" aria-modal="true" aria-label="Recomendação antes da Prática 3D">
        <h3>💡 Antes de ir para o campo 3D...</h3>
        <p>A Prática de Campo está 100% liberada! Porém, recomendamos resolver alguns exercícios no caderno antes para dominar as fórmulas na hora da medição.</p>
        <div class="ph-actions">
          <a href="#" class="ph-btn is-primary" id="ph-go-practice">Ir direto para o Campo 3D →</a>
          <a href="#" class="ph-btn is-secondary" id="ph-go-exercises">Aquecer no Caderno primeiro</a>
        </div>
        <label class="ph-check">
          <input type="checkbox" id="ph-dont-show" />
          <span>Não mostrar novamente</span>
        </label>
      </div>
    `;
    document.body.appendChild(backdrop);
    backdrop.addEventListener('click', (e) => { if (e.target === backdrop) backdrop.hidden = true; });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !backdrop.hidden) backdrop.hidden = true; });
  }
  const goPractice = backdrop.querySelector('#ph-go-practice');
  const goExercises = backdrop.querySelector('#ph-go-exercises');
  const chk = backdrop.querySelector('#ph-dont-show');
  chk.checked = false;
  goPractice.href = practiceUrl;
  goExercises.href = exerciseUrl;
  const savePref = () => { if (chk.checked) localStorage.setItem(SKIP_PRACTICE_HINT_KEY, '1'); };
  goPractice.onclick = (e) => { e.preventDefault(); savePref(); backdrop.hidden = true; launchFieldTransition(practiceUrl); };
  goExercises.onclick = savePref;
  backdrop.hidden = false;
}

function shouldShowPracticeHint(solvedCount) {
  return !isAdminSession()
    && solvedCount < PRACTICE_RECOMMEND_MIN
    && localStorage.getItem(SKIP_PRACTICE_HINT_KEY) !== '1';
}

let phaseLocks = getCachedPhaseLocks();

function renderPhaseLocks() {
  const isAdm = isAdminSession();
  ['fase1', 'altimetria', 'fase2', 'fase3'].forEach((id) => {
    const card = document.querySelector(`.phase-card[data-phase="${id}"]`);
    if (!card) return;
    const locked = Boolean(phaseLocks[id]);
    const blockCard = locked && !isAdm;
    card.classList.toggle('is-phase-locked', blockCard);

    card.querySelectorAll(`[data-phase-link="${id}"]`).forEach((link) => {
      if (link.classList.contains('is-wip') || link.id === 'btn-f1-practice' || link.id === 'btn-f2-practice') return;
      if (!link.dataset.origLabel) link.dataset.origLabel = link.innerHTML;
      if (!link.dataset.origHref) link.dataset.origHref = link.getAttribute('href') || '';
      if (blockCard) {
        link.removeAttribute('href');
        link.setAttribute('aria-disabled', 'true');
        link.innerHTML = link.classList.contains('phase-cta')
          ? '🔒 Bloqueada temporariamente'
          : '🔒 Revisão bloqueada';
      } else {
        link.setAttribute('href', link.dataset.origHref);
        link.removeAttribute('aria-disabled');
        link.innerHTML = link.dataset.origLabel;
      }
    });

    const bar = card.querySelector(`[data-adm-lock-bar="${id}"]`);
    const btn = card.querySelector(`[data-toggle-lock="${id}"]`);
    if (bar) bar.hidden = !isAdm;
    if (btn) {
      btn.classList.toggle('is-locked-state', locked);
      btn.innerHTML = locked
        ? '<span>🔒 Bloqueada</span><span class="adm-lock-action">Liberar</span>'
        : '<span>🔓 Liberada</span><span class="adm-lock-action">Bloquear</span>';
    }
  });
  renderPhase1PracticeUnlock();
  renderPhase2PracticeUnlock();
}

function renderHubState() {
  const root = document.getElementById('hub-root');
  if (!root) return;

  const progress = loadProgress();
  const count = Math.min(TOTAL_PHASES, progress.visited.length);
  const labelEl = document.getElementById('hub-progress-label');
  if (labelEl) labelEl.textContent = `Fases exploradas: ${count}/${TOTAL_PHASES}`;
  document.querySelectorAll('.nb-chk[data-chk]').forEach((el) => {
    el.classList.toggle('is-done', progress.visited.includes(el.dataset.chk));
  });

  document.querySelectorAll('.phase-card[data-phase]').forEach((card) => {
    const id = card.dataset.phase;
    const isVisited = progress.visited.includes(id);
    const isLast = progress.lastVisited === id;
    card.classList.toggle('is-visited', isVisited);
    const lastBadge = card.querySelector(`[data-last-badge="${id}"]`);
    const visitedDot = card.querySelector(`[data-visited-dot="${id}"]`);
    if (lastBadge) lastBadge.hidden = !isLast;
    if (visitedDot) visitedDot.hidden = !isVisited || isLast;
  });

  renderPhase1PracticeUnlock();
  renderPhaseLocks();
}

function initHubPage() {
  const root = document.getElementById('hub-root');
  if (!root) return;

  renderHubState();

  let mascot = null;
  let coverCtrl = null;
  const stampActions = document.getElementById('hub-stamp-actions');

  function renderHeaderStamp() {
    if (!stampActions) return;
    const prof = getCachedProfile();
    const isAdm = isAdminSession() === true;
    if (!prof) {
      stampActions.innerHTML = `
        <span class="nb-stamp-guest-tag">CONVIDADO</span>
        <button type="button" class="nb-stamp-btn" data-stamp-act="login">Entrar / Criar Perfil</button>
        <button type="button" class="nb-stamp-btn" data-stamp-act="summary">📊 Meu Desempenho</button>
        <button type="button" class="nb-stamp-btn is-rank" data-stamp-act="ranking">🏆 Ranking</button>`;
      return;
    }
    const name = String(prof.display_name || prof.username || 'Aluno').trim().slice(0, 18)
      .replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const admTag = isAdm ? '<span class="nb-stamp-adm-tag">ADM</span>' : '';
    stampActions.innerHTML = `
      <button type="button" class="nb-stamp-btn" data-stamp-act="account" title="Abrir Perfil ou Sair / Trocar usuário">${admTag}<span>👤 ${name}</span></button>
      <button type="button" class="nb-stamp-btn" data-stamp-act="summary" title="Ver meu desempenho, autonomia e dicas">📊 Meu Desempenho</button>
      <button type="button" class="nb-stamp-btn is-rank" data-stamp-act="ranking" title="Ver Ranking da Turma">🏆 Ranking</button>`;
  }

  stampActions?.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-stamp-act]');
    if (!btn) return;
    const act = btn.dataset.stampAct;
    if (act === 'ranking') openAuthModal('ranking');
    else if (act === 'account') openAuthModal('account');
    else if (act === 'summary') openStudentSummaryModal();
    else if (act === 'login') coverCtrl ? coverCtrl.closeNotebook() : openAuthModal('account');
  });

  const syncAll = () => {
    try { renderHubState(); } catch (err) { console.error('[Hub Signup]', err); }
    try { renderHeaderStamp(); } catch (err) { console.error('[Hub Signup]', err); }
    try { mascot?.syncProfile?.(isAdminSession() === true); } catch (err) { console.error('[Hub Signup]', err); }
  };
  initAuthUi({
    mountEl: document.createElement('div'),
    theme: 'light',
    onProfileSync: syncAll,
  });

  initHubRanking({
    mountEl: document.getElementById('hub-ranking-mount'),
    onOpenModal: (tab) => openAuthModal(tab),
  });

  mascot = initHubMascot({ container: document.body, isAdmin: isAdminSession() === true });

  coverCtrl = initNotebookCoverLogin({
    sheetEl: document.querySelector('.hub-notebook-sheet'),
    onAuthenticated: syncAll,
    onCoverStateChange: (closed) => { mascot?.setCoverHidden?.(closed); },
  });
  renderHeaderStamp();

  document.querySelectorAll('[data-enter]').forEach((link) => {
    link.addEventListener('click', () => recordPhaseVisit(link.dataset.enter));
  });

  const f1PracticeBtn = document.getElementById('btn-f1-practice');
  if (f1PracticeBtn) {
    f1PracticeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (Boolean(phaseLocks.fase1) && !isAdminSession()) return;
      if (shouldShowPracticeHint(getPhase1SolvedCount())) {
        showPracticeHintModal({ practiceUrl: 'fase1-pratica.html', exerciseUrl: 'fase1-exercicios.html' });
      } else launchFieldTransition('fase1-pratica.html');
    });
  }
  const f2PracticeBtn = document.getElementById('btn-f2-practice');
  if (f2PracticeBtn) {
    f2PracticeBtn.addEventListener('click', (e) => {
      e.preventDefault();
      if (Boolean(phaseLocks.altimetria) && !isAdminSession()) return;
      if (shouldShowPracticeHint(getPhase2AltSolvedCount())) {
        showPracticeHintModal({ practiceUrl: 'altimetria-pratica.html', exerciseUrl: 'altimetria-exercicios.html' });
      } else launchFieldTransition('altimetria-pratica.html');
    });
  }

  document.querySelectorAll('[data-toggle-lock]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const id = btn.dataset.toggleLock;
      btn.disabled = true;
      const res = await setPhaseLock(id, !phaseLocks[id]);
      phaseLocks = res.locks;
      btn.disabled = false;
      renderPhaseLocks();
    });
  });

  fetchPhaseLocks().then((locks) => {
    phaseLocks = locks;
    renderPhaseLocks();
  });
}

initHubPage();
