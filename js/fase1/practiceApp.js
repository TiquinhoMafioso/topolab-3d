import { PracticeScene } from './practiceScene.js';
import { PracticeLeveling } from './practiceLeveling.js';

/**
 * PracticeApp — Controlador do Modo Prática de Campo (Fase 01).
 * Gerencia abas na Top Bar (Laboratório ↔ Prática de Campo), fluxo das 5 etapas,
 * Caderneta de Campo, visor LCD digital (Z decimal/DMS + Hz) e diagnóstico de erros.
 */

const FIELD_TIPS = {
  1: 'Escolha um ponto firme com visada livre até a base e o topo do alvo, evitando ficar colado à fachada (ângulos muito fechados ampliam erros).',
  2: 'Na prática: alinhe o nível tubular paralelo a dois parafusos calantes e gire ambos em sentidos opostos (polegares para dentro ou para fora); depois corrija o eixo restante no terceiro parafuso.',
  3: 'Anote sempre hᵢ antes de desmontar o tripé: a leitura angular mede apenas o desnível acima do eixo óptico da luneta.',
  4: 'Teodolitos leem o ângulo a partir do zênite (0° no alto). Para obter o ângulo de elevação α usado no triângulo, calcule α = 90° − Z.',
  5: 'Com os dados da sua caderneta, converta Z para α = 90° − Z, calcule Δh = D × tan(α) e lembre-se de somar a altura do instrumento hᵢ.',
};

function formatDMS(deg) {
  const norm = ((deg % 360) + 360) % 360;
  const d = Math.floor(norm);
  const mFull = (norm - d) * 60;
  const m = Math.floor(mFull);
  const s = Math.round((mFull - m) * 60);
  const sFix = s === 60 ? 0 : s;
  const mFix = s === 60 ? m + 1 : m;
  const dFix = mFix === 60 ? d + 1 : d;
  return `${String(dFix).padStart(2, '0')}° ${String(mFix % 60).padStart(2, '0')}' ${String(sFix).padStart(2, '0')}"`;
}

const randomBuildingHeight = () => 12 + Math.floor(Math.random() * 67) * 0.5;

