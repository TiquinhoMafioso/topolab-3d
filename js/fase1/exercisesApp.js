import { recordPhaseVisit } from '../hub.js';
import { generateExercise, diagnoseExerciseError, fmtBR } from './exerciseGenerator.js';
import { animateSketch, cancelSketchAnimation } from './sketchAnimator.js';
import { buildHighlightedStepsHtml } from './sketchHighlights.js';
import { createSketchDoodleLoop } from './sketchDoodles.js';
import { initDeskTools } from './sciCalc.js';
import { playWriteSound, playPageFlipSound, playRewardSound } from './paperAudio.js';
import { getCurrentProfile, syncLocalUnlockToCloud, isAdminSession } from '../supabaseClient.js';

/**
 * ExercisesApp — Controlador do Caderno de Exercícios Didáticos da Fase 01.
 * Gerencia as 4 situações zenitais aleatórias, croqui em folha de caderno espiral,
 * sequência de acertos (streak) + pontuação, e liberação opcional do atalho TopoLab 3D
 * somente após a 1ª tentativa ou clique em "Preciso de ajuda".
 */

recordPhaseVisit('fase1');

const SCORE_KEY = 'topolab_f1_exercises_v1';

function loadStats() {
  try {
    const raw = localStorage.getItem(SCORE_KEY);
    if (!raw) return { score: 0, streak: 0, bestStreak: 0, solved: 0 };
    return { score: 0, streak: 0, bestStreak: 0, solved: 0, ...JSON.parse(raw) };
  } catch {
    return { score: 0, streak: 0, bestStreak: 0, solved: 0 };
  }
}

function saveStats(st) {
  try { localStorage.setItem(SCORE_KEY, JSON.stringify(st)); } catch { /* silencioso */ }
}

const $ = (id) => document.getElementById(id);

const ui = {
  statPractice: $('ex-stat-practice'),
  statStreak: $('ex-stat-streak'),
  statBest: $('ex-stat-best'),
  statScore: $('ex-stat-score'),
  title: $('ex-title'),
  prompt: $('ex-prompt'),
  dataChips: $('ex-data-chips'),
  canvas: $('ex-sketch-canvas'),
  btnSkip: $('btn-ex-skip'),
  btnHelp: $('btn-ex-help'),
  helpPanel: $('ex-help-panel'),
  linkTopolab: $('link-ex-topolab'),
  btnSteps: $('btn-ex-steps'),
  solutionBox: $('ex-solution-box'),
  inputAns: $('ex-input-ans'),
  btnCheck: $('btn-ex-check'),
  feedback: $('ex-feedback'),
  fbTitle: $('ex-fb-title'),
  fbDetail: $('ex-fb-detail'),
  btnNext: $('btn-ex-next'),
};

const stats = loadStats();
const doodles = createSketchDoodleLoop();
let currentEx = null;
let attempts = 0;
let solvedCurrent = false;
let showingSteps = false;
let usedStepHelp = false;

const PRACTICE_UNLOCK_TARGET = 10;

function renderStats(popStreak = false) {
  const isAdm = isAdminSession();
  const solved = Math.min(PRACTICE_UNLOCK_TARGET, stats.solved || 0);
  const unlocked = isAdm || (stats.solved || 0) >= PRACTICE_UNLOCK_TARGET;
  if (ui.statPractice) {
    ui.statPractice.classList.toggle('is-locked', !unlocked);
    ui.statPractice.setAttribute('aria-disabled', String(!unlocked));
    if (unlocked) {
      ui.statPractice.href = 'fase1-pratica.html';
      ui.statPractice.textContent = isAdm ? '🛡️ Prática 3D (ADM) →' : '🧭 Começar Prática →';
      ui.statPractice.title = 'Desbloqueado! Ir para a Prática de Campo ao vivo';
    } else {
      ui.statPractice.removeAttribute('href');
      ui.statPractice.textContent = `🔒 Prática: ${solved}/${PRACTICE_UNLOCK_TARGET}`;
      ui.statPractice.title = `Conclua ${PRACTICE_UNLOCK_TARGET - solved} exercício(s) para desbloquear a Prática de Campo 3D`;
    }
  }
  ui.statStreak.textContent = `🔥 Sequência: ${stats.streak}`;
  ui.statBest.textContent = `🏆 Recorde: ${stats.bestStreak}`;
  ui.statScore.textContent = `⭐ ${stats.score} pts`;
  if (popStreak) {
    ui.statStreak.classList.remove('is-pop');
    void ui.statStreak.offsetWidth;
    ui.statStreak.classList.add('is-pop');
  }
}

