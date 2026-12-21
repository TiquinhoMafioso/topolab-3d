/**
 * FieldTransition — Mapa topográfico dobrado em 4 gomos abrindo sobre o caderno e a mesa:
 * Desdobramento sanfonado (560ms) -> caminhonete amarela entrando pela extrema esquerda ->
 * desfecho 50/50 (atola no barro / encosta na árvore) com micro-carinha do Prof. Netúlio.
 */

const ROAD_D = 'M -36 376 C 110 382, 184 148, 378 158 C 562 168, 524 384, 718 352 C 804 338, 848 258, 902 186';
const FT_PLAYED_KEY = 'topolab_ft_played_ts';
const prefersReduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function makeRoofSvg(x, y, w, h, rot = 0, shade = '#c46a4a') {
  return `<g transform="translate(${x}, ${y}) rotate(${rot})">
    <rect x="${-w / 2 + 4}" y="${-h / 2 + 5}" width="${w}" height="${h}" rx="2" fill="rgba(45,38,34,0.18)"/>
    <rect x="${-w / 2}" y="${-h / 2}" width="${w}" height="${h}" rx="1.5" fill="${shade}" stroke="#2d2622" stroke-width="1.9"/>
    <rect x="${-w / 2}" y="0" width="${w}" height="${h / 2}" fill="rgba(45,38,34,0.14)"/>
    <line x1="${-w / 2}" y1="0" x2="${w / 2}" y2="0" stroke="#2d2622" stroke-width="2.1"/>
    <line x1="${-w / 2}" y1="${-h / 2}" x2="${-w / 2 + 8}" y2="0" stroke="#2d2622" stroke-width="1.2"/>
    <line x1="${-w / 2}" y1="${h / 2}" x2="${-w / 2 + 8}" y2="0" stroke="#2d2622" stroke-width="1.2"/>
    <line x1="${w / 2}" y1="${-h / 2}" x2="${w / 2 - 8}" y2="0" stroke="#2d2622" stroke-width="1.2"/>
    <line x1="${w / 2}" y1="${h / 2}" x2="${w / 2 - 8}" y2="0" stroke="#2d2622" stroke-width="1.2"/>
  </g>`;
}

function makeTreeSvg(cx, cy, r, id = '') {
  const cls = id ? ' class="ft-tree-hit"' : '';
  const idAttr = id ? ` id="${id}"` : '';
  return `<g${idAttr}${cls}>
    <ellipse cx="${cx + 4}" cy="${cy + 5}" rx="${r * 0.92}" ry="${r * 0.8}" fill="rgba(45,38,34,0.12)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#c9d6b4" stroke="#2d2622" stroke-width="1.8"/>
    <circle cx="${cx - r * 0.34}" cy="${cy - r * 0.24}" r="${r * 0.56}" fill="#d8e3c7" stroke="#2d2622" stroke-width="1.3"/>
    <circle cx="${cx + r * 0.3}" cy="${cy + r * 0.2}" r="${r * 0.46}" fill="#bac9a2" stroke="#2d2622" stroke-width="1.2"/>
    <path d="M ${cx - r * 0.52} ${cy - r * 0.12} L ${cx + r * 0.28} ${cy - r * 0.5} M ${cx - r * 0.38} ${cy + r * 0.32} L ${cx + r * 0.48} ${cy - r * 0.14}" stroke="#2d2622" stroke-width="1" opacity="0.45"/>
    <circle cx="${cx}" cy="${cy}" r="2" fill="#2d2622"/>
  </g>`;
}

