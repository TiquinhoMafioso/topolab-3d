import {
  F1_EXERCISES_BASE,
  UNLOCK_BASE,
  setActiveUserScope,
  readScopedJson,
  writeScopedJson,
  readScopedNumber,
  writeScopedNumber,
} from './userStorage.js';

/**
 * SupabaseClient — Autenticação simples por usuário+senha (sem e-mail real),
 * sincronização em nuvem isolada por perfil (profiles), Ranking da Turma e
 * registro silencioso de tentativas para pesquisa acadêmica (student_attempts).
 */

const SUPABASE_URL = 'https://fwrrtpzwixijyocjnlgd.supabase.co';
const SUPABASE_ANON_KEY = 'sb_publishable_2L5eAsPlqRLcqi55vG71Yg_zx0xUpCy';
const ADM_SESSION_KEY = 'topolab_adm_session_v1';

let clientInstance = null;
let cachedProfile = null;

export function getClient() {
  if (clientInstance) return clientInstance;
  const lib = window.supabase;
  if (!lib || typeof lib.createClient !== 'function') return null;
  clientInstance = lib.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false },
  });
  return clientInstance;
}

export function normalizeUsername(raw) {
  return String(raw || '').trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '').replace(/[^a-z0-9._-]/g, '');
}
const toInternalEmail = (username) => `${normalizeUsername(username)}@topolab.app`;

function emitAuthChange(profile) {
  cachedProfile = profile || null;
  setActiveUserScope(cachedProfile?.id || null);
  try {
    if (cachedProfile?.is_admin) sessionStorage.setItem(ADM_SESSION_KEY, '1');
    else sessionStorage.removeItem(ADM_SESSION_KEY);
  } catch { /* modo privado */ }
  window.dispatchEvent(new CustomEvent('topolab:auth-change', { detail: cachedProfile }));
}

export function isAdminProfile(profile = cachedProfile) { return Boolean(profile?.is_admin); }
export function isAdminSession() {
  if (cachedProfile) return Boolean(cachedProfile.is_admin);
  try { return sessionStorage.getItem(ADM_SESSION_KEY) === '1'; } catch { return false; }
}

export function getCachedProfile() {
  return cachedProfile;
}

export function onAuthChange(cb) {
  const handler = (e) => cb(e.detail);
  window.addEventListener('topolab:auth-change', handler);
  return () => window.removeEventListener('topolab:auth-change', handler);
}

function readLocalUnlockedLevel(uid = null) {
  let lvl = readScopedNumber(UNLOCK_BASE, uid);
  const ex = readScopedJson(F1_EXERCISES_BASE, { solved: 0 }, uid);
  if ((Number(ex.solved) || 0) >= 10) lvl = Math.max(lvl, 1);
  return lvl;
}

function applyProfileToScopedStorage(profile) {
  if (!profile?.id || profile.is_admin) return 0;
  const uid = profile.id;
  const cloudLvl = Number(profile.unlocked_level) || 0;
  const target = Math.max(readLocalUnlockedLevel(uid), cloudLvl);
  writeScopedNumber(UNLOCK_BASE, target, uid);
  const ex = readScopedJson(F1_EXERCISES_BASE, { score: 0, streak: 0, bestStreak: 0, solved: 0 }, uid);
  if (target >= 1 && (Number(ex.solved) || 0) < 10) ex.solved = 10;
  // Mantém a pontuação da conta fiel ao perfil na nuvem (sem empilhar de outros perfis)
  ex.score = Math.max(0, Number(profile.score) || 0);
  writeScopedJson(F1_EXERCISES_BASE, ex, uid);
  return target;
}

function applyUnlockedLevelLocally(level, uid = null) {
  const target = Math.max(readLocalUnlockedLevel(uid), Number(level) || 0);
  writeScopedNumber(UNLOCK_BASE, target, uid);
  if (target >= 1) {
    const ex = readScopedJson(F1_EXERCISES_BASE, { score: 0, streak: 0, bestStreak: 0, solved: 0 }, uid);
    if ((Number(ex.solved) || 0) < 10) {
      ex.solved = 10;
      writeScopedJson(F1_EXERCISES_BASE, ex, uid);
    }
  }
  return target;
}

