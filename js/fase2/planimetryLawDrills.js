/**
 * PlanimetryLawDrills — Desafios de Lei dos Cossenos e Lei dos Senos (Fase 02).
 * Ambos são sorteados exclusivamente como nível Desafio (`isChallenge: true`),
 * com croquis em planta baixa no mesmo padrão SVG do `svgSketchAnimator.js`.
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

/** Ajusta um conjunto de pontos proporcionalmente para caber na caixa útil do SVG. */
function fitToBox(rawPts, box = { x0: 96, x1: 404, y0: 56, y1: 214 }) {
  const xs = rawPts.map((p) => p.x);
  const ys = rawPts.map((p) => p.y);
  const minX = Math.min(...xs), maxX = Math.max(...xs);
  const minY = Math.min(...ys), maxY = Math.max(...ys);
  const w = Math.max(1e-3, maxX - minX);
  const h = Math.max(1e-3, maxY - minY);
  const scale = Math.min((box.x1 - box.x0) / w, (box.y1 - box.y0) / h);
  const cx = (box.x0 + box.x1) / 2;
  const cy = (box.y0 + box.y1) / 2;
  const rcx = (minX + maxX) / 2;
  const rcy = (minY + maxY) / 2;
  return rawPts.map((p) => ({
    x: cx + (p.x - rcx) * scale,
    y: cy + (p.y - rcy) * scale,
  }));
}

/** Ponto deslocado pela normal externa de um segmento (afastando-se do centroide G). */
function outwardMid(p1, p2, g, dist) {
  const mx = (p1.x + p2.x) / 2;
  const my = (p1.y + p2.y) / 2;
  const dx = p2.x - p1.x;
  const dy = p2.y - p1.y;
  const len = Math.hypot(dx, dy) || 1;
  let nx = -dy / len;
  let ny = dx / len;
  if (nx * (g.x - mx) + ny * (g.y - my) > 0) {
    nx = -nx;
    ny = -ny;
  }
  return { x: mx + nx * dist, y: my + ny * dist, mx, my, nx, ny };
}

/** Desloca um rótulo de vértice para fora do centroide G. */
function outwardVertex(p, g, dist) {
  const dx = p.x - g.x;
  const dy = p.y - g.y;
  const len = Math.hypot(dx, dy) || 1;
  return { x: p.x + (dx / len) * dist, y: p.y + (dy / len) * dist };
}

/** Arco SVG do menor ângulo interno entre as semirretas V→P1 e V→P2. */
function interiorArc(v, p1, p2, r) {
  const a1 = Math.atan2(p1.y - v.y, p1.x - v.x);
  const a2 = Math.atan2(p2.y - v.y, p2.x - v.x);
  let diff = a2 - a1;
  while (diff <= -Math.PI) diff += Math.PI * 2;
  while (diff > Math.PI) diff -= Math.PI * 2;
  const sweep = diff >= 0 ? 1 : 0;
  const x1 = v.x + r * Math.cos(a1);
  const y1 = v.y + r * Math.sin(a1);
  const x2 = v.x + r * Math.cos(a2);
  const y2 = v.y + r * Math.sin(a2);
  return {
    d: `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 0 ${sweep} ${x2.toFixed(1)} ${y2.toFixed(1)}`,
    midAngle: a1 + diff / 2,
  };
}

