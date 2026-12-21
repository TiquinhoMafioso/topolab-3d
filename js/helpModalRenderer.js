/**
 * HelpModalRenderer — Renderiza o conteúdo didático estruturado (4 blocos)
 * nos modais "Preciso de ajuda?" das 3 páginas de revisão.
 */

export function renderHelpModalContent(containerEl, tab, overrides = null) {
  if (!containerEl || !tab) return;
  const lead = overrides?.lead ?? tab.lead;
  const formulas = overrides?.formulas ?? tab.formulas ?? [];
  const steps = overrides?.steps ?? tab.steps ?? [];
  const example = overrides?.example ?? tab.example ?? [];

  const parts = [];
  if (lead) {
    parts.push(`<p class="help-lead">${lead}</p>`);
  }
  if (formulas.length) {
    const rows = formulas
      .map((f) => `<div class="help-formula-row"><span class="help-formula-lbl">${f.label}</span><span class="help-formula-expr">${f.expr}</span></div>`)
      .join('');
    parts.push(`<div class="help-formula-card">${rows}</div>`);
  }
  if (steps.length) {
    const items = steps
      .map((txt, i) => `<li class="help-step"><span class="help-step-num">${i + 1}</span><span class="help-step-txt">${txt}</span></li>`)
      .join('');
    parts.push(`<ol class="help-steps">${items}</ol>`);
  }
  if (example.length) {
    const lines = example.map((line) => `<div class="help-example-line">${line}</div>`).join('');
    parts.push(`<div class="help-example-card"><div class="help-example-title">Exemplo rápido</div>${lines}</div>`);
  }

  containerEl.innerHTML = parts.join('');
}
