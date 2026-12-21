import { readScopedJson, writeScopedJson } from './userStorage.js';

/**
 * SmartExerciseEngine — Motor adaptativo compartilhado para os Cadernos das Fases 01 e 02:
 *  1) Missão por Variedade (checklist de categorias)
 *  2) Limite de Pulos recarregáveis (2/2, recarrega +1 ao acertar sem passos)
 *  3) Fila Boomerang + Trava pedagógica após 2 pulos na mesma categoria
 *  4) Selo de Prioridade (+50% pts) e Fadiga de Pontos (✓ Dominado · 50% pts)
 *  5) Pulo livre ilimitado (∞) no Modo ADM sem interferir no sorteio
 */

const MAX_SKIPS = 2;

export const F1_SMART_CATEGORIES = [
  { id: 'below', label: 'Abaixo (Z₁,Z₂ < 90°)', types: ['below_building', 'level_with_base'] },
  { id: 'mid',   label: 'Intermediário',        types: ['mid_two_triangles', 'flat_rect_triangle'] },
  { id: 'above', label: 'Acima (Z₁,Z₂ > 90°)',  types: ['above_building', 'level_with_top'] },
];
export const F2_SMART_CATEGORIES = [
  { id: 'niv_simples',  label: 'Nivelamento Simples',  types: ['nivelamento_simples'] },
  { id: 'niv_composto', label: 'Nivelamento Composto', types: ['nivelamento_composto'] },
  { id: 'farol',        label: 'Farol Distante',       types: ['farol_exercise', 'farol_cota', 'farol_completo'] },
];

const DEFAULT_STATE = {
  skipsLeft: MAX_SKIPS,
  completedCats: [],
  boomerang: [],
  consecutiveSkips: {},
  recentErrors: {},
  streakByCat: {},
  lastCat: null,
};

const cloneDefault = () => ({
  skipsLeft: MAX_SKIPS,
  completedCats: [],
  boomerang: [],
  consecutiveSkips: {},
  recentErrors: {},
  streakByCat: {},
  lastCat: null,
});

