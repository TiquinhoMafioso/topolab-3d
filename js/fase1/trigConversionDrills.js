/**
 * TrigConversionDrills — Exercícios de Conversão Sexagesimal (GMS ↔ Graus Decimais),
 * Conversão de Unidades de Comprimento (cm, m, km) e Desafio Zenital em GMS
 * para o Treino de Trigonometria da Fase 01 (`fase1-revisao.html`).
 */

const DEG = Math.PI / 180;
const rndInt = (min, max) => Math.floor(min + Math.random() * (max - min + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const pad2 = (n) => String(n).padStart(2, '0');

function fmtDecClean(val, maxDec = 3) {
  return Number(val.toFixed(maxDec)).toString().replace('.', ',');
}

function arcPath(cx, cy, r, degA, degB) {
  const a1 = degA * DEG, a2 = degB * DEG;
  const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
  const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
  const diff = ((degB - degA) % 360 + 360) % 360;
  return `M ${x1.toFixed(1)} ${y1.toFixed(1)} A ${r} ${r} 0 ${diff > 180 ? 1 : 0} 1 ${x2.toFixed(1)} ${y2.toFixed(1)}`;
}

/** Tipo 1 — Sexagesimal (GMS) → Grau Decimal */
export function genGmsToDec() {
  const g = rndInt(5, 140);
  const m = rndInt(1, 58);
  const s = pick([0, 0, 6, 12, 15, 18, 24, 30, 36, 42, 45, 48, 54]);
  const ans = Number((g + m / 60 + s / 3600).toFixed(4));
  const dmsText = `${g}° ${pad2(m)}' ${pad2(s)}"`;

  return {
    type: 'gms_to_dec', category: 'conversions', inputMode: 'single', isChallenge: false,
    title: 'Sexagesimal (GMS) → Grau Decimal',
    prompt: 'Converta a leitura do visor do teodolito para graus decimais.',
    unit: '°', answer: ans, tol: 0.01, isDecimal: true,
    svg: `<svg viewBox="0 0 540 250" aria-label="Conversão de GMS para graus decimais">
      <!-- Mini visor óptico/digital de teodolito -->
      <rect x="44" y="64" width="236" height="118" rx="12" fill="rgba(226,232,240,0.52)" stroke="#1e293b" stroke-width="2.6"/>
      <rect x="58" y="88" width="208" height="66" rx="6" fill="rgba(200,210,188,0.65)" stroke="#475569" stroke-width="1.8"/>
      <text x="64" y="80" fill="#475569" font-size="14" font-weight="700">VISOR TEODOLITO (GMS)</text>
      <text x="162" y="131" text-anchor="middle" fill="#1d4ed8" font-size="30" font-weight="700">${dmsText}</text>
      <!-- Seta de conversão -->
      <line x1="296" y1="122" x2="366" y2="122" stroke="#334155" stroke-width="2.8" stroke-linecap="round"/>
      <polygon points="374,122 360,114 360,130" fill="#334155"/>
      <!-- Destino decimal -->
      <rect x="386" y="84" width="114" height="76" rx="10" fill="rgba(254,226,226,0.42)" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="6 4"/>
      <text x="443" y="132" text-anchor="middle" fill="#dc2626" font-size="30" font-weight="700">? °</text>
      <text x="443" y="182" text-anchor="middle" fill="#475569" font-size="15" font-weight="700">Grau Decimal</text>
    </svg>`,
  };
}

/** Tipo 2 — Grau Decimal → Sexagesimal (GMS) */
export function genDecToGms() {
  const g = rndInt(5, 138);
  // Múltiplos de 90" garantem decimal exato com no máximo 3 casas e segundos em 00" ou 30"
  const totalSec = rndInt(1, 39) * 90;
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  const decVal = g + totalSec / 3600;
  const decText = `${fmtDecClean(decVal, 3)}°`;

  return {
    type: 'dec_to_gms', category: 'conversions', inputMode: 'dms', isChallenge: false,
    title: 'Grau Decimal → Sexagesimal (GMS)',
    prompt: 'Converta o ângulo decimal abaixo para graus, minutos e segundos.',
    unit: '', answerDms: { g, m, s }, answer: decVal, tol: 1, isDecimal: false,
    svg: `<svg viewBox="0 0 540 250" aria-label="Conversão de grau decimal para GMS">
      <rect x="44" y="74" width="194" height="96" rx="10" fill="rgba(219,234,254,0.48)" stroke="#1d4ed8" stroke-width="2.6"/>
      <text x="141" y="96" text-anchor="middle" fill="#475569" font-size="14" font-weight="700">GRAU DECIMAL</text>
      <text x="141" y="138" text-anchor="middle" fill="#1d4ed8" font-size="31" font-weight="700">${decText}</text>
      <!-- Seta de conversão -->
      <line x1="252" y1="122" x2="312" y2="122" stroke="#334155" stroke-width="2.8" stroke-linecap="round"/>
      <polygon points="320,122 306,114 306,130" fill="#334155"/>
      <!-- Destino GMS -->
      <rect x="330" y="74" width="172" height="96" rx="10" fill="rgba(254,226,226,0.42)" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="6 4"/>
      <text x="416" y="96" text-anchor="middle" fill="#475569" font-size="14" font-weight="700">SEXAGESIMAL (GMS)</text>
      <text x="416" y="138" text-anchor="middle" fill="#dc2626" font-size="29" font-weight="700">?°  ?'  ?"</text>
    </svg>`,
  };
}

/** Tipo 3 — Conversão de Unidades de Comprimento (cm, m, km) */
export function genUnitConversion() {
  // Pares práticos ponderados (cm↔km menos frequentes)
  const pair = pick([
    'cm_m', 'cm_m', 'cm_m',
    'm_cm', 'm_cm', 'm_cm',
    'm_km', 'm_km', 'm_km',
    'km_m', 'km_m', 'km_m',
    'cm_km', 'km_cm',
  ]);

  let val = 0, fromU = 'm', toU = 'cm', ans = 0;
  if (pair === 'cm_m') {
    val = rndInt(45, 480); fromU = 'cm'; toU = 'm'; ans = val / 100;
  } else if (pair === 'm_cm') {
    val = rndInt(12, 85) / 10; fromU = 'm'; toU = 'cm'; ans = val * 100;
  } else if (pair === 'm_km') {
    val = rndInt(2, 36) * 50; fromU = 'm'; toU = 'km'; ans = val / 1000;
  } else if (pair === 'km_m') {
    val = rndInt(5, 45) / 20; fromU = 'km'; toU = 'm'; ans = val * 1000;
  } else if (pair === 'cm_km') {
    val = rndInt(2, 18) * 5000; fromU = 'cm'; toU = 'km'; ans = val / 100000;
  } else {
    val = rndInt(1, 15) / 100; fromU = 'km'; toU = 'cm'; ans = val * 100000;
  }

  const givenTxt = `${fmtDecClean(val, 3)} ${fromU}`;
  const isDec = !Number.isInteger(Number(ans.toFixed(6)));

  return {
    type: 'unit_conv', category: 'conversions', inputMode: 'single', isChallenge: false,
    title: `Conversão de Unidades (${fromU} → ${toU})`,
    prompt: `Converta a distância medida em campo de ${fromU} para ${toU}.`,
    unit: toU, answer: Number(ans.toFixed(5)), tol: 0.001, isDecimal: isDec,
    svg: `<svg viewBox="0 0 540 250" aria-label="Conversão de unidades de comprimento">
      <!-- Solo e estacas A e B -->
      <line x1="62" y1="158" x2="478" y2="158" stroke="#94a3b8" stroke-width="2" stroke-dasharray="6 5"/>
      <line x1="92" y1="98" x2="92" y2="176" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
      <line x1="448" y1="98" x2="448" y2="176" stroke="#1e293b" stroke-width="3" stroke-linecap="round"/>
      <circle cx="92" cy="134" r="4.5" fill="#0f172a"/><circle cx="448" cy="134" r="4.5" fill="#0f172a"/>
      <text x="86" y="200" fill="#334155" font-size="19" font-weight="700">A</text>
      <text x="442" y="200" fill="#334155" font-size="19" font-weight="700">B</text>
      <!-- Linha de cota da trena -->
      <line x1="92" y1="134" x2="448" y2="134" stroke="#0f172a" stroke-width="2.6"/>
      <polygon points="94,134 108,127 108,141" fill="#0f172a"/>
      <polygon points="446,134 432,127 432,141" fill="#0f172a"/>
      <!-- Medida dada (azul) acima e destino ? (vermelho) abaixo -->
      <text x="270" y="114" text-anchor="middle" fill="#1d4ed8" font-size="30" font-weight="700">${givenTxt}</text>
      <text x="270" y="182" text-anchor="middle" fill="#dc2626" font-size="30" font-weight="700">? ${toU}</text>
    </svg>`,
  };
}

/** Tipo 4 — Desafio Sexagesimal: Zênite em GMS → Ângulo de elevação α = 90° - Z em graus decimais */
export function genZenithGmsChallenge() {
  const g = rndInt(36, 76);
  // Segundos em múltiplos de 90" (00" ou 30") garantindo α decimal limpo
  const extraSec = rndInt(1, 39) * 90;
  const m = Math.floor(extraSec / 60);
  const s = extraSec % 60;
  const zDec = g + extraSec / 3600;
  const alphaDec = Number((90 - zDec).toFixed(4));
  const zText = `${g}° ${pad2(m)}' ${pad2(s)}"`;

  const tx = 148, ty = 192, wallX = 438;
  const elevDeg = 90 - zDec;
  const dy = (wallX - tx) * Math.tan(elevDeg * DEG);
  const hitY = Math.max(36, ty - dy);
  const hitX = hitY === 36 ? tx + (ty - 36) / Math.tan(elevDeg * DEG) : wallX;

  return {
    type: 'zenith_gms', category: 'conversions', inputMode: 'single', isChallenge: true,
    title: 'Zênite em GMS → Elevação Decimal',
    prompt: 'Converta o ângulo zenital Z (em GMS) e encontre o ângulo de elevação α = ? em graus decimais.',
    unit: '°', answer: alphaDec, tol: 0.01, isDecimal: true,
    svg: `<svg viewBox="0 0 540 260" aria-label="Desafio zenital GMS para elevação decimal">
      <!-- Vertical do Zênite (0°) e linha horizontal (90°) -->
      <line x1="${tx}" y1="${ty}" x2="${tx}" y2="30" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="6 4"/>
      <polygon points="${tx},24 ${tx - 5},35 ${tx + 5},35" fill="#1d4ed8"/>
      <text x="${tx - 66}" y="42" fill="#1d4ed8" font-size="16" font-weight="700">Zênite (0°)</text>
      <line x1="${tx}" y1="${ty}" x2="${wallX}" y2="${ty}" stroke="#475569" stroke-width="2.2" stroke-dasharray="6 4"/>
      <text x="${tx + 12}" y="${ty + 20}" fill="#475569" font-size="15" font-weight="700">Horizontal (90°)</text>
      <!-- Parede de referência -->
      <line x1="${wallX}" y1="32" x2="${wallX}" y2="${ty + 26}" stroke="#334155" stroke-width="2.6"/>
      <!-- Linha de visada -->
      <line x1="${tx}" y1="${ty}" x2="${hitX.toFixed(1)}" y2="${hitY.toFixed(1)}" stroke="#0f172a" stroke-width="2.8" stroke-linecap="round"/>
      <circle cx="${tx}" cy="${ty}" r="4.5" fill="#0f172a"/>
      <!-- Arco Z (azul) e arco α (vermelho) -->
      <path d="${arcPath(tx, ty, 52, -90, -elevDeg)}" fill="none" stroke="#1d4ed8" stroke-width="3.2"/>
      <text x="${tx + 24}" y="${ty - 64}" fill="#1d4ed8" font-size="21" font-weight="700">Z = ${zText}</text>
      <path d="${arcPath(tx, ty, 84, -elevDeg, 0)}" fill="none" stroke="#dc2626" stroke-width="3.6"/>
      <text x="${tx + 96}" y="${ty - 16}" fill="#dc2626" font-size="25" font-weight="700">α = ? °</text>
    </svg>`,
  };
}
