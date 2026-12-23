import { recordPhaseVisit } from '../hub.js';
import { enforcePhaseAccess } from '../phaseLocks.js';
enforcePhaseAccess('fase1');
import { generateExercise, diagnoseExerciseError, fmtBR } from './exerciseGenerator.js';
import { animateSketch, cancelSketchAnimation } from './sketchAnimator.js';
import { buildHighlightedStepsHtml } from './sketchHighlights.js';
import { createSketchDoodleLoop } from './sketchDoodles.js';
import { initDeskTools } from './sciCalc.js';
import { playWriteSound, playPageFlipSound, playRewardSound } from './paperAudio.js';
import { getCurrentProfile, syncLocalUnlockToCloud, isAdminSession, addBonusScore } from '../supabaseClient.js';
import { F1_EXERCISES_BASE, readScopedJson, writeScopedJson } from '../userStorage.js';
import { createStudyFlow, createStudyFlowUi } from '../activeRecallQueue.js';
import { generateMentalBreather } from '../mentalBreatherDrills.js';
import { createStreakFeedback } from '../streakFeedback.js';
import { createMissionTracker } from '../missionTracker.js';
import { createCroqui3dViewer } from '../croqui3dViewer.js';
import { createSmartExerciseEngine, F1_SMART_CATEGORIES } from '../smartExerciseEngine.js';
import { createSmartExerciseUi } from '../smartExerciseUi.js';
import { createAttemptTracker } from '../researchTelemetry.js';
import { initExerciseTabGuard } from '../tabIntegrityGuard.js';
import { confirmRevealSteps } from '../stepsWarningModal.js';

/**
 * ExercisesApp — Controlador do Caderno de Exercícios Didáticos da Fase 01.
 * Gerencia as 4 situações zenitais aleatórias, croqui em folha de caderno espiral,
 * sequência de acertos (streak) + pontuação, e liberação opcional do atalho TopoLab 3D
 * somente após a 1ª tentativa ou clique em "Preciso de ajuda".
 */

recordPhaseVisit('fase1');

const loadStats = () => readScopedJson(F1_EXERCISES_BASE, { score: 0, streak: 0, bestStreak: 0, solved: 0 });
const saveStats = (st) => writeScopedJson(F1_EXERCISES_BASE, st);

const $ = (id) => document.getElementById(id);

const ui = {
  statPractice: $('ex-stat-practice'), statStreak: $('ex-stat-streak'), statBest: $('ex-stat-best'), statScore: $('ex-stat-score'),
  title: $('ex-title'), prompt: $('ex-prompt'), dataChips: $('ex-data-chips'), canvas: $('ex-sketch-canvas'),
  btnSkip: $('btn-ex-skip'), btnHelp: $('btn-ex-help'), helpPanel: $('ex-help-panel'), linkTopolab: $('link-ex-topolab'),
  btnSteps: $('btn-ex-steps'), solutionBox: $('ex-solution-box'), inputAns: $('ex-input-ans'), btnCheck: $('btn-ex-check'),
  feedback: $('ex-feedback'), fbTitle: $('ex-fb-title'), fbDetail: $('ex-fb-detail'), btnNext: $('btn-ex-next'),
};
const tel = createAttemptTracker({ phase: 'fase1', mode: 'exercicios', stageEl: ui.canvas.parentElement });
const tabGuard = initExerciseTabGuard({ mountBeforeEl: document.querySelector('.ex-head-row') });

const stats = loadStats();
const doodles = createSketchDoodleLoop();
const croqui3d = createCroqui3dViewer({ wrapEl: ui.canvas.parentElement, canvas2dEl: ui.canvas });
let currentEx = null;
let attempts = 0;
let solvedCurrent = false;
let showingSteps = false;
let usedStepHelp = false;
let usedHelpOnCurrent = false;
const studyFlow = createStudyFlow('topolab_recall_f1_ex');
const flowUi = createStudyFlowUi({
  headRowEl: document.querySelector('.ex-head-row'),
  promptEl: ui.prompt,
  stageEl: ui.canvas.parentElement,
});
const ansLabelEl = document.querySelector('label[for="ex-input-ans"]');
const ansUnitEl = ui.inputAns.nextElementSibling;
const streakFx = createStreakFeedback({ streakEl: ui.statStreak, scoreEl: ui.statScore, anchorEl: ui.btnCheck });
const missions = createMissionTracker({
  storageKey: 'topolab_missions_f1_ex',
  mode: 'certification',
  mountEl: $('mission-bar'),
  practiceUrl: 'fase1-pratica.html',
  getContext: () => ({ pendingRecall: studyFlow.getPendingCount(), challengesUnlocked: false }),
  onReward: (pts) => { stats.score += pts; saveStats(stats); renderStats(false); addBonusScore(pts); },
});
const smartEngine = createSmartExerciseEngine({
  storageKey: 'topolab_smart_f1_ex', categories: F1_SMART_CATEGORIES, isAdminFn: isAdminSession,
  onChecklistBonus: (pts) => { stats.score += pts; saveStats(stats); renderStats(false); addBonusScore(pts); },
});
const smartUi = createSmartExerciseUi({
  engine: smartEngine, missionBarEl: $('mission-bar'), headRowEl: document.querySelector('.ex-head-row'),
  promptEl: ui.prompt, btnSkip: ui.btnSkip, btnHelp: ui.btnHelp,
});

