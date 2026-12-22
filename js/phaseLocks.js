import { getClient, getCurrentProfile, isAdminSession } from './supabaseClient.js';

/**
 * PhaseLocks — Controle administrativo para bloquear/liberar temporariamente
 * as Fases 02 (Altimetria), 03 (Planimetria) e 04 (Planialtimetria) para alunos,
 * persistido na tabela `app_settings` do Supabase (espelho em localStorage).
 * Mantém compatibilidade com chaves legadas (`fase2` = Planimetria, `fase3` = Planialtimetria).
 */

const STORAGE_KEY = 'topolab_phase_locks_v1';
const SETTING_ROW_KEY = 'phase_locks';

const LOCKABLE_PHASES = ['fase1', 'altimetria', 'fase2', 'fase3'];
const DEFAULT_LOCKS = { fase1: false, altimetria: false, fase2: false, fase3: false };

function normalizeLocks(raw) {
  return {
    fase1: Boolean(raw?.fase1),
    altimetria: Boolean(raw?.altimetria),
    fase2: Boolean(raw?.fase2),
    fase3: Boolean(raw?.fase3),
  };
}

export function getCachedPhaseLocks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LOCKS };
    return normalizeLocks(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_LOCKS };
  }
}

function saveLocalLocks(locks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(normalizeLocks(locks)));
  } catch { /* modo privado */ }
}

export async function fetchPhaseLocks() {
  const local = getCachedPhaseLocks();
  const sb = getClient();
  if (!sb) return local;
  try {
    const { data, error } = await sb
      .from('app_settings')
      .select('value')
      .eq('key', SETTING_ROW_KEY)
      .maybeSingle();

    if (error || !data?.value) return local;
    const synced = normalizeLocks(data.value);
    saveLocalLocks(synced);
    return synced;
  } catch {
    return local;
  }
}

export async function setPhaseLock(phaseId, locked) {
  if (!LOCKABLE_PHASES.includes(phaseId)) {
    return { ok: false, locks: getCachedPhaseLocks() };
  }
  const current = await fetchPhaseLocks();
  const next = { ...current, [phaseId]: Boolean(locked) };
  saveLocalLocks(next);

  const sb = getClient();
  if (!sb || !isAdminSession()) {
    return { ok: true, locks: next, cloudSaved: false };
  }
  try {
    const { error } = await sb
      .from('app_settings')
      .upsert(
        { key: SETTING_ROW_KEY, value: next, updated_at: new Date().toISOString() },
        { onConflict: 'key' }
      );
    if (error) return { ok: true, locks: next, cloudSaved: false, error: error.message };
    return { ok: true, locks: next, cloudSaved: true };
  } catch (err) {
    return { ok: true, locks: next, cloudSaved: false, error: String(err?.message || err) };
  }
}

/**
 * Guarda de rota direta: impede alunos comuns de abrir uma fase bloqueada pela URL,
 * mantendo acesso livre para contas ADM (`is_admin === true`).
 */
export async function enforcePhaseAccess(phaseId) {
  if (isAdminSession()) return true;
  const [profile, locks] = await Promise.all([getCurrentProfile(), fetchPhaseLocks()]);
  if (profile?.is_admin) return true;
  if (locks[phaseId]) {
    window.location.replace(`index.html?locked=${phaseId}`);
    return false;
  }
  return true;
}
