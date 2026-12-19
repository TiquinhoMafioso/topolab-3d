/**
 * TrigReviewData — Conteúdo didático, croquis SVG interativos em estilo caderno
 * e geradores de Mini-Teste Relâmpago das 5 folhas de Revisão de Trigonometria.
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
export const fmtBR = (n, dec = 1) => Number(n).toFixed(dec).replace('.', ',');

function arcPath(cx, cy, r, degA, degB) {
  const a1 = degA * DEG;
  const a2 = degB * DEG;
  const x1 = cx + r * Math.cos(a1);
  const y1 = cy + r * Math.sin(a1);
  const x2 = cx + r * Math.cos(a2);
  const y2 = cy + r * Math.sin(a2);
  const diff = ((degB - degA) % 360 + 360) % 360;
  const large = diff > 180 ? 1 : 0;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

function svgAngles(st) {
  const t = st.theta;
  const comp = 90 - t;
  const supp = 180 - t;

  if (st.mode === 'comp') {
    const cx = 185, cy = 220, len = 175;
    const rx = cx + len * Math.cos(-t * DEG);
    const ry = cy + len * Math.sin(-t * DEG);
    return `<svg viewBox="0 0 560 265" aria-label="Ângulos complementares">
      <line x1="${cx}" y1="${cy}" x2="${cx + 210}" y2="${cy}" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${cx}" y2="42" stroke="#1e293b" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M ${cx} ${cy - 22} L ${cx + 22} ${cy - 22} L ${cx + 22} ${cy}" fill="none" stroke="#64748b" stroke-width="1.8"/>
      <line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <path d="${arcPath(cx, cy, 62, -t, 0)}" fill="none" stroke="#1d4ed8" stroke-width="3.2"/>
      <path d="${arcPath(cx, cy, 48, -90, -t)}" fill="none" stroke="#dc2626" stroke-width="3.2"/>
      <text x="${(cx + 88 * Math.cos((-t / 2) * DEG)).toFixed(1)}" y="${(cy + 88 * Math.sin((-t / 2) * DEG) + 6).toFixed(1)}" fill="#1d4ed8" font-size="22" font-weight="700">α = ${t}°</text>
      <text x="${(cx + 76 * Math.cos((-90 + comp / 2) * DEG) + 6).toFixed(1)}" y="${(cy + 76 * Math.sin((-90 + comp / 2) * DEG)).toFixed(1)}" fill="#dc2626" font-size="22" font-weight="700">β = ${comp}°</text>
      <text x="395" y="105" fill="#1e293b" font-size="21" font-weight="700">Ângulo reto = 90°</text>
      <text x="395" y="135" fill="#1d4ed8" font-size="20">α + β = ${t}° + ${comp}° = 90°</text>
    </svg>`;
  }

  if (st.mode === 'supp') {
    const cx = 280, cy = 205, len = 150;
    const rx = cx + len * Math.cos(-t * DEG);
    const ry = cy + len * Math.sin(-t * DEG);
    return `<svg viewBox="0 0 560 265" aria-label="Ângulos suplementares">
      <line x1="70" y1="${cy}" x2="490" y2="${cy}" stroke="#1e293b" stroke-width="2.8" stroke-linecap="round"/>
      <line x1="${cx}" y1="${cy}" x2="${rx.toFixed(1)}" y2="${ry.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="${cx}" cy="${cy}" r="4.5" fill="#0f172a"/>
      <path d="${arcPath(cx, cy, 58, -t, 0)}" fill="none" stroke="#1d4ed8" stroke-width="3.2"/>
      <path d="${arcPath(cx, cy, 46, -180, -t)}" fill="none" stroke="#dc2626" stroke-width="3.2"/>
      <text x="${(cx + 82 * Math.cos((-t / 2) * DEG)).toFixed(1)}" y="${(cy + 82 * Math.sin((-t / 2) * DEG) + 4).toFixed(1)}" fill="#1d4ed8" font-size="22" font-weight="700">α = ${t}°</text>
      <text x="${(cx + 84 * Math.cos((-180 + supp / 2) * DEG) - 24).toFixed(1)}" y="${(cy + 84 * Math.sin((-180 + supp / 2) * DEG)).toFixed(1)}" fill="#dc2626" font-size="22" font-weight="700">β = ${supp}°</text>
      <text x="175" y="246" fill="#475569" font-size="19" font-weight="700">Meia-volta (reta) = ${t}° + ${supp}° = 180°</text>
    </svg>`;
  }

  // Modo padrão: Retas Paralelas — Regra do Z + OPV + Suplementar
  const y1 = 80, y2 = 205, midX = 280, midY = (y1 + y2) / 2;
  const dx = (midY - y1) / Math.tan(t * DEG);
  const p1x = midX + dx, p2x = midX - dx;
  const ext = 52;
  const tx1 = p1x + ext * Math.cos(-t * DEG), ty1 = y1 + ext * Math.sin(-t * DEG);
  const tx2 = p2x - ext * Math.cos(-t * DEG), ty2 = y2 - ext * Math.sin(-t * DEG);

  return `<svg viewBox="0 0 560 265" aria-label="Rebatimento entre paralelas - Regra do Z">
    <line x1="48" y1="${y1}" x2="512" y2="${y1}" stroke="#64748b" stroke-width="2.2" stroke-dasharray="7 5"/>
    <line x1="48" y1="${y2}" x2="512" y2="${y2}" stroke="#64748b" stroke-width="2.2" stroke-dasharray="7 5"/>
    <text x="54" y="${y1 - 10}" fill="#475569" font-size="15" font-weight="700">Linha horizontal do teodolito (r)</text>
    <text x="54" y="${y2 + 22}" fill="#475569" font-size="15" font-weight="700">Linha do solo paralela (s)</text>
    <!-- Destaque da Regra do Z -->
    <polyline points="115,${y1} ${p1x.toFixed(1)},${y1} ${p2x.toFixed(1)},${y2} 445,${y2}" fill="none" stroke="rgba(245,158,11,0.38)" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
    <line x1="${tx1.toFixed(1)}" y1="${ty1.toFixed(1)}" x2="${tx2.toFixed(1)}" y2="${ty2.toFixed(1)}" stroke="#0f172a" stroke-width="2.7" stroke-linecap="round"/>
    <!-- Alterno interno superior (azul) -->
    <path d="${arcPath(p1x, y1, 36, 180 - t, 180)}" fill="none" stroke="#1d4ed8" stroke-width="3.2"/>
    <text x="${(p1x - 76).toFixed(1)}" y="${y1 + 26}" fill="#1d4ed8" font-size="20" font-weight="700">θ=${t}°</text>
    <!-- OPV no vértice superior (azul) -->
    <path d="${arcPath(p1x, y1, 30, -t, 0)}" fill="none" stroke="#1d4ed8" stroke-width="2.8" stroke-dasharray="4 3"/>
    <text x="${(p1x + 34).toFixed(1)}" y="${y1 - 10}" fill="#1d4ed8" font-size="16" font-weight="700">OPV ${t}°</text>
    <!-- Suplementar no vértice superior (vermelho) -->
    <path d="${arcPath(p1x, y1, 32, 0, 180 - t)}" fill="none" stroke="#dc2626" stroke-width="2.6"/>
    <text x="${(p1x + 18).toFixed(1)}" y="${y1 + 36}" fill="#dc2626" font-size="16" font-weight="700">${supp}°</text>
    <!-- Alterno interno inferior rebatido (azul) -->
    <path d="${arcPath(p2x, y2, 36, -t, 0)}" fill="none" stroke="#1d4ed8" stroke-width="3.2"/>
    <text x="${(p2x + 42).toFixed(1)}" y="${y2 - 12}" fill="#1d4ed8" font-size="20" font-weight="700">θ=${t}° (Regra do Z)</text>
    <circle cx="${p1x.toFixed(1)}" cy="${y1}" r="4" fill="#0f172a"/>
    <circle cx="${p2x.toFixed(1)}" cy="${y2}" r="4" fill="#0f172a"/>
  </svg>`;
}

function svgRect(st) {
  const a = st.alpha;
  const b = 90 - a;
  const tanA = Math.tan(a * DEG);
  let w = 260, h = w * tanA;
  if (h > 175) { h = 175; w = h / tanA; }
  if (h < 85) { h = 85; w = h / tanA; }
  const x0 = (560 - w) / 2, y0 = (265 - h) / 2;
  const sep = st.split ? 14 : 0;

  return `<svg viewBox="0 0 560 265" aria-label="Retângulo dividido em dois triângulos retângulos">
    <!-- Triângulo superior esquerdo -->
    <g transform="translate(${-sep}, ${-sep * 0.7})">
      <polygon points="${x0},${y0} ${x0 + w},${y0} ${x0},${y0 + h}" fill="rgba(219,234,254,0.62)" stroke="#1d4ed8" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M ${x0} ${y0 + 18} L ${x0 + 18} ${y0 + 18} L ${x0 + 18} ${y0}" fill="none" stroke="#1e293b" stroke-width="1.8"/>
      <text x="${x0 + 23}" y="${y0 + 23}" fill="#1e293b" font-size="16" font-weight="700">90°</text>
      ${st.split ? `<text x="${x0 + w - 58}" y="${y0 + 24}" fill="#1d4ed8" font-size="17" font-weight="700">α=${a}°</text>
        <text x="${x0 + 8}" y="${y0 + h - 22}" fill="#dc2626" font-size="17" font-weight="700">β=${b}°</text>` : ''}
    </g>
    <!-- Triângulo inferior direito -->
    <g transform="translate(${sep}, ${sep * 0.7})">
      <polygon points="${x0 + w},${y0} ${x0 + w},${y0 + h} ${x0},${y0 + h}" fill="rgba(254,243,199,0.7)" stroke="#b45309" stroke-width="2.6" stroke-linejoin="round"/>
      <path d="M ${x0 + w - 18} ${y0 + h} L ${x0 + w - 18} ${y0 + h - 18} L ${x0 + w} ${y0 + h - 18}" fill="none" stroke="#1e293b" stroke-width="1.8"/>
      <text x="${x0 + w - 46}" y="${y0 + h - 9}" fill="#1e293b" font-size="16" font-weight="700">90°</text>
      ${st.split ? `<text x="${x0 + 28}" y="${y0 + h - 8}" fill="#1d4ed8" font-size="18" font-weight="700">α=${a}°</text>
        <text x="${x0 + w - 52}" y="${y0 + 36}" fill="#dc2626" font-size="18" font-weight="700">β=${b}°</text>` : ''}
    </g>
    ${!st.split ? `
      <line x1="${x0}" y1="${y0 + h}" x2="${x0 + w}" y2="${y0}" stroke="#64748b" stroke-width="2" stroke-dasharray="6 5"/>
      <text x="195" y="${y0 - 12}" fill="#0f172a" font-size="19" font-weight="700">Retângulo: 4 × 90° = 360°</text>
    ` : `
      <text x="160" y="252" fill="#047857" font-size="19" font-weight="700">Cada triângulo = 360° ÷ 2 = 180° (90° + ${a}° + ${b}°)</text>
    `}
  </svg>`;
}

function svgPythagoras(st) {
  const { b, c, refAngle } = st;
  const hyp = Math.hypot(b, c);
  const scale = Math.min(250 / c, 165 / b);
  const pw = c * scale, ph = b * scale;
  const xC = 375, yC = 218;
  const xA = xC - pw, yA = yC;
  const xB = xC, yB = yC - ph;
  const isAlpha = refAngle === 'alpha';
  const colHoriz = isAlpha ? '#1d4ed8' : '#dc2626';
  const colVert = isAlpha ? '#dc2626' : '#1d4ed8';
  const lblHoriz = isAlpha ? `CA = ${c} m` : `CO = ${c} m`;
  const lblVert = isAlpha ? `CO = ${b} m` : `CA = ${b} m`;
  const alphaDeg = Math.atan2(b, c) / DEG;

  return `<svg viewBox="0 0 560 265" aria-label="Triângulo retângulo com catetos e hipotenusa">
    <polygon points="${xA.toFixed(1)},${yA} ${xC},${yC} ${xB},${yB.toFixed(1)}" fill="rgba(241,245,249,0.75)" stroke="none"/>
    <line x1="${xA.toFixed(1)}" y1="${yA}" x2="${xC}" y2="${yC}" stroke="${colHoriz}" stroke-width="3.6" stroke-linecap="round"/>
    <line x1="${xC}" y1="${yC}" x2="${xB}" y2="${yB.toFixed(1)}" stroke="${colVert}" stroke-width="3.6" stroke-linecap="round"/>
    <line x1="${xA.toFixed(1)}" y1="${yA}" x2="${xB}" y2="${yB.toFixed(1)}" stroke="#047857" stroke-width="3.6" stroke-linecap="round"/>
    <path d="M ${xC - 18} ${yC} L ${xC - 18} ${yC - 18} L ${xC} ${yC - 18}" fill="none" stroke="#1e293b" stroke-width="2"/>
    <!-- Arco do ângulo de referência ativo -->
    ${isAlpha
      ? `<path d="${arcPath(xA, yA, 38, -alphaDeg, 0)}" fill="none" stroke="#d97706" stroke-width="4"/><text x="${(xA + 44).toFixed(1)}" y="${yA - 10}" fill="#b45309" font-size="22" font-weight="700">α</text><text x="${xB - 28}" y="${(yB + 32).toFixed(1)}" fill="#94a3b8" font-size="18">β</text>`
      : `<path d="${arcPath(xB, yB, 34, 90, 180 - alphaDeg)}" fill="none" stroke="#d97706" stroke-width="4"/><text x="${xB - 34}" y="${(yB + 48).toFixed(1)}" fill="#b45309" font-size="22" font-weight="700">β</text><text x="${(xA + 28).toFixed(1)}" y="${yA - 10}" fill="#94a3b8" font-size="18">α</text>`}
    <text x="${((xA + xC) / 2 - 42).toFixed(1)}" y="${yC + 28}" fill="${colHoriz}" font-size="20" font-weight="700">${lblHoriz}</text>
    <text x="${xC + 14}" y="${((yC + yB) / 2 + 6).toFixed(1)}" fill="${colVert}" font-size="20" font-weight="700">${lblVert}</text>
    <text x="${((xA + xB) / 2 - 110).toFixed(1)}" y="${((yA + yB) / 2 - 12).toFixed(1)}" fill="#047857" font-size="20" font-weight="700">Hipotenusa a = ${fmtBR(hyp, 2)} m</text>
  </svg>`;
}

function svgSohCahToa(st) {
  const { D, alpha } = st;
  const h = D * Math.tan(alpha * DEG);
  const L = D / Math.cos(alpha * DEG);
  const scale = Math.min(255 / D, 155 / Math.max(h, 1));
  const pw = D * scale, ph = h * scale;
  const xC = 375, yC = 222, xA = xC - pw, yB = yC - ph;

  return `<svg viewBox="0 0 560 265" aria-label="Razões trigonométricas SOH-CAH-TOA">
    <!-- Lembrete visual DEG -->
    <rect x="20" y="14" width="142" height="32" rx="7" fill="#fef3c7" stroke="#f59e0b" stroke-width="1.6"/>
    <text x="32" y="36" fill="#92400e" font-size="17" font-weight="700">🧮 Calc. em DEG!</text>
    <polygon points="${xA.toFixed(1)},${yC} ${xC},${yC} ${xC},${yB.toFixed(1)}" fill="rgba(219,234,254,0.48)"/>
    <line x1="${xA.toFixed(1)}" y1="${yC}" x2="${xC}" y2="${yC}" stroke="#1d4ed8" stroke-width="3.4"/>
    <line x1="${xC}" y1="${yC}" x2="${xC}" y2="${yB.toFixed(1)}" stroke="#dc2626" stroke-width="3.4"/>
    <line x1="${xA.toFixed(1)}" y1="${yC}" x2="${xC}" y2="${yB.toFixed(1)}" stroke="#334155" stroke-width="2.6" stroke-dasharray="6 4"/>
    <path d="M ${xC - 16} ${yC} L ${xC - 16} ${yC - 16} L ${xC} ${yC - 16}" fill="none" stroke="#1e293b" stroke-width="1.8"/>
    <path d="${arcPath(xA, yC, 42, -alpha, 0)}" fill="none" stroke="#d97706" stroke-width="3.2"/>
    <text x="${(xA + 48).toFixed(1)}" y="${yC - 10}" fill="#b45309" font-size="20" font-weight="700">α = ${alpha}°</text>
    <text x="${((xA + xC) / 2 - 44).toFixed(1)}" y="${yC + 26}" fill="#1d4ed8" font-size="19" font-weight="700">CA = D = ${D} m</text>
    <text x="${xC + 12}" y="${((yC + yB) / 2 + 6).toFixed(1)}" fill="#dc2626" font-size="20" font-weight="700">CO = h = ${fmtBR(h, 2)} m</text>
    <text x="${((xA + xC) / 2 - 78).toFixed(1)}" y="${((yC + yB) / 2 - 12).toFixed(1)}" fill="#475569" font-size="17">Hip = ${fmtBR(L, 1)} m</text>
  </svg>`;
}

function svgZenith(st) {
  const Z = st.Z;
  const tx = 148, ty = 148, wallX = 430;
  const isUp = Z < 90, isDown = Z > 90;
  const acute = Math.abs(90 - Z);
  const dy = (wallX - tx) * Math.tan((Z - 90) * DEG);
  const hitY = Math.max(26, Math.min(250, ty + dy));
  const hitX = Math.abs(ty + dy - hitY) < 0.5 ? wallX : tx + (hitY - ty) / Math.tan((Z - 90) * DEG);

  return `<svg viewBox="0 0 560 270" aria-label="Conversão do ângulo zenital Z do teodolito">
    <!-- Prédio estilizado à direita -->
    <rect x="${wallX}" y="22" width="84" height="232" fill="rgba(226,232,240,0.75)" stroke="#334155" stroke-width="2.4"/>
    <line x1="${wallX}" y1="254" x2="530" y2="254" stroke="#475569" stroke-width="2.2"/>
    <text x="${wallX + 16}" y="44" fill="#334155" font-size="16" font-weight="700">Prédio</text>
    <!-- Triângulo retângulo formado pela visada -->
    ${!isUp && !isDown ? '' : `<polygon points="${tx},${ty} ${wallX},${ty} ${hitX.toFixed(1)},${hitY.toFixed(1)}" fill="${isUp ? 'rgba(16,185,129,0.16)' : 'rgba(245,158,11,0.18)'}"/>`}
    <!-- Vertical do Zênite (0°) e Horizontal (90°) -->
    <line x1="${tx}" y1="${ty}" x2="${tx}" y2="22" stroke="#dc2626" stroke-width="2" stroke-dasharray="6 4"/>
    <polygon points="${tx},18 ${tx - 5},28 ${tx + 5},28" fill="#dc2626"/>
    <text x="${tx - 54}" y="30" fill="#dc2626" font-size="17" font-weight="700">Zênite (0°)</text>
    <line x1="${tx}" y1="${ty}" x2="${wallX}" y2="${ty}" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="6 4"/>
    <text x="${tx + 12}" y="${ty + (isUp ? 19 : -8)}" fill="#1d4ed8" font-size="15" font-weight="700">Horizontal (90°)</text>
    <!-- Tripé e teodolito -->
    <line x1="${tx}" y1="${ty + 6}" x2="${tx - 24}" y2="252" stroke="#334155" stroke-width="2.6"/>
    <line x1="${tx}" y1="${ty + 6}" x2="${tx}" y2="252" stroke="#334155" stroke-width="2.2"/>
    <line x1="${tx}" y1="${ty + 6}" x2="${tx + 24}" y2="252" stroke="#334155" stroke-width="2.6"/>
    <rect x="${tx - 9}" y="${ty - 8}" width="18" height="14" rx="3" fill="#0f172a"/>
    <!-- Linha de visada -->
    <line x1="${tx}" y1="${ty}" x2="${hitX.toFixed(1)}" y2="${hitY.toFixed(1)}" stroke="#0f172a" stroke-width="2.8"/>
    <circle cx="${hitX.toFixed(1)}" cy="${hitY.toFixed(1)}" r="4.5" fill="#dc2626"/>
    <!-- Arco do Zênite Z (vermelho) -->
    <path d="${arcPath(tx, ty, 44, -90, Z - 90)}" fill="none" stroke="#dc2626" stroke-width="3"/>
    <text x="${tx + 18}" y="${ty - 46}" fill="#dc2626" font-size="19" font-weight="700">Z = ${Z}°</text>
    <!-- Arco do ângulo interno do triângulo (azul/verde) -->
    ${isUp ? `
      <path d="${arcPath(tx, ty, 74, Z - 90, 0)}" fill="none" stroke="#047857" stroke-width="3.4"/>
      <text x="${tx + 82}" y="${ty - 14}" fill="#047857" font-size="20" font-weight="700">α = ${acute}°</text>
      <path d="M ${wallX - 16} ${ty} L ${wallX - 16} ${ty - 16} L ${wallX} ${ty - 16}" fill="none" stroke="#1e293b" stroke-width="1.8"/>
    ` : isDown ? `
      <path d="${arcPath(tx, ty, 74, 0, Z - 90)}" fill="none" stroke="#b45309" stroke-width="3.4"/>
      <text x="${tx + 82}" y="${ty + 26}" fill="#b45309" font-size="20" font-weight="700">β = ${acute}°</text>
      <path d="M ${wallX - 16} ${ty} L ${wallX - 16} ${ty + 16} L ${wallX} ${ty + 16}" fill="none" stroke="#1e293b" stroke-width="1.8"/>
    ` : `<text x="${tx + 82}" y="${ty - 10}" fill="#047857" font-size="19" font-weight="700">Visada horizontal (α = 0°)</text>`}
  </svg>`;
}

export const REVIEW_SHEETS = [
  {
    id: 'angles',
    num: 'FOLHA 01 DE 05',
    title: 'Ângulos e Rebatimento',
    intro: 'Quando uma linha de visada cruza retas paralelas (como a horizontal do teodolito e o solo), o ângulo se repete em "Z" — são os alternos internos!',
    formulas: [
      'Complementares: α + β = 90°',
      'Suplementares: α + β = 180°',
      'OPV (opostos pelo vértice): são iguais',
      'Regra do Z (paralelas): alternos internos são iguais',
    ],
    tip: '💡 Na prática, a horizontal do teodolito é sempre paralela ao solo plano: por isso podemos rebater ângulos com segurança!',
    defaults: { mode: 'parallel', theta: 36 },
    renderSvg: svgAngles,
    renderMath: (st) => {
      if (st.mode === 'comp') return `Complementar de <span class="m-blue">${st.theta}°</span>: β = 90° − ${st.theta}° = <span class="m-red">${90 - st.theta}°</span>`;
      if (st.mode === 'supp') return `Suplementar de <span class="m-blue">${st.theta}°</span>: β = 180° − ${st.theta}° = <span class="m-red">${180 - st.theta}°</span>`;
      return `Regra do Z: alterno interno = <span class="m-blue">${st.theta}°</span> · OPV = <span class="m-blue">${st.theta}°</span> · Suplementar = <span class="m-red">${180 - st.theta}°</span>`;
    },
    makeQuiz: () => {
      const kind = rndInt(0, 2);
      const t = rndInt(22, 68);
      if (kind === 0) return { q: `Qual é o ângulo complementar de ${t}° (para fechar 90°)?`, unit: '°', ans: 90 - t, tol: 0.1, exp: `90° − ${t}° = ${90 - t}°` };
      if (kind === 1) return { q: `Qual é o ângulo suplementar de ${t}° (para fechar 180°)?`, unit: '°', ans: 180 - t, tol: 0.1, exp: `180° − ${t}° = ${180 - t}°` };
      return { q: `Uma visada forma ${t}° com a horizontal superior. Pelo rebatimento ("Regra do Z"), qual o ângulo alterno interno no solo paralelo?`, unit: '°', ans: t, tol: 0.1, exp: `Ângulos alternos internos entre paralelas são idênticos: ${t}°!` };
    },
  },
  {
    id: 'rect',
    num: 'FOLHA 02 DE 05',
    title: 'Quadrados, Retângulos e Triângulos',
    intro: 'Um retângulo tem 4 cantos de 90° (total 360°). Ao traçar uma diagonal, dividimos o retângulo exatamente ao meio em dois triângulos retângulos de 180°!',
    formulas: [
      'Retângulo: 4 × 90° = 360°',
      'Triângulo: soma interna = 180°',
      'No triângulo retângulo: 90° + α + β = 180°',
      'Logo: α + β = 90° ⇒ β = 90° − α',
    ],
    tip: '💡 Como um dos ângulos já vale 90°, os outros dois ângulos agudos sempre somam 90° entre si!',
    defaults: { split: false, alpha: 35 },
    renderSvg: svgRect,
    renderMath: (st) => `No triângulo retângulo: 90° + <span class="m-blue">α (${st.alpha}°)</span> + <span class="m-red">β (${90 - st.alpha}°)</span> = <span class="m-green">180°</span>`,
    makeQuiz: () => {
      const a = rndInt(18, 72);
      return { q: `Em um triângulo retângulo, um ângulo agudo mede α = ${a}°. Quanto mede o outro ângulo agudo β?`, unit: '°', ans: 90 - a, tol: 0.1, exp: `β = 90° − ${a}° = ${90 - a}°` };
    },
  },
  {
    id: 'pythagoras',
    num: 'FOLHA 03 DE 05',
    title: 'Catetos e Teorema de Pitágoras',
    intro: 'A Hipotenusa é sempre o maior lado (oposto ao canto de 90°). Já o Cateto Oposto (CO) e o Adjacente (CA) trocam de nome dependendo do ângulo que você escolhe olhar!',
    formulas: [
      'Hipotenusa (a): sempre oposta ao ângulo de 90°',
      'CO: cateto do lado oposto ao ângulo escolhido',
      'CA: cateto "colado" ao ângulo escolhido',
      'Pitágoras: a² = b² + c² ⇒ a = √(b² + c²)',
    ],
    tip: '💡 Clique em "Trocar ângulo (α ↔ β)" abaixo e observe como CO e CA mudam de lado, mas a Hipotenusa nunca muda!',
    defaults: { refAngle: 'alpha', b: 6, c: 8 },
    renderSvg: svgPythagoras,
    renderMath: (st) => {
      const sum = st.b * st.b + st.c * st.c;
      return `a = √(${st.b}² + ${st.c}²) = √(${st.b * st.b} + ${st.c * st.c}) = √${sum} = <span class="m-green">${fmtBR(Math.sqrt(sum), 2)} m</span>`;
    },
    makeQuiz: () => {
      const triples = [[3, 4, 5], [6, 8, 10], [5, 12, 13], [9, 12, 15], [8, 15, 17], [12, 16, 20]];
      const [b, c, a] = triples[rndInt(0, triples.length - 1)];
      return { q: `Um triângulo retângulo tem catetos b = ${b} m e c = ${c} m. Qual o comprimento da hipotenusa?`, unit: 'm', ans: a, tol: 0.1, exp: `√(${b}² + ${c}²) = √${b * b + c * c} = ${a} m` };
    },
  },
  {
    id: 'sohcahtoa',
    num: 'FOLHA 04 DE 05',
    title: 'Seno, Cosseno e Tangente (SOH-CAH-TOA)',
    intro: 'Na topografia medimos a distância no chão (CA = D) e o ângulo (α) para achar a altura do prédio (CO = h). Por isso, a Tangente é a estrela da altimetria!',
    formulas: [
      'SOH → sen(α) = CO / Hip',
      'CAH → cos(α) = CA / Hip',
      'TOA → tan(α) = CO / CA  ★ (mais usada!)',
      'Altura: h = D × tan(α)',
    ],
    tip: '⚠️ ATENÇÃO: Confira sempre se a sua calculadora está no modo DEG (graus), nunca em RAD!',
    defaults: { D: 30, alpha: 32 },
    renderSvg: svgSohCahToa,
    renderMath: (st) => {
      const rad = st.alpha * DEG;
      const h = st.D * Math.tan(rad);
      return `sen(${st.alpha}°) = ${fmtBR(Math.sin(rad), 3)} · cos(${st.alpha}°) = ${fmtBR(Math.cos(rad), 3)} · <span class="m-red">tan(${st.alpha}°) = ${fmtBR(Math.tan(rad), 3)}</span> → <span class="m-green">h = ${st.D} × ${fmtBR(Math.tan(rad), 3)} = ${fmtBR(h, 2)} m</span>`;
    },
    makeQuiz: () => {
      const D = rndInt(2, 5) * 10;
      const alpha = [25, 30, 35, 40, 45, 50][rndInt(0, 5)];
      const h = Number((D * Math.tan(alpha * DEG)).toFixed(2));
      return { q: `Com distância D = ${D} m e ângulo α = ${alpha}°, quanto vale a altura h = D × tan(α)? (Use calc. em DEG)`, unit: 'm', ans: h, tol: 0.25, exp: `h = ${D} × tan(${alpha}°) ≈ ${fmtBR(h, 2)} m` };
    },
  },
  {
    id: 'zenith',
    num: 'FOLHA 05 DE 05',
    title: 'Do Zênite (Z) ao Triângulo do Teodolito',
    intro: 'Teodolitos reais marcam 0° apontando para o céu (Zênite) e 90° na horizontal. Antes de usar a tangente, converta Z para o ângulo interno do triângulo!',
    formulas: [
      'Z = 0° (vertical p/ cima) · Z = 90° (horizontal)',
      'Visada p/ cima (Z < 90°): α = 90° − Z',
      'Visada p/ baixo (Z > 90°): β = Z − 90°',
      'Regra prática geral: ângulo = |90° − Z|',
    ],
    tip: '💡 Nunca jogue o ângulo Z direto em tan(Z)! Subtraia de 90° primeiro para obter o ângulo junto à linha horizontal.',
    defaults: { Z: 58 },
    renderSvg: svgZenith,
    renderMath: (st) => {
      if (st.Z < 90) return `Visada para cima (<span class="m-red">Z = ${st.Z}°</span> < 90°): <span class="m-green">α = 90° − ${st.Z}° = ${90 - st.Z}°</span> acima da horizontal.`;
      if (st.Z > 90) return `Visada para baixo (<span class="m-red">Z = ${st.Z}°</span> > 90°): <span class="m-blue">β = ${st.Z}° − 90° = ${st.Z - 90}°</span> abaixo da horizontal.`;
      return `Visada perfeitamente horizontal (<span class="m-red">Z = 90°</span>): ângulo = <span class="m-green">0°</span> (mesma cota da luneta).`;
    },
    makeQuiz: () => {
      const up = Math.random() < 0.5;
      const Z = up ? rndInt(38, 82) : rndInt(98, 136);
      const ans = Math.abs(90 - Z);
      return {
        q: `A ocular do teodolito marcou Z = ${Z}° (${up ? 'visada para cima' : 'visada para baixo'}). Qual é o ângulo agudo usado no triângulo retângulo?`,
        unit: '°',
        ans,
        tol: 0.1,
        exp: up ? `α = 90° − ${Z}° = ${ans}°` : `β = ${Z}° − 90° = ${ans}°`,
      };
    },
  },
];
