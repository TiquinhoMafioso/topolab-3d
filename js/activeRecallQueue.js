import { readScopedJson, writeScopedJson } from './userStorage.js';

/**
 * ActiveRecallQueue — Motor compartilhado de Fluxo de Estudo (Fila de Repetição Inteligente
 * + gatilho de Respiro Mental) persistido por usuário via `userStorage.js`.
 */

const DEFAULT_FLOW = () => ({
  queue: [], // [{ skillKey, waitRounds, attempts }]
  consecutiveErrors: 0,
  breatherCooldown: 0,
  normalsSinceBreather: 0,
  lastWasChallenge: false,
});

export function createStudyFlow(storageKey) {
  let st = readScopedJson(storageKey, DEFAULT_FLOW);
  let totalSeen = 0; // contador de sessão (nunca dispara respiro na 1ª questão)

  const normalize = (raw) => ({
    queue: Array.isArray(raw?.queue)
      ? raw.queue
        .filter((it) => it && typeof it.skillKey === 'string')
        .map((it) => ({
          skillKey: it.skillKey,
          waitRounds: Math.max(0, Number(it.waitRounds) || 0),
          attempts: Math.max(1, Number(it.attempts) || 1),
        }))
      : [],
    consecutiveErrors: Math.max(0, Number(raw?.consecutiveErrors) || 0),
    breatherCooldown: Math.max(0, Number(raw?.breatherCooldown) || 0),
    normalsSinceBreather: Math.max(0, Number(raw?.normalsSinceBreather) || 0),
    lastWasChallenge: Boolean(raw?.lastWasChallenge),
  });

  st = normalize(st);
  const save = () => writeScopedJson(storageKey, st);

  return {
    reload() {
      st = normalize(readScopedJson(storageKey, DEFAULT_FLOW));
    },

    getPendingCount() {
      return st.queue.length;
    },

    /** Registra resultado da questão atual e atualiza a fila de Active Recall e o Respiro. */
    recordResult({ skillKey = null, isCorrect = false, usedHelp = false, isChallenge = false, isBreather = false } = {}) {
      if (isBreather) {
        st.consecutiveErrors = 0;
        st.breatherCooldown = 4;
        st.normalsSinceBreather = 0;
        st.lastWasChallenge = false;
        save();
        return { masteredRecall: false };
      }

      // Avança 1 rodada na fila de revisão ativa
      for (const item of st.queue) {
        if (item.waitRounds > 0) item.waitRounds -= 1;
      }

      st.normalsSinceBreather += 1;
      if (st.breatherCooldown > 0) st.breatherCooldown -= 1;
      st.lastWasChallenge = Boolean(isChallenge && isCorrect);

      if (!isCorrect || usedHelp) {
        st.consecutiveErrors = isCorrect ? 0 : st.consecutiveErrors + 1;
        if (skillKey) {
          const hasReady = st.queue.some((it) => it.skillKey !== skillKey && it.waitRounds <= 1);
          const nextWait = hasReady ? 3 : 2;
          const existing = st.queue.find((it) => it.skillKey === skillKey);
          if (existing) {
            existing.waitRounds = nextWait;
            existing.attempts += 1;
          } else {
            st.queue.push({ skillKey, waitRounds: nextWait, attempts: 1 });
          }
        }
        save();
        return { masteredRecall: false };
      }

      // Acertou sem ajuda
      st.consecutiveErrors = 0;
      let masteredRecall = false;
      if (skillKey) {
        const idx = st.queue.findIndex((it) => it.skillKey === skillKey);
        if (idx !== -1) {
          st.queue.splice(idx, 1);
          masteredRecall = true;
        }
      }
      save();
      return { masteredRecall };
    },

    /** Adia o tema atual (usado ao clicar em "Pular exercício →") para nunca prender em loop. */
    skipSkill(skillKey) {
      if (!skillKey) return;
      const idx = st.queue.findIndex((it) => it.skillKey === skillKey);
      if (idx !== -1) {
        const [item] = st.queue.splice(idx, 1);
        item.waitRounds = Math.max(1, st.queue.length);
        st.queue.push(item);
        save();
      }
    },

    /** Decide o próximo modo: Priority 1 Respiro -> Priority 2 Active Recall -> Priority 3 Normal. */
    pickNextDirective({ excludeSkillKey = null } = {}) {
      totalSeen += 1;
      if (
        totalSeen > 1 &&
        st.breatherCooldown <= 0 &&
        (st.consecutiveErrors >= 2 || st.lastWasChallenge || st.normalsSinceBreather >= 7)
      ) {
        st.lastWasChallenge = false;
        st.normalsSinceBreather = 0;
        save();
        return { mode: 'breather', skillKey: null };
      }

      const ready = st.queue.find((it) => it.waitRounds <= 0 && it.skillKey !== excludeSkillKey);
      if (ready) {
        return { mode: 'recall', skillKey: ready.skillKey };
      }
      return { mode: 'normal', skillKey: null };
    },
  };
}

/**
 * Helper visual leve para injetar pílula de Respiro/Revisão, badge `🔁 X` no cabeçalho
 * e cartão de equação manuscrita sobre a área do croqui nas 4 páginas.
 */
export function createStudyFlowUi({ headRowEl, promptEl, stageEl }) {
  const queueBadge = document.createElement('span');
  queueBadge.className = 'sf-queue-badge';
  queueBadge.hidden = true;
  if (headRowEl) {
    const skipBtn = headRowEl.querySelector('.ex-new-btn');
    if (skipBtn) headRowEl.insertBefore(queueBadge, skipBtn);
    else headRowEl.appendChild(queueBadge);
  }

  const banner = document.createElement('div');
  banner.className = 'sf-banner';
  banner.hidden = true;
  if (promptEl?.parentNode) promptEl.parentNode.insertBefore(banner, promptEl);

  const breatherCard = document.createElement('div');
  breatherCard.className = 'sf-breather-card';
  breatherCard.hidden = true;
  if (stageEl) stageEl.appendChild(breatherCard);

  return {
    updateQueue(count) {
      queueBadge.hidden = count <= 0;
      queueBadge.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg><span>${count} em revisão</span>`;
      queueBadge.title = `${count} tema(s) na fila de Repetição Inteligente (Active Recall)`;
    },
    setMode(mode, breather = null) {
      if (mode === 'breather' && breather) {
        banner.hidden = false;
        banner.innerHTML = `<span class="sf-pill sf-pill-breather">☕ Respiro Mental • +5 pts</span><span class="sf-sub">Pausa rápida para manter o ritmo — sem calculadora!</span>`;
        breatherCard.hidden = false;
        breatherCard.innerHTML = `
          <div class="sf-breather-kicker">${breather.promptText}</div>
          <div class="sf-breather-eq">${breather.equationHtml}</div>
        `;
        stageEl?.classList.add('is-breather-mode');
      } else if (mode === 'recall') {
        banner.hidden = false;
        banner.innerHTML = `<span class="sf-pill sf-pill-recall">🔁 Revisão Ativa</span><span class="sf-sub">Você travou neste tema antes — tente resolver sem ajuda (+10 pts bônus)!</span>`;
        breatherCard.hidden = true;
        stageEl?.classList.remove('is-breather-mode');
      } else {
        banner.hidden = true;
        banner.innerHTML = '';
        breatherCard.hidden = true;
        stageEl?.classList.remove('is-breather-mode');
      }
    },
  };
}