const PRACTICE_UNLOCK_TARGET = 10;

function renderStats(popStreak = false) {
  const isAdm = isAdminSession(), solved = Math.min(PRACTICE_UNLOCK_TARGET, stats.solved || 0);
  if (ui.statPractice) {
    ui.statPractice.classList.remove('is-locked'); ui.statPractice.removeAttribute('aria-disabled');
    ui.statPractice.href = 'fase1-pratica.html';
    ui.statPractice.textContent = isAdm ? '🛡️ Prática 3D (ADM) →' : solved >= PRACTICE_UNLOCK_TARGET ? '🧭 Prática 3D ✓' : `🧭 Prática 3D (${solved}/${PRACTICE_UNLOCK_TARGET})`;
    ui.statPractice.title = 'Abrir Prática de Campo 3D da Fase 01 (liberada)';
  }
  ui.statStreak.textContent = `🔥 Sequência: ${stats.streak}`; ui.statBest.textContent = `🏆 Recorde: ${stats.bestStreak}`; ui.statScore.textContent = `⭐ ${stats.score} pts`;
  streakFx.applyTier(stats.streak);
  if (popStreak) { ui.statStreak.classList.remove('is-pop'); void ui.statStreak.offsetWidth; ui.statStreak.classList.add('is-pop'); }
}

function revealHelpShortcut() {
  ui.btnHelp.hidden = true;
  ui.helpPanel.hidden = false;
}

function startExercise(playFlip = false, excludeSit = null) {
  tabGuard.resetQuestionGuard();
  const dir = studyFlow.pickNextDirective({ excludeSkillKey: excludeSit });
  const isBreather = dir.mode === 'breather';
  let forcedSit = null, pickedMeta = null;
  if (!isBreather) {
    pickedMeta = smartEngine.pickNext({ forceType: dir.mode === 'recall' ? dir.skillKey : null, excludeType: excludeSit });
    forcedSit = smartEngine.pickTypeForCategory(pickedMeta.cat, excludeSit);
  }
  currentEx = isBreather ? generateMentalBreather() : generateExercise(forcedSit, excludeSit);
  currentEx.isRecall = dir.mode === 'recall';
  if (!isBreather) tel.start(currentEx.situation, { wasBoomerang: pickedMeta?.isBoomerang, wasReview: currentEx.isRecall });
  attempts = 0;
  solvedCurrent = false;
  showingSteps = false;
  usedStepHelp = false;
  usedHelpOnCurrent = false;

  if (playFlip) playPageFlipSound();
  doodles.stop();
  cancelSketchAnimation(ui.canvas);

  ui.inputAns.value = '';
  ui.inputAns.disabled = false;
  ui.btnCheck.disabled = false;
  ui.btnCheck.textContent = 'Corrigir';
  ui.feedback.hidden = true;
  ui.feedback.className = 'ex-feedback';
  flowUi.updateQueue(studyFlow.getPendingCount());

  if (isBreather) {
    croqui3d.setExercise(null);
    ui.title.textContent = currentEx.title;
    ui.prompt.textContent = currentEx.promptText;
    ui.dataChips.innerHTML = '';
    ui.dataChips.classList.remove('is-pending');
    if (ansLabelEl) ansLabelEl.textContent = currentEx.askLabel || '? =';
    if (ansUnitEl) ansUnitEl.textContent = currentEx.unit || '';
    ui.btnHelp.hidden = true;
    ui.helpPanel.hidden = true;
    flowUi.setMode('breather', currentEx);
    smartUi.render({ isBreather: true });
    ui.inputAns.focus();
    return;
  }

  if (ansLabelEl) ansLabelEl.textContent = 'H =';
  if (ansUnitEl) ansUnitEl.textContent = 'm';
  flowUi.setMode(dir.mode === 'recall' ? 'recall' : 'normal');
  smartUi.render({ isBreather: false });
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
  const stepsLbl = ui.btnSteps.querySelector('span');
  if (stepsLbl) stepsLbl.textContent = 'Ver Passo a Passo';
  ui.solutionBox.innerHTML = buildHighlightedStepsHtml(currentEx);
  croqui3d.setExercise(currentEx);

  animateSketch(ui.canvas, currentEx, {
    eraseFirst: false,
    sound: true,
    onLabelsStart: () => ui.dataChips.classList.remove('is-pending'),
    onDone: () => {
      if (currentEx && !currentEx.isBreather) doodles.start(ui.canvas, currentEx, { highlightSteps: showingSteps });
    },
  });
  ui.inputAns.focus();
}