export function initPracticeMode() {
  const $ = (id) => document.getElementById(id);
  const tabLab = $('tab-mode-lab');
  const tabPractice = $('tab-mode-practice');
  const labSidebar = $('lab-sidebar');
  const labWorkspace = $('lab-workspace');
  const labAimPill = $('aim-status-pill');
  const labResetBtn = $('btn-f1-reset');
  const practiceShell = $('practice-shell');
  if (!tabLab || !tabPractice || !practiceShell) return;

  const ui = {
    stepChips: document.querySelectorAll('.pr-step-chip[data-step]'),
    btnNewExercise: $('btn-pr-new'),
    nbStation: $('pr-nb-station'), nbLevel: $('pr-nb-level'), nbHi: $('pr-nb-hi'),
    nbDist: $('pr-nb-dist'), nbZenith: $('pr-nb-zenith'), nbHz: $('pr-nb-hz'),
    tipText: $('pr-tip-text'), warnBanner: $('pr-warn-banner'),
    acts: [$('pr-act-1'), $('pr-act-2'), $('pr-act-3'), $('pr-act-4'), $('pr-act-5')],
    levelOverlay: $('pr-level-overlay'), sliderHi: $('pr-slider-hi'), valHi: $('pr-val-hi'),
    bubbleCanvas: $('pr-bubble-canvas'),
    p1: $('pr-p1'), p2: $('pr-p2'), p3: $('pr-p3'), v1: $('pr-v1'), v2: $('pr-v2'), v3: $('pr-v3'),
    levelStatus: $('pr-level-status'), btnConfirmLevel: $('btn-pr-confirm-level'),
    btnMeasureHi: $('btn-pr-measure-hi'), btnMeasureD: $('btn-pr-measure-d'), btnGoOcular: $('btn-pr-go-ocular'),
    ocularOverlay: $('pr-ocular-overlay'),
    lcdZ: $('pr-lcd-z'), lcdZDms: $('pr-lcd-z-dms'), lcdHz: $('pr-lcd-hz'), lcdZoom: $('pr-lcd-zoom'),
    sliderZoom: $('pr-slider-zoom'), valZoom: $('pr-val-zoom'),
    btnRecordAim: $('btn-pr-record-aim'), btnGoCalc: $('btn-pr-go-calc'),
    nudgeBtns: document.querySelectorAll('.pr-nudge-btn[data-nudge]'),
    inputAnswer: $('pr-answer-input'), btnValidate: $('btn-pr-validate'), btnBackOcular: $('btn-pr-back-ocular'),
    resultModal: $('pr-result-modal'), resBanner: $('pr-res-banner'),
    resDiag: $('pr-res-diag'), resGabarito: $('pr-res-gabarito'),
    btnTryAgain: $('btn-pr-try-again'), btnNextBuilding: $('btn-pr-next-building'),
  };

  const st = {
    activeMode: 'lab', step: 1, targetH: randomBuildingHeight(),
    station: null, hi: 1.5, D: 0,
    leveled: false, measuredHi: false, measuredD: false,
    liveHz: 90, liveZ: 88, recordedZ: null, recordedHz: null,
  };

  let scene = null;
  let leveling = null;
  let warnTimer = null;

  function showWarning(msg) {
    ui.warnBanner.textContent = msg;
    ui.warnBanner.hidden = false;
    clearTimeout(warnTimer);
    warnTimer = setTimeout(() => { ui.warnBanner.hidden = true; }, 4800);
  }

  function ensureInitialized() {
    if (scene) return;
    scene = new PracticeScene($('practice-3d-mount'), {
      onStationPicked: (x, z, D) => {
        ui.warnBanner.hidden = true;
        st.station = { x, z };
        st.D = D;
        scene.setStation(x, z, st.hi);
        enterStep(2);
      },
      onStationInvalid: (reason) => showWarning(reason),
      onOcularChange: (hzDeg, zenithDeg) => {
        st.liveHz = hzDeg;
        st.liveZ = zenithDeg;
        ui.lcdZ.textContent = `${zenithDeg.toFixed(2)}°`;
        ui.lcdZDms.textContent = formatDMS(zenithDeg);
        ui.lcdHz.textContent = `${hzDeg.toFixed(1)}°`;
      },
    });
    leveling = new PracticeLeveling(ui.bubbleCanvas, {
      p1: ui.p1, p2: ui.p2, p3: ui.p3, v1: ui.v1, v2: ui.v2, v3: ui.v3,
      statusBadge: ui.levelStatus, btnConfirm: ui.btnConfirmLevel,
    });
    startNewExercise();
  }

  function setNb(el, text, done) {
    el.textContent = text;
    el.classList.toggle('is-done', done);
  }

  function syncNotebook() {
    setNb(ui.nbStation, st.station ? 'Instalada ✓' : '—', Boolean(st.station));
    setNb(ui.nbLevel, st.leveled ? 'Nivelado ✓' : 'Pendente', st.leveled);
    setNb(ui.nbHi, st.measuredHi ? `${st.hi.toFixed(2)} m` : '—', st.measuredHi);
    setNb(ui.nbDist, st.measuredD ? `${st.D.toFixed(2)} m` : '—', st.measuredD);
    setNb(ui.nbZenith, st.recordedZ !== null ? `${st.recordedZ.toFixed(2)}° (${formatDMS(st.recordedZ)})` : '—', st.recordedZ !== null);
    setNb(ui.nbHz, st.recordedHz !== null ? `${st.recordedHz.toFixed(1)}°` : '—', st.recordedHz !== null);
  }

  function enterStep(step) {
    st.step = step;
    ui.stepChips.forEach((chip) => {
      const s = Number(chip.dataset.step);
      chip.classList.toggle('active', s === step);
      chip.classList.toggle('done', s < step);
    });
    ui.acts.forEach((box, idx) => { box.hidden = idx + 1 !== step; });

    ui.tipText.textContent = FIELD_TIPS[step];
    ui.levelOverlay.hidden = step !== 2;
    ui.ocularOverlay.hidden = step !== 4;
    if (step !== 5) ui.resultModal.hidden = true;

    if (step === 2) { leveling.resetRandom(); leveling.start(); }
    else if (leveling) leveling.stop();

    if (step === 3) {
      ui.btnMeasureHi.disabled = st.measuredHi;
      ui.btnMeasureD.disabled = st.measuredD;
      ui.btnGoOcular.disabled = !(st.measuredHi && st.measuredD);
    }

    if (step === 4) {
      ui.btnGoCalc.disabled = st.recordedZ === null;
      scene.setStep(4);
      if (st.recordedZ === null) scene.initOcularAim();
      ui.sliderZoom.value = scene.zoom.toFixed(1);
      ui.valZoom.textContent = `${scene.zoom.toFixed(1)}×`;
      ui.lcdZoom.textContent = `ZOOM ${scene.zoom.toFixed(1)}×`;
    } else {
      scene.setStep(step);
    }

    if (step === 5) setTimeout(() => ui.inputAnswer.focus(), 60);
    syncNotebook();
  }

  function startNewExercise() {
    Object.assign(st, {
      targetH: randomBuildingHeight(), station: null, hi: 1.5, D: 0,
      leveled: false, measuredHi: false, measuredD: false,
      recordedZ: null, recordedHz: null,
    });
    ui.sliderHi.value = '1.50';
    ui.valHi.textContent = '1.50 m';
    ui.inputAnswer.value = '';
    ui.warnBanner.hidden = true;
    ui.resultModal.hidden = true;
    scene.setupExercise(st.targetH);
    enterStep(1);
  }

  function evaluateAnswer() {
    const raw = ui.inputAnswer.value.replace(',', '.').trim();
    const ans = Number(raw);
    if (!raw || !Number.isFinite(ans) || ans <= 0) {
      showWarning('Digite uma altura válida em metros (ex.: 24.5) antes de validar.');
      return;
    }

    const { targetH: Hreal, D, hi, recordedZ: Z } = st;
    const alphaFromZ = 90 - Z;
    const dhFromZ = D * Math.tan((alphaFromZ * Math.PI) / 180);
    const HfromZ = dhFromZ + hi;
    const exactAlpha = (Math.atan2(Hreal - hi, D) * 180) / Math.PI;
    const exactZ = 90 - exactAlpha;
    const diff = ans - Hreal;
    const isOk = Math.abs(diff) <= 0.30;

    ui.resBanner.className = `pr-res-banner ${isOk ? 'ok' : 'err'}`;
    ui.resBanner.textContent = isOk
      ? `Excelente levantamento! Sua resposta (${ans.toFixed(2)} m) está dentro da tolerância (±0,30 m) da altura real (${Hreal.toFixed(2)} m).`
      : `Diferença de ${Math.abs(diff).toFixed(2)} m — sua resposta foi ${ans.toFixed(2)} m, mas a altura real do prédio é ${Hreal.toFixed(2)} m.`;

    let diag = 'Procedimento de campo validado: estacionamento livre, nivelamento, medição com trena, conversão Z → α e soma de hᵢ executados com precisão.';
    if (!isOk) {
      const forgotHi = Math.abs(ans - (Hreal - hi)) <= 0.45 || Math.abs(ans - dhFromZ) <= 0.45;
      const zRad = (Z * Math.PI) / 180;
      const usedZDirectly = Z < 88 && (
        Math.abs(ans - (D * Math.tan(zRad) + hi)) <= 0.9 || Math.abs(ans - D * Math.tan(zRad)) <= 0.9
      );
      const badAim = Math.abs(HfromZ - Hreal) > 0.35;

      if (forgotHi) {
        diag = 'Diagnóstico: Você esqueceu de somar a altura do instrumento (hᵢ)! A tangente encontra apenas o desnível Δh acima da luneta.';
      } else if (usedZDirectly) {
        diag = 'Diagnóstico: Você usou o ângulo zenital (Z) direto na tangente em vez de converter para o ângulo de elevação α = 90° − Z!';
      } else if (badAim) {
        diag = `Diagnóstico: Sua mira na luneta ficou fora do topo do prédio (você leu Z = ${Z.toFixed(2)}°, mas o prisma no topo estava em Z = ${exactZ.toFixed(2)}°). Revise o alinhamento na ocular!`;
      } else {
        diag = 'Diagnóstico: Sua mira estava boa, mas houve um erro no cálculo numérico. Confira α = 90° − Z, Δh = D × tan(α) e H = Δh + hᵢ.';
      }
    }
    ui.resDiag.textContent = diag;

    const exactDh = Hreal - hi;
    ui.resGabarito.innerHTML =
      `<div><strong>Gabarito Passo a Passo (com seus dados de campo):</strong></div>` +
      `<div>1) Dados anotados: D = ${D.toFixed(2)} m | hᵢ = ${hi.toFixed(2)} m | Z lido = ${Z.toFixed(2)}° (Z real do topo = ${exactZ.toFixed(2)}°)</div>` +
      `<div>2) Elevação: α = 90° − ${exactZ.toFixed(2)}° = ${exactAlpha.toFixed(2)}°</div>` +
      `<div>3) Desnível: Δh = ${D.toFixed(2)} × tan(${exactAlpha.toFixed(2)}°) = ${exactDh.toFixed(2)} m</div>` +
      `<div>4) Altura Total: H = ${exactDh.toFixed(2)} + ${hi.toFixed(2)} = <strong>${Hreal.toFixed(2)} m</strong></div>`;
    ui.resultModal.hidden = false;
  }

  function setMode(mode) {
    st.activeMode = mode;
    const isPractice = mode === 'practice';
    tabLab.classList.toggle('active', !isPractice);
    tabPractice.classList.toggle('active', isPractice);
    tabLab.setAttribute('aria-selected', String(!isPractice));
    tabPractice.setAttribute('aria-selected', String(isPractice));
    labSidebar.hidden = labWorkspace.hidden = labAimPill.hidden = labResetBtn.hidden = isPractice;
    practiceShell.hidden = !isPractice;

    if (isPractice) { ensureInitialized(); scene.setActive(true); }
    else { if (scene) scene.setActive(false); if (leveling) leveling.stop(); }
  }

  tabLab.addEventListener('click', () => setMode('lab'));
  tabPractice.addEventListener('click', () => setMode('practice'));
  ui.btnNewExercise.addEventListener('click', () => startNewExercise());

  ui.sliderHi.addEventListener('input', (e) => {
    st.hi = Number(e.target.value);
    ui.valHi.textContent = `${st.hi.toFixed(2)} m`;
    if (scene) scene.setInstrumentHeight(st.hi);
  });
  ui.btnConfirmLevel.addEventListener('click', () => { st.leveled = true; enterStep(3); });

  ui.btnMeasureHi.addEventListener('click', () => {
    st.measuredHi = true;
    scene.triggerTapeHi();
    ui.btnMeasureHi.disabled = true;
    ui.btnGoOcular.disabled = !(st.measuredHi && st.measuredD);
    syncNotebook();
  });
  ui.btnMeasureD.addEventListener('click', () => {
    st.measuredD = true;
    scene.triggerTapeD();
    ui.btnMeasureD.disabled = true;
    ui.btnGoOcular.disabled = !(st.measuredHi && st.measuredD);
    syncNotebook();
  });
  ui.btnGoOcular.addEventListener('click', () => enterStep(4));

  ui.sliderZoom.addEventListener('input', (e) => {
    const z = Number(e.target.value);
    ui.valZoom.textContent = `${z.toFixed(1)}×`;
    ui.lcdZoom.textContent = `ZOOM ${z.toFixed(1)}×`;
    if (scene) scene.setOcularZoom(z);
  });

  ui.nudgeBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!scene || st.step !== 4) return;
      const stepDeg = 0.15 / scene.zoom;
      const d = btn.dataset.nudge;
      if (d === 'up') scene.nudgeOcular(0, -stepDeg);
      if (d === 'down') scene.nudgeOcular(0, stepDeg);
      if (d === 'left') scene.nudgeOcular(-stepDeg, 0);
      if (d === 'right') scene.nudgeOcular(stepDeg, 0);
    });
  });

  window.addEventListener('keydown', (e) => {
    if (st.activeMode !== 'practice' || st.step !== 4 || !scene) return;
    const stepDeg = (e.shiftKey ? 0.05 : 0.25) / scene.zoom;
    const k = e.key.toLowerCase();
    if (k === 'arrowup' || k === 'w') { e.preventDefault(); scene.nudgeOcular(0, -stepDeg); }
    else if (k === 'arrowdown' || k === 's') { e.preventDefault(); scene.nudgeOcular(0, stepDeg); }
    else if (k === 'arrowleft' || k === 'a') { e.preventDefault(); scene.nudgeOcular(-stepDeg, 0); }
    else if (k === 'arrowright' || k === 'd') { e.preventDefault(); scene.nudgeOcular(stepDeg, 0); }
  });

  ui.btnRecordAim.addEventListener('click', () => {
    st.recordedZ = st.liveZ;
    st.recordedHz = st.liveHz;
    ui.btnGoCalc.disabled = false;
    syncNotebook();
  });
  ui.btnGoCalc.addEventListener('click', () => enterStep(5));
  ui.btnBackOcular.addEventListener('click', () => enterStep(4));
  ui.btnValidate.addEventListener('click', () => evaluateAnswer());
  ui.inputAnswer.addEventListener('keydown', (e) => { if (e.key === 'Enter') evaluateAnswer(); });
  ui.btnTryAgain.addEventListener('click', () => { ui.resultModal.hidden = true; ui.inputAnswer.focus(); });
  ui.btnNextBuilding.addEventListener('click', () => startNewExercise());
}
