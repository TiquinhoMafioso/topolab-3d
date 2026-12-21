/**
 * FieldTransition — Mapa topográfico dobrado em 4 gomos abrindo da esquerda para a direita
 * sobre o Hub/Caderno, com curvas de nível orgânicas alongadas, estrada estreita em nanquim,
 * telhados cerâmicos leves, vegetação suave e entrada sincronizada da caminhonete.
 */

const ROAD_D = 'M -34 362 C 118 368, 192 166, 384 174 C 556 182, 538 358, 722 330 C 804 316, 852 248, 910 182';
const FT_PLAYED_KEY = 'topolab_ft_played_ts';
const prefersReduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function makeRoofSvg(x, y, w, h, rot = 0, shade = '#c87758') {
  return `<g transform="translate(${x}, ${y}) rotate(${rot})">
    <rect x="${-w / 2 + 2.5}" y="${-h / 2 + 3}" width="${w}" height="${h}" rx="1.5" fill="rgba(45,38,34,0.12)"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="1" fill="${shade}" stroke="#2d2622" stroke-width="1.25"/>
    <rect x="${-w / 2}" y="0" width="${w}" height="${h / 2}" fill="rgba(45,38,34,0.11)"/>
    <line x1="${-w / 2}" y1="0" x2="${w / 2}" y2="0" stroke="#2d2622" stroke-width="1.4"/>
    <line x1="${-w / 2}" y1="${-h / 2}" x2="${-w / 2 + 5.5}" y2="0" stroke="#2d2622" stroke-width="0.9"/>
    <line x1="${-w / 2}" y1="${h / 2}" x2="${-w / 2 + 5.5}" y2="0" stroke="#2d2622" stroke-width="0.9"/>
    <line x1="${w / 2}" y1="${-h / 2}" x2="${w / 2 - 5.5}" y2="0" stroke="#2d2622" stroke-width="0.9"/>
    <line x1="${w / 2}" y1="${h / 2}" x2="${w / 2 - 5.5}" y2="0" stroke="#2d2622" stroke-width="0.9"/>
  </g>`;
}

function makeTreeSvg(cx, cy, r, id = '') {
  const cls = id ? ' class="ft-tree-hit"' : '';
  const idAttr = id ? ` id="${id}"` : '';
  return `<g${idAttr}${cls}>
    <ellipse cx="${cx + 3}" cy="${cy + 3.5}" rx="${r * 0.9}" ry="${r * 0.78}" fill="rgba(45,38,34,0.09)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#d2dec1" stroke="#2d2622" stroke-width="1.3"/>
    <circle cx="${cx - r * 0.34}" cy="${cy - r * 0.24}" r="${r * 0.54}" fill="#dfe8d2" stroke="#2d2622" stroke-width="0.95"/>
    <circle cx="${cx + r * 0.3}" cy="${cy + r * 0.22}" r="${r * 0.44}" fill="#c5d4b1" stroke="#2d2622" stroke-width="0.9"/>
    <path d="M ${cx - r * 0.48} ${cy - r * 0.1} L ${cx + r * 0.26} ${cy - r * 0.46} M ${cx - r * 0.32} ${cy + r * 0.3} L ${cx + r * 0.42} ${cy - r * 0.14}" stroke="#2d2622" stroke-width="0.85" opacity="0.4"/>
    <circle cx="${cx}" cy="${cy}" r="1.4" fill="#2d2622"/>
  </g>`;
}

