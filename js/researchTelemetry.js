import { getClient, getCachedProfile, getCurrentProfile, isAdminSession } from './supabaseClient.js';

/**
 * ResearchTelemetry — Telemetria pedagógica unificada (Fases 01 e 02).
 * Salva sempre primeiro no `localStorage` (`topolab_exercise_attempts_v1`), sincroniza
 * com a tabela `exercise_attempts` no Supabase usando a sessão real autenticada,
 * reporta erros reais via `console.warn` e mescla dados sem duplicar.
 */

const LOCAL_KEY = 'topolab_exercise_attempts_v1';
const LEGACY_KEY = 'topolab_telemetry_v1';
const MAX_LOCAL = 1200;

export const CATEGORY_LABELS = {
  trig_abaixo: 'Trig. Abaixo (Z₁,Z₂ < 90°)', trig_medio: 'Trig. Intermediário / Plano', trig_acima: 'Trig. Acima (Z₁,Z₂ > 90°)',
  farol_cota: 'Farol — Cota da Base', farol_altura: 'Farol — Altura (2 Triângulos)', farol_completo: 'Farol — Cota & Altura',
  nivelamento_simples: 'Nivelamento Simples', nivelamento_composto: 'Nivelamento Composto',
  taqueometria_cota_aclive: 'Taqueo. Cota (Aclive)', taqueometria_cota_horizontal: 'Taqueo. Cota (Z = 90°)',
  taqueometria_cota_declive: 'Taqueo. Cota (Declive)', taqueometria_inclinada: 'Taqueometria Inclinada',
  sobe_desce: 'Sobe ou Desce? (Ré/Vante)', fios_mira: 'Ocular — Fios da Mira', mira_visual: 'Leitura Visual na Mira',
  dist_rapida: 'Distância Rápida (K=100)', declividade: 'Declividade (i%)',
};

export const CATEGORY_ROUTES = {
  trig_abaixo: 'fase1-exercicios.html', trig_medio: 'fase1-exercicios.html', trig_acima: 'fase1-exercicios.html',
  farol_cota: 'altimetria-exercicios.html', farol_altura: 'altimetria-exercicios.html', farol_completo: 'altimetria-exercicios.html',
  nivelamento_simples: 'altimetria-exercicios.html', nivelamento_composto: 'altimetria-exercicios.html',
  taqueometria_cota_aclive: 'altimetria-revisao.html', taqueometria_cota_horizontal: 'altimetria-revisao.html',
  taqueometria_cota_declive: 'altimetria-revisao.html', taqueometria_inclinada: 'altimetria-revisao.html',
  sobe_desce: 'altimetria-revisao.html', fios_mira: 'altimetria-revisao.html', mira_visual: 'altimetria-revisao.html',
  dist_rapida: 'altimetria-revisao.html', declividade: 'altimetria-revisao.html',
};

export const ERROR_LABELS = {
  esqueceu_hi: { label: 'Esqueceu altura do aparelho (hᵢ)', tip: 'Sempre some hᵢ na estação antes de aplicar o desnível: Cota A + hᵢ ± Δh.' },
  esqueceu_fm: { label: 'Esqueceu/inverteu Fio Médio (FM)', tip: 'Na mira falante, subtraia sempre o Fio Médio no final: Cota A + hᵢ ± Δh − FM.' },
  sinal_dh_invertido: { label: 'Sinal de Δh invertido (+/−)', tip: 'Com Z < 90° a visada sobe (+Δh); com Z > 90° ela desce (−Δh).' },
  esqueceu_sen2: { label: 'Esqueceu sen²(Z) em Dₕ', tip: 'Em terreno inclinado, use Dₕ = 100 · (FS − FI) · sen²(Z) com a calculadora em DEG.' },
  inverteu_re_vante: { label: 'Inverteu Ré − Vante', tip: 'O desnível no nivelamento é sempre Ré − Vante (leitura maior = terreno mais baixo).' },
  combinacao_triangulos: { label: 'Soma/subtração dos 2 triângulos', tip: 'Em Z₁ < 90° e Z₂ > 90°, some h₁ + h₂; quando ambos estão do mesmo lado, subtraia.' },
  erro_calculo_geral: { label: 'Erro de cálculo / leitura', tip: 'Confira o modo DEG na TopoCalc FX e revise cada parcela no Bloco de Notas.' },
};

