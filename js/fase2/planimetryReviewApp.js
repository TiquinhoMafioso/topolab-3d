import { generatePlanimetryDrill, fmtBR } from './planimetryDrillGenerator.js';
import { PLANIMETRY_HELP_TABS } from './planimetryReviewData.js';
import { renderHelpModalContent } from '../helpModalRenderer.js';
import { initDeskTools } from '../fase1/sciCalc.js';
import { playWriteSound, playPageFlipSound, playRewardSound, playChallengeStampSound } from '../fase1/paperAudio.js';
import { animateSvgSketch } from '../fase1/svgSketchAnimator.js';
import { addBonusScore, getCurrentProfile } from '../supabaseClient.js';
import { enforcePhaseAccess } from '../phaseLocks.js';
import { F1_EXERCISES_BASE, F2_DRILL_BASE, readScopedJson, writeScopedJson } from '../userStorage.js';
import { createStudyFlow, createStudyFlowUi } from '../activeRecallQueue.js';
import { generateMentalBreather } from '../mentalBreatherDrills.js';
import { createStreakFeedback } from '../streakFeedback.js';
import { createMissionTracker } from '../missionTracker.js';

enforcePhaseAccess('fase2');

/**
 * PlanimetryReviewApp — Treino Rápido Minimalista de Planimetria (`fase2-revisao.html`).
 * Sorteia exercícios de 360°, poligonais (Sᵢ/Sₑ), azimutes, rumos e coordenadas (ΔX/ΔY),
 * aceita valores negativos, aplica pontuação reduzida (+15 sem ajuda / +5 com ajuda)
 * sem interferir nos desbloqueios da Fase 01, e oferece consulta rápida em modal.
 */

const CHALLENGE_UNLOCK_COUNT = 10;

const readSharedScore = () => Math.max(0, Number(readScopedJson(F1_EXERCISES_BASE, { score: 0 }).score) || 0);
function addSharedLocalScore(points) {
  const parsed = readScopedJson(F1_EXERCISES_BASE, { score: 0, streak: 0, bestStreak: 0, solved: 0 });
  // Soma apenas ao placar geral de pontos, sem tocar em parsed.solved (desbloqueio Fase 01)
  parsed.score = (Number(parsed.score) || 0) + points;
  writeScopedJson(F1_EXERCISES_BASE, parsed);
  return parsed.score;
}
function readDrillProgress() {
  const p = readScopedJson(F2_DRILL_BASE, { streak: 0, solved: 0 });
  return { streak: Math.max(0, Number(p.streak) || 0), solved: Math.max(0, Number(p.solved) || 0) };
}
const saveDrillProgress = (streakVal, solvedVal) => writeScopedJson(F2_DRILL_BASE, { streak: streakVal, solved: solvedVal });

const $ = (id) => document.getElementById(id);

const ui = {
  sheet: $('p2-sheet'),
  stamp: $('p2-challenge-stamp'),
  hardPill: $('p2-hard-pill'),
  statStreak: $('p2-stat-streak'),
  statScore: $('p2-stat-score'),
  title: $('p2-title'),
  prompt: $('p2-prompt'),
  svgContent: $('p2-svg-content'),
  btnSkip: $('btn-p2-skip'),
  btnHelp: $('btn-p2-help'),
  inputAns: $('p2-input-ans'),
  unit: $('p2-unit'),
  btnCheck: $('btn-p2-check'),
  feedback: $('p2-feedback'),
  fbTitle: $('p2-fb-title'),
  fbDetail: $('p2-fb-detail'),
  btnNext: $('btn-p2-next'),
  helpBackdrop: $('p2-help-backdrop'),
  btnHelpClose: $('btn-p2-help-close'),
  helpTabs: $('p2-help-tabs'),
  helpSvg: $('p2-help-svg'),
  helpTitle: $('p2-help-title'),
  helpRules: $('p2-help-rules'),
};

let currentDrill = null;
let solvedCurrent = false;
let usedHelp = false;
const initProgress = readDrillProgress();
let streak = initProgress.streak;
let drillSolved = initProgress.solved;
let totalScore = readSharedScore();
let activeHelpIdx = 0;
const studyFlow = createStudyFlow('topolab_recall_f2_rev');
const flowUi = createStudyFlowUi({
  headRowEl: document.querySelector('.ex-head-row'),
  promptEl: ui.prompt,
  stageEl: $('p2-svg-wrap'),
});
const streakFx = createStreakFeedback({ streakEl: ui.statStreak, scoreEl: ui.statScore, anchorEl: ui.btnCheck });
const missions = createMissionTracker({
  storageKey: 'topolab_missions_f2_rev',
  mode: 'contracts',
  mountEl: $('mission-bar'),
  getContext: () => ({ pendingRecall: studyFlow.getPendingCount(), challengesUnlocked: drillSolved >= CHALLENGE_UNLOCK_COUNT }),
  onReward: (pts) => { totalScore = addSharedLocalScore(pts); renderStats(false); addBonusScore(pts); },
});

