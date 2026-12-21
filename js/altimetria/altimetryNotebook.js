import { mountPocketCalculator } from '../fase1/pocketCalc.js';
import { playWriteSound, playCrossOutSound, playPageFlipSound, playRewardSound } from '../fase1/paperAudio.js';
import { showFieldCompletionMascot, hideFieldCompletionMascot, transitionToNextTerrain, navigateWithVignette } from '../fieldCompletionFx.js';
import { validateAltimetryReport } from './altimetryValidation.js';

/**
 * AltimetryNotebook — Caderneta espiral manuscrita da Fase 02 (Altimetria & Mira Falante).
 * Adapta os campos conforme a missão ativa (`taqueometria` vs `nivelamento`), oferece
 * calculadora científica DEG e gera diagnóstico específico dos erros mais comuns.
 */

const DEG = Math.PI / 180;
const parseNum = (v) => {
  const s = String(v ?? '').trim().replace(/−/g, '-').replace(',', '.');
  if (!s) return NaN;
  const n = Number(s);
  return Number.isFinite(n) ? n : NaN;
};

export class AltimetryNotebook {
  constructor(els, callbacks) {
    this.els = els;
    this.cb = callbacks;
    this.openState = false;
    this.mission = null;
    this.notes = [];
    this.attemptCount = 0;
    this.startedAt = performance.now();
    mountPocketCalculator(els.calcBox);
    this._bindEvents();
  }