function evaluateAnswer() {
  if (solvedCurrent || usedStepHelp || !currentEx) return;
  const raw = ui.inputAns.value.replace(/−/g, '-').replace(',', '.').trim();
  const ans = Number(raw);
  const isBreather = Boolean(currentEx.isBreather);
  if (!raw || !Number.isFinite(ans) || (!isBreather && ans <= 0)) {
    ui.feedback.hidden = false;
    ui.feedback.className = 'ex-feedback is-err';
    ui.fbTitle.textContent = 'Digite um valor numérico válido.';
    ui.fbDetail.textContent = isBreather ? 'Exemplo: 45 ou -15' : 'Exemplo: 24,80';
    return;
  }

  attempts += 1;
  playWriteSound();
  if (!isBreather) revealHelpShortcut();

  const targetVal = isBreather ? currentEx.answer : currentEx.answerH;
  const tol = isBreather ? (currentEx.tolerance ?? 0.01) : 0.18;
  const isOk = Math.abs(ans - targetVal) <= tol;

  ui.feedback.hidden = false;
  if (isOk) {
    solvedCurrent = true;
    ui.inputAns.disabled = true;
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Correto ✓';

    if (tabGuard.isTainted()) {
      if (!isBreather) tel.logAttempt(true, '', { consultedLabTab: true });
      ui.feedback.className = 'ex-feedback is-ok';
      ui.fbTitle.textContent = isBreather
        ? `✓ Correto! ${currentEx.askLabel} ${fmtBR(targetVal, 2)}${currentEx.unit || ''} (+0 pts · Laboratório aberto para consulta)`
        : `✓ Correto! H = ${fmtBR(currentEx.answerH, 2)} m (+0 pts · Laboratório aberto para consulta)`;
      ui.fbDetail.textContent = tabGuard.isLabOpen()
        ? 'Questão contabilizada apenas como treino. Feche o Laboratório para voltar a pontuar no Ranking na próxima!'
        : 'Laboratório fechado! Avance para o próximo exercício para voltar a pontuar no Ranking.';
      return;
    }

    const firstTry = attempts === 1;
    const flowRes = studyFlow.recordResult({
      skillKey: currentEx.situation, isCorrect: true, usedHelp: !firstTry, isChallenge: false, isBreather,
    });
    flowUi.updateQueue(studyFlow.getPendingCount());

    if (isBreather) {
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
      stats.score += 5;
      saveStats(stats);
      renderStats(false);
      streakFx.onHit({ points: 5, newStreak: stats.streak, isBreather: true });
      missions.recordEvent({ isCorrect: true, usedHelp: usedHelpOnCurrent, isChallenge: false, isBreather: true, masteredRecall: flowRes.masteredRecall, newStreak: stats.streak });
      addBonusScore(5, stats.bestStreak);
      ui.feedback.className = 'ex-feedback is-ok';
      ui.fbTitle.textContent = `✓ Correto! ${currentEx.askLabel} ${fmtBR(targetVal, 2)}${currentEx.unit || ''} (+5 pts)`;
      ui.fbDetail.textContent = `☕ ${currentEx.feedback}`;
      return;
    }

    stats.solved += 1;
    if (firstTry) {
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
    }
    const smartRes = smartEngine.recordCorrect(currentEx.situation, usedStepHelp);
    tel.logAttempt(true);
    const baseGained = firstTry ? 100 + (stats.streak - 1) * 20 : 60;
    const gained = Math.round(baseGained * smartRes.scoreMult) + (flowRes.masteredRecall ? 10 : 0);
    stats.score += gained;
    saveStats(stats);
    renderStats(false);
    smartUi.render({ isBreather: false });
    streakFx.onHit({ points: gained, newStreak: stats.streak, masteredRecall: flowRes.masteredRecall });
    missions.recordEvent({ isCorrect: true, usedHelp: usedHelpOnCurrent, isChallenge: false, isBreather: false, masteredRecall: flowRes.masteredRecall, newStreak: stats.streak });
    addBonusScore(gained, stats.bestStreak);
    if (stats.solved >= PRACTICE_UNLOCK_TARGET) syncLocalUnlockToCloud(1);

    ui.feedback.className = 'ex-feedback is-ok';
    const justUnlocked = stats.solved === PRACTICE_UNLOCK_TARGET;
    ui.fbTitle.textContent = justUnlocked
      ? `🎉 Prática de Campo Desbloqueada! H = ${fmtBR(currentEx.answerH, 2)} m (+${gained} pts)`
      : `Excelente! H = ${fmtBR(currentEx.answerH, 2)} m (+${gained} pts)`;
    ui.fbDetail.textContent = flowRes.masteredRecall
      ? '🎉 Tema dominado sem ajuda! Removido da fila de revisão (+10 pts bônus).'
      : justUnlocked
        ? 'Você concluiu 10 exercícios! O botão "Começar Prática" já está liberado no topo e no Menu da Fase 01.'
        : firstTry
          ? `Acertou de primeira! Sequência atual: ${stats.streak} acerto(s) seguido(s).`
          : 'Resposta correta! Clique em "Próximo Exercício" para tentar acertar de primeira e aumentar sua sequência.';
    return;
  }

  // Erro
  if (!isBreather) {
    smartEngine.recordWrong(currentEx.situation);
    studyFlow.recordResult({ skillKey: currentEx.situation, isCorrect: false, usedHelp: false });
    flowUi.updateQueue(studyFlow.getPendingCount());
    const prevStreak = stats.streak;
    stats.streak = 0;
    saveStats(stats);
    renderStats(false);
    streakFx.onMiss({ prevStreak, bestStreak: stats.bestStreak });
    missions.recordEvent({ isCorrect: false, isBreather: false, newStreak: 0 });
  }

  const diagErr = isBreather ? 'Tente novamente de cabeça — confira a operação e o sinal!' : diagnoseExerciseError(currentEx, ans);
  if (!isBreather) tel.logAttempt(false, diagErr);
  ui.feedback.className = 'ex-feedback is-err';
  ui.fbTitle.textContent = isBreather ? '✗ Não bateu.' : `Ainda não bateu (sua resposta: ${fmtBR(ans, 2)} m).`;
  ui.fbDetail.textContent = diagErr;
}

