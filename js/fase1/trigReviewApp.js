import { REVIEW_SHEETS, fmtBR } from './trigReviewData.js';
import { playPageFlipSound, playWriteSound, playRewardSound } from './paperAudio.js';

/**
 * TrigReviewApp — Controlador do Caderno de Revisão de Trigonometria (`fase1-revisao.html`).
 * Gerencia as 5 folhas pautadas, os controles deslizantes/botões dos croquis SVG,
 * o Post-it de resumo lateral e o Mini-Teste Relâmpago com correção instantânea.
 */

const $ = (id) => document.getElementById(id);

const ui = {
  tabs: document.querySelectorAll('.rv-tab[data-sheet]'),
  sheetNum: $('rv-sheet-num'),
  sheetTitle: $('rv-sheet-title'),
  sheetIntro: $('rv-sheet-intro'),
  btnPrev: $('btn-rv-prev'),
  btnNext: $('btn-rv-next'),
  svgStage: $('rv-svg-stage'),
  controls: $('rv-controls'),
  liveMath: $('rv-live-math'),
  formulaList: $('rv-formula-list'),
  tipBox: $('rv-tip-box'),
  quizQ: $('rv-quiz-question'),
  quizInput: $('rv-quiz-input'),
  quizUnit: $('rv-quiz-unit'),
  btnQuizNew: $('btn-quiz-new'),
  btnQuizCheck: $('btn-quiz-check'),
  quizFb: $('rv-quiz-fb'),
};

let activeIdx = 0;
let activeQuiz = null;
const sheetStates = REVIEW_SHEETS.map((s) => ({ ...s.defaults }));

