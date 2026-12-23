import { getActiveUserScope } from './userStorage.js';

/**
 * StepsWarningModal — Aviso de confirmação do Prof. Netúlio antes de abrir o Passo a Passo.
 * Informa que a questão será bloqueada (0 pts / sem sequência) e permite ao usuário
 * silenciar o aviso futuramente (`topolab_hide_steps_warning_<userId>`).
 */

const storageKey = () => `topolab_hide_steps_warning_${getActiveUserScope()}`;

function isWarningHidden() {
  try { return localStorage.getItem(storageKey()) === 'true'; }
  catch { return false; }
}

function saveWarningHidden() {
  try { localStorage.setItem(storageKey(), 'true'); }
  catch { /* modo privado */ }
}

let modalEls = null;
let pendingResolve = null;

function ensureModal() {
  if (modalEls) return modalEls;
  const backdrop = document.createElement('div');
  backdrop.className = 'swm-backdrop';
  backdrop.hidden = true;
  backdrop.innerHTML =
    '<div class="swm-card" role="dialog" aria-modal="true" aria-labelledby="swm-title">' +
      '<div class="swm-head">' +
        '<img class="swm-avatar" src="assets/mascot/nene-cobrando.png" alt="Prof. Netúlio" width="58" height="58" />' +
        '<div class="swm-bubble">' +
          '<h3 id="swm-title" class="swm-title">Atenção antes de abrir o Passo a Passo!</h3>' +
          '<p class="swm-text">Se você exibir o passo a passo agora, este exercício será bloqueado: ele não vai pontuar no Ranking nem contar para a sua sequência.</p>' +
        '</div>' +
      '</div>' +
      '<label class="swm-check-row">' +
        '<input type="checkbox" class="swm-check-input" />' +
        '<span>Não mostrar este aviso novamente</span>' +
      '</label>' +
      '<div class="swm-actions">' +
        '<button type="button" class="swm-btn swm-btn-primary">Voltar e tentar sozinho</button>' +
        '<button type="button" class="swm-btn swm-btn-secondary">Exibir Passo a Passo (0 pts)</button>' +
      '</div>' +
    '</div>';
  document.body.appendChild(backdrop);

  const checkEl = backdrop.querySelector('.swm-check-input');
  const btnCancel = backdrop.querySelector('.swm-btn-primary');
  const btnConfirm = backdrop.querySelector('.swm-btn-secondary');

  const closeWith = (confirmed) => {
    if (!pendingResolve) return;
    if (confirmed && checkEl.checked) saveWarningHidden();
    backdrop.hidden = true;
    document.removeEventListener('keydown', onKeyDown, true);
    const resolve = pendingResolve;
    pendingResolve = null;
    resolve(confirmed);
  };

  const onKeyDown = (e) => {
    if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      closeWith(false);
    }
  };

  btnCancel.addEventListener('click', () => closeWith(false));
  btnConfirm.addEventListener('click', () => closeWith(true));
  backdrop.addEventListener('click', (e) => {
    if (e.target === backdrop) closeWith(false);
  });

  modalEls = { backdrop, checkEl, btnCancel, onKeyDown };
  return modalEls;
}

/**
 * Solicita confirmação antes de exibir o Passo a Passo e bloquear a pontuação.
 * Retorna `true` imediatamente se o usuário já silenciou o aviso.
 * @returns {Promise<boolean>}
 */
export function confirmRevealSteps() {
  if (isWarningHidden()) return Promise.resolve(true);
  if (pendingResolve) return Promise.resolve(false);

  const els = ensureModal();
  els.checkEl.checked = false;
  els.backdrop.hidden = false;
  document.addEventListener('keydown', els.onKeyDown, true);
  requestAnimationFrame(() => els.btnCancel.focus());

  return new Promise((resolve) => {
    pendingResolve = resolve;
  });
}
