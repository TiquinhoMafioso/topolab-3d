import { readScopedJson, writeScopedJson } from './userStorage.js';

/**
 * MissionTracker — Sistema compartilhado de Micromissões e Ordens de Serviço
 * para os Cadernos de Exercícios (`mode: 'certification'`) e Revisões (`mode: 'contracts'`),
 * com transição automática após conclusão, estrelinhas adesivas douradas no caderno,
 * persistência por usuário (`userStorage.js`) e som próprio via Web Audio API.
 */

const CERT_MISSIONS = [
  {
    id: 'cert_1',
    code: 'MISSÃO 1/3',
    title: 'Reconhecimento de Terreno',
    desc: 'Acerte 3 levantamentos',
    rule: 'any_real',
    target: 3,
    reward: 20,
  },
  {
    id: 'cert_2',
    code: 'MISSÃO 2/3',
    title: 'Sem Consulta (Active Recall)',
    desc: 'Acerte 3 levantamentos sem abrir "Preciso de ajuda?"',
    rule: 'no_help_real',
    target: 3,
    reward: 30,
  },
  {
    id: 'cert_3',
    code: 'MISSÃO 3/3',
    title: 'Certificação de Campo',
    desc: 'Conclua os últimos 4 levantamentos para liberar a Prática 3D',
    rule: 'any_real',
    target: 4,
    reward: 50,
    unlocksPractice: true,
  },
];

const CONTRACT_POOL = [
  { id: 'streak_3', code: 'ORDEM DE SERVIÇO', title: 'Embalo de Campo', desc: 'Alcance 3 acertos seguidos', rule: 'streak', target: 3, reward: 25 },
  { id: 'no_help_3', code: 'ORDEM DE SERVIÇO', title: 'Memória Ativa', desc: 'Resolva 3 questões sem abrir a ajuda', rule: 'no_help', target: 3, reward: 30 },
  { id: 'recall_1', code: 'ORDEM DE SERVIÇO', title: 'Revisão Cirúrgica', desc: 'Domine 1 tema da fila de Revisão Ativa', rule: 'recall', target: 1, reward: 35 },
  { id: 'challenge_1', code: 'ORDEM DE SERVIÇO', title: 'Desafio Técnico', desc: 'Acerte 1 questão de nível Desafio', rule: 'challenge', target: 1, reward: 40 },
  { id: 'quick_4', code: 'ORDEM DE SERVIÇO', title: 'Plantão Rápido', desc: 'Conclua 4 questões (qualquer tema)', rule: 'any', target: 4, reward: 20 },
];

const STAR_ANGLES = [-8, 6, -4, 9, -7, 5, -9, 4, -6, 8];

let missionAudioCtx = null;
function playMissionCompleteSound() {
  try {
    if (localStorage.getItem('topolab_sound_muted') === '1') return;
    if (!missionAudioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) missionAudioCtx = new AC();
    }
    if (!missionAudioCtx) return;
    if (missionAudioCtx.state === 'suspended') missionAudioCtx.resume();
    const t = missionAudioCtx.currentTime;
    // Fanfarra curta de conquista (C5 → E5 → G5 → C6)
    [523.25, 659.25, 783.99, 1046.5].forEach((freq, i) => {
      const osc = missionAudioCtx.createOscillator();
      const g = missionAudioCtx.createGain();
      osc.type = i === 3 ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, t + i * 0.075);
      g.gain.setValueAtTime(0.001, t + i * 0.075);
      g.gain.linearRampToValueAtTime(0.085, t + i * 0.075 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.001, t + i * 0.075 + (i === 3 ? 0.36 : 0.20));
      osc.connect(g).connect(missionAudioCtx.destination);
      osc.start(t + i * 0.075);
      osc.stop(t + i * 0.075 + 0.4);
    });
  } catch { /* silencioso */ }
}

function pickNextContract(lastId, { pendingRecall = 0, challengesUnlocked = false } = {}) {
  const eligible = CONTRACT_POOL.filter((c) => {
    if (c.id === 'recall_1' && pendingRecall <= 0) return false;
    if (c.id === 'challenge_1' && !challengesUnlocked) return false;
    return true;
  });
  const nonRepeat = eligible.filter((c) => c.id !== lastId);
  const pool = nonRepeat.length ? nonRepeat : eligible;
  return pool[Math.floor(Math.random() * pool.length)] || CONTRACT_POOL[4];
}

