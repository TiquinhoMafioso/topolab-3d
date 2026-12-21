/**
 * AltimetryLabDraw — Desenhador SVG ao vivo para os 3 modos do TopoLab 3D de Altimetria
 * (`altimetria-lab.html`): Nivelamento Simples, Composto (2 lances) e Taqueometria (K = 100).
 * Paleta marca-texto sincronizada: Verde (#059669) e Âmbar (#d97706).
 */

const DEG = Math.PI / 180;
const C1 = { fill: 'rgba(16, 185, 129, 0.17)', stroke: '#059669', text: '#047857' };
const C2 = { fill: 'rgba(245, 158, 11, 0.19)', stroke: '#d97706', text: '#b45309' };
const fmtBR = (n, d = 2) => Number(n).toFixed(d).replace('.', ',');

function miniMira(x, topY, h, w = 16) {
  const segs = 6, sh = h / segs;
  const out = [`<rect x="${x}" y="${topY}" width="${w}" height="${h}" fill="#fffdf9" stroke="#1e293b" stroke-width="1.8"/>`];
  for (let i = 0; i < segs; i++) {
    const col = i < segs / 2 ? '#dc2626' : '#0f172a';
    const sy = topY + i * sh;
    out.push(i % 2 === 0
      ? `<rect x="${(x + w * 0.45).toFixed(1)}" y="${sy.toFixed(1)}" width="${(w * 0.55).toFixed(1)}" height="${sh.toFixed(1)}" fill="${col}"/>`
      : `<rect x="${(x + 1).toFixed(1)}" y="${sy.toFixed(1)}" width="${(w * 0.5).toFixed(1)}" height="${sh.toFixed(1)}" fill="${col}"/>`);
  }
  return out.join('');
}

function badge(x, y, text, pal, w = 112) {
  return `<g>
    <rect x="${(x - w / 2).toFixed(1)}" y="${(y - 12).toFixed(1)}" width="${w}" height="24" rx="5" fill="rgba(255,253,247,0.96)" stroke="${pal.stroke}" stroke-width="1.6"/>
    <text x="${x.toFixed(1)}" y="${(y + 4.5).toFixed(1)}" text-anchor="middle" fill="${pal.text}" font-size="14" font-weight="800">${text}</text>
  </g>`;
}

/** Modo 1 — Nivelamento Geométrico Simples (terreno inclina conforme o sinal de Δh). */
export function drawSimpleSvg({ cotaA, re, vante, deltaH, cotaB }) {
  const flat = Math.abs(deltaH) < 0.005;
  const climbing = deltaH > 0;
  const yA = flat ? 192 : climbing ? 220 : 162;
  const yB = flat ? 192 : climbing ? 162 : 220;
  const sightY = 104;
  const sign = deltaH >= 0 ? '+' : '';

  return `<svg viewBox="0 0 600 292" aria-label="Croqui ao vivo de Nivelamento Simples">
    <path d="M 44 ${yA} L 210 ${yA} C 275 ${yA}, 325 ${yB}, 390 ${yB} L 556 ${yB}" fill="none" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
    ${miniMira(106, yA - 134, 134, 16)}
    ${miniMira(478, yB - 134, 134, 16)}
    <!-- Destaques Verde (Ré) e Âmbar (Vante) -->
    <rect x="102" y="${sightY}" width="24" height="${yA - sightY}" rx="3" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2.2"/>
    <line x1="122" y1="${sightY}" x2="282" y2="${sightY}" stroke="${C1.stroke}" stroke-width="3.2" stroke-dasharray="7 4"/>
    <rect x="474" y="${sightY}" width="24" height="${yB - sightY}" rx="3" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2.2"/>
    <line x1="318" y1="${sightY}" x2="478" y2="${sightY}" stroke="${C2.stroke}" stroke-width="3.2" stroke-dasharray="7 4"/>
    <!-- Nível Óptico central + título bem acima sem colisão -->
    <rect x="282" y="${sightY - 9}" width="36" height="18" rx="3" fill="#0f766e" stroke="#0f172a" stroke-width="1.8"/>
    <line x1="300" y1="${sightY + 9}" x2="284" y2="${(yA + yB) / 2}" stroke="#1e293b" stroke-width="2.2"/>
    <line x1="300" y1="${sightY + 9}" x2="316" y2="${(yA + yB) / 2}" stroke="#1e293b" stroke-width="2.2"/>
    <line x1="300" y1="52" x2="300" y2="${sightY - 13}" stroke="#0f766e" stroke-width="1.4" stroke-dasharray="3 3" opacity="0.65"/>
    <text x="300" y="42" text-anchor="middle" fill="#0f766e" font-size="15.5" font-weight="800">Nível Óptico (Z = 90°)</text>
    ${badge(194, sightY + 26, `Ré = ${fmtBR(re)} m`, C1, 114)}
    ${badge(406, sightY + 26, `Vante = ${fmtBR(vante)} m`, C2, 128)}
    <!-- Estacas A e B -->
    <circle cx="114" cy="${yA}" r="5" fill="#1d4ed8"/>
    <circle cx="486" cy="${yB}" r="5" fill="#dc2626"/>
    <text x="114" y="${yA + 24}" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="800">Estaca A (${fmtBR(cotaA)} m)</text>
    <text x="486" y="${yB + 24}" text-anchor="middle" fill="#047857" font-size="16.5" font-weight="800">Cota B = ${fmtBR(cotaB)} m</text>
    <text x="300" y="274" text-anchor="middle" fill="#334155" font-size="16" font-weight="800">Δh = ${sign}${fmtBR(deltaH)} m  ·  AI = ${fmtBR(cotaA + re)} m</text>
  </svg>`;
}

