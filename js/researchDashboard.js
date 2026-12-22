import { getCurrentProfile, isAdminSession } from './supabaseClient.js';
import { openAuthModal } from './authUi.js';
import { fetchClassEvents, aggregateEvents } from './researchTelemetry.js';

/**
 * ResearchDashboard — Painel Científico ADM (`pesquisa.html`) com 4 blocos analíticos,
 * filtros por Fase/Modo/ADM e exportação CSV/JSON anonimizada (`ALUNO_01`, `ALUNO_02`, ...).
 */

const $ = (id) => document.getElementById(id);
let allRows = [];
let dataSource = 'local';
let dataError = null;

function anonymizeRows(rows) {
  const map = new Map();
  let seq = 0;
  return rows.map((r) => {
    const rawKey = r.user_id || r.username || 'convidado';
    if (!map.has(rawKey)) { seq += 1; map.set(rawKey, `ALUNO_${String(seq).padStart(2, '0')}`); }
    return {
      aluno_id: map.get(rawKey),
      phase: r.phase, mode: r.mode, category: r.category,
      event_type: r.event_type, is_correct: r.is_correct, attempt_number: r.attempt_number,
      error_code: r.error_code || '', used_3d: r.used_3d, time_3d_ms: r.time_3d_ms,
      used_mira_lens: r.used_mira_lens, help_level: r.help_level,
      was_boomerang: r.was_boomerang, was_review_queue: r.was_review_queue,
      duration_ms: r.duration_ms, created_at: r.created_at,
    };
  });
}

