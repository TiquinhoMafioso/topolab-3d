import { genGmsToDec, genDecToGms, genUnitConversion, genZenithGmsChallenge } from './trigConversionDrills.js';

/**
 * TrigDrillGenerator — Gerador procedural de exercícios de Geometria, Trigonometria
 * e Conversões (GMS/unidades) com croquis SVG em estilo caderno ("?" vermelho).
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const fmtBR = (n, dec = 1) => Number(n).toFixed(dec).replace('.', ',');

function arcPath(cx, cy, r, degA, degB) {
  const a1 = degA * DEG, a2 = degB * DEG;
  const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
  const diff = ((degB - degA) % 360 + 360) % 360;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${diff > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function genComplementary() {
  const a = rndInt(15, 75);
  const b = 90 - a;
  const askUpper = Math.random() < 0.5;
  const cx = 195, cy = 220, len = 175;
  const rx = cx + len * Math.cos(-a * DEG), ry = cy + len * Math.sin(-a * DEG);
  const lblLow = askUpper ? `${a}°` : '?';
  const lblUp = askUpper ? '?' : `${b}°`;
  const colLow = askUpper ? '#1d4ed8' : '#dc2626';
  const colUp = askUpper ? '#dc2626' : '#1d4ed8';
  const lx1 = cx + 82 * Math.cos((-a / 2) * DEG), ly1 = cy + 82 * Math.sin((-a / 2) * DEG) + 6;
  const lx2 = cx + 76 * Math.cos((-90 + b / 2) * DEG) + 4, ly2 = cy + 76 * Math.sin((-90 + b / 2) * DEG);

  return {
    type: 'comp', category: 'angles', title: 'Ângulos Complementares',
    prompt: 'Encontre o valor do ângulo ? no croqui abaixo.', unit: '°',
    answer: askUpper ? b : a, tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 260" aria-label="Croqui ângulos complementares">
      <line x1="${cx}" y1="${cy}" x2="${cx + 200}" y2="${cy}" stroke="#1e293b" stroke-width="2.7" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${cx}" y2="42" stroke="#1e293b" stroke-width="2.7" stroke-linecap="round"/>
      <path d="M ${cx} ${cy - 22} L ${cx + 22} ${cy - 22} L ${cx + 22} ${cy}" fill="none" stroke="#475569" stroke-width="2"/>
      <circle cx="${cx + 11}" cy="${cy - 11}" r="2.2" fill="#475569"/>
      <line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <path d="${arcPath(cx, cy, 56, -a, 0)}" fill="none" stroke="${colLow}" stroke-width="3.2"/>
      <path d="${arcPath(cx, cy, 46, -90, -a)}" fill="none" stroke="${colUp}" stroke-width="3.2"/>
      <text x="${lx1.toFixed(1)}" y="${ly1.toFixed(1)}" fill="${colLow}" font-size="${askUpper ? 23 : 27}" font-weight="700">${lblLow}</text>
      <text x="${lx2.toFixed(1)}" y="${ly2.toFixed(1)}" fill="${colUp}" font-size="${askUpper ? 27 : 23}" font-weight="700">${lblUp}</text>
    </svg>`,
  };
}

function genSupplementary() {
  const a = rndInt(25, 155);
  const b = 180 - a;
  const askLeft = Math.random() < 0.5;
  const cx = 270, cy = 200, len = 152;
  const rx = cx + len * Math.cos(-a * DEG), ry = cy + len * Math.sin(-a * DEG);
  const colR = askLeft ? '#1d4ed8' : '#dc2626';
  const colL = askLeft ? '#dc2626' : '#1d4ed8';
  const lxR = cx + 78 * Math.cos((-a / 2) * DEG) - 8, lyR = cy + 78 * Math.sin((-a / 2) * DEG) + 4;
  const lxL = cx + 78 * Math.cos((-180 + b / 2) * DEG) - 14, lyL = cy + 78 * Math.sin((-180 + b / 2) * DEG) + 4;

  return {
    type: 'supp', category: 'angles', title: 'Ângulos Suplementares',
    prompt: 'Encontre o valor do ângulo ? sobre a linha reta.', unit: '°',
    answer: askLeft ? b : a, tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 260" aria-label="Croqui ângulos suplementares">
      <line x1="65" y1="${cy}" x2="475" y2="${cy}" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="4.2" fill="#0f172a"/>
      <path d="${arcPath(cx, cy, 52, -a, 0)}" fill="none" stroke="${colR}" stroke-width="3.2"/>
      <path d="${arcPath(cx, cy, 46, -180, -a)}" fill="none" stroke="${colL}" stroke-width="3.2"/>
      <text x="${lxR.toFixed(1)}" y="${lyR.toFixed(1)}" fill="${colR}" font-size="${askLeft ? 23 : 27}" font-weight="700">${askLeft ? `${a}°` : '?'}</text>
      <text x="${lxL.toFixed(1)}" y="${lyL.toFixed(1)}" fill="${colL}" font-size="${askLeft ? 27 : 23}" font-weight="700">${askLeft ? '?' : `${b}°`}</text>
    </svg>`,
  };
}

function genParallel() {
  const t = rndInt(28, 70);
  const variant = pick(['alt_int', 'opv', 'colat']);
  const ans = variant === 'colat' ? 180 - t : t;
  const y1 = 80, y2 = 200, midX = 270, midY = (y1 + y2) / 2;
  const dx = (midY - y1) / Math.tan(t * DEG);
  const p1x = midX + dx, p2x = midX - dx, ext = 48;
  const tx1 = p1x + ext * Math.cos(-t * DEG), ty1 = y1 + ext * Math.sin(-t * DEG);
  const tx2 = p2x - ext * Math.cos(-t * DEG), ty2 = y2 - ext * Math.sin(-t * DEG);

  let qArc = '', qText = '';
  if (variant === 'alt_int') {
    qArc = `<path d="${arcPath(p2x, y2, 38, -t, 0)}" fill="none" stroke="#dc2626" stroke-width="3.4"/>`;
    qText = `<text x="${(p2x + 44).toFixed(1)}" y="${y2 - 12}" fill="#dc2626" font-size="27" font-weight="700">?</text>`;
  } else if (variant === 'opv') {
    qArc = `<path d="${arcPath(p1x, y1, 36, -t, 0)}" fill="none" stroke="#dc2626" stroke-width="3.4"/>`;
    qText = `<text x="${(p1x + 42).toFixed(1)}" y="${y1 - 10}" fill="#dc2626" font-size="27" font-weight="700">?</text>`;
  } else {
    qArc = `<path d="${arcPath(p2x, y2, 34, -180, -t)}" fill="none" stroke="#dc2626" stroke-width="3.4"/>`;
    qText = `<text x="${(p2x - 46).toFixed(1)}" y="${y2 - 22}" fill="#dc2626" font-size="27" font-weight="700">?</text>`;
  }

  return {
    type: 'parallel', category: 'angles', title: 'Retas Paralelas e Transversal',
    prompt: 'As retas r e s são paralelas (r // s). Encontre o valor de ?.', unit: '°',
    answer: ans, tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 260" aria-label="Croqui retas paralelas cortadas por transversal">
      <line x1="55" y1="${y1}" x2="485" y2="${y1}" stroke="#334155" stroke-width="2.5"/>
      <line x1="55" y1="${y2}" x2="485" y2="${y2}" stroke="#334155" stroke-width="2.5"/>
      <text x="60" y="${y1 - 10}" fill="#475569" font-size="18" font-weight="700">r</text>
      <text x="60" y="${y2 + 22}" fill="#475569" font-size="18" font-weight="700">s  (r // s)</text>
      <line x1="${tx1.toFixed(1)}" y1="${ty1.toFixed(1)}" x2="${tx2.toFixed(1)}" y2="${ty2.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <path d="${arcPath(p1x, y1, 38, 180 - t, 180)}" fill="none" stroke="#1d4ed8" stroke-width="3.2"/>
      <text x="${(p1x - 74).toFixed(1)}" y="${y1 + 26}" fill="#1d4ed8" font-size="22" font-weight="700">${t}°</text>
      ${qArc}${qText}
      <circle cx="${p1x.toFixed(1)}" cy="${y1}" r="3.6" fill="#0f172a"/>
      <circle cx="${p2x.toFixed(1)}" cy="${y2}" r="3.6" fill="#0f172a"/>
    </svg>`,
  };
}

function genTriangleSum() {
  const isRight = Math.random() < 0.5;
  if (isRight) {
    const a = rndInt(20, 68);
    const b = 90 - a;
    const askTop = Math.random() < 0.5;
    const xA = 135, yA = 218, xC = 395, yC = 218, xB = 395, yB = 54;
    return {
      type: 'tri_sum', category: 'polygons', title: 'Soma Interna do Triângulo',
      prompt: 'Encontre o ângulo interno ? no triângulo retângulo abaixo.', unit: '°',
      answer: askTop ? b : a, tol: 0, isDecimal: false,
      svg: `<svg viewBox="0 0 540 260" aria-label="Croqui soma interna do triângulo retângulo">
        <polygon points="${xA},${yA} ${xC},${yC} ${xB},${yB}" fill="rgba(219,234,254,0.38)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>
        <path d="M ${xC - 20} ${yC} L ${xC - 20} ${yC - 20} L ${xC} ${yC - 20}" fill="none" stroke="#334155" stroke-width="2"/>
        <circle cx="${xC - 10}" cy="${yC - 10}" r="2.2" fill="#334155"/>
        <path d="${arcPath(xA, yA, 42, -32, 0)}" fill="none" stroke="${askTop ? '#1d4ed8' : '#dc2626'}" stroke-width="3.2"/>
        <path d="${arcPath(xB, yB, 38, 90, 148)}" fill="none" stroke="${askTop ? '#dc2626' : '#1d4ed8'}" stroke-width="3.2"/>
        <text x="${xA + 50}" y="${yA - 10}" fill="${askTop ? '#1d4ed8' : '#dc2626'}" font-size="${askTop ? 22 : 27}" font-weight="700">${askTop ? `${a}°` : '?'}</text>
        <text x="${xB - 48}" y="${yB + 64}" fill="${askTop ? '#dc2626' : '#1d4ed8'}" font-size="${askTop ? 27 : 22}" font-weight="700">${askTop ? '?' : `${b}°`}</text>
      </svg>`,
    };
  }

  const a = rndInt(32, 78);
  const b = rndInt(32, Math.min(78, 150 - a));
  const c = 180 - a - b;
  const askIdx = rndInt(0, 2);
  const vals = [a, b, c];
  const x1 = 115, y1 = 216, x2 = 425, y2 = 216, x3 = rndInt(205, 335), y3 = 52;
  const lbl = (i) => (i === askIdx ? '?' : `${vals[i]}°`);
  const col = (i) => (i === askIdx ? '#dc2626' : '#1d4ed8');
  const sz = (i) => (i === askIdx ? 27 : 22);

  return {
    type: 'tri_sum', category: 'polygons', title: 'Soma Interna do Triângulo',
    prompt: 'Encontre o ângulo interno ? no triângulo abaixo.', unit: '°',
    answer: vals[askIdx], tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 260" aria-label="Croqui soma interna de triângulo qualquer">
      <polygon points="${x1},${y1} ${x2},${y2} ${x3},${y3}" fill="rgba(254,243,199,0.42)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>
      <text x="${x1 + 32}" y="${y1 - 12}" fill="${col(0)}" font-size="${sz(0)}" font-weight="700">${lbl(0)}</text>
      <text x="${x2 - 64}" y="${y2 - 12}" fill="${col(1)}" font-size="${sz(1)}" font-weight="700">${lbl(1)}</text>
      <text x="${x3 - 14}" y="${y3 + 42}" fill="${col(2)}" font-size="${sz(2)}" font-weight="700">${lbl(2)}</text>
    </svg>`,
  };
}

function genQuadSum() {
  const hasRight = Math.random() < 0.45;
  let a, b, c, d;
  if (hasRight) {
    a = 90; b = 90; c = rndInt(58, 128); d = 360 - a - b - c;
  } else {
    a = rndInt(68, 112); b = rndInt(70, 115); c = rndInt(65, 112); d = 360 - a - b - c;
  }
  const askIdx = hasRight ? pick([2, 3]) : rndInt(0, 3);
  const vals = [a, b, c, d];
  const p = hasRight
    ? [[135, 212], [135, 64], [340, 64], [405, 212]]
    : [[125, 210], [160, 62], [385, 76], [415, 216]];
  const pos = [
    [p[0][0] + 22, p[0][1] - 12],
    [p[1][0] + 22, p[1][1] + 28],
    [p[2][0] - 58, p[2][1] + 30],
    [p[3][0] - 62, p[3][1] - 12],
  ];
  const rightMarks = hasRight
    ? `<path d="M 135 194 L 153 194 L 153 212 M 135 82 L 153 82 L 153 64" fill="none" stroke="#475569" stroke-width="2"/>`
    : '';

  return {
    type: 'quad_sum', category: 'polygons', title: 'Soma Interna do Quadrilátero',
    prompt: 'Encontre o ângulo interno ? no quadrilátero abaixo.', unit: '°',
    answer: vals[askIdx], tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 260" aria-label="Croqui soma interna do quadrilátero">
      <polygon points="${p.map((pt) => pt.join(',')).join(' ')}" fill="rgba(224,231,255,0.45)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>
      ${rightMarks}
      ${vals.map((v, i) => {
        if (hasRight && i < 2) return '';
        const isQ = i === askIdx;
        return `<text x="${pos[i][0]}" y="${pos[i][1]}" fill="${isQ ? '#dc2626' : '#1d4ed8'}" font-size="${isQ ? 27 : 22}" font-weight="700">${isQ ? '?' : `${v}°`}</text>`;
      }).join('')}
    </svg>`,
  };
}

function genPythagoras() {
  const useClean = Math.random() < 0.6;
  let b, c, a;
  if (useClean) {
    [b, c, a] = pick([[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20], [15, 20, 25]]);
  } else {
    b = rndInt(5, 18); c = rndInt(6, 24); a = Number(Math.hypot(b, c).toFixed(2));
  }
  const ask = pick(['hyp', 'b', 'c']);
  const xA = 135, yA = 212, xC = 385, yC = 212, xB = 385, yB = 54;
  const txtC = ask === 'c' ? '?' : `${c} m`;
  const txtB = ask === 'b' ? '?' : `${b} m`;
  const txtA = ask === 'hyp' ? '?' : `${Number.isInteger(a) ? a : fmtBR(a, 1)} m`;
  const answer = ask === 'hyp' ? a : ask === 'b' ? b : c;

  return {
    type: 'pythagoras', category: 'pyth_trig', title: 'Teorema de Pitágoras',
    prompt: 'Encontre o comprimento do lado ? (em metros).', unit: 'm',
    answer, tol: Number.isInteger(answer) ? 0.05 : 0.1, isDecimal: !Number.isInteger(answer),
    svg: `<svg viewBox="0 0 540 260" aria-label="Croqui Teorema de Pitágoras">
      <polygon points="${xA},${yA} ${xC},${yC} ${xB},${yB}" fill="rgba(209,250,229,0.42)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M ${xC - 18} ${yC} L ${xC - 18} ${yC - 18} L ${xC} ${yC - 18}" fill="none" stroke="#334155" stroke-width="2"/>
      <circle cx="${xC - 9}" cy="${yC - 9}" r="2" fill="#334155"/>
      <text x="${(xA + xC) / 2 - 22}" y="${yC + 28}" fill="${ask === 'c' ? '#dc2626' : '#1d4ed8'}" font-size="${ask === 'c' ? 27 : 22}" font-weight="700">${txtC}</text>
      <text x="${xC + 14}" y="${(yC + yB) / 2 + 8}" fill="${ask === 'b' ? '#dc2626' : '#1d4ed8'}" font-size="${ask === 'b' ? 27 : 22}" font-weight="700">${txtB}</text>
      <text x="${(xA + xB) / 2 - 64}" y="${(yA + yB) / 2 - 12}" fill="${ask === 'hyp' ? '#dc2626' : '#047857'}" font-size="${ask === 'hyp' ? 27 : 22}" font-weight="700">${txtA}</text>
    </svg>`,
  };
}

function genTrigRatio() {
  const alpha = rndInt(20, 68);
  const rad = alpha * DEG;
  const mode = pick(['co_from_ca', 'ca_from_co', 'co_from_h', 'ca_from_h', 'h_from_co', 'h_from_ca']);
  const knownVal = rndInt(10, 46);
  let lblCA = '', lblCO = '', lblH = '', ans = 0;

  if (mode === 'co_from_ca') { lblCA = `${knownVal} m`; lblCO = '?'; ans = knownVal * Math.tan(rad); }
  else if (mode === 'ca_from_co') { lblCO = `${knownVal} m`; lblCA = '?'; ans = knownVal / Math.tan(rad); }
  else if (mode === 'co_from_h') { lblH = `${knownVal} m`; lblCO = '?'; ans = knownVal * Math.sin(rad); }
  else if (mode === 'ca_from_h') { lblH = `${knownVal} m`; lblCA = '?'; ans = knownVal * Math.cos(rad); }
  else if (mode === 'h_from_co') { lblCO = `${knownVal} m`; lblH = '?'; ans = knownVal / Math.sin(rad); }
  else { lblCA = `${knownVal} m`; lblH = '?'; ans = knownVal / Math.cos(rad); }

  const xA = 135, yA = 212, xC = 385, yC = 212, xB = 385, yB = 56;
  const col = (s) => (s === '?' ? '#dc2626' : '#1d4ed8');
  const sz = (s) => (s === '?' ? 27 : 22);

  return {
    type: 'trig', category: 'pyth_trig', title: 'Razões Trigonométricas',
    prompt: 'Encontre o comprimento do lado ? usando trigonometria (calculadora em DEG).', unit: 'm',
    answer: Number(ans.toFixed(2)), tol: 0.1, isDecimal: true,
    svg: `<svg viewBox="0 0 540 260" aria-label="Croqui razões trigonométricas">
      <polygon points="${xA},${yA} ${xC},${yC} ${xB},${yB}" fill="rgba(219,234,254,0.42)" stroke="#1e293b" stroke-width="2.8" stroke-linejoin="round"/>
      <path d="M ${xC - 18} ${yC} L ${xC - 18} ${yC - 18} L ${xC} ${yC - 18}" fill="none" stroke="#334155" stroke-width="2"/>
      <path d="${arcPath(xA, yA, 46, -32, 0)}" fill="none" stroke="#d97706" stroke-width="3.2"/>
      <text x="${xA + 52}" y="${yA - 10}" fill="#b45309" font-size="22" font-weight="700">${alpha}°</text>
      ${lblCA ? `<text x="${(xA + xC) / 2 - 22}" y="${yC + 28}" fill="${col(lblCA)}" font-size="${sz(lblCA)}" font-weight="700">${lblCA}</text>` : ''}
      ${lblCO ? `<text x="${xC + 14}" y="${(yC + yB) / 2 + 8}" fill="${col(lblCO)}" font-size="${sz(lblCO)}" font-weight="700">${lblCO}</text>` : ''}
      ${lblH ? `<text x="${(xA + xB) / 2 - 58}" y="${(yA + yB) / 2 - 12}" fill="${col(lblH)}" font-size="${sz(lblH)}" font-weight="700">${lblH}</text>` : ''}
    </svg>`,
  };
}

function genOverlappingAngles() {
  const isRight90 = Math.random() < 0.35;

  if (!isRight90) {
    // Variação principal — Sobreposição na Reta Rasa (180°): a + x + b = 180
    const x = rndInt(15, 50);
    const minA = Math.max(25, 95 - x);
    const maxA = Math.min(85, 155 - x);
    const a = rndInt(minA, maxA);
    const b = 180 - a - x;
    const angEsq = a + x;
    const angDir = b + x;

    const cx = 270, cy = 216, rayLen = 152;
    const deg1 = -180 + a; // semirreta esquerda
    const deg2 = -b;       // semirreta direita
    const r1x = cx + rayLen * Math.cos(deg1 * DEG), r1y = cy + rayLen * Math.sin(deg1 * DEG);
    const r2x = cx + rayLen * Math.cos(deg2 * DEG), r2y = cy + rayLen * Math.sin(deg2 * DEG);
    const pt = (r, deg) => [cx + r * Math.cos(deg * DEG), cy + r * Math.sin(deg * DEG)];
    const [e1x, e1y] = pt(56, deg2);
    const [d1x, d1y] = pt(72, deg1);
    const [qMidX, qMidY] = pt(134, (deg1 + deg2) / 2);
    const [lEsqX, lEsqY] = pt(86, -180 + a * 0.52);
    const [lDirX, lDirY] = pt(102, -b * 0.52);

    return {
      type: 'overlap', category: 'angles', isChallenge: true, title: 'Ângulos Sobrepostos (180°)',
      helpMeta: { total: 180, arcA: angEsq, arcB: angDir },
      prompt: 'Os dois arcos se sobrepõem sobre a reta rasa. Descubra o ângulo central ?.',
      unit: '°', answer: x, tol: 0, isDecimal: false,
      svg: `<svg viewBox="0 0 540 265" aria-label="Desafio ângulos sobrepostos na reta rasa">
        <line x1="58" y1="${cy}" x2="482" y2="${cy}" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${r1x.toFixed(1)}" y2="${r1y.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
        <line x1="${cx}" y1="${cy}" x2="${r2x.toFixed(1)}" y2="${r2y.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
        <!-- Arco angEsq (azul, r=56) -->
        <path d="${arcPath(cx, cy, 56, -180, deg2)}" fill="none" stroke="#1d4ed8" stroke-width="3.1"/>
        <circle cx="${cx - 56}" cy="${cy}" r="3.2" fill="#1d4ed8"/><circle cx="${e1x.toFixed(1)}" cy="${e1y.toFixed(1)}" r="3.2" fill="#1d4ed8"/>
        <text x="${(lEsqX - 24).toFixed(1)}" y="${(lEsqY + 4).toFixed(1)}" fill="#1d4ed8" font-size="22" font-weight="700">${angEsq}°</text>
        <!-- Arco angDir (petróleo, r=72) -->
        <path d="${arcPath(cx, cy, 72, deg1, 0)}" fill="none" stroke="#0f5257" stroke-width="3.1"/>
        <circle cx="${cx + 72}" cy="${cy}" r="3.2" fill="#0f5257"/><circle cx="${d1x.toFixed(1)}" cy="${d1y.toFixed(1)}" r="3.2" fill="#0f5257"/>
        <text x="${(lDirX - 10).toFixed(1)}" y="${(lDirY + 4).toFixed(1)}" fill="#0f5257" font-size="22" font-weight="700">${angDir}°</text>
        <!-- Arco central sobreposto ? (vermelho, r=112) -->
        <path d="${arcPath(cx, cy, 112, deg1, deg2)}" fill="none" stroke="#dc2626" stroke-width="3.6"/>
        <text x="${(qMidX - 8).toFixed(1)}" y="${(qMidY + 6).toFixed(1)}" fill="#dc2626" font-size="27" font-weight="700">?</text>
        <circle cx="${cx}" cy="${cy}" r="4.4" fill="#0f172a"/>
      </svg>`,
    };
  }

  // Variação secundária — Sobreposição no Ângulo Reto (90°): a + x + b = 90
  const x = rndInt(12, 32);
  const a = rndInt(18, Math.min(52, 90 - x - 18));
  const b = 90 - a - x;
  const ang1 = a + x; // do eixo vertical até a 2ª semirreta
  const ang2 = b + x; // da 1ª semirreta até o eixo horizontal

  const cx = 180, cy = 220, rayLen = 162;
  const deg1 = -90 + a; // semirreta superior
  const deg2 = -b;      // semirreta inferior
  const r1x = cx + rayLen * Math.cos(deg1 * DEG), r1y = cy + rayLen * Math.sin(deg1 * DEG);
  const r2x = cx + rayLen * Math.cos(deg2 * DEG), r2y = cy + rayLen * Math.sin(deg2 * DEG);
  const pt = (r, deg) => [cx + r * Math.cos(deg * DEG), cy + r * Math.sin(deg * DEG)];
  const [e1x, e1y] = pt(56, deg2);
  const [d1x, d1y] = pt(74, deg1);
  const [qMidX, qMidY] = pt(138, (deg1 + deg2) / 2);
  const [l1x, l1y] = pt(86, -90 + a * 0.45);
  const [l2x, l2y] = pt(106, -b * 0.45);

  return {
    type: 'overlap', category: 'angles', isChallenge: true, title: 'Ângulos Sobrepostos (90°)',
    helpMeta: { total: 90, arcA: ang1, arcB: ang2 },
    prompt: 'Os dois arcos se sobrepõem dentro do ângulo reto. Descubra o ângulo central ?.',
    unit: '°', answer: x, tol: 0, isDecimal: false,
    svg: `<svg viewBox="0 0 540 265" aria-label="Desafio ângulos sobrepostos no ângulo reto">
      <line x1="${cx}" y1="${cy}" x2="${cx + 215}" y2="${cy}" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${cx}" y2="38" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <path d="M ${cx} ${cy - 20} L ${cx + 20} ${cy - 20} L ${cx + 20} ${cy}" fill="none" stroke="#475569" stroke-width="2"/>
      <circle cx="${cx + 10}" cy="${cy - 10}" r="2" fill="#475569"/>
      <line x1="${cx}" y1="${cy}" x2="${r1x.toFixed(1)}" y2="${r1y.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${r2x.toFixed(1)}" y2="${r2y.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <!-- Arco ang1 (azul, r=56) -->
      <path d="${arcPath(cx, cy, 56, -90, deg2)}" fill="none" stroke="#1d4ed8" stroke-width="3.1"/>
      <circle cx="${cx}" cy="${cy - 56}" r="3.2" fill="#1d4ed8"/><circle cx="${e1x.toFixed(1)}" cy="${e1y.toFixed(1)}" r="3.2" fill="#1d4ed8"/>
      <text x="${(l1x - 8).toFixed(1)}" y="${(l1y - 4).toFixed(1)}" fill="#1d4ed8" font-size="21" font-weight="700">${ang1}°</text>
      <!-- Arco ang2 (petróleo, r=74) -->
      <path d="${arcPath(cx, cy, 74, deg1, 0)}" fill="none" stroke="#0f5257" stroke-width="3.1"/>
      <circle cx="${cx + 74}" cy="${cy}" r="3.2" fill="#0f5257"/><circle cx="${d1x.toFixed(1)}" cy="${d1y.toFixed(1)}" r="3.2" fill="#0f5257"/>
      <text x="${(l2x + 6).toFixed(1)}" y="${(l2y + 4).toFixed(1)}" fill="#0f5257" font-size="21" font-weight="700">${ang2}°</text>
      <!-- Arco central ? (vermelho, r=114) -->
      <path d="${arcPath(cx, cy, 114, deg1, deg2)}" fill="none" stroke="#dc2626" stroke-width="3.6"/>
      <text x="${(qMidX + 4).toFixed(1)}" y="${(qMidY + 5).toFixed(1)}" fill="#dc2626" font-size="27" font-weight="700">?</text>
      <circle cx="${cx}" cy="${cy}" r="4.4" fill="#0f172a"/>
    </svg>`,
  };
}

const GENERATORS = [
  { type: 'comp', category: 'angles', fn: genComplementary },
  { type: 'supp', category: 'angles', fn: genSupplementary },
  { type: 'parallel', category: 'angles', fn: genParallel },
  { type: 'overlap', category: 'angles', isChallenge: true, fn: genOverlappingAngles },
  { type: 'tri_sum', category: 'polygons', fn: genTriangleSum },
  { type: 'quad_sum', category: 'polygons', fn: genQuadSum },
  { type: 'pythagoras', category: 'pyth_trig', fn: genPythagoras },
  { type: 'trig', category: 'pyth_trig', fn: genTrigRatio },
  { type: 'gms_to_dec', category: 'conversions', fn: genGmsToDec },
  { type: 'dec_to_gms', category: 'conversions', fn: genDecToGms },
  { type: 'unit_conv', category: 'conversions', fn: genUnitConversion },
  { type: 'zenith_gms', category: 'conversions', isChallenge: true, fn: genZenithGmsChallenge },
];

let lastType = null;
let drillCounter = 0;

export function generateTrigDrill({ allowChallenge = false, forceType = null, excludeType = null } = {}) {
  const blocked = (t) => t === lastType || (excludeType && t === excludeType);
  const challengePool = GENERATORS.filter((g) => g.isChallenge && !blocked(g.type));
  let chosen = forceType && forceType !== excludeType ? GENERATORS.find((g) => g.type === forceType) : null;
  if (!chosen && allowChallenge && challengePool.length > 0 && Math.random() < 0.22) {
    chosen = pick(challengePool);
  } else if (!chosen) {
    const pool = GENERATORS.filter((g) => !g.isChallenge);
    const candidates = pool.length > 1 ? pool.filter((g) => !blocked(g.type)) : pool;
    chosen = pick(candidates.length ? candidates : pool);
  }
  lastType = chosen.type;
  drillCounter += 1;
  return { isChallenge: false, inputMode: 'single', ...chosen.fn(), number: drillCounter };
}
