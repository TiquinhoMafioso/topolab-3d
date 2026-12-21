import { playFieldTransition } from './fieldTransition.js';
import { createFieldTransitionAudio } from './fieldTransitionAudio.js';

/**
 * FieldCompletionFx — Comemoração animada do Prof. Netúlio ao aprovar o relatório em campo,
 * troca de terreno com animação do mapa (sem flash) e efeito de vinheta fechando ao sair.
 */

const prefersReduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const RANK_DATA = {
  S: {
    img: 'assets/mascot/nene-feliz.png',
    pillCls: 'is-s',
    mood: 'feliz',
    lines: [
      'Precisão de mestre! Caderneta impecável, partiu próximo terreno!',
      'Na mosca! Com um levantamento desses, o escritório nem confere duas vezes!',
    ],
  },
  A: {
    img: 'assets/mascot/nene-feliz.png',
    pillCls: '',
    mood: 'feliz',
    lines: [
      'Mandou muito bem no levantamento! Já pode encarar outro terreno.',
      'Ótimo fechamento na caderneta! Mantenha esse ritmo no próximo campo.',
    ],
  },
  B: {
    img: 'assets/mascot/nene-debochado.png',
    pillCls: 'is-b',
    mood: 'debochado',
    lines: [
      'Passou raspando na tolerância, hein? Mas relatório aprovado é relatório aprovado!',
      'Foi quase no limite da régua, mas fechou! No próximo a gente afina essa visada.',
    ],
  },
};

let activeEl = null;

function playMascotVoice(mood) {
  try {
    const audio = createFieldTransitionAudio();
    if (mood === 'debochado') {
      audio.playMascotComment('debochado');
      return;
    }
    // Pequena voz alegre sintetizada (4 sílabas agudas)
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    const t0 = ctx.currentTime + 0.06;
    [523.25, 659.25, 783.99, 698.46].forEach((freq, i) => {
      const osc = ctx.createOscillator(), g = ctx.createGain();
      osc.type = 'triangle';
      const st = t0 + i * 0.085;
      osc.frequency.setValueAtTime(freq, st);
      osc.frequency.exponentialRampToValueAtTime(freq * 1.12, st + 0.065);
      g.gain.setValueAtTime(0.001, st);
      g.gain.linearRampToValueAtTime(0.09, st + 0.015);
      g.gain.exponentialRampToValueAtTime(0.001, st + 0.075);
      osc.connect(g).connect(ctx.destination);
      osc.start(st);
      osc.stop(st + 0.08);
    });
  } catch { /* áudio opcional */ }
}

export function hideFieldCompletionMascot() {
  if (!activeEl) return;
  const el = activeEl;
  activeEl = null;
  el.classList.add('is-leaving');
  setTimeout(() => el.remove(), 240);
}

export function showFieldCompletionMascot({ rank = 'A', errorCm = 0 } = {}) {
  hideFieldCompletionMascot();
  const key = RANK_DATA[rank] ? rank : 'A';
  const cfg = RANK_DATA[key];
  const speech = cfg.lines[Math.floor(Math.random() * cfg.lines.length)];
  const errTxt = Number.isFinite(errorCm) ? ` · ${Math.round(errorCm)} cm` : '';

  const wrap = document.createElement('div');
  wrap.className = 'fc-mascot';
  wrap.setAttribute('role', 'status');
  wrap.setAttribute('aria-live', 'polite');
  wrap.title = 'Clique para recolher';
  wrap.innerHTML = `
    <div class="fc-bubble">
      <div class="fc-bubble-head">
        <span class="fc-name">Prof. Netúlio</span>
        <span class="fc-rank-pill ${cfg.pillCls}">RANK ${key}${errTxt}</span>
      </div>
      <div class="fc-speech">“${speech}”</div>
      <span class="fc-dismiss">Clique para recolher</span>
    </div>
    <div class="fc-avatar-wrap">
      <img class="fc-avatar" src="${cfg.img}" alt="Prof. Netúlio comemorando" draggable="false" />
      <span class="fc-star" style="left:6px;top:14px;--sx:-14px;--sy:-18px;">★</span>
      <span class="fc-star" style="right:4px;top:6px;--sx:16px;--sy:-22px;animation-delay:0.14s;">★</span>
      <span class="fc-star" style="left:40px;top:-4px;--sx:4px;--sy:-26px;animation-delay:0.26s;">★</span>
    </div>
  `;
  wrap.addEventListener('click', () => hideFieldCompletionMascot());
  document.body.appendChild(wrap);
  activeEl = wrap;
  playMascotVoice(cfg.mood);
}

/** Dispara a animação do mapa sobre a cena 3D, trocando o terreno por baixo sem flash. */
export function transitionToNextTerrain(onSwapTerrain) {
  hideFieldCompletionMascot();
  const ov = document.createElement('div');
  ov.setAttribute('aria-live', 'polite');
  document.body.appendChild(ov);
  playFieldTransition(ov, {
    standalone: false,
    onMapCovered: () => { if (typeof onSwapTerrain === 'function') onSwapTerrain(); },
    onComplete: () => ov.remove(),
  });
}

/** Fecha uma vinheta escura em direção ao centro (~550 ms) e navega para `url`. */
export function navigateWithVignette(url = 'index.html') {
  hideFieldCompletionMascot();
  const ov = document.createElement('div');
  ov.className = 'fc-vignette';
  ov.setAttribute('aria-hidden', 'true');
  document.body.appendChild(ov);

  if (prefersReduced()) {
    requestAnimationFrame(() => ov.classList.add('is-closing'));
    setTimeout(() => { window.location.href = url; }, 160);
    return;
  }

  requestAnimationFrame(() => {
    void ov.offsetWidth;
    ov.classList.add('is-closing');
  });
  setTimeout(() => ov.classList.add('is-solid'), 400);
  setTimeout(() => { window.location.href = url; }, 560);
}
