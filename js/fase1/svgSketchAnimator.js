import { playPencilSketchSound, playEraserSound, playWriteSound } from './paperAudio.js';

/**
 * SvgSketchAnimator — Animação artesanal de borracha escolar bicolor apagando o croqui
 * anterior + lápis amarelo traçando linhas/arcos do novo SVG + escrita das cotas.
 * Compartilhado pelas telas de revisão (`fase1-revisao.html` e `fase2-revisao.html`).
 */

const activeRuns = new WeakMap();
const SVG_NS = 'http://www.w3.org/2000/svg';
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function createCursorGroup(kind) {
  const g = document.createElementNS(SVG_NS, 'g');
  g.setAttribute('pointer-events', 'none');
  if (kind === 'eraser') {
    g.innerHTML = `<g transform="rotate(-18)" filter="drop-shadow(3px 5px 4px rgba(15,23,42,0.28))">
      <rect x="-22" y="-11" width="28" height="22" rx="4" fill="#f472b6" stroke="rgba(15,23,42,0.25)" stroke-width="1.2"/>
      <rect x="6" y="-11" width="16" height="22" rx="3" fill="#3b82f6" stroke="rgba(15,23,42,0.25)" stroke-width="1.2"/>
      <rect x="-18" y="-8" width="20" height="4" rx="2" fill="rgba(255,255,255,0.28)"/>
    </g>`;
    return g;
  }
  g.innerHTML = `<g transform="rotate(-36)" filter="drop-shadow(3px 4px 3px rgba(15,23,42,0.24))">
    <polygon points="0,0 10,-4 10,4" fill="#e7c9a9"/>
    <polygon points="0,0 4.2,-1.7 4.2,1.7" fill="#1f2937"/>
    <rect x="10" y="-4.2" width="46" height="8.4" fill="#f59e0b"/>
    <rect x="10" y="-1.5" width="46" height="3" fill="#fbbf24"/>
    <rect x="56" y="-4.2" width="6" height="8.4" fill="#cbd5e1"/>
    <rect x="62" y="-4" width="7" height="8" rx="1.5" fill="#f472b6"/>
  </g>`;
  return g;
}

function getDrawableLength(el) {
  try {
    if (typeof el.getTotalLength === 'function') {
      const len = el.getTotalLength();
      if (Number.isFinite(len) && len > 0.5) return len;
    }
  } catch { /* fallback */ }
  return 0;
}

function getPointOnDrawable(el, dist, fallbackX = 270, fallbackY = 135) {
  try {
    if (typeof el.getPointAtLength === 'function') {
      const pt = el.getPointAtLength(dist);
      if (pt && Number.isFinite(pt.x) && Number.isFinite(pt.y)) return pt;
    }
  } catch { /* fallback */ }
  return { x: fallbackX, y: fallbackY };
}

function getLabelAnchor(el) {
  try {
    const b = el.getBBox();
    if (b && Number.isFinite(b.x)) return { x: b.x + b.width * 0.5, y: b.y + b.height * 0.65 };
  } catch { /* fallback */ }
  return { x: Number(el.getAttribute('x')) || 270, y: Number(el.getAttribute('y')) || 135 };
}

export function cancelSvgSketch(containerEl) {
  const prev = activeRuns.get(containerEl);
  if (prev) {
    prev.canceled = true;
    if (prev.rafId) cancelAnimationFrame(prev.rafId);
    activeRuns.delete(containerEl);
  }
}

