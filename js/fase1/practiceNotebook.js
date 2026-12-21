import { playWriteSound, playCrossOutSound, playPageFlipSound, playRewardSound } from './paperAudio.js';
import { showFieldCompletionMascot, hideFieldCompletionMascot, transitionToNextTerrain, navigateWithVignette } from '../fieldCompletionFx.js';
import { completeContract, hasItem } from '../company.js';
import { mountPocketCalculator } from './pocketCalc.js';

/**
 * PracticeNotebook — Caderno espiral pautado manuscrito (Fase 01 — Prática de Campo).
 * Exibe contrato ativo, anotações contextuais [F] com som de escrita, risco de medições,
 * mini calculadora (item calc_pocket), rascunho pautado e recibo de recompensa (anti-farm).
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
    this.callbacks = callbacks;
    this.openState = false;
    this.activeTab = 'notes';
    this.entries = [];
    this._nextId = 1;
    this._pulseTimer = null;
    this.scrollBody = this.els.drawer.querySelector('.nb-body');

    this.contract = null;
    this.attempts = 0;
    this.contractCompleted = false;
    this.calcMounted = false;
    this.scenarioStartedAt = Date.now();

    this._bindEvents();
    this._syncCalcUnlock();
    this.setTab('notes', true);
    this._renderEntries();
  }

  isOpen() { return this.openState; }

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

  toggle() { if (this.openState) this.close(); else this.open(); }

  setTab(tab, silent = false) {
    if (!silent && tab !== this.activeTab) playPageFlipSound();
    this.activeTab = tab;
    const isGuide = tab === 'guide';
    this.els.tabGuide.classList.toggle('active', isGuide);
    this.els.tabNotes.classList.toggle('active', !isGuide);
    this.els.paneGuide.hidden = !isGuide;
    this.els.paneNotes.hidden = isGuide;
  }

  setContract(contract) {
    this.contract = contract;
    this.attempts = 0;
    this.contractCompleted = false;
    this.scenarioStartedAt = Date.now();
    this.els.btnSubmit.disabled = false;
    this.els.btnSubmit.textContent = 'Entregar Relatório';
    if (this.els.receipt) this.els.receipt.hidden = true;
    if (!contract || !this.els.contractCard) return;

    if (this.callbacks.standalonePractice) {
      this.els.contractCard.className = 'nb-contract-card';
      this.els.contractCard.innerHTML = `
        <div class="nb-contract-top">
          <strong>${contract.title || 'Prática de Campo — Fase 01'}</strong>
          <span class="nb-contract-tag">${contract.shortTag || 'Medição ao Vivo'}</span>
        </div>
        <div class="nb-contract-desc">${contract.desc || ''}</div>
      `;
      return;
    }

    this.els.contractCard.className = `nb-contract-card ${contract.isVip ? 'is-vip' : ''}`;
    this.els.contractCard.innerHTML = `
      <div class="nb-contract-top">
        <span>${contract.title}</span>
        ${contract.isVip ? '<span class="nb-contract-vip">VIP 1,6×</span>' : ''}
      </div>
      <div><strong>Cliente:</strong> ${contract.client}</div>
      <div>${contract.desc}</div>
      <div class="nb-contract-meta">Recompensa est.: R$ ${contract.basePay} · +${contract.baseRep} Rep (até 130% no Rank S)</div>
    `;
  }

  addTapeNote(info) {
    if (!info) return;
    if (info.mode === 'hi') {
      this._addEntry({ kind: 'hi', value: info.value, text: `Alt. do instrumento (hᵢ) = ${fmtBR(info.value, 2)} m` });
    } else {
      const incl = Boolean(info.isInclined);
      this._addEntry({
        kind: 'D', value: info.value, isInclined: incl,
        text: incl ? `⚠️ Distância Inclinada (Dᵢ) = ${fmtBR(info.value, 2)} m` : `Distância até a fachada (D) = ${fmtBR(info.value, 2)} m`,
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
    playWriteSound(); this._pulseButton(); this._renderEntries(id);
    this.callbacks.onNotesChanged?.();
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
    if (freshId !== null && this.openState) this._scrollNotesInternal();
  }

  _scrollNotesInternal() {
    if (this.scrollBody) this.scrollBody.scrollTop = this.scrollBody.scrollHeight;
  }

  getActiveMeasurements() {
    return { D: this._getLatestActive('D'), hi: this._getLatestActive('hi'), z1: this._getLatestActive('ocular') };
  }

  _getLatestActive(kind) {
    for (let i = this.entries.length - 1; i >= 0; i--) {
      if (this.entries[i].kind === kind && !this.entries[i].crossed) return this.entries[i].value;
    }
    return null;
  }

  _syncCalcUnlock() {
    if (!this.els.calcToggle || !this.els.calcBox) return;
    const unlocked = this.callbacks.standalonePractice || hasItem('calc_pocket');
    this.els.calcToggle.hidden = !unlocked;
    if (!unlocked) this.els.calcBox.hidden = true;
    else if (!this.calcMounted) {
      mountPocketCalculator(this.els.calcBox);
      this.calcMounted = true;
    }
  }

  resetForNewBuilding() {
    this.entries = [];
    this.attempts = 0;
    this.contractCompleted = false;
    this.scenarioStartedAt = Date.now();
    this.els.inScratch.value = '';
    this.els.inTotal.value = '';
    this.els.btnSubmit.disabled = false;
    this.els.btnSubmit.textContent = 'Entregar Relatório';
    this.els.feedbackBox.hidden = true;
    this.els.feedbackBox.className = 'nb-feedback';
    if (this.els.receipt) this.els.receipt.hidden = true;
    const btnMenu = document.getElementById('btn-nb-to-menu');
    if (btnMenu) btnMenu.hidden = true;
    hideFieldCompletionMascot();
    this._renderEntries();
  }

  _bindEvents() {
    this.els.toggleBtn.addEventListener('click', () => this.toggle());
    this.els.btnClose.addEventListener('click', () => this.close());
    this.els.tabGuide.addEventListener('click', () => this.setTab('guide'));
    this.els.tabNotes.addEventListener('click', () => this.setTab('notes'));

    if (this.els.calcToggle) {
      this.els.calcToggle.addEventListener('click', () => {
        this.els.calcBox.hidden = !this.els.calcBox.hidden;
      });
    }
    window.addEventListener('topolab:company-change', () => this._syncCalcUnlock());

    this.els.notesList.addEventListener('click', (e) => {
      const li = e.target.closest('.nb-note-item[data-id]');
      const item = li && this.entries.find((en) => String(en.id) === li.dataset.id);
      if (!item) return;
      item.crossed = !item.crossed;
      playCrossOutSound(); this._renderEntries();
      this.callbacks.onNotesChanged?.();
    });

    this.els.btnSubmit.addEventListener('click', () => this._evaluateReport());
    this.els.inTotal.addEventListener('keydown', (e) => { if (e.key === 'Enter') this._evaluateReport(); });
    this.els.btnBackField.addEventListener('click', () => this.close());

    const startNext = () => { this.close(); transitionToNextTerrain(() => { this.resetForNewBuilding(); this.callbacks.onNewBuilding(); }); };
    this.els.btnNewBuilding.addEventListener('click', startNext);
    this.els.btnGuideNew.addEventListener('click', startNext);
    document.getElementById('btn-nb-to-menu')?.addEventListener('click', () => navigateWithVignette('index.html'));
    if (this.els.btnBackOffice) this.els.btnBackOffice.addEventListener('click', () => { this.close(); this.callbacks.onReturnToOffice?.(); });
  }

  _renderReceipt(res, Hreal) {
    const rec = this.els.receipt;
    if (!rec) return;
    const stars = '⭐'.repeat(res.stars);
    const nextLbl = res.rankInfo.next
      ? `${res.rankInfo.current.title} → ${res.rankInfo.next.title} (${res.company.reputation}/${res.rankInfo.next.minRep} Rep)`
      : `${res.rankInfo.current.title} (Patente Máxima!)`;
    const promoHtml = res.promoted
      ? `<div class="nb-rec-promo">🎉 PROMOÇÃO DE PATENTE: ${res.promotedTo}!</div>`
      : '';

    rec.innerHTML = `
      <div class="nb-rec-head">
        <span class="nb-rec-rank"><span class="nb-rec-rank-badge">RANK ${res.rank}</span> ${stars}</span>
        <span class="nb-rec-err">H real: ${fmtBR(Hreal)} m · Erro: ${res.errorCm} cm</span>
      </div>
      <div class="nb-rec-stats">
        <span class="nb-rec-money">+ R$ ${res.earnedMoney}</span>
        <span class="nb-rec-rep">+ ${res.earnedRep} Reputação</span>
      </div>
      <div class="nb-rec-bar-wrap">
        <span>${nextLbl}</span>
        <div class="nb-rec-bar"><div class="nb-rec-fill" style="width:${res.rankInfo.progressPct.toFixed(1)}%"></div></div>
      </div>
      ${promoHtml}
    `;
    rec.hidden = false;
  }

  _evaluateReport() {
    if (this.contractCompleted) return;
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

    this.attempts += 1;
    const truth = this.callbacks.getGroundTruth();
    const Hreal = truth.targetH;
    const absErr = Math.abs(ans - Hreal);
    const isOk = absErr <= 0.35;
    const timeSpentSec = Math.max(0, Math.round((Date.now() - this.scenarioStartedAt) / 1000));
    const noteD = this._getLatestActive('D');
    const noteHi = this._getLatestActive('hi');
    const noteZ = this._getLatestActive('ocular');
    const emitReport = (approved, diagCat) => this.callbacks.onReportSubmitted?.({
      scenario: truth.scenarioId || 'flat', attemptNumber: this.attempts,
      targetH: Hreal, submittedH: ans, errorM: absErr,
      isApproved: approved, errorDiagnosis: diagCat, timeSpentSec,
    });

    fb.hidden = false;
    fb.className = `nb-feedback ${isOk ? 'is-ok' : 'is-err'}`;

    if (isOk) {
      this.contractCompleted = true;
      this.els.btnSubmit.disabled = true;
      this.els.btnSubmit.textContent = 'Relatório Aprovado ✓';
      this.els.feedbackDiag.hidden = true;
      this.els.btnBackField.hidden = true;
      emitReport(true, 'aprovado');

      if (this.callbacks.standalonePractice) {
        if (this.els.btnBackOffice) this.els.btnBackOffice.hidden = true;
        this.els.feedbackMsg.textContent = 'Medição aprovada dentro da tolerância (±0,35 m)!';
        const errCm = Math.round(absErr * 100);
        const stars = absErr <= 0.05 ? '⭐⭐⭐⭐⭐' : absErr <= 0.15 ? '⭐⭐⭐⭐' : '⭐⭐⭐';
        const rank = absErr <= 0.05 ? 'S' : absErr <= 0.15 ? 'A' : 'B';
        playRewardSound();
        showFieldCompletionMascot({ rank, errorCm: errCm });
        const btnMenu = document.getElementById('btn-nb-to-menu');
        if (btnMenu) btnMenu.hidden = false;
        if (this.els.receipt) {
          this.els.receipt.innerHTML = `<div class="nb-rec-head"><span class="nb-rec-rank"><span class="nb-rec-rank-badge">PRECISÃO ${rank}</span> ${stars}</span><span class="nb-rec-err">H real: ${fmtBR(Hreal)} m · Erro: ${errCm} cm</span></div>`;
          this.els.receipt.hidden = false;
        }
        return;
      }

      this.els.feedbackMsg.textContent = 'Serviço aprovado e pago ao seu escritório!';
      if (this.els.btnBackOffice) this.els.btnBackOffice.hidden = false;
      const contract = this.contract || { id: 'OS-000', client: 'Cliente', title: 'Levantamento', basePay: 220, baseRep: 60, isVip: false };
      const reward = completeContract({ contract, errorMeters: absErr, attempts: this.attempts });
      playRewardSound();
      this._renderReceipt(reward, Hreal);
      return;
    }

    const diag = this._diagnoseError(ans, truth, noteD, noteHi, noteZ);
    emitReport(false, diag.category);
    this.els.feedbackDiag.hidden = false;
    if (this.els.receipt) this.els.receipt.hidden = true;
    this.els.feedbackMsg.textContent = `Altura informada (${fmtBR(ans)} m) fora da tolerância (±0,35 m). Volte ao terreno ou revise suas contas.`;
    this.els.feedbackDiag.textContent = diag.text;
    this.els.btnBackField.hidden = false;
    if (this.els.btnBackOffice) this.els.btnBackOffice.hidden = true;
  }

  _diagnoseError(ans, truth, noteD, noteHi, noteZ) {
    const latestD = [...this.entries].reverse().find((e) => e.kind === 'D' && !e.crossed);
    if (latestD?.isInclined) {
      return { category: 'trena_inclinada', text: 'Você anotou a Distância Inclinada (Dᵢ) com a trena em desnível em vez da Distância Horizontal (D), o que distorceu o triângulo retângulo. Para usar a trena na Fase 01, arme o tripé no mesmo nível da base do prédio.' };
    }
    const Hreal = truth.targetH;
    const isSloped = truth.station && Math.abs(truth.station.y - (truth.buildingBaseY || 0)) > 0.35;
    if (isSloped) {
      const zNotes = this.entries.filter((e) => !e.crossed && e.kind === 'ocular');
      if (noteD === null) return { category: 'visada_ou_distancia', text: 'Diagnóstico: Faltou anotar a Distância Horizontal (D) com a trena [T] + [F] até a fachada do prédio.' };
      if (zNotes.length < 2) return { category: 'visada_ou_distancia', text: 'Diagnóstico: Neste terreno com desnível, anote duas leituras zenitais na ocular — uma mirando o topo (Z₁) e outra mirando a base do edifício (Z₂)!' };
      return { category: 'visada_ou_distancia', text: 'Diagnóstico: Confira se somou (teodolito no meio) ou subtraiu (teodolito acima/abaixo) os dois triângulos usando α = |90° − Z| e a distância horizontal D.' };
    }

    const missing = [];
    if (noteD === null) missing.push('Distância D');
    if (noteHi === null) missing.push('Altura do instrumento hᵢ');
    if (noteZ === null) missing.push('Ângulo zenital Z');

    const refHi = noteHi ?? truth.hi ?? 1.5;
    const refD = noteD ?? truth.D;
    const dhFromNotes = (noteD && noteZ !== null && noteZ > 0 && noteZ < 90)
      ? noteD * Math.tan(((90 - noteZ) * Math.PI) / 180) : null;

    if (Math.abs(ans - (Hreal - refHi)) <= 0.5 || (dhFromNotes !== null && Math.abs(ans - dhFromNotes) <= 0.45 && Math.abs(dhFromNotes + refHi - Hreal) <= 0.55)) {
      return { category: 'esqueceu_hi', text: 'Diagnóstico: Você esqueceu de somar a altura do instrumento (hᵢ)! A tangente calcula apenas o desnível acima do eixo da luneta.' };
    }
    if (refD && noteZ !== null && noteZ > 1 && noteZ < 89) {
      const zRad = (noteZ * Math.PI) / 180;
      if (Math.abs(ans - (refD * Math.tan(zRad) + refHi)) <= 1.0 || Math.abs(ans - refD * Math.tan(zRad)) <= 1.0) {
        return { category: 'zenital_sem_conversao', text: 'Diagnóstico: Você usou o ângulo zenital (Z) direto na tangente! Converta primeiro para o ângulo de elevação α = 90° − Z.' };
      }
    }
    if (missing.length > 0) {
      return { category: 'visada_ou_distancia', text: `Diagnóstico: Faltou anotar no caderno (ou você riscou): ${missing.join(', ')}. Use [F] durante as medições para registrar os dados essenciais.` };
    }
    if (truth.station && Math.abs(noteHi - truth.hi) > 0.12) {
      return { category: 'visada_ou_distancia', text: 'Diagnóstico: A última altura hᵢ anotada diverge do tripé atual. Meça hᵢ novamente com a trena vertical e anote com [F].' };
    }
    if (dhFromNotes !== null) {
      if (Math.abs(dhFromNotes + noteHi - Hreal) > 0.45) {
        return { category: 'visada_ou_distancia', text: 'Diagnóstico: As medições anotadas (D e Z) não fecham com a altura do prédio — confira se mirou exatamente na borda superior da platibanda acima do ponto onde encostou a trena.' };
      }
      return { category: 'visada_ou_distancia', text: 'Diagnóstico: Suas medições ativas no caderno fecham com o prédio, mas houve diferença no cálculo final. Revise suas contas (α = 90° − Z, Δh = D × tan(α), H = Δh + hᵢ).' };
    }
    return { category: 'visada_ou_distancia', text: 'Diagnóstico: Revise se todas as medições ativas no caderno correspondem à mesma estação e ao mesmo alinhamento vertical na fachada.' };
  }
}
