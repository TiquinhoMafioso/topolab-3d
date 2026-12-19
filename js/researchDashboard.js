import { fetchAllResearchData, getCurrentProfile, isAdminProfile } from './supabaseClient.js';
import { initAuthUi, openAuthModal } from './authUi.js';

/**
 * ResearchDashboard — Controlador do Painel de Pesquisa/Professor (`pesquisa.html`).
 * Calcula KPIs da turma, renderiza gráficos Chart.js sem vazamento de instâncias,
 * exibe tabela detalhada de tentativas e exporta CSV UTF-8 com anonimização determinística.
 */

const SCENARIO_LABELS = { flat: 'Plana', mid: 'Dois Platôs', below: 'Acrópole', above: 'Mirante' };
const DIAG_META = {
  aprovado: { label: 'Aprovado', cls: 'is-ok', color: '#10b981' },
  esqueceu_hi: { label: 'Esqueceu hᵢ', cls: 'is-hi', color: '#f59e0b' },
  zenital_sem_conversao: { label: 'Zenital (Z) sem converter', cls: 'is-zen', color: '#ef4444' },
  visada_ou_distancia: { label: 'Visada / Distância (D)', cls: 'is-vis', color: '#3b82f6' },
};

const $ = (id) => document.getElementById(id);
const ui = {
  gate: $('res-gate'), gateIcon: $('res-gate-icon'), gateTitle: $('res-gate-title'),
  gateDesc: $('res-gate-desc'), gateActions: $('res-gate-actions'), btnGateLogin: $('btn-gate-login'),
  dashboard: $('res-dashboard'), authSlot: $('res-auth-slot'), lastSync: $('res-last-sync'),
  alert: $('res-alert'), selStudent: $('res-filter-student'), selScenario: $('res-filter-scenario'),
  btnRefresh: $('btn-res-refresh'), chkAnon: $('chk-res-anon'), btnCsv: $('btn-res-csv'),
  kpiStudents: $('kpi-students'), kpiAttempts: $('kpi-attempts'),
  kpiApproval: $('kpi-approval'), kpiAvgErr: $('kpi-avg-err'),
  chartPrecSub: $('chart-precision-sub'), canvasPrec: $('chart-precision'),
  canvasCauses: $('chart-causes'), tableCount: $('res-table-count'), tableBody: $('res-table-body'),
};

const state = {
  profiles: [], attempts: [], profileMap: new Map(), anonMap: new Map(),
  precisionChart: null, causesChart: null, loadedOnce: false,
};

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmtScenario = (c) => SCENARIO_LABELS[c] || c || '—';
const diagInfo = (c) => DIAG_META[c] || { label: c || 'Outro', cls: 'is-vis', color: '#64748b' };
const studentKey = (a) => (a.user_id ? String(a.user_id) : '__guest__');

function fmtDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? String(iso)
    : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
}

function buildLookupMaps() {
  state.profileMap = new Map();
  state.anonMap = new Map();
  for (const p of state.profiles) state.profileMap.set(String(p.id), p);

  // Anonimização determinística baseada na ordem dos user_ids únicos
  const orderedIds = [];
  const seen = new Set();
  for (const a of state.attempts) {
    if (a.user_id && !seen.has(String(a.user_id))) {
      seen.add(String(a.user_id));
      orderedIds.push(String(a.user_id));
    }
  }
  for (const p of state.profiles) {
    if (!p.is_admin && !seen.has(String(p.id))) {
      seen.add(String(p.id));
      orderedIds.push(String(p.id));
    }
  }
  orderedIds.forEach((id, idx) => state.anonMap.set(id, `Aluno_${String(idx + 1).padStart(2, '0')}`));
}

function getStudentLabel(uid, forceAnon = null) {
  const anon = forceAnon ?? ui.chkAnon.checked;
  if (!uid || uid === '__guest__') return 'Convidado';
  const id = String(uid);
  if (anon) return state.anonMap.get(id) || 'Aluno_00';
  const p = state.profileMap.get(id);
  return p ? (p.display_name || p.username || id.slice(0, 8)) : `Usuário (${id.slice(0, 6)})`;
}

function populateFilters() {
  const prevStudent = ui.selStudent.value || 'all';
  const prevScenario = ui.selScenario.value || 'all';

  const studentIds = new Set();
  let hasGuest = false;
  for (const a of state.attempts) { if (a.user_id) studentIds.add(String(a.user_id)); else hasGuest = true; }
  for (const p of state.profiles) { if (!p.is_admin) studentIds.add(String(p.id)); }

  const studentOpts = [...studentIds]
    .map((id) => ({ id, label: getStudentLabel(id) }))
    .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'));

  ui.selStudent.innerHTML = '<option value="all">Todos os alunos</option>'
    + studentOpts.map((s) => `<option value="${esc(s.id)}">${esc(s.label)}</option>`).join('')
    + (hasGuest ? '<option value="__guest__">Convidados (sem login)</option>' : '');
  if ([...ui.selStudent.options].some((o) => o.value === prevStudent)) ui.selStudent.value = prevStudent;

  const scenSet = new Set(['flat', 'mid', 'below', 'above']);
  for (const a of state.attempts) if (a.scenario) scenSet.add(a.scenario);
  ui.selScenario.innerHTML = '<option value="all">Todos os cenários</option>'
    + [...scenSet].map((s) => `<option value="${esc(s)}">${esc(fmtScenario(s))}</option>`).join('');
  if ([...ui.selScenario.options].some((o) => o.value === prevScenario)) ui.selScenario.value = prevScenario;
}