function renderControls(sheet, st) {
  const wrap = ui.controls;
  if (sheet.id === 'angles') {
    wrap.innerHTML = `
      <div class="rv-pill-group">
        <button type="button" class="rv-ctrl-btn ${st.mode === 'parallel' ? 'active' : ''}" data-mode="parallel">Paralelas (Regra do Z)</button>
        <button type="button" class="rv-ctrl-btn ${st.mode === 'comp' ? 'active' : ''}" data-mode="comp">Complementares (90°)</button>
        <button type="button" class="rv-ctrl-btn ${st.mode === 'supp' ? 'active' : ''}" data-mode="supp">Suplementares (180°)</button>
      </div>
      <div class="rv-slider-group">
        <label for="sl-theta">Ângulo θ</label>
        <input id="sl-theta" type="range" min="20" max="75" step="1" value="${st.theta}" />
        <span class="rv-slider-val" id="val-theta">${st.theta}°</span>
      </div>`;
    wrap.querySelectorAll('[data-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        st.mode = btn.dataset.mode;
        renderControls(sheet, st);
        updateLiveGraphics();
      });
    });
    const sl = wrap.querySelector('#sl-theta');
    sl.addEventListener('input', () => {
      st.theta = Number(sl.value);
      wrap.querySelector('#val-theta').textContent = `${st.theta}°`;
      updateLiveGraphics();
    });
    return;
  }

  if (sheet.id === 'rect') {
    wrap.innerHTML = `
      <button type="button" class="rv-ctrl-btn is-accent ${st.split ? 'active' : ''}" id="btn-rect-split">
        ${st.split ? '🧩 Juntar Retângulo (360°)' : '✂️ Traçar Diagonal / Dividir'}
      </button>
      <div class="rv-slider-group">
        <label for="sl-alpha">Ângulo agudo α</label>
        <input id="sl-alpha" type="range" min="20" max="70" step="1" value="${st.alpha}" />
        <span class="rv-slider-val" id="val-alpha">${st.alpha}°</span>
      </div>`;
    wrap.querySelector('#btn-rect-split').addEventListener('click', () => {
      st.split = !st.split;
      playWriteSound();
      renderControls(sheet, st);
      updateLiveGraphics();
    });
    const sl = wrap.querySelector('#sl-alpha');
    sl.addEventListener('input', () => {
      st.alpha = Number(sl.value);
      wrap.querySelector('#val-alpha').textContent = `${st.alpha}°`;
      updateLiveGraphics();
    });
    return;
  }

  if (sheet.id === 'pythagoras') {
    wrap.innerHTML = `
      <button type="button" class="rv-ctrl-btn is-accent" id="btn-swap-ref">
        🔄 Trocar ângulo de referência (atual: ${st.refAngle === 'alpha' ? 'α' : 'β'})
      </button>
      <div class="rv-slider-group">
        <label for="sl-b">Cateto b</label>
        <input id="sl-b" type="range" min="3" max="16" step="1" value="${st.b}" />
        <span class="rv-slider-val" id="val-b">${st.b} m</span>
      </div>
      <div class="rv-slider-group">
        <label for="sl-c">Cateto c</label>
        <input id="sl-c" type="range" min="3" max="16" step="1" value="${st.c}" />
        <span class="rv-slider-val" id="val-c">${st.c} m</span>
      </div>`;
    wrap.querySelector('#btn-swap-ref').addEventListener('click', () => {
      st.refAngle = st.refAngle === 'alpha' ? 'beta' : 'alpha';
      playWriteSound();
      renderControls(sheet, st);
      updateLiveGraphics();
    });
    const slB = wrap.querySelector('#sl-b');
    const slC = wrap.querySelector('#sl-c');
    slB.addEventListener('input', () => {
      st.b = Number(slB.value);
      wrap.querySelector('#val-b').textContent = `${st.b} m`;
      updateLiveGraphics();
    });
    slC.addEventListener('input', () => {
      st.c = Number(slC.value);
      wrap.querySelector('#val-c').textContent = `${st.c} m`;
      updateLiveGraphics();
    });
    return;
  }

  if (sheet.id === 'sohcahtoa') {
    wrap.innerHTML = `
      <div class="rv-slider-group">
        <label for="sl-D">Distância D (CA)</label>
        <input id="sl-D" type="range" min="10" max="60" step="2" value="${st.D}" />
        <span class="rv-slider-val" id="val-D">${st.D} m</span>
      </div>
      <div class="rv-slider-group">
        <label for="sl-a4">Ângulo α</label>
        <input id="sl-a4" type="range" min="15" max="65" step="1" value="${st.alpha}" />
        <span class="rv-slider-val" id="val-a4">${st.alpha}°</span>
      </div>`;
    const slD = wrap.querySelector('#sl-D');
    const slA = wrap.querySelector('#sl-a4');
    slD.addEventListener('input', () => {
      st.D = Number(slD.value);
      wrap.querySelector('#val-D').textContent = `${st.D} m`;
      updateLiveGraphics();
    });
    slA.addEventListener('input', () => {
      st.alpha = Number(slA.value);
      wrap.querySelector('#val-a4').textContent = `${st.alpha}°`;
      updateLiveGraphics();
    });
    return;
  }

  // Folha 05: Zênite (Z)
  wrap.innerHTML = `
    <div class="rv-slider-group">
      <label for="sl-Z">Ângulo Zenital (Z)</label>
      <input id="sl-Z" type="range" min="30" max="140" step="1" value="${st.Z}" />
      <span class="rv-slider-val" id="val-Z">${st.Z}°</span>
    </div>
    <div class="rv-pill-group">
      <button type="button" class="rv-ctrl-btn ${st.Z < 90 ? 'active' : ''}" data-z="58">Cima (58°)</button>
      <button type="button" class="rv-ctrl-btn ${st.Z === 90 ? 'active' : ''}" data-z="90">Horiz. (90°)</button>
      <button type="button" class="rv-ctrl-btn ${st.Z > 90 ? 'active' : ''}" data-z="118">Baixo (118°)</button>
    </div>`;
  const slZ = wrap.querySelector('#sl-Z');
  slZ.addEventListener('input', () => {
    st.Z = Number(slZ.value);
    wrap.querySelector('#val-Z').textContent = `${st.Z}°`;
    wrap.querySelectorAll('[data-z]').forEach((b) => {
      const zPreset = Number(b.dataset.z);
      b.classList.toggle('active', (zPreset < 90 && st.Z < 90) || (zPreset === 90 && st.Z === 90) || (zPreset > 90 && st.Z > 90));
    });
    updateLiveGraphics();
  });
  wrap.querySelectorAll('[data-z]').forEach((btn) => {
    btn.addEventListener('click', () => {
      st.Z = Number(btn.dataset.z);
      renderControls(sheet, st);
      updateLiveGraphics();
    });
  });
}

