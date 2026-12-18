import { recordPhaseVisit } from '../hub.js';
import { generateExercise, diagnoseExerciseError, buildSolutionSteps, fmtBR } from './exerciseGenerator.js';
import { renderExerciseSketch } from './sketchDraw.js';
import { playWriteSound, playPageFlipSound, playRewardSound } from './paperAudio.js';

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
let currentEx = null;
let attempts = 0;
let solvedCurrent = false;

function renderStats(popStreak = false) {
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

  if (playFlip) playPageFlipSound();

  ui.title.textContent = currentEx.meta.title;
  ui.prompt.textContent = currentEx.meta.prompt;
  ui.dataChips.innerHTML = currentEx.dataChips
    .map((txt) => `<span class="ex-data-chip">${txt}</span>`)
    .join('');

  // Esconde ajuda/TopoLab 3D no início de cada exercício (só libera após 1ª tentativa ou "Preciso de ajuda")
  ui.btnHelp.hidden = false;
  ui.helpPanel.hidden = true;
  ui.solutionBox.hidden = true;
  ui.solutionBox.innerHTML = buildSolutionSteps(currentEx).map((line) => `<div>${line}</div>`).join('');

  ui.inputAns.value = '';
  ui.inputAns.disabled = false;
  ui.btnCheck.disabled = false;
  ui.btnCheck.textContent = 'Corrigir';
  ui.feedback.hidden = true;
  ui.feedback.className = 'ex-feedback';

  renderExerciseSketch(ui.canvas, currentEx);
  ui.inputAns.focus();
}

function evaluateAnswer() {
  if (solvedCurrent || !currentEx) return;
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

    ui.feedback.className = 'ex-feedback is-ok';
    ui.fbTitle.textContent = `Excelente! H = ${fmtBR(currentEx.answerH, 2)} m (+${gained} pts)`;
    ui.fbDetail.textContent = firstTry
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
  ui.solutionBox.hidden = !ui.solutionBox.hidden;
  ui.btnSteps.textContent = ui.solutionBox.hidden ? '📝 Ver Passo a Passo' : '📝 Ocultar Passo a Passo';
});

const ro = new ResizeObserver(() => {
  if (currentEx) renderExerciseSketch(ui.canvas, currentEx);
});
ro.observe(ui.canvas.parentElement);

renderStats(false);
startExercise(false);
document.fonts?.ready.then(() => {
  if (currentEx) renderExerciseSketch(ui.canvas, currentEx);
});