function getFilteredAttempts() {
  const stu = ui.selStudent.value;
  const scen = ui.selScenario.value;
  return state.attempts.filter((a) => (stu === 'all' || studentKey(a) === stu) && (scen === 'all' || a.scenario === scen));
}

function renderKpis(rows) {
  const participants = new Set(rows.map(studentKey));
  const total = rows.length;
  const approved = rows.filter((r) => Boolean(r.is_approved)).length;
  const rate = total > 0 ? Math.round((approved / total) * 100) : 0;
  const avgErrCm = total > 0
    ? rows.reduce((acc, r) => acc + Math.abs(Number(r.error_m) || 0) * 100, 0) / total
    : null;

  ui.kpiStudents.textContent = String(participants.size);
  ui.kpiAttempts.textContent = String(total);
  ui.kpiApproval.textContent = `${rate}%`;
  ui.kpiAvgErr.textContent = avgErrCm === null ? '—' : `${avgErrCm.toFixed(1)} cm`;
}

function renderPrecisionChart(rows) {
  if (state.precisionChart) { state.precisionChart.destroy(); state.precisionChart = null; }
  if (!window.Chart) return;

  const isSingle = ui.selStudent.value !== 'all';
  ui.chartPrecSub.textContent = isSingle
    ? `Curva individual de erro (cm) de ${getStudentLabel(ui.selStudent.value)}`
    : 'Erro médio da turma (cm) por tentativa sequencial';

  let labels = [];
  let values = [];
  let counts = [];

  if (isSingle) {
    labels = rows.map((_, i) => `${i + 1}ª`);
    values = rows.map((r) => Number((Math.abs(Number(r.error_m) || 0) * 100).toFixed(1)));
    counts = rows.map(() => 1);
  } else {
    const perUserIdx = new Map();
    const buckets = new Map();
    for (const r of rows) {
      const k = studentKey(r);
      const seq = (perUserIdx.get(k) || 0) + 1;
      perUserIdx.set(k, seq);
      const b = buckets.get(seq) || { sum: 0, n: 0 };
      b.sum += Math.abs(Number(r.error_m) || 0) * 100;
      b.n += 1;
      buckets.set(seq, b);
    }
    const keys = [...buckets.keys()].sort((a, b) => a - b);
    labels = keys.map((k) => `${k}ª`);
    values = keys.map((k) => Number((buckets.get(k).sum / buckets.get(k).n).toFixed(1)));
    counts = keys.map((k) => buckets.get(k).n);
  }

  state.precisionChart = new window.Chart(ui.canvasPrec, {
    type: 'line',
    data: {
      labels,
      datasets: [{
        label: isSingle ? 'Erro da tentativa (cm)' : 'Erro médio da turma (cm)',
        data: values,
        borderColor: '#2563eb',
        backgroundColor: 'rgba(37, 99, 235, 0.12)',
        borderWidth: 2.5,
        pointRadius: 4,
        pointBackgroundColor: '#2563eb',
        tension: 0.25,
        fill: true,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: { display: false },
        tooltip: {
          callbacks: {
            label: (ctx) => (isSingle
              ? `Erro: ${ctx.parsed.y} cm`
              : `Erro médio: ${ctx.parsed.y} cm (n=${counts[ctx.dataIndex] || 1})`),
          },
        },
      },
      scales: {
        x: { title: { display: true, text: 'Tentativa sequencial' }, grid: { display: false } },
        y: { beginAtZero: true, title: { display: true, text: 'Erro (cm)' } },
      },
    },
  });
}

function renderCausesChart(rows) {
  if (state.causesChart) { state.causesChart.destroy(); state.causesChart = null; }
  if (!window.Chart) return;

  const counts = new Map([['esqueceu_hi', 0], ['zenital_sem_conversao', 0], ['visada_ou_distancia', 0]]);
  for (const r of rows) {
    if (r.is_approved || r.error_diagnosis === 'aprovado') continue;
    const key = r.error_diagnosis || 'visada_ou_distancia';
    counts.set(key, (counts.get(key) || 0) + 1);
  }

  const entries = [...counts.entries()];
  state.causesChart = new window.Chart(ui.canvasCauses, {
    type: 'bar',
    data: {
      labels: entries.map(([k]) => diagInfo(k).label),
      datasets: [{
        label: 'Ocorrências',
        data: entries.map(([, v]) => v),
        backgroundColor: entries.map(([k]) => diagInfo(k).color),
        borderRadius: 7,
        maxBarThickness: 54,
      }],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: {
        x: { grid: { display: false } },
        y: { beginAtZero: true, ticks: { precision: 0 }, title: { display: true, text: 'Quantidade de erros' } },
      },
    },
  });
}

function renderTable(rows) {
  ui.tableCount.textContent = `${rows.length} registro(s) exibido(s)`;
  if (rows.length === 0) {
    ui.tableBody.innerHTML = '<tr class="res-empty-row"><td colspan="7">Nenhuma tentativa encontrada para o filtro selecionado.</td></tr>';
    return;
  }
  ui.tableBody.innerHTML = rows.slice().reverse().map((r) => {
    const errCm = Math.round(Math.abs(Number(r.error_m) || 0) * 100);
    const diag = diagInfo(r.error_diagnosis || (r.is_approved ? 'aprovado' : 'visada_ou_distancia'));
    return `<tr>
      <td>${esc(fmtDate(r.created_at))}</td>
      <td><strong>${esc(getStudentLabel(r.user_id))}</strong></td>
      <td>${esc(fmtScenario(r.scenario))}</td>
      <td class="is-num">${Number(r.attempt_number) || 1}</td>
      <td class="is-num">${errCm} cm</td>
      <td class="is-num">${Number(r.time_spent_sec) || 0} s</td>
      <td><span class="diag-pill ${diag.cls}">${esc(diag.label)}</span></td>
    </tr>`;
  }).join('');
}

function renderAll() {
  const rows = getFilteredAttempts();
  renderKpis(rows);
  renderPrecisionChart(rows);
  renderCausesChart(rows);
  renderTable(rows);
}

const csvCell = (val) => {
  const s = String(val ?? '');
  return /[",\r\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

function exportCsv() {
  const rows = getFilteredAttempts();
  const anon = ui.chkAnon.checked;
  const header = ['data_hora', 'aluno', 'cenario', 'tentativa_n', 'altura_real_m', 'altura_enviada_m', 'erro_cm', 'aprovado', 'tempo_s', 'diagnostico'];
  const lines = [header.join(',')];
  for (const r of rows) {
    lines.push([
      r.created_at || '',
      getStudentLabel(r.user_id, anon),
      r.scenario || '',
      Number(r.attempt_number) || 1,
      r.target_h ?? '',
      r.submitted_h ?? '',
      (Math.abs(Number(r.error_m) || 0) * 100).toFixed(1),
      r.is_approved ? 'sim' : 'nao',
      Number(r.time_spent_sec) || 0,
      r.error_diagnosis || (r.is_approved ? 'aprovado' : ''),
    ].map(csvCell).join(','));
  }

  const blob = new Blob([`\uFEFF${lines.join('\r\n')}`], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `topolab_pesquisa_${new Date().toISOString().slice(0, 10)}${anon ? '_anon' : ''}.csv`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

async function refreshData() {
  ui.btnRefresh.disabled = true;
  ui.btnRefresh.textContent = 'Carregando...';
  ui.alert.hidden = true;

  const res = await fetchAllResearchData();
  ui.btnRefresh.disabled = false;
  ui.btnRefresh.textContent = '↻ Atualizar Dados';

  if (!res.ok) {
    ui.alert.textContent = res.error || 'Erro ao carregar dados do Supabase.';
    ui.alert.hidden = false;
    return;
  }

  state.profiles = res.profiles;
  state.attempts = res.attempts;
  buildLookupMaps();
  populateFilters();
  renderAll();
  ui.lastSync.textContent = `Atualizado às ${new Date().toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}`;
}

function showRestricted() {
  ui.dashboard.hidden = true;
  ui.gate.hidden = false;
  ui.gateIcon.textContent = '🔒';
  ui.gateTitle.textContent = 'Acesso restrito ao pesquisador/professor';
  ui.gateDesc.textContent = 'Esta página é exclusiva para contas com permissão de administrador (ADM) acompanharem os dados acadêmicos.';
  ui.gateActions.hidden = false;
}

function handleAccess(profile) {
  if (isAdminProfile(profile)) {
    ui.gate.hidden = true;
    ui.dashboard.hidden = false;
    if (!state.loadedOnce) { state.loadedOnce = true; refreshData(); }
  } else {
    state.loadedOnce = false;
    showRestricted();
  }
}

ui.selStudent.addEventListener('change', renderAll);
ui.selScenario.addEventListener('change', renderAll);
ui.chkAnon.addEventListener('change', () => { populateFilters(); renderAll(); });
ui.btnRefresh.addEventListener('click', refreshData);
ui.btnCsv.addEventListener('click', exportCsv);
ui.btnGateLogin.addEventListener('click', () => openAuthModal('account'));

initAuthUi({ mountEl: ui.authSlot, theme: 'light', onProfileSync: handleAccess });
getCurrentProfile().then(handleAccess);
