import { getPhase1SolvedCount } from '../hub.js';
import {
  getCompany,
  completeSetup,
  markFeedbacksRead,
  getUnreadFeedbackCount,
  clearUnreadCall,
} from '../company.js';
import { mountCompanyUi, openCompanyModal } from '../companyUi.js';
import { generatePhase1Contract } from '../fase1/contracts.js';
import { playPhoneRingSound, playPaperRustleSound } from '../fase1/paperAudio.js';
import { createPracticeApp } from '../fase1/practiceApp.js';
import { OfficeScene } from './officeScene.js';

/**
 * OfficeApp — Controlador do Hub 3D em 1ª pessoa do Escritório em `escritorio.html`.
 * Gerencia o cadastro inicial, os 4 objetos clicáveis da mesa (Papelada, Telefone,
 * Pasta de Alvarás/Loja, Caixa de Entrada de Feedbacks) e a transição limpa Mesa ↔ Campo 3D.
 */

const PHONE_TIPS = [
  'Dica de campo: escolha sempre uma estação com boa distância da fachada — ângulos de elevação muito fechados ampliam qualquer pequeno erro na leitura zenital.',
  'Dica de campo: no nivelamento 3D, gire dois parafusos calantes em sentidos opostos para corrigir um eixo e use o terceiro para o eixo perpendicular.',
  'Dica de campo: lembre-se de medir a altura do instrumento (hᵢ) com a trena vertical após nivelar o tripé — o ajuste das pernas altera o hᵢ real.',
  'Dica de campo: ao medir D com a trena no chão, mire a ocular exatamente na borda superior da platibanda no mesmo alinhamento vertical onde você encostou a trena.',
];

