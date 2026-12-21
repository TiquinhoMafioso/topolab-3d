/**
 * FieldTransition — Animação de transição em estilo Croqui de Implantação (vista superior):
 * Barranco topográfico entrando da direita para a esquerda, estrada sinuosa de sítio,
 * caminhonete com baliza listrada na caçamba e 2 desfechos aleatórios (50% barro / 50% árvore).
 */

const ROAD_D = 'M 48 334 C 190 342, 224 116, 398 128 C 562 140, 514 352, 704 322 C 788 308, 830 232, 868 176';
const prefersReduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function makeTreeSvg(cx, cy, r, id = '') {
  const cls = id ? ' class="ft-tree-hit"' : '';
  const idAttr = id ? ` id="${id}"` : '';
  return `<g${idAttr}${cls}>
    <ellipse cx="${cx + 5}" cy="${cy + 6}" rx="${r * 0.92}" ry="${r * 0.78}" fill="rgba(45,38,34,0.10)"/>
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="#cfdcc0" stroke="#2d2622" stroke-width="2"/>
    <circle cx="${cx - r * 0.36}" cy="${cy - r * 0.25}" r="${r * 0.56}" fill="#dce6cf" stroke="#2d2622" stroke-width="1.5"/>
    <circle cx="${cx + r * 0.32}" cy="${cy + r * 0.22}" r="${r * 0.48}" fill="#c2d2b0" stroke="#2d2622" stroke-width="1.4"/>
    <path d="M ${cx - r * 0.6} ${cy - r * 0.1} L ${cx + r * 0.3} ${cy - r * 0.55} M ${cx - r * 0.45} ${cy + r * 0.35} L ${cx + r * 0.55} ${cy - r * 0.15} M ${cx - r * 0.1} ${cy + r * 0.6} L ${cx + r * 0.6} ${cy + r * 0.25}" stroke="#2d2622" stroke-width="1.1" opacity="0.42"/>
    <circle cx="${cx}" cy="${cy}" r="2.2" fill="#2d2622"/>
  </g>`;
}

function buildBankSvg() {
  return `<svg class="ft-bank-edge" viewBox="0 0 72 600" preserveAspectRatio="none" aria-hidden="true">
    <path d="M 72 0 L 24 0 C 8 55, 34 115, 16 175 C 4 235, 38 295, 18 360 C 6 420, 32 485, 14 545 L 26 600 L 72 600 Z" fill="#b8a37e"/>
    <path d="M 72 0 L 42 0 C 30 60, 50 120, 36 180 C 24 240, 52 300, 34 365 C 22 425, 48 490, 32 550 L 44 600 L 72 600 Z" fill="#faf5e8"/>
    <path d="M 24 0 C 8 55, 34 115, 16 175 C 4 235, 38 295, 18 360 C 6 420, 32 485, 14 545 L 26 600" fill="none" stroke="#2d2622" stroke-width="3.2"/>
    <path d="M 20 32 L 38 38 M 24 72 L 42 78 M 18 118 L 36 124 M 22 162 L 40 168 M 14 212 L 34 218 M 26 264 L 44 270 M 22 318 L 40 324 M 16 372 L 36 378 M 22 426 L 40 432 M 18 482 L 38 488 M 18 538 L 38 544" stroke="#7d5234" stroke-width="2.2" stroke-linecap="round"/>
  </svg>`;
}