function renderStats(pop = false) {
  ui.statStreak.textContent = `🔥 Sequência: ${streak}`;
  ui.statScore.textContent = `⭐ ${totalScore} pts`;
  streakFx.applyTier(streak);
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

function startDrill(withErase = false) {
  const dir = studyFlow.pickNextDirective();
  const isBreather = dir.mode === 'breather';
  currentDrill = isBreather
    ? generateMentalBreather()
    : generatePlanimetryDrill({ allowChallenge: drillSolved >= CHALLENGE_UNLOCK_COUNT, forceType: dir.mode === 'recall' ? dir.skillKey : null });
  currentDrill.isRecall = dir.mode === 'recall';
  solvedCurrent = false;
  usedHelp = false;

  if (isBreather) {
    ui.title.textContent = currentDrill.title;
    ui.prompt.textContent = currentDrill.promptText;
    ui.unit.textContent = currentDrill.unit || '';
    applyChallengeEffects(false);
    flowUi.setMode('breather', currentDrill);
  } else {
    const numStr = String(currentDrill.number).padStart(2, '0');
    ui.title.textContent = `Treino #${numStr} — ${currentDrill.title}`;
    ui.prompt.textContent = currentDrill.prompt;
    ui.unit.textContent = currentDrill.unit;
    flowUi.setMode(dir.mode === 'recall' ? 'recall' : 'normal');
    const isChal = Boolean(currentDrill.isChallenge);
    if (!isChal) applyChallengeEffects(false);
    else {
      ui.sheet?.classList.remove('sheet-challenge', 'is-impact');
      if (ui.stamp) ui.stamp.hidden = true;
      if (ui.hardPill) ui.hardPill.hidden = false;
    }
    animateSvgSketch(ui.svgContent, currentDrill.svg, {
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
  ui.inputAns.focus();
}

function parseSignedNumber(text) {
  const cleaned = String(text || '')
    .trim()
    .replace(/−/g, '-')
    .replace(/,/g, '.')
    .replace(/\s+/g, '');
  if (!cleaned) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

function checkAnswer() {
  if (!currentDrill || solvedCurrent) return;
  const val = parseSignedNumber(ui.inputAns.value);
  ui.feedback.hidden = false;

  if (val === null) {
    ui.feedback.className = 'ex-feedback is-err';
    ui.fbTitle.textContent = 'Digite um número válido (pode usar sinal negativo quando necessário).';
    ui.fbDetail.textContent = '';
    return;
  }

  const tol = currentDrill.isBreather ? (currentDrill.tolerance ?? 0.01) : currentDrill.tol;
  const diff = Math.abs(val - currentDrill.answer);
  const ok = tol === 0 ? diff < 1e-6 : diff <= tol;

  if (ok) {
    solvedCurrent = true;
    ui.inputAns.disabled = true;
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Correto ✓';

    const isBreather = Boolean(currentDrill.isBreather);
    const isHard = Boolean(currentDrill.isChallenge);
    const flowRes = studyFlow.recordResult({
      skillKey: currentDrill.type, isCorrect: true, usedHelp, isChallenge: isHard, isBreather,
    });
    flowUi.updateQueue(studyFlow.getPendingCount());

    const basePts = isBreather ? 5 : (isHard ? (usedHelp ? 15 : 35) : (usedHelp ? 5 : 15));
    const pts = basePts + (flowRes.masteredRecall ? 10 : 0);
    streak += 1;
    if (!isBreather) drillSolved += 1;
    saveDrillProgress(streak, drillSolved);
    totalScore = addSharedLocalScore(pts);
    addBonusScore(pts);
    renderStats(false);
    streakFx.onHit({ points: pts, newStreak: streak, isChallenge: isHard, isBreather, masteredRecall: flowRes.masteredRecall });
    missions.recordEvent({ isCorrect: true, usedHelp, isChallenge: isHard, isBreather, masteredRecall: flowRes.masteredRecall, newStreak: streak });

    const ansTxt = currentDrill.isDecimal || isBreather ? fmtBR(currentDrill.answer, 2) : String(currentDrill.answer);
    ui.feedback.className = 'ex-feedback is-ok';
    ui.fbTitle.textContent = `✓ Correto! ? = ${ansTxt}${currentDrill.unit || ''} (+${pts} pts)`;
    ui.fbDetail.textContent = isBreather
      ? `☕ ${currentDrill.feedback}`
      : flowRes.masteredRecall
        ? '🎉 Tema dominado sem ajuda! Removido da fila de revisão (+10 pts bônus).'
        : drillSolved === CHALLENGE_UNLOCK_COUNT
          ? '🎉 10 exercícios concluídos! Exercícios Desafio (+35 pts) agora podem aparecer no sorteio!'
          : usedHelp
            ? `Acertou após consultar a folha de ajuda (+${pts} pts).`
            : isHard
              ? `★ Desafio resolvido sem ajuda (+${pts} pts)!`
              : `Acerto direto sem ajuda (+${pts} pts)!`;
    return;
  }

  if (!currentDrill.isBreather) {
    studyFlow.recordResult({ skillKey: currentDrill.type, isCorrect: false, usedHelp, isChallenge: Boolean(currentDrill.isChallenge) });
    flowUi.updateQueue(studyFlow.getPendingCount());
    const prevStreak = streak;
    streak = 0;
    saveDrillProgress(0, drillSolved);
    renderStats(false);
    streakFx.onMiss({ prevStreak, bestStreak: 0 });
    missions.recordEvent({ isCorrect: false, isBreather: false, newStreak: 0 });
  }
  ui.feedback.className = 'ex-feedback is-err';
  ui.fbTitle.textContent = '✗ Não bateu.';
  ui.fbDetail.textContent = currentDrill.isBreather
    ? 'Tente novamente de cabeça — confira a operação e o sinal!'
    : currentDrill.isChallenge
      ? 'Revise a Lei dos Senos/Cossenos em DEG (±0,1 m) ou abra "Preciso de ajuda?" (aba 06).'
      : currentDrill.isDecimal
        ? 'Verifique o sinal (+/−), mantenha a calculadora em DEG (±0,1 m) ou abra "Preciso de ajuda?".'
        : 'Revise o cálculo angular ou clique em "Preciso de ajuda?".';
}

// --- Modal de Ajuda Minimalista (6 abas secas) ---
function renderHelpTab(idx) {
  activeHelpIdx = idx;
  const tab = PLANIMETRY_HELP_TABS[idx];
  ui.helpTabs.querySelectorAll('.dr-help-tab').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.idx) === idx);
  });
  ui.helpSvg.innerHTML = tab.svg;
  ui.helpTitle.textContent = tab.title;
  renderHelpModalContent(ui.helpRules, tab);
}

function openHelpModal() {
  usedHelp = true;
  playPageFlipSound();
  const mapIdx = {
    full_circle: 0, polygon_sum: 1, back_azimuth: 2,
    bearing_az: 3, delta_xy: 4, coord_transport: 4,
    law_cosines: 5, law_sines: 5,
  };
  renderHelpTab(mapIdx[currentDrill?.type] ?? activeHelpIdx);
  ui.helpBackdrop.hidden = false;
}

function closeHelpModal() {
  ui.helpBackdrop.hidden = true;
}

ui.helpTabs.innerHTML = PLANIMETRY_HELP_TABS
  .map((t, i) => `<button type="button" class="dr-help-tab" data-idx="${i}">${t.tabLabel}</button>`)
  .join('');
ui.helpTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.dr-help-tab[data-idx]');
  if (btn) { playWriteSound(); renderHelpTab(Number(btn.dataset.idx)); }
});

ui.btnHelp.addEventListener('click', openHelpModal);
ui.btnHelpClose.addEventListener('click', closeHelpModal);
ui.helpBackdrop.addEventListener('click', (e) => { if (e.target === ui.helpBackdrop) closeHelpModal(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ui.helpBackdrop.hidden) closeHelpModal(); });

ui.btnSkip.addEventListener('click', () => startDrill(true));
ui.btnNext.addEventListener('click', () => startDrill(true));
ui.btnCheck.addEventListener('click', checkAnswer);
ui.inputAns.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(); });

initDeskTools({
  onSendToAnswer: (valStr) => {
    if (!ui.inputAns.disabled) {
      ui.inputAns.value = valStr;
      ui.inputAns.focus();
    }
  },
});

renderStats(false);
getCurrentProfile().then(() => {
  const p = readDrillProgress();
  streak = p.streak;
  drillSolved = p.solved;
  totalScore = readSharedScore();
  studyFlow.reload();
  flowUi.updateQueue(studyFlow.getPendingCount());
  missions.reload();
  renderStats(false);
});
startDrill(false);
