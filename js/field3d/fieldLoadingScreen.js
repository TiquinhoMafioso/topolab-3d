/**
 * FieldLoadingScreen — Tela de carregamento panorâmica estilo R.E.P.O.
 * Paralaxe em 3 camadas, caminhonete de topografia com dupla na cabine,
 * cone de farol, física cômica de freada/colisão e áudio via Web Audio API.
 */

const COMIC_PHRASES = [
  'Chegamos no terreno!',
  'Estacionado (mais ou menos).',
  'O estagiário garantiu que sabia dirigir...',
  'Marco topográfico localizado com sucesso.',
  'Freio de mão? Achei que era opcional.',
];

const OBSTACLES = [
  // 1. Árvore low-poly de copa cheia
  () => ({
    debrisColor: '#22c55e',
    svg: `<g class="fls-obstacle" data-obs="tree">
      <ellipse cx="662" cy="278" rx="34" ry="7" fill="rgba(0,0,0,0.42)"/>
      <polygon points="654,276 658,214 667,214 671,276" fill="#6b3e1f"/>
      <polygon points="662,214 667,214 671,276 662,276" fill="#4f2d16"/>
      <polygon points="662,130 618,196 706,196" fill="#15803d"/>
      <polygon points="662,154 610,224 714,224" fill="#16a34a"/>
      <polygon points="662,182 616,242 708,242" fill="#22c55e"/>
      <polygon points="662,130 662,242 708,242 686,188" fill="rgba(0,0,0,0.16)"/>
    </g>`,
  }),
  // 2. Marco topográfico de concreto com plaquinha de latão
  () => ({
    debrisColor: '#f59e0b',
    svg: `<g class="fls-obstacle" data-obs="monument">
      <ellipse cx="654" cy="278" rx="30" ry="6" fill="rgba(0,0,0,0.45)"/>
      <polygon points="632,276 640,200 668,200 676,276" fill="#cbd5e1" stroke="#475569" stroke-width="2"/>
      <polygon points="654,200 668,200 676,276 654,276" fill="#94a3b8"/>
      <polygon points="636,232 672,232 673,245 635,245" fill="#dc2626"/>
      <rect x="644" y="205" width="20" height="10" rx="2" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>
      <text x="654" y="266" text-anchor="middle" font-size="13" font-weight="900" fill="#1e293b">M₀</text>
    </g>`,
  }),
  // 3. Cavalete de obra refletivo
  () => ({
    debrisColor: '#fbbf24',
    svg: `<g class="fls-obstacle" data-obs="sawhorse">
      <ellipse cx="656" cy="278" rx="32" ry="6" fill="rgba(0,0,0,0.42)"/>
      <line x1="636" y1="276" x2="646" y2="210" stroke="#94a3b8" stroke-width="5" stroke-linecap="round"/>
      <line x1="676" y1="276" x2="666" y2="210" stroke="#64748b" stroke-width="5" stroke-linecap="round"/>
      <rect x="626" y="214" width="60" height="18" rx="3" fill="#facc15" stroke="#1e293b" stroke-width="2"/>
      <polygon points="634,214 644,214 636,232 626,232" fill="#1e293b"/>
      <polygon points="654,214 664,214 656,232 646,232" fill="#1e293b"/>
      <polygon points="674,214 684,214 676,232 666,232" fill="#1e293b"/>
      <circle cx="656" cy="208" r="5" fill="#f97316" stroke="#7c2d12" stroke-width="1.5"/>
    </g>`,
  }),
];

function playScreechAndCrash(onAudioReady) {
  try {
    if (localStorage.getItem('topolab_sound_muted') === '1') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    onAudioReady(ctx);
    setTimeout(() => { try { ctx.close(); } catch { /* noop */ } }, 1400);
  } catch { /* autoplay bloqueado */ }
}

function synthBrakeScreech(ctx) {
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const filt = ctx.createBiquadFilter();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(1260, now);
  osc.frequency.exponentialRampToValueAtTime(520, now + 0.24);
  filt.type = 'bandpass';
  filt.frequency.setValueAtTime(1400, now);
  filt.Q.setValueAtTime(4, now);
  g.gain.setValueAtTime(0.04, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
  osc.connect(filt).connect(g).connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.26);
}

