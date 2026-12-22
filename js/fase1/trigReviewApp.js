import { generateTrigDrill, fmtBR } from './trigDrillGenerator.js';
import { enforcePhaseAccess } from '../phaseLocks.js';
enforcePhaseAccess('fase1');
import { HELP_TABS } from './trigReviewData.js';
import { renderHelpModalContent } from '../helpModalRenderer.js';
import { initDeskTools } from './sciCalc.js';
import { playWriteSound, playPageFlipSound, playRewardSound, playChallengeStampSound } from './paperAudio.js';
import { animateSvgSketch } from './svgSketchAnimator.js';
import { addBonusScore, getCurrentProfile } from '../supabaseClient.js';
import { F1_EXERCISES_BASE, F1_DRILL_BASE, readScopedJson, writeScopedJson } from '../userStorage.js';
import { createStudyFlow, createStudyFlowUi } from '../activeRecallQueue.js';
import { generateMentalBreather } from '../mentalBreatherDrills.js';
import { createStreakFeedback } from '../streakFeedback.js';
import { createMissionTracker } from '../missionTracker.js';

/**
 * TrigReviewApp — Treino Rápido Minimalista de Geometria & Trigonometria (`fase1-revisao.html`).
 * Sorteia exercícios diretos (7 tipos), pontua de forma reduzida (+15 sem ajuda / +5 com ajuda)
 * sem contar para o desbloqueio da prática 3D, e mantém o resumo em modal compacto.
 */

const CHALLENGE_UNLOCK_COUNT = 10;

const readSharedScore = () => Math.max(0, Number(readScopedJson(F1_EXERCISES_BASE, { score: 0 }).score) || 0);
function addSharedLocalScore(points) {
  const parsed = readScopedJson(F1_EXERCISES_BASE, { score: 0, streak: 0, bestStreak: 0, solved: 0 });
  // Soma apenas ao placar de pontos, SEM incrementar parsed.solved (não burla desbloqueio da prática 3D)
  parsed.score = (Number(parsed.score) || 0) + points;
  writeScopedJson(F1_EXERCISES_BASE, parsed);
  return parsed.score;
}

function readDrillProgress() {
  const p = readScopedJson(F1_DRILL_BASE, { streak: 0, solved: 0 });
  return { streak: Math.max(0, Number(p.streak) || 0), solved: Math.max(0, Number(p.solved) || 0) };
}
const saveDrillProgress = (streak, solved) => writeScopedJson(F1_DRILL_BASE, { streak, solved });

const $ = (id) => document.getElementById(id);

const ui = {
  sheet: $('dr-sheet'),
  stamp: $('dr-challenge-stamp'),
  hardPill: $('dr-hard-pill'),
  statStreak: $('dr-stat-streak'),
  statScore: $('dr-stat-score'),
  title: $('dr-title'),
  prompt: $('dr-prompt'),
  svgContent: $('dr-svg-content'),
  btnSkip: $('btn-dr-skip'),
  btnHelp: $('btn-dr-help'),
  singleWrap: $('dr-single-wrap'),
  dmsWrap: $('dr-dms-wrap'),
  inputAns: $('dr-input-ans'),
  inDeg: $('dr-in-deg'),
  inMin: $('dr-in-min'),
  inSec: $('dr-in-sec'),
  unit: $('dr-unit'),
  btnCheck: $('btn-dr-check'),
  feedback: $('dr-feedback'),
  fbTitle: $('dr-fb-title'),
  fbDetail: $('dr-fb-detail'),
  btnNext: $('btn-dr-next'),
  helpBackdrop: $('dr-help-backdrop'),
  btnHelpClose: $('btn-dr-help-close'),
  helpTabs: $('dr-help-tabs'),
  helpSvg: $('dr-help-svg'),
  helpTitle: $('dr-help-title'),
  helpRules: $('dr-help-rules'),
};

let currentDrill = null;
let solvedCurrent = false;
let usedHelp = false;
const drillProgress = readDrillProgress();
let drillStreak = drillProgress.streak;
let drillSolved = drillProgress.solved;
let totalScore = readSharedScore();
let activeHelpIdx = 0;
let lastDmsInput = null;
const studyFlow = createStudyFlow('topolab_recall_f1_rev');
const flowUi = createStudyFlowUi({
  headRowEl: document.querySelector('.ex-head-row'),
  promptEl: ui.prompt,
  stageEl: $('dr-svg-wrap'),
});
const streakFx = createStreakFeedback({ streakEl: ui.statStreak, scoreEl: ui.statScore, anchorEl: ui.btnCheck });
const missions = createMissionTracker({
  storageKey: 'topolab_missions_f1_rev',
  mode: 'contracts',
  mountEl: $('mission-bar'),
  getContext: () => ({ pendingRecall: studyFlow.getPendingCount(), challengesUnlocked: drillSolved >= CHALLENGE_UNLOCK_COUNT }),
  onReward: (pts) => { totalScore = addSharedLocalScore(pts); renderStats(false); addBonusScore(pts); },
});

