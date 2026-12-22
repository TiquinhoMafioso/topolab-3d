import { generateAltimetryDrill, fmtBR } from './altimetryDrillGenerator.js';
import { createAltimetryTacheoCroqui3d } from './altimetryTacheoCroqui3d.js';
import { diagnoseTacheoQuota, buildTacheoQuotaHelpOverrides } from './altimetryTacheoQuotaReview.js';
import { ALT_HELP_TABS } from './altimetryReviewData.js';
import { renderHelpModalContent } from '../helpModalRenderer.js';
import { initDeskTools } from '../fase1/sciCalc.js';
import { playWriteSound, playPageFlipSound, playChallengeStampSound } from '../fase1/paperAudio.js';
import { animateSvgSketch } from '../fase1/svgSketchAnimator.js';
import { addBonusScore, getCurrentProfile } from '../supabaseClient.js';
import { enforcePhaseAccess } from '../phaseLocks.js';
import { F2_ALT_EXERCISES_BASE, F2_ALT_DRILL_BASE, readScopedJson, writeScopedJson } from '../userStorage.js';
import { createStudyFlow, createStudyFlowUi } from '../activeRecallQueue.js';
import { generateMentalBreather } from '../mentalBreatherDrills.js';
import { createStreakFeedback } from '../streakFeedback.js';
import { createMissionTracker } from '../missionTracker.js';
import { createAttemptTracker } from '../researchTelemetry.js';

enforcePhaseAccess('altimetria');

/**
 * AltimetryReviewApp — Treino Rápido Minimalista de Altimetria (`altimetria-revisao.html`).
 * Leitura visual na Mira Falante ("E"), Ré vs. Vante (botões de escolha rápida), checagem de fios,
 * distância K=100, declividade i% e 2 Desafios (desbloqueados após 10 acertos).
 */

const CHALLENGE_UNLOCK_COUNT = 10;

const readSharedScore = () => Math.max(0, Number(readScopedJson(F2_ALT_EXERCISES_BASE, { score: 0 }).score) || 0);
function addSharedLocalScore(points) {
  const parsed = readScopedJson(F2_ALT_EXERCISES_BASE, { score: 0, streak: 0, bestStreak: 0, solved: 0 });
  parsed.score = (Number(parsed.score) || 0) + points;
  writeScopedJson(F2_ALT_EXERCISES_BASE, parsed);
  return parsed.score;
}
function readDrillProgress() {
  const p = readScopedJson(F2_ALT_DRILL_BASE, { streak: 0, solved: 0 });
  return { streak: Math.max(0, Number(p.streak) || 0), solved: Math.max(0, Number(p.solved) || 0) };
}
const saveDrillProgress = (streakVal, solvedVal) => writeScopedJson(F2_ALT_DRILL_BASE, { streak: streakVal, solved: solvedVal });

const $ = (id) => document.getElementById(id);
const ui = {
  sheet: $('alt-sheet'), stamp: $('alt-challenge-stamp'), hardPill: $('alt-hard-pill'),
  statStreak: $('alt-stat-streak'), statScore: $('alt-stat-score'), title: $('alt-title'),
  prompt: $('alt-prompt'), svgContent: $('alt-svg-content'), btnSkip: $('btn-alt-skip'),
  btnHelp: $('btn-alt-help'), numRow: $('alt-num-row'), choiceRow: $('alt-choice-row'),
  askLabel: $('alt-ask-label'), inputAns: $('alt-input-ans'), unit: $('alt-unit'), btnCheck: $('btn-alt-check'),
  feedback: $('alt-feedback'), fbTitle: $('alt-fb-title'), fbDetail: $('alt-fb-detail'),
  btnNext: $('btn-alt-next'), helpBackdrop: $('alt-help-backdrop'), btnHelpClose: $('btn-alt-help-close'),
  helpTabs: $('alt-help-tabs'), helpSvg: $('alt-help-svg'), helpTitle: $('alt-help-title'), helpRules: $('alt-help-rules'),
};

let currentDrill = null;
let solvedCurrent = false;
let usedHelp = false;
const initProgress = readDrillProgress();
let streak = initProgress.streak;
let drillSolved = initProgress.solved;
let totalScore = readSharedScore();
let activeHelpIdx = 0;

