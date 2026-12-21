import { createFieldTransitionAudio } from './fieldTransitionAudio.js';

/**
 * FieldTransition — Transição em moldura de folha sobre a mesa/caderno usando a ilustração real
 * `assets/transition/mapa-fazenda-didatica.jpeg` entrando da extremidade direita (750 ms),
 * caminhonete percorrendo a estrada (~2,5 s) com áudio sincronizado (Web Audio API) e sorteio
 * 50/50 (barro / árvore) com fala do Prof. Netúlio (~2,05 s) antes do fade-out.
 */

const MAP_IMG_SRC = 'assets/transition/mapa-fazenda-didatica.jpeg';
// Traçado invisível calibrado exatamente sobre a estrada da ilustração (1600x900 = 16:9 de 2688x1512)
const ROAD_D = 'M -45 636 C 110 622, 235 555, 345 435 C 455 315, 565 245, 725 270 C 865 292, 920 445, 1020 555 C 1095 636, 1215 628, 1300 572 C 1365 528, 1415 478, 1455 442';
const FT_PLAYED_KEY = 'topolab_ft_played_ts';
const prefersReduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function buildOverlaySvg() {
  return `<svg class="ft-svg" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path id="ft-road-path" d="${ROAD_D}" fill="none" stroke="transparent" stroke-width="1"/>
    <g id="ft-dust-layer"></g>
    <g id="ft-mud-spray"></g>

    <!-- Caminhonete amarela com baliza listrada na caçamba (oculta até o mapa abrir 100%) -->
    <g id="ft-truck-pos" transform="translate(-60, 636)" opacity="0">
      <g id="ft-truck" class="ft-truck">
        <rect x="-32" y="-14" width="68" height="34" rx="7" fill="rgba(45,38,34,0.22)"/>
        <rect x="-35" y="-17" width="68" height="34" rx="7" fill="#d99b26" stroke="#2d2622" stroke-width="2.6"/>
        <rect x="-30" y="-12.5" width="29" height="25" rx="2.5" fill="#b88424" stroke="#2d2622" stroke-width="1.7"/>
        <line x1="-28" y1="-8.5" x2="2" y2="10" stroke="#ffffff" stroke-width="4.6" stroke-linecap="round"/>
        <line x1="-28" y1="-8.5" x2="2" y2="10" stroke="#c93b2b" stroke-width="4.6" stroke-dasharray="7 7" stroke-linecap="round"/>
        <rect x="0" y="-14" width="18" height="28" rx="3" fill="#e8b64c" stroke="#2d2622" stroke-width="1.9"/>
        <path d="M 14 -11.5 L 22 -10 L 22 10 L 14 11.5 Z" fill="#cbd5e1" stroke="#2d2622" stroke-width="1.6"/>
        <rect x="29.5" y="-12.5" width="3.2" height="6.2" rx="1.2" fill="#fef3c7" stroke="#2d2622" stroke-width="1.3"/>
        <rect x="29.5" y="6.3" width="3.2" height="6.2" rx="1.2" fill="#fef3c7" stroke="#2d2622" stroke-width="1.3"/>
      </g>
    </g>

    <!-- Impacto *POF!* na árvore da curva direita (Final B) -->
    <g id="ft-pof" class="ft-pof" transform="translate(1458, 412)">
      <path d="M -36 -10 L -20 -26 L -6 -13 L 16 -32 L 21 -10 L 44 -16 L 30 6 L 41 24 L 16 19 L 6 35 L -11 19 L -33 27 L -21 6 Z" fill="#fef3c7" stroke="#c93b2b" stroke-width="2.6"/>
      <text x="4" y="8" text-anchor="middle" fill="#c93b2b" font-family="'Patrick Hand', cursive" font-size="22" font-weight="800">*POF!*</text>
    </g>
    <g id="ft-leaves-layer"></g>
  </svg>`;
}

