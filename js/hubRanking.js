import { fetchLeaderboard, getCachedProfile, onAuthChange, isAdminProfile } from './supabaseClient.js';

/**
 * HubRanking — Placar/Pódio ao Vivo no Menu Principal (`index.html`).
 * Exibe Top 3 em pódio horizontal + 4º e 5º compactos, destaque da posição
 * do aluno logado (mesmo fora do Top 5) ou CTA de login para convidados.
 */

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
}[c]));

const MEDALS = ['🥇', '🥈', '🥉'];
const TIER_CLS = ['is-gold', 'is-silver', 'is-bronze'];

function renderSkeleton() {
  return `
    <div class="hr-card">
      <div class="hr-head">
        <div class="hr-title"><span>🏆</span><strong>Ranking da Turma</strong></div>
        <span class="hr-skel-pill"></span>
      </div>
      <div class="hr-podium">
        <div class="hr-skel-box"></div>
        <div class="hr-skel-box"></div>
        <div class="hr-skel-box"></div>
      </div>
    </div>
  `;
}

export function initHubRanking({ mountEl, onOpenModal = null } = {}) {
  if (!mountEl) return null;

  let cachedRows = null;
  let lastError = null;
  let isLoading = true;

  function render() {
    if (isLoading && !cachedRows) {
      mountEl.innerHTML = renderSkeleton();
      return;
    }

    const profile = getCachedProfile();
    const meId = profile?.id || null;
    const isAdm = isAdminProfile(profile);
    const rows = Array.isArray(cachedRows) ? cachedRows : [];

    let bodyHtml = '';
    if (lastError) {
      bodyHtml = `<div class="hr-empty">📡 Sem conexão com o placar online no momento. Tente novamente em instantes.</div>`;
    } else if (rows.length === 0) {
      bodyHtml = `<div class="hr-empty">Ainda não há pontuações registradas. Resolva exercícios ou faça um levantamento para inaugurar o pódio!</div>`;
    } else {
      const top3 = rows.slice(0, 3);
      const rest = rows.slice(3, 5);

      const podiumHtml = top3.map((r, i) => {
        const isMe = Boolean(meId && r.id === meId);
        const name = esc(r.display_name || r.username || 'Aluno');
        const pts = Number(r.score) || 0;
        return `
          <div class="hr-slot ${TIER_CLS[i]} ${isMe ? 'is-me' : ''}">
            <span class="hr-medal" aria-hidden="true">${MEDALS[i]}</span>
            <div class="hr-slot-info">
              <span class="hr-pos">${i + 1}º lugar${isMe ? ' · você' : ''}</span>
              <strong class="hr-name" title="${name}">${name}</strong>
            </div>
            <span class="hr-pts">${pts} <small>pts</small></span>
          </div>
        `;
      }).join('');

      const restHtml = rest.length
        ? `<div class="hr-runners">${rest.map((r, idx) => {
            const pos = idx + 4;
            const isMe = Boolean(meId && r.id === meId);
            const name = esc(r.display_name || r.username || 'Aluno');
            return `<span class="hr-runner ${isMe ? 'is-me' : ''}"><strong>${pos}º</strong> ${name}${isMe ? ' (você)' : ''} <em>${Number(r.score) || 0} pts</em></span>`;
          }).join('')}</div>`
        : '';

      bodyHtml = `<div class="hr-podium">${podiumHtml}</div>${restHtml}`;
    }

    // Rodapé contextual: posição do aluno fora do Top 5, aviso ADM ou CTA de login
    let footHtml = '';
    if (!profile) {
      footHtml = `
        <button type="button" class="hr-cta-login" data-hr-open="account">
          👤 Entre ou crie seu perfil para aparecer no Ranking da Turma →
        </button>
      `;
    } else if (isAdm) {
      footHtml = `<div class="hr-me-strip is-adm">🛡️ Conta <strong>ADM</strong> — oculta automaticamente do Ranking da Turma.</div>`;
    } else if (rows.length > 0) {
      const myIdx = rows.findIndex((r) => r.id === meId);
      if (myIdx >= 5) {
        const myScore = Number(rows[myIdx].score) || 0;
        footHtml = `<div class="hr-me-strip">Sua posição: <strong>#${myIdx + 1}</strong> · <strong>${myScore} pts</strong></div>`;
      } else if (myIdx === -1) {
        const localPts = Number(profile.score) || 0;
        footHtml = `<div class="hr-me-strip">Você ainda não pontuou no ranking online${localPts > 0 ? ` (${localPts} pts)` : ''} — resolva um exercício para entrar!</div>`;
      }
    }

    mountEl.innerHTML = `
      <div class="hr-card">
        <div class="hr-head">
          <div class="hr-title">
            <span aria-hidden="true">🏆</span>
            <strong>Ranking da Turma</strong>
            <span class="hr-live-tag">Ao vivo</span>
          </div>
          <button type="button" class="hr-full-btn" data-hr-open="ranking">Ver completo →</button>
        </div>
        ${bodyHtml}
        ${footHtml}
      </div>
    `;
  }

  async function refresh() {
    isLoading = true;
    if (!cachedRows) render();
    const res = await fetchLeaderboard(50);
    isLoading = false;
    if (res.ok) {
      cachedRows = res.rows || [];
      lastError = null;
    } else {
      lastError = res.error || 'Erro ao carregar';
    }
    render();
  }

  mountEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-hr-open]');
    if (btn && onOpenModal) onOpenModal(btn.dataset.hrOpen);
  });

  onAuthChange(() => {
    render();
    refresh();
  });

  refresh();
  return { refresh };
}