/** Curvas de nível orgânicas, sinuosas e alongadas atravessando os 4 gomos (sem anéis artificiais). */
function buildContoursSvg() {
  return `<g fill="none" stroke-linecap="round">
    <!-- Curvas mestras contínuas em marrom-terra (#6E4B32) -->
    <g stroke="#6e4b32" stroke-width="1.75" opacity="0.54">
      <path d="M -20 82 C 95 112, 168 38, 296 54 C 428 70, 474 144, 612 118 C 742 94, 830 34, 980 68"/>
      <path d="M -20 206 C 102 184, 186 244, 314 218 C 446 192, 512 256, 654 224 C 788 194, 858 142, 980 164"/>
      <path d="M -20 434 C 122 396, 224 468, 378 442 C 516 418, 608 474, 756 436 C 856 410, 918 446, 980 426"/>
      <path d="M 380 -16 C 412 58, 356 126, 424 188 C 492 250, 444 338, 518 394 C 584 444, 562 504, 614 556"/>
    </g>
    <!-- Curvas intermediárias finas (#8F7356) acompanhando o relevo -->
    <g stroke="#8f7356" stroke-width="0.95" opacity="0.52">
      <path d="M -20 52 C 88 82, 166 12, 296 28 C 434 44, 488 112, 622 86 C 744 62, 834 8, 980 38"/>
      <path d="M -20 144 C 98 158, 178 102, 304 122 C 438 142, 488 202, 628 172 C 762 144, 842 88, 980 116"/>
      <path d="M -20 278 C 110 248, 198 312, 336 282 C 464 254, 534 316, 678 282 C 804 252, 872 204, 980 228"/>
      <path d="M -20 486 C 128 450, 238 512, 396 484 C 534 460, 628 514, 782 478 C 878 456, 926 488, 980 472"/>
      <path d="M 62 -14 C 118 42, 74 106, 134 156 C 194 206, 146 278, 208 326"/>
    </g>
    <!-- Curvas auxiliares tracejadas (#6E4B32) -->
    <g stroke="#6e4b32" stroke-width="1.2" stroke-dasharray="2.4 4.8" opacity="0.5">
      <path d="M -20 112 C 94 134, 174 68, 302 86 C 432 104, 480 172, 620 144 C 752 118, 836 60, 980 92"/>
      <path d="M -20 338 C 118 308, 212 376, 354 348 C 488 322, 562 384, 706 352 C 824 326, 888 286, 980 304"/>
      <path d="M 248 556 C 284 484, 344 464, 412 496 C 476 526, 526 516, 566 556"/>
      <path d="M 678 -14 C 708 42, 668 96, 728 140 C 788 184, 766 254, 834 294"/>
    </g>
  </g>`;
}