export function playFieldTransition(overlay, { standalone = true, onMapCovered = null, onComplete = null } = {}) {
  if (!overlay) return;
  overlay.className = standalone ? 'ft-overlay field-transition is-standalone' : 'ft-overlay field-transition';
  overlay.innerHTML = `
    <div class="field-transition-map-frame" id="ft-map-frame">
      <img class="ft-map-img" src="${MAP_IMG_SRC}" alt="Mapa topográfico da Fazenda Didática" draggable="false" />
      <div class="ft-map-creases" aria-hidden="true"></div>
      ${buildOverlaySvg()}
    </div>
    <div class="ft-footer-bar">
      <div class="ft-caption-pill" id="ft-caption-pill">
        <img class="ft-nene-face" id="ft-nene-face" src="assets/mascot/nene-neutro.png" alt="Prof. Netúlio" />
        <span class="ft-caption-txt" id="ft-caption-txt">Indo para o terreno...</span>
      </div>
      <span class="ft-skip-hint">Espaço / Clique para pular</span>
    </div>
  `;

  const mapFrame = overlay.querySelector('#ft-map-frame');
  const road = overlay.querySelector('#ft-road-path');
  const truckPos = overlay.querySelector('#ft-truck-pos');
  const truck = overlay.querySelector('#ft-truck');
  const pof = overlay.querySelector('#ft-pof');
  const dustLayer = overlay.querySelector('#ft-dust-layer');
  const mudLayer = overlay.querySelector('#ft-mud-spray');
  const leavesLayer = overlay.querySelector('#ft-leaves-layer');
  const capPill = overlay.querySelector('#ft-caption-pill');
  const capTxt = overlay.querySelector('#ft-caption-txt');
  const neneFace = overlay.querySelector('#ft-nene-face');

  const audio = createFieldTransitionAudio();
  const outcome = Math.random() < 0.5 ? 'mud' : 'tree';
  const totalLen = road.getTotalLength();
  // 0.78 para exatamente sobre a poça de barro da ilustração; 0.96 encosta na árvore da direita
  const stopRatio = outcome === 'mud' ? 0.78 : 0.96;

  let rafId = 0, done = false, coveredFired = false, timers = [], lastDust = 0;
  const after = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); };
  const fireCovered = () => {
    if (coveredFired) return;
    coveredFired = true;
    if (typeof onMapCovered === 'function') onMapCovered();
  };

  function finish(instant = false) {
    if (done) return;
    done = true; cancelAnimationFrame(rafId); timers.forEach(clearTimeout);
    window.removeEventListener('keydown', onKey);
    audio.stopAll();
    fireCovered();
    if (onComplete) {
      if (instant) { onComplete(); return; }
      overlay.classList.add('is-fading');
      setTimeout(() => onComplete(), 450);
      return;
    }
    if (instant) { overlay.remove(); return; }
    overlay.classList.add('is-fading');
    setTimeout(() => overlay.remove(), 460);
  }

  const onKey = (e) => { if (e.code === 'Space' || e.key === ' ') { e.preventDefault(); finish(true); } };
  window.addEventListener('keydown', onKey);
  overlay.addEventListener('click', () => finish(true));

  if (prefersReduced()) {
    after(750, () => finish(false));
    return;
  }

  audio.playMapUnfold();

  function spawnDust(x, y) {
    const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
    c.setAttribute('cx', (x + (Math.random() - 0.5) * 14).toFixed(1));
    c.setAttribute('cy', (y + (Math.random() - 0.5) * 14).toFixed(1));
    c.setAttribute('r', (4.5 + Math.random() * 5.5).toFixed(1));
    c.setAttribute('fill', '#e8dec6'); c.setAttribute('stroke', '#6e4b32');
    c.setAttribute('stroke-width', '1.2'); c.setAttribute('opacity', '0.5');
    dustLayer.appendChild(c);
    setTimeout(() => c.remove(), 380);
  }

  function triggerOutcome(pt, deg) {
    if (outcome === 'mud') {
      truckPos.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${(deg - 10).toFixed(1)})`);
      truck.classList.add('is-mud-spin');
      mudLayer.innerHTML = [[-36, 12, 0], [-46, -8, 0.08], [-30, 22, 0.16], [-52, 6, 0.24], [-40, -16, 0.3]].map(([mx, my, d]) =>
        `<circle class="ft-mud-drop is-splashing" cx="${(pt.x - 24).toFixed(1)}" cy="${(pt.y + 5).toFixed(1)}" r="4.5" fill="#6b4226" stroke="#2d2622" stroke-width="1.3" style="--mx:${mx}px;--my:${my}px;--d:${d}s"/>`
      ).join('');
      neneFace.src = 'assets/mascot/nene-debochado.png';
      capTxt.textContent = 'Atolou no barro... o resto vai a pé!';
      audio.playMudStuck();
      after(360, () => { if (!done) audio.playMascotComment('debochado'); });
    } else {
      truckPos.setAttribute('transform', `translate(${(pt.x + 12).toFixed(1)}, ${(pt.y + 10).toFixed(1)}) rotate(-18)`);
      mapFrame.classList.add('is-shake');
      pof.classList.add('is-show');
      leavesLayer.innerHTML = [[-48, 36, -120, 0], [44, 52, 150, 0.06], [-24, 66, 95, 0.12], [58, 18, -160, 0.16], [16, -44, 130, 0.22]].map(([lx, ly, lr, d]) =>
        `<ellipse class="ft-leaf is-falling" cx="1470" cy="448" rx="9" ry="5" fill="#84a869" stroke="#2d2622" stroke-width="1.6" style="--lx:${lx}px;--ly:${ly}px;--lr:${lr}deg;--d:${d}s"/>`
      ).join('');
      neneFace.src = 'assets/mascot/nene-bravo.png';
      capTxt.textContent = 'Curva fechada demais... chegamos no terreno!';
      audio.playTreeCrash();
      after(260, () => { if (!done) audio.playMascotComment('bravo'); });
    }
    capPill.classList.add('is-pop');
    after(2050, () => finish(false));
  }

  const DRIVE_MS = 2500;
  let t0 = null;
  function tick(now) {
    if (done) return;
    if (t0 === null) t0 = now;
    const raw = Math.min(1, (now - t0) / DRIVE_MS);
    // Aceleração suave no início + freada/derrapagem perto do final
    const eased = raw < 0.16
      ? (raw / 0.16) * (raw / 0.16) * 0.12
      : raw < 0.84
        ? 0.12 + ((raw - 0.16) / 0.68) * 0.76
        : 0.88 + (1 - Math.pow(1 - (raw - 0.84) / 0.16, 2)) * 0.12;
    const dist = totalLen * stopRatio * eased;
    const pt = road.getPointAtLength(dist);
    const ptNext = road.getPointAtLength(Math.min(totalLen, dist + 8));
    const deg = (Math.atan2(ptNext.y - pt.y, ptNext.x - pt.x) * 180) / Math.PI;
    const sway = Math.sin(raw * Math.PI * 5) * 3.2 * (1 - raw * 0.4);

    truckPos.setAttribute('transform', `translate(${pt.x.toFixed(1)}, ${pt.y.toFixed(1)}) rotate(${(deg + sway).toFixed(1)})`);
    audio.updateEngine(raw);
    if (pt.x > 10 && now - lastDust > 90) { lastDust = now; spawnDust(pt.x, pt.y); }

    if (raw < 1) rafId = requestAnimationFrame(tick);
    else triggerOutcome(pt, deg);
  }

  // Carro só entra pela extrema esquerda depois que a moldura do mapa parar no lugar (~750ms)
  let startedDrive = false;
  const startDrive = () => {
    if (startedDrive || done) return;
    startedDrive = true;
    fireCovered();
    truckPos.setAttribute('opacity', '1');
    audio.startEngine();
    rafId = requestAnimationFrame(tick);
  };
  mapFrame.addEventListener('animationend', startDrive, { once: true });
  after(780, startDrive);
}

/** Dispara o mapa emoldurado entrando da direita sobre o Hub e navega ao concluir. */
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