function friendlyError(err) {
  const msg = String(err?.message || err || '').toLowerCase();
  if (msg.includes('invalid login') || msg.includes('invalid credentials')) return 'Usuário ou senha incorretos.';
  if (msg.includes('already registered') || msg.includes('already exists') || msg.includes('duplicate')) return 'Este nome de usuário já está em uso. Tente outro ou faça login.';
  if (msg.includes('password') && msg.includes('6')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (msg.includes('rate limit') || msg.includes('too many')) return 'Muitas tentativas seguidas. Aguarde alguns instantes e tente novamente.';
  if (msg.includes('email not confirmed')) return 'Confirmação de e-mail pendente nas configurações do projeto Supabase.';
  return err?.message || 'Não foi possível conectar ao servidor. Tente novamente.';
}

async function ensureProfileRow(sb, user, fallbackUsername = '', fallbackDisplayName = '') {
  const { data: existing, error: fetchErr } = await sb
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (existing && !fetchErr) return existing;

  const meta = user.user_metadata || {};
  const cleanUser = normalizeUsername(fallbackUsername || meta.username || (user.email || '').split('@')[0] || 'aluno');
  const displayName = String(fallbackDisplayName || meta.display_name || cleanUser).trim().slice(0, 48);

  const initialRow = {
    id: user.id,
    username: cleanUser,
    display_name: displayName || cleanUser,
    unlocked_level: 0,
    completed_count: 0,
    best_error_cm: null,
    avg_error_cm: null,
    score: 0,
  };

  const { data: inserted, error: upsertErr } = await sb
    .from('profiles')
    .upsert(initialRow, { onConflict: 'id' })
    .select('*')
    .single();

  if (upsertErr) return initialRow;
  return inserted || initialRow;
}

export async function signUpUser(username, displayName, password) {
  const sb = getClient();
  if (!sb) return { ok: false, error: 'SDK do Supabase indisponível (verifique a conexão).' };

  const clean = normalizeUsername(username);
  const cleanName = String(displayName || '').trim().slice(0, 48);
  if (clean.length < 3) return { ok: false, error: 'O usuário precisa ter ao menos 3 caracteres (letras/números).' };
  if (cleanName.length < 2) return { ok: false, error: 'Informe um Nome de Exibição para o ranking.' };
  if (String(password || '').length < 6) return { ok: false, error: 'A senha deve ter no mínimo 6 caracteres.' };

  try {
    const email = toInternalEmail(clean);
    const { data, error } = await sb.auth.signUp({
      email,
      password,
      options: { data: { username: clean, display_name: cleanName } },
    });
    if (error) return { ok: false, error: friendlyError(error) };
    if (!data?.user) return { ok: false, error: 'Não foi possível concluir o cadastro.' };

    const profile = await ensureProfileRow(sb, data.user, clean, cleanName);
    applyProfileToScopedStorage(profile);
    emitAuthChange(profile);
    return { ok: true, profile };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function signInUser(username, password) {
  const sb = getClient();
  if (!sb) return { ok: false, error: 'SDK do Supabase indisponível (verifique a conexão).' };

  const clean = normalizeUsername(username);
  if (clean.length < 3) return { ok: false, error: 'Informe um usuário válido.' };
  if (!password) return { ok: false, error: 'Informe sua senha.' };

  try {
    const email = toInternalEmail(clean);
    const { data, error } = await sb.auth.signInWithPassword({ email, password });
    if (error) return { ok: false, error: friendlyError(error) };
    if (!data?.user) return { ok: false, error: 'Falha ao iniciar sessão.' };

    const profile = await getCurrentProfile();
    return { ok: true, profile };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function signOutUser() {
  const sb = getClient();
  try {
    if (sb) await sb.auth.signOut();
  } catch { /* silencioso */ }
  emitAuthChange(null);
  return { ok: true };
}

export async function getCurrentProfile() {
  const sb = getClient();
  if (!sb) {
    emitAuthChange(null);
    return null;
  }
  try {
    const { data: sessionData } = await sb.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) {
      emitAuthChange(null);
      return null;
    }

    let profile = await ensureProfileRow(sb, user);
    if (profile.is_admin) { emitAuthChange(profile); return profile; }
    const localLvl = readLocalUnlockedLevel(user.id);
    const cloudLvl = Number(profile.unlocked_level) || 0;
    const mergedLvl = Math.max(localLvl, cloudLvl);

    if (mergedLvl > cloudLvl) {
      const { data: updated } = await sb
        .from('profiles')
        .update({ unlocked_level: mergedLvl })
        .eq('id', user.id)
        .select('*')
        .single();
      if (updated) profile = updated;
      else profile.unlocked_level = mergedLvl;
    }

    applyProfileToScopedStorage(profile);
    emitAuthChange(profile);
    return profile;
  } catch {
    return cachedProfile;
  }
}

export async function syncLocalUnlockToCloud(unlockedLevel = 1) {
  if (isAdminSession()) return;
  const merged = applyUnlockedLevelLocally(unlockedLevel);
  const sb = getClient();
  if (!sb) return;
  try {
    const { data: sessionData } = await sb.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) return;
    const current = cachedProfile || (await ensureProfileRow(sb, user));
    if (merged > (Number(current.unlocked_level) || 0)) {
      const { data: updated } = await sb
        .from('profiles')
        .update({ unlocked_level: merged })
        .eq('id', user.id)
        .select('*')
        .single();
      if (updated) emitAuthChange(updated);
    }
  } catch { /* silencioso */ }
}

export async function saveProgressAndScore({ unlockedLevel = 1, errorMeters = null } = {}) {
  if (isAdminSession()) return { ok: true, skippedAdmin: true };
  const mergedLocal = applyUnlockedLevelLocally(unlockedLevel);
  const sb = getClient();
  if (!sb) return { ok: false, guest: true };

  try {
    const { data: sessionData } = await sb.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) return { ok: false, guest: true };

    const cur = await ensureProfileRow(sb, user);
    if (cur.is_admin) return { ok: true, skippedAdmin: true, profile: cur };
    const prevCount = Number(cur.completed_count) || 0;
    const prevScore = Number(cur.score) || 0;
    const prevBest = cur.best_error_cm === null || cur.best_error_cm === undefined ? null : Number(cur.best_error_cm);
    const prevAvg = Number(cur.avg_error_cm) || 0;

    const patch = {
      unlocked_level: Math.max(Number(cur.unlocked_level) || 0, mergedLocal),
    };

    if (typeof errorMeters === 'number' && Number.isFinite(errorMeters)) {
      const errCm = Math.max(0, Math.round(Math.abs(errorMeters) * 100));
      const newCount = prevCount + 1;
      const earnedPts = errorMeters <= 0.05 ? 150 : errorMeters <= 0.15 ? 110 : 80;
      patch.completed_count = newCount;
      patch.best_error_cm = prevBest === null ? errCm : Math.min(prevBest, errCm);
      patch.avg_error_cm = Math.round(((prevAvg * prevCount) + errCm) / newCount);
      patch.score = prevScore + earnedPts;
    }

    const { data: updated, error } = await sb
      .from('profiles')
      .update(patch)
      .eq('id', user.id)
      .select('*')
      .single();

    if (error) return { ok: false, error: friendlyError(error) };
    if (updated) {
      applyProfileToScopedStorage(updated);
      emitAuthChange(updated);
    }
    return { ok: true, profile: updated };
  } catch (err) {
    return { ok: false, error: friendlyError(err) };
  }
}

export async function logResearchAttempt({
  scenario, attemptNumber, targetH, submittedH, errorM, isApproved, errorDiagnosis, timeSpentSec,
} = {}) {
  if (isAdminSession()) return { ok: true, skippedAdmin: true };
  const sb = getClient();
  if (!sb) return { ok: false };
  try {
    const { data: sessionData } = await sb.auth.getSession();
    const userId = sessionData?.session?.user?.id || null;
    const payload = {
      user_id: userId,
      scenario: String(scenario || 'flat'),
      attempt_number: Math.max(1, Math.round(Number(attemptNumber) || 1)),
      target_h: Number(Number(targetH || 0).toFixed(3)),
      submitted_h: Number(Number(submittedH || 0).toFixed(3)),
      error_m: Number(Math.abs(Number(errorM || 0)).toFixed(3)),
      is_approved: Boolean(isApproved),
      error_diagnosis: String(errorDiagnosis || (isApproved ? 'aprovado' : 'visada_ou_distancia')),
      time_spent_sec: Math.max(0, Math.round(Number(timeSpentSec) || 0)),
    };
    const { error } = await sb.from('student_attempts').insert(payload);
    return { ok: !error };
  } catch {
    return { ok: false };
  }
}

export async function fetchLeaderboard(limit = 20) {
  const sb = getClient();
  if (!sb) return { ok: false, rows: [], error: 'Sem conexão com o servidor.' };
  try {
    const { data, error } = await sb.from('profiles').select('*').order('score', { ascending: false }).limit(limit + 25);
    if (error) return { ok: false, rows: [], error: friendlyError(error) };
    const rows = (Array.isArray(data) ? data : []).filter((r) => !r.is_admin)
      .sort((a, b) => (Number(b.score) || 0) - (Number(a.score) || 0) || (Number(b.best_streak) || 0) - (Number(a.best_streak) || 0) || ((a.best_error_cm ?? 1e9) - (b.best_error_cm ?? 1e9)))
      .slice(0, limit);
    return { ok: true, rows };
  } catch (err) { return { ok: false, rows: [], error: friendlyError(err) }; }
}

export async function fetchAllResearchData() {
  const sb = getClient();
  if (!sb) return { ok: false, profiles: [], attempts: [], error: 'SDK do Supabase indisponível.' };
  try {
    const profile = await getCurrentProfile();
    if (!profile || !profile.is_admin) {
      return { ok: false, profiles: [], attempts: [], error: 'Acesso restrito ao pesquisador/professor (ADM).' };
    }
    const [profRes, attRes] = await Promise.all([
      sb.from('profiles').select('*').order('display_name', { ascending: true }),
      sb.from('student_attempts').select('*').order('created_at', { ascending: true }),
    ]);
    if (profRes.error) return { ok: false, profiles: [], attempts: [], error: friendlyError(profRes.error) };
    if (attRes.error) return { ok: false, profiles: [], attempts: [], error: friendlyError(attRes.error) };
    return { ok: true, profiles: profRes.data || [], attempts: attRes.data || [] };
  } catch (err) { return { ok: false, profiles: [], attempts: [], error: friendlyError(err) }; }
}

/** Soma pontos de exercícios/revisão ao placar e sincroniza best_streak sem alterar completed_count. */
export async function addBonusScore(points, bestStreak = null) {
  const pts = Math.max(0, Math.round(Number(points) || 0));
  const candStreak = Math.max(readScopedNumber('topolab_best_streak_v1'), Math.floor(Number(bestStreak) || 0));
  if (candStreak > 0) writeScopedNumber('topolab_best_streak_v1', candStreak);
  if ((pts <= 0 && candStreak <= 0) || isAdminSession()) return { ok: false };
  const sb = getClient();
  if (!sb) return { ok: false };
  try {
    const { data: sessionData } = await sb.auth.getSession();
    const user = sessionData?.session?.user;
    if (!user) return { ok: false };
    const cur = await ensureProfileRow(sb, user);
    if (cur.is_admin) return { ok: true, skippedAdmin: true };
    const patch = { score: (Number(cur.score) || 0) + pts };
    if (candStreak > (Number(cur.best_streak) || 0)) patch.best_streak = candStreak;
    let { data: updated, error } = await sb.from('profiles').update(patch).eq('id', user.id).select('*').single();
    if (error && patch.best_streak !== undefined) {
      ({ data: updated } = await sb.from('profiles').update({ score: patch.score }).eq('id', user.id).select('*').single());
    }
    if (updated) { applyProfileToScopedStorage(updated); emitAuthChange(updated); }
    return { ok: true, profile: updated };
  } catch { return { ok: false }; }
}