function revealHelpShortcut() {
  ui.btnHelp.hidden = true;
  ui.helpPanel.hidden = false;
}

function startExercise(playFlip = false) {
  currentEx = generateExercise();
  attempts = 0;
  solvedCurrent = false;
  showingSteps = false;
  usedStepHelp = false;

  if (playFlip) playPageFlipSound();

  ui.title.textContent = currentEx.meta.title;
  ui.prompt.textContent = currentEx.meta.prompt;
  ui.dataChips.classList.add('is-pending');
  ui.dataChips.innerHTML = currentEx.dataChips
    .map((txt) => `<span class="ex-data-chip">${txt}</span>`)
    .join('');

  // Atualiza o link do TopoLab 3D levando exatamente os dados e a estrutura do exercício atual
  if (ui.linkTopolab) {
    const q = new URLSearchParams();
    q.set('mode', currentEx.situation === 'flat_rect_triangle' ? 'flat' : 'two_sights');
    q.set('D', String(currentEx.D));
    q.set('Z1', String(currentEx.Z1));
    if (currentEx.Z2 !== null && currentEx.Z2 !== undefined) q.set('Z2', String(currentEx.Z2));
    if (currentEx.hi !== null && currentEx.hi !== undefined) q.set('hi', String(currentEx.hi));
    if (currentEx.target?.id) q.set('target', currentEx.target.id);
    ui.linkTopolab.href = `fase1-teodolito.html?${q.toString()}`;
  }

  // Esconde ajuda/TopoLab 3D no início de cada exercício (só libera após 1ª tentativa ou "Preciso de ajuda")
  ui.btnHelp.hidden = false;
  ui.helpPanel.hidden = true;
  ui.solutionBox.hidden = true;
  ui.btnSteps.textContent = '📝 Ver Passo a Passo';
  ui.solutionBox.innerHTML = buildHighlightedStepsHtml(currentEx);

  ui.inputAns.value = '';
  ui.inputAns.disabled = false;
  ui.btnCheck.disabled = false;
  ui.btnCheck.textContent = 'Corrigir';
  ui.feedback.hidden = true;
  ui.feedback.className = 'ex-feedback';

  doodles.stop();
  animateSketch(ui.canvas, currentEx, {
    eraseFirst: false,
    sound: true,
    onLabelsStart: () => ui.dataChips.classList.remove('is-pending'),
    onDone: () => {
      if (currentEx) doodles.start(ui.canvas, currentEx, { highlightSteps: showingSteps });
    },
  });
  ui.inputAns.focus();
}