function updateLiveGraphics() {
  const sheet = REVIEW_SHEETS[activeIdx];
  const st = sheetStates[activeIdx];
  ui.svgStage.innerHTML = sheet.renderSvg(st);
  ui.liveMath.innerHTML = sheet.renderMath(st);
}

function loadNewQuiz() {
  const sheet = REVIEW_SHEETS[activeIdx];
  activeQuiz = sheet.makeQuiz();
  ui.quizQ.textContent = activeQuiz.q;
  ui.quizUnit.textContent = activeQuiz.unit;
  ui.quizInput.value = '';
  ui.quizFb.hidden = true;
  ui.quizFb.className = 'rv-quiz-fb';
}

function checkQuiz() {
  if (!activeQuiz) return;
  const raw = ui.quizInput.value.replace(',', '.').trim();
  const val = Number(raw);
  ui.quizFb.hidden = false;
  if (!raw || !Number.isFinite(val)) {
    ui.quizFb.className = 'rv-quiz-fb is-err';
    ui.quizFb.textContent = 'Digite um número válido para conferir.';
    return;
  }
  const ok = Math.abs(val - activeQuiz.ans) <= activeQuiz.tol;
  if (ok) {
    playRewardSound();
    ui.quizFb.className = 'rv-quiz-fb is-ok';
    ui.quizFb.textContent = `✓ Perfeito! ${activeQuiz.exp}`;
  } else {
    ui.quizFb.className = 'rv-quiz-fb is-err';
    const expected = Number.isInteger(activeQuiz.ans) ? activeQuiz.ans : fmtBR(activeQuiz.ans, 2);
    ui.quizFb.textContent = `Quase! O esperado era ${expected}${activeQuiz.unit} (${activeQuiz.exp}). Clique em "Outro exemplo" para tentar de novo!`;
  }
}

function openSheet(index, withSound = true) {
  activeIdx = Math.max(0, Math.min(REVIEW_SHEETS.length - 1, index));
  if (withSound) playPageFlipSound();
  const sheet = REVIEW_SHEETS[activeIdx];
  const st = sheetStates[activeIdx];

  ui.tabs.forEach((tab) => {
    const isAct = Number(tab.dataset.sheet) === activeIdx;
    tab.classList.toggle('active', isAct);
    tab.setAttribute('aria-selected', String(isAct));
  });

  ui.sheetNum.textContent = sheet.num;
  ui.sheetTitle.textContent = sheet.title;
  ui.sheetIntro.textContent = sheet.intro;
  ui.btnPrev.disabled = activeIdx === 0;
  ui.btnNext.disabled = activeIdx === REVIEW_SHEETS.length - 1;

  ui.formulaList.innerHTML = sheet.formulas.map((f) => `<li>${f}</li>`).join('');
  ui.tipBox.textContent = sheet.tip;

  renderControls(sheet, st);
  updateLiveGraphics();
  loadNewQuiz();
}

ui.tabs.forEach((tab) => {
  tab.addEventListener('click', () => openSheet(Number(tab.dataset.sheet), true));
});
ui.btnPrev.addEventListener('click', () => openSheet(activeIdx - 1, true));
ui.btnNext.addEventListener('click', () => openSheet(activeIdx + 1, true));
ui.btnQuizNew.addEventListener('click', () => { playWriteSound(); loadNewQuiz(); ui.quizInput.focus(); });
ui.btnQuizCheck.addEventListener('click', checkQuiz);
ui.quizInput.addEventListener('keydown', (e) => { if (e.key === 'Enter') checkQuiz(); });

openSheet(0, false);
