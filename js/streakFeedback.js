/**
 * StreakFeedback — Sistema compartilhado de feedback visual e sonoro de Recompensa & Sequência
 * para as 4 páginas de Exercícios e Revisões (`fase1-exercicios`, `fase1-revisao`, `fase2-revisao`,
 * `altimetria-exercicios`), usando Web Audio API própria (sem alterar `paperAudio.js`).
 */

const TIER_CLASSES = ['streak-tier-0', 'streak-tier-1', 'streak-tier-2', 'streak-tier-3', 'streak-tier-4'];
const MILESTONES = new Set([3, 5, 10, 15, 20, 25, 30, 40, 50]);

const MILESTONE_COPY = {
  3:  '🔥 3 SEGUIDOS! Pegando o ritmo!',
  5:  '🔥 5 SEGUIDOS! Ritmo excelente!',
  10: '⚡ 10 SEGUIDOS! Domínio total!',
  15: '🏆 15 SEGUIDOS! Precisão cirúrgica!',
  20: '👑 20 SEGUIDOS! Imparável!',
};

let audioCtx = null;
function getCtx() {
  try {
    if (localStorage.getItem('topolab_sound_muted') === '1') return null;
    if (!audioCtx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (AC) audioCtx = new AC();
    }
    if (audioCtx?.state === 'suspended') audioCtx.resume();
    return audioCtx;
  } catch {
    return null;
  }
}

function playNote(freq, off, dur, vol = 0.08, type = 'triangle') {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime + off;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(vol, t + 0.018);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + dur + 0.02);
}

/** Som de acerto escalonado por semitons (até +10 semitons conforme o streak cresce). */
function playStreakHitSound(streak, isMilestone) {
  const semi = Math.min(10, Math.max(0, (streak || 1) - 1));
  const base = 440 * Math.pow(2, semi / 12);
  playNote(base, 0, 0.14, 0.075, 'triangle');
  playNote(base * 1.25, 0.06, 0.18, 0.065, 'sine');
  if (isMilestone) {
    // Acorde curto ascendente celebratório nos marcos (3, 5, 10, 15, 20...)
    [1, 1.25, 1.5, 2].forEach((ratio, idx) => {
      playNote(523.25 * ratio, 0.1 + idx * 0.065, 0.28, 0.07, 'triangle');
    });
  }
}

/** Som suave descendente ("chama apagando") ao perder uma sequência >= 2. */
function playStreakLostSound() {
  const ctx = getCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sine';
  osc.frequency.setValueAtTime(340, t);
  osc.frequency.exponentialRampToValueAtTime(165, t + 0.28);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.07, t + 0.03);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.30);
  osc.connect(g).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + 0.32);
}

function getTier(streak) {
  if (streak >= 10) return 4;
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  if (streak >= 1) return 1;
  return 0;
}

function triggerAnim(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
}

/** Cria texto flutuante fixo na tela sem layout shift e remove automaticamente ao terminar. */
function spawnFloatingTag(targetEl, text, className, offsetY = 0) {
  if (!targetEl) return;
  const rect = targetEl.getBoundingClientRect();
  if (!rect.width && !rect.height) return;

  const tag = document.createElement('div');
  tag.className = `sf-float-tag ${className}`;
  tag.textContent = text;
  const cx = Math.max(84, Math.min(window.innerWidth - 84, rect.left + rect.width * 0.5));
  const cy = Math.max(46, Math.min(window.innerHeight - 46, rect.top + offsetY));
  tag.style.left = `${cx}px`;
  tag.style.top = `${cy}px`;
  document.body.appendChild(tag);

  const cleanup = () => tag.remove();
  tag.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 1900);
}

function showMilestoneBanner(streak) {
  const prev = document.querySelector('.sf-milestone-banner');
  if (prev) prev.remove();

  const banner = document.createElement('div');
  banner.className = 'sf-milestone-banner';
  banner.setAttribute('role', 'status');
  banner.textContent = MILESTONE_COPY[streak] || `🔥 ${streak} SEGUIDOS! Excelente sequência!`;
  document.body.appendChild(banner);

  const cleanup = () => banner.remove();
  banner.addEventListener('animationend', cleanup, { once: true });
  setTimeout(cleanup, 2400);
}

export function createStreakFeedback({ streakEl, scoreEl, anchorEl } = {}) {
  let lostRestoreTimer = null;

  function applyTier(streak = 0) {
    if (!streakEl) return;
    const tier = getTier(streak);
    streakEl.classList.remove(...TIER_CLASSES, 'is-streak-lost');
    streakEl.classList.add('sf-streak-pill', TIER_CLASSES[tier]);
  }

  return {
    applyTier,

    onHit({ points = 0, newStreak = 0, isChallenge = false, isBreather = false, masteredRecall = false } = {}) {
      clearTimeout(lostRestoreTimer);
      applyTier(newStreak);
      triggerAnim(streakEl, 'is-sf-pop');
      triggerAnim(scoreEl, 'is-sf-pop');

      const anchor = anchorEl || scoreEl || streakEl;
      const suffix = isChallenge ? ' ★' : isBreather ? ' ☕' : masteredRecall ? ' 🔁' : '';
      if (points > 0) {
        spawnFloatingTag(anchor, `+${points} pts${suffix}`, isChallenge ? 'is-gold' : isBreather ? 'is-sage' : 'is-up', -8);
      }
      if (newStreak >= 2) {
        spawnFloatingTag(streakEl || anchor, `🔥 ${newStreak} seguidos!`, 'is-up is-streak-tag', 22);
      }

      const isMilestone = MILESTONES.has(newStreak) || (newStreak > 20 && newStreak % 10 === 0);
      if (isMilestone) showMilestoneBanner(newStreak);
      playStreakHitSound(newStreak, isMilestone);
    },

    onMiss({ prevStreak = 0, bestStreak = 0 } = {}) {
      clearTimeout(lostRestoreTimer);
      if (prevStreak < 2) {
        applyTier(0);
        return;
      }

      if (streakEl) {
        streakEl.classList.remove(...TIER_CLASSES);
        streakEl.classList.add('sf-streak-pill', 'is-streak-lost');
        streakEl.textContent = `💔 ${prevStreak} → 0`;
        triggerAnim(streakEl, 'is-sf-shake');
        lostRestoreTimer = setTimeout(() => {
          streakEl.classList.remove('is-streak-lost', 'is-sf-shake');
          streakEl.textContent = '🔥 Sequência: 0';
          applyTier(0);
        }, 1400);
      }

      const bestTxt = bestStreak > 0 ? ` • Recorde: ${bestStreak}` : '';
      spawnFloatingTag(streakEl || anchorEl, `Sequência perdida (era ${prevStreak})${bestTxt}`, 'is-down', 28);
      playStreakLostSound();
    },
  };
}