function buildContoursSvg() {
  return `<g fill="none" stroke="#6e4b32" stroke-linecap="round">
    <g stroke-width="2.1" opacity="0.62">
      <path d="M -20 128 C 75 112, 130 35, 238 42 C 345 48, 365 128, 286 178 C 218 220, 128 212, 68 258 C 18 296, -10 278, -24 252"/>
      <path d="M 156 54 C 218 24, 294 58, 284 114 C 274 164, 198 176, 152 138 C 118 108, 114 74, 156 54 Z"/>
      <path d="M 650 32 C 742 12, 864 28, 948 92 M 716 58 C 788 46, 858 84, 838 144 C 818 198, 732 192, 688 148 C 652 112, 666 68, 716 58 Z"/>
      <path d="M 48 492 C 112 438, 234 422, 312 464 C 362 490, 398 525, 430 545"/>
      <path d="M 618 528 C 668 446, 796 426, 892 478 C 932 500, 956 522, 970 545"/>
      <path d="M 426 248 C 482 224, 548 258, 536 312 C 524 364, 446 376, 408 334 C 378 300, 386 266, 426 248 Z"/>
    </g>
    <g stroke-width="1.05" opacity="0.52">
      <path d="M -20 92 C 66 78, 118 8, 238 14 C 368 22, 412 118, 336 186 C 266 248, 148 244, 82 296 C 32 336, -8 318, -24 294"/>
      <path d="M 182 76 C 222 60, 260 80, 252 112 C 244 140, 202 146, 176 122 C 158 104, 158 86, 182 76 Z"/>
      <path d="M 738 82 C 784 74, 822 98, 808 132 C 794 162, 742 162, 716 136 C 696 116, 704 88, 738 82 Z"/>
      <path d="M 18 476 C 98 408, 246 392, 336 446 C 388 478, 432 518, 466 545"/>
      <path d="M 588 532 C 646 422, 806 396, 916 456"/>
      <path d="M 446 270 C 482 256, 518 276, 510 308 C 502 338, 456 344, 434 320 C 418 302, 422 280, 446 270 Z"/>
    </g>
    <g stroke-width="1.5" stroke-dasharray="2.6 4.8" opacity="0.56">
      <path d="M 134 34 C 216 -4, 326 42, 314 124 C 302 192, 194 206, 134 156 C 88 118, 84 62, 134 34 Z"/>
      <path d="M 198 92 C 218 84, 238 96, 234 112 C 230 126, 206 130, 194 116 C 186 106, 186 96, 198 92 Z"/>
      <path d="M 692 38 C 790 22, 892 70, 868 154 C 844 228, 722 222, 664 164 C 618 118, 632 50, 692 38 Z"/>
      <path d="M 78 510 C 136 462, 232 452, 294 488 C 328 508, 356 528, 380 545"/>
      <path d="M 656 534 C 702 470, 802 456, 876 498"/>
      <path d="M 404 228 C 482 198, 578 242, 562 318 C 546 390, 438 406, 386 350 C 344 304, 354 248, 404 228 Z"/>
    </g>
  </g>`;
}

