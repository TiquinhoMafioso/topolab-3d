import { generateAltimetryExercise, diagnoseAltimetryAnswer, fmtBR } from './altimetryExerciseGenerator.js';
import { buildAltimetryStepsHtml, applyAltimetrySvgHighlights, clearAltimetrySvgHighlights } from './altimetrySketchHighlights.js';
import { createAltimetryCroqui3d } from './altimetryCroqui3d.js';
import { createAltimetryLevelingCroqui3d } from './altimetryLevelingCroqui3d.js';
import { initDeskTools } from '../fase1/sciCalc.js';
import { playPageFlipSound, playChallengeStampSound } from '../fase1/paperAudio.js';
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
import { createSmartExerciseEngine, F2_SMART_CATEGORIES } from '../smartExerciseEngine.js';
import { createSmartExerciseUi } from '../smartExerciseUi.js';
import { createAttemptTracker } from '../researchTelemetry.js';
import { initExerciseTabGuard } from '../tabIntegrityGuard.js';
import { confirmRevealSteps } from '../stepsWarningModal.js';

/**
 * AltimetryExercisesApp — Controlador do Caderno de Exercícios da Fase 02 (`altimetria-exercicios.html`).
 * Sorteia os 4 tipos de Altimetria, exibe ajuda inline com Passo a Passo colorido sincronizado
 * ao croqui SVG (idêntico à Fase 01) e persiste progresso isolado por usuário.
 */

const PRACTICE_UNLOCK_TARGET = 10;
const DEFAULT_STATS = { solved: 0, streak: 0, bestStreak: 0, score: 0 };