/** Modo 2 — Nivelamento Geométrico Composto (2 lances A → PM → B). */
export function drawCompoundSvg({ cotaA, re1, va1, re2, va2, cotaPM, deltaH, cotaB }) {
  const dh1 = re1 - va1, dh2 = re2 - va2;
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const yA = 204;
  const yPM = clamp(yA - dh1 * 22, 132, 224);
  const yB = clamp(yPM - dh2 * 22, 108, 224);
  const s1 = Math.min(yA, yPM) - 52;
  const s2 = Math.min(yPM, yB) - 52;
  const sign = deltaH >= 0 ? '+' : '';

  return `<svg viewBox="0 0 600 285" aria-label="Croqui ao vivo de Nivelamento Composto">
    <path d="M 30 ${yA} L 140 ${yA} L 235 ${yPM} L 365 ${yPM} L 455 ${yB} L 570 ${yB}" fill="none" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
    ${miniMira(68, yA - 96, 96, 14)}
    ${miniMira(292, Math.min(s1, s2) - 12, yPM - (Math.min(s1, s2) - 12), 14)}
    ${miniMira(508, yB - 96, 96, 14)}
    <!-- Lance 1: Ré1 (Verde) e Vante1 (Âmbar) -->
    <rect x="64" y="${s1}" width="22" height="${yA - s1}" rx="3" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2"/>
    <line x1="82" y1="${s1}" x2="176" y2="${s1}" stroke="${C1.stroke}" stroke-width="3" stroke-dasharray="6 4"/>
    <rect x="288" y="${s1}" width="22" height="${yPM - s1}" rx="3" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2"/>
    <line x1="202" y1="${s1}" x2="292" y2="${s1}" stroke="${C2.stroke}" stroke-width="3" stroke-dasharray="6 4"/>
    <!-- Lance 2: Ré2 (Verde) e Vante2 (Âmbar) -->
    <rect x="288" y="${s2}" width="22" height="${yPM - s2}" rx="3" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2"/>
    <line x1="306" y1="${s2}" x2="394" y2="${s2}" stroke="${C1.stroke}" stroke-width="3" stroke-dasharray="6 4"/>
    <rect x="504" y="${s2}" width="22" height="${yB - s2}" rx="3" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2"/>
    <line x1="420" y1="${s2}" x2="508" y2="${s2}" stroke="${C2.stroke}" stroke-width="3" stroke-dasharray="6 4"/>
    <!-- Estações E1 e E2 -->
    <rect x="176" y="${s1 - 7}" width="26" height="14" rx="3" fill="#0f766e" stroke="#0f172a" stroke-width="1.5"/>
    <rect x="394" y="${s2 - 7}" width="26" height="14" rx="3" fill="#0f766e" stroke="#0f172a" stroke-width="1.5"/>
    <text x="189" y="${s1 - 15}" text-anchor="middle" fill="#475569" font-size="13.5" font-weight="800">E₁</text>
    <text x="407" y="${s2 - 15}" text-anchor="middle" fill="#475569" font-size="13.5" font-weight="800">E₂</text>
    ${badge(128, s1 + 24, `Ré₁=${fmtBR(re1)}`, C1, 88)}
    ${badge(246, s1 - 22, `V₁=${fmtBR(va1)}`, C2, 82)}
    ${badge(348, s2 + 24, `Ré₂=${fmtBR(re2)}`, C1, 88)}
    ${badge(464, s2 - 22, `V₂=${fmtBR(va2)}`, C2, 82)}
    <!-- Estacas -->
    <circle cx="75" cy="${yA}" r="4.5" fill="#1d4ed8"/>
    <circle cx="299" cy="${yPM}" r="4.5" fill="#64748b"/>
    <circle cx="515" cy="${yB}" r="5" fill="#047857"/>
    <text x="75" y="${yA + 22}" text-anchor="middle" fill="#1d4ed8" font-size="14.5" font-weight="800">A (${fmtBR(cotaA)} m)</text>
    <text x="299" y="${yPM + 22}" text-anchor="middle" fill="#475569" font-size="14.5" font-weight="800">PM (${fmtBR(cotaPM)} m)</text>
    <text x="515" y="${yB + 22}" text-anchor="middle" fill="#047857" font-size="15.5" font-weight="800">B = ${fmtBR(cotaB)} m</text>
    <text x="300" y="270" text-anchor="middle" fill="#334155" font-size="15" font-weight="800">Δh total = ${sign}${fmtBR(deltaH)} m</text>
  </svg>`;
}

