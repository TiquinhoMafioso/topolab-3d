import { getCompany, getRankInfo } from './company.js';
import { initAuthUi } from './authUi.js';
import { isAdminSession } from './supabaseClient.js';
import { getCachedPhaseLocks, fetchPhaseLocks, setPhaseLock } from './phaseLocks.js';
import { initTopoBackground } from './topoBg.js';

/**
 * TopoLab 3D — Hub Principal (2 Portais: Laboratório Didático vs. Escritório de Topografia).
 * Exporta recordPhaseVisit(phaseId) para uso pelas páginas das fases didáticas
 * e hidrata o Menu Inicial em index.html.
 */

const STORAGE_KEY = 'topolab_progress_v1';
const F1_EXERCISES_KEY = 'topolab_f1_exercises_v1';
const PRACTICE_UNLOCK_TARGET = 10;
const TOTAL_PHASES = 3;

export function isPracticeUnlocked() {
  return isAdminSession() || getPhase1SolvedCount() >= PRACTICE_UNLOCK_TARGET;
}

export function getPhase1SolvedCount() {
  try {
    const raw = localStorage.getItem(F1_EXERCISES_KEY);
    if (!raw) return 0;
    const n = Number(JSON.parse(raw)?.solved);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  } catch {
    return 0;
  }
}

export function loadProgress() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { visited: [], lastVisited: null };
    const parsed = JSON.parse(raw);
    const visited = Array.isArray(parsed.visited)
      ? [...new Set(parsed.visited.filter((p) => typeof p === 'string'))]
      : [];
    return {
      visited,
      lastVisited: typeof parsed.lastVisited === 'string' ? parsed.lastVisited : null,
    };
  } catch {
    return { visited: [], lastVisited: null };
  }
}

export function saveProgress(data) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Modo privado restrito
  }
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
  const fill = document.getElementById('f1-practice-fill');
  if (!btn || !lbl) return;

  const isAdm = isAdminSession();
  const researchLink = document.getElementById('hub-research-link');
  if (researchLink) researchLink.hidden = !isAdm;

  const solved = getPhase1SolvedCount();
  const clamped = isAdm ? PRACTICE_UNLOCK_TARGET : Math.min(PRACTICE_UNLOCK_TARGET, solved);
  const unlocked = isAdm || solved >= PRACTICE_UNLOCK_TARGET;

  if (fill) fill.style.width = `${(clamped / PRACTICE_UNLOCK_TARGET) * 100}%`;
  btn.classList.toggle('is-locked', !unlocked);
  btn.setAttribute('aria-disabled', String(!unlocked));
  if (unlocked) {
    btn.href = 'fase1-pratica.html';
    lbl.textContent = isAdm ? '🛡️ Começar Prática de Campo (ADM) →' : '🧭 Começar Prática de Campo →';
    btn.title = 'Desbloqueado! Abrir medição ao vivo em 3ª pessoa';
  } else {
    btn.removeAttribute('href');
    lbl.textContent = `🔒 Começar Prática (${clamped}/${PRACTICE_UNLOCK_TARGET} exercícios)`;
    btn.title = `Conclua ${PRACTICE_UNLOCK_TARGET - clamped} exercício(s) na Fase 01 para desbloquear`;
  }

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

let phaseLocks = getCachedPhaseLocks();

function renderPhaseLocks() {
  const isAdm = isAdminSession();
  ['fase2', 'fase3'].forEach((id) => {
    const card = document.querySelector(`.phase-card[data-phase="${id}"]`);
    if (!card) return;
    const locked = Boolean(phaseLocks[id]);
    const blockCard = locked && !isAdm;
    card.classList.toggle('is-phase-locked', blockCard);

    card.querySelectorAll(`[data-phase-link="${id}"]`).forEach((link) => {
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

  initAuthUi({
    mountEl: document.getElementById('hub-auth-slot'),
    theme: 'light',
    onProfileSync: () => renderHubState(),
  });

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
      if (btnLbl) btnLbl.textContent = opening ? 'Ocultar Fases Didáticas' : 'Abrir Fases Didáticas (3 Fases)';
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
      if (!isPracticeUnlocked()) e.preventDefault();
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
