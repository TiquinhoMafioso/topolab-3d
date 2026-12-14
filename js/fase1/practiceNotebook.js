import { playWriteSound, playCrossOutSound, playPageFlipSound } from './paperAudio.js';

/**
 * PracticeNotebook — Caderno espiral pautado manuscrito (Fase 01 — Prática de Campo).
 * Substitui inputs fixos por anotações contextuais em ordem cronológica [F],
 * com som de escrita no papel, opção de riscar medições antigas, rascunho pautado
 * e diagnóstico inteligente baseado nas últimas anotações ativas (não riscadas).
 */

function parseNum(inputEl) {
  const raw = (inputEl?.value || '').replace(',', '.').trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

const fmtBR = (n, dec = 2) => n.toFixed(dec).replace('.', ',');

export class PracticeNotebook {
  constructor(els, callbacks) {
    this.els = els;
    this.callbacks = callbacks; // { getGroundTruth, onNewBuilding, onOpenChange, onToast }
    this.openState = false;
    this.activeTab = 'notes';
    this.entries = [];
    this._nextId = 1;
    this._pulseTimer = null;
    this.scrollBody = this.els.drawer.querySelector('.nb-body');

    this._bindEvents();
    this.setTab('notes', true);
    this._renderEntries();
  }

  isOpen() {
    return this.openState;
  }

  open(tab = null) {
    if (tab) this.setTab(tab, true);
    if (!this.openState) playPageFlipSound();
    this.openState = true;
    this.els.drawer.classList.add('is-open');
    this.els.drawer.setAttribute('aria-hidden', 'false');
    this.els.toggleBtn.classList.add('is-open');
    if (this.activeTab === 'notes') this._scrollNotesInternal();
    if (this.callbacks.onOpenChange) this.callbacks.onOpenChange(true);
  }

  close() {
    if (this.openState) playPageFlipSound();
    this.openState = false;
    this.els.drawer.classList.remove('is-open');
    this.els.drawer.setAttribute('aria-hidden', 'true');
    this.els.toggleBtn.classList.remove('is-open');
    if (document.activeElement && this.els.drawer.contains(document.activeElement)) {
      document.activeElement.blur();
    }
    if (this.callbacks.onOpenChange) this.callbacks.onOpenChange(false);
  }

  toggle() {
    if (this.openState) this.close();
    else this.open();
  }

  setTab(tab, silent = false) {
    if (!silent && tab !== this.activeTab) playPageFlipSound();
    this.activeTab = tab;
    const isGuide = tab === 'guide';
    this.els.tabGuide.classList.toggle('active', isGuide);
    this.els.tabNotes.classList.toggle('active', !isGuide);
    this.els.paneGuide.hidden = !isGuide;
    this.els.paneNotes.hidden = isGuide;
  }

  addTapeNote(info) {
    if (!info) return;
    if (info.mode === 'hi') {
      this._addEntry({
        kind: 'hi',
        value: info.value,
        text: `Alt. do instrumento (hᵢ) = ${fmtBR(info.value, 2)} m`,
      });
    } else {
      this._addEntry({
        kind: 'D',
        value: info.value,
        text: `Distância até a fachada = ${fmtBR(info.value, 2)} m`,
      });
    }
  }

  addOcularNote(zenithDeg, hzDeg) {
    this._addEntry({
      kind: 'ocular',
      value: zenithDeg,
      hz: hzDeg,
      text: `Leitura ocular: Z = ${fmtBR(zenithDeg, 2)}° | Hz = ${fmtBR(hzDeg, 1)}°`,
    });
  }

  _addEntry(entry) {
    const id = this._nextId++;
    this.entries.push({ ...entry, id, crossed: false });
    playWriteSound();
    this._pulseButton();
    this._renderEntries(id);
    if (this.callbacks.onToast) this.callbacks.onToast('✏️ Anotado no caderno');
  }

  _pulseButton() {
    const btn = this.els.toggleBtn;
    btn.classList.remove('is-jotted');
    void btn.offsetWidth;
    btn.classList.add('is-jotted');
    clearTimeout(this._pulseTimer);
    this._pulseTimer = setTimeout(() => btn.classList.remove('is-jotted'), 520);
  }

  _renderEntries(freshId = null) {
    const list = this.els.notesList;
    this.els.notesEmpty.hidden = this.entries.length > 0;
    list.innerHTML = '';

    for (const item of this.entries) {
      const li = document.createElement('li');
      li.className = 'nb-note-item';
      if (item.crossed) li.classList.add('is-crossed');
      if (item.id === freshId) li.classList.add('is-fresh');
      li.dataset.id = String(item.id);
      li.title = item.crossed ? 'Clique para restaurar esta anotação' : 'Clique para riscar esta anotação';
      li.textContent = `• ${item.text}`;
      list.appendChild(li);
    }

    if (freshId !== null && this.openState) {
      this._scrollNotesInternal();
    }
  }

  _scrollNotesInternal() {
    if (!this.scrollBody) return;
    this.scrollBody.scrollTop = this.scrollBody.scrollHeight;
  }

  _getLatestActive(kind) {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      if (this.entries[i].kind === kind && !this.entries[i].crossed) {
        return this.entries[i].value;
      }
    }
    return null;
  }

  resetForNewBuilding() {
    this.entries = [];
    this.els.inScratch.value = '';
    this.els.inTotal.value = '';
    this.els.feedbackBox.hidden = true;
    this.els.feedbackBox.className = 'nb-feedback';
    this.els.feedbackMsg.textContent = '';
    this.els.feedbackDiag.textContent = '';
    this._renderEntries();
  }

  _bindEvents() {
    this.els.toggleBtn.addEventListener('click', () => this.toggle());
    this.els.btnClose.addEventListener('click', () => this.close());
    this.els.tabGuide.addEventListener('click', () => this.setTab('guide'));
    this.els.tabNotes.addEventListener('click', () => this.setTab('notes'));

    this.els.notesList.addEventListener('click', (e) => {
      const li = e.target.closest('.nb-note-item[data-id]');
      if (!li) return;
      const item = this.entries.find((en) => String(en.id) === li.dataset.id);
      if (!item) return;
      item.crossed = !item.crossed;
      playCrossOutSound();
      this._renderEntries();
    });

    this.els.btnSubmit.addEventListener('click', () => this._evaluateReport());
    this.els.inTotal.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') this._evaluateReport();
    });
    this.els.btnBackField.addEventListener('click', () => this.close());
    this.els.btnNewBuilding.addEventListener('click', () => {
      this.resetForNewBuilding();
      this.close();
      this.callbacks.onNewBuilding();
    });
    this.els.btnGuideNew.addEventListener('click', () => {
      this.resetForNewBuilding();
      this.close();
      this.callbacks.onNewBuilding();
    });
  }

  _evaluateReport() {
    const ans = parseNum(this.els.inTotal);
    const fb = this.els.feedbackBox;
    if (ans === null || ans <= 0) {
      fb.hidden = false;
      fb.className = 'nb-feedback is-err';
      this.els.feedbackMsg.textContent = 'Preencha um valor positivo em metros na linha de altura final.';
      this.els.feedbackDiag.textContent = '';
      this.els.btnBackField.hidden = false;
      return;
    }

    const truth = this.callbacks.getGroundTruth();
    const Hreal = truth.targetH;
    const isOk = Math.abs(ans - Hreal) <= 0.35;

    const noteD = this._getLatestActive('D');
    const noteHi = this._getLatestActive('hi');
    const noteZ = this._getLatestActive('ocular');

    fb.hidden = false;
    fb.className = `nb-feedback ${isOk ? 'is-ok' : 'is-err'}`;

    if (isOk) {
      this.els.feedbackMsg.textContent =
        `Relatório aprovado! Sua resposta (${fmtBR(ans)} m) está dentro da tolerância (±0,35 m) da altura real (${fmtBR(Hreal)} m).`;
      this.els.feedbackDiag.textContent =
        'Excelente levantamento de campo: medições anotadas na caderneta, conversão angular e cálculo final validados!';
      this.els.btnBackField.hidden = true;
      return;
    }

    this.els.feedbackMsg.textContent =
      `Altura informada (${fmtBR(ans)} m) fora da tolerância (±0,35 m). Volte ao terreno ou revise suas contas.`;
    this.els.feedbackDiag.textContent = this._diagnoseError(ans, truth, noteD, noteHi, noteZ);
    this.els.btnBackField.hidden = false;
  }

  _diagnoseError(ans, truth, noteD, noteHi, noteZ) {
    const Hreal = truth.targetH;
    const missing = [];
    if (noteD === null) missing.push('Distância D');
    if (noteHi === null) missing.push('Altura do instrumento hᵢ');
    if (noteZ === null) missing.push('Ângulo zenital Z');

    const refHi = noteHi ?? truth.hi ?? 1.5;
    const refD = noteD ?? truth.D;

    const dhFromNotes = (noteD && noteZ !== null && noteZ > 0 && noteZ < 90)
      ? noteD * Math.tan(((90 - noteZ) * Math.PI) / 180)
      : null;

    if (Math.abs(ans - (Hreal - refHi)) <= 0.5 || (dhFromNotes !== null && Math.abs(ans - dhFromNotes) <= 0.45 && Math.abs(dhFromNotes + refHi - Hreal) <= 0.55)) {
      return 'Diagnóstico: Você esqueceu de somar a altura do instrumento (hᵢ)! A tangente calcula apenas o desnível acima do eixo da luneta.';
    }

    if (refD && noteZ !== null && noteZ > 1 && noteZ < 89) {
      const zRad = (noteZ * Math.PI) / 180;
      if (Math.abs(ans - (refD * Math.tan(zRad) + refHi)) <= 1.0 || Math.abs(ans - refD * Math.tan(zRad)) <= 1.0) {
        return 'Diagnóstico: Você usou o ângulo zenital (Z) direto na tangente! Converta primeiro para o ângulo de elevação α = 90° − Z.';
      }
    }

    if (missing.length > 0) {
      return `Diagnóstico: Faltou anotar no caderno (ou você riscou): ${missing.join(', ')}. Use [F] durante as medições para registrar os dados essenciais.`;
    }

    if (truth.station && truth.D > 0) {
      const exactZ = 90 - (Math.atan2(Hreal - truth.hi, truth.D) * 180) / Math.PI;
      if (Math.abs(noteD - truth.D) > 0.6) {
        return 'Diagnóstico: A última distância D anotada no caderno diverge da base da fachada. Estique a trena até o marco vermelho na base e anote novamente com [F].';
      }
      if (Math.abs(noteHi - truth.hi) > 0.12) {
        return 'Diagnóstico: A última altura hᵢ anotada diverge do tripé atual. Meça hᵢ novamente com a trena vertical e anote com [F].';
      }
      if (Math.abs(noteZ - exactZ) > 0.7) {
        return 'Diagnóstico: A última leitura zenital (Z) anotada ficou fora do prisma vermelho no topo do prédio. Revise a mira na ocular e anote novamente com [F].';
      }
    }

    if (dhFromNotes !== null && Math.abs(dhFromNotes + noteHi - Hreal) <= 0.5) {
      return 'Diagnóstico: Suas medições ativas no caderno estão corretas, mas houve diferença no cálculo final. Revise suas contas (α = 90° − Z, Δh = D × tan(α), H = Δh + hᵢ).';
    }

    return 'Diagnóstico: Revise se todas as medições ativas no caderno correspondem à mesma estação do tripé (clique em medições antigas para riscá-las).';
  }
}