/** Modo 3 — Taqueometria / Mira (K = 100, Z = 90° horizontal ou Z ≠ 90° inclinado). */
export function drawTacheoSvg({ fs, fm, fi, zDeg, dh }) {
  const isFlat = Math.abs(zDeg - 90) < 0.05;
  const lookingDown = zDeg > 90;
  const tX = 116, tY = isFlat ? 152 : lookingDown ? 92 : 190;
  const mX = 434, mBaseY = isFlat ? 196 : lookingDown ? 224 : 118;
  const mTopY = mBaseY - 88, mMidY = mTopY + 44;
  const ax = tX + 36 * Math.sin(zDeg * DEG);
  const ay = tY - 36 * Math.cos(zDeg * DEG);

  return `<svg viewBox="0 0 600 285" aria-label="Croqui ao vivo de Taqueometria">
    <path d="M 38 ${tY + 44} L 200 ${tY + 44} L 312 ${mBaseY} L 560 ${mBaseY}" fill="none" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
    <!-- Tripé e Teodolito -->
    <line x1="${tX}" y1="${tY}" x2="${tX - 13}" y2="${tY + 44}" stroke="#1e293b" stroke-width="2.2"/>
    <line x1="${tX}" y1="${tY}" x2="${tX + 13}" y2="${tY + 44}" stroke="#1e293b" stroke-width="2.2"/>
    <circle cx="${tX}" cy="${tY}" r="6" fill="#d97706" stroke="#0f172a" stroke-width="1.6"/>
    <!-- Zênite e setor do ângulo Z (Âmbar) -->
    <line x1="${tX}" y1="${tY}" x2="${tX}" y2="${tY - 50}" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="4 3"/>
    <text x="${tX}" y="${tY - 56}" text-anchor="middle" fill="#0f172a" font-size="13.5" font-weight="800">Zênite (0°)</text>
    <path d="M ${tX} ${tY} L ${tX} ${tY - 36} A 36 36 0 0 1 ${ax.toFixed(1)} ${ay.toFixed(1)} Z" fill="${C2.fill}" stroke="${C2.stroke}" stroke-width="2.4"/>
    ${badge(tX + 92, tY - (lookingDown ? 14 : 36), `Z = ${fmtBR(zDeg, 1)}°`, C2, 102)}
    <!-- Mira com destaque Verde (FS/FM/FI) -->
    ${miniMira(mX - 8, mTopY, 88, 16)}
    <rect x="${mX - 14}" y="${mTopY + 12}" width="28" height="64" rx="4" fill="${C1.fill}" stroke="${C1.stroke}" stroke-width="2.2"/>
    <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mMidY}" stroke="#1d4ed8" stroke-width="2.4" stroke-dasharray="6 4"/>
    <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mTopY + 16}" stroke="${C1.stroke}" stroke-width="1.5" stroke-dasharray="4 3"/>
    <line x1="${tX}" y1="${tY}" x2="${mX - 8}" y2="${mBaseY - 16}" stroke="${C1.stroke}" stroke-width="1.5" stroke-dasharray="4 3"/>
    <!-- Leituras na mira -->
    <text x="462" y="${mTopY + 20}" fill="${C1.text}" font-size="16" font-weight="800">FS = ${fmtBR(fs)} m</text>
    <text x="462" y="${mMidY + 5}" fill="#1e293b" font-size="16" font-weight="800">FM = ${fmtBR(fm)} m</text>
    <text x="462" y="${mBaseY - 10}" fill="${C1.text}" font-size="16" font-weight="800">FI = ${fmtBR(fi)} m</text>
    <!-- Cota Horizontal DH resolvida -->
    <line x1="${tX}" y1="252" x2="${mX}" y2="252" stroke="#047857" stroke-width="2.6" stroke-dasharray="7 4"/>
    <line x1="${tX}" y1="244" x2="${tX}" y2="260" stroke="#047857" stroke-width="2.2"/>
    <line x1="${mX}" y1="244" x2="${mX}" y2="260" stroke="#047857" stroke-width="2.2"/>
    <text x="275" y="244" text-anchor="middle" fill="#047857" font-size="21" font-weight="800">D<tspan dy="4" font-size="0.72em">H</tspan><tspan dy="-4"> = ${fmtBR(dh)} m</tspan></text>
  </svg>`;
}
