import {
  generateAltimetryExercise,
  diagnoseAltimetryAnswer,
  ALTIMETRY_HELP_FORMULAS,
  fmtBR,
} from './altimetryExerciseGenerator.js';
import { initDeskTools } from '../fase1/sciCalc.js';
import { playPageFlipSound, playRewardSound, playChallengeStampSound } from '../fase1/paperAudio.js';
import { animateSvgSketch } from '../fase1/svgSketchAnimator.js';
import { recordPhaseVisit } from '../hub.js';
import { enforcePhaseAccess } from '../phaseLocks.js';
import { initAuthUi } from '../authUi.js';
import { addBonusScore, getCurrentProfile, isAdminSession } from '../supabaseClient.js';
import { F2_ALT_EXERCISES_BASE, readScopedJson, writeScopedJson } from '../userStorage.js';
import { createStudyFlow, createStudyFlowUi } from '../activeRecallQueue.js';
import { generateMentalBreather } from '../mentalBreatherDrills.js';
import { createStreakFeedback } from '../streakFeedback.js';
import { createMissionTracker } from '../missionTracker.js';

/**
 * AltimetryExercisesApp — Controlador do Caderno de Exercícios da Fase 02 (`altimetria-exercicios.html`).
 * Sorteia os 4 tipos de Altimetria, persiste acertos/sequência/pontos isolados por usuário
 * (`topolab_f2_alt_exercises_v1`) e libera a Prática de Campo 3D após 10 acertos ou em modo ADM.
 */

const PRACTICE_UNLOCK_TARGET = 10;
const DEFAULT_STATS = { solved: 0, streak: 0, bestStreak: 0, score: 0 };

function readStats() {
  const s = readScopedJson(F2_ALT_EXERCISES_BASE, DEFAULT_STATS);
  return {
    solved: Math.max(0, Number(s.solved) || 0),
    streak: Math.max(0, Number(s.streak) || 0),
    bestStreak: Math.max(0, Number(s.bestStreak) || 0),
    score: Math.max(0, Number(s.score) || 0),
  };
}
const saveStats = (st) => writeScopedJson(F2_ALT_EXERCISES_BASE, st);