function readStats() {
  const s = readScopedJson(F2_ALT_EXERCISES_BASE, DEFAULT_STATS);
  return { solved: Math.max(0, Number(s.solved) || 0), streak: Math.max(0, Number(s.streak) || 0), bestStreak: Math.max(0, Number(s.bestStreak) || 0), score: Math.max(0, Number(s.score) || 0) };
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
    sheet: $('alt-sheet'), stamp: $('alt-challenge-stamp'), hardPill: $('alt-hard-pill'),
    statPractice: $('alt-stat-practice'), statStreak: $('alt-stat-streak'), statScore: $('alt-stat-score'),
    title: $('alt-title'), prompt: $('alt-prompt'), dataChips: $('alt-data-chips'), svgContent: $('alt-svg-content'),
    askLabel: $('alt-ask-label'), inputAns: $('alt-input-ans'), unit: $('alt-unit'),
    secondWrap: $('alt-second-wrap'), askLabel2: $('alt-ask-label2'), inputAns2: $('alt-input-ans2'), unit2: $('alt-unit2'),
    btnSkip: $('btn-alt-skip'), btnCheck: $('btn-alt-check'), btnNext: $('btn-alt-next'),
    feedback: $('alt-feedback'), fbTitle: $('alt-fb-title'), fbDetail: $('alt-fb-detail'),
    btnHelp: $('btn-alt-help'), helpPanel: $('alt-help-panel'), btnSteps: $('btn-alt-steps'),
    solutionBox: $('alt-solution-box'), linkLab: $('link-alt-lab'),
  };

  let stats = readStats();
  let currentEx = null;
  let finishedCurrent = false;
  let revealedSteps = false;
  let stepsVisible = false;
  let activeInput = ui.inputAns;

  const viewer3d = createAltimetryCroqui3d({ wrapEl: $('alt-svg-wrap'), svgEl: ui.svgContent });
  const leveling3d = createAltimetryLevelingCroqui3d({ wrapEl: $('alt-svg-wrap'), svgEl: ui.svgContent });
  const sync3dViewers = (ex) => {
    const isLev = Boolean(ex && !ex.isBreather && (ex.type === 'nivelamento_simples' || ex.type === 'nivelamento_composto'));
    viewer3d.setExercise(isLev ? null : ex);
    leveling3d.setExercise(isLev ? ex : null);
  };
  const studyFlow = createStudyFlow('topolab_recall_f2_alt_ex');
  studyFlow.skipSkill('mira_reading');
  studyFlow.skipSkill('taqueometria_dh');
  const flowUi = createStudyFlowUi({
    headRowEl: document.querySelector('.ex-head-row'),
    promptEl: ui.prompt,
    stageEl: $('alt-svg-wrap'),
  });
  const streakFx = createStreakFeedback({ streakEl: ui.statStreak, scoreEl: ui.statScore, anchorEl: ui.btnCheck });
  const grantBonus = (pts) => { stats.score += pts; saveStats(stats); renderStats(false); addBonusScore(pts); };
  const missions = createMissionTracker({
    storageKey: 'topolab_missions_f2_alt', mode: 'certification', mountEl: $('mission-bar'), practiceUrl: 'altimetria-pratica.html',
    getContext: () => ({ pendingRecall: studyFlow.getPendingCount(), challengesUnlocked: true }), onReward: grantBonus,
  });
  const smartEngine = createSmartExerciseEngine({ storageKey: 'topolab_smart_f2_alt', categories: F2_SMART_CATEGORIES, isAdminFn: isAdminSession, onChecklistBonus: grantBonus });
  const smartUi = createSmartExerciseUi({ engine: smartEngine, missionBarEl: $('mission-bar'), headRowEl: document.querySelector('.ex-head-row'), promptEl: ui.prompt, btnSkip: ui.btnSkip, btnHelp: ui.btnHelp });
  const tel = createAttemptTracker({ phase: 'fase2', mode: 'exercicios', stageEl: $('alt-svg-wrap') });
  const tabGuard = initExerciseTabGuard({ mountBeforeEl: document.querySelector('.ex-head-row') });

  function renderStats(pop = false) {
    const isAdm = isAdminSession(), clamped = Math.min(PRACTICE_UNLOCK_TARGET, stats.solved);
    ui.statPractice.classList.remove('is-locked'); ui.statPractice.removeAttribute('aria-disabled');
    ui.statPractice.href = 'altimetria-pratica.html';
    ui.statPractice.textContent = isAdm ? '🛡️ Prática 3D (ADM) →' : clamped >= PRACTICE_UNLOCK_TARGET ? '🧭 Prática 3D ✓' : `🧭 Prática 3D (${clamped}/${PRACTICE_UNLOCK_TARGET})`;
    ui.statPractice.title = 'Abrir Prática de Campo 3D da Fase 02 (liberada)';
    ui.statStreak.textContent = `🔥 Sequência: ${stats.streak}`; ui.statScore.textContent = `⭐ ${stats.score} pts`;
    streakFx.applyTier(stats.streak);
    if (pop) { ui.statStreak.classList.remove('is-pop'); void ui.statStreak.offsetWidth; ui.statStreak.classList.add('is-pop'); }
  }

  function applyChallengeEffects(isChallenge) {
    ui.sheet?.classList.remove('sheet-challenge', 'is-impact');
    ui.stamp?.classList.remove('is-slamming');
    if (ui.hardPill) ui.hardPill.hidden = !isChallenge;
    if (!isChallenge) { if (ui.stamp) ui.stamp.hidden = true; return; }
    if (ui.stamp) { ui.stamp.hidden = false; void ui.stamp.offsetWidth; ui.stamp.classList.add('is-slamming'); }
    if (ui.sheet) { void ui.sheet.offsetWidth; ui.sheet.classList.add('sheet-challenge', 'is-impact'); }
    playChallengeStampSound();
  }

  function setStepsVisibility(show) {
    stepsVisible = show;
    ui.solutionBox.hidden = !show;
    const span = ui.btnSteps?.querySelector('span');
    if (span) span.textContent = show ? 'Ocultar Passo a Passo' : 'Ver Passo a Passo';
    if (show && currentEx && !currentEx.isBreather) {
      ui.solutionBox.innerHTML = buildAltimetryStepsHtml(currentEx);
      applyAltimetrySvgHighlights(ui.svgContent, currentEx);
      leveling3d.setStepsHighlight(true);
    } else {
      clearAltimetrySvgHighlights(ui.svgContent);
      leveling3d.setStepsHighlight(false);
    }
  }

  function syncLabLink(ex) {
    if (!ui.linkLab || !ex || ex.isBreather) return;
    const m = ex.meta || {};
    const q = new URLSearchParams();
    if (ex.type === 'nivelamento_simples') {
      q.set('mode', 'simple'); q.set('cotaA', m.cotaA); q.set('re', m.re); q.set('vante', m.vante);
    } else if (ex.type === 'nivelamento_composto') {
      q.set('mode', 'compound'); q.set('cotaA', m.cotaA); q.set('re1', m.re1); q.set('va1', m.va1); q.set('re2', m.re2); q.set('va2', m.va2);
    } else {
      q.set('mode', 'tacheo'); q.set('fs', m.fs); q.set('fi', m.fi); q.set('z', ex.type === 'taqueometria_dh' ? m.zDeg : 90);
    }
    ui.linkLab.href = `altimetria-lab.html?${q.toString()}`;
  }

  function startExercise(withErase = false, excludeType = null) {
    tabGuard.resetQuestionGuard();
    const dir = studyFlow.pickNextDirective({ excludeSkillKey: excludeType });
    const isBreather = dir.mode === 'breather';
    const picked = !isBreather ? smartEngine.pickNext({ forceType: dir.mode === 'recall' ? dir.skillKey : null, excludeType }) : null;
    const forcedType = picked ? smartEngine.pickTypeForCategory(picked.cat, excludeType) : null;
    currentEx = isBreather ? generateMentalBreather() : generateAltimetryExercise(forcedType, excludeType);
    currentEx.isRecall = dir.mode === 'recall';
    if (!isBreather) tel.start(currentEx.type, { wasBoomerang: picked?.isBoomerang, wasReview: currentEx.isRecall });
    finishedCurrent = false;
    revealedSteps = false;
    stepsVisible = false;

    clearAltimetrySvgHighlights(ui.svgContent);
    ui.helpPanel.hidden = true;
    ui.solutionBox.hidden = true;
    ui.solutionBox.innerHTML = '';
    const stepsSpan = ui.btnSteps?.querySelector('span');
    if (stepsSpan) stepsSpan.textContent = 'Ver Passo a Passo';

    if (isBreather) {
      ui.title.textContent = currentEx.title;
      ui.prompt.textContent = currentEx.promptText;
      if (ui.dataChips) { ui.dataChips.hidden = true; ui.dataChips.innerHTML = ''; }
      ui.askLabel.innerHTML = currentEx.askLabel || '? =';
      ui.unit.textContent = currentEx.unit || '';
      applyChallengeEffects(false);
      flowUi.setMode('breather', currentEx);
      sync3dViewers(null);
    } else {
      const numStr = String(currentEx.number).padStart(2, '0');
      ui.title.textContent = `Exercício #${numStr} — ${currentEx.title}`;
      ui.prompt.textContent = currentEx.prompt;
      if (ui.dataChips) {
        const chips = currentEx.dataChips || [];
        ui.dataChips.hidden = chips.length === 0;
        ui.dataChips.innerHTML = chips.map((c) => `<span class="ex-data-chip">${c}</span>`).join('');
      }
      ui.askLabel.innerHTML = currentEx.askHtml || currentEx.askLabel;
      ui.unit.textContent = currentEx.unit;
      syncLabLink(currentEx);
      sync3dViewers(currentEx);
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
        onDone: () => {
          if (isChal) applyChallengeEffects(true);
          if (stepsVisible) applyAltimetrySvgHighlights(ui.svgContent, currentEx);
        },
      });
    }
    if (ui.btnHelp) ui.btnHelp.hidden = isBreather;
    flowUi.updateQueue(studyFlow.getPendingCount());
    smartUi.render({ isBreather });

    ui.inputAns.value = '';
    ui.inputAns.disabled = false;
    const dual = !isBreather && currentEx.dualAnswer;
    if (ui.secondWrap) ui.secondWrap.hidden = !dual;
    if (ui.inputAns2) {
      ui.inputAns2.value = '';
      ui.inputAns2.disabled = false;
      if (dual) {
        ui.askLabel2.innerHTML = dual.html || dual.label;
        ui.unit2.textContent = dual.unit || 'm';
      }
    }
    activeInput = ui.inputAns;
    ui.btnCheck.disabled = false;
    ui.btnCheck.textContent = 'Corrigir';
    ui.feedback.hidden = true;
    ui.feedback.className = 'ex-feedback';
    ui.inputAns.focus();
  }

  function checkAnswer() {
    if (!currentEx || finishedCurrent || revealedSteps) return;
    const val = parseSignedNumber(ui.inputAns.value);
    const dual = !currentEx.isBreather && currentEx.dualAnswer;
    const val2 = dual ? parseSignedNumber(ui.inputAns2.value) : null;
    ui.feedback.hidden = false;

    if (val === null || (dual && val2 === null)) {
      ui.feedback.className = 'ex-feedback is-err';
      ui.fbTitle.textContent = dual
        ? 'Preencha os dois campos (Cota Farol e Altura H) com números válidos.'
        : 'Digite um número válido (pode usar sinal negativo para Δh).';
      ui.fbDetail.textContent = '';
      return;
    }

    const isBreather = Boolean(currentEx.isBreather);
    const tol = isBreather ? (currentEx.tolerance ?? 0.01) : currentEx.tol;
    const ok1 = Math.abs(val - currentEx.answer) <= tol;
    const ok2 = !dual || Math.abs(val2 - dual.answer) <= (dual.tol ?? tol);
    if (ok1 && ok2) {
      finishedCurrent = true; ui.inputAns.disabled = true;
      if (ui.inputAns2) ui.inputAns2.disabled = true;
      ui.btnCheck.disabled = true; ui.btnCheck.textContent = 'Correto ✓';
      if (tabGuard.isTainted()) {
        if (!isBreather) tel.logAttempt(true, '', { consultedLabTab: true });
        ui.feedback.className = 'ex-feedback is-ok';
        ui.fbTitle.textContent = dual
          ? `✓ Correto! ${currentEx.askLabel} ${fmtBR(currentEx.answer)} m · ${dual.label} ${fmtBR(dual.answer)} m (+0 pts · Laboratório aberto para consulta)`
          : `✓ Correto! ${currentEx.askLabel} ${fmtBR(currentEx.answer)} ${currentEx.unit || ''} (+0 pts · Laboratório aberto para consulta)`;
        ui.fbDetail.textContent = tabGuard.isLabOpen()
          ? 'Questão contabilizada apenas como treino. Feche o Laboratório para voltar a pontuar no Ranking na próxima!'
          : 'Laboratório fechado! Avance para o próximo exercício para voltar a pontuar no Ranking.';
        return;
      }

      const isChal = Boolean(currentEx.isChallenge);
      const flowRes = studyFlow.recordResult({
        skillKey: currentEx.type, isCorrect: true, usedHelp: false, isChallenge: isChal, isBreather,
      });
      flowUi.updateQueue(studyFlow.getPendingCount());

      const smartRes = !isBreather ? smartEngine.recordCorrect(currentEx.type, false) : { scoreMult: 1 };
      if (!isBreather) tel.logAttempt(true);
      const basePts = isBreather ? 5 : (isChal ? 35 : 20);
      const pts = Math.round(basePts * smartRes.scoreMult) + (flowRes.masteredRecall ? 10 : 0);
      if (!isBreather) stats.solved += 1;
      stats.streak += 1;
      stats.bestStreak = Math.max(stats.bestStreak, stats.streak);
      stats.score += pts;
      saveStats(stats);
      addBonusScore(pts, stats.bestStreak);
      renderStats(false);
      smartUi.render({ isBreather });
      streakFx.onHit({ points: pts, newStreak: stats.streak, isChallenge: isChal, isBreather, masteredRecall: flowRes.masteredRecall });
      missions.recordEvent({ isCorrect: true, usedHelp: false, isChallenge: isChal, isBreather, masteredRecall: flowRes.masteredRecall, newStreak: stats.streak });

      ui.feedback.className = 'ex-feedback is-ok';
      ui.fbTitle.textContent = dual
        ? `✓ Correto! ${currentEx.askLabel} ${fmtBR(currentEx.answer)} m · ${dual.label} ${fmtBR(dual.answer)} m (+${pts} pts)`
        : `✓ Correto! ${currentEx.askLabel} ${fmtBR(currentEx.answer)} ${currentEx.unit || ''} (+${pts} pts)`;
      ui.fbDetail.textContent = isBreather
        ? `☕ ${currentEx.feedback}`
        : flowRes.masteredRecall
          ? '🎉 Tema dominado sem ajuda! Removido da fila de revisão (+10 pts bônus).'
          : stats.solved === PRACTICE_UNLOCK_TARGET
            ? '🎉 10 exercícios concluídos! A Prática de Campo 3D da Fase 02 (Mira Falante) foi desbloqueada!'
            : isChal
              ? `★ Desafio de Nivelamento Composto resolvido (+${pts} pts)!`
              : `Acerto direto sem ajuda (+${pts} pts)!`;
      return;
    }

    if (!isBreather) {
      smartEngine.recordWrong(currentEx.type);
      studyFlow.recordResult({ skillKey: currentEx.type, isCorrect: false, usedHelp: false, isChallenge: Boolean(currentEx.isChallenge) });
      flowUi.updateQueue(studyFlow.getPendingCount());
      const prevStreak = stats.streak;
      stats.streak = 0;
      saveStats(stats);
      renderStats(false);
      streakFx.onMiss({ prevStreak, bestStreak: stats.bestStreak });
      missions.recordEvent({ isCorrect: false, isBreather: false, newStreak: 0 });
    }
    ui.feedback.className = 'ex-feedback is-err';
    if (dual) {
      ui.fbTitle.textContent = ok1
        ? '✓ Cota Farol correta! Revise a Altura H.'
        : ok2
          ? '✓ Altura H correta! Revise a Cota Farol.'
          : '✗ Revise os dois valores (Cota Farol e Altura H).';
      const diagDual = ok1 ? diagnoseAltimetryAnswer(currentEx, val2, 'height') : diagnoseAltimetryAnswer(currentEx, val, 'cota');
      if (!isBreather) tel.logAttempt(false, diagDual);
      ui.fbDetail.textContent = diagDual;
    } else {
      ui.fbTitle.textContent = '✗ Não bateu.';
      const diagSingle = isBreather ? 'Tente novamente de cabeça — confira a operação e o sinal!' : diagnoseAltimetryAnswer(currentEx, val);
      if (!isBreather) tel.logAttempt(false, diagSingle);
      ui.fbDetail.textContent = diagSingle;
    }
  }

  function openInlineHelp() {
    if (!currentEx || currentEx.isBreather) return;
    tel.markHelp('hint');
    playPageFlipSound();
    ui.btnHelp.hidden = true;
    ui.helpPanel.hidden = false;
  }

  async function toggleSteps() {
    if (!currentEx || currentEx.isBreather) return;
    const willShow = !stepsVisible;
    if (willShow && !revealedSteps && !finishedCurrent && !(await confirmRevealSteps())) return;
    playPageFlipSound();
    setStepsVisibility(willShow);

    if (willShow && !revealedSteps && !finishedCurrent) {
      revealedSteps = true;
      finishedCurrent = true;
      tel.markHelp('steps');
      smartEngine.recordUsedSteps(currentEx.type);
      studyFlow.recordResult({ skillKey: currentEx.type, isCorrect: false, usedHelp: true, isChallenge: Boolean(currentEx.isChallenge) });
      smartUi.render({ isBreather: false });
      flowUi.updateQueue(studyFlow.getPendingCount());
      ui.inputAns.disabled = true;
      if (ui.inputAns2) ui.inputAns2.disabled = true;
      ui.btnCheck.disabled = true;
      ui.btnCheck.textContent = 'Bloqueado';
      if (stats.streak > 0) { const prevStreak = stats.streak; stats.streak = 0; saveStats(stats); renderStats(false); streakFx.onMiss({ prevStreak, bestStreak: stats.bestStreak }); }
      ui.feedback.hidden = false;
      ui.feedback.className = 'ex-feedback is-info';
      ui.fbTitle.textContent = 'Passo a passo consultado (sem pontuação)';
      ui.fbDetail.textContent = 'Este exercício não pontua nem conta para a sequência. Avance para o próximo exercício para continuar pontuando.';
    }
  }

  ui.btnHelp.addEventListener('click', openInlineHelp);
  ui.btnSteps.addEventListener('click', toggleSteps);

  ui.btnSkip.addEventListener('click', () => {
    if (!smartEngine.canSkip()) return;
    const prevType = currentEx && !currentEx.isBreather ? currentEx.type : null;
    if (prevType) { tel.logSkip(); smartEngine.recordSkip(prevType); studyFlow.skipSkill(prevType); }
    if (stats.streak > 0) { stats.streak = 0; saveStats(stats); renderStats(false); }
    startExercise(true, prevType);
  });
  ui.btnNext.addEventListener('click', () => startExercise(true));
  ui.btnCheck.addEventListener('click', checkAnswer);
  ui.inputAns.addEventListener('focus', () => { activeInput = ui.inputAns; });
  ui.inputAns2?.addEventListener('focus', () => { activeInput = ui.inputAns2; });
  ui.inputAns.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(); });
  ui.inputAns2?.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(); });

  initDeskTools({
    onSendToAnswer: (valStr) => {
      const target = activeInput && !activeInput.disabled && !activeInput.closest('[hidden]') ? activeInput : ui.inputAns;
      if (target && !target.disabled) { target.value = valStr; target.focus(); }
    },
  });

  initAuthUi({
    mountEl: $('alt-ex-auth-slot'),
    theme: 'dark',
    onProfileSync: () => { stats = readStats(); studyFlow.reload(); flowUi.updateQueue(studyFlow.getPendingCount()); missions.reload(); smartEngine.reload(); smartUi.render({ isBreather: Boolean(currentEx?.isBreather) }); renderStats(false); },
  });

  renderStats(false);
  getCurrentProfile().then(() => { stats = readStats(); studyFlow.reload(); flowUi.updateQueue(studyFlow.getPendingCount()); missions.reload(); smartEngine.reload(); smartUi.render({ isBreather: Boolean(currentEx?.isBreather) }); renderStats(false); });
  startExercise(false);
}

enforcePhaseAccess('altimetria').then((ok) => {
  if (!ok) return;
  recordPhaseVisit('altimetria');
  initApp();
});
