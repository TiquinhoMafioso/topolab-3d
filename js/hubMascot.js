import { readScopedJson, writeScopedJson } from './userStorage.js';

/**
 * HubMascot — Sistema de frequência diária estilo Duolingo no Menu Principal (`index.html`),
 * estrelado pelo Prof. Netúlio ("Nenê") com 6 humores, animações CSS por `data-mood`,
 * easter egg no clique e barra de teste ADM / atalho `Alt + M`.
 */

const STREAK_STORAGE_BASE = 'topolab_streak_v1';

const MOOD_ORDER = ['neutro', 'feliz', 'debochado', 'cobrando', 'triste', 'bravo'];

export const MOOD_CONFIG = {
  neutro: {
    label: 'Neutro',
    img: 'assets/mascot/nene-neutro.png',
    cta: 'Bora pro campo!',
    lines: [
      'Pronto pra ir a campo hoje? A caderneta tá aberta e o teodolito já tá na mão.',
      'Um levantamento por dia mantém o erro de fechamento bem longe!',
      'Calibrou a bolha hoje? Então escolhe uma fase e manda ver.',
    ],
  },
  feliz: {
    label: 'Feliz',
    img: 'assets/mascot/nene-feliz.png',
    cta: 'Bora pro campo!',
    lines: [
      '🔥 {streak} dias seguidos! Aí sim, do jeito que a Topografia gosta — nem precisa de revisão no final do semestre!',
      '🔥 {streak} dias na sequência! Desse jeito já pode assinar ART sem nem suar.',
      'Orgulho da disciplina! {streak} dias firme na caderneta de campo.',
    ],
  },
  debochado: {
    label: 'Debochado',
    img: 'assets/mascot/nene-debochado.png',
    cta: 'Foi mal, voltei!',
    lines: [
      'Olha só quem resolveu aparecer... achou que o teodolito ia nivelar sozinho, é?',
      'Clicando em mim não vai calcular a tangente por você, não, viu?',
      'Bela visita! Já aproveita e faz um exercício antes que a mira caia.',
    ],
  },
  cobrando: {
    label: 'Cobrando',
    img: 'assets/mascot/nene-cobrando.png',
    cta: 'Foi mal, voltei!',
    lines: [
      'Ei... por que você não logou ontem???? Fiquei esperando com a baliza armada!',
      'Um dia sem treinar e já esquece o que é Zênite, hein? Bora recuperar!',
    ],
  },
  triste: {
    label: 'Triste',
    img: 'assets/mascot/nene-triste.png',
    cta: 'Foi mal, voltei!',
    lines: [
      '{ausente} dias sumido... a bolha do nível tá até ressecada de saudade. Não me abandona no campo assim!',
      '{ausente} dias longe da caderneta... até o estagiário perguntou se você trancou a matéria.',
    ],
  },
  bravo: {
    label: 'Bravo',
    img: 'assets/mascot/nene-bravo.png',
    cta: 'Foi mal, voltei!',
    lines: [
      'UMA SEMANA SEM APARECER?! Bora pro campo agora antes que eu mande refazer a poligonal na mão!',
      'Sumiu do mapa literalmente! Abre essa caderneta agora antes que a nota despenque!',
    ],
  },
};

function getLocalDateKey(d = new Date()) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function diffDaysLocal(fromStr, toStr) {
  if (!fromStr || !toStr) return null;
  const [y1, m1, d1] = fromStr.split('-').map(Number), [y2, m2, d2] = toStr.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);
}

function evaluateVisit() {
  const today = getLocalDateKey();
  const saved = readScopedJson(STREAK_STORAGE_BASE, { lastVisitDate: null, streakCount: 0, bestStreak: 0, dismissedDate: null });
  let { lastVisitDate, streakCount, bestStreak, dismissedDate } = saved;
  let mood = 'neutro', absentDays = 0;

  if (!lastVisitDate) {
    streakCount = 1; bestStreak = Math.max(1, bestStreak || 1);
  } else {
    const diff = diffDaysLocal(lastVisitDate, today);
    if (diff <= 0) {
      streakCount = Math.max(1, streakCount || 1); mood = streakCount >= 2 ? 'feliz' : 'neutro';
    } else if (diff === 1) {
      streakCount = Math.max(1, streakCount || 0) + 1; bestStreak = Math.max(bestStreak || 0, streakCount); mood = 'feliz';
    } else if (diff === 2) {
      streakCount = 1; absentDays = 1; mood = Math.random() < 0.5 ? 'cobrando' : 'debochado';
    } else if (diff >= 3 && diff <= 5) {
      streakCount = 1; absentDays = diff - 1; mood = 'triste';
    } else {
      streakCount = 1; absentDays = Math.max(5, diff - 1); mood = 'bravo';
    }
  }
  const next = { lastVisitDate: today, streakCount, bestStreak: Math.max(bestStreak || 1, streakCount), dismissedDate };
  writeScopedJson(STREAK_STORAGE_BASE, next);
  return { state: next, mood, absentDays, today };
}

const formatLine = (tpl, streak, absent) =>
  tpl.replaceAll('{streak}', String(Math.max(1, streak))).replaceAll('{ausente}', String(Math.max(2, absent || 3)));