function buildSceneSvg() {
  const trees = [
    makeTreeSvg(152, 168, 30),
    makeTreeSvg(276, 336, 26),
    makeTreeSvg(472, 232, 24),
    makeTreeSvg(620, 128, 32),
    makeTreeSvg(778, 372, 25),
    makeTreeSvg(846, 234, 30, 'ft-hit-tree'),
  ].join('');

  return `<svg class="ft-svg" viewBox="0 0 920 460" aria-label="Croqui de implantação da chegada ao terreno">
    <!-- Curvas de nível sutis a grafite + Norte -->
    <g fill="none" stroke="rgba(45,38,34,0.14)" stroke-width="1.3">
      <path d="M -10 110 C 120 70, 260 40, 440 72 C 620 105, 760 45, 930 80"/>
      <path d="M -10 215 C 140 175, 290 190, 465 182 C 640 175, 790 135, 930 160"/>
      <path d="M -10 405 C 165 385, 345 435, 540 398 C 700 368, 825 415, 930 392"/>
      <ellipse cx="145" cy="84" rx="88" ry="34"/>
      <ellipse cx="745" cy="82" rx="96" ry="38"/>
    </g>
    <g transform="translate(866, 48)" stroke="#2d2622" fill="none">
      <circle cx="0" cy="0" r="18" stroke-width="1.2" stroke-dasharray="3 2" opacity="0.55"/>
      <path d="M 0 12 L 0 -13 M -5 -6 L 0 -13 L 5 -6" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
      <text x="0" y="-22" text-anchor="middle" fill="#2d2622" stroke="none" font-size="13" font-weight="800">N</text>
    </g>

    <!-- Cerca de arame pontilhada de sítio -->
    <path d="M 52 84 L 315 62 L 560 88" fill="none" stroke="#7d5234" stroke-width="1.5" stroke-dasharray="4 6"/>
    <g fill="#2d2622"><circle cx="52" cy="84" r="2.5"/><circle cx="184" cy="73" r="2.5"/><circle cx="315" cy="62" r="2.5"/><circle cx="438" cy="75" r="2.5"/><circle cx="560" cy="88" r="2.5"/></g>

    <!-- Estrada sinuosa de terra (bordas duplas em nanquim + preenchimento bege lavado) -->
    <path d="${ROAD_D}" fill="none" stroke="#2d2622" stroke-width="56" stroke-linecap="round"/>
    <path d="${ROAD_D}" fill="none" stroke="#e8dec6" stroke-width="51" stroke-linecap="round"/>
    <path d="${ROAD_D}" fill="none" stroke="rgba(125,82,52,0.22)" stroke-width="34" stroke-linecap="round"/>
    <path id="ft-road-path" d="${ROAD_D}" fill="none" stroke="transparent" stroke-width="1"/>
    <!-- Marcas tracejadas de pneu reveladas atrás do carro -->
    <path id="ft-tracks" d="${ROAD_D}" fill="none" stroke="rgba(45,38,34,0.34)" stroke-width="14" stroke-dasharray="6 9" stroke-linecap="round"/>

    <!-- Poça de barro na curva final (Final A) -->
    <g id="ft-mud-puddle">
      <path d="M 652 306 C 674 294, 728 298, 742 316 C 756 334, 718 352, 682 346 C 652 341, 636 318, 652 306 Z" fill="#8c5e3c" stroke="#2d2622" stroke-width="1.8" opacity="0.88"/>
      <path d="M 672 316 C 688 310, 718 314, 724 324 C 728 333, 704 338, 684 335 Z" fill="#6e472b" opacity="0.78"/>
      <path d="M 664 320 L 680 314 M 692 328 L 714 321 M 676 336 L 696 332" stroke="#2d2622" stroke-width="1.1" opacity="0.45"/>
    </g>

    <!-- Partículas de poeira / lama / folhas -->
    <g id="ft-dust-layer"></g>
    <g id="ft-mud-spray"></g>

    <!-- Caminhonete em planta (vista de cima) com baliza listrada na caçamba -->
    <g id="ft-truck-pos" transform="translate(48, 334)">
      <g id="ft-truck" class="ft-truck">
        <rect x="-25" y="-12" width="52" height="28" rx="6" fill="rgba(45,38,34,0.16)"/>
        <rect x="-27" y="-14" width="52" height="28" rx="6" fill="#d99b26" stroke="#2d2622" stroke-width="2.2"/>
        <!-- Caçamba traseira + baliza listrada vermelho/branco -->
        <rect x="-23" y="-10" width="22" height="20" rx="2" fill="#b88424" stroke="#2d2622" stroke-width="1.4"/>
        <line x1="-22" y1="-7" x2="1" y2="8" stroke="#ffffff" stroke-width="3.6" stroke-linecap="round"/>
        <line x1="-22" y1="-7" x2="1" y2="8" stroke="#c93b2b" stroke-width="3.6" stroke-dasharray="5 5" stroke-linecap="round"/>
        <!-- Cabine + para-brisa hachurado -->
        <rect x="0" y="-11" width="14" height="22" rx="3" fill="#e8b64c" stroke="#2d2622" stroke-width="1.6"/>
        <path d="M 11 -9 L 17 -8 L 17 8 L 11 9 Z" fill="#cbd5e1" stroke="#2d2622" stroke-width="1.4"/>
        <line x1="12" y1="-5" x2="16" y2="-1" stroke="#2d2622" stroke-width="1"/>
        <line x1="12" y1="2" x2="16" y2="6" stroke="#2d2622" stroke-width="1"/>
        <!-- Faróis frontais -->
        <rect x="23" y="-10" width="2.5" height="5" rx="1" fill="#fef3c7" stroke="#2d2622" stroke-width="1"/>
        <rect x="23" y="5" width="2.5" height="5" rx="1" fill="#fef3c7" stroke="#2d2622" stroke-width="1"/>
      </g>
    </g>

    ${trees}

    <!-- Impacto *POF!* e folhinhas caindo (Final B) -->
    <g id="ft-pof" class="ft-pof" transform="translate(836, 206)">
      <path d="M -26 -8 L -14 -20 L -4 -10 L 12 -24 L 16 -8 L 32 -12 L 22 4 L 30 18 L 12 14 L 4 26 L -8 14 L -24 20 L -16 4 Z" fill="#fef3c7" stroke="#c93b2b" stroke-width="2"/>
      <text x="3" y="6" text-anchor="middle" fill="#c93b2b" font-family="'Patrick Hand', cursive" font-size="16" font-weight="800">*POF!*</text>
    </g>
    <g id="ft-leaves-layer"></g>
  </svg>`;
}

