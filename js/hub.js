import { getCompany, getRankInfo } from './company.js';

/**
 * TopoLab 3D — Hub Principal (2 Portais: Laboratório Didático vs. Escritório de Topografia).
 * Exporta recordPhaseVisit(phaseId) para uso pelas páginas das fases didáticas
 * e hidrata o Menu Inicial em index.html.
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

  renderOfficePortalSummary();
}

function initHubPage() {
  const root = document.getElementById('hub-root');
  if (!root) return;

  renderHubState();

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

  const resetBtn = document.getElementById('btn-reset-progress');
  if (resetBtn) {
    resetBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      saveProgress({ visited: [], lastVisited: null });
      renderHubState();
    });
  }
}

initHubPage();
