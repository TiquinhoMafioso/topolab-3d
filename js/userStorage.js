/**
 * UserStorage — Isolamento de progresso, pontuações e desbloqueios por perfil ativo.
 * Garante que trocar de conta ou sair para Convidado nunca empilhe pontos ou
 * vaze desbloqueios entre usuários diferentes no mesmo navegador.
 */

const ACTIVE_UID_KEY = 'topolab_active_uid_v1';

export const F1_EXERCISES_BASE = 'topolab_f1_exercises_v1';
export const F1_DRILL_BASE = 'topolab_f1_drill_v1';
export const F2_ALT_EXERCISES_BASE = 'topolab_f2_alt_exercises_v1';
export const F2_ALT_DRILL_BASE = 'topolab_f2_alt_drill_v1';
export const F2_DRILL_BASE = 'topolab_f2_drill_v1';
export const HUB_PROGRESS_BASE = 'topolab_progress_v1';
export const UNLOCK_BASE = 'topolab_unlocked_level_v1';

export function getActiveUserScope() {
  try {
    const uid = sessionStorage.getItem(ACTIVE_UID_KEY);
    return uid && uid !== 'guest' ? uid : 'guest';
  } catch {
    return 'guest';
  }
}

export function setActiveUserScope(userId) {
  try {
    if (userId) sessionStorage.setItem(ACTIVE_UID_KEY, String(userId));
    else sessionStorage.removeItem(ACTIVE_UID_KEY);
  } catch { /* modo privado */ }
}

export function scopedKey(baseKey, uid = null) {
  const scope = uid || getActiveUserScope();
  return `${baseKey}::${scope}`;
}

export function readScopedJson(baseKey, fallback, uid = null) {
  const def = typeof fallback === 'function' ? fallback() : { ...fallback };
  try {
    const raw = localStorage.getItem(scopedKey(baseKey, uid));
    if (!raw) return def;
    return { ...def, ...JSON.parse(raw) };
  } catch {
    return def;
  }
}

export function writeScopedJson(baseKey, data, uid = null) {
  try {
    localStorage.setItem(scopedKey(baseKey, uid), JSON.stringify(data));
  } catch { /* modo privado */ }
}

export function readScopedNumber(baseKey, uid = null) {
  try {
    const v = Number(localStorage.getItem(scopedKey(baseKey, uid)));
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
  } catch {
    return 0;
  }
}

export function writeScopedNumber(baseKey, val, uid = null) {
  try {
    localStorage.setItem(scopedKey(baseKey, uid), String(Math.max(0, Math.floor(Number(val) || 0))));
  } catch { /* modo privado */ }
}
