/**
 * ScopeView — Badges HUD translúcidos leves e atualização do indicador
 * do Visor da Luneta 3D real (alinhado ao retículo SVG).
 */

export function drawBadge(ctx, w, h, cx, cy, text, fg, border) {
  ctx.save();
  ctx.font = '600 10px "Inter", "Segoe UI", system-ui, sans-serif';
  const tw = ctx.measureText(text).width;
  const bx = Math.max(8, Math.min(w - tw - 16, cx - tw / 2 - 6));
  const by = Math.max(8, Math.min(h - 22, cy - 9));

  ctx.fillStyle = 'rgba(15, 23, 42, 0.74)';
  ctx.strokeStyle = border || fg;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(bx, by, tw + 12, 18, 5);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = fg;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, bx + 6, by + 9.5);
  ctx.restore();
}

export function updateScopeHud(scopeHudEl, scopePillEl, state, metrics) {
  if (!scopeHudEl || !scopePillEl) return;
  const aligned = Math.abs(metrics.diffRoof) <= 0.12;
  scopeHudEl.classList.toggle('is-aligned', aligned);

  if (aligned) {
    scopePillEl.textContent = 'ALVO NO TOPO';
  } else if (metrics.hTotal < state.H) {
    scopePillEl.textContent = `MIRA: ${metrics.hTotal.toFixed(1)} m`;
  } else {
    scopePillEl.textContent = `ACIMA (+${metrics.diffRoof.toFixed(1)} m)`;
  }
}