function synthCrashAndHorn(ctx) {
  const now = ctx.currentTime;
  const thud = ctx.createOscillator();
  const tg = ctx.createGain();
  thud.type = 'triangle';
  thud.frequency.setValueAtTime(155, now);
  thud.frequency.exponentialRampToValueAtTime(34, now + 0.22);
  tg.gain.setValueAtTime(0.22, now);
  tg.gain.exponentialRampToValueAtTime(0.001, now + 0.24);
  thud.connect(tg).connect(ctx.destination);
  thud.start(now);
  thud.stop(now + 0.25);

  const len = Math.floor(ctx.sampleRate * 0.16);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.8);
  const noise = ctx.createBufferSource();
  const ng = ctx.createGain();
  noise.buffer = buf;
  ng.gain.setValueAtTime(0.11, now);
  ng.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
  noise.connect(ng).connect(ctx.destination);
  noise.start(now);

  const tH = now + 0.2;
  [380, 478].forEach((f) => {
    const h = ctx.createOscillator();
    const hg = ctx.createGain();
    h.type = 'square';
    h.frequency.setValueAtTime(f, tH);
    h.frequency.exponentialRampToValueAtTime(f * 0.78, tH + 0.24);
    hg.gain.setValueAtTime(0.026, tH);
    hg.gain.exponentialRampToValueAtTime(0.001, tH + 0.25);
    h.connect(hg).connect(ctx.destination);
    h.start(tH);
    h.stop(tH + 0.26);
  });
}

function buildParallaxLayers() {
  const farTile = (ox) => `<g transform="translate(${ox},0)">
    <path d="M0 190 Q180 118 390 164 T820 132 T1200 190 L1200 272 L0 272 Z" fill="#101b22"/>
    <path d="M0 215 Q240 162 490 195 T960 165 T1200 215 L1200 272 L0 272 Z" fill="#13222b"/>
    <path d="M0 150 Q210 92 440 138 T900 105 T1200 150" fill="none" stroke="rgba(244,241,234,0.045)" stroke-width="1.4"/>
    <path d="M0 172 Q220 120 460 158 T920 128 T1200 172" fill="none" stroke="rgba(244,241,234,0.035)" stroke-width="1.2"/>
  </g>`;
  const midTile = (ox) => `<g transform="translate(${ox},0)">
    <polygon points="80,268 102,216 124,268" fill="#182b34"/>
    <polygon points="108,268 124,230 140,268" fill="#15252d"/>
    <rect x="260" y="196" width="4" height="72" fill="#1c303a"/>
    <rect x="252" y="200" width="20" height="3" fill="#1c303a"/>
    <polygon points="410,268 438,208 466,268" fill="#182b34"/>
    <circle cx="496" cy="256" r="16" fill="#162830"/>
    <rect x="556" y="204" width="4" height="64" fill="#1c303a"/>
  </g>`;
  let dashes = '';
  for (let x = -96; x < 1344; x += 96) {
    dashes += `<rect x="${x}" y="302" width="46" height="5" rx="2.5" fill="rgba(244,241,234,0.34)"/>`;
  }
  return { far: farTile(0) + farTile(1200), mid: midTile(0) + midTile(600) + midTile(1200), dashes };
}

function wheelSvg(cx) {
  return `<g class="fls-wheel-spin">
    <circle cx="${cx}" cy="264" r="20" fill="#0f172a" stroke="#334155" stroke-width="4"/>
    <circle cx="${cx}" cy="264" r="9" fill="#94a3b8"/>
    <line x1="${cx - 8}" y1="264" x2="${cx + 8}" y2="264" stroke="#1e293b" stroke-width="2.2"/>
    <line x1="${cx}" y1="256" x2="${cx}" y2="272" stroke="#1e293b" stroke-width="2.2"/>
  </g>`;
}