const tacheo3d = createAltimetryTacheoCroqui3d({ wrapEl: $('alt-svg-wrap'), svgEl: ui.svgContent });
const tel = createAttemptTracker({ phase: 'fase2', mode: 'revisao', stageEl: $('alt-svg-wrap') });
const studyFlow = createStudyFlow('topolab_recall_f2_alt_rev');
const flowUi = createStudyFlowUi({ headRowEl: document.querySelector('.ex-head-row'), promptEl: ui.prompt, stageEl: $('alt-svg-wrap') });
const streakFx = createStreakFeedback({ streakEl: ui.statStreak, scoreEl: ui.statScore, anchorEl: ui.btnCheck });
const missions = createMissionTracker({
  storageKey: 'topolab_missions_f2_alt_rev',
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
  if (!isChallenge) { if (ui.stamp) ui.stamp.hidden = true; return; }
  if (ui.stamp) { ui.stamp.hidden = false; void ui.stamp.offsetWidth; ui.stamp.classList.add('is-slamming'); }
  if (ui.sheet) { void ui.sheet.offsetWidth; ui.sheet.classList.add('sheet-challenge', 'is-impact'); }
  playChallengeStampSound();
}

function configureInputMode(drill) {
  const isChoice = drill.inputMode === 'choice';

  // Reset total do modo numérico e do feedback em qualquer troca de exercício
  ui.inputAns.value = '';
  ui.inputAns.disabled = false;
  ui.inputAns.classList.remove('is-correct', 'is-wrong');
  ui.btnCheck.disabled = false;
  ui.btnCheck.textContent = 'Corrigir';
  ui.btnCheck.classList.remove('is-correct', 'is-locked');
  ui.fbTitle.textContent = '';
  ui.fbDetail.textContent = '';
  ui.feedback.hidden = true;
  ui.feedback.className = 'ex-feedback';

  // Alternância exclusiva entre wrapper numérico e wrapper de escolha rápida
  ui.numRow.hidden = isChoice;
  ui.numRow.classList.toggle('is-hidden', isChoice);
  ui.choiceRow.hidden = !isChoice;
  ui.choiceRow.classList.toggle('is-hidden', !isChoice);

  if (isChoice) {
    ui.choiceRow.innerHTML = drill.choices
      .map((c) => `<button type="button" class="alt-choice-btn" data-choice="${c.value}">${c.label}</button>`)
      .join('');
    return;
  }
  ui.choiceRow.innerHTML = '';
  ui.inputAns.focus();
}

function startDrill(withErase = false, excludeType = null) {
  const dir = studyFlow.pickNextDirective({ excludeSkillKey: excludeType });
  const isBreather = dir.mode === 'breather';
  currentDrill = isBreather
    ? generateMentalBreather()
    : generateAltimetryDrill({
        allowChallenge: drillSolved >= CHALLENGE_UNLOCK_COUNT,
        forceType: dir.mode === 'recall' ? dir.skillKey : null,
        excludeType,
      });
  currentDrill.isRecall = dir.mode === 'recall';
  if (!isBreather) tel.start(currentDrill.type, { wasReview: currentDrill.isRecall });
  solvedCurrent = false;
  usedHelp = false;

  if (isBreather) {
    ui.title.textContent = currentDrill.title;
    ui.prompt.textContent = currentDrill.promptText;
    if (ui.askLabel) ui.askLabel.innerHTML = currentDrill.askLabel || '? =';
    ui.unit.textContent = currentDrill.unit || '';
    applyChallengeEffects(false);
    tacheo3d.setExercise(null);
    flowUi.setMode('breather', currentDrill);
  } else {
    ui.title.textContent = `Treino #${String(currentDrill.number).padStart(2, '0')} — ${currentDrill.title}`;
    ui.prompt.textContent = currentDrill.prompt;
    if (ui.askLabel) ui.askLabel.innerHTML = currentDrill.askHtml || '? =';
    ui.unit.textContent = currentDrill.unit || '';
    tacheo3d.setExercise(currentDrill);
    flowUi.setMode(dir.mode === 'recall' ? 'recall' : 'normal');
    const isChal = Boolean(currentDrill.isChallenge);

    if (currentDrill.instantSvg) {
      ui.svgContent.innerHTML = currentDrill.svg;
      applyChallengeEffects(isChal);
    } else {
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
  }
  if (ui.btnHelp) ui.btnHelp.hidden = isBreather;
  flowUi.updateQueue(studyFlow.getPendingCount());
  ui.feedback.hidden = true;
  ui.feedback.className = 'ex-feedback';
  configureInputMode(currentDrill);
}

function registerSuccess(titleText, detailText) {
  solvedCurrent = true;
  const isBreather = Boolean(currentDrill.isBreather);
  if (!isBreather) tel.logAttempt(true);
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

  ui.feedback.hidden = false;
  ui.feedback.className = 'ex-feedback is-ok';
  ui.fbTitle.textContent = `${titleText} (+${pts} pts)`;
  ui.fbDetail.textContent = isBreather
    ? `☕ ${currentDrill.feedback}`
    : flowRes.masteredRecall
      ? '🎉 Tema dominado sem ajuda! Removido da fila de revisão (+10 pts bônus).'
      : drillSolved === CHALLENGE_UNLOCK_COUNT
        ? '🎉 10 exercícios concluídos! Desafios (+35 pts) agora podem aparecer no sorteio!'
        : detailText;
}

function registerMiss(detailText) {
  if (!currentDrill.isBreather) {
    tel.logAttempt(false, detailText);
    studyFlow.recordResult({ skillKey: currentDrill.type, isCorrect: false, usedHelp, isChallenge: Boolean(currentDrill.isChallenge) });
    flowUi.updateQueue(studyFlow.getPendingCount());
    const prevStreak = streak;
    streak = 0;
    saveDrillProgress(0, drillSolved);
    renderStats(false);
    streakFx.onMiss({ prevStreak, bestStreak: 0 });
    missions.recordEvent({ isCorrect: false, isBreather: false, newStreak: 0 });
  }
  ui.feedback.hidden = false;
  ui.feedback.className = 'ex-feedback is-err';
  ui.fbTitle.textContent = '✗ Não bateu.';
  ui.fbDetail.textContent = detailText;
}

function parseSignedNumber(text) {
  const cleaned = String(text || '').trim().replace(/−/g, '-').replace(/,/g, '.').replace(/\s+/g, '');
  if (!cleaned) return null;
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

function checkNumericAnswer() {
  if (!currentDrill || solvedCurrent || currentDrill.inputMode === 'choice') return;
  const val = parseSignedNumber(ui.inputAns.value);
  if (val === null) {
    ui.feedback.hidden = false;
    ui.feedback.className = 'ex-feedback is-err';
    ui.fbTitle.textContent = 'Digite um número válido (pode usar sinal negativo quando necessário).';
    ui.fbDetail.textContent = '';
    return;
  }

  const tol = currentDrill.isBreather ? (currentDrill.tolerance ?? 0.01) : currentDrill.tol;
  const diff = Math.abs(val - currentDrill.answer);
  if (tol === 0 ? diff < 1e-6 : diff <= tol) {
    ui.inputAns.disabled = true;
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Correto ✓';
    const ansTxt = fmtBR(currentDrill.answer, currentDrill.isBreather ? 2 : (currentDrill.decs ?? 2));
    const detail = usedHelp ? 'Acertou após consultar a folha de ajuda.' : currentDrill.isChallenge ? '★ Desafio resolvido sem ajuda!' : 'Acerto direto sem ajuda!';
    registerSuccess(`✓ Correto! ? = ${ansTxt}${currentDrill.unit ? ` ${currentDrill.unit}` : ''}`, detail);
    return;
  }

  const hint = currentDrill.isBreather
    ? 'Tente novamente de cabeça — confira a operação e o sinal!'
    : currentDrill.type === 'mira_reading'
      ? 'Confira o decímetro inteiro abaixo do FM e conte cada dente do "E" (1 cm = 0,01 m).'
      : currentDrill.type === 'tacheo_inclined'
        ? 'Em terreno inclinado, use Dₕ = 100 · (FS − FI) · sen²(Z) com a TopoCalc FX em modo DEG.'
        : String(currentDrill.type || '').startsWith('tacheo_cota_')
          ? diagnoseTacheoQuota(currentDrill, val)
          : currentDrill.isChallenge
        ? 'Revise o passo a passo na aba 06 ("Preciso de ajuda?") e confira o sinal (+/−).'
        : 'Revise a fórmula na folha de ajuda ("Preciso de ajuda?") e tente novamente.';
  registerMiss(hint);
}

function checkChoiceAnswer(choiceVal, clickedBtn) {
  if (!currentDrill || solvedCurrent || currentDrill.inputMode !== 'choice') return;
  if (currentDrill.revealSvg) ui.svgContent.innerHTML = currentDrill.revealSvg;
  if (choiceVal === currentDrill.answerChoice) {
    ui.choiceRow.querySelectorAll('.alt-choice-btn').forEach((b) => { b.disabled = true; });
    clickedBtn.classList.add('is-correct');
    registerSuccess(`✓ Correto! ${clickedBtn.textContent}`, currentDrill.explainOk);
  } else {
    clickedBtn.classList.add('is-wrong');
    registerMiss('Lembre: quanto MENOR a leitura na mira, mais ALTO está o terreno (e vice-versa).');
  }
}

function buildDynamicChallengeOverrides() {
  const m = currentDrill?.helpMeta;
  if (!m) return null;
  if (m.mode === 'mira_dh') {
    const alvo = m.miraIsRe ? 'Ré (Ponto A)' : 'Vante (Ponto B)';
    const knownLbl = m.miraIsRe ? `Vante = ${fmtBR(m.otherVal, 3)} m` : `Ré = ${fmtBR(m.otherVal, 3)} m`;
    return {
      formulas: [{ label: 'Neste exercício', expr: '<span class="help-var is-violet">Δh</span> = <span class="help-var is-blue">Ré</span> − <span class="help-var is-green">Vante</span>' }],
      steps: [
        `Leia o Fio Médio (<span class="help-var is-red">FM</span>) na ocular para descobrir a <strong>${alvo}</strong>.`,
        `Substitua em <strong>Δh = Ré − Vante</strong> usando <strong>${knownLbl}</strong>.`,
        'Se Vante for maior que Ré, o terreno desceu — mantenha o <strong>sinal negativo (−)</strong>.',
      ],
    };
  }
  if (m.mode === 'grade_cota') {
    const op = m.isUp ? 'SOMA (+)' : 'SUBTRAI (−)';
    return {
      formulas: [
        { label: '1. Desnível', expr: `<span class="help-var is-red">|Δh|</span> = (${m.iPct} ÷ 100) × ${m.dh} m` },
        { label: '2. Cota B', expr: `Cota B = ${fmtBR(m.cotaA, 2)} ${m.isUp ? '+' : '−'} <span class="help-var is-red">|Δh|</span>` },
      ],
      steps: [
        `Calcule o desnível em módulo multiplicando <strong>${m.iPct}%</strong> pela distância horizontal (<span class="help-var is-blue">D<sub>H</sub></span> = ${m.dh} m).`,
        `Como a rampa ${m.isUp ? 'sobe (aclive)' : 'desce (declive)'}, você <strong>${op}</strong> esse valor na Cota A (${fmtBR(m.cotaA, 2)} m).`,
        'Confira o resultado na <strong>TopoCalc FX</strong> ao lado antes de corrigir.',
      ],
    };
  }
  return null;
}

function renderHelpTab(idx) {
  activeHelpIdx = idx;
  const tab = ALT_HELP_TABS[idx];
  ui.helpTabs.querySelectorAll('.dr-help-tab').forEach((b) => b.classList.toggle('active', Number(b.dataset.idx) === idx));
  ui.helpSvg.innerHTML = tab.svg;
  ui.helpTitle.textContent = tab.title;
  const overrides = tab.id === 'challenges'
    ? buildDynamicChallengeOverrides()
    : (idx === 3 && String(currentDrill?.type || '').startsWith('tacheo_cota_'))
      ? buildTacheoQuotaHelpOverrides(currentDrill)
      : null;
  renderHelpModalContent(ui.helpRules, tab, overrides);
}

function openHelpModal() {
  usedHelp = true;
  tel.markHelp('hint');
  playPageFlipSound();
  renderHelpTab(currentDrill?.helpTab ?? activeHelpIdx);
  ui.helpBackdrop.hidden = false;
}
const closeHelpModal = () => { ui.helpBackdrop.hidden = true; };

ui.helpTabs.innerHTML = ALT_HELP_TABS
  .map((t, i) => `<button type="button" class="dr-help-tab" data-idx="${i}">${t.tabLabel}</button>`)
  .join('');
ui.helpTabs.addEventListener('click', (e) => {
  const btn = e.target.closest('.dr-help-tab[data-idx]');
  if (btn) { playWriteSound(); renderHelpTab(Number(btn.dataset.idx)); }
});
ui.choiceRow.addEventListener('click', (e) => {
  const btn = e.target.closest('.alt-choice-btn[data-choice]');
  if (btn && !btn.disabled) checkChoiceAnswer(btn.dataset.choice, btn);
});

ui.btnHelp.addEventListener('click', openHelpModal);
ui.btnHelpClose.addEventListener('click', closeHelpModal);
ui.helpBackdrop.addEventListener('click', (e) => { if (e.target === ui.helpBackdrop) closeHelpModal(); });
window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ui.helpBackdrop.hidden) closeHelpModal(); });

ui.btnSkip.addEventListener('click', () => {
  const prevType = currentDrill && !currentDrill.isBreather ? currentDrill.type : null;
  if (prevType) { tel.logSkip(); studyFlow.skipSkill(prevType); }
  startDrill(true, prevType);
});
ui.btnNext.addEventListener('click', () => startDrill(true));
ui.btnCheck.addEventListener('click', checkNumericAnswer);
ui.inputAns.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkNumericAnswer(); });

initDeskTools({
  onSendToAnswer: (valStr) => {
    if (!ui.numRow.hidden && !ui.inputAns.disabled) {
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
