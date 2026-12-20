import { readScopedJson, writeScopedJson } from './userStorage.js';

/**
 * MissionTracker — Sistema compartilhado de Micromissões e Ordens de Serviço
 * para os Cadernos de Exercícios (`mode: 'certification'`) e Revisões (`mode: 'contracts'`),
 * persistido por usuário via `userStorage.js`, com som próprio via Web Audio API.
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
      return { phase: 'certification', certIdx: 0, contractId: null, lastContractId: null, progress: 0, completed: false, totalDone: 0 };
    }
    const first = pickNextContract(null, getContext());
    return { phase: 'contracts', certIdx: 3, contractId: first.id, lastContractId: null, progress: 0, completed: false, totalDone: 0 };
  };

  let st = readScopedJson(storageKey, makeDefault);
  const save = () => writeScopedJson(storageKey, st);

  function render(justCompleted = false) {
    if (!mountEl) return;
    const def = getMissionDef(st);
    const pct = Math.min(100, Math.round((st.progress / def.target) * 100));
    const showPracticeBtn = st.completed && def.unlocksPractice && practiceUrl;

    mountEl.innerHTML = `
      <section class="mt-card ${st.completed ? 'mission-done' : ''} ${justCompleted ? 'is-just-done' : ''}" aria-label="Missão atual">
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
          <span class="mt-desc">${def.desc}</span>
          <div class="mt-bar-wrap">
            <div class="mt-track"><div class="mt-fill" style="width:${pct}%"></div></div>
            ${st.completed ? `
              <div class="mt-actions">
                ${showPracticeBtn ? `<a href="${practiceUrl}" class="mt-btn is-practice">🧭 Ir para Prática 3D →</a>` : ''}
                <button type="button" class="mt-btn is-next" data-mt-next="1">Próxima Missão →</button>
              </div>` : ''}
          </div>
        </div>
      </section>
    `;
  }

  function advanceToNextMission() {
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
    render(false);
  }

  if (mountEl) {
    mountEl.addEventListener('click', (e) => {
      if (e.target.closest('[data-mt-next]')) advanceToNextMission();
    });
  }

  render(false);

  return {
    reload() {
      st = readScopedJson(storageKey, makeDefault);
      render(false);
    },

    recordEvent({ isCorrect = false, usedHelp = false, isChallenge = false, isBreather = false, masteredRecall = false, newStreak = 0 } = {}) {
      if (st.completed) return { completedNow: false, reward: 0 };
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
        st.totalDone = (st.totalDone || 0) + 1;
        save();
        playMissionCompleteSound();
        render(true);
        onReward?.(def.reward, def);
        return { completedNow: true, reward: def.reward };
      }

      save();
      render(false);
      return { completedNow: false, reward: 0 };
    },
  };
}
