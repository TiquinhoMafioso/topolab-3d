import { LAW_CHALLENGE_GENERATORS } from './planimetryLawDrills.js';

/**
 * PlanimetryDrillGenerator — Gerador procedural de exercícios de Planimetria (Fase 02)
 * com croquis SVG em estilo caderno (caneta azul/grafite + "?" vermelho + seta do Norte N).
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const fmtBR = (n, dec = 1) => Number(n).toFixed(dec).replace('.', ',');

/** Arco horário a partir do eixo +X (0° direita, -90° Norte/cima). */
function arcCW(cx, cy, r, svgDegA, svgDegB) {
  const a1 = svgDegA * DEG, a2 = svgDegB * DEG;
  const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
  const diff = ((svgDegB - svgDegA) % 360 + 360) % 360;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${diff > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** Converte Azimute (0° = Norte, horário) para ângulo SVG (0° = direita, horário). */
const azToSvg = (az) => az - 90;

function northArrow(x, y, len = 62) {
  return `<line x1="${x}" y1="${y}" x2="${x}" y2="${y - len}" stroke="#0f172a" stroke-width="2" stroke-dasharray="5 3"/>
    <polygon points="${x},${y - len - 6} ${x - 5},${y - len + 4} ${x + 5},${y - len + 4}" fill="#0f172a"/>
    <text x="${x - 6}" y="${y - len - 10}" fill="#0f172a" font-size="16" font-weight="700">N</text>`;
}

/** 1. Lógica do 360° (Volta Completa — vértice central ou replementar). */
function genFullCircle() {
  const cx = 270, cy = 136;
  if (Math.random() < 0.55) {
    // Variação A: 3 ou 4 semirretas em torno de um vértice central
    const count = pick([3, 4]);
    const sectors = [];
    let rem = 360;
    for (let i = 0; i < count - 1; i++) {
      const maxAllow = rem - (count - 1 - i) * 48;
      const val = rndInt(52, Math.min(138, maxAllow));
      sectors.push(val);
      rem -= val;
    }
    sectors.push(rem);
    const askIdx = rndInt(0, count - 1);
    let cursor = rndInt(-110, -20);
    const parts = [];
    for (let i = 0; i < count; i++) {
      const start = cursor;
      const end = cursor + sectors[i];
      const rad = start * DEG;
      const rx = cx + 106 * Math.cos(rad), ry = cy + 106 * Math.sin(rad);
      const mid = (start + sectors[i] / 2) * DEG;
      const isQ = i === askIdx;
      const col = isQ ? '#dc2626' : '#1d4ed8';
      parts.push(`<line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#1e293b" stroke-width="2.5" stroke-linecap="round"/>`);
      parts.push(`<path d="${arcCW(cx, cy, isQ ? 48 : 38, start, end)}" fill="none" stroke="${col}" stroke-width="${isQ ? 3.4 : 2.6}"/>`);
      parts.push(`<text x="${(cx + 72 * Math.cos(mid) - 14).toFixed(1)}" y="${(cy + 72 * Math.sin(mid) + 6).toFixed(1)}" fill="${col}" font-size="${isQ ? 26 : 20}" font-weight="700">${isQ ? '?' : `${sectors[i]}°`}</text>`);
      cursor = end;
    }
    return {
      type: 'full_circle', category: 'azimuths', title: 'Volta Completa (360°)',
      prompt: 'Encontre o ângulo ? que completa a volta ao redor do vértice.', unit: '°',
      answer: sectors[askIdx], tol: 0, isDecimal: false,
      svg: `<svg viewBox="0 0 540 265" aria-label="Croqui volta completa 360 graus">${parts.join('')}<circle cx="${cx}" cy="${cy}" r="4.2" fill="#0f172a"/></svg>`,
    };
  }

  // Variação B: Replementar (arco externo)
  const inner = rndInt(48, 152);
  const outer = 360 - inner;
  const start = -25, end = start + inner;
  const r1x = cx + 110 * Math.cos(start * DEG), r1y = cy + 110 * Math.sin(start * DEG);
  const r2x = cx + 110 * Math.cos(end * DEG), r2y = cy + 110 * Math.sin(end * DEG);
  const midIn = (start + inner / 2) * DEG;
  const midOut = (end + outer / 2) * DEG;

  return {
    type: 'full_circle', category: 'azimuths', title: 'Ângulo Replementar (Arco Externo)',
    prompt: 'Encontre o valor do arco externo ? em vermelho.', unit: '°',
    answer: outer, tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui ângulo replementar">
      <line x1="${cx}" y1="${cy}" x2="${r1x.toFixed(1)}" y2="${r1y.toFixed(1)}" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${r2x.toFixed(1)}" y2="${r2y.toFixed(1)}" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <path d="${arcCW(cx, cy, 40, start, end)}" fill="none" stroke="#1d4ed8" stroke-width="3"/>
      <path d="${arcCW(cx, cy, 60, end, start + 360)}" fill="none" stroke="#dc2626" stroke-width="3.4"/>
      <text x="${(cx + 68 * Math.cos(midIn) - 10).toFixed(1)}" y="${(cy + 68 * Math.sin(midIn) + 6).toFixed(1)}" fill="#1d4ed8" font-size="22" font-weight="700">${inner}°</text>
      <text x="${(cx + 88 * Math.cos(midOut) - 8).toFixed(1)}" y="${(cy + 88 * Math.sin(midOut) + 7).toFixed(1)}" fill="#dc2626" font-size="27" font-weight="700">?</text>
      <circle cx="${cx}" cy="${cy}" r="4.2" fill="#0f172a"/>
    </svg>`,
  };
}

/** 2. Soma de Graus por Quantidade de Vértices (Sᵢ, Sₑ ou ângulo faltante). */
function genPolygonSum() {
  const variant = pick(['sum_int', 'sum_ext', 'missing_int']);
  const cx = 270, cy = 136, R = 88;

  if (variant !== 'missing_int') {
    const n = rndInt(4, 10);
    const isExt = variant === 'sum_ext';
    const ans = isExt ? (n + 2) * 180 : (n - 2) * 180;
    const pts = [];
    const labels = [];
    for (let i = 0; i < n; i++) {
      const ang = (-90 + (360 / n) * i) * DEG;
      const x = cx + R * Math.cos(ang), y = cy + R * Math.sin(ang);
      pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      const lx = cx + (R + 22) * Math.cos(ang) - 10, ly = cy + (R + 22) * Math.sin(ang) + 5;
      labels.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.6" fill="#1d4ed8"/><text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="#1e293b" font-size="16" font-weight="700">M${i}</text>`);
    }
    return {
      type: 'polygon_sum', category: 'polygons',
      title: isExt ? 'Soma dos Ângulos Externos (Sₑ)' : 'Soma dos Ângulos Internos (Sᵢ)',
      prompt: isExt
        ? `Qual a soma total dos ângulos EXTERNOS (?) desta poligonal fechada de ${n} vértices?`
        : `Qual a soma total dos ângulos INTERNOS (?) desta poligonal fechada de ${n} vértices?`,
      unit: '°', answer: ans, tol: 0, isDecimal: false,
      svg: `<svg viewBox="0 0 540 265" aria-label="Croqui poligonal de ${n} vértices">
        <polygon points="${pts.join(' ')}" fill="${isExt ? 'rgba(254,226,226,0.34)' : 'rgba(219,234,254,0.45)'}" stroke="#1e293b" stroke-width="2.6" stroke-linejoin="round"/>
        ${labels.join('')}
        <text x="${cx - 56}" y="${cy + 7}" fill="#dc2626" font-size="22" font-weight="700">${isExt ? 'Sₑ = ?' : 'Sᵢ = ?'} (${n} vért.)</text>
      </svg>`,
    };
  }

  // Variação C: Ângulo interno faltante na poligonal (4, 5 ou 6 vértices)
  const n = pick([4, 5, 6]);
  const total = (n - 2) * 180;
  const mean = Math.round(total / n);
  const angles = [];
  let acc = 0;
  for (let i = 0; i < n - 1; i++) {
    const v = mean + rndInt(-16, 16);
    angles.push(v);
    acc += v;
  }
  const missing = total - acc;
  angles.push(missing);
  const askIdx = rndInt(0, n - 1);
  const pts = [], innerLbls = [];
  for (let i = 0; i < n; i++) {
    const ang = (-90 + (360 / n) * i) * DEG;
    const x = cx + (R + 8) * Math.cos(ang), y = cy + (R + 8) * Math.sin(ang);
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
    const lx = cx + (R - 22) * Math.cos(ang) - 16, ly = cy + (R - 22) * Math.sin(ang) + 6;
    const isQ = i === askIdx;
    innerLbls.push(`<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.5" fill="#0f172a"/>
      <text x="${lx.toFixed(1)}" y="${ly.toFixed(1)}" fill="${isQ ? '#dc2626' : '#1d4ed8'}" font-size="${isQ ? 26 : 18}" font-weight="700">${isQ ? '?' : `${angles[i]}°`}</text>`);
  }

  return {
    type: 'polygon_sum', category: 'polygons', title: 'Ângulo Faltante na Poligonal',
    prompt: `Descubra o ângulo interno ? nesta poligonal fechada de ${n} vértices.`,
    unit: '°', answer: angles[askIdx], tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui ângulo faltante na poligonal">
      <polygon points="${pts.join(' ')}" fill="rgba(219,234,254,0.38)" stroke="#1e293b" stroke-width="2.6" stroke-linejoin="round"/>
      ${innerLbls.join('')}
    </svg>`,
  };
}

/** 3. Azimute e Contra-Azimute (±180°). */
function genBackAzimuth() {
  const az = rndInt(18, 342);
  const contra = az < 180 ? az + 180 : az - 180;
  const distPx = 170;
  const dirRad = azToSvg(az) * DEG;
  const xA = 270 - (distPx / 2) * Math.cos(dirRad);
  const yA = 148 - (distPx / 2) * Math.sin(dirRad);
  const xB = 270 + (distPx / 2) * Math.cos(dirRad);
  const yB = 148 + (distPx / 2) * Math.sin(dirRad);

  return {
    type: 'back_azimuth', category: 'azimuths', title: 'Azimute e Contra-Azimute',
    prompt: `Dado o Azimute de M₀ para M₁ (${az}°), encontre o Contra-Azimute ? (de M₁ para M₀).`,
    unit: '°', answer: contra, tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui azimute e contra-azimute">
      ${northArrow(xA, yA, 58)}
      ${northArrow(xB, yB, 58)}
      <line x1="${xA.toFixed(1)}" y1="${yA.toFixed(1)}" x2="${xB.toFixed(1)}" y2="${yB.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <path d="${arcCW(xA, yA, 32, -90, azToSvg(az))}" fill="none" stroke="#1d4ed8" stroke-width="3"/>
      <path d="${arcCW(xB, yB, 34, -90, azToSvg(contra))}" fill="none" stroke="#dc2626" stroke-width="3.2"/>
      <circle cx="${xA.toFixed(1)}" cy="${yA.toFixed(1)}" r="4.5" fill="#1d4ed8"/>
      <circle cx="${xB.toFixed(1)}" cy="${yB.toFixed(1)}" r="4.5" fill="#dc2626"/>
      <text x="${(xA - 28).toFixed(1)}" y="${(yA + 22).toFixed(1)}" fill="#1e293b" font-size="16" font-weight="700">M₀</text>
      <text x="${(xB + 10).toFixed(1)}" y="${(yB + 22).toFixed(1)}" fill="#1e293b" font-size="16" font-weight="700">M₁</text>
      <text x="${(xA + 16).toFixed(1)}" y="${(yA - 36).toFixed(1)}" fill="#1d4ed8" font-size="20" font-weight="700">Az = ${az}°</text>
      <text x="${(xB + 18).toFixed(1)}" y="${(yB - 36).toFixed(1)}" fill="#dc2626" font-size="24" font-weight="700">Contra = ?</text>
    </svg>`,
  };
}

