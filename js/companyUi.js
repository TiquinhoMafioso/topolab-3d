import {
  SHOP_ITEMS,
  getCompany,
  getRankInfo,
  getAverageErrorCm,
  getLeaderboard,
  setCompanyName,
  buyItem,
  equipSkin,
  buildCompanySummaryText,
} from './company.js';

/**
 * CompanyUI — Injeta o badge compacto da empresa na Top Bar (Hub e Fase 01)
 * e gerencia o modal "Meu Escritório" (Perfil & Patente | Loja | Ranking Regional).
 */

let modalEl = null;
let badgeEl = null;
let activeTab = 'profile';
let earnTimer = null;

function esc(str) {
  return String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function buildModalMarkup() {
  const wrap = document.createElement('div');
  wrap.className = 'co-modal-backdrop';
  wrap.id = 'co-modal-backdrop';
  wrap.hidden = true;
  wrap.innerHTML = `
    <div class="co-modal" role="dialog" aria-modal="true" aria-label="Meu Escritório Topográfico">
      <div class="co-modal-head">
        <div class="co-head-left">
          <h2>Meu Escritório</h2>
          <div class="co-head-stats">
            <span class="co-pill-rep" id="co-hd-rep">⭐ 0</span>
            <span class="co-pill-money" id="co-hd-money">R$ 0</span>
          </div>
        </div>
        <button type="button" class="co-close-btn" id="co-btn-close" title="Fechar (Esc)">×</button>
      </div>
      <div class="co-tabs" role="tablist">
        <button type="button" class="co-tab active" data-co-tab="profile">Perfil &amp; Patente</button>
        <button type="button" class="co-tab" data-co-tab="shop">Loja de Equipamentos</button>
        <button type="button" class="co-tab" data-co-tab="ranking">Classificação</button>
      </div>
      <div class="co-body">
        <div class="co-pane" id="co-pane-profile"></div>
        <div class="co-pane" id="co-pane-shop" hidden></div>
        <div class="co-pane" id="co-pane-ranking" hidden></div>
      </div>
    </div>
  `;
  document.body.appendChild(wrap);
  return wrap;
}

function renderBadge(animateEarn = false) {
  if (!badgeEl) return;
  const st = getCompany();
  const rank = getRankInfo(st.reputation).current.title;
  badgeEl.innerHTML = `
    <span class="co-tb-rank" title="${esc(st.name)}">${esc(rank)}</span>
    <span class="co-tb-sep" aria-hidden="true"></span>
    <span class="co-tb-rep">⭐ ${st.reputation}</span>
    <span class="co-tb-sep" aria-hidden="true"></span>
    <span class="co-tb-money">R$ ${st.money}</span>
  `;
  if (animateEarn) {
    badgeEl.classList.remove('is-earned');
    void badgeEl.offsetWidth;
    badgeEl.classList.add('is-earned');
    clearTimeout(earnTimer);
    earnTimer = setTimeout(() => badgeEl.classList.remove('is-earned'), 700);
  }
}

function renderProfilePane(pane, st) {
  const info = getRankInfo(st.reputation);
  const avgCm = getAverageErrorCm(st);
  const errTxt = avgCm !== null ? `${avgCm.toFixed(1).replace('.', ',')} cm` : '—';
  const nextTxt = info.next
    ? `Próxima patente: ${info.next.title} (${st.reputation}/${info.next.minRep} Rep)`
    : 'Patente máxima alcançada!';

  const histHtml = st.history.length
    ? `<ul class="co-history-list">${st.history.map((h) => `
        <li class="co-history-item">
          <div class="co-hist-main">
            <strong>${h.isVip ? '⭐ ' : ''}${esc(h.title)}</strong>
            <span>${esc(h.client)} · ${esc(h.date)} · Erro ${h.errorCm} cm</span>
          </div>
          <div class="co-hist-meta">
            <span class="co-rank-pill">Rank ${esc(h.rank)}</span>
            <span style="color:#34d399;font-weight:700;">+R$ ${h.earnedMoney}</span>
            <span style="color:#38bdf8;margin-left:4px;">+${h.earnedRep} Rep</span>
          </div>
        </li>`).join('')}</ul>`
    : '<p class="co-empty">Conclua um levantamento no Modo Prática de Campo para inaugurar seu histórico de serviços.</p>';

  pane.innerHTML = `
    <div class="co-name-row">
      <input type="text" class="co-name-input" id="co-in-name" maxlength="42" value="${esc(st.name)}" aria-label="Nome do escritório" />
      <button type="button" class="co-btn co-btn-amber" id="co-btn-save-name">Salvar Nome</button>
    </div>
    <div class="co-rank-card">
      <div class="co-rank-top">
        <span class="co-rank-title">${esc(info.current.title)}</span>
        <span class="co-rank-next">${esc(nextTxt)}</span>
      </div>
      <div class="co-progress-track"><div class="co-progress-fill" style="width:${info.progressPct.toFixed(1)}%"></div></div>
    </div>
    <div class="co-kpi-grid">
      <div class="co-kpi"><span>Contratos</span><strong>${st.completedContracts}</strong></div>
      <div class="co-kpi"><span>Precisão Média</span><strong>${errTxt}</strong></div>
      <div class="co-kpi"><span>Equipamentos</span><strong>${st.ownedItems.length} / ${SHOP_ITEMS.length}</strong></div>
    </div>
    <div>
      <div style="font-size:11px;font-weight:700;text-transform:uppercase;color:#94a3b8;margin-bottom:6px;">Últimos Serviços</div>
      ${histHtml}
    </div>
  `;

  const inName = pane.querySelector('#co-in-name');
  const saveBtn = pane.querySelector('#co-btn-save-name');
  const doSave = () => {
    setCompanyName(inName.value);
    saveBtn.textContent = 'Salvo ✓';
    setTimeout(() => { saveBtn.textContent = 'Salvar Nome'; }, 1200);
  };
  saveBtn.addEventListener('click', doSave);
  inName.addEventListener('keydown', (e) => { if (e.key === 'Enter') doSave(); });
}

function renderShopPane(pane, st) {
  const defaultSkinBar = st.equippedSkin !== 'default'
    ? `<div style="display:flex;justify-content:flex-end;">
         <button type="button" class="co-btn" data-equip-skin="default">Usar Uniforme Padrão (Laranja)</button>
       </div>`
    : '';

  const cards = SHOP_ITEMS.map((item) => {
    const owned = st.ownedItems.includes(item.id);
    const equipped = item.type === 'skin' && st.equippedSkin === item.id;
    let btnHtml = '';
    if (!owned) {
      const canBuy = st.money >= item.price;
      btnHtml = `<button type="button" class="co-btn co-btn-amber" data-buy-id="${item.id}" ${canBuy ? '' : 'disabled'}>Comprar</button>`;
    } else if (item.type === 'skin') {
      btnHtml = equipped
        ? '<button type="button" class="co-btn co-btn-ok" disabled>Equipado ✓</button>'
        : `<button type="button" class="co-btn" data-equip-skin="${item.id}">Equipar</button>`;
    } else {
      btnHtml = '<button type="button" class="co-btn co-btn-ok" disabled>Adquirido ✓</button>';
    }

    return `
      <article class="co-item-card">
        <div class="co-item-head">
          <span class="co-item-ico">${item.icon}</span>
          <div>
            <h4>${esc(item.name)}</h4>
            <p>${esc(item.desc)}</p>
          </div>
        </div>
        <div class="co-item-foot">
          <span class="co-item-price">R$ ${item.price}</span>
          ${btnHtml}
        </div>
      </article>
    `;
  }).join('');

  pane.innerHTML = `${defaultSkinBar}<div class="co-shop-grid">${cards}</div>`;
}

function renderRankingPane(pane) {
  const { entries, playerPosition } = getLeaderboard();
  const rows = entries.map((r) => `
    <tr class="${r.isPlayer ? 'is-player' : ''}">
      <td>#${r.position}</td>
      <td>${esc(r.name)}${r.isPlayer ? ' (Você)' : ''}</td>
      <td>${esc(r.rankTitle)}</td>
      <td>${r.completedContracts}</td>
      <td><strong>⭐ ${r.reputation}</strong></td>
    </tr>
  `).join('');

  pane.innerHTML = `
    <table class="co-table">
      <thead><tr><th>Pos.</th><th>Escritório</th><th>Patente</th><th>Obras</th><th>Reputação</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <div class="co-copy-row">
      <span class="co-copy-hint">Posição atual: <strong>${playerPosition}º lugar</strong> entre os escritórios da região.</span>
      <button type="button" class="co-btn co-btn-amber" id="co-btn-copy-summary">Copiar Resumo da Empresa</button>
    </div>
  `;

  const copyBtn = pane.querySelector('#co-btn-copy-summary');
  copyBtn.addEventListener('click', async () => {
    const text = buildCompanySummaryText();
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const ta = document.createElement('textarea');
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    copyBtn.textContent = 'Resumo Copiado ✓';
    setTimeout(() => { copyBtn.textContent = 'Copiar Resumo da Empresa'; }, 1800);
  });
}

function renderModal() {
  if (!modalEl || modalEl.hidden) return;
  const st = getCompany();
  modalEl.querySelector('#co-hd-rep').textContent = `⭐ ${st.reputation}`;
  modalEl.querySelector('#co-hd-money').textContent = `R$ ${st.money}`;

  modalEl.querySelectorAll('.co-tab[data-co-tab]').forEach((b) => {
    b.classList.toggle('active', b.dataset.coTab === activeTab);
  });
  const pProf = modalEl.querySelector('#co-pane-profile');
  const pShop = modalEl.querySelector('#co-pane-shop');
  const pRank = modalEl.querySelector('#co-pane-ranking');
  pProf.hidden = activeTab !== 'profile';
  pShop.hidden = activeTab !== 'shop';
  pRank.hidden = activeTab !== 'ranking';

  if (activeTab === 'profile') renderProfilePane(pProf, st);
  else if (activeTab === 'shop') renderShopPane(pShop, st);
  else renderRankingPane(pRank);
}

export function openCompanyModal(tab = 'profile') {
  if (!modalEl) return;
  activeTab = tab;
  modalEl.hidden = false;
  renderModal();
}

export function mountCompanyUi(anchorEl, position = 'append') {
  if (!anchorEl) return;

  badgeEl = document.createElement('button');
  badgeEl.type = 'button';
  badgeEl.className = 'co-topbar-badge';
  badgeEl.id = 'co-topbar-badge';
  badgeEl.title = 'Abrir Meu Escritório (Perfil, Loja e Ranking)';
  if (position === 'prepend') anchorEl.prepend(badgeEl);
  else anchorEl.appendChild(badgeEl);

  if (!modalEl) {
    modalEl = buildModalMarkup();
    modalEl.querySelector('#co-btn-close').addEventListener('click', () => { modalEl.hidden = true; });
    modalEl.addEventListener('click', (e) => { if (e.target === modalEl) modalEl.hidden = true; });
    modalEl.querySelectorAll('.co-tab[data-co-tab]').forEach((btn) => {
      btn.addEventListener('click', () => { activeTab = btn.dataset.coTab; renderModal(); });
    });
    modalEl.querySelector('#co-pane-shop').addEventListener('click', (e) => {
      const buyBtn = e.target.closest('[data-buy-id]');
      if (buyBtn) { buyItem(buyBtn.dataset.buyId); return; }
      const eqBtn = e.target.closest('[data-equip-skin]');
      if (eqBtn) equipSkin(eqBtn.dataset.equipSkin);
    });
    window.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalEl && !modalEl.hidden) modalEl.hidden = true;
    });
  }

  badgeEl.addEventListener('click', () => openCompanyModal('profile'));
  window.addEventListener('topolab:company-change', (e) => {
    renderBadge(e.detail?.reason === 'reward');
    renderModal();
  });

  renderBadge(false);
}