const pad2 = (n) => String(Math.round(n)).padStart(2, '0');
const setInputsDisabled = (disabled) => {
  [ui.inputAns, ui.inDeg, ui.inMin, ui.inSec].forEach((el) => { if (el) el.disabled = disabled; });
};

function renderStats(pop = false) {
  ui.statStreak.textContent = `🔥 Sequência: ${drillStreak}`;
  ui.statScore.textContent = `⭐ ${totalScore} pts`;
  streakFx.applyTier(drillStreak);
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

function startDrill(withErase = false, excludeType = null) {
  const dir = studyFlow.pickNextDirective({ excludeSkillKey: excludeType });
  const isBreather = dir.mode === 'breather';
  currentDrill = isBreather
    ? generateMentalBreather()
    : generateTrigDrill({
        allowChallenge: drillSolved >= CHALLENGE_UNLOCK_COUNT,
        forceType: dir.mode === 'recall' ? dir.skillKey : null,
        excludeType,
      });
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

  const isDms = currentDrill.inputMode === 'dms';
  if (ui.singleWrap) ui.singleWrap.hidden = isDms;
  if (ui.dmsWrap) ui.dmsWrap.hidden = !isDms;
  ui.inputAns.value = '';
  if (ui.inDeg) ui.inDeg.value = '';
  if (ui.inMin) ui.inMin.value = '';
  if (ui.inSec) ui.inSec.value = '';
  setInputsDisabled(false);
  ui.btnCheck.disabled = false;
  ui.btnCheck.textContent = 'Corrigir';
  ui.feedback.hidden = true;
  ui.feedback.className = 'ex-feedback';
  (isDms ? ui.inDeg : ui.inputAns)?.focus();
}

function checkAnswer() {
  if (!currentDrill || solvedCurrent) return;
  ui.feedback.hidden = false;
  let ok = false;
  let ansTxt = '';

  if (currentDrill.inputMode === 'dms') {
    const rawG = ui.inDeg.value.replace(',', '.').trim();
    const rawM = ui.inMin.value.replace(',', '.').trim();
    const rawS = ui.inSec.value.replace(',', '.').trim();
    const gVal = rawG === '' ? NaN : Number(rawG);
    const mVal = rawM === '' ? 0 : Number(rawM);
    const sVal = rawS === '' ? 0 : Number(rawS);
    if (!Number.isFinite(gVal) || !Number.isFinite(mVal) || !Number.isFinite(sVal)) {
      ui.feedback.className = 'ex-feedback is-err';
      ui.fbTitle.textContent = 'Preencha os graus (e minutos/segundos quando houver).';
      ui.fbDetail.textContent = '';
      return;
    }
    const { g, m, s } = currentDrill.answerDms;
    ok = Math.round(gVal) === g && Math.round(mVal) === m && Math.abs(sVal - s) <= 1;
    ansTxt = `${g}° ${pad2(m)}' ${pad2(s)}"`;
  } else {
    const raw = ui.inputAns.value.replace(',', '.').trim();
    const val = Number(raw);
    if (!raw || !Number.isFinite(val)) {
      ui.feedback.className = 'ex-feedback is-err';
      ui.fbTitle.textContent = 'Digite um número válido.';
      ui.fbDetail.textContent = '';
      return;
    }
    const tol = currentDrill.isBreather ? (currentDrill.tolerance ?? 0.01) : currentDrill.tol;
    const diff = Math.abs(val - currentDrill.answer);
    ok = tol === 0 ? diff < 1e-6 : diff <= tol;
    const decs = tol <= 0.001 ? 4 : tol <= 0.01 ? 3 : 2;
    ansTxt = currentDrill.isDecimal || currentDrill.isBreather
      ? `${Number(currentDrill.answer.toFixed(decs)).toString().replace('.', ',')}${currentDrill.unit || ''}`
      : `${currentDrill.answer}${currentDrill.unit || ''}`;
  }

  if (ok) {
    solvedCurrent = true;
    setInputsDisabled(true);
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Correto ✓';

    const isBreather = Boolean(currentDrill.isBreather);
    const isHard = Boolean(currentDrill.isChallenge);
    const flowRes = studyFlow.recordResult({
      skillKey: currentDrill.type, isCorrect: true, usedHelp, isChallenge: isHard, isBreather,
    });
    flowUi.updateQueue(studyFlow.getPendingCount());

    const basePts = isBreather ? 5 : (isHard ? (usedHelp ? 15 : 35) : (usedHelp ? 5 : 15));
    const bonusPts = flowRes.masteredRecall ? 10 : 0;
    const pts = basePts + bonusPts;
    drillStreak += 1;
    if (!isBreather) drillSolved += 1;
    saveDrillProgress(drillStreak, drillSolved);
    totalScore = addSharedLocalScore(pts);
    addBonusScore(pts);
    renderStats(false);
    streakFx.onHit({ points: pts, newStreak: drillStreak, isChallenge: isHard, isBreather, masteredRecall: flowRes.masteredRecall });
    missions.recordEvent({ isCorrect: true, usedHelp, isChallenge: isHard, isBreather, masteredRecall: flowRes.masteredRecall, newStreak: drillStreak });

    ui.feedback.className = 'ex-feedback is-ok';
    ui.fbTitle.textContent = `✓ Correto! ? = ${ansTxt} (+${pts} pts)`;
    ui.fbDetail.textContent = isBreather
      ? `☕ ${currentDrill.feedback}`
      : flowRes.masteredRecall
        ? `🎉 Tema dominado sem ajuda! Removido da fila de revisão (+10 pts bônus).`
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
    const prevStreak = drillStreak;
    drillStreak = 0;
    saveDrillProgress(0, drillSolved);
    renderStats(false);
    streakFx.onMiss({ prevStreak, bestStreak: 0 });
    missions.recordEvent({ isCorrect: false, isBreather: false, newStreak: 0 });
  }
  ui.feedback.className = 'ex-feedback is-err';
  ui.fbTitle.textContent = '✗ Não bateu.';
  ui.fbDetail.textContent = currentDrill.isBreather
    ? 'Tente novamente de cabeça — respira e confere o sinal/operação!'
    : currentDrill.inputMode === 'dms'
      ? 'Revise a conversão (veja exemplos na aba 07 · Sexagesimal em "Preciso de ajuda?").'
      : currentDrill.type === 'unit_conv'
        ? 'Revise a conversão de unidades ou clique em "Preciso de ajuda?" (aba 06 · Unidades).'
        : currentDrill.category === 'conversions'
          ? 'Revise a conversão sexagesimal ou clique em "Preciso de ajuda?" (aba 07 · Sexagesimal).'
          : currentDrill.isDecimal
            ? 'Revise sua conta (calculadora em DEG, precisão ±0,1) ou clique em "Preciso de ajuda?".'
            : 'Revise o cálculo do ângulo ou clique em "Preciso de ajuda?".';
}

// --- Modal de Ajuda Minimalista (5 abas secas) ---
function renderHelpTab(idx) {
  activeHelpIdx = idx;
  const tab = HELP_TABS[idx];
  ui.helpTabs.querySelectorAll('.dr-help-tab').forEach((b) => {
    b.classList.toggle('active', Number(b.dataset.idx) === idx);
  });
  ui.helpSvg.innerHTML = tab.svg;
  ui.helpTitle.textContent = tab.title;
  let overrides = null;
  if (tab.id === 'overlap' && currentDrill?.type === 'overlap' && currentDrill.helpMeta) {
    const { total, arcA, arcB } = currentDrill.helpMeta;
    const baseTxt = total === 180 ? 'A reta rasa inteira vale 180°.' : 'O ângulo reto inteiro vale 90°.';
    overrides = {
      formulas: [{ label: 'Neste exercício', expr: `<span class="help-var is-red">?</span> = (${arcA}° + ${arcB}°) − ${total}°` }],
      steps: [
        baseTxt,
        `Ao somar os dois arcos (<strong>${arcA}° + ${arcB}°</strong>), a região central (<span class="help-var is-red">?</span>) é contada duas vezes pela sobreposição.`,
        `Subtraia <strong>${total}°</strong> dessa soma para descobrir o valor exato de <span class="help-var is-red">?</span>.`,
      ],
    };
  }
  renderHelpModalContent(ui.helpRules, tab, overrides);
}

function openHelpModal() {
  usedHelp = true;
  playPageFlipSound();
  // Abre na aba mais relevante para o tipo atual
  const mapIdx = {
    comp: 0, supp: 0, parallel: 0, overlap: 7,
    tri_sum: 1, quad_sum: 1, pythagoras: 2, trig: 3,
    unit_conv: 5, gms_to_dec: 6, dec_to_gms: 6, zenith_gms: 6,
  };
  renderHelpTab(mapIdx[currentDrill?.type] ?? activeHelpIdx);
  ui.helpBackdrop.hidden = false;
}

function closeHelpModal() {
  ui.helpBackdrop.hidden = true;
}

ui.helpTabs.innerHTML = HELP_TABS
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

ui.btnSkip.addEventListener('click', () => {
  const prevType = currentDrill?.isBreather ? null : currentDrill?.type;
  if (prevType) studyFlow.skipSkill(prevType);
  startDrill(true, prevType);
});
ui.btnNext.addEventListener('click', () => startDrill(true));
ui.btnCheck.addEventListener('click', checkAnswer);
ui.inputAns.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(); });
[ui.inDeg, ui.inMin, ui.inSec].forEach((inp) => {
  if (!inp) return;
  inp.addEventListener('focus', () => { lastDmsInput = inp; });
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkAnswer(); });
});

initDeskTools({
  onSendToAnswer: (valStr) => {
    const target = currentDrill?.inputMode === 'dms' ? (lastDmsInput || ui.inDeg) : ui.inputAns;
    if (target && !target.disabled) {
      target.value = valStr;
      target.focus();
    }
  },
});

renderStats(false);
getCurrentProfile().then(() => {
  const p = readDrillProgress();
  drillStreak = p.streak;
  drillSolved = p.solved;
  totalScore = readSharedScore();
  studyFlow.reload();
  flowUi.updateQueue(studyFlow.getPendingCount());
  missions.reload();
  renderStats(false);
});
startDrill(false);
