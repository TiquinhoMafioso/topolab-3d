import { mountCompanyUi } from './companyUi.js';

/**
 * TopoLab 3D — Hub de Fases & Persistência de Progresso (localStorage)
 * Exporta recordPhaseVisit(phaseId) para uso pelas páginas de cada fase
 * e hidrata o Menu Inicial quando carregado em index.html.
 */

const STORAGE_KEY = 'topolab_progress_v1';
const TOTAL_PHASES = 3;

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
    // Ignora falhas de armazenamento em modo privado restrito
  }
}

export function recordPhaseVisit(phaseId) {
  if (!phaseId) return;
  const current = loadProgress();
  if (!current.visited.includes(phaseId)) {
    current.visited.push(phaseId);
  }
  current.lastVisited = phaseId;
  saveProgress(current);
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
}

function initHubPage() {
  const root = document.getElementById('hub-root');
  if (!root) return;

  renderHubState();
  mountCompanyUi(document.getElementById('hub-header-right'), 'prepend');

  document.querySelectorAll('[data-enter]').forEach((link) => {
    link.addEventListener('click', () => {
      recordPhaseVisit(link.dataset.enter);
    });
  });

  const resetBtn = document.getElementById('btn-reset-progress');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      saveProgress({ visited: [], lastVisited: null });
      renderHubState();
    });
  }
}

initHubPage();
