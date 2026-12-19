import { generateTrigDrill, fmtBR } from './trigDrillGenerator.js';
import { HELP_TABS } from './trigReviewData.js';
import { initDeskTools } from './sciCalc.js';
import { playWriteSound, playPageFlipSound, playRewardSound, playChallengeStampSound } from './paperAudio.js';
import { animateSvgSketch } from './svgSketchAnimator.js';
import { addBonusScore, getCurrentProfile } from '../supabaseClient.js';
import { F1_EXERCISES_BASE, F1_DRILL_BASE, readScopedJson, writeScopedJson } from '../userStorage.js';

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

const pad2 = (n) => String(Math.round(n)).padStart(2, '0');
const setInputsDisabled = (disabled) => {
  [ui.inputAns, ui.inDeg, ui.inMin, ui.inSec].forEach((el) => { if (el) el.disabled = disabled; });
};

function renderStats(pop = false) {
  ui.statStreak.textContent = `🔥 Sequência: ${drillStreak}`;
  ui.statScore.textContent = `⭐ ${totalScore} pts`;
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
  currentDrill = generateTrigDrill({ allowChallenge: drillSolved >= CHALLENGE_UNLOCK_COUNT });
  solvedCurrent = false;
  usedHelp = false;

  const numStr = String(currentDrill.number).padStart(2, '0');
  ui.title.textContent = `Treino #${numStr} — ${currentDrill.title}`;
  ui.prompt.textContent = currentDrill.prompt;
  ui.unit.textContent = currentDrill.unit;

  const isChal = Boolean(currentDrill.isChallenge);
  // Oculta carimbo enquanto apaga/desenha e bate o carimbo no impacto ao terminar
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
    const diff = Math.abs(val - currentDrill.answer);
    ok = currentDrill.tol === 0 ? diff < 1e-6 : diff <= currentDrill.tol;
    const decs = currentDrill.tol <= 0.001 ? 4 : currentDrill.tol <= 0.01 ? 3 : 2;
    ansTxt = currentDrill.isDecimal
      ? `${Number(currentDrill.answer.toFixed(decs)).toString().replace('.', ',')}${currentDrill.unit}`
      : `${currentDrill.answer}${currentDrill.unit}`;
  }

  if (ok) {
    solvedCurrent = true;
    setInputsDisabled(true);
    ui.btnCheck.disabled = true;
    ui.btnCheck.textContent = 'Correto ✓';

    const isHard = Boolean(currentDrill.isChallenge);
    const pts = isHard ? (usedHelp ? 15 : 35) : (usedHelp ? 5 : 15);
    drillStreak += 1;
    drillSolved += 1;
    saveDrillProgress(drillStreak, drillSolved);
    totalScore = addSharedLocalScore(pts);
    addBonusScore(pts);
    renderStats(true);
    playRewardSound();

    ui.feedback.className = 'ex-feedback is-ok';
    ui.fbTitle.textContent = `✓ Correto! ? = ${ansTxt} (+${pts} pts)`;
    ui.fbDetail.textContent = drillSolved === CHALLENGE_UNLOCK_COUNT
      ? '🎉 10 exercícios concluídos! Exercícios Desafio (+35 pts) agora podem aparecer no sorteio!'
      : usedHelp
        ? `Acertou após consultar a folha de ajuda (+${pts} pts).`
        : isHard
          ? `★ Desafio resolvido sem ajuda (+${pts} pts)!`
          : `Acerto direto sem ajuda (+${pts} pts)!`;
    return;
  }

  drillStreak = 0;
  saveDrillProgress(0, drillSolved);
  renderStats(false);
  ui.feedback.className = 'ex-feedback is-err';
  ui.fbTitle.textContent = '✗ Não bateu.';
  ui.fbDetail.textContent = currentDrill.inputMode === 'dms'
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
  ui.helpRules.innerHTML = tab.rules.map((r) => `<li>${r}</li>`).join('');
}

function openHelpModal() {
  usedHelp = true;
  playPageFlipSound();
  // Abre na aba mais relevante para o tipo atual
  const mapIdx = {
    comp: 0, supp: 0, parallel: 0, overlap: 0,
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

ui.btnSkip.addEventListener('click', () => startDrill(true));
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
  renderStats(false);
});
startDrill(false);
