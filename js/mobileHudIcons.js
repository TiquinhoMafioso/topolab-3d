/**
 * MobileHudIcons — Biblioteca de ícones SVG técnicos limpos (`stroke="currentColor"`)
 * para o HUD mobile estilo MOBA das Práticas de Campo 3D (Fases 01 e 02).
 */

const svg = (inner, size = 22) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`;

export const MOBILE_ICONS = {
  // Interagir / Medir (mira de ação / mão técnica)
  interact: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3"/><circle cx="12" cy="12" r="9" stroke-dasharray="3 3"/>', 26),

  // Trena / Mira Falante (régua graduada)
  tape: svg('<rect x="8" y="3" width="8" height="18" rx="1.5"/><path d="M8 7h4M8 11h3M8 15h4M8 18h3"/>', 21),

  // Luneta (retículo óptico)
  scope: svg('<circle cx="12" cy="12" r="9"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/><circle cx="12" cy="12" r="2.5"/>', 21),

  // Teodolito / Tripé (Estação)
  tripod: svg('<rect x="8" y="4" width="8" height="5" rx="1.2"/><path d="M12 9v4M12 13L6 21M12 13v8M12 13l6 8"/>', 21),

  // Caderneta de Campo
  notebook: svg('<rect x="6" y="3" width="13" height="18" rx="2"/><path d="M4 7h3M4 12h3M4 17h3M10 8h6M10 12h6M10 16h4"/>', 19),

  // Croqui 3D / Ajuda
  sketch: svg('<path d="M12 3l8 4.5v9L12 21l-8-4.5v-9L12 3z"/><path d="M12 12l8-4.5M12 12v9M12 12L4 7.5"/>', 19),

  // Reset Câmera
  resetCam: svg('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>', 18),

  // Pular degrau
  jump: svg('<path d="M12 19V5"/><path d="M6 11l6-6 6 6"/>', 18),

  // Confirmar / Anotar leitura
  check: svg('<polyline points="20 6 9 17 4 12"/>', 22),

  // Sair da Luneta
  close: svg('<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>', 21),

  // Celular girando (aviso de orientação horizontal)
  rotatePhone: svg('<rect x="7" y="2" width="10" height="16" rx="2"/><line x1="11" y1="15" x2="13" y2="15"/><path d="M19 10a7 7 0 0 1-7 11"/><polyline points="15 21 12 21 12 18"/>', 52),

  // Setas do D-pad de ajuste fino da luneta
  arrowUp: svg('<polyline points="18 15 12 9 6 15"/>', 18),
  arrowDown: svg('<polyline points="6 9 12 15 18 9"/>', 18),
  arrowLeft: svg('<polyline points="15 18 9 12 15 6"/>', 18),
  arrowRight: svg('<polyline points="9 18 15 12 9 6"/>', 18),
};