function buildMapSvg() {
  const roofs = [
    makeRoofSvg(184, 92, 38, 22, -12, '#c87758'),
    makeRoofSvg(646, 86, 40, 23, 14, '#bf6d4f'),
    makeRoofSvg(342, 434, 34, 21, -7, '#cf8666'),
  ].join('');

  const trees = [
    makeTreeSvg(116, 220, 21),
    makeTreeSvg(144, 248, 15),
    makeTreeSvg(288, 368, 20),
    makeTreeSvg(474, 286, 18),
    makeTreeSvg(582, 144, 22),
    makeTreeSvg(764, 118, 19),
    makeTreeSvg(796, 404, 19),
    makeTreeSvg(856, 256, 23, 'ft-hit-tree'),
  ].join('');

  return `<svg class="ft-svg" viewBox="0 0 960 540" aria-label="Mapa topográfico desdobrado da ida a campo">
    ${buildContoursSvg()}
    <g transform="translate(906, 54)" stroke="#2d2622" fill="none">
      <circle cx="0" cy="0" r="17" stroke-width="1.1" stroke-dasharray="3 2" opacity="0.55"/>
      <path d="M 0 11 L 0 -12 M -4.5 -5 L 0 -12 L 4.5 -5" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="0" y="-21" text-anchor="middle" fill="#2d2622" stroke="none" font-size="12" font-weight="800">N</text>
    </g>

    <!-- Estrada de sítio mais esbelta e natural (#CBB99B com borda fina em nanquim) -->
    <path d="${ROAD_D}" fill="none" stroke="#2d2622" stroke-width="31" stroke-linecap="round"/>
    <path d="${ROAD_D}" fill="none" stroke="#cbb99b" stroke-width="28" stroke-linecap="round"/>
    <path d="${ROAD_D}" fill="none" stroke="rgba(243,229,206,0.32)" stroke-width="19" stroke-linecap="round"/>
    <path id="ft-road-path" d="${ROAD_D}" fill="none" stroke="transparent" stroke-width="1"/>
    <path id="ft-tracks" d="${ROAD_D}" fill="none" stroke="rgba(45,38,34,0.32)" stroke-width="7.5" stroke-dasharray="5 8" stroke-linecap="round"/>

    <!-- Poça de barro integrada suavemente ao traçado da curva final -->
    <g id="ft-mud-puddle">
      <path d="M 672 321 C 694 314, 732 318, 742 330 C 750 340, 720 349, 694 345 C 670 341, 658 327, 672 321 Z" fill="rgba(125,82,52,0.58)" stroke="#6e4b32" stroke-width="1.1" stroke-dasharray="6 3"/>
      <path d="M 688 327 C 702 324, 724 326, 728 333 C 731 339, 710 342, 695 339 Z" fill="rgba(96,58,34,0.55)"/>
    </g>

    <g id="ft-dust-layer"></g>
    <g id="ft-mud-spray"></g>

    <!-- Caminhonete amarela com baliza listrada (oculta até o 4º gomo terminar de abrir!) -->
    <g id="ft-truck-pos" transform="translate(-56, 362)" opacity="0">
      <g id="ft-truck" class="ft-truck">
        <rect x="-21" y="-9.5" width="44" height="22" rx="4.5" fill="rgba(45,38,34,0.18)"/>
        <rect x="-23" y="-11" width="44" height="22" rx="4.5" fill="#d99b26" stroke="#2d2622" stroke-width="1.6"/>
        <rect x="-19.5" y="-8" width="18.5" height="16" rx="1.8" fill="#b88424" stroke="#2d2622" stroke-width="1.1"/>
        <line x1="-18.5" y1="-5.5" x2="1" y2="6.5" stroke="#ffffff" stroke-width="3" stroke-linecap="round"/>
        <line x1="-18.5" y1="-5.5" x2="1" y2="6.5" stroke="#c93b2b" stroke-width="3" stroke-dasharray="4.5 4.5" stroke-linecap="round"/>
        <rect x="0" y="-9" width="11.5" height="18" rx="2" fill="#e8b64c" stroke="#2d2622" stroke-width="1.2"/>
        <path d="M 9 -7.2 L 14 -6.4 L 14 6.4 L 9 7.2 Z" fill="#cbd5e1" stroke="#2d2622" stroke-width="1.1"/>
        <rect x="19" y="-8" width="2" height="4" rx="0.8" fill="#fef3c7" stroke="#2d2622" stroke-width="0.9"/>
        <rect x="19" y="4" width="2" height="4" rx="0.8" fill="#fef3c7" stroke="#2d2622" stroke-width="0.9"/>
      </g>
    </g>

    ${roofs}
    ${trees}

    <g id="ft-pof" class="ft-pof" transform="translate(848, 224)">
      <path d="M -24 -7 L -13 -18 L -4 -9 L 11 -22 L 14 -7 L 29 -11 L 20 4 L 27 16 L 11 13 L 4 23 L -7 13 L -22 18 L -14 4 Z" fill="#fef3c7" stroke="#c93b2b" stroke-width="1.8"/>
      <text x="3" y="5" text-anchor="middle" fill="#c93b2b" font-family="'Patrick Hand', cursive" font-size="15" font-weight="800">*POF!*</text>
    </g>
    <g id="ft-leaves-layer"></g>
  </svg>`;
}