export function classifyErrorCode(diagText = '') {
  const s = String(diagText || '').toLowerCase();
  if (/altura do aparelho|hᵢ|h_i/.test(s)) return 'esqueceu_hi';
  if (/fio médio|\bfm\b/.test(s)) return 'esqueceu_fm';
  if (/sinal de δh|sinal de Δh|negativo|aclive|declive/.test(s)) return 'sinal_dh_invertido';
  if (/sen²|sen\(|cos²|constante estadimétrica/.test(s)) return 'esqueceu_sen2';
  if (/vante − ré|ré − vante|menor a leitura/.test(s)) return 'inverteu_re_vante';
  if (/subtraiu|somou os 2 triângulos|em h, você/.test(s)) return 'combinacao_triangulos';
  return 'erro_calculo_geral';
}

export function mapRawCategory(phase, rawType) {
  if (phase === 'fase1') {
    if (rawType === 'below_building' || rawType === 'level_with_base') return 'trig_abaixo';
    if (rawType === 'above_building' || rawType === 'level_with_top') return 'trig_acima';
    return 'trig_medio';
  }
  const map = {
    tacheo_cota_up: 'taqueometria_cota_aclive', tacheo_cota_flat: 'taqueometria_cota_horizontal',
    tacheo_cota_down: 'taqueometria_cota_declive', tacheo_inclined: 'taqueometria_inclinada',
    slope_direction: 'sobe_desce', stadia_check: 'fios_mira', mira_reading: 'mira_visual',
    stadia_dist: 'dist_rapida', grade_percent: 'declividade',
  };
  return map[rawType] || rawType || 'geral';
}

function readLocalEvents() {
  try {
    const cur = JSON.parse(localStorage.getItem(LOCAL_KEY) || '[]');
    const leg = JSON.parse(localStorage.getItem(LEGACY_KEY) || '[]');
    return mergeUniqueRows(Array.isArray(cur) ? cur : [], Array.isArray(leg) ? leg : []);
  } catch { return []; }
}

function appendLocalEvent(row) {
  try {
    const arr = readLocalEvents();
    arr.push(row);
    if (arr.length > MAX_LOCAL) arr.splice(0, arr.length - MAX_LOCAL);
    localStorage.setItem(LOCAL_KEY, JSON.stringify(arr));
  } catch { /* modo privado */ }
}

function rowSig(r) {
  const sec = String(r.created_at || '').slice(0, 19);
  return `${r.user_id || r.username}|${r.category}|${r.event_type}|${r.attempt_number}|${r.duration_ms}|${sec}`;
}

function mergeUniqueRows(primary, secondary) {
  const seen = new Set();
  const out = [];
  for (const r of [...primary, ...secondary]) {
    if (!r || typeof r !== 'object') continue;
    const key = rowSig(r);
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(r);
  }
  return out;
}

export async function logExerciseEvent(evt) {
  const sb = getClient();
  let prof = getCachedProfile();
  if (!prof && sb) {
    try { prof = await getCurrentProfile(); } catch { /* segue offline */ }
  }
  let userId = prof?.id || null;
  if (!userId && sb) {
    try { const { data } = await sb.auth.getSession(); userId = data?.session?.user?.id || null; } catch { /* convidado */ }
  }

  const row = {
    user_id: userId,
    username: prof?.username || (userId ? 'aluno' : 'convidado'),
    is_admin: Boolean(prof?.is_admin) || isAdminSession() === true,
    phase: evt.phase === 'fase1' ? 'fase1' : 'fase2',
    mode: evt.mode === 'revisao' ? 'revisao' : 'exercicios',
    category: String(evt.category || 'geral'),
    event_type: evt.event_type === 'skip' ? 'skip' : 'attempt',
    is_correct: Boolean(evt.is_correct),
    attempt_number: Math.max(1, Number(evt.attempt_number) || 1),
    error_code: evt.is_correct || evt.event_type === 'skip' ? null : (evt.error_code || 'erro_calculo_geral'),
    used_3d: Boolean(evt.used_3d),
    time_3d_ms: Math.max(0, Math.round(Number(evt.time_3d_ms) || 0)),
    used_mira_lens: Boolean(evt.used_mira_lens),
    help_level: ['none', 'hint', 'steps'].includes(evt.help_level) ? evt.help_level : 'none',
    was_boomerang: Boolean(evt.was_boomerang),
    was_review_queue: Boolean(evt.was_review_queue),
    duration_ms: Math.max(0, Math.round(Number(evt.duration_ms) || 0)),
    created_at: new Date().toISOString(),
  };

  // Salva sempre primeiro localmente (com flag opcional de aba dupla) antes de enviar ao Supabase
  appendLocalEvent({ ...row, consulted_lab_tab: Boolean(evt.consulted_lab_tab) });

  if (!sb || !row.user_id) return;
  try {
    const { error } = await sb.from('exercise_attempts').insert(row);
    if (error) console.warn('[Telemetria] Erro ao inserir no Supabase:', error.code || '', error.message);
  } catch (err) {
    console.warn('[Telemetria] Falha de rede ao inserir no Supabase:', err?.message || err);
  }
}

export function createAttemptTracker({ phase, mode, stageEl }) {
  let startTs = performance.now(), attemptNum = 0, cat = 'geral', helpLevel = 'none';
  let used3d = false, open3dTs = 0, time3d = 0, usedMira = false, wasBoom = false, wasRev = false;

  stageEl?.addEventListener('click', (e) => {
    if (e.target.closest('.croqui-3d-toggle')) {
      used3d = true;
      if (open3dTs) { time3d += performance.now() - open3dTs; open3dTs = 0; }
      else open3dTs = performance.now();
    }
    if (e.target.closest('.c3d-mira-btn')) usedMira = true;
  });

  const flush3d = () => { if (open3dTs) { time3d += performance.now() - open3dTs; open3dTs = 0; } return time3d; };
  return {
    start(rawType, { wasBoomerang = false, wasReview = false } = {}) {
      startTs = performance.now(); attemptNum = 0; cat = mapRawCategory(phase, rawType);
      helpLevel = 'none'; used3d = false; open3dTs = 0; time3d = 0; usedMira = false;
      wasBoom = Boolean(wasBoomerang); wasRev = Boolean(wasReview);
    },
    markHelp(level) { if (level === 'steps' || helpLevel === 'none') helpLevel = level; },
    logAttempt(isCorrect, diagText = '', opts = {}) {
      attemptNum += 1;
      logExerciseEvent({
        phase, mode, category: cat, event_type: 'attempt', is_correct: isCorrect, attempt_number: attemptNum,
        error_code: isCorrect ? null : classifyErrorCode(diagText),
        used_3d: used3d, time_3d_ms: flush3d(), used_mira_lens: usedMira,
        help_level: helpLevel, was_boomerang: wasBoom, was_review_queue: wasRev,
        consulted_lab_tab: Boolean(opts?.consultedLabTab),
        duration_ms: performance.now() - startTs,
      });
    },
    logSkip() {
      logExerciseEvent({
        phase, mode, category: cat, event_type: 'skip', is_correct: false, attempt_number: Math.max(1, attemptNum),
        used_3d: used3d, time_3d_ms: flush3d(), used_mira_lens: usedMira,
        help_level: helpLevel, was_boomerang: wasBoom, was_review_queue: wasRev,
        duration_ms: performance.now() - startTs,
      });
    },
  };
}

export async function fetchStudentEvents() {
  const sb = getClient();
  const prof = getCachedProfile() || (sb ? await getCurrentProfile().catch(() => null) : null);
  const local = readLocalEvents().filter((r) => (prof?.id ? (r.user_id === prof.id || r.username === prof.username) : r.username === 'convidado'));
  if (!sb || !prof?.id) return { source: 'local', rows: local, errorMsg: null };
  try {
    const { data, error } = await sb.from('exercise_attempts').select('*').eq('user_id', prof.id).order('created_at', { ascending: false }).limit(800);
    if (error) {
      console.warn('[Telemetria] Erro ao ler resumo do aluno:', error.code || '', error.message);
      return { source: 'error', rows: local, errorMsg: `${error.code || ''} ${error.message}`.trim() };
    }
    return { source: 'supabase', rows: mergeUniqueRows(data || [], local), errorMsg: null };
  } catch (err) {
    console.warn('[Telemetria] Falha ao ler resumo:', err?.message || err);
    return { source: 'error', rows: local, errorMsg: String(err?.message || err) };
  }
}

export async function fetchClassEvents() {
  const local = readLocalEvents();
  const sb = getClient();
  if (!sb) return { source: 'local', rows: local, errorMsg: null };
  try {
    const { data, error } = await sb.from('exercise_attempts').select('*').order('created_at', { ascending: false }).limit(4000);
    if (error) {
      console.warn('[Telemetria] Erro ao ler dados da turma:', error.code || '', error.message);
      return { source: 'error', rows: local, errorMsg: `${error.code || ''} ${error.message}`.trim() };
    }
    return { source: 'supabase', rows: mergeUniqueRows(data || [], local), errorMsg: null };
  } catch (err) {
    console.warn('[Telemetria] Falha ao ler dados da turma:', err?.message || err);
    return { source: 'error', rows: local, errorMsg: String(err?.message || err) };
  }
}

export function aggregateEvents(rows) {
  const attempts = rows.filter((r) => r.event_type === 'attempt');
  const skips = rows.filter((r) => r.event_type === 'skip');
  const firstTries = attempts.filter((r) => (r.attempt_number || 1) === 1);
  const firstHits = firstTries.filter((r) => r.is_correct).length;
  const totalHits = attempts.filter((r) => r.is_correct).length;
  const autoHits = attempts.filter((r) => r.is_correct && r.help_level !== 'steps').length;
  const pct = (a, b) => (b > 0 ? Math.round((a / b) * 100) : 0);

  const byCat = {}, byErr = {};
  for (const r of attempts) {
    const c = byCat[r.category] || (byCat[r.category] = { category: r.category, total: 0, hits: 0, skips: 0 });
    c.total += 1; if (r.is_correct) c.hits += 1;
    if (!r.is_correct && r.error_code) byErr[r.error_code] = (byErr[r.error_code] || 0) + 1;
  }
  for (const r of skips) {
    const c = byCat[r.category] || (byCat[r.category] = { category: r.category, total: 0, hits: 0, skips: 0 });
    c.skips += 1;
  }
  const categories = Object.values(byCat).map((c) => ({ ...c, rate: pct(c.hits, c.total), label: CATEGORY_LABELS[c.category] || c.category }));
  const totalErrs = Object.values(byErr).reduce((a, b) => a + b, 0);
  const errors = Object.entries(byErr).map(([code, count]) => ({ code, count, pct: pct(count, totalErrs), ...(ERROR_LABELS[code] || ERROR_LABELS.erro_calculo_geral) })).sort((a, b) => b.count - a.count);

  const with3d = attempts.filter((r) => r.used_3d), no3d = attempts.filter((r) => !r.used_3d);
  const boom = attempts.filter((r) => r.was_boomerang), rev = attempts.filter((r) => r.was_review_queue);
  const helpNone = attempts.filter((r) => r.help_level === 'none').length;
  const helpHint = attempts.filter((r) => r.help_level === 'hint').length;
  const helpSteps = attempts.filter((r) => r.help_level === 'steps').length;
  const users = new Set(rows.map((r) => r.user_id || r.username)).size;

  return {
    users, totalAttempts: attempts.length, totalHits, totalSkips: skips.length,
    firstTryPct: pct(firstHits, firstTries.length), autonomyPct: pct(autoHits, totalHits),
    used3dPct: pct(with3d.length, attempts.length),
    with3d: { n: with3d.length, rate: pct(with3d.filter((r) => r.is_correct).length, with3d.length) },
    no3d: { n: no3d.length, rate: pct(no3d.filter((r) => r.is_correct).length, no3d.length) },
    helpLadder: { none: pct(helpNone, attempts.length), hint: pct(helpHint, attempts.length), steps: pct(helpSteps, attempts.length) },
    boomerang: { n: boom.length, rate: pct(boom.filter((r) => r.is_correct).length, boom.length) },
    reviewQueue: { n: rev.length, rate: pct(rev.filter((r) => r.is_correct).length, rev.length) },
    categories, errors,
  };
}