function buildMapSvg() {
  const roofs = [
    makeRoofSvg(194, 86, 56, 34, -14, '#c46a4a'),
    makeRoofSvg(648, 88, 60, 36, 15, '#b85f40'),
    makeRoofSvg(342, 444, 52, 32, -8, '#cc7c56'),
  ].join('');

  const trees = [
    makeTreeSvg(118, 214, 26),
    makeTreeSvg(284, 372, 24),
    makeTreeSvg(474, 286, 22),
    makeTreeSvg(582, 152, 28),
    makeTreeSvg(764, 118, 24),
    makeTreeSvg(796, 412, 24),
    makeTreeSvg(856, 260, 28, 'ft-hit-tree'),
  ].join('');

  return `<svg class="ft-svg" viewBox="0 0 960 540" aria-label="Mapa topográfico desdobrado da ida a campo">
    ${buildContoursSvg()}
    <g transform="translate(902, 58)" stroke="#2d2622" fill="none">
      <circle cx="0" cy="0" r="19" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.6"/>
      <path d="M 0 12 L 0 -13 M -5 -6 L 0 -13 L 5 -6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="0" y="-23" text-anchor="middle" fill="#2d2622" stroke="none" font-size="13" font-weight="800">N</text>
    </g>

    <!-- Estrada sinuosa em areia/cáqui lavado (#CBB99B) com contorno em nanquim (#2D2622) -->
    <path d="${ROAD_D}" fill="none" stroke="#2d2622" stroke-width="50" stroke-linecap="round"/>
    <path d="${ROAD_D}" fill="none" stroke="#cbb99b" stroke-width="45" stroke-linecap="round"/>
    <path d="${ROAD_D}" fill="none" stroke="rgba(243,229,206,0.34)" stroke-width="32" stroke-linecap="round"/>
    <path id="ft-road-path" d="${ROAD_D}" fill="none" stroke="transparent" stroke-width="1"/>
    <path id="ft-tracks" d="${ROAD_D}" fill="none" stroke="rgba(45,38,34,0.34)" stroke-width="13" stroke-dasharray="6 9" stroke-linecap="round"/>

    <g id="ft-mud-puddle">
      <path d="M 656 336 C 680 322, 738 326, 752 346 C 764 364, 724 382, 686 376 C 656 370, 640 348, 656 336 Z" fill="#8b5a36" stroke="#2d2622" stroke-width="1.8" opacity="0.88"/>
      <path d="M 678 346 C 694 340, 724 344, 730 354 C 734 363, 708 368, 690 365 Z" fill="#6b4226" opacity="0.78"/>
    </g>

    <g id="ft-dust-layer"></g>
    <g id="ft-mud-spray"></g>

    <!-- Caminhonete amarela com baliza listrada na caçamba (entra só após o mapa abrir!) -->
    <g id="ft-truck-pos" transform="translate(-60, 376)" opacity="0">
      <g id="ft-truck" class="ft-truck">
        <rect x="-24" y="-11" width="50" height="26" rx="5" fill="rgba(45,38,34,0.20)"/>
        <rect x="-26" y="-13" width="50" height="26" rx="5" fill="#d99b26" stroke="#2d2622" stroke-width="2"/>
        <rect x="-22" y="-9.5" width="21" height="19" rx="2" fill="#b88424" stroke="#2d2622" stroke-width="1.3"/>
        <line x1="-21" y1="-6.5" x2="1" y2="7.5" stroke="#ffffff" stroke-width="3.4" stroke-linecap="round"/>
        <line x1="-21" y1="-6.5" x2="1" y2="7.5" stroke="#c93b2b" stroke-width="3.4" stroke-dasharray="5 5" stroke-linecap="round"/>
        <rect x="0" y="-10.5" width="13.5" height="21" rx="2.5" fill="#e8b64c" stroke="#2d2622" stroke-width="1.5"/>
        <path d="M 10.5 -8.5 L 16.5 -7.5 L 16.5 7.5 L 10.5 8.5 Z" fill="#cbd5e1" stroke="#2d2622" stroke-width="1.3"/>
        <rect x="22" y="-9.5" width="2.4" height="4.8" rx="1" fill="#fef3c7" stroke="#2d2622" stroke-width="1"/>
        <rect x="22" y="4.7" width="2.4" height="4.8" rx="1" fill="#fef3c7" stroke="#2d2622" stroke-width="1"/>
      </g>
    </g>

    ${roofs}
    ${trees}

    <g id="ft-pof" class="ft-pof" transform="translate(848, 228)">
      <path d="M -26 -8 L -14 -20 L -4 -10 L 12 -24 L 16 -8 L 32 -12 L 22 4 L 30 18 L 12 14 L 4 26 L -8 14 L -24 20 L -16 4 Z" fill="#fef3c7" stroke="#c93b2b" stroke-width="2"/>
      <text x="3" y="6" text-anchor="middle" fill="#c93b2b" font-family="'Patrick Hand', cursive" font-size="16" font-weight="800">*POF!*</text>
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
          <div class="ft-map-creases" aria-hidden="true"></div>
          ${buildMapSvg()}
        </div>
      </div>
    </div>
    <div class="ft-caption-bar" id="ft-caption-bar">
      <img class="ft-nene-face" id="ft-nene-face" alt="Prof. Netúlio" hidden />
      <span id="ft-caption-txt">Indo para o terreno...</span>
    </div>
    <span class="ft-skip-hint">Espaço / Clique para pular</span>
  `;

  const mapSheet = overlay.querySelector('#ft-map-sheet');
  const road = overlay.querySelector('#ft-road-path');
  const tracks = overlay.querySelector('#ft-tracks');
  const truckPos = overlay.querySelector('#ft-truck-pos');
  const truck = overlay.querySelector('#ft-truck');
  const hitTree = overlay.querySelector('#ft-hit-tree');
  const pof = overlay.querySelector('#ft-pof');
  const dustLayer = overlay.querySelector('#ft-dust-layer');
  const mudLayer = overlay.querySelector('#ft-mud-spray');
  const leavesLayer = overlay.querySelector('#ft-leaves-layer');
  const capBar = overlay.querySelector('#ft-caption-bar');
  const capTxt = overlay.querySelector('#ft-caption-txt');
  const neneFace = overlay.querySelector('#ft-nene-face');

  const outcome = Math.random() < 0.5 ? 'mud' : 'tree';
  const totalLen = road.getTotalLength();
  const stopRatio = outcome === 'mud' ? 0.75 : 0.88;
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
    c.setAttribute('cx', (x + (Math.random() - 0.5) * 9).toFixed(1));
    c.setAttribute('cy', (y + (Math.random() - 0.5) * 9).toFixed(1));
    c.setAttribute('r', (3.2 + Math.random() * 4).toFixed(1));
    c.setAttribute('fill', '#ead8ba'); c.setAttribute('stroke', '#6e4b32');
    c.setAttribute('stroke-width', '0.9'); c.setAttribute('opacity', '0.5');
    dustLayer.appendChild(c);
    setTimeout(() => c.remove(), 380);
  }

  function triggerOutcome(pt, deg) {
    if (outcome === 'mud') {
      truckPos.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${(deg - 11).toFixed(1)})`);
      truck.classList.add('is-mud-spin');
      mudLayer.innerHTML = [[-26, 8, 0], [-34, -6, 0.08], [-22, 16, 0.16], [-38, 4, 0.24], [-28, -12, 0.3]].map(([mx, my, d]) =>
        `<circle class="ft-mud-drop is-splashing" cx="${(pt.x - 18).toFixed(1)}" cy="${(pt.y + 4).toFixed(1)}" r="3.2" fill="#6b4226" stroke="#2d2622" stroke-width="1" style="--mx:${mx}px;--my:${my}px;--d:${d}s"/>`
      ).join('');
      neneFace.src = 'assets/mascot/nene-debochado.png';
      capTxt.textContent = 'Atolou no barro... o resto vai a pé!';
    } else {
      truckPos.setAttribute('transform', 'translate(826, 276) rotate(-28)');
      mapSheet.classList.add('is-shake');
      hitTree.classList.add('is-bump');
      pof.classList.add('is-show');
      leavesLayer.innerHTML = [[-36, 28, -120, 0], [34, 38, 150, 0.06], [-18, 48, 95, 0.12], [42, 14, -160, 0.16], [12, -34, 130, 0.22]].map(([lx, ly, lr, d]) =>
        `<ellipse class="ft-leaf is-falling" cx="854" cy="258" rx="6.5" ry="3.5" fill="#9fb986" stroke="#2d2622" stroke-width="1.3" style="--lx:${lx}px;--ly:${ly}px;--lr:${lr}deg;--d:${d}s"/>`
      ).join('');
      neneFace.src = 'assets/mascot/nene-bravo.png';
      capTxt.textContent = 'Curva fechada demais... chegamos no terreno!';
    }
    neneFace.hidden = false;
    capBar.classList.add('is-pop');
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
    const sway = Math.sin(raw * Math.PI * 5) * 4.2 * (1 - raw * 0.4);

    truckPos.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${(deg + sway).toFixed(1)})`);
    tracks.style.strokeDashoffset = `${Math.max(0, totalLen - dist)}`;
    if (pt.x > 6 && now - lastDust > 95) { lastDust = now; spawnDust(pt.x, pt.y); }

    if (raw < 1) rafId = requestAnimationFrame(tick);
    else triggerOutcome(pt, deg);
  }

  // Só inicia a entrada do carro pela extrema esquerda após o mapa terminar de desdobrar (~560ms)
  let startedDrive = false;
  const startDrive = () => {
    if (startedDrive || done) return;
    startedDrive = true;
    truckPos.setAttribute('opacity', '1');
    rafId = requestAnimationFrame(tick);
  };
  mapSheet.addEventListener('animationend', startDrive, { once: true });
  after(620, startDrive);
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

// Auto-inicialização em `fase1-pratica.html` e `altimetria-pratica.html` (pula se acabou de tocar no Hub)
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