function evaluateAnswer() {
  if (solvedCurrent || usedStepHelp || !currentEx) return;
  const raw = ui.inputAns.value.replace(',', '.').trim();
  const ans = Number(raw);
  if (!raw || !Number.isFinite(ans) || ans <= 0) {
    ui.feedback.hidden = false;
    ui.feedback.className = 'ex-feedback is-err';
    ui.fbTitle.textContent = 'Digite um valor numérico válido em metros.';
    ui.fbDetail.textContent = 'Exemplo: 24,80';
    return;
  }

  attempts += 1;
  playWriteSound();
  revealHelpShortcut(); // Após a 1ª tentativa, libera o atalho opcional para o TopoLab 3D

  const diff = Math.abs(ans - currentEx.answerH);
  const isOk = diff <= 0.18;

  ui.feedback.hidden = false;
  if (isOk) {
    solvedCurrent = true;
    ui.inputAns.disabled = true;
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Correto ✓';

    const firstTry = attempts === 1;
    stats.solved += 1;
    if (firstTry) {
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
    }
    const gained = firstTry ? 100 + (stats.streak - 1) * 20 : 60;
    stats.score += gained;
    saveStats(stats);
    renderStats(firstTry);
    playRewardSound();
    if (stats.solved >= PRACTICE_UNLOCK_TARGET) syncLocalUnlockToCloud(1);

    ui.feedback.className = 'ex-feedback is-ok';
    const justUnlocked = stats.solved === PRACTICE_UNLOCK_TARGET;
    ui.fbTitle.textContent = justUnlocked
      ? `🎉 Prática de Campo Desbloqueada! H = ${fmtBR(currentEx.answerH, 2)} m (+${gained} pts)`
      : `Excelente! H = ${fmtBR(currentEx.answerH, 2)} m (+${gained} pts)`;
    ui.fbDetail.textContent = justUnlocked
      ? 'Você concluiu 10 exercícios! O botão "Começar Prática" já está liberado no topo e no Menu da Fase 01.'
      : firstTry
        ? `Acertou de primeira! Sequência atual: ${stats.streak} acerto(s) seguido(s).`
        : 'Resposta correta! Clique em "Próximo Exercício" para tentar acertar de primeira e aumentar sua sequência.';
    return;
  }

  // Erro: zera sequência atual e dá diagnóstico específico da situação
  stats.streak = 0;
  saveStats(stats);
  renderStats(false);

  ui.feedback.className = 'ex-feedback is-err';
  ui.fbTitle.textContent = `Ainda não bateu (sua resposta: ${fmtBR(ans, 2)} m).`;
  ui.fbDetail.textContent = diagnoseExerciseError(currentEx, ans);
}

// Eventos
ui.btnSkip.addEventListener('click', () => startExercise(true));
ui.btnNext.addEventListener('click', () => startExercise(true));
ui.btnCheck.addEventListener('click', evaluateAnswer);
ui.inputAns.addEventListener('keydown', (e) => { if (e.key === 'Enter') evaluateAnswer(); });

ui.btnHelp.addEventListener('click', () => {
  playPageFlipSound();
  revealHelpShortcut();
});
ui.btnSteps.addEventListener('click', () => {
  showingSteps = ui.solutionBox.hidden;
  ui.solutionBox.hidden = !showingSteps;
  ui.btnSteps.textContent = showingSteps ? '📝 Ocultar Passo a Passo' : '📝 Ver Passo a Passo';

  // Consultar o passo a passo antes de acertar trava o exercício: não pontua e não vale para sequência
  if (showingSteps && !solvedCurrent && !usedStepHelp) {
    usedStepHelp = true;
    ui.inputAns.disabled = true;
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Bloqueado';
    if (stats.streak > 0) {
      stats.streak = 0;
      saveStats(stats);
      renderStats(false);
    }
    ui.feedback.hidden = false;
    ui.feedback.className = 'ex-feedback is-info';
    ui.fbTitle.textContent = 'Passo a passo consultado (sem pontuação)';
    ui.fbDetail.textContent = 'Este exercício não pontua nem conta para a sequência. Avance para o próximo exercício para continuar pontuando.';
  }

  if (currentEx) {
    if (showingSteps) playWriteSound();
    cancelSketchAnimation(ui.canvas);
    ui.dataChips.classList.remove('is-pending');
    doodles.refreshBase(ui.canvas, currentEx, { highlightSteps: showingSteps });
  }
});

let lastCanvasW = 0;
const ro = new ResizeObserver(() => {
  const w = ui.canvas.clientWidth;
  if (!currentEx || !w || w === lastCanvasW) return;
  lastCanvasW = w;
  cancelSketchAnimation(ui.canvas);
  ui.dataChips.classList.remove('is-pending');
  doodles.refreshBase(ui.canvas, currentEx, { highlightSteps: showingSteps });
});
ro.observe(ui.canvas.parentElement);

renderStats(false);
getCurrentProfile().then(() => {
  const synced = loadStats();
  if (synced.solved > stats.solved) stats.solved = synced.solved;
  renderStats(false);
});
initDeskTools({
  onSendToAnswer: (valStr) => {
    if (!ui.inputAns.disabled) {
      ui.inputAns.value = valStr;
      ui.inputAns.focus();
    }
  },
});
lastCanvasW = ui.canvas.clientWidth;
(document.fonts?.ready || Promise.resolve()).then(() => {
  lastCanvasW = ui.canvas.clientWidth;
  startExercise(false);
});