function buildPanoramicSvg(obs) {
  const { far, mid, dashes } = buildParallaxLayers();
  return `<svg viewBox="0 0 1200 360" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Caminhonete de topografia chegando ao terreno">
    <defs>
      <linearGradient id="flsBeamGrad" x1="0%" y1="50%" x2="100%" y2="50%">
        <stop offset="0%" stop-color="#fef08a" stop-opacity="0.46"/>
        <stop offset="55%" stop-color="#fde047" stop-opacity="0.16"/>
        <stop offset="100%" stop-color="#fde047" stop-opacity="0"/>
      </linearGradient>
      <radialGradient id="flsBeaconGrad" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#fbbf24" stop-opacity="0.85"/>
        <stop offset="55%" stop-color="#f59e0b" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="#f59e0b" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <g class="fls-para-far">${far}</g>
    <g class="fls-para-mid">${mid}</g>
    <g class="fls-speed-lines" stroke="rgba(244,241,234,0.22)" stroke-width="1.5" stroke-linecap="round">
      <line x1="180" y1="150" x2="265" y2="150"/><line x1="680" y1="125" x2="790" y2="125"/>
      <line x1="940" y1="180" x2="1040" y2="180"/><line x1="360" y1="110" x2="430" y2="110"/>
    </g>
    <rect x="0" y="266" width="1200" height="94" fill="#172026"/>
    <rect x="0" y="266" width="1200" height="5" fill="#26343d"/>
    <line x1="0" y1="274" x2="1200" y2="274" stroke="rgba(244,241,234,0.16)" stroke-width="1.5"/>
    <g class="fls-para-road">${dashes}</g>
    <rect class="fls-skid" x="255" y="276" width="128" height="5" rx="2" fill="#070a0c"/>
    <rect class="fls-skid" x="425" y="276" width="124" height="5" rx="2" fill="#070a0c"/>
    <polygon class="fls-beam" points="596,232 985,176 985,296 596,252" fill="url(#flsBeamGrad)"/>
    ${obs.svg}
    <g class="fls-truck">
      <ellipse cx="470" cy="280" rx="134" ry="8" fill="rgba(0,0,0,0.52)"/>
      <g class="fls-exhaust">
        <circle class="fls-ex-1" cx="326" cy="264" r="7" fill="#94a3b8"/>
        <circle class="fls-ex-2" cx="314" cy="262" r="5.5" fill="#cbd5e1"/>
      </g>
      <g class="fls-truck-body">
        <g class="fls-cargo-tripod">
          <line x1="354" y1="224" x2="424" y2="194" stroke="#eab308" stroke-width="5" stroke-linecap="round"/>
          <line x1="362" y1="224" x2="420" y2="201" stroke="#a16207" stroke-width="3.5" stroke-linecap="round"/>
          <rect x="416" y="191" width="12" height="9" rx="2" fill="#334155"/>
        </g>
        <g class="fls-cargo-mira">
          <g transform="rotate(-12 396 206)">
            <rect x="336" y="202" width="102" height="10" rx="2" fill="#f8fafc" stroke="#334155" stroke-width="1.2"/>
            <rect x="348" y="202" width="16" height="10" fill="#dc2626"/>
            <rect x="380" y="202" width="16" height="10" fill="#dc2626"/>
            <rect x="412" y="202" width="16" height="10" fill="#dc2626"/>
          </g>
        </g>
        <circle class="fls-beacon-halo" cx="484" cy="176" r="34" fill="url(#flsBeaconGrad)"/>
        <rect x="475" y="172" width="18" height="9" rx="3" fill="#f59e0b" stroke="#92400e" stroke-width="1.2"/>
        <path d="M338 222 H436 V186 C436 181 440 178 446 178 H514 C521 178 527 183 533 192 L550 215 H588 C594 215 599 220 599 226 V260 H338 Z" fill="#f59e0b" stroke="#78350f" stroke-width="2" stroke-linejoin="round"/>
        <path d="M339 246 H598 V260 H339 Z" fill="#b45309" opacity="0.65"/>
        <line x1="446" y1="182" x2="512" y2="182" stroke="#fde68a" stroke-width="2" stroke-linecap="round" opacity="0.7"/>
        <line x1="554" y1="219" x2="590" y2="219" stroke="#fde68a" stroke-width="2" stroke-linecap="round" opacity="0.6"/>
        <rect x="340" y="234" width="257" height="7" fill="#f8fafc" opacity="0.92"/>
        <rect x="340" y="236.5" width="257" height="2.2" fill="#ea580c" opacity="0.8"/>
        <path d="M448 186 H512 L532 213 H448 Z" fill="#0f172a" stroke="#1e293b" stroke-width="1.8"/>
        <path d="M450 188 H511 L529 212 H450 Z" fill="#7dd3fc" opacity="0.32"/>
        <g class="fls-heads">
          <circle cx="473" cy="206" r="7" fill="#fcd34d"/>
          <path d="M465 204 C465 195 481 195 481 204 Z" fill="#facc15" stroke="#a16207" stroke-width="1.2"/>
          <rect x="464" y="203" width="19" height="2.4" rx="1" fill="#eab308"/>
          <circle cx="500" cy="206" r="7" fill="#fde68a"/>
          <path d="M492 204 C492 195 508 195 508 204 Z" fill="#f8fafc" stroke="#64748b" stroke-width="1.2"/>
          <rect x="491" y="203" width="19" height="2.4" rx="1" fill="#cbd5e1"/>
        </g>
        <rect x="530" y="210" width="8" height="5" rx="1.5" fill="#1e293b"/>
        <rect x="593" y="226" width="7" height="12" rx="2" fill="#fef08a"/>
        <rect x="594" y="241" width="6" height="12" rx="1" fill="#1e293b"/>
        <rect x="592" y="253" width="13" height="9" rx="2.5" fill="#334155"/>
        <rect x="330" y="252" width="12" height="9" rx="2.5" fill="#334155"/>
        <path d="M358 260 A26 26 0 0 1 406 260" fill="#1e293b"/>
        <path d="M524 260 A26 26 0 0 1 572 260" fill="#1e293b"/>
        <path class="fls-crash-only" d="M560 215 L574 206 L588 214 L599 224 L592 227 L574 218 Z" fill="#d97706" stroke="#78350f" stroke-width="1.5"/>
      </g>
      ${wheelSvg(382)}${wheelSvg(548)}
      <circle class="fls-brake-dust" cx="362" cy="276" r="8" fill="#cbd5e1" opacity="0"/>
      <g class="fls-crash-only">
        <circle class="fls-smoke-1" cx="584" cy="208" r="9" fill="#e2e8f0"/>
        <circle class="fls-smoke-2" cx="595" cy="202" r="7" fill="#f8fafc"/>
        <circle class="fls-smoke-3" cx="578" cy="204" r="8" fill="#cbd5e1"/>
        <rect class="fls-debris-1" x="628" y="218" width="9" height="6" rx="2" fill="${obs.debrisColor}"/>
        <rect class="fls-debris-2" x="634" y="232" width="8" height="5" rx="2" fill="${obs.debrisColor}"/>
        <rect class="fls-debris-3" x="620" y="226" width="7" height="5" rx="2" fill="#fde047"/>
      </g>
    </g>
  </svg>`;
}

