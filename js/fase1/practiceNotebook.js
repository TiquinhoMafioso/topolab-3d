/**
 * PracticeNotebook — Caderneta retrátil de campo (desliza de baixo para cima à direita).
 * 100% manual: nunca preenche medidas automaticamente.
 * Pode ser aberta a qualquer momento (caminhando, segurando a trena ou olhando pela ocular).
 */

function parseNum(inputEl) {
  const raw = (inputEl?.value || '').replace(',', '.').trim();
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) ? n : null;
}

export class PracticeNotebook {
  constructor(els, callbacks) {
    this.els = els;
    this.callbacks = callbacks; // { getGroundTruth, onNewBuilding, onOpenChange }
    this.openState = false;
    this.activeTab = 'notes';
    this._bindEvents();
    this.setTab('guide');
  }

  isOpen() {
    return this.openState;
  }

  open(tab = null) {
    if (tab) this.setTab(tab);
    this.openState = true;
    this.els.drawer.classList.add('is-open');
    this.els.drawer.setAttribute('aria-hidden', 'false');
    this.els.toggleBtn.classList.add('is-open');
    if (this.callbacks.onOpenChange) this.callbacks.onOpenChange(true);
  }

  close() {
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

  setTab(tab) {
    this.activeTab = tab;
    const isGuide = tab === 'guide';
    this.els.tabGuide.classList.toggle('active', isGuide);
    this.els.tabNotes.classList.toggle('active', !isGuide);
    this.els.paneGuide.hidden = !isGuide;
    this.els.paneNotes.hidden = isGuide;
  }

  resetForNewBuilding() {
    this.els.inD.value = '';
    this.els.inHi.value = '';
    this.els.inZ.value = '';
    this.els.inScratch.value = '';
    this.els.inTotal.value = '';
    this.els.feedbackBox.hidden = true;
    this.els.feedbackBox.className = 'nb-feedback';
    this.els.feedbackMsg.textContent = '';
    this.els.feedbackDiag.textContent = '';
  }

  _bindEvents() {
    this.els.toggleBtn.addEventListener('click', () => this.toggle());
    this.els.btnClose.addEventListener('click', () => this.close());
    this.els.tabGuide.addEventListener('click', () => this.setTab('guide'));
    this.els.tabNotes.addEventListener('click', () => this.setTab('notes'));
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
      this.els.feedbackMsg.textContent = 'Informe um valor numérico positivo para a Altura Total (m).';
      this.els.feedbackDiag.textContent = '';
      this.els.btnBackField.hidden = false;
      return;
    }

    const truth = this.callbacks.getGroundTruth();
    const Hreal = truth.targetH;
    const diff = ans - Hreal;
    const isOk = Math.abs(diff) <= 0.35;

    const noteD = parseNum(this.els.inD);
    const noteHi = parseNum(this.els.inHi);
    const noteZ = parseNum(this.els.inZ);

    fb.hidden = false;
    fb.className = `nb-feedback ${isOk ? 'is-ok' : 'is-err'}`;

    if (isOk) {
      this.els.feedbackMsg.textContent =
        `Relatório aprovado! Sua resposta (${ans.toFixed(2)} m) está dentro da tolerância (±0,35 m) da altura real (${Hreal.toFixed(2)} m).`;
      this.els.feedbackDiag.textContent =
        'Excelente trabalho de campo: posicionamento, nivelamento, trena, leitura na ocular e cálculo executados com autonomia.';
      this.els.btnBackField.hidden = true;
      return;
    }

    this.els.feedbackMsg.textContent =
      `A altura informada (${ans.toFixed(2)} m) ficou fora da tolerância (±0,35 m). Volte ao terreno para conferir suas medições e tente novamente.`;
    this.els.feedbackDiag.textContent = this._diagnoseError(ans, truth, noteD, noteHi, noteZ);
    this.els.btnBackField.hidden = false;
  }

  _diagnoseError(ans, truth, noteD, noteHi, noteZ) {
    const Hreal = truth.targetH;
    const refHi = noteHi ?? truth.hi ?? 1.5;
    const refD = noteD ?? truth.D;

    // 1) Esqueceu de somar a altura do instrumento hᵢ
    const forgotHiReal = Math.abs(ans - (Hreal - refHi)) <= 0.5;
    const dhFromNotes = (noteD && noteZ !== null && noteZ > 0 && noteZ < 90)
      ? noteD * Math.tan(((90 - noteZ) * Math.PI) / 180)
      : null;
    const forgotHiNotes = dhFromNotes !== null && Math.abs(ans - dhFromNotes) <= 0.45 && Math.abs(dhFromNotes + refHi - Hreal) <= 0.55;
    if (forgotHiReal || forgotHiNotes) {
      return 'Diagnóstico: Você provavelmente esqueceu de somar a altura do instrumento (hᵢ)! A leitura angular mede apenas o desnível acima da luneta.';
    }

    // 2) Usou o ângulo zenital Z direto na tangente em vez de α = 90° - Z
    if (refD && noteZ !== null && noteZ > 1 && noteZ < 89) {
      const zRad = (noteZ * Math.PI) / 180;
      const wrongWithHi = refD * Math.tan(zRad) + refHi;
      const wrongNoHi = refD * Math.tan(zRad);
      if (Math.abs(ans - wrongWithHi) <= 1.0 || Math.abs(ans - wrongNoHi) <= 1.0) {
        return 'Diagnóstico: Você usou o ângulo zenital (Z) direto na tangente! O teodolito mede a partir do zênite (0° no alto) — use α = 90° − Z.';
      }
    }

    // 3) Divergência nas medições anotadas na caderneta em relação ao prédio/estação real
    if (truth.station && truth.D > 0) {
      const exactZ = 90 - (Math.atan2(Hreal - truth.hi, truth.D) * 180) / Math.PI;
      if (noteD !== null && Math.abs(noteD - truth.D) > 0.6) {
        return 'Diagnóstico: A distância D anotada na caderneta diverge da distância real até o marco na base da fachada. Puxe a trena novamente até a fachada!';
      }
      if (noteHi !== null && Math.abs(noteHi - truth.hi) > 0.12) {
        return 'Diagnóstico: A altura do instrumento (hᵢ) anotada diverge da altura atual do teodolito. Meça hᵢ novamente com a trena vertical!';
      }
      if (noteZ !== null && Math.abs(noteZ - exactZ) > 0.7) {
        return 'Diagnóstico: O ângulo zenital (Z) anotado na caderneta diverge do prisma vermelho no topo do prédio. Revise o alinhamento da mira na ocular!';
      }
    }

    if (dhFromNotes !== null && noteHi !== null) {
      const impliedH = dhFromNotes + noteHi;
      if (Math.abs(impliedH - Hreal) > 0.5) {
        return 'Diagnóstico: Os valores anotados na caderneta resultam em uma altura diferente do prédio real. Confira se mediu D até a base da fachada e se mirou exatamente no topo.';
      }
      return 'Diagnóstico: Suas medições anotadas estão consistentes com o prédio, mas houve diferença no cálculo final. Revise suas contas na aba de anotações.';
    }

    return 'Diagnóstico: Confira se mediu D até a base da fachada, hᵢ no tripé e o ângulo zenital Z no prisma do topo, lembrando de converter Z para elevação (90° − Z) e somar hᵢ.';
  }
}