export function animateSvgSketch(containerEl, newSvgHtml, { erasePrev = true, onDone = null } = {}) {
  if (!containerEl) return;
  cancelSvgSketch(containerEl);

  const run = { canceled: false, rafId: 0 };
  activeRuns.set(containerEl, run);

  const oldSvg = erasePrev ? containerEl.querySelector('svg') : null;

  function startDrawNew() {
    if (run.canceled) return;
    containerEl.innerHTML = newSvgHtml;
    const svg = containerEl.querySelector('svg');
    if (!svg) { if (onDone) onDone(); return; }

    // Coleta traços (linhas, arcos, polígonos), preenchimentos e rótulos de texto
    const strokeEls = [];
    const fillEls = [];
    const textEls = [...svg.querySelectorAll('text')];
    const dotEls = [...svg.querySelectorAll('circle')];

    for (const el of svg.querySelectorAll('line, path, polyline, polygon, rect')) {
      const hasStroke = el.getAttribute('stroke') && el.getAttribute('stroke') !== 'none';
      const hasFill = el.getAttribute('fill') && el.getAttribute('fill') !== 'none';
      if (hasFill) {
        fillEls.push({ el, origFillOpacity: el.style.fillOpacity || '' });
        el.style.fillOpacity = '0';
      }
      if (hasStroke) {
        const len = getDrawableLength(el);
        if (len > 1) {
          const origDash = el.getAttribute('stroke-dasharray');
          strokeEls.push({ el, len, origDash });
          el.style.strokeDasharray = `${len} ${len + 2}`;
          el.style.strokeDashoffset = `${len}`;
        }
      }
    }

    textEls.forEach((t) => { t.style.opacity = '0'; });
    dotEls.forEach((d) => { d.style.opacity = '0'; });

    const pencil = createCursorGroup('pencil');
    svg.appendChild(pencil);

    const drawDur = Math.min(1250, Math.max(780, strokeEls.length * 105));
    const labelDur = Math.min(580, Math.max(340, textEls.length * 105));
    const totalLen = strokeEls.reduce((s, item) => s + item.len, 0) || 1;
    let drawStart = 0;
    let playedWrite = false;
    playPencilSketchSound(drawDur / 1000);

    function finishDraw() {
      strokeEls.forEach(({ el, origDash }) => {
        el.style.strokeDashoffset = '';
        el.style.strokeDasharray = origDash || '';
      });
      fillEls.forEach(({ el, origFillOpacity }) => { el.style.fillOpacity = origFillOpacity; });
      dotEls.forEach((d) => { d.style.opacity = '1'; });
      textEls.forEach((t) => { t.style.opacity = '1'; });
      pencil.remove();
      activeRuns.delete(containerEl);
      if (onDone) onDone();
    }

    function stepDraw(ts) {
      if (run.canceled) return;
      if (!drawStart) drawStart = ts;
      const elapsed = ts - drawStart;

      if (elapsed <= drawDur) {
        const p = clamp01(elapsed / drawDur);
        let budget = p * totalLen;
        let tip = { x: 270, y: 135 };

        for (const item of strokeEls) {
          if (budget >= item.len) {
            item.el.style.strokeDashoffset = '0';
            budget -= item.len;
            tip = getPointOnDrawable(item.el, item.len, tip.x, tip.y);
          } else if (budget > 0) {
            item.el.style.strokeDashoffset = `${(item.len - budget).toFixed(1)}`;
            tip = getPointOnDrawable(item.el, budget, tip.x, tip.y);
            budget = 0;
          } else {
            item.el.style.strokeDashoffset = `${item.len}`;
          }
        }
        const wob = Math.sin(elapsed * 0.045) * 2.2;
        pencil.setAttribute('transform', `translate(${(tip.x + wob).toFixed(1)}, ${(tip.y + wob * 0.5).toFixed(1)})`);
        run.rafId = requestAnimationFrame(stepDraw);
        return;
      }

      // Fase final: revela preenchimentos, pontos e rótulos um a um com o lápis
      if (!playedWrite) {
        playedWrite = true;
        strokeEls.forEach(({ el, origDash }) => {
          el.style.strokeDashoffset = '';
          el.style.strokeDasharray = origDash || '';
        });
        fillEls.forEach(({ el, origFillOpacity }) => { el.style.fillOpacity = origFillOpacity; });
        dotEls.forEach((d) => { d.style.opacity = '1'; });
        playWriteSound();
      }

      const lp = clamp01((elapsed - drawDur) / labelDur);
      const count = textEls.length;
      if (count > 0) {
        const idx = Math.min(count - 1, Math.floor(lp * count));
        for (let i = 0; i < count; i++) {
          textEls[i].style.opacity = i <= idx ? '1' : '0';
        }
        const anchor = getLabelAnchor(textEls[idx]);
        const wob = Math.sin(elapsed * 0.05) * 1.8;
        pencil.setAttribute('transform', `translate(${(anchor.x + wob).toFixed(1)}, ${anchor.y.toFixed(1)})`);
      }

      if (lp < 1) {
        run.rafId = requestAnimationFrame(stepDraw);
      } else {
        finishDraw();
      }
    }

    run.rafId = requestAnimationFrame(stepDraw);
  }

  // Fase 0: Borracha escolar bicolor apagando o croqui anterior em zigue-zague
  if (!oldSvg) {
    startDrawNew();
    return;
  }

  const vb = oldSvg.viewBox?.baseVal;
  const W = vb && vb.width ? vb.width : 540;
  const H = vb && vb.height ? vb.height : 265;
  const wipeId = `rv-wipe-${Math.floor(Math.random() * 1e6)}`;

  const defs = document.createElementNS(SVG_NS, 'defs');
  const clip = document.createElementNS(SVG_NS, 'clipPath');
  clip.setAttribute('id', wipeId);
  const clipRect = document.createElementNS(SVG_NS, 'rect');
  clipRect.setAttribute('x', '0');
  clipRect.setAttribute('y', '0');
  clipRect.setAttribute('width', String(W));
  clipRect.setAttribute('height', String(H));
  clip.appendChild(clipRect);
  defs.appendChild(clip);

  const contentWrap = document.createElementNS(SVG_NS, 'g');
  contentWrap.setAttribute('clip-path', `url(#${wipeId})`);
  while (oldSvg.firstChild) contentWrap.appendChild(oldSvg.firstChild);
  oldSvg.appendChild(defs);
  oldSvg.appendChild(contentWrap);

  const crumbsG = document.createElementNS(SVG_NS, 'g');
  const eraser = createCursorGroup('eraser');
  oldSvg.appendChild(crumbsG);
  oldSvg.appendChild(eraser);

  const crumbs = [];
  const eraseDur = 640;
  let eraseStart = 0;
  playEraserSound(eraseDur / 1000);

  function stepErase(ts) {
    if (run.canceled) return;
    if (!eraseStart) eraseStart = ts;
    const p = clamp01((ts - eraseStart) / eraseDur);

    // Zigue-zague descendo pela folha apagando tudo acima da borracha
    const y = 32 + p * (H - 56);
    const x = W * 0.5 + Math.sin(p * Math.PI * 4.5) * (W * 0.32);
    const tilt = Math.cos(p * Math.PI * 4.5) * 8;
    eraser.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)}) rotate(${tilt.toFixed(1)})`);
    clipRect.setAttribute('y', String(Math.max(0, y - 8)));
    clipRect.setAttribute('height', String(Math.max(0, H - (y - 8))));
    contentWrap.style.opacity = String((1 - p * 0.55).toFixed(2));

    if (crumbs.length < 14 && Math.random() < 0.45) {
      const c = document.createElementNS(SVG_NS, 'circle');
      const cx = x + (Math.random() - 0.5) * 26;
      const cy = y + (Math.random() - 0.5) * 14;
      c.setAttribute('cx', cx.toFixed(1));
      c.setAttribute('cy', cy.toFixed(1));
      c.setAttribute('r', (1.4 + Math.random() * 1.6).toFixed(1));
      c.setAttribute('fill', Math.random() < 0.65 ? '#f9a8d4' : '#cbd5e1');
      crumbsG.appendChild(c);
      crumbs.push({ el: c, x: cx, y: cy, vy: 0.4 + Math.random() * 1.1 });
    }
    for (const cr of crumbs) {
      cr.y += cr.vy;
      cr.el.setAttribute('cy', cr.y.toFixed(1));
      cr.el.setAttribute('opacity', String((1 - p * 0.85).toFixed(2)));
    }

    if (p < 1) {
      run.rafId = requestAnimationFrame(stepErase);
    } else {
      startDrawNew();
    }
  }

  run.rafId = requestAnimationFrame(stepErase);
}
