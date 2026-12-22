import { fetchStudentEvents, aggregateEvents, CATEGORY_ROUTES } from './researchTelemetry.js';

/**
 * StudentSummaryModal — Modal "Meu Desempenho" no Hub (`index.html`), em estética de ficha
 * de caderno, exibindo 3 Mini-KPIs, Mapa por Tema, Top 2 Pontos de Atenção (Prof. Netúlio)
 * e botão de ação direta para treinar o ponto mais fraco.
 */

let backdropEl = null;
let bodyEl = null;

function ensureModal() {
  if (backdropEl) return;
  backdropEl = document.createElement('div');
  backdropEl.className = 'ss-backdrop';
  backdropEl.hidden = true;
  backdropEl.innerHTML = `
    <div class="ss-modal" role="dialog" aria-modal="true" aria-label="Meu Desempenho no TopoLab 3D">
      <div class="ss-head">
        <h3>📊 Meu Desempenho — Ficha do Aluno</h3>
        <button type="button" class="ss-close" id="ss-btn-close" aria-label="Fechar">×</button>
      </div>
      <div class="ss-body" id="ss-body"></div>
    </div>`;
  document.body.appendChild(backdropEl);
  bodyEl = backdropEl.querySelector('#ss-body');

  const close = () => { backdropEl.hidden = true; };
  backdropEl.querySelector('#ss-btn-close').addEventListener('click', close);
  backdropEl.addEventListener('click', (e) => { if (e.target === backdropEl) close(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !backdropEl.hidden) close(); });
}

export async function openStudentSummaryModal() {
  ensureModal();
  backdropEl.hidden = false;
  bodyEl.innerHTML = '<div class="ss-empty"><p>Carregando seu histórico de levantamentos...</p></div>';

  const { source, rows } = await fetchStudentEvents();
  const agg = aggregateEvents(rows);

  if (agg.totalAttempts < 1) {
    bodyEl.innerHTML = `
      <div class="ss-empty">
        <strong style="font-size:17px;color:#1b4332">📓 Sua caderneta de desempenho está começando!</strong>
        <p>Resolva seus primeiros exercícios na Fase 01 ou na Fase 02 para destravar seu mapa de domínio por tema, índice de autonomia e dicas personalizadas do Prof. Netúlio.</p>
        <a href="fase1-exercicios.html" class="ss-cta">Começar na Fase 01 →</a>
      </div>`;
    return;
  }

  const sortedCats = [...agg.categories].filter((c) => c.total > 0).sort((a, b) => a.rate - b.rate);
  const weakest = sortedCats[0];
  const weakUrl = weakest ? (CATEGORY_ROUTES[weakest.category] || 'altimetria-exercicios.html') : 'fase1-exercicios.html';

  const barsHtml = sortedCats.map((c) => {
    const cls = c.rate >= 80 ? 'is-ok' : c.rate < 60 ? 'is-focus' : 'is-mid';
    const badge = c.rate >= 80 ? '✓ Dominado' : c.rate < 60 ? 'Focar aqui' : 'Em evolução';
    return `<div class="ss-bar-row">
      <div class="ss-bar-top">
        <span>${c.label} <small style="color:#64748b">(${c.hits}/${c.total})</small></span>
        <span class="ss-bar-tag ${cls}">${c.rate}% · ${badge}</span>
      </div>
      <div class="ss-track"><div class="ss-fill ${cls}" style="width:${c.rate}%"></div></div>
    </div>`;
  }).join('');

  const topErrors = agg.errors.slice(0, 2);
  const errHtml = topErrors.length
    ? topErrors.map((e) => `
        <div class="ss-err-card">
          <strong>👨‍🏫 Prof. Netúlio · ${e.label} (${e.count}×)</strong>
          <span>${e.tip}</span>
        </div>`).join('')
    : '<div class="ss-err-card" style="border-color:#059669;background:rgba(209,250,229,0.7);color:#065f46"><strong>👨‍🏫 Prof. Netúlio · Sem erros recorrentes!</strong><span>Excelente consistência até aqui. Continue variando os temas para manter o ritmo.</span></div>';

  bodyEl.innerHTML = `
    <div class="ss-kpis">
      <div class="ss-kpi"><strong>${agg.totalHits}</strong><span>Exercícios resolvidos</span></div>
      <div class="ss-kpi"><strong>${agg.firstTryPct}%</strong><span>Acerto de 1ª tentativa</span></div>
      <div class="ss-kpi"><strong>${agg.autonomyPct}%</strong><span>Índice de autonomia</span></div>
    </div>
    <section>
      <h4 class="ss-sec-title">Mapa por Tema</h4>
      <div class="ss-bars">${barsHtml}</div>
    </section>
    <section>
      <h4 class="ss-sec-title">Pontos de Atenção</h4>
      <div class="ss-err-list">${errHtml}</div>
    </section>
    <div class="ss-foot">
      <span class="ss-src">Fonte: ${source === 'supabase' ? 'Nuvem (Supabase)' : 'Cache local deste navegador'}</span>
      <a href="${weakUrl}" class="ss-cta">Treinar ponto mais fraco →</a>
    </div>`;
}