  _bindEvents() {
    const e = this.els;
    e.toggleBtn.addEventListener('click', () => this.toggle());
    e.btnClose.addEventListener('click', () => this.close());
    e.tabGuide.addEventListener('click', () => this._switchTab('guide'));
    e.tabNotes.addEventListener('click', () => this._switchTab('notes'));
    e.calcToggle.addEventListener('click', () => {
      e.calcBox.hidden = !e.calcBox.hidden;
      e.calcToggle.classList.toggle('is-open', !e.calcBox.hidden);
    });
    e.btnAddLance.addEventListener('click', () => this._addLanceRow());
    e.btnSubmit.addEventListener('click', () => this._submit());
    const goNext = () => { this.close(); transitionToNextTerrain(() => this.cb.onNewMission()); };
    e.btnNewMission.addEventListener('click', goNext);
    e.btnGuideNew.addEventListener('click', goNext);
    document.getElementById('btn-nb-to-menu')?.addEventListener('click', () => navigateWithVignette('index.html'));
    e.btnBackField.addEventListener('click', () => this.close());

    e.notesList.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-del-idx]');
      if (!btn) return;
      this.notes.splice(Number(btn.dataset.delIdx), 1);
      playCrossOutSound();
      this._renderNotes();
    });

    e.lanceBody.addEventListener('input', () => this._updateLancePreview());
  }

  setMeasuredHi(hi) {
    const hiValEl = document.getElementById('alt-nb-hi-val');
    if (hiValEl) hiValEl.textContent = `${Number(hi).toFixed(2).replace('.', ',')} m`;
    playWriteSound();
  }

  _switchTab(tab) {
    const isGuide = tab === 'guide';
    this.els.tabGuide.classList.toggle('active', isGuide);
    this.els.tabNotes.classList.toggle('active', !isGuide);
    this.els.paneGuide.hidden = !isGuide;
    this.els.paneNotes.hidden = isGuide;
    playPageFlipSound();
  }

  isOpen() { return this.openState; }
  toggle() { this.openState ? this.close() : this.open(); }

  open(tab = 'notes') {
    this.openState = true;
    this.els.drawer.setAttribute('aria-hidden', 'false');
    this.els.drawer.classList.add('is-open');
    this._switchTab(tab);
    this.cb.onOpenChange(true);
  }

  close() {
    if (!this.openState) return;
    this.openState = false;
    this.els.drawer.classList.remove('is-open');
    this.els.drawer.setAttribute('aria-hidden', 'true');
    this.cb.onOpenChange(false);
  }

  resetForMission(mission) {
    this.mission = mission;
    this.notes = [];
    this.attemptCount = 0;
    this.startedAt = performance.now();
    hideFieldCompletionMascot();
    const btnMenu = document.getElementById('btn-nb-to-menu');
    if (btnMenu) btnMenu.hidden = true;

    const isTaq = mission.mode === 'taqueometria';
    const kind = mission.missionKind || (isTaq ? 'farol_altura' : 'nivelamento');
    const cotaATxt = Number(mission.cotaA ?? 100).toFixed(2).replace('.', ',');
    const rnTxt = mission.rn ? Number(mission.rn.cota).toFixed(2).replace('.', ',') : null;
    this.els.missionCard.innerHTML = `
      <span class="nb-ct-badge">${mission.badge}</span>
      <h4>${mission.title}</h4>
      <p>${mission.shortDesc}</p>
      <div class="alt-formula-box">
        ${isTaq
          ? `<div><strong>Taqueometria (K = 100):</strong></div><code>D<sub>H</sub> = 100 · (FS − FI) · sen²(Z)</code><code>Δh = D<sub>H</sub> · tan(90° − Z)</code>${rnTxt ? `<code>Cota = Cota RN (${rnTxt}) + h<sub>i</sub> + Δh − FM</code>` : ''}`
          : `<div><strong>Nivelamento Geométrico:</strong></div><code>Δh = ΣRé − ΣVante</code><code>Cota B = Cota A (${cotaATxt} m) + Δh</code>`}
      </div>
    `;
    const cotaRefEl = document.getElementById('alt-cota-a-ref');
    if (cotaRefEl) cotaRefEl.textContent = `Referência: Estaca A = ${cotaATxt} m`;
    const rnRefEl = document.getElementById('alt-rn-ref');
    if (rnRefEl) {
      rnRefEl.hidden = !rnTxt;
      if (rnTxt) rnRefEl.innerHTML = `📍 <strong>RN (Estação): Cota = ${rnTxt} m</strong> — meça h<sub>i</sub> ([T]) e leia FS/FM/FI/Z na Mira`;
    }

    this.els.taqBlock.hidden = !isTaq;
    this.els.nivBlock.hidden = isTaq;
    const row2 = document.getElementById('alt-answer-row-2');
    const in2 = document.getElementById('alt-in-answer-2');
    const lbl2 = document.getElementById('alt-answer-label-2');
    if (kind === 'farol_completo') {
      this.els.answerLabel.textContent = '1. Cota da base do Farol:';
      this.els.inAnswer.placeholder = 'Ex.: 102,10';
      if (row2) row2.hidden = false;
      if (lbl2) lbl2.textContent = '2. Altura total do Farol (H):';
      if (in2) { in2.value = ''; in2.placeholder = 'Ex.: 16,50'; }
    } else if (kind === 'farol_cota') {
      this.els.answerLabel.textContent = 'Cota da base do Farol:';
      this.els.inAnswer.placeholder = 'Ex.: 102,10';
      if (row2) row2.hidden = true;
    } else if (isTaq) {
      this.els.answerLabel.textContent = 'Altura total do Farol (H):';
      this.els.inAnswer.placeholder = 'Ex.: 18,40';
      if (row2) row2.hidden = true;
    } else {
      this.els.answerLabel.textContent = 'Cota Final da Estaca B:';
      this.els.inAnswer.placeholder = 'Ex.: 102,15';
      if (row2) row2.hidden = true;
    }
    this.els.inAnswer.value = '';

    // Limpa campos auxiliares
    [this.els.inFs, this.els.inFm, this.els.inFi, this.els.inZ, this.els.inDh].forEach((i) => { if (i) i.value = ''; });
    const hiValEl = document.getElementById('alt-nb-hi-val');
    if (hiValEl) hiValEl.textContent = '— (pressione [T] junto ao tripé)';
    this.els.lanceBody.innerHTML = '';
    this._addLanceRow();
    if (!isTaq && mission.isCompound) this._addLanceRow();
    this._updateLancePreview();

    this.els.feedbackBox.hidden = true;
    this.els.btnNewMission.hidden = true;
    this._renderNotes();
  }

  _addLanceRow() {
    const idx = this.els.lanceBody.children.length + 1;
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>L${idx}</td>
      <td><input type="text" inputmode="decimal" class="alt-cell-in" data-col="re" placeholder="0,00" /></td>
      <td><input type="text" inputmode="decimal" class="alt-cell-in" data-col="vante" placeholder="0,00" /></td>
    `;
    this.els.lanceBody.appendChild(tr);
  }

  _updateLancePreview() {
    let sumRe = 0, sumVa = 0, any = false;
    this.els.lanceBody.querySelectorAll('tr').forEach((tr) => {
      const r = parseNum(tr.querySelector('[data-col="re"]')?.value);
      const v = parseNum(tr.querySelector('[data-col="vante"]')?.value);
      if (Number.isFinite(r) && Number.isFinite(v)) { sumRe += r; sumVa += v; any = true; }
    });
    const dh = sumRe - sumVa;
    this.els.lancePreview.textContent = any
      ? `ΣRé − ΣVante = ${dh >= 0 ? '+' : ''}${dh.toFixed(2).replace('.', ',')} m`
      : 'Preencha Ré e Vante de cada lance';
  }

  /** Anota rapidamente o ângulo da ocular (`[F]`) sem entregar a leitura da Mira. */
  addOcularNote(zDeg, hzDeg, equipment) {
    const tag = equipment === 'level' ? 'Nível (Z=90°)' : `Z = ${zDeg.toFixed(2)}°`;
    this.notes.push(`${tag} · Hz = ${hzDeg.toFixed(1)}°`);
    playWriteSound();
    this._renderNotes();
    this.cb.onToast(`Anotado na caderneta: ${tag}`);
  }

  _renderNotes() {
    const list = this.els.notesList;
    list.innerHTML = this.notes.map((txt, i) => `
      <li class="nb-note-item" data-del-idx="${i}" title="Clique para riscar">${txt}</li>
    `).join('');
    this.els.notesEmpty.hidden = this.notes.length > 0;
    if (this.openState) list.scrollTop = list.scrollHeight;
  }

  _submit() {
    if (!this.mission) return;
    const val1 = parseNum(this.els.inAnswer.value);
    const isDual = this.mission.missionKind === 'farol_completo';
    const val2 = isDual ? parseNum(document.getElementById('alt-in-answer-2')?.value) : NaN;
    if (!Number.isFinite(val1) || (isDual && !Number.isFinite(val2))) {
      this.cb.onToast(isDual ? 'Preencha tanto a Cota da base quanto a Altura total H.' : 'Digite um valor numérico válido antes de entregar.');
      return;
    }

    const truth = this.cb.getDiagnosticTruth();
    this.attemptCount += 1;
    const res = validateAltimetryReport({
      mission: this.mission, truth, val1, val2,
      fs: parseNum(this.els.inFs.value), fm: parseNum(this.els.inFm.value),
      fi: parseNum(this.els.inFi.value), zDeg: parseNum(this.els.inZ.value),
    });

    this.els.feedbackBox.hidden = false;
    this.els.feedbackBox.className = `nb-feedback ${res.ok ? 'is-ok' : 'is-err'}`;
    this.els.feedbackMsg.textContent = res.ok ? '✓ Relatório Aprovado!' : '✗ Revisão necessária no levantamento';
    this.els.feedbackDiag.textContent = res.msg;
    this.els.btnNewMission.hidden = !res.ok;
    const btnMenu = document.getElementById('btn-nb-to-menu');
    if (btnMenu) btnMenu.hidden = !res.ok;

    if (res.ok) {
      playRewardSound();
      showFieldCompletionMascot({ rank: res.rank, errorCm: Math.round(res.err * 100) });
    }
    this.cb.onSubmitted({
      scenario: `alt_${this.mission.missionKind || this.mission.mode}`,
      attemptNumber: this.attemptCount,
      targetH: res.targetVal,
      submittedH: res.submittedVal,
      errorM: res.err,
      isApproved: res.ok,
      errorDiagnosis: res.code,
      timeSpentSec: Math.max(1, Math.round((performance.now() - this.startedAt) / 1000)),
    });
  }
}