export function createSmartExerciseEngine({ storageKey, categories, isAdminFn, onChecklistBonus }) {
  const catIds = categories.map((c) => c.id);
  const typeToCat = new Map();
  for (const c of categories) {
    for (const t of c.types) typeToCat.set(t, c.id);
  }

  let state = cloneDefault();
  let currentMeta = { cat: catIds[0], isBoomerang: false, isLockedSkip: false, isPriority: false, isFatigued: false, scoreMult: 1 };

  function load() {
    const raw = readScopedJson(storageKey, DEFAULT_STATE) || {};
    state = {
      skipsLeft: Math.max(0, Math.min(MAX_SKIPS, Number.isFinite(Number(raw.skipsLeft)) ? Number(raw.skipsLeft) : MAX_SKIPS)),
      completedCats: Array.isArray(raw.completedCats) ? raw.completedCats.filter((id) => catIds.includes(id)) : [],
      boomerang: Array.isArray(raw.boomerang) ? raw.boomerang.filter((b) => catIds.includes(b?.cat)) : [],
      consecutiveSkips: raw.consecutiveSkips && typeof raw.consecutiveSkips === 'object' ? { ...raw.consecutiveSkips } : {},
      recentErrors: raw.recentErrors && typeof raw.recentErrors === 'object' ? { ...raw.recentErrors } : {},
      streakByCat: raw.streakByCat && typeof raw.streakByCat === 'object' ? { ...raw.streakByCat } : {},
      lastCat: catIds.includes(raw.lastCat) ? raw.lastCat : null,
    };
  }
  const save = () => writeScopedJson(storageKey, state);
  load();

  const isAdmin = () => Boolean(isAdminFn?.());
  const resolveCategory = (typeOrSit) => typeToCat.get(typeOrSit) || catIds[0];

  function computeCatMeta(cat, isBoomerang = false) {
    const pending = catIds.filter((id) => !state.completedCats.includes(id));
    const skips = Number(state.consecutiveSkips[cat]) || 0;
    const errs = Number(state.recentErrors[cat]) || 0;
    const streak = Number(state.streakByCat[cat]) || 0;
    const otherNeed = catIds.some((id) => id !== cat && (!state.completedCats.includes(id) || (state.recentErrors[id] || 0) > 0 || (state.consecutiveSkips[id] || 0) > 0));
    const isPriority = skips > 0 || errs > 0 || (pending.length === 1 && pending[0] === cat);
    const isFatigued = !isPriority && streak >= 3 && otherNeed;
    const isLockedSkip = !isAdmin() && isBoomerang && skips >= 2;
    const scoreMult = isPriority ? 1.5 : (isFatigued ? 0.5 : 1);
    return { cat, isBoomerang, isLockedSkip, isPriority, isFatigued, scoreMult };
  }

  function pickNext({ forceType = null, excludeType = null } = {}) {
    const exclCat = excludeType ? resolveCategory(excludeType) : null;
    const forceCat = forceType ? resolveCategory(forceType) : null;

    // Modo ADM: alterna livremente sem boomerang nem trava
    if (isAdmin()) {
      if (forceCat && (!exclCat || forceCat !== exclCat)) {
        state.lastCat = forceCat; save();
        currentMeta = computeCatMeta(forceCat, false);
        return currentMeta;
      }
      const cands = catIds.filter((id) => id !== exclCat && id !== state.lastCat);
      const pool = cands.length ? cands : catIds.filter((id) => id !== exclCat);
      const chosen = pool[Math.floor(Math.random() * pool.length)] || catIds[0];
      state.lastCat = chosen; save();
      currentMeta = computeCatMeta(chosen, false);
      return currentMeta;
    }

    // Aluno: decrementa fila Boomerang
    state.boomerang.forEach((b) => { b.delay = Math.max(0, (Number(b.delay) || 0) - 1); });
    const dueIdx = state.boomerang.findIndex((b) => b.delay <= 0 && (b.cat !== exclCat || catIds.length === 1));
    if (dueIdx >= 0) {
      const [due] = state.boomerang.splice(dueIdx, 1);
      state.lastCat = due.cat; save();
      currentMeta = computeCatMeta(due.cat, true);
      return currentMeta;
    }

    if (forceCat) {
      state.lastCat = forceCat; save();
      currentMeta = computeCatMeta(forceCat, false);
      return currentMeta;
    }

    // Sorteio ponderado priorizando pendentes no checklist, erros recentes e pulos
    const pool = catIds.filter((id) => id !== exclCat && id !== state.lastCat);
    const activePool = pool.length ? pool : catIds.filter((id) => id !== exclCat);
    const weights = activePool.map((id) => {
      let w = 1;
      if (!state.completedCats.includes(id)) w += 2.4;
      if ((state.recentErrors[id] || 0) > 0) w += 2.0;
      if ((state.consecutiveSkips[id] || 0) > 0) w += 1.8;
      if ((state.streakByCat[id] || 0) >= 3) w *= 0.45;
      return w;
    });
    const totalW = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * totalW;
    let chosen = activePool[0];
    for (let i = 0; i < activePool.length; i++) {
      r -= weights[i];
      if (r <= 0) { chosen = activePool[i]; break; }
    }
    state.lastCat = chosen; save();
    currentMeta = computeCatMeta(chosen, false);
    return currentMeta;
  }

  function pickTypeForCategory(catId, excludeType = null) {
    const def = categories.find((c) => c.id === catId) || categories[0];
    const pool = def.types.filter((t) => t !== excludeType);
    const list = pool.length ? pool : def.types;
    return list[Math.floor(Math.random() * list.length)];
  }

  function canSkip() {
    if (isAdmin()) return true;
    return state.skipsLeft > 0 && !currentMeta.isLockedSkip;
  }

  function recordSkip(typeOrSit) {
    const cat = resolveCategory(typeOrSit);
    if (isAdmin()) { state.lastCat = cat; save(); return; }
    state.skipsLeft = Math.max(0, state.skipsLeft - 1);
    state.consecutiveSkips[cat] = (state.consecutiveSkips[cat] || 0) + 1;
    state.streakByCat[cat] = 0;
    const existing = state.boomerang.find((b) => b.cat === cat);
    const delay = 1 + Math.floor(Math.random() * 2); // volta em 1 ou 2 exercícios
    if (existing) existing.delay = Math.min(existing.delay, delay);
    else state.boomerang.push({ cat, delay });
    save();
  }

  function recordCorrect(typeOrSit, usedSteps = false) {
    const cat = resolveCategory(typeOrSit);
    const mult = currentMeta.cat === cat ? currentMeta.scoreMult : 1;
    state.consecutiveSkips[cat] = 0;
    state.recentErrors[cat] = 0;
    state.boomerang = state.boomerang.filter((b) => b.cat !== cat);

    let checklistCompleted = false;
    if (!usedSteps) {
      if (!isAdmin()) state.skipsLeft = Math.min(MAX_SKIPS, state.skipsLeft + 1);
      state.streakByCat[cat] = (state.streakByCat[cat] || 0) + 1;
      for (const id of catIds) { if (id !== cat && (state.streakByCat[id] || 0) > 0) state.streakByCat[id] = Math.max(0, state.streakByCat[id] - 1); }
      if (!state.completedCats.includes(cat)) state.completedCats.push(cat);
      if (state.completedCats.length >= catIds.length) {
        checklistCompleted = true;
        state.completedCats = [];
        onChecklistBonus?.(30);
      }
    }
    save();
    return { scoreMult: mult, checklistCompleted, skipsLeft: state.skipsLeft };
  }

  function recordWrong(typeOrSit) {
    const cat = resolveCategory(typeOrSit);
    state.recentErrors[cat] = (state.recentErrors[cat] || 0) + 1;
    state.streakByCat[cat] = 0;
    save();
  }

  function recordUsedSteps(typeOrSit) {
    const cat = resolveCategory(typeOrSit);
    state.consecutiveSkips[cat] = 0;
    state.streakByCat[cat] = 0;
    state.boomerang = state.boomerang.filter((b) => b.cat !== cat);
    currentMeta = { ...currentMeta, isLockedSkip: false };
    save();
  }

  function getSnapshot() {
    return {
      isAdmin: isAdmin(),
      skipsLeft: state.skipsLeft,
      maxSkips: MAX_SKIPS,
      categories: categories.map((c) => ({
        id: c.id,
        label: c.label,
        done: state.completedCats.includes(c.id),
        current: currentMeta.cat === c.id,
      })),
      current: { ...currentMeta },
      canSkip: canSkip(),
    };
  }

  return {
    pickNext,
    pickTypeForCategory,
    canSkip,
    recordSkip,
    recordCorrect,
    recordWrong,
    recordUsedSteps,
    getSnapshot,
    reload: () => { load(); currentMeta = computeCatMeta(currentMeta.cat, false); },
  };
}