function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function initOfficeHub() {
  const $ = (id) => document.getElementById(id);
  const officeShell = $('office-shell');
  const practiceShell = $('practice-shell');
  if (!officeShell || !practiceShell) return;

  // Modo Carreira em manutenção: libera apenas a Prática de Campo ao vivo da Fase 01 (?modo=pratica)
  const modeParam = new URLSearchParams(window.location.search).get('modo');
  if (modeParam !== 'pratica') {
    window.location.replace('index.html');
    return;
  }
  if (getPhase1SolvedCount() < 10) {
    window.location.replace('fase1-exercicios.html');
    return;
  }

  // Modo Prática de Campo ao Vivo da Fase 01 (entra direto na cena 3D em 3ª pessoa)
  officeShell.hidden = true;
  practiceShell.hidden = false;
  document.body.classList.add('is-practice-mode');
  const backLink = document.querySelector('.f1-topbar .back-link');
  if (backLink) {
    backLink.href = 'fase1-exercicios.html';
    backLink.textContent = '← Voltar à Fase 01';
  }
  const badge = document.querySelector('.f1-topbar .f1-badge');
  if (badge) badge.textContent = 'FASE 01 · PRÁTICA';
  const titleEl = $('esc-page-title');
  if (titleEl) titleEl.textContent = 'Prática de Campo | Medição ao Vivo 3D';
  const btnBackDesk = $('btn-back-to-desk');
  if (btnBackDesk) btnBackDesk.hidden = true;

  const practice = createPracticeApp({ standalonePractice: true });
  practice?.enterWithContract(generatePhase1Contract());
  return;

  mountCompanyUi($('esc-top-actions'), 'prepend');

  const ui = {
    pageTitle: $('esc-page-title'),
    btnBackDesk: $('btn-back-to-desk'),
    tooltip: $('off-tooltip'),
    dockPhoneBadge: $('off-dock-phone-badge'),
    dockFbBadge: $('off-dock-fb-badge'),
    // Modais da mesa
    setupModal: $('off-setup-modal'),
    inOwner: $('off-in-owner'),
    inCompany: $('off-in-company'),
    btnSaveSetup: $('btn-off-save-setup'),
    contractsModal: $('off-contracts-modal'),
    contractsList: $('off-contracts-list'),
    btnRerollContracts: $('btn-off-reroll-contracts'),
    phoneModal: $('off-phone-modal'),
    phoneCaller: $('off-phone-caller'),
    phoneMsg: $('off-phone-msg'),
    phoneOfferBox: $('off-phone-offer-box'),
    fbModal: $('off-feedback-modal'),
    fbList: $('off-fb-list'),
    btnOpenRanking: $('btn-off-open-ranking'),
  };

  let view = 'office'; // 'office' | 'field'
  let boardContracts = [];
  let practiceCtrl = null;
  let quickOfferContract = null;

  function ensureBoardContracts() {
    if (boardContracts.length === 3) return;
    boardContracts = [generatePhase1Contract(), generatePhase1Contract(), generatePhase1Contract()];
  }

  function closeDeskModals() {
    ui.contractsModal.hidden = true;
    ui.phoneModal.hidden = true;
    ui.fbModal.hidden = true;
  }

  function syncOfficeVisuals() {
    const st = getCompany();
    const unreadFb = getUnreadFeedbackCount(st);
    officeScene.setOfficeName(st.name);
    officeScene.setAlerts({ phoneRinging: st.hasUnreadCall, unreadFeedbacks: unreadFb });

    ui.dockPhoneBadge.hidden = !st.hasUnreadCall;
    ui.dockFbBadge.hidden = unreadFb === 0;
    ui.dockFbBadge.textContent = String(unreadFb);
  }

  function getTooltipCopy(id) {
    const st = getCompany();
    const unread = getUnreadFeedbackCount(st);
    if (id === 'contracts') return ['📄 Ordens de Serviço', 'Clique para escolher 1 dos 3 contratos'];
    if (id === 'phone') {
      return st.hasUnreadCall
        ? ['📞 Telefone Tocando!', 'Clique para atender a ligação']
        : ['📞 Telefone do Escritório', 'Ouvir recados e dicas de campo'];
    }
    if (id === 'permits') return ['📁 Alvarás & Equipamentos', 'Abrir Loja, Uniformes e Upgrades'];
    return [
      '📥 Feedbacks & Classificação',
      unread > 0 ? `${unread} avaliação(ões) não lida(s) + Ranking` : 'Avaliações de clientes e Ranking Regional',
    ];
  }

  function enterFieldWithContract(contract) {
    closeDeskModals();
    view = 'field';
    officeScene.setActive(false);
    officeShell.hidden = true;
    practiceShell.hidden = false;
    ui.btnBackDesk.hidden = false;
    ui.pageTitle.textContent = 'Escritório de Topografia | Campo — Altimetria';
    document.body.classList.add('is-practice-mode');

    if (!practiceCtrl) {
      practiceCtrl = createPracticeApp({
        onReturnToOffice: () => enterOfficeView(),
      });
    }
    practiceCtrl.enterWithContract(contract);
  }

  function enterOfficeView() {
    view = 'office';
    if (practiceCtrl) practiceCtrl.pause();
    practiceShell.hidden = true;
    officeShell.hidden = false;
    ui.btnBackDesk.hidden = true;
    ui.pageTitle.textContent = 'Escritório de Topografia | Minha Mesa';
    document.body.classList.remove('is-practice-mode');
    officeScene.setActive(true);
    syncOfficeVisuals();

    if (getCompany().hasUnreadCall) {
      setTimeout(() => { if (view === 'office') playPhoneRingSound(); }, 380);
    }
  }

  function openContractsModal() {
    playPaperRustleSound();
    ensureBoardContracts();
    ui.contractsList.innerHTML = boardContracts.map((c, idx) => {
      const diffLabel = c.isVip ? '⭐ VIP · 1,6×' : c.targetH >= 28 ? 'Torre Alta' : 'Padrão';
      return `
        <article class="off-contract-paper ${c.isVip ? 'is-vip' : ''}">
          <div class="off-cp-top">
            <strong>${esc(c.title)}</strong>
            <span class="off-cp-tag ${c.isVip ? 'is-vip' : ''}">${diffLabel}</span>
          </div>
          <div class="off-cp-client">Cliente: ${esc(c.client)}</div>
          <p class="off-cp-desc">${esc(c.desc)}</p>
          <div class="off-cp-foot">
            <span class="off-cp-pay">Base: R$ ${c.basePay} · +${c.baseRep} Rep</span>
            <button type="button" class="off-cp-btn" data-accept-idx="${idx}">Aceitar e Ir a Campo →</button>
          </div>
        </article>
      `;
    }).join('');
    ui.contractsModal.hidden = false;
  }

  function openPhoneModal() {
    playPhoneRingSound();
    const st = getCompany();
    const hadCall = st.hasUnreadCall;
    clearUnreadCall();
    syncOfficeVisuals();

    quickOfferContract = null;
    ui.phoneOfferBox.innerHTML = '';

    if (hadCall && st.completedContracts === 0) {
      const owner = st.ownerName || 'Responsável Técnico';
      ui.phoneCaller.textContent = '📞 Secretaria Municipal de Obras';
      ui.phoneMsg.textContent =
        `Olá, ${owner}! Parabéns pela abertura do ${st.name}. Já deixamos 3 Ordens de Serviço sobre a pilha de papelada à esquerda da sua mesa — escolha uma para começar em campo!`;
    } else if (hadCall && st.feedbacks.length > 0) {
      const last = st.feedbacks[0];
      ui.phoneCaller.textContent = `📞 ${last.client}`;
      ui.phoneMsg.textContent =
        `"Alô! Aqui é do contrato '${last.service}'. Recebemos seu laudo (Rank ${last.rank}, erro de ${last.errorCm} cm). ${last.comment}"`;
    } else if (Math.random() < 0.5) {
      quickOfferContract = generatePhase1Contract();
      ui.phoneCaller.textContent = `📞 ${quickOfferContract.client}`;
      ui.phoneMsg.textContent =
        `"Bom dia! Precisamos com urgência do serviço '${quickOfferContract.title}'. Pagamos R$ ${quickOfferContract.basePay} (+${quickOfferContract.baseRep} Rep). Pode ir a campo agora?"`;
      ui.phoneOfferBox.innerHTML =
        '<button type="button" class="pr-btn pr-btn-primary" id="btn-off-accept-phone">Aceitar Oferta e Ir a Campo →</button>';
      ui.phoneOfferBox.querySelector('#btn-off-accept-phone').addEventListener('click', () => {
        if (quickOfferContract) enterFieldWithContract(quickOfferContract);
      });
    } else {
      ui.phoneCaller.textContent = '📞 Eng. Carlos (Consultor Veterano)';
      ui.phoneMsg.textContent = PHONE_TIPS[Math.floor(Math.random() * PHONE_TIPS.length)];
    }

    ui.phoneModal.hidden = false;
  }

  function openFeedbackModal() {
    playPaperRustleSound();
    const st = markFeedbacksRead();
    syncOfficeVisuals();

    if (!st.feedbacks.length) {
      ui.fbList.innerHTML =
        '<p style="font-size:12.5px;color:#94a3b8;font-style:italic;">Nenhuma carta de avaliação recebida ainda. Conclua seu primeiro contrato de campo!</p>';
    } else {
      ui.fbList.innerHTML = st.feedbacks.map((fb) => `
        <article class="off-fb-letter">
          <div class="off-fb-head">
            <span>${esc(fb.client)}</span>
            <span>${'⭐'.repeat(fb.stars)} · Rank ${esc(fb.rank)}</span>
          </div>
          <div class="off-fb-sub">${esc(fb.service)} · Erro: ${fb.errorCm} cm · ${esc(fb.date)}</div>
          <p class="off-fb-quote">"${esc(fb.comment)}"</p>
        </article>
      `).join('');
    }
    ui.fbModal.hidden = false;
  }

  function handleDeskSelect(id) {
    if (!getCompany().isSetupDone) return;
    if (id === 'contracts') openContractsModal();
    else if (id === 'phone') openPhoneModal();
    else if (id === 'permits') { playPaperRustleSound(); openCompanyModal('shop'); }
    else if (id === 'feedback') openFeedbackModal();
  }

  const officeScene = new OfficeScene($('office-3d-mount'), {
    onSelect: (id) => handleDeskSelect(id),
    onHover: (info) => {
      if (!info || !getCompany().isSetupDone) { ui.tooltip.hidden = true; return; }
      const [title, sub] = getTooltipCopy(info.id);
      ui.tooltip.innerHTML = `<span>${title}</span><small>${sub}</small>`;
      ui.tooltip.style.left = `${info.x}px`;
      ui.tooltip.style.top = `${Math.max(44, info.y - 12)}px`;
      ui.tooltip.hidden = false;
    },
  });

  // Eventos da barra inferior de atalhos e modais
  document.querySelectorAll('.off-dock-btn[data-desk]').forEach((btn) => {
    btn.addEventListener('click', () => handleDeskSelect(btn.dataset.desk));
  });
  document.querySelectorAll('[data-close-off]').forEach((btn) => {
    btn.addEventListener('click', () => closeDeskModals());
  });
  [ui.contractsModal, ui.phoneModal, ui.fbModal].forEach((m) => {
    m.addEventListener('click', (e) => { if (e.target === m) closeDeskModals(); });
  });

  ui.contractsList.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-accept-idx]');
    if (!btn) return;
    const picked = boardContracts[Number(btn.dataset.acceptIdx)];
    if (!picked) return;
    boardContracts = []; // sorteia novos contratos na próxima visita
    enterFieldWithContract(picked);
  });

  ui.btnRerollContracts.addEventListener('click', () => {
    boardContracts = [];
    openContractsModal();
  });

  ui.btnOpenRanking.addEventListener('click', () => {
    closeDeskModals();
    openCompanyModal('ranking');
  });

  ui.btnBackDesk.addEventListener('click', () => enterOfficeView());

  // Registro inicial da empresa (!isSetupDone)
  const submitSetup = () => {
    const owner = ui.inOwner.value.trim() || 'Topógrafo(a)';
    const comp = ui.inCompany.value.trim() || 'Meu Escritório Topográfico';
    completeSetup(owner, comp);
    ui.setupModal.hidden = true;
    syncOfficeVisuals();
    playPhoneRingSound();
  };
  ui.btnSaveSetup.addEventListener('click', submitSetup);
  ui.inCompany.addEventListener('keydown', (e) => { if (e.key === 'Enter') submitSetup(); });

  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && view === 'office') closeDeskModals();
  });
  window.addEventListener('topolab:company-change', () => syncOfficeVisuals());

  // Inicialização
  syncOfficeVisuals();
  const initial = getCompany();
  if (!initial.isSetupDone) {
    ui.inOwner.value = initial.ownerName || '';
    ui.inCompany.value = initial.name || 'Meu Escritório Topográfico';
    ui.setupModal.hidden = false;
    setTimeout(() => ui.inOwner.focus(), 60);
  }
}

initOfficeHub();