/** Desenho minimalista de obstáculo (lago ou muro) cruzando o trecho A–B. */
function drawObstacle(pA, pB, g, kind) {
  const m = outwardMid(pA, pB, g, 0);
  const angleDeg = (Math.atan2(pB.y - pA.y, pB.x - pA.x) * 180) / Math.PI;
  if (kind === 'wall') {
    const ux = m.nx, uy = m.ny;
    const tx = -uy, ty = ux;
    const x1 = m.mx - ux * 20, y1 = m.my - uy * 20;
    const x2 = m.mx + ux * 20, y2 = m.my + uy * 20;
    const w = 5;
    const poly = [
      `${(x1 - tx * w).toFixed(1)},${(y1 - ty * w).toFixed(1)}`,
      `${(x2 - tx * w).toFixed(1)},${(y2 - ty * w).toFixed(1)}`,
      `${(x2 + tx * w).toFixed(1)},${(y2 + ty * w).toFixed(1)}`,
      `${(x1 + tx * w).toFixed(1)},${(y1 + ty * w).toFixed(1)}`,
    ].join(' ');
    return `<polygon points="${poly}" fill="rgba(203,213,225,0.85)" stroke="#475569" stroke-width="1.8" stroke-linejoin="round"/>
      <line x1="${(x1 - tx * 2).toFixed(1)}" y1="${(y1 - ty * 2).toFixed(1)}" x2="${(x2 + tx * 2).toFixed(1)}" y2="${(y2 + ty * 2).toFixed(1)}" stroke="#64748b" stroke-width="1.2"/>
      <text x="${(m.mx - ux * 31).toFixed(1)}" y="${(m.my - uy * 31).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#64748b" font-size="13" font-weight="700">muro</text>`;
  }

  // Lago / poça orgânica cruzando o trecho A–B
  const cx = m.mx, cy = m.my;
  return `<g transform="translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${angleDeg.toFixed(1)})">
      <path d="M -22,-3 C -18,-15 8,-18 22,-6 C 28,3 17,16 -4,14 C -20,13 -26,7 -22,-3 Z" fill="rgba(147,197,253,0.42)" stroke="#3b82f6" stroke-width="1.8"/>
      <path d="M -11,-2 Q -4,-6 3,-2 T 14,-2" fill="none" stroke="#2563eb" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M -8,5 Q 0,2 8,5" fill="none" stroke="#2563eb" stroke-width="1.2" stroke-linecap="round"/>
    </g>
    <text x="${(cx - m.nx * 26).toFixed(1)}" y="${(cy - m.ny * 26).toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#2563eb" font-size="13" font-weight="700">lago</text>`;
}