function downloadFile(name, content, mime) {
  const blob = new Blob([content], { type: mime });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function getFilteredRows() {
  const phase = $('rd-f-phase').value;
  const mode = $('rd-f-mode').value;
  const noAdm = $('rd-f-noadm').checked;
  return allRows.filter((r) =>
    (phase === 'all' || r.phase === phase)
    && (mode === 'all' || r.mode === mode)
    && (!noAdm || !r.is_admin)
  );
}

function render() {
  const rows = getFilteredRows();
  const agg = aggregateEvents(rows);
  const noAdm = $('rd-f-noadm').checked;
  const hiddenAdmCount = noAdm ? allRows.filter((r) => r.is_admin).length : 0;

  const srcEl = $('rd-source-pill');
  if (dataSource === 'supabase') {
    srcEl.className = 'rd-source-pill is-cloud';
    srcEl.textContent = `Fonte: Supabase (${allRows.length} eventos totais · ${rows.length} exibidos)`;
  } else if (dataSource === 'error') {
    srcEl.className = 'rd-source-pill is-err';
    srcEl.textContent = `Supabase indisponível (${dataError || 'erro'}) · usando Cache local (${allRows.length} eventos)`;
  } else {
    srcEl.className = 'rd-source-pill';
    srcEl.textContent = `Fonte: Cache local (${allRows.length} eventos · ${rows.length} exibidos)`;
  }

  const noticeEl = $('rd-adm-notice');
  if (noticeEl) {
    const showNotice = noAdm && hiddenAdmCount > 0 && rows.length === 0;
    noticeEl.hidden = !showNotice;
    if (showNotice) {
      noticeEl.textContent = `ℹ️ Há ${hiddenAdmCount} evento(s) registrado(s) em contas ADM ocultos pelo filtro acima — desmarque "Excluir registros de teste do ADM" para visualizar.`;
    }
  }

  // Bloco 1: KPIs da Turma
  $('rd-kpis').innerHTML = `
    <div class="rd-kpi"><strong>${agg.users}</strong><span>Alunos ativos</span></div>
    <div class="rd-kpi"><strong>${agg.totalAttempts}</strong><span>Total de tentativas</span></div>
    <div class="rd-kpi"><strong>${agg.firstTryPct}%</strong><span>Acerto 1ª tentativa</span></div>
    <div class="rd-kpi"><strong>${agg.autonomyPct}%</strong><span>Autonomia (sem passos)</span></div>
    <div class="rd-kpi"><strong>${agg.used3dPct}%</strong><span>Uso do Croqui 3D</span></div>`;

  // Bloco 2A: Gargalos (categorias da mais difícil para a mais fácil)
  const cats = [...agg.categories].filter((c) => c.total > 0).sort((a, b) => a.rate - b.rate);
  $('rd-cat-bars').innerHTML = cats.length
    ? cats.map((c) => {
        const cls = c.rate < 55 ? 'is-bad' : c.rate < 75 ? 'is-warn' : '';
        return `<div><div class="rd-bar-top"><span>${c.label}</span><span>${c.rate}% (${c.hits}/${c.total})</span></div><div class="rd-track"><div class="rd-fill ${cls}" style="width:${c.rate}%"></div></div></div>`;
      }).join('')
    : '<p class="rd-empty">Nenhuma tentativa registrada para os filtros selecionados.</p>';

  // Bloco 2B: Taxonomia de Erros (Top 5)
  const topErr = agg.errors.slice(0, 5);
  $('rd-err-list').innerHTML = topErr.length
    ? topErr.map((e) => `<div><div class="rd-bar-top"><span>${e.label}</span><span>${e.count}× (${e.pct}%)</span></div><div class="rd-track"><div class="rd-fill is-bad" style="width:${e.pct}%"></div></div></div>`).join('')
    : '<p class="rd-empty">Nenhum erro registrado ainda neste recorte.</p>';

  // Bloco 3: Impacto do 3D & Escada de Autonomia
  $('rd-3d-impact').innerHTML = `
    <div class="rd-compare">
      <div class="rd-cmp-box"><strong>${agg.with3d.rate}%</strong><span>Acerto COM Croqui 3D</span><small>n = ${agg.with3d.n} tentativas</small></div>
      <div class="rd-cmp-box"><strong>${agg.no3d.rate}%</strong><span>Acerto SEM Croqui 3D</span><small>n = ${agg.no3d.n} tentativas</small></div>
    </div>`;

  const hl = agg.helpLadder;
  $('rd-autonomy-ladder').innerHTML = `
    <div class="rd-bar-top"><span>Escada de Autonomia</span><span>${hl.none}% livre</span></div>
    <div class="rd-stack">
      <div class="rd-st-none" style="width:${hl.none}%" title="Autônomo"></div>
      <div class="rd-st-hint" style="width:${hl.hint}%" title="Apoio leve"></div>
      <div class="rd-st-steps" style="width:${hl.steps}%" title="Guiado (Passo a Passo)"></div>
    </div>
    <div class="rd-legend">
      <span>🟢 Autônomo: ${hl.none}%</span>
      <span>🟠 Apoio leve: ${hl.hint}%</span>
      <span>🔴 Passo a Passo: ${hl.steps}%</span>
    </div>`;

  // Bloco 4: Evasão & Motor Inteligente
  $('rd-smart-metrics').innerHTML = `
    <div class="rd-compare">
      <div class="rd-cmp-box"><strong>${agg.boomerang.rate}%</strong><span>Resolução no Boomerang</span><small>n = ${agg.boomerang.n}</small></div>
      <div class="rd-cmp-box"><strong>${agg.reviewQueue.rate}%</strong><span>Retenção Revisão Ativa</span><small>n = ${agg.reviewQueue.n}</small></div>
    </div>`;

  const skipped = [...agg.categories].filter((c) => c.skips > 0).sort((a, b) => b.skips - a.skips).slice(0, 5);
  const maxSkip = skipped[0]?.skips || 1;
  $('rd-skip-bars').innerHTML = skipped.length
    ? skipped.map((c) => `<div><div class="rd-bar-top"><span>${c.label}</span><span>${c.skips} pulo(s)</span></div><div class="rd-track"><div class="rd-fill is-warn" style="width:${Math.round((c.skips / maxSkip) * 100)}%"></div></div></div>`).join('')
    : '<p class="rd-empty">Nenhum pulo registrado neste recorte.</p>';
}

async function loadData() {
  const res = await fetchClassEvents();
  dataSource = res.source;
  dataError = res.errorMsg || null;
  allRows = res.rows || [];
  render();
}

async function boot() {
  const prof = await getCurrentProfile();
  const allowed = isAdminSession() === true || prof?.is_admin === true;
  if (!allowed) {
    $('rd-gate-icon').textContent = '🛡️';
    $('rd-gate-title').textContent = 'Acesso restrito a Professores / ADM';
    $('rd-gate-desc').textContent = 'Entre com uma conta ADM para visualizar a telemetria pedagógica da turma e exportar os dados anonimizados.';
    $('rd-gate-actions').hidden = false;
    $('btn-rd-login').addEventListener('click', () => openAuthModal('account'));
    return;
  }
  $('rd-gate').hidden = true;
  $('rd-main').hidden = false;

  ['rd-f-phase', 'rd-f-mode', 'rd-f-noadm'].forEach((id) => $(id).addEventListener('change', render));
  $('btn-rd-refresh').addEventListener('click', loadData);
  $('btn-rd-csv').addEventListener('click', () => {
    const anon = anonymizeRows(getFilteredRows());
    if (!anon.length) return;
    const cols = Object.keys(anon[0]);
    const csv = [cols.join(','), ...anon.map((r) => cols.map((k) => `"${String(r[k] ?? '').replace(/"/g, '""')}"`).join(','))].join('\n');
    downloadFile(`topolab-pesquisa-${new Date().toISOString().slice(0, 10)}.csv`, '\uFEFF' + csv, 'text/csv;charset=utf-8');
  });
  $('btn-rd-json').addEventListener('click', () => {
    const anon = anonymizeRows(getFilteredRows());
    downloadFile(`topolab-pesquisa-${new Date().toISOString().slice(0, 10)}.json`, JSON.stringify({ source: dataSource, exported_at: new Date().toISOString(), rows: anon }, null, 2), 'application/json');
  });
  await loadData();
}

boot();