export function initHubMascot({ container = document.body, isAdmin = false } = {}) {
  if (!container) return null;

  let canDebug = isAdmin === true;
  let devBarOpen = canDebug;
  let evalData = evaluateVisit();
  let currentMood = evalData.mood;
  let lineIdx = 0;
  let minimized = false;
  let manuallyMinimized = false;
  let hiddenByCover = false;

  const root = document.createElement('aside');
  root.className = 'mascot-widget';
  root.setAttribute('aria-label', 'Prof. Netúlio — Ofensiva Diária');
  root.innerHTML = `
    <div class="mascot-expanded" id="mascot-expanded">
      <div class="mascot-bubble" role="status">
        <div class="mascot-bubble-head">
          <span class="mascot-name">Prof. Netúlio <small>"Nenê"</small></span>
          <span class="mascot-streak-pill" id="mascot-streak-pill" title="Dias seguidos de prática">🔥 1</span>
        </div>
        <p class="mascot-speech" id="mascot-speech"></p>
        <div class="mascot-bubble-foot">
          <span class="mascot-best" id="mascot-best">Recorde: 1 dia</span>
          <button type="button" class="mascot-cta" id="mascot-cta">Bora pro campo!</button>
        </div>
      </div>
      <div class="mascot-stage" id="mascot-stage" data-mood="neutro" role="button" tabindex="0" title="Clique no Prof. Netúlio!">
        <img id="mascot-img" alt="Prof. Netúlio (Nenê)" draggable="false" />
      </div>
    </div>
    <button type="button" class="mascot-fab" id="mascot-fab" title="Chamar o Prof. Netúlio" hidden>
      <img id="mascot-fab-img" alt="Prof. Netúlio" draggable="false" />
      <span class="mascot-fab-streak" id="mascot-fab-streak">🔥 1</span>
    </button>
  `;
  container.appendChild(root);

  const $ = (s) => root.querySelector(s);
  const elExpanded = $('#mascot-expanded'), elStage = $('#mascot-stage'), elImg = $('#mascot-img');
  const elSpeech = $('#mascot-speech'), elCta = $('#mascot-cta'), elStreak = $('#mascot-streak-pill');
  const elBest = $('#mascot-best');
  const elFab = $('#mascot-fab'), elFabImg = $('#mascot-fab-img'), elFabStreak = $('#mascot-fab-streak');
  let elDevBar = null;

  function syncDevBar() {
    if (!canDebug || !devBarOpen) {
      if (elDevBar) { elDevBar.remove(); elDevBar = null; }
      return;
    }
    if (!elDevBar) {
      elDevBar = document.createElement('div');
      elDevBar.className = 'mascot-dev-bar';
      elDevBar.id = 'mascot-dev-bar';
      elDevBar.innerHTML = MOOD_ORDER.map((m) =>
        `<button type="button" class="mascot-dev-btn" data-mood-pick="${m}">${MOOD_CONFIG[m].label}</button>`
      ).join('');
      elDevBar.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-mood-pick]');
        if (!btn) return;
        currentMood = btn.dataset.moodPick; lineIdx = 0; render();
      });
      elExpanded.appendChild(elDevBar);
    }
    elDevBar.querySelectorAll('.mascot-dev-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.moodPick === currentMood));
  }

  function render() {
    const cfg = MOOD_CONFIG[currentMood] || MOOD_CONFIG.neutro;
    const { streakCount, bestStreak } = evalData.state;
    elStage.setAttribute('data-mood', currentMood);
    elImg.src = cfg.img; elFabImg.src = cfg.img;
    elSpeech.textContent = formatLine(cfg.lines[lineIdx % cfg.lines.length], streakCount, evalData.absentDays);
    elCta.textContent = cfg.cta;
    elStreak.textContent = `🔥 ${streakCount}`; elFabStreak.textContent = `🔥 ${streakCount}`;
    elBest.textContent = `Recorde: ${bestStreak} ${bestStreak === 1 ? 'dia' : 'dias'}`;
    elExpanded.hidden = minimized; elFab.hidden = !minimized;
    syncDevBar();
  }

  function triggerPoke() {
    elStage.classList.remove('is-poked'); void elStage.offsetWidth; elStage.classList.add('is-poked');
    if (currentMood !== 'debochado' && Math.random() < 0.35) {
      currentMood = 'debochado'; lineIdx = Math.floor(Math.random() * MOOD_CONFIG.debochado.lines.length);
    } else lineIdx = (lineIdx + 1) % MOOD_CONFIG[currentMood].lines.length;
    render();
  }

  elStage.addEventListener('animationend', () => elStage.classList.remove('is-poked'));
  elStage.addEventListener('click', triggerPoke);
  elStage.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); triggerPoke(); } });
  elCta.addEventListener('click', () => { minimized = true; manuallyMinimized = true; render(); });
  elFab.addEventListener('click', () => { minimized = false; manuallyMinimized = false; render(); });
  window.addEventListener('keydown', (e) => {
    if (e.altKey && e.key.toLowerCase() === 'm') {
      if (!canDebug) return;
      e.preventDefault(); devBarOpen = !devBarOpen; if (devBarOpen) minimized = false; render();
    }
  });

  render();
  return {
    setMood(mood) { if (!MOOD_CONFIG[mood]) return; currentMood = mood; lineIdx = 0; minimized = false; manuallyMinimized = false; render(); },
    setCoverHidden(closed) {
      hiddenByCover = Boolean(closed);
      root.hidden = hiddenByCover;
      root.style.display = hiddenByCover ? 'none' : '';
      if (!hiddenByCover) {
        minimized = false;
        manuallyMinimized = false;
        render();
        elExpanded.style.animation = 'none';
        void elExpanded.offsetWidth;
        elExpanded.style.animation = '';
      }
    },
    syncProfile(nextIsAdmin) {
      canDebug = nextIsAdmin === true;
      devBarOpen = canDebug;
      evalData = evaluateVisit(); currentMood = evalData.mood; lineIdx = 0;
      if (!manuallyMinimized) minimized = false;
      render();
    },
  };
}
