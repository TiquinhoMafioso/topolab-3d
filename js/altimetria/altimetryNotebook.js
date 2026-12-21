import { mountPocketCalculator } from '../fase1/pocketCalc.js';
import { playWriteSound, playCrossOutSound, playPageFlipSound, playRewardSound } from '../fase1/paperAudio.js';
import { showFieldCompletionMascot, hideFieldCompletionMascot, transitionToNextTerrain, navigateWithVignette } from '../fieldCompletionFx.js';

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
    const cotaATxt = Number(mission.cotaA ?? 100).toFixed(2).replace('.', ',');
    this.els.missionCard.innerHTML = `
      <span class="nb-ct-badge">${mission.badge}</span>
      <h4>${mission.title}</h4>
      <p>${mission.shortDesc}</p>
      <div class="alt-formula-box">
        ${isTaq
          ? '<div><strong>Taqueometria (K = 100):</strong></div><code>D_H = 100 · (FS − FI) · sen²(Z)</code><code>Δh = D_H · tan(90° − Z)</code>'
          : `<div><strong>Nivelamento Geométrico:</strong></div><code>Δh = ΣRé − ΣVante</code><code>Cota B = Cota A (${cotaATxt} m) + Δh</code>`}
      </div>
    `;
    const cotaRefEl = document.getElementById('alt-cota-a-ref');
    if (cotaRefEl) cotaRefEl.textContent = `Referência: Estaca A = ${cotaATxt} m`;

    this.els.taqBlock.hidden = !isTaq;
    this.els.nivBlock.hidden = isTaq;
    this.els.answerLabel.textContent = isTaq
      ? 'Altura Total H da Edificação (m):'
      : 'Cota Final da Estaca B (m):';
    this.els.inAnswer.placeholder = isTaq ? 'Ex.: 18,40' : 'Ex.: 102,15';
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

  _diagnoseTaqueometria(submittedH, truth) {
    const targetH = truth.mission.targetH;
    const err = Math.abs(submittedH - targetH);
    const fs = parseNum(this.els.inFs.value);
    const fi = parseNum(this.els.inFi.value);
    const zDeg = parseNum(this.els.inZ.value) || truth.zMiraDeg;
    const sinZ = Math.sin(zDeg * DEG);

    if (err <= 0.45) {
      return { ok: true, code: 'aprovado', msg: `Precisão excelente! Altura real do Farol H = ${targetH.toFixed(2)} m (erro de ${(err * 100).toFixed(0)} cm).` };
    }
    // Esqueceu de elevar sen(Z) ao quadrado ou omitiu sen²(Z)
    if (sinZ > 0.2 && sinZ < 0.96) {
      const hNoSin2 = targetH / (sinZ * sinZ);
      const hOnlySin = targetH / sinZ;
      if (Math.abs(submittedH - hNoSin2) <= 0.65) {
        return { ok: false, code: 'sem_sen2', msg: 'Esqueceu de multiplicar por sen²(Z) na fórmula da distância horizontal: Dₕ = 100 · (FS − FI) · sen²(Z).' };
      }
      if (Math.abs(submittedH - hOnlySin) <= 0.65) {
        return { ok: false, code: 'sem_quadrado_sen', msg: 'Você usou sen(Z) simples — na taqueometria lembre de elevar ao quadrado: sen²(Z)!' };
      }
    }
    // Diagnóstico dos 3 regimes de 2 triângulos (`below`, `mid`, `above`)
    const baseY = truth.mission.lighthouse?.baseY ?? 2.1;
    const topY = baseY + targetH;
    const eyeY = truth.station ? truth.station.y + truth.hi : baseY + 1.0;
    const hTop = Math.abs(topY - eyeY), hBot = Math.abs(baseY - eyeY);
    if (eyeY > topY) {
      if (submittedH < 0 && Math.abs(Math.abs(submittedH) - targetH) <= 0.65) {
        return { ok: false, code: 'subtracao_invertida', msg: 'Altura negativa! Acima do topo do Farol (Z₁ > 90° e Z₂ > 90°), subtraia o menor cateto do maior: H = d_base − d_topo.' };
      }
      if (hTop > 0.45 && Math.abs(submittedH - (hBot + hTop)) <= 0.65) {
        return { ok: false, code: 'triangulos_invertidos', msg: 'Você somou os 2 triângulos em vez de subtrair! Com o teodolito acima do topo do Farol (Z₁ > 90° e Z₂ > 90°), use H = d_base − d_topo.' };
      }
    } else if (eyeY < baseY) {
      if (hBot > 0.45 && Math.abs(submittedH - (hTop + hBot)) <= 0.65) {
        return { ok: false, code: 'triangulos_invertidos', msg: 'Você somou os 2 triângulos em vez de subtrair! Com o teodolito abaixo da base do Farol (Z₁ < 90° e Z₂ < 90°), use H = h_topo − h_base.' };
      }
    } else if (hBot > 0.45 && Math.abs(submittedH - Math.abs(hTop - hBot)) <= 0.65) {
      return { ok: false, code: 'triangulos_invertidos', msg: 'Você subtraiu os 2 triângulos em vez de somar! Como o teodolito está entre a base e o topo do Farol (Z₁ < 90° e Z₂ > 90°), use H = h₁ + h₂.' };
    }
    // Esqueceu constante K = 100
    if (Math.abs(submittedH * 100 - targetH) <= 0.8 || Math.abs(submittedH / 100 - targetH) <= 0.8) {
      return { ok: false, code: 'sem_constante_k', msg: 'Confira a constante estadimétrica K = 100 ao converter (FS − FI) em distância horizontal.' };
    }
    if (Number.isFinite(fs) && Number.isFinite(fi) && fi > fs) {
      return { ok: false, code: 'fios_invertidos', msg: 'FI ficou maior que FS nas anotações — lembre que o Fio Superior (FS) lê o número mais alto da Mira.' };
    }
    return {
      ok: false, code: 'erro_taqueometria',
      msg: `Diferença de ${err.toFixed(2)} m. Envie o Estagiário à base do Farol ([Q]), use zoom até 12× para ler FS e FI na Mira, calcule Dₕ = 100·(FS−FI)·sen²(Z) e feche H com topo (Z₁) e base (Z₂) do Farol.`,
    };
  }

  _diagnoseNivelamento(submittedCota, truth) {
    const { cotaB, deltaH, cotaA } = truth.mission;
    const err = Math.abs(submittedCota - cotaB);
    if (err <= 0.12) {
      return { ok: true, code: 'aprovado', msg: `Nivelamento aprovado! Cota B real = ${cotaB.toFixed(2)} m (Δh = ${deltaH >= 0 ? '+' : ''}${deltaH.toFixed(2)} m, erro ${(err * 100).toFixed(0)} cm).` };
    }
    const invertedCota = cotaA - deltaH;
    if (Math.abs(deltaH) > 0.35 && Math.abs(submittedCota - invertedCota) <= 0.22) {
      return { ok: false, code: 'vante_menos_re', msg: 'Você inverteu Vante − Ré em vez de Ré − Vante! O sinal de Δh ficou trocado.' };
    }
    const cotaATxt = Number(cotaA).toFixed(2).replace('.', ',');
    if (Math.abs(submittedCota - deltaH) <= 0.22) {
      return { ok: false, code: 'esqueceu_cota_a', msg: `Você digitou apenas o desnível Δh — lembre de somar à Cota A (${cotaATxt} m) para entregar a Cota B!` };
    }
    if (Math.abs(err - 0.1) <= 0.03 || Math.abs(err - 1.0) <= 0.05) {
      return { ok: false, code: 'erro_leitura_mira', msg: 'Quase lá! Reconfira os decímetros/metros na régua da Mira Falante (blocos pretos = metros pares, vermelhos = ímpares).' };
    }
    return {
      ok: false, code: 'erro_nivelamento',
      msg: `Diferença de ${err.toFixed(2)} m. Confirme se o aparelho está no modo Nível Óptico (Z = 90°), leia Ré na Estaca A e Vante na Estaca B, e aplique Cota B = ${cotaATxt} + (ΣRé − ΣVante).`,
    };
  }

  _submit() {
    if (!this.mission) return;
    const val = parseNum(this.els.inAnswer.value);
    if (!Number.isFinite(val)) {
      this.cb.onToast('Digite um valor numérico válido antes de entregar.');
      return;
    }

    const truth = this.cb.getDiagnosticTruth();
    this.attemptCount += 1;
    const res = this.mission.mode === 'taqueometria'
      ? this._diagnoseTaqueometria(val, truth)
      : this._diagnoseNivelamento(val, truth);

    const targetVal = this.mission.mode === 'taqueometria' ? this.mission.targetH : this.mission.cotaB;
    const errM = Math.abs(val - targetVal);

    this.els.feedbackBox.hidden = false;
    this.els.feedbackBox.className = `nb-feedback ${res.ok ? 'is-ok' : 'is-err'}`;
    this.els.feedbackMsg.textContent = res.ok ? '✓ Relatório de Altimetria Aprovado!' : '✗ Revisão necessária no levantamento';
    this.els.feedbackDiag.textContent = res.msg;
    this.els.btnNewMission.hidden = !res.ok;
    const btnMenu = document.getElementById('btn-nb-to-menu');
    if (btnMenu) btnMenu.hidden = !res.ok;

    if (res.ok) {
      playRewardSound();
      const tol = this.mission.mode === 'taqueometria' ? 0.45 : 0.12;
      const rank = errM <= tol * 0.2 ? 'S' : errM <= tol * 0.55 ? 'A' : 'B';
      showFieldCompletionMascot({ rank, errorCm: Math.round(errM * 100) });
    }
    this.cb.onSubmitted({
      scenario: `alt_${this.mission.mode}_${truth.mission.title.slice(0, 18)}`,
      attemptNumber: this.attemptCount,
      targetH: targetVal,
      submittedH: val,
      errorM: errM,
      isApproved: res.ok,
      errorDiagnosis: res.code,
      timeSpentSec: Math.max(1, Math.round((performance.now() - this.startedAt) / 1000)),
    });
  }
}