export function playFieldTransition(overlay, { standalone = true, onComplete = null } = {}) {
  if (!overlay) return;
  overlay.className = standalone ? 'ft-overlay is-standalone' : 'ft-overlay';
  overlay.innerHTML = `
    ${standalone ? '<div class="ft-desk-notebook" aria-hidden="true"></div>' : ''}
    <div class="ft-map-stage">
      <div class="ft-map-sheet" id="ft-map-sheet">
        <div class="ft-map-inner">
          <div class="ft-fold-leaves" aria-hidden="true">
            <div class="ft-fold-leaf" style="--fd:0s"></div>
            <div class="ft-fold-leaf" style="--fd:0.115s"></div>
            <div class="ft-fold-leaf" style="--fd:0.23s"></div>
            <div class="ft-fold-leaf" id="ft-leaf-4" style="--fd:0.345s"></div>
          </div>
          ${buildMapSvg()}
          <div class="ft-footer-bar">
            <div class="ft-caption-wrap" id="ft-caption-wrap">
              <img class="ft-nene-face" id="ft-nene-face" alt="Prof. Netúlio" hidden />
              <span class="ft-caption-txt" id="ft-caption-txt">Indo para o terreno...</span>
            </div>
            <span class="ft-skip-hint">Espaço / Clique para pular</span>
          </div>
        </div>
      </div>
    </div>
  `;

  const mapSheet = overlay.querySelector('#ft-map-sheet');
  const lastLeaf = overlay.querySelector('#ft-leaf-4');
  const road = overlay.querySelector('#ft-road-path');
  const tracks = overlay.querySelector('#ft-tracks');
  const truckPos = overlay.querySelector('#ft-truck-pos');
  const truck = overlay.querySelector('#ft-truck');
  const hitTree = overlay.querySelector('#ft-hit-tree');
  const pof = overlay.querySelector('#ft-pof');
  const dustLayer = overlay.querySelector('#ft-dust-layer');
  const mudLayer = overlay.querySelector('#ft-mud-spray');
  const leavesLayer = overlay.querySelector('#ft-leaves-layer');
  const capWrap = overlay.querySelector('#ft-caption-wrap');
  const capTxt = overlay.querySelector('#ft-caption-txt');
  const neneFace = overlay.querySelector('#ft-nene-face');

  const outcome = Math.random() < 0.5 ? 'mud' : 'tree';
  const totalLen = road.getTotalLength();
  const stopRatio = outcome === 'mud' ? 0.76 : 0.89;
  tracks.style.strokeDasharray = `${totalLen}`;
  tracks.style.strokeDashoffset = `${totalLen}`;

  let rafId = 0, done = false, timers = [], lastDust = 0;
  const after = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); };

  function finish(instant = false) {
    if (done) return;
    done = true; cancelAnimationFrame(rafId); timers.forEach(clearTimeout);
    window.removeEventListener('keydown', onKey);
    if (onComplete) {
      if (instant) { onComplete(); return; }
      overlay.classList.add('is-fading');
      setTimeout(() => onComplete(), 380);
      return;
    }
    if (instant) { overlay.remove(); return; }
    overlay.classList.add('is-fading');
    setTimeout(() => overlay.remove(), 440);
  }

  const onKey = (e) => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); finish(true); } };
  window.addEventListener('keydown', onKey);
  overlay.addEventListener('click', () => finish(true));

  if (prefersReduced()) {
    const p = road.getPointAtLength(totalLen * 0.5);
    truckPos.setAttribute('opacity', '1');
    truckPos.setAttribute('transform', `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
    after(700, () => finish(false));
    return;
  }

  function spawnDust(x, y) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (x + (Math.random() - 0.5) * 7).toFixed(1));
    c.setAttribute('cy', (y + (Math.random() - 0.5) * 7).toFixed(1));
    c.setAttribute('r', (2.6 + Math.random() * 3.2).toFixed(1));
    c.setAttribute('fill', '#ead8ba'); c.setAttribute('stroke', '#6e4b32');
    c.setAttribute('stroke-width', '0.8'); c.setAttribute('opacity', '0.48');
    dustLayer.appendChild(c);
    setTimeout(() => c.remove(), 360);
  }

  function triggerOutcome(pt, deg) {
    if (outcome === 'mud') {
      truckPos.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${(deg - 10).toFixed(1)})`);
      truck.classList.add('is-mud-spin');
      mudLayer.innerHTML = [[-24, 7, 0], [-30, -6, 0.08], [-20, 14, 0.16], [-34, 3, 0.24], [-26, -10, 0.3]].map(([mx, my, d]) =>
        `<circle class="ft-mud-drop is-splashing" cx="${(pt.x - 16).toFixed(1)}" cy="${(pt.y + 3).toFixed(1)}" r="2.8" fill="#6b4226" stroke="#2d2622" stroke-width="0.9" style="--mx:${mx}px;--my:${my}px;--d:${d}s"/>`
      ).join('');
      neneFace.src = 'assets/mascot/nene-debochado.png';
      capTxt.textContent = 'Atolou no barro... o resto vai a pé!';
    } else {
      truckPos.setAttribute('transform', 'translate(830, 270) rotate(-28)');
      mapSheet.classList.add('is-shake');
      hitTree.classList.add('is-bump');
      pof.classList.add('is-show');
      leavesLayer.innerHTML = [[-32, 24, -120, 0], [30, 34, 150, 0.06], [-16, 44, 95, 0.12], [38, 12, -160, 0.16], [10, -30, 130, 0.22]].map(([lx, ly, lr, d]) =>
        `<ellipse class="ft-leaf is-falling" cx="854" cy="254" rx="5.5" ry="3" fill="#9fb986" stroke="#2d2622" stroke-width="1.1" style="--lx:${lx}px;--ly:${ly}px;--lr:${lr}deg;--d:${d}s"/>`
      ).join('');
      neneFace.src = 'assets/mascot/nene-bravo.png';
      capTxt.textContent = 'Curva fechada demais... chegamos no terreno!';
    }
    neneFace.hidden = false;
    capWrap.classList.add('is-pop');
    after(980, () => finish(false));
  }

  const DRIVE_MS = 1540;
  let t0 = null;
  function tick(now) {
    if (done) return;
    if (t0 === null) t0 = now;
    const raw = Math.min(1, (now - t0) / DRIVE_MS);
    const eased = raw < 0.85 ? raw : 0.85 + (1 - Math.pow(1 - (raw - 0.85) / 0.15, 2)) * 0.15;
    const dist = totalLen * stopRatio * eased;
    const pt = road.getPointAtLength(dist);
    const ptNext = road.getPointAtLength(Math.min(totalLen, dist + 6));
    const deg = (Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x) * 180) / Math.PI;
    const sway = Math.sin(raw * Math.PI * 5) * 3.8 * (1 - raw * 0.4);

    truckPos.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${(deg + sway).toFixed(1)})`);
    tracks.style.strokeDashoffset = `${Math.max(0, totalLen - dist)}`;
    if (pt.x > 6 && now - lastDust > 95) { lastDust = now; spawnDust(pt.x, pt.y); }

    if (raw < 1) rafId = requestAnimationFrame(tick);
    else triggerOutcome(pt, deg);
  }

  // Caminhonete entra pela extrema esquerda SOMENTE após o 4º gomo terminar o desdobramento L -> R (~655ms)
  let startedDrive = false;
  const startDrive = () => {
    if (startedDrive || done) return;
    startedDrive = true;
    truckPos.setAttribute('opacity', '1');
    rafId = requestAnimationFrame(tick);
  };
  lastLeaf?.addEventListener('animationend', startDrive, { once: true });
  after(690, startDrive);
}

/** Dispara o mapa dobrado diretamente por cima do Hub/Caderno e navega ao concluir. */
export function launchFieldTransition(targetUrl) {
  if (!targetUrl) return;
  const ov = document.createElement('div');
  ov.setAttribute('aria-live', 'polite');
  document.body.appendChild(ov);
  playFieldTransition(ov, {
    standalone: false,
    onComplete: () => {
      try { sessionStorage.setItem(FT_PLAYED_KEY, String(Date.now())); } catch { /* noop */ }
      window.location.href = targetUrl;
    },
  });
}

const autoEl = document.getElementById('field-loading-overlay');
if (autoEl) {
  let recent = false;
  try {
    const ts = Number(sessionStorage.getItem(FT_PLAYED_KEY) || 0);
    sessionStorage.removeItem(FT_PLAYED_KEY);
    recent = ts > 0 && (Date.now() - ts) < 5000;
  } catch { /* noop */ }
  if (recent) autoEl.remove();
  else playFieldTransition(autoEl, { standalone: true });
}
