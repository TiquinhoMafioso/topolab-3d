import { getClient, getCurrentProfile, isAdminSession } from './supabaseClient.js';

/**
 * PhaseLocks — Controle administrativo para bloquear/liberar temporariamente
 * as Fases 02 e 03 para alunos, persistido na tabela `app_settings` do Supabase
 * (com espelho em localStorage como fallback).
 */

const STORAGE_KEY = 'topolab_phase_locks_v1';
const SETTING_ROW_KEY = 'phase_locks';

const DEFAULT_LOCKS = { fase2: false, fase3: false };

export function getCachedPhaseLocks() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_LOCKS };
    const parsed = JSON.parse(raw);
    return {
      fase2: Boolean(parsed?.fase2),
      fase3: Boolean(parsed?.fase3),
    };
  } catch {
    return { ...DEFAULT_LOCKS };
  }
}

function saveLocalLocks(locks) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      fase2: Boolean(locks.fase2),
      fase3: Boolean(locks.fase3),
    }));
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
    const synced = {
      fase2: Boolean(data.value.fase2),
      fase3: Boolean(data.value.fase3),
    };
    saveLocalLocks(synced);
    return synced;
  } catch {
    return local;
  }
}

export async function setPhaseLock(phaseId, locked) {
  if (phaseId !== 'fase2' && phaseId !== 'fase3') {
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