function getMissionDef(st) {
  if (st.phase === 'certification') return CERT_MISSIONS[st.certIdx] || CERT_MISSIONS[0];
  return CONTRACT_POOL.find((c) => c.id === st.contractId) || CONTRACT_POOL[4];
}

function renderStarsHtml(starsCount, justEarned, showPracticeShortcut, practiceUrl) {
  if (starsCount <= 0 && !showPracticeShortcut) return '';
  const tip = `${starsCount} ${starsCount === 1 ? 'missão cumprida' : 'missões cumpridas'} neste caderno`;
  const compact = starsCount > 10;
  const visibleCount = compact ? 5 : starsCount;
  let starsMarkup = '';
  for (let i = 0; i < visibleCount; i++) {
    const rot = STAR_ANGLES[i % STAR_ANGLES.length];
    const isNew = !compact && justEarned && i === visibleCount - 1;
    starsMarkup += `<span class="mt-star ${isNew ? 'is-new-star' : ''}" style="--star-rot:${rot}deg" aria-hidden="true">★</span>`;
  }
  const badgeMarkup = compact
    ? `<span class="mt-stars-badge ${justEarned ? 'is-new-star' : ''}">★ ×${starsCount}</span>`
    : '';
  const practiceLink = showPracticeShortcut && practiceUrl
    ? `<a href="${practiceUrl}" class="mt-practice-pill">🧭 Prática 3D →</a>`
    : '';

  return `
    <div class="mt-stars-strip" title="${tip}">
      ${starsCount > 0 ? `<div class="mt-stars-row" aria-label="${tip}">${starsMarkup}${badgeMarkup}</div>` : '<span></span>'}
      ${practiceLink}
    </div>
  `;
}