/** 4. Rumo (Quadrante NE/SE/SW/NW) → Azimute (0°..360°). */
function genBearingToAzimuth() {
  const quad = pick(['NE', 'SE', 'SW', 'NW']);
  const r = rndInt(16, 74);
  const az = quad === 'NE' ? r : quad === 'SE' ? 180 - r : quad === 'SW' ? 180 + r : 360 - r;
  const cx = 270, cy = 140, len = 96;
  const svgA = azToSvg(az);
  const ex = cx + len * Math.cos(svgA * DEG), ey = cy + len * Math.sin(svgA * DEG);
  const refSvg = quad === 'NE' || quad === 'NW' ? -90 : 90;
  const rArc = quad === 'NE' || quad === 'SW' ? arcCW(cx, cy, 46, refSvg, svgA) : arcCW(cx, cy, 46, svgA, refSvg);

  return {
    type: 'bearing_az', category: 'azimuths', title: 'Rumo para Azimute',
    prompt: `Converta o rumo ${r}° ${quad} para o Azimute ? (medido do Norte no sentido horário).`,
    unit: '°', answer: az, tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui rumo e azimute nos quadrantes">
      <line x1="${cx}" y1="34" x2="${cx}" y2="246" stroke="#64748b" stroke-width="1.8" stroke-dasharray="5 4"/>
      <line x1="155" y1="${cy}" x2="385" y2="${cy}" stroke="#64748b" stroke-width="1.8" stroke-dasharray="5 4"/>
      <polygon points="${cx},26 ${cx - 5},36 ${cx + 5},36" fill="#0f172a"/>
      <text x="${cx - 6}" y="22" fill="#0f172a" font-size="17" font-weight="700">N</text>
      <text x="${cx - 5}" y="261" fill="#64748b" font-size="16" font-weight="700">S</text>
      <text x="392" y="${cy + 5}" fill="#64748b" font-size="16" font-weight="700">E</text>
      <text x="135" y="${cy + 5}" fill="#64748b" font-size="16" font-weight="700">W</text>
      <line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
      <path d="${rArc}" fill="none" stroke="#1d4ed8" stroke-width="3"/>
      <path d="${arcCW(cx, cy, 26, -90, svgA)}" fill="none" stroke="#dc2626" stroke-width="3.2"/>
      <circle cx="${cx}" cy="${cy}" r="4" fill="#0f172a"/>
      <text x="${(ex + (ex >= cx ? 10 : -82)).toFixed(1)}" y="${(ey + (ey >= cy ? 18 : -8)).toFixed(1)}" fill="#1d4ed8" font-size="20" font-weight="700">${r}° ${quad}</text>
      <text x="415" y="64" fill="#dc2626" font-size="22" font-weight="700">Az = ?</text>
    </svg>`,
  };
}

/** 5 & 6. Projeções (ΔX / ΔY) e Transporte de Coordenadas (X₁ / Y₁). */
function genCoordinates(isTransport) {
  const az = pick([rndInt(22, 72), rndInt(110, 162), rndInt(198, 250), rndInt(288, 338)]);
  const D = rndInt(2, 9) * 10;
  const askX = Math.random() < 0.5;
  const dX = D * Math.sin(az * DEG);
  const dY = D * Math.cos(az * DEG);
  const x0 = 100 + rndInt(0, 8) * 25;
  const y0 = 100 + rndInt(0, 8) * 25;
  const ans = isTransport ? (askX ? x0 + dX : y0 + dY) : (askX ? dX : dY);

  const cx = 250, cy = 148, len = 96;
  const ex = cx + len * Math.sin(az * DEG), ey = cy - len * Math.cos(az * DEG);

  return {
    type: isTransport ? 'coord_transport' : 'delta_xy',
    category: 'coords',
    title: isTransport ? 'Transporte de Coordenadas' : 'Projeções Planimétricas (ΔX e ΔY)',
    prompt: isTransport
      ? `Partindo de M₀ (${x0}, ${y0}) com Az = ${az}° e D = ${D} m, calcule a coordenada ${askX ? 'X₁' : 'Y₁'} = ? de M₁.`
      : `Para Az = ${az}° e distância D = ${D} m, calcule a projeção ${askX ? 'ΔX (Leste-Oeste)' : 'ΔY (Norte-Sul)'} = ? (atenção ao sinal!).`,
    unit: 'm', answer: Number(ans.toFixed(2)), tol: 0.1, isDecimal: true,
    svg: `<svg viewBox="0 0 540 265" aria-label="Croqui transporte de coordenadas">
      ${northArrow(cx, cy, 82)}
      <line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="#0f172a" stroke-width="3" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${cy}" stroke="${askX ? '#dc2626' : '#94a3b8'}" stroke-width="${askX ? 2.8 : 1.8}" stroke-dasharray="6 4"/>
      <line x1="${ex.toFixed(1)}" y1="${cy}" x2="${ex.toFixed(1)}" y2="${ey.toFixed(1)}" stroke="${askX ? '#94a3b8' : '#dc2626'}" stroke-width="${askX ? 1.8 : 2.8}" stroke-dasharray="6 4"/>
      <path d="${arcCW(cx, cy, 32, -90, azToSvg(az))}" fill="none" stroke="#1d4ed8" stroke-width="3"/>
      <circle cx="${cx}" cy="${cy}" r="4.5" fill="#1d4ed8"/>
      <circle cx="${ex.toFixed(1)}" cy="${ey.toFixed(1)}" r="4.5" fill="#dc2626"/>
      <text x="${cx - 108}" y="${cy + 24}" fill="#1e293b" font-size="16" font-weight="700">${isTransport ? `M₀(${x0}; ${y0})` : 'M₀'}</text>
      <text x="${(ex + (ex >= cx ? 10 : -32)).toFixed(1)}" y="${(ey + (ey >= cy ? 20 : -8)).toFixed(1)}" fill="#dc2626" font-size="18" font-weight="700">M₁</text>
      <text x="382" y="54" fill="#1d4ed8" font-size="20" font-weight="700">Az = ${az}°</text>
      <text x="382" y="82" fill="#0f172a" font-size="20" font-weight="700">D = ${D} m</text>
      <text x="382" y="114" fill="#dc2626" font-size="23" font-weight="700">${isTransport ? (askX ? 'X₁ = ?' : 'Y₁ = ?') : (askX ? 'ΔX = ?' : 'ΔY = ?')}</text>
    </svg>`,
  };
}

const GENERATORS = [
  { type: 'full_circle', category: 'azimuths', fn: genFullCircle },
  { type: 'back_azimuth', category: 'azimuths', fn: genBackAzimuth },
  { type: 'bearing_az', category: 'azimuths', fn: genBearingToAzimuth },
  { type: 'polygon_sum', category: 'polygons', fn: genPolygonSum },
  { type: 'delta_xy', category: 'coords', fn: () => genCoordinates(false) },
  { type: 'coord_transport', category: 'coords', fn: () => genCoordinates(true) },
];

let lastType = null;
let lastChallengeType = null;
let lastWasChallenge = false;
let drillCounter = 0;

export function generatePlanimetryDrill(options = {}) {
  const allowChallenge = typeof options === 'object' && options !== null ? Boolean(options.allowChallenge) : false;
  const forceType = typeof options === 'object' && options !== null ? options.forceType : null;
  const category = typeof options === 'string' ? options : (options?.category || 'all');

  let chosen = forceType ? [...GENERATORS, ...LAW_CHALLENGE_GENERATORS].find((g) => g.type === forceType) : null;
  if (chosen) {
    lastWasChallenge = chosen.category === 'challenge';
  } else if (allowChallenge && !lastWasChallenge && Math.random() < 0.24) {
    const chalPool = LAW_CHALLENGE_GENERATORS.filter((g) => g.type !== lastChallengeType);
    chosen = pick(chalPool.length ? chalPool : LAW_CHALLENGE_GENERATORS);
    lastChallengeType = chosen.type;
    lastWasChallenge = true;
  } else {
    const pool = category === 'all' ? GENERATORS : GENERATORS.filter((g) => g.category === category);
    const candidates = pool.length > 1 ? pool.filter((g) => g.type !== lastType) : pool;
    chosen = pick(candidates);
    lastWasChallenge = false;
  }

  lastType = chosen.type;
  drillCounter += 1;
  return { isChallenge: false, ...chosen.fn(), number: drillCounter };
}