export function playFieldTransition(overlay) {
  if (!overlay) return;
  overlay.className = 'ft-overlay';
  overlay.innerHTML = `
    ${buildBankSvg()}
    <span class="ft-kicker">CROQUI DE IMPLANTAÇÃO · INDO A CAMPO</span>
    <div class="ft-stage" id="ft-stage">${buildSceneSvg()}</div>
    <p class="ft-caption" id="ft-caption">Indo para o terreno...</p>
    <span class="ft-skip-hint">Espaço / Clique para pular</span>
  `;

  const stage = overlay.querySelector('#ft-stage');
  const road = overlay.querySelector('#ft-road-path');
  const tracks = overlay.querySelector('#ft-tracks');
  const truckPos = overlay.querySelector('#ft-truck-pos');
  const truck = overlay.querySelector('#ft-truck');
  const hitTree = overlay.querySelector('#ft-hit-tree');
  const pof = overlay.querySelector('#ft-pof');
  const dustLayer = overlay.querySelector('#ft-dust-layer');
  const mudLayer = overlay.querySelector('#ft-mud-spray');
  const leavesLayer = overlay.querySelector('#ft-leaves-layer');
  const caption = overlay.querySelector('#ft-caption');

  const outcome = Math.random() < 0.5 ? 'mud' : 'tree';
  const totalLen = road.getTotalLength();
  const stopRatio = outcome === 'mud' ? 0.77 : 0.90;
  tracks.style.strokeDasharray = `${totalLen}`;
  tracks.style.strokeDashoffset = `${totalLen}`;

  let rafId = 0, done = false, timers = [], lastDust = 0;
  const after = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); };

  function dismiss(instant = false) {
    if (done) return;
    done = true;
    cancelAnimationFrame(rafId);
    timers.forEach(clearTimeout);
    window.removeEventListener('keydown', onKey);
    if (instant) { overlay.remove(); return; }
    overlay.classList.add('is-fading');
    setTimeout(() => overlay.remove(), 440);
  }

  const onKey = (e) => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); dismiss(true); } };
  window.addEventListener('keydown', onKey);
  overlay.addEventListener('click', () => dismiss(true));

  if (prefersReduced()) {
    const p = road.getPointAtLength(totalLen * 0.5);
    truckPos.setAttribute('transform', `translate(${p.x.toFixed(1)}, ${p.y.toFixed(1)})`);
    after(700, () => dismiss(false));
    return;
  }

  function spawnDust(x, y) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (x + (Math.random() - 0.5) * 10).toFixed(1));
    c.setAttribute('cy', (y + (Math.random() - 0.5) * 10).toFixed(1));
    c.setAttribute('r', (3.5 + Math.random() * 4.5).toFixed(1));
    c.setAttribute('fill', '#e8dec6'); c.setAttribute('stroke', '#2d2622');
    c.setAttribute('stroke-width', '1'); c.setAttribute('opacity', '0.55');
    dustLayer.appendChild(c);
    setTimeout(() => c.remove(), 420);
  }

  function triggerOutcome(pt, deg) {
    if (outcome === 'mud') {
      truckPos.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${(deg - 11).toFixed(1)})`);
      truck.classList.add('is-mud-spin');
      mudLayer.innerHTML = [[-26, 8, 0], [-34, -6, 0.08], [-22, 16, 0.16], [-38, 4, 0.24], [-28, -12, 0.3]].map(([mx, my, d]) =>
        `<circle class="ft-mud-drop is-splashing" cx="${(pt.x - 18).toFixed(1)}" cy="${(pt.y + 4).toFixed(1)}" r="3.4" fill="#6e472b" stroke="#2d2622" stroke-width="1" style="--mx:${mx}px;--my:${my}px;--d:${d}s"/>`
      ).join('');
      caption.textContent = 'Atolou no barro... o resto vai a pé!';
    } else {
      // Desvia levemente para fora da curva e encosta na árvore da beira
      truckPos.setAttribute('transform', `translate(816, 252) rotate(-26)`);
      stage.classList.add('is-shake');
      hitTree.classList.add('is-bump');
      pof.classList.add('is-show');
      leavesLayer.innerHTML = [[-36, 28, -120, 0], [34, 38, 150, 0.06], [-18, 48, 95, 0.12], [42, 14, -160, 0.16], [12, -34, 130, 0.22]].map(([lx, ly, lr, d]) =>
        `<ellipse class="ft-leaf is-falling" cx="844" cy="232" rx="6.5" ry="3.5" fill="#9fb986" stroke="#2d2622" stroke-width="1.3" style="--lx:${lx}px;--ly:${ly}px;--lr:${lr}deg;--d:${d}s"/>`
      ).join('');
      caption.textContent = 'Curva fechada demais... chegamos no terreno!';
    }
    caption.classList.add('is-pop');
    after(980, () => dismiss(false));
  }

  const DRIVE_MS = 1520;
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
    const sway = Math.sin(raw * Math.PI * 5) * 4.5 * (1 - raw * 0.4);

    truckPos.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${(deg + sway).toFixed(1)})`);
    tracks.style.strokeDashoffset = `${Math.max(0, totalLen - dist)}`;
    if (now - lastDust > 95) { lastDust = now; spawnDust(pt.x, pt.y); }

    if (raw < 1) rafId = requestAnimationFrame(tick);
    else triggerOutcome(pt, deg);
  }

  // Inicia o percurso logo no final do wipe do barranco
  after(260, () => { if (!done) rafId = requestAnimationFrame(tick); });
}

const el = document.getElementById('field-loading-overlay');
if (el) playFieldTransition(el);