export function createMissionTracker({
  storageKey,
  mode = 'contracts',
  mountEl,
  onReward = null,
  practiceUrl = null,
  getContext = () => ({ pendingRecall: 0, challengesUnlocked: false }),
} = {}) {
  const makeDefault = () => {
    if (mode === 'certification') {
      return { phase: 'certification', certIdx: 0, contractId: null, lastContractId: null, progress: 0, completed: false, starsCount: 0 };
    }
    const first = pickNextContract(null, getContext());
    return { phase: 'contracts', certIdx: 3, contractId: first.id, lastContractId: null, progress: 0, completed: false, starsCount: 0 };
  };

  function loadState() {
    const loaded = readScopedJson(storageKey, makeDefault);
    if (typeof loaded.starsCount !== 'number') {
      loaded.starsCount = Math.max(0, Number(loaded.totalDone) || 0);
    }
    return loaded;
  }

  let st = loadState();
  let autoTimer = null;
  let swapTimer = null;
  const save = () => writeScopedJson(storageKey, st);

  function clearTimers() {
    if (autoTimer) { clearTimeout(autoTimer); autoTimer = null; }
    if (swapTimer) { clearTimeout(swapTimer); swapTimer = null; }
  }

  function render({ justCompleted = false, entering = false } = {}) {
    if (!mountEl) return;
    const def = getMissionDef(st);
    const pct = Math.min(100, Math.round((st.progress / def.target) * 100));
    const isCertUnlock = st.completed && def.unlocksPractice && Boolean(practiceUrl);
    const showTopPractice = mode === 'certification' && st.phase === 'contracts' && Boolean(practiceUrl);
    const starsHtml = renderStarsHtml(st.starsCount || 0, justCompleted, showTopPractice, practiceUrl);
    const cardClasses = [
      'mt-card',
      st.completed ? 'mission-done' : '',
      justCompleted ? 'is-just-done' : '',
      entering ? 'is-entering' : '',
    ].filter(Boolean).join(' ');

    mountEl.innerHTML = `
      ${starsHtml}
      <section class="${cardClasses}" aria-label="Missão atual">
        <div class="mt-top">
          <div class="mt-title-wrap">
            <span class="mt-code">📋 ${def.code}</span>
            <strong class="mt-title">${def.title}</strong>
          </div>
          <div class="mt-right">
            ${st.completed
              ? `<span class="mt-stamp">✓ MISSÃO CUMPRIDA • +${def.reward} PTS</span>`
              : `<span class="mt-reward">+${def.reward} pts</span><span class="mt-count">${st.progress}/${def.target}</span>`}
          </div>
        </div>
        <div class="mt-bottom">
          <span class="mt-desc">${isCertUnlock ? '🎉 Prática de Campo 3D liberada! Abrindo Ordens de Serviço...' : def.desc}</span>
          <div class="mt-bar-wrap">
            <div class="mt-track"><div class="mt-fill" style="width:${pct}%"></div></div>
            ${isCertUnlock ? `<a href="${practiceUrl}" class="mt-btn is-practice">🧭 Ir para Prática 3D →</a>` : ''}
          </div>
        </div>
      </section>
    `;
  }

  function advanceToNextMission(animateEnter = true) {
    clearTimers();
    if (st.phase === 'certification') {
      if (st.certIdx + 1 < CERT_MISSIONS.length) {
        st.certIdx += 1;
        st.progress = 0;
        st.completed = false;
      } else {
        st.phase = 'contracts';
        const nextC = pickNextContract(st.lastContractId, getContext());
        st.contractId = nextC.id;
        st.progress = 0;
        st.completed = false;
      }
    } else {
      st.lastContractId = st.contractId;
      const nextC = pickNextContract(st.lastContractId, getContext());
      st.contractId = nextC.id;
      st.progress = 0;
      st.completed = false;
    }
    save();
    render({ entering: animateEnter });
  }

  function scheduleAutoAdvance(delayMs) {
    clearTimers();
    autoTimer = setTimeout(() => {
      autoTimer = null;
      const card = mountEl?.querySelector('.mt-card');
      if (card) {
        card.classList.add('is-leaving');
        swapTimer = setTimeout(() => {
          swapTimer = null;
          advanceToNextMission(true);
        }, 230);
      } else {
        advanceToNextMission(true);
      }
    }, delayMs);
  }

  // Se o aluno clicar em "Próximo" ou "Pular" antes dos 2,2s, já ativa a próxima missão imediatamente
  const sheetEl = mountEl?.closest('.ex-sheet');
  if (sheetEl) {
    sheetEl.addEventListener('click', (e) => {
      if (!st.completed) return;
      const btn = e.target.closest('button');
      if (btn && /(next|skip)$/i.test(btn.id || '')) {
        advanceToNextMission(true);
      }
    });
  }

  // Caso recarregue a página com uma missão já concluída, avança automaticamente
  if (st.completed) advanceToNextMission(false);
  else render();

  return {
    reload() {
      clearTimers();
      st = loadState();
      if (st.completed) advanceToNextMission(false);
      else render();
    },

    recordEvent({ isCorrect = false, usedHelp = false, isChallenge = false, isBreather = false, masteredRecall = false, newStreak = 0 } = {}) {
      // Se o aluno já respondeu o exercício seguinte antes do timer encerrar, avança antes de contar
      if (st.completed) advanceToNextMission(false);
      const def = getMissionDef(st);

      // Respiro Mental nunca avança a certificação de 10 acertos
      if (isBreather && st.phase === 'certification') return { completedNow: false, reward: 0 };

      let changed = false;
      if (def.rule === 'streak') {
        const nextVal = isCorrect ? Math.min(def.target, newStreak) : 0;
        if (nextVal !== st.progress) { st.progress = nextVal; changed = true; }
      } else if (isCorrect) {
        if (def.rule === 'any_real' && !isBreather) { st.progress += 1; changed = true; }
        else if (def.rule === 'no_help_real' && !isBreather && !usedHelp) { st.progress += 1; changed = true; }
        else if (def.rule === 'no_help' && !usedHelp) { st.progress += 1; changed = true; }
        else if (def.rule === 'recall' && masteredRecall) { st.progress += 1; changed = true; }
        else if (def.rule === 'challenge' && isChallenge) { st.progress += 1; changed = true; }
        else if (def.rule === 'any') { st.progress += 1; changed = true; }
      }

      if (!changed) return { completedNow: false, reward: 0 };

      if (st.progress >= def.target) {
        st.progress = def.target;
        st.completed = true;
        st.starsCount = (st.starsCount || 0) + 1;
        save();
        playMissionCompleteSound();
        render({ justCompleted: true });
        onReward?.(def.reward, def);
        scheduleAutoAdvance(def.unlocksPractice ? 3000 : 2200);
        return { completedNow: true, reward: def.reward };
      }

      save();
      render();
      return { completedNow: false, reward: 0 };
    },
  };
}