let activeCleanup = null;

export function playFieldTransition(initialLabel = 'Indo para o terreno...') {
  if (activeCleanup) activeCleanup();

  let overlay = document.getElementById('field-loading-overlay');
  if (!overlay) {
    overlay = document.createElement('div');
    overlay.id = 'field-loading-overlay';
    overlay.className = 'fls-overlay';
    document.body.appendChild(overlay);
  } else {
    overlay.className = 'fls-overlay';
  }

  const obs = OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)]();
  const comicLine = COMIC_PHRASES[Math.floor(Math.random() * COMIC_PHRASES.length)];

  overlay.innerHTML = `
    <div class="fls-stage" id="fls-stage">${buildPanoramicSvg(obs)}</div>
    <div class="fls-footer">
      <div class="fls-status" id="fls-status">${initialLabel}</div>
      <div class="fls-skip">Espaço / Clique para pular</div>
    </div>`;

  const stage = overlay.querySelector('#fls-stage');
  const statusEl = overlay.querySelector('#fls-status');
  const timers = [];
  let finished = false;
  let braking = false;
  const addTimer = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };

  function finishNow(fast = false) {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    window.removeEventListener('keydown', onKey, true);
    overlay.removeEventListener('click', onSkip);
    activeCleanup = null;
    overlay.style.transitionDuration = fast ? '0.22s' : '0.45s';
    overlay.classList.add('is-fading');
    setTimeout(() => overlay.remove(), fast ? 240 : 470);
  }

  function triggerBrakingAndCrash() {
    if (finished || braking) return;
    braking = true;
    stage.classList.add('is-braking');
    playScreechAndCrash((ctx) => {
      synthBrakeScreech(ctx);
      addTimer(() => { if (!finished) synthCrashAndHorn(ctx); }, 250);
    });
    addTimer(() => {
      if (finished) return;
      stage.classList.remove('is-braking');
      stage.classList.add('is-crashed', 'is-shaking');
      statusEl.textContent = comicLine;
      statusEl.classList.add('is-comic');
      addTimer(() => finishNow(false), 950);
    }, 260);
  }

  const onSkip = () => finishNow(true);
  const onKey = (e) => {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      finishNow(true);
    }
  };

  overlay.addEventListener('click', onSkip);
  window.addEventListener('keydown', onKey, true);
  activeCleanup = () => finishNow(true);

  const startMs = performance.now();
  const checkReady = () => {
    if (finished || braking) return;
    const elapsed = performance.now() - startMs;
    const ready = document.readyState === 'complete' || Boolean(document.querySelector('canvas'));
    if ((ready && elapsed >= 1300) || elapsed >= 3500) triggerBrakingAndCrash();
    else addTimer(checkReady, 110);
  };
  addTimer(checkReady, 1300);
}

window.playFieldTransition = playFieldTransition;
if (document.body) playFieldTransition('Indo para o terreno...');
else document.addEventListener('DOMContentLoaded', () => playFieldTransition('Indo para o terreno...'), { once: true });