/** Desafio A — Lei dos Cossenos (Obstáculo no Terreno / Irradiação a partir de M₀). */
export function genLawOfCosines() {
  const a = rndInt(20, 65);
  const b = rndInt(20, 65);
  // Evita proximidade de 90° para garantir aplicação genuína da Lei dos Cossenos
  const theta = Math.random() < 0.5 ? rndInt(35, 82) : rndInt(98, 135);
  const distAB = Math.sqrt(a * a + b * b - 2 * a * b * Math.cos(theta * DEG));
  const obstacle = pick(['lake', 'wall']);

  const tilt = rndInt(-10, 10);
  const angA = (-90 - theta / 2 + tilt) * DEG;
  const angB = (-90 + theta / 2 + tilt) * DEG;
  const raw = [
    { x: 0, y: 0 },
    { x: a * Math.cos(angA), y: a * Math.sin(angA) },
    { x: b * Math.cos(angB), y: b * Math.sin(angB) },
  ];
  const [M0, A, B] = fitToBox(raw, { x0: 108, x1: 396, y0: 66, y1: 214 });
  const G = { x: (M0.x + A.x + B.x) / 3, y: (M0.y + A.y + B.y) / 3 };

  const arcM0 = interiorArc(M0, A, B, 32);
  const lblTheta = {
    x: M0.x + 54 * Math.cos(arcM0.midAngle),
    y: M0.y + 54 * Math.sin(arcM0.midAngle),
  };
  const lblA = outwardMid(M0, A, G, 26);
  const lblB = outwardMid(M0, B, G, 26);
  const lblQ = outwardMid(A, B, G, 28);
  const vM0 = outwardVertex(M0, G, 20);
  const vA = outwardVertex(A, G, 18);
  const vB = outwardVertex(B, G, 18);

  return {
    type: 'law_cosines',
    category: 'challenge',
    isChallenge: true,
    title: 'Lei dos Cossenos (Obstáculo)',
    prompt: `A partir do marco M₀, mediram-se ${a} m até A, ${b} m até B e ângulo ${theta}°. Calcule a distância ? entre A e B.`,
    unit: 'm',
    answer: Number(distAB.toFixed(2)),
    tol: 0.1,
    isDecimal: true,
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui desafio Lei dos Cossenos com obstáculo">
      ${drawObstacle(A, B, G, obstacle)}
      <line x1="${M0.x.toFixed(1)}" y1="${M0.y.toFixed(1)}" x2="${A.x.toFixed(1)}" y2="${A.y.toFixed(1)}" stroke="#1e293b" stroke-width="2.7" stroke-linecap="round"/>
      <line x1="${M0.x.toFixed(1)}" y1="${M0.y.toFixed(1)}" x2="${B.x.toFixed(1)}" y2="${B.y.toFixed(1)}" stroke="#1e293b" stroke-width="2.7" stroke-linecap="round"/>
      <line x1="${A.x.toFixed(1)}" y1="${A.y.toFixed(1)}" x2="${B.x.toFixed(1)}" y2="${B.y.toFixed(1)}" stroke="#dc2626" stroke-width="2.9" stroke-dasharray="7 5" stroke-linecap="round"/>
      <path d="${arcM0.d}" fill="none" stroke="#1d4ed8" stroke-width="2.9"/>
      <circle cx="${M0.x.toFixed(1)}" cy="${M0.y.toFixed(1)}" r="4.5" fill="#1d4ed8"/>
      <circle cx="${A.x.toFixed(1)}" cy="${A.y.toFixed(1)}" r="4.2" fill="#0f172a"/>
      <circle cx="${B.x.toFixed(1)}" cy="${B.y.toFixed(1)}" r="4.2" fill="#0f172a"/>
      <text x="${vM0.x.toFixed(1)}" y="${vM0.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="16" font-weight="700">M₀</text>
      <text x="${vA.x.toFixed(1)}" y="${vA.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="16" font-weight="700">A</text>
      <text x="${vB.x.toFixed(1)}" y="${vB.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="16" font-weight="700">B</text>
      <text x="${lblA.x.toFixed(1)}" y="${lblA.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#1d4ed8" font-size="19" font-weight="700">${a} m</text>
      <text x="${lblB.x.toFixed(1)}" y="${lblB.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#1d4ed8" font-size="19" font-weight="700">${b} m</text>
      <text x="${lblTheta.x.toFixed(1)}" y="${lblTheta.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#1d4ed8" font-size="19" font-weight="700">${theta}°</text>
      <text x="${lblQ.x.toFixed(1)}" y="${lblQ.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#dc2626" font-size="25" font-weight="700">?</text>
    </svg>`,
  };
}

/** Desafio B — Lei dos Senos (Ponto Inacessível com 2 Passos: C = 180° − A − B). */
export function genLawOfSines() {
  const baseC = rndInt(25, 70);
  let angA = 50;
  let angB = 60;
  for (let tries = 0; tries < 40; tries++) {
    const candA = rndInt(32, 74);
    const candB = rndInt(32, 74);
    const sum = candA + candB;
    if (sum >= 70 && sum <= 145 && sum !== 90) {
      angA = candA;
      angB = candB;
      break;
    }
  }
  const angC = 180 - (angA + angB);
  const sideA = (baseC * Math.sin(angA * DEG)) / Math.sin(angC * DEG); // lado B–C (oposto a A)
  const sideB = (baseC * Math.sin(angB * DEG)) / Math.sin(angC * DEG); // lado A–C (oposto a B)
  const askBC = Math.random() < 0.5;
  const ans = askBC ? sideA : sideB;

  const raw = [
    { x: 0, y: 0 },
    { x: baseC, y: 0 },
    { x: sideB * Math.cos(angA * DEG), y: -sideB * Math.sin(angA * DEG) },
  ];
  const [A, B, C] = fitToBox(raw, { x0: 102, x1: 400, y0: 56, y1: 214 });
  const G = { x: (A.x + B.x + C.x) / 3, y: (A.y + B.y + C.y) / 3 };

  const arcA = interiorArc(A, B, C, 30);
  const arcB = interiorArc(B, A, C, 30);
  const lblAngA = { x: A.x + 52 * Math.cos(arcA.midAngle), y: A.y + 52 * Math.sin(arcA.midAngle) };
  const lblAngB = { x: B.x + 52 * Math.cos(arcB.midAngle), y: B.y + 52 * Math.sin(arcB.midAngle) };

  const lblBase = outwardMid(A, B, G, 24);
  const lblQ = askBC ? outwardMid(B, C, G, 26) : outwardMid(A, C, G, 26);
  const vA = outwardVertex(A, G, 18);
  const vB = outwardVertex(B, G, 18);
  const vC = outwardVertex(C, G, 18);

  // Traço ondulado discreto separando a margem (base A–B) do ponto inacessível C
  const riverY = C.y + (A.y - C.y) * 0.42;
  const rx0 = Math.max(54, Math.min(A.x, C.x) - 34);
  const rx1 = Math.min(448, Math.max(B.x, C.x) + 34);
  const seg = (rx1 - rx0) / 4;
  const wavePath = (dy) =>
    `M ${rx0.toFixed(1)} ${(riverY + dy).toFixed(1)} ` +
    `Q ${(rx0 + seg * 0.5).toFixed(1)} ${(riverY + dy - 7).toFixed(1)} ${(rx0 + seg).toFixed(1)} ${(riverY + dy).toFixed(1)} ` +
    `T ${(rx0 + seg * 2).toFixed(1)} ${(riverY + dy).toFixed(1)} ` +
    `T ${(rx0 + seg * 3).toFixed(1)} ${(riverY + dy).toFixed(1)} ` +
    `T ${rx1.toFixed(1)} ${(riverY + dy).toFixed(1)}`;

  const targetName = askBC ? 'B–C' : 'A–C';

  return {
    type: 'law_sines',
    category: 'challenge',
    isChallenge: true,
    title: 'Lei dos Senos (Ponto Inacessível)',
    prompt: `Com base A–B = ${baseC} m e ângulos A = ${angA}° e B = ${angB}°, calcule a distância inacessível ${targetName} = ?.`,
    unit: 'm',
    answer: Number(ans.toFixed(2)),
    tol: 0.1,
    isDecimal: true,
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui desafio Lei dos Senos ponto inacessível">
      <path d="${wavePath(-5)}" fill="none" stroke="#93c5fd" stroke-width="8" stroke-linecap="round" opacity="0.4"/>
      <path d="${wavePath(-9)}" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="5 3"/>
      <path d="${wavePath(1)}" fill="none" stroke="#64748b" stroke-width="1.5" stroke-dasharray="5 3"/>
      <text x="${(rx0 + 6).toFixed(1)}" y="${(riverY - 17).toFixed(1)}" fill="#64748b" font-size="12.5" font-weight="700">margem</text>
      <line x1="${A.x.toFixed(1)}" y1="${A.y.toFixed(1)}" x2="${B.x.toFixed(1)}" y2="${B.y.toFixed(1)}" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${A.x.toFixed(1)}" y1="${A.y.toFixed(1)}" x2="${C.x.toFixed(1)}" y2="${C.y.toFixed(1)}" stroke="${askBC ? '#475569' : '#dc2626'}" stroke-width="${askBC ? 2.2 : 3.0}" ${askBC ? '' : 'stroke-dasharray="7 5"'} stroke-linecap="round"/>
      <line x1="${B.x.toFixed(1)}" y1="${B.y.toFixed(1)}" x2="${C.x.toFixed(1)}" y2="${C.y.toFixed(1)}" stroke="${askBC ? '#dc2626' : '#475569'}" stroke-width="${askBC ? 3.0 : 2.2}" ${askBC ? 'stroke-dasharray="7 5"' : ''} stroke-linecap="round"/>
      <path d="${arcA.d}" fill="none" stroke="#1d4ed8" stroke-width="2.8"/>
      <path d="${arcB.d}" fill="none" stroke="#1d4ed8" stroke-width="2.8"/>
      <circle cx="${A.x.toFixed(1)}" cy="${A.y.toFixed(1)}" r="4.3" fill="#1d4ed8"/>
      <circle cx="${B.x.toFixed(1)}" cy="${B.y.toFixed(1)}" r="4.3" fill="#1d4ed8"/>
      <circle cx="${C.x.toFixed(1)}" cy="${C.y.toFixed(1)}" r="4.5" fill="#dc2626"/>
      <text x="${vA.x.toFixed(1)}" y="${vA.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="16" font-weight="700">A</text>
      <text x="${vB.x.toFixed(1)}" y="${vB.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#0f172a" font-size="16" font-weight="700">B</text>
      <text x="${vC.x.toFixed(1)}" y="${vC.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#dc2626" font-size="16" font-weight="700">C</text>
      <text x="${lblBase.x.toFixed(1)}" y="${lblBase.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#1d4ed8" font-size="19" font-weight="700">${baseC} m</text>
      <text x="${lblAngA.x.toFixed(1)}" y="${lblAngA.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#1d4ed8" font-size="18" font-weight="700">${angA}°</text>
      <text x="${lblAngB.x.toFixed(1)}" y="${lblAngB.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#1d4ed8" font-size="18" font-weight="700">${angB}°</text>
      <text x="${lblQ.x.toFixed(1)}" y="${lblQ.y.toFixed(1)}" text-anchor="middle" dominant-baseline="middle" fill="#dc2626" font-size="25" font-weight="700">?</text>
    </svg>`,
  };
}

export const LAW_CHALLENGE_GENERATORS = [
  { type: 'law_cosines', category: 'challenge', fn: genLawOfCosines },
  { type: 'law_sines', category: 'challenge', fn: genLawOfSines },
];
