import { playWriteSound, playScrewTickSound } from './paperAudio.js';

/**
 * SciCalc — Calculadora científica em graus (DEG) + Bloco de Notas pautado
 * para a lateral da tela de exercícios da Fase 01.
 */

const NOTEPAD_KEY = 'topolab_f1_notepad_v1';

const toRad = (deg) => (deg * Math.PI) / 180;
const sinD = (x) => Math.sin(toRad(x));
const cosD = (x) => Math.cos(toRad(x));
const tanD = (x) => {
  const m = ((x % 180) + 180) % 180;
  if (Math.abs(m - 90) < 1e-7) return NaN;
  return Math.tan(toRad(x));
};

function fmtCalcVal(n) {
  if (!Number.isFinite(n)) return 'Erro';
  const rounded = Math.abs(n) < 1e-12 ? 0 : Number(n.toFixed(6));
  return String(rounded).replace('.', ',');
}

function evaluateExpression(rawExpr, lastAns) {
  let s = rawExpr
    .replace(/,/g, '.')
    .replace(/×/g, '*')
    .replace(/÷/g, '/')
    .replace(/−/g, '-')
    .replace(/π/g, `(${Math.PI})`)
    .replace(/Ans/g, `(${lastAns})`)
    .replace(/√\(/g, 'Math.sqrt(')
    .replace(/sin\(/g, 'sinD(')
    .replace(/cos\(/g, 'cosD(')
    .replace(/tan\(/g, 'tanD(')
    .replace(/²/g, '**2');

  // Multiplicação implícita segura: ex. 30tan(26) ou 2(5+3) ou (4)(5)
  s = s
    .replace(/(\d|\))(?=(sinD|cosD|tanD|Math\.sqrt|\())/g, '$1*')
    .replace(/\)(?=\d)/g, ')*');

  // Fecha parênteses esquecidos automaticamente
  const opens = (s.match(/\(/g) || []).length;
  const closes = (s.match(/\)/g) || []).length;
  if (opens > closes) s += ')'.repeat(opens - closes);

  // Whitelist estrita antes de avaliar
  const cleaned = s.replace(/sinD|cosD|tanD|Math\.sqrt/g, '');
  if (/[^0-9+\-*/().eE\s]/.test(cleaned)) return NaN;

  try {
    const fn = new Function('sinD', 'cosD', 'tanD', `"use strict"; return (${s});`);
    const res = fn(sinD, cosD, tanD);
    return typeof res === 'number' && Number.isFinite(res) ? res : NaN;
  } catch {
    return NaN;
  }
}

export function initDeskTools({ onSendToAnswer } = {}) {
  const exprEl = document.getElementById('calc-expr');
  const valEl = document.getElementById('calc-val');
  const gridEl = document.getElementById('calc-grid');
  const btnToH = document.getElementById('btn-calc-to-h');
  const btnToNote = document.getElementById('btn-calc-to-note');
  const noteArea = document.getElementById('ex-notepad-area');
  const btnClearNote = document.getElementById('btn-notepad-clear');
  if (!exprEl || !valEl || !gridEl) return;

  let expr = '';
  let lastAns = 0;
  let lastEvalExpr = '';
  let justEvaluated = false;

  function updateDisplay(previewVal = null) {
    exprEl.textContent = expr || lastEvalExpr || '0';
    if (previewVal !== null) {
      valEl.textContent = previewVal;
      return;
    }
    if (!expr) {
      valEl.textContent = fmtCalcVal(lastAns);
      return;
    }
    const live = evaluateExpression(expr, lastAns);
    valEl.textContent = Number.isFinite(live) ? fmtCalcVal(live) : expr;
  }

  function pressKey(key) {
    playScrewTickSound();
    if (key === 'AC') {
      expr = '';
      lastEvalExpr = '';
      lastAns = 0;
      justEvaluated = false;
      updateDisplay('0');
      return;
    }
    if (key === 'BACK') {
      justEvaluated = false;
      if (/(sin|cos|tan)\($/.test(expr)) expr = expr.slice(0, -4);
      else if (/√\($/.test(expr)) expr = expr.slice(0, -2);
      else if (/Ans$/.test(expr)) expr = expr.slice(0, -3);
      else expr = expr.slice(0, -1);
      updateDisplay();
      return;
    }
    if (key === '=') {
      if (!expr) return;
      const res = evaluateExpression(expr, lastAns);
      if (!Number.isFinite(res)) {
        updateDisplay('Erro');
        return;
      }
      lastEvalExpr = `${expr} =`;
      lastAns = res;
      expr = '';
      justEvaluated = true;
      updateDisplay(fmtCalcVal(res));
      return;
    }

    const isOp = ['+', '−', '×', '÷', '²'].includes(key);
    if (justEvaluated) {
      expr = isOp ? `Ans${key}` : key;
      justEvaluated = false;
    } else {
      expr += key;
    }
    updateDisplay();
  }

  gridEl.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-key]');
    if (!btn) return;
    pressKey(btn.dataset.key);
  });

  if (btnToH) {
    btnToH.addEventListener('click', () => {
      const current = expr ? evaluateExpression(expr, lastAns) : lastAns;
      if (!Number.isFinite(current) || current <= 0) return;
      playWriteSound();
      onSendToAnswer?.(Number(current.toFixed(2)).toFixed(2).replace('.', ','));
    });
  }

  if (btnToNote && noteArea) {
    btnToNote.addEventListener('click', () => {
      const current = expr ? evaluateExpression(expr, lastAns) : lastAns;
      if (!Number.isFinite(current)) return;
      const line = expr
        ? `${expr} = ${fmtCalcVal(current)}`
        : lastEvalExpr
          ? `${lastEvalExpr} ${fmtCalcVal(current)}`
          : fmtCalcVal(current);
      noteArea.value = noteArea.value ? `${noteArea.value.trimEnd()}\n${line}` : line;
      noteArea.scrollTop = noteArea.scrollHeight;
      playWriteSound();
      try { localStorage.setItem(NOTEPAD_KEY, noteArea.value); } catch { /* silencioso */ }
    });
  }

  // Persistência do Bloco de Notas
  if (noteArea) {
    try {
      const saved = localStorage.getItem(NOTEPAD_KEY);
      if (saved) noteArea.value = saved;
    } catch { /* silencioso */ }

    noteArea.addEventListener('input', () => {
      try { localStorage.setItem(NOTEPAD_KEY, noteArea.value); } catch { /* silencioso */ }
    });
  }

  if (btnClearNote && noteArea) {
    btnClearNote.addEventListener('click', () => {
      noteArea.value = '';
      try { localStorage.removeItem(NOTEPAD_KEY); } catch { /* silencioso */ }
    });
  }

  updateDisplay('0');
}