// Eventos
ui.btnSkip.addEventListener('click', () => {
  if (!smartEngine.canSkip()) return;
  const prevSit = currentEx?.isBreather ? null : currentEx?.situation;
  if (prevSit) { tel.logSkip(); smartEngine.recordSkip(prevSit); studyFlow.skipSkill(prevSit); }
  if (stats.streak > 0) { stats.streak = 0; saveStats(stats); renderStats(false); }
  startExercise(true, prevSit);
});
ui.btnNext.addEventListener('click', () => startExercise(true));
ui.btnCheck.addEventListener('click', evaluateAnswer);
ui.inputAns.addEventListener('keydown', (e) => { if (e.key === 'Enter') evaluateAnswer(); });

ui.btnHelp.addEventListener('click', () => {
  usedHelpOnCurrent = true;
  tel.markHelp('hint');
  playPageFlipSound();
  revealHelpShortcut();
});
ui.btnSteps.addEventListener('click', async () => {
  const willShow = ui.solutionBox.hidden;
  if (willShow && !solvedCurrent && !usedStepHelp && !(await confirmRevealSteps())) return;
  showingSteps = willShow;
  ui.solutionBox.hidden = !showingSteps;
  const stepsLbl = ui.btnSteps.querySelector('span');
  if (stepsLbl) stepsLbl.textContent = showingSteps ? 'Ocultar Passo a Passo' : 'Ver Passo a Passo';

  // Consultar o passo a passo antes de acertar trava o exercício: não pontua e não vale para sequência
  if (showingSteps && !solvedCurrent && !usedStepHelp) {
    usedStepHelp = true;
    tel.markHelp('steps');
    smartEngine.recordUsedSteps(currentEx?.situation);
    studyFlow.recordResult({ skillKey: currentEx?.situation, isCorrect: false, usedHelp: true });
    smartUi.render({ isBreather: false });
    flowUi.updateQueue(studyFlow.getPendingCount());
    ui.inputAns.disabled = true;
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Bloqueado';
    if (stats.streak > 0) {
      const prevStreak = stats.streak;
      stats.streak = 0;
      saveStats(stats);
      renderStats(false);
      streakFx.onMiss({ prevStreak, bestStreak: stats.bestStreak });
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
  Object.assign(stats, loadStats());
  studyFlow.reload();
  flowUi.updateQueue(studyFlow.getPendingCount());
  missions.reload();
  smartEngine.reload();
  smartUi.render({ isBreather: Boolean(currentEx?.isBreather) });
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
