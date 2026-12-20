/**
 * FieldLoadingScreen — Tela de carregamento animada estilo R.E.P.O.
 * Caminhonete de topografia dirigindo na estrada e batendo comicamente na chegada.
 * Módulo autônomo: injeta o overlay ao carregar e exporta `window.playFieldTransition`.
 */

const COMIC_PHRASES = [
  'Chegamos no terreno!',
  'Estacionado (mais ou menos).',
  'O estagiário garantiu que sabia dirigir...',
  'Marco topográfico localizado com sucesso.',
  'Freio de mão? Achei que era opcional.',
];

const OBSTACLES = [
  // 1. Árvore low-poly
  () => `
    <g class="fls-obstacle" data-obs="tree">
      <rect x="386" y="138" width="12" height="40" rx="2" fill="#78350f"/>
      <polygon points="392,70 356,126 428,126" fill="#15803d"/>
      <polygon points="392,90 350,148 434,148" fill="#16a34a"/>
      <polygon points="392,70 392,148 434,148 410,108" fill="rgba(0,0,0,0.14)"/>
    </g>
  `,
  // 2. Marco topográfico de concreto
  () => `
    <g class="fls-obstacle" data-obs="monument">
      <polygon points="376,178 382,118 404,118 410,178" fill="#cbd5e1" stroke="#64748b" stroke-width="2"/>
      <polygon points="379,144 407,144 408,154 378,154" fill="#dc2626"/>
      <rect x="385" y="122" width="16" height="8" rx="1.5" fill="#f59e0b"/>
      <text x="393" y="170" text-anchor="middle" font-size="11" font-weight="800" fill="#334155">M₀</text>
    </g>
  `,
  // 3. Placa "Cuidado: Topógrafos"
  () => `
    <g class="fls-obstacle" data-obs="sign">
      <rect x="389" y="122" width="6" height="56" rx="1.5" fill="#94a3b8"/>
      <rect x="368" y="84" width="48" height="48" rx="4" transform="rotate(45 392 108)" fill="#facc15" stroke="#1e293b" stroke-width="3"/>
      <text x="392" y="105" text-anchor="middle" font-size="8" font-weight="900" fill="#0f172a">CUIDADO</text>
      <text x="392" y="115" text-anchor="middle" font-size="6.8" font-weight="800" fill="#0f172a">TOPÓGRAFOS</text>
    </g>
  `,
];

function playCrashAudio() {
  try {
    if (localStorage.getItem('topolab_sound_muted') === '1') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    const now = ctx.currentTime;

    // 1. Freada curta (chirp agudo descendo)
    const skid = ctx.createOscillator();
    const skidG = ctx.createGain();
    skid.type = 'sawtooth';
    skid.frequency.setValueAtTime(1180, now);
    skid.frequency.exponentialRampToValueAtTime(420, now + 0.14);
    skidG.gain.setValueAtTime(0.035, now);
    skidG.gain.exponentialRampToValueAtTime(0.001, now + 0.15);
    skid.connect(skidG).connect(ctx.destination);
    skid.start(now);
    skid.stop(now + 0.16);

    // 2. Impacto cômico "PÁ!" (grave + ruído curto)
    const tCrash = now + 0.12;
    const thud = ctx.createOscillator();
    const thudG = ctx.createGain();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(175, tCrash);
    thud.frequency.exponentialRampToValueAtTime(42, tCrash + 0.18);
    thudG.gain.setValueAtTime(0.16, tCrash);
    thudG.gain.exponentialRampToValueAtTime(0.001, tCrash + 0.2);
    thud.connect(thudG).connect(ctx.destination);
    thud.start(tCrash);
    thud.stop(tCrash + 0.22);

    const bufLen = Math.floor(ctx.sampleRate * 0.12);
    const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const ch = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / bufLen);
    const noise = ctx.createBufferSource();
    const nGain = ctx.createGain();
    noise.buffer = buf;
    nGain.gain.setValueAtTime(0.09, tCrash);
    nGain.gain.exponentialRampToValueAtTime(0.001, tCrash + 0.12);
    noise.connect(nGain).connect(ctx.destination);
    noise.start(tCrash);

    // 3. Buzininha curta pós-batida
    const tHonk = tCrash + 0.16;
    [392, 494].forEach((freq) => {
      const h = ctx.createOscillator();
      const hg = ctx.createGain();
      h.type = 'square';
      h.frequency.setValueAtTime(freq, tHonk);
      hg.gain.setValueAtTime(0.03, tHonk);
      hg.gain.exponentialRampToValueAtTime(0.001, tHonk + 0.19);
      h.connect(hg).connect(ctx.destination);
      h.start(tHonk);
      h.stop(tHonk + 0.2);
    });

    setTimeout(() => { try { ctx.close(); } catch { /* noop */ } }, 900);
  } catch { /* autoplay bloqueado ou sem Web Audio */ }
}

