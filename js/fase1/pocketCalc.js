/**
 * PocketCalc — Mini calculadora científica em graus (+ − × ÷, sen, cos, tan)
 * desbloqueada na aba Anotações do caderno ao adquirir o item `calc_pocket`.
 */

const KEYS = [
  ['sin', 'fn'], ['cos', 'fn'], ['tan', 'fn'], ['C', 'clr'],
  ['7', 'num'], ['8', 'num'], ['9', 'num'], ['÷', 'op'],
  ['4', 'num'], ['5', 'num'], ['6', 'num'], ['×', 'op'],
  ['1', 'num'], ['2', 'num'], ['3', 'num'], ['−', 'op'],
  ['0', 'num'], ['.', 'num'], ['=', 'eq'], ['+', 'op'],
];

function safeEvalExpr(expr) {
  const cleaned = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.');
  if (!/^[0-9+\-*/().\s]+$/.test(cleaned)) return null;
  try {
    const val = Function(`"use strict"; return (${cleaned});`)();
    return Number.isFinite(val) ? val : null;
  } catch {
    return null;
  }
}

export function mountPocketCalculator(containerEl) {
  let expr = '';
  containerEl.innerHTML = `
    <div class="nb-calc-display" id="nb-calc-disp">0</div>
    <div class="nb-calc-grid">
      ${KEYS.map(([lbl, cls]) => `<button type="button" class="nb-calc-key is-${cls}" data-ck="${lbl}">${lbl}</button>`).join('')}
    </div>
  `;
  const disp = containerEl.querySelector('#nb-calc-disp');

  const update = (txt) => { disp.textContent = txt || '0'; };

  containerEl.addEventListener('click', (e) => {
    const btn = e.target.closest('[data-ck]');
    if (!btn) return;
    const k = btn.dataset.ck;

    if (k === 'C') {
      expr = '';
      update('0');
      return;
    }

    if (k === 'sin' || k === 'cos' || k === 'tan') {
      const val = safeEvalExpr(expr || '0');
      if (val === null) { update('Erro'); expr = ''; return; }
      const rad = (val * Math.PI) / 180;
      const res = k === 'sin' ? Math.sin(rad) : k === 'cos' ? Math.cos(rad) : Math.tan(rad);
      if (!Number.isFinite(res)) { update('Erro'); expr = ''; return; }
      expr = String(Number(res.toFixed(6)));
      update(expr);
      return;
    }

    if (k === '=') {
      const res = safeEvalExpr(expr);
      if (res === null) { update('Erro'); expr = ''; return; }
      expr = String(Number(res.toFixed(4)));
      update(expr);
      return;
    }

    if (expr.length < 28) {
      expr += k;
      update(expr);
    }
  });
}
