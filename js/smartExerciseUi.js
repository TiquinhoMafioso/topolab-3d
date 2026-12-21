/**
 * SmartExerciseUi — Renderiza a camada visual do Motor de Exercícios Inteligentes:
 *  - Checklist de variedade na barra da missão
 *  - Contador de pulos (`Pular (2/2) →` / `Pular (∞) →` ADM / `🔒 Resolva este tipo`)
 *  - Selo `★ Prioridade · +50% pts` ou `✓ Dominado · 50% pts` no cabeçalho
 *  - Micro-banner acolhedor do Prof. Netúlio + pulso suave em "Preciso de ajuda?"
 */

export function createSmartExerciseUi({ engine, missionBarEl, headRowEl, promptEl, btnSkip, btnHelp }) {
  const checklistEl = document.createElement('div');
  checklistEl.className = 'se-checklist';
  checklistEl.setAttribute('aria-label', 'Checklist de variedade da missão');
  if (missionBarEl?.parentElement) missionBarEl.insertAdjacentElement('afterend', checklistEl);

  const badgeEl = document.createElement('span');
  badgeEl.className = 'se-badge';
  badgeEl.hidden = true;
  if (headRowEl) {
    const titleGroup = headRowEl.querySelector('.dr-title-group') || headRowEl.firstElementChild;
    if (titleGroup && titleGroup !== btnSkip) titleGroup.insertAdjacentElement('afterend', badgeEl);
    else headRowEl.insertBefore(badgeEl, btnSkip || null);
  }

  const netulioTipEl = document.createElement('div');
  netulioTipEl.className = 'se-netulio-tip';
  netulioTipEl.hidden = true;
  netulioTipEl.innerHTML = '<strong>👨‍🏫 Prof. Netúlio:</strong> <span>Esse tipo voltou pra você dominar! Se travou, tente girar o Croqui 3D ou clique em <b>Preciso de ajuda?</b></span>';
  if (promptEl?.parentElement) promptEl.insertAdjacentElement('beforebegin', netulioTipEl);

  function render({ isBreather = false } = {}) {
    const snap = engine.getSnapshot();

    // 1. Checklist de variedade
    checklistEl.innerHTML = `<span class="se-cl-label">Variedade:</span>` + snap.categories.map((c) => {
      const cls = c.done ? 'is-done' : (!isBreather && c.current ? 'is-current' : '');
      const icon = c.done ? '✓ ' : '';
      return `<span class="se-cl-chip ${cls}">${icon}${c.label}</span>`;
    }).join('');

    // 2. Botão Pular
    if (btnSkip) {
      btnSkip.classList.remove('is-locked-skip');
      if (snap.isAdmin) {
        btnSkip.disabled = false;
        btnSkip.textContent = 'Pular (∞) →';
        btnSkip.title = 'Modo ADM: pulos livres para testar todos os tipos';
      } else if (!isBreather && snap.current.isLockedSkip) {
        btnSkip.disabled = true;
        btnSkip.classList.add('is-locked-skip');
        btnSkip.textContent = '🔒 Resolva este tipo';
        btnSkip.title = 'Você pulou este tipo 2 vezes — resolva ou use Preciso de ajuda? para liberar';
      } else if (snap.skipsLeft <= 0) {
        btnSkip.disabled = true;
        btnSkip.textContent = `Pular (0/${snap.maxSkips}) →`;
        btnSkip.title = 'Acerte 1 exercício para recarregar seus pulos';
      } else {
        btnSkip.disabled = false;
        btnSkip.textContent = `Pular (${snap.skipsLeft}/${snap.maxSkips}) →`;
        btnSkip.title = 'Pular este exercício (consome 1 carga; acertos recarregam +1)';
      }
    }

    // 3. Selo Prioridade / Dominado
    if (isBreather) {
      badgeEl.hidden = true;
    } else if (snap.current.isPriority) {
      badgeEl.hidden = false;
      badgeEl.className = 'se-badge is-priority';
      badgeEl.textContent = '★ Prioridade · +50% pts';
    } else if (snap.current.isFatigued) {
      badgeEl.hidden = false;
      badgeEl.className = 'se-badge is-fatigued';
      badgeEl.textContent = '✓ Dominado · 50% pts';
    } else {
      badgeEl.hidden = true;
    }

    // 4. Micro-banner do Prof. Netúlio + pulso em "Preciso de ajuda?"
    const showTip = !isBreather && !snap.isAdmin && snap.current.isLockedSkip;
    netulioTipEl.hidden = !showTip;
    if (btnHelp) btnHelp.classList.toggle('se-help-pulse', showTip);
  }

  return { render };
}