function buildSceneSvg(obstacleMarkup) {
  let dashes = '';
  for (let x = -32; x < 640; x += 64) {
    dashes += `<rect x="${x}" y="185" width="32" height="4" rx="2" fill="rgba(244,241,234,0.42)"/>`;
  }
  return `
    <svg viewBox="0 0 520 228" role="img" aria-label="Caminhonete de topografia chegando ao terreno">
      <!-- Horizonte e nuvens discretas -->
      <circle cx="88" cy="48" r="14" fill="rgba(244,241,234,0.06)"/>
      <circle cx="104" cy="44" r="18" fill="rgba(244,241,234,0.06)"/>
      <circle cx="430" cy="54" r="16" fill="rgba(244,241,234,0.05)"/>
      <rect x="0" y="176" width="520" height="52" fill="#1e293b"/>
      <line x1="0" y1="176" x2="520" y2="176" stroke="rgba(244,241,234,0.22)" stroke-width="2"/>
      <g class="fls-road-dashes">${dashes}</g>

      <!-- Obstáculo sorteado -->
      ${obstacleMarkup}

      <!-- Caminhonete de Topografia -->
      <g class="fls-truck">
        <!-- Escapamento -->
        <g class="fls-exhaust">
          <circle class="fls-puff-1" cx="144" cy="166" r="6" fill="#94a3b8"/>
          <circle class="fls-puff-2" cx="136" cy="164" r="5" fill="#cbd5e1"/>
        </g>

        <g class="fls-truck-body">
          <!-- Carga na caçamba: tripé + mira falante vermelho/branco -->
          <g class="fls-cargo">
            <line x1="170" y1="134" x2="218" y2="112" stroke="#eab308" stroke-width="4" stroke-linecap="round"/>
            <line x1="176" y1="134" x2="214" y2="118" stroke="#ca8a04" stroke-width="3" stroke-linecap="round"/>
            <g transform="rotate(-14 196 120)">
              <rect x="150" y="116" width="76" height="8" rx="1.5" fill="#ffffff" stroke="#334155" stroke-width="1"/>
              <rect x="158" y="116" width="12" height="8" fill="#dc2626"/>
              <rect x="182" y="116" width="12" height="8" fill="#dc2626"/>
              <rect x="206" y="116" width="12" height="8" fill="#dc2626"/>
            </g>
          </g>

          <!-- Giroflex âmbar no teto -->
          <rect x="256" y="96" width="14" height="7" rx="2.5" fill="#f59e0b"/>
          <circle class="fls-beacon-glow" cx="263" cy="96" r="14" fill="rgba(251,191,36,0.42)"/>

          <!-- Carroceria + Cabine -->
          <path d="M154 134 H228 V105 C228 102 231 100 235 100 H282 C287 100 291 104 295 110 L308 128 H332 C337 128 340 132 340 137 V160 H154 Z" fill="#f59e0b" stroke="#92400e" stroke-width="2" stroke-linejoin="round"/>
          <!-- Faixa refletiva lateral -->
          <rect x="156" y="143" width="182" height="6" fill="#f8fafc" opacity="0.9"/>
          <rect x="156" y="145" width="182" height="2" fill="#ea580c" opacity="0.75"/>

          <!-- Janela + capacetinho amarelo do motorista -->
          <path d="M242 106 H279 L294 126 H242 Z" fill="#bae6fd" stroke="#0f172a" stroke-width="1.6"/>
          <circle cx="265" cy="121" r="6" fill="#fde68a"/>
          <path d="M258 119 C258 112 272 112 272 119 Z" fill="#facc15" stroke="#a16207" stroke-width="1.2"/>
          <rect x="257" y="118" width="17" height="2.2" rx="1" fill="#eab308"/>

          <!-- Farol dianteiro + feixe -->
          <rect x="334" y="138" width="7" height="9" rx="2" fill="#fef08a"/>
          <polygon class="fls-headlight-beam" points="341,139 406,125 406,162 341,147" fill="rgba(254,240,138,0.2)"/>
          <!-- Para-choque -->
          <rect x="336" y="154" width="10" height="7" rx="2" fill="#334155"/>
          <rect x="148" y="153" width="9" height="7" rx="2" fill="#334155"/>
        </g>

        <!-- Rodas -->
        <g>
          <circle cx="192" cy="164" r="15" fill="#0f172a" stroke="#334155" stroke-width="3"/>
          <circle cx="192" cy="164" r="6" fill="#cbd5e1"/>
          <circle cx="304" cy="164" r="15" fill="#0f172a" stroke="#334155" stroke-width="3"/>
          <circle cx="304" cy="164" r="6" fill="#cbd5e1"/>
        </g>

        <!-- Efeitos pós-batida -->
        <g class="fls-crash-fx">
          <circle class="fls-hood-smoke-1" cx="336" cy="126" r="8" fill="#cbd5e1"/>
          <circle class="fls-hood-smoke-2" cx="344" cy="122" r="6" fill="#94a3b8"/>
          <circle class="fls-brake-dust" cx="176" cy="175" r="7" fill="#cbd5e1"/>
          <g class="fls-bang">
            <polygon points="354,112 362,124 378,120 369,134 382,144 366,146 368,160 354,150 340,158 344,144 330,138 344,132 340,118 352,126" fill="#ef4444" stroke="#fef08a" stroke-width="2"/>
            <text x="355" y="142" text-anchor="middle" font-size="13" font-weight="900" fill="#fef08a">PÁ!</text>
          </g>
        </g>
      </g>
    </svg>
  `;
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

  const pickObs = OBSTACLES[Math.floor(Math.random() * OBSTACLES.length)]();
  const comicLine = COMIC_PHRASES[Math.floor(Math.random() * COMIC_PHRASES.length)];

  overlay.innerHTML = `
    <div class="fls-stage" id="fls-stage">${buildSceneSvg(pickObs)}</div>
    <div class="fls-footer">
      <div class="fls-status" id="fls-status">${initialLabel}</div>
      <div class="fls-skip">Espaço / Clique para pular</div>
    </div>
  `;

  const stage = overlay.querySelector('#fls-stage');
  const statusEl = overlay.querySelector('#fls-status');
  const timers = [];
  let finished = false;
  let crashed = false;

  const addTimer = (fn, ms) => { const id = setTimeout(fn, ms); timers.push(id); return id; };

  function finishNow(fast = false) {
    if (finished) return;
    finished = true;
    timers.forEach(clearTimeout);
    window.removeEventListener('keydown', onKey, true);
    overlay.removeEventListener('click', onSkip);
    activeCleanup = null;
    overlay.style.transitionDuration = fast ? '0.22s' : '0.42s';
    overlay.classList.add('is-fading');
    setTimeout(() => overlay.remove(), fast ? 240 : 450);
  }

  function triggerCrash() {
    if (finished || crashed) return;
    crashed = true;
    stage.classList.add('is-approaching');
    addTimer(() => {
      if (finished) return;
      stage.classList.add('is-crashed', 'is-shaking');
      statusEl.textContent = comicLine;
      statusEl.classList.add('is-comic');
      playCrashAudio();
      addTimer(() => finishNow(false), 850);
    }, 210);
  }

  function onSkip() { finishNow(true); }
  function onKey(e) {
    if (e.code === 'Space' || e.code === 'Enter') {
      e.preventDefault();
      e.stopPropagation();
      finishNow(true);
    }
  }

  overlay.addEventListener('click', onSkip);
  window.addEventListener('keydown', onKey, true);
  activeCleanup = () => finishNow(true);

  const startMs = performance.now();
  const MIN_DRIVE_MS = 1350;
  const MAX_WAIT_MS = 3500;

  const checkReady = () => {
    if (finished || crashed) return;
    const elapsed = performance.now() - startMs;
    const hasCanvas = Boolean(document.querySelector('canvas'));
    const ready = document.readyState === 'complete' || hasCanvas;
    if ((ready && elapsed >= MIN_DRIVE_MS) || elapsed >= MAX_WAIT_MS) {
      triggerCrash();
    } else {
      addTimer(checkReady, 120);
    }
  };
  addTimer(checkReady, MIN_DRIVE_MS);
}

window.playFieldTransition = playFieldTransition;

if (document.body) {
  playFieldTransition('Indo para o terreno...');
} else {
  document.addEventListener('DOMContentLoaded', () => playFieldTransition('Indo para o terreno...'), { once: true });
}
