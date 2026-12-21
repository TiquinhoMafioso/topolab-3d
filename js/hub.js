import { getCompany, getRankInfo } from './company.js';
import { initAuthUi, openAuthModal } from './authUi.js';
import { initHubRanking } from './hubRanking.js';
import { initHubMascot } from './hubMascot.js';
import { isAdminSession } from './supabaseClient.js';
import { getCachedPhaseLocks, fetchPhaseLocks, setPhaseLock } from './phaseLocks.js';
import { initTopoBackground } from './topoBg.js';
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

function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function renderOfficePortalSummary() {
  const box = document.getElementById('portal-company-summary');
  if (!box) return;
  const st = getCompany();
  const rank = getRankInfo(st.reputation).current.title;
  const started = st.completedContracts > 0 || st.reputation > 0 || st.money > 0;

  if (!started) {
    box.innerHTML = `
      <div class="pc-fresh"><strong>Iniciar Escritório</strong> · Nenhum contrato concluído ainda</div>
      <div class="pc-stats"><span class="pc-rank">${esc(rank)}</span><span class="pc-rep">⭐ 0 Rep</span><span class="pc-money">R$ 0</span></div>
    `;
    return;
  }

  box.innerHTML = `
    <div class="pc-name">${esc(st.name)}</div>
    <div class="pc-stats">
      <span class="pc-rank">${esc(rank)}</span>
      <span class="pc-rep">⭐ ${st.reputation} Rep</span>
      <span class="pc-money">R$ ${st.money}</span>
    </div>
  `;
}

function renderPhase1PracticeUnlock() {
  const btn = document.getElementById('btn-f1-practice');
  const lbl = document.getElementById('btn-f1-practice-label');
  if (!btn || !lbl) return;

  const isAdm = isAdminSession();
  const researchLink = document.getElementById('hub-research-link');
  if (researchLink) researchLink.hidden = !isAdm;

  btn.classList.remove('is-locked');
  btn.removeAttribute('aria-disabled');
  btn.href = 'fase1-pratica.html';
  lbl.textContent = isAdm ? '🛡️ Começar Prática de Campo (ADM) →' : '🧭 Começar Prática de Campo →';
  btn.title = 'Abrir Prática de Campo 3D da Fase 01 (Terreno Plano)';

  const officeBtn = document.querySelector('.portal-office .cta-office');
  if (officeBtn) {
    officeBtn.disabled = !isAdm;
    officeBtn.classList.toggle('is-disabled', !isAdm);
    officeBtn.setAttribute('aria-disabled', String(!isAdm));
    officeBtn.innerHTML = isAdm
      ? '<span>🛡️ Abrir Escritório (Modo ADM) →</span>'
      : '<span>🔧 Modo Carreira em Manutenção</span>';
    officeBtn.onclick = isAdm ? () => { window.location.href = 'escritorio.html'; } : null;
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
    lbl.textContent = isAdm ? '🛡️ Começar Prática de Campo (ADM) →' : '🧭 Começar Prática de Campo →';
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
  goPractice.onclick = savePref;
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
  ['altimetria', 'fase2', 'fase3'].forEach((id) => {
    const card = document.querySelector(`.phase-card[data-phase="${id}"]`);
    if (!card) return;
    const locked = Boolean(phaseLocks[id]);
    const blockCard = locked && !isAdm;
    card.classList.toggle('is-phase-locked', blockCard);

    card.querySelectorAll(`[data-phase-link="${id}"]`).forEach((link) => {
      if (link.classList.contains('is-wip') || link.id === 'btn-f2-practice') return;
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
      btn.textContent = locked
        ? '🔒 Bloqueada p/ alunos · Clique para liberar'
        : '🔓 Liberada p/ alunos · Clique para bloquear';
    }
  });
  renderPhase2PracticeUnlock();
}

function renderHubState() {
  const root = document.getElementById('hub-root');
  if (!root) return;

  const progress = loadProgress();
  const count = Math.min(TOTAL_PHASES, progress.visited.length);
  const labelEl = document.getElementById('hub-progress-label');
  const fillEl = document.getElementById('hub-progress-fill');
  if (labelEl) labelEl.textContent = `Fases exploradas: ${count}/${TOTAL_PHASES}`;
  if (fillEl) fillEl.style.width = `${(count / TOTAL_PHASES) * 100}%`;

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

  initTopoBackground('hub-topo-bg');
  renderHubState();

  let mascot = null;
  initAuthUi({
    mountEl: document.getElementById('hub-auth-slot'),
    theme: 'light',
    onProfileSync: () => { renderHubState(); mascot?.syncProfile?.(isAdminSession()); },
  });

  initHubRanking({
    mountEl: document.getElementById('hub-ranking-mount'),
    onOpenModal: (tab) => openAuthModal(tab),
  });

  mascot = initHubMascot({ container: document.body, isAdmin: isAdminSession() });

  // Alterna a visibilidade das 3 fases didáticas ao clicar no Portal 1
  const toggleBtn = document.getElementById('btn-toggle-lab');
  const phasesSec = document.getElementById('topolab-phases-section');
  const labCard = document.getElementById('portal-lab-card');
  const btnLbl = document.getElementById('btn-toggle-lab-label');
  const btnArr = document.getElementById('btn-toggle-lab-arrow');

  if (toggleBtn && phasesSec) {
    toggleBtn.addEventListener('click', () => {
      const opening = phasesSec.hidden;
      phasesSec.hidden = !opening;
      toggleBtn.setAttribute('aria-expanded', String(opening));
      labCard?.classList.toggle('is-expanded', opening);
      if (btnLbl) btnLbl.textContent = opening ? 'Ocultar Fases Didáticas' : 'Abrir Fases Didáticas (4 Fases)';
      if (btnArr) btnArr.textContent = opening ? '↑' : '↓';
      if (opening) phasesSec.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  document.querySelectorAll('[data-enter]').forEach((link) => {
    link.addEventListener('click', () => recordPhaseVisit(link.dataset.enter));
  });

  const f1PracticeBtn = document.getElementById('btn-f1-practice');
  if (f1PracticeBtn) {
    f1PracticeBtn.addEventListener('click', (e) => {
      if (shouldShowPracticeHint(getPhase1SolvedCount())) {
        e.preventDefault();
        showPracticeHintModal({ practiceUrl: 'fase1-pratica.html', exerciseUrl: 'fase1-exercicios.html' });
      }
    });
  }
  const f2PracticeBtn = document.getElementById('btn-f2-practice');
  if (f2PracticeBtn) {
    f2PracticeBtn.addEventListener('click', (e) => {
      if (Boolean(phaseLocks.altimetria) && !isAdminSession()) {
        e.preventDefault();
        return;
      }
      if (shouldShowPracticeHint(getPhase2AltSolvedCount())) {
        e.preventDefault();
        showPracticeHintModal({ practiceUrl: 'altimetria-pratica.html', exerciseUrl: 'altimetria-exercicios.html' });
      }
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