function parseSignedNumber(text) {
  const cleaned = String(text || '').trim().replace(/−/g, '-').replace(/,/g, '.').replace(/\s+/g, '');
  if (!cleaned) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

function initApp() {
  const $ = (id) => document.getElementById(id);
  const ui = {
    sheet: $('alt-sheet'),
    stamp: $('alt-challenge-stamp'),
    hardPill: $('alt-hard-pill'),
    statPractice: $('alt-stat-practice'),
    statStreak: $('alt-stat-streak'),
    statScore: $('alt-stat-score'),
    title: $('alt-title'),
    prompt: $('alt-prompt'),
    svgContent: $('alt-svg-content'),
    askLabel: $('alt-ask-label'),
    inputAns: $('alt-input-ans'),
    unit: $('alt-unit'),
    btnSkip: $('btn-alt-skip'),
    btnCheck: $('btn-alt-check'),
    btnNext: $('btn-alt-next'),
    feedback: $('alt-feedback'),
    fbTitle: $('alt-fb-title'),
    fbDetail: $('alt-fb-detail'),
    btnHelp: $('btn-alt-help'),
    helpBackdrop: $('alt-help-backdrop'),
    btnHelpClose: $('btn-alt-help-close'),
    helpRules: $('alt-help-rules'),
    btnShowSteps: $('btn-alt-show-steps'),
    solutionBox: $('alt-solution-box'),
  };

  let stats = readStats();
  let currentEx = null;
  let finishedCurrent = false;
  let usedFormulaHelp = false;
  let revealedSteps = false;
  const studyFlow = createStudyFlow('topolab_recall_f2_alt_ex');
  const flowUi = createStudyFlowUi({
    headRowEl: document.querySelector('.ex-head-row'),
    promptEl: ui.prompt,
    stageEl: $('alt-svg-wrap'),
  });
  const streakFx = createStreakFeedback({ streakEl: ui.statStreak, scoreEl: ui.statScore, anchorEl: ui.btnCheck });
  const missions = createMissionTracker({
    storageKey: 'topolab_missions_f2_alt',
    mode: 'certification',
    mountEl: $('mission-bar'),
    practiceUrl: 'altimetria-pratica.html',
    getContext: () => ({ pendingRecall: studyFlow.getPendingCount(), challengesUnlocked: true }),
    onReward: (pts) => { stats.score += pts; saveStats(stats); renderStats(false); addBonusScore(pts); },
  });

  // Popula as fórmulas secas no modal de ajuda
  ui.helpRules.innerHTML = ALTIMETRY_HELP_FORMULAS
    .map((f) => `<li><strong>${f.label}:</strong> <code>${f.formula}</code></li>`)
    .join('');

  function renderStats(pop = false) {
    const isAdm = isAdminSession();
    const clamped = Math.min(PRACTICE_UNLOCK_TARGET, stats.solved);
    const unlocked = isAdm || stats.solved >= PRACTICE_UNLOCK_TARGET;

    ui.statPractice.classList.toggle('is-locked', !unlocked);
    ui.statPractice.setAttribute('aria-disabled', String(!unlocked));
    if (unlocked) {
      ui.statPractice.href = 'altimetria-pratica.html';
      ui.statPractice.textContent = isAdm ? '🛡️ Prática 3D (ADM) →' : '🧭 Começar Prática →';
      ui.statPractice.title = 'Abrir Prática de Campo 3D da Fase 02 (Altimetria & Mira Falante)';
    } else {
      ui.statPractice.removeAttribute('href');
      ui.statPractice.textContent = `🔒 Prática: ${clamped}/${PRACTICE_UNLOCK_TARGET}`;
      ui.statPractice.title = `Conclua ${PRACTICE_UNLOCK_TARGET - clamped} exercício(s) para liberar a Prática de Campo 3D`;
    }

    ui.statStreak.textContent = `🔥 Sequência: ${stats.streak}`;
    ui.statScore.textContent = `⭐ ${stats.score} pts`;
    streakFx.applyTier(stats.streak);
    if (pop) {
      ui.statStreak.classList.remove('is-pop');
      void ui.statStreak.offsetWidth;
      ui.statStreak.classList.add('is-pop');
    }
  }

  function applyChallengeEffects(isChallenge) {
    ui.sheet?.classList.remove('sheet-challenge', 'is-impact');
    ui.stamp?.classList.remove('is-slamming');
    if (ui.hardPill) ui.hardPill.hidden = !isChallenge;
    if (!isChallenge) {
      if (ui.stamp) ui.stamp.hidden = true;
      return;
    }
    if (ui.stamp) {
      ui.stamp.hidden = false;
      void ui.stamp.offsetWidth;
      ui.stamp.classList.add('is-slamming');
    }
    if (ui.sheet) {
      void ui.sheet.offsetWidth;
      ui.sheet.classList.add('sheet-challenge', 'is-impact');
    }
    playChallengeStampSound();
  }

  function startExercise(withErase = false) {
    const dir = studyFlow.pickNextDirective();
    const isBreather = dir.mode === 'breather';
    currentEx = isBreather ? generateMentalBreather() : generateAltimetryExercise(dir.mode === 'recall' ? dir.skillKey : null);
    currentEx.isRecall = dir.mode === 'recall';
    finishedCurrent = false;
    usedFormulaHelp = false;
    revealedSteps = false;

    if (isBreather) {
      ui.title.textContent = currentEx.title;
      ui.prompt.textContent = currentEx.promptText;
      ui.askLabel.textContent = currentEx.askLabel || '? =';
      ui.unit.textContent = currentEx.unit || '';
      applyChallengeEffects(false);
      flowUi.setMode('breather', currentEx);
    } else {
      const numStr = String(currentEx.number).padStart(2, '0');
      ui.title.textContent = `Exercício #${numStr} — ${currentEx.title}`;
      ui.prompt.textContent = currentEx.prompt;
      ui.askLabel.textContent = currentEx.askLabel;
      ui.unit.textContent = currentEx.unit;
      flowUi.setMode(dir.mode === 'recall' ? 'recall' : 'normal');
      const isChal = Boolean(currentEx.isChallenge);
      if (!isChal) applyChallengeEffects(false);
      else {
        ui.sheet?.classList.remove('sheet-challenge', 'is-impact');
        if (ui.stamp) ui.stamp.hidden = true;
        if (ui.hardPill) ui.hardPill.hidden = false;
      }
      animateSvgSketch(ui.svgContent, currentEx.svg, {
        erasePrev: withErase,
        onDone: () => { if (isChal) applyChallengeEffects(true); },
      });
    }
    if (ui.btnHelp) ui.btnHelp.hidden = isBreather;
    flowUi.updateQueue(studyFlow.getPendingCount());

    ui.inputAns.value = '';
    ui.inputAns.disabled = false;
    ui.btnCheck.disabled = false;
    ui.btnCheck.textContent = 'Corrigir';
    ui.feedback.hidden = true;
    ui.feedback.className = 'ex-feedback';
    ui.solutionBox.hidden = true;
    ui.solutionBox.innerHTML = '';
    ui.inputAns.focus();
  }

  function checkAnswer() {
    if (!currentEx || finishedCurrent || revealedSteps) return;
    const val = parseSignedNumber(ui.inputAns.value);
    ui.feedback.hidden = false;

    if (val === null) {
      ui.feedback.className = 'ex-feedback is-err';
      ui.fbTitle.textContent = 'Digite um número válido (pode usar sinal negativo para Δh).';
      ui.fbDetail.textContent = '';
      return;
    }

    const isBreather = Boolean(currentEx.isBreather);
    const tol = isBreather ? (currentEx.tolerance ?? 0.01) : currentEx.tol;
    const diff = Math.abs(val - currentEx.answer);
    if (diff <= tol) {
      finishedCurrent = true;
      ui.inputAns.disabled = true;
      ui.btnCheck.disabled = true;
      ui.btnCheck.textContent = 'Correto ✓';

      const isChal = Boolean(currentEx.isChallenge);
      const flowRes = studyFlow.recordResult({
        skillKey: currentEx.type, isCorrect: true, usedHelp: usedFormulaHelp, isChallenge: isChal, isBreather,
      });
      flowUi.updateQueue(studyFlow.getPendingCount());

      const basePts = isBreather ? 5 : (isChal ? (usedFormulaHelp ? 20 : 35) : (usedFormulaHelp ? 10 : 20));
      const pts = basePts + (flowRes.masteredRecall ? 10 : 0);
      if (!isBreather) stats.solved += 1;
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
      stats.score += pts;
      saveStats(stats);
      addBonusScore(pts);
      renderStats(false);
      streakFx.onHit({ points: pts, newStreak: stats.streak, isChallenge: isChal, isBreather, masteredRecall: flowRes.masteredRecall });
      missions.recordEvent({ isCorrect: true, usedHelp: usedFormulaHelp, isChallenge: isChal, isBreather, masteredRecall: flowRes.masteredRecall, newStreak: stats.streak });

      ui.feedback.className = 'ex-feedback is-ok';
      ui.fbTitle.textContent = `✓ Correto! ${currentEx.askLabel} ${fmtBR(currentEx.answer)} ${currentEx.unit || ''} (+${pts} pts)`;
      ui.fbDetail.textContent = isBreather
        ? `☕ ${currentEx.feedback}`
        : flowRes.masteredRecall
          ? '🎉 Tema dominado sem ajuda! Removido da fila de revisão (+10 pts bônus).'
          : stats.solved === PRACTICE_UNLOCK_TARGET
            ? '🎉 10 exercícios concluídos! A Prática de Campo 3D da Fase 02 (Mira Falante) foi desbloqueada!'
            : usedFormulaHelp
              ? `Acertou após consultar as fórmulas (+${pts} pts).`
              : isChal
                ? `★ Desafio de Nivelamento Composto resolvido (+${pts} pts)!`
                : `Acerto direto sem ajuda (+${pts} pts)!`;
      return;
    }

    if (!isBreather) {
      studyFlow.recordResult({ skillKey: currentEx.type, isCorrect: false, usedHelp: usedFormulaHelp, isChallenge: Boolean(currentEx.isChallenge) });
      flowUi.updateQueue(studyFlow.getPendingCount());
      const prevStreak = stats.streak;
      stats.streak = 0;
      saveStats(stats);
      renderStats(false);
      streakFx.onMiss({ prevStreak, bestStreak: stats.bestStreak });
      missions.recordEvent({ isCorrect: false, isBreather: false, newStreak: 0 });
    }
    ui.feedback.className = 'ex-feedback is-err';
    ui.fbTitle.textContent = '✗ Não bateu.';
    ui.fbDetail.textContent = isBreather
      ? 'Tente novamente de cabeça — confira a operação e o sinal!'
      : diagnoseAltimetryAnswer(currentEx, val);
  }

  function openHelpModal() {
    usedFormulaHelp = true;
    playPageFlipSound();
    ui.helpBackdrop.hidden = false;
  }

  function closeHelpModal() { ui.helpBackdrop.hidden = true; }

  ui.btnShowSteps.addEventListener('click', () => {
    if (!currentEx) return;
    revealedSteps = true;
    finishedCurrent = true;
    studyFlow.recordResult({ skillKey: currentEx.type, isCorrect: false, usedHelp: true });
    flowUi.updateQueue(studyFlow.getPendingCount());
    ui.inputAns.disabled = true;
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Resolvido c/ ajuda';
    ui.solutionBox.innerHTML = currentEx.steps.map((s) => `<p>${s}</p>`).join('');
    ui.solutionBox.hidden = false;
    ui.feedback.hidden = false;
    ui.feedback.className = 'ex-feedback';
    ui.fbTitle.textContent = 'Passo a passo consultado (não pontua nesta questão).';
    ui.fbDetail.textContent = 'Avance para o próximo exercício para continuar acumulando acertos e pontos.';
  });

  ui.btnHelp.addEventListener('click', openHelpModal);
  ui.btnHelpClose.addEventListener('click', closeHelpModal);
  ui.helpBackdrop.addEventListener('click', (e) => { if (e.target === ui.helpBackdrop) closeHelpModal(); });
  window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ui.helpBackdrop.hidden) closeHelpModal(); });

  ui.btnSkip.addEventListener('click', () => startExercise(true));
  ui.btnNext.addEventListener('click', () => startExercise(true));
  ui.btnCheck.addEventListener('click', checkAnswer);
  ui.inputAns.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(); });

  initDeskTools({
    onSendToAnswer: (valStr) => {
      if (!ui.inputAns.disabled) { ui.inputAns.value = valStr; ui.inputAns.focus(); }
    },
  });

  initAuthUi({
    mountEl: $('alt-ex-auth-slot'),
    theme: 'dark',
    onProfileSync: () => { stats = readStats(); studyFlow.reload(); flowUi.updateQueue(studyFlow.getPendingCount()); missions.reload(); renderStats(false); },
  });

  renderStats(false);
  getCurrentProfile().then(() => { stats = readStats(); studyFlow.reload(); flowUi.updateQueue(studyFlow.getPendingCount()); missions.reload(); renderStats(false); });
  startExercise(false);
}

enforcePhaseAccess('altimetria').then((ok) => {
  if (!ok) return;
  recordPhaseVisit('altimetria');
  initApp();
});
