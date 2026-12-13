/**
 * PlanimetryMath — Motor matemático de Planimetria & Marco (Fase 02):
 * - Transporte de coordenadas (ΔE = D · sen(Az), ΔN = D · cos(Az))
 * - Cálculo inverso (Azimute 0°..360°, Rumo quadrante e Distância)
 * - Fechamento da poligonal e cálculo de Área por Gauss (Shoelace) com termos passo a passo
 */

export const EXAMPLE_OFFSETS = [
  { dE: 12, dN: 26 },  // P1 relativo a M0
  { dE: 44, dN: 16 },  // P2 relativo a M0
  { dE: 36, dN: -10 }, // P3 relativo a M0
];

export function normalizeAzimuth(deg) {
  const n = ((Number(deg) % 360) + 360) % 360;
  return Math.abs(n - 360) < 1e-6 ? 0 : n;
}

/**
 * Transporte direto de coordenadas a partir de um ponto (fromE, fromN)
 * dado Azimute (graus a partir do Norte, sentido horário) e Distância (m).
 */
export function transportPoint(fromE, fromN, azimuthDeg, distance) {
  const az = normalizeAzimuth(azimuthDeg);
  const rad = (az * Math.PI) / 180;
  const dE = distance * Math.sin(rad);
  const dN = distance * Math.cos(rad);
  return {
    az,
    distance,
    dE,
    dN,
    E: fromE + dE,
    N: fromN + dN,
  };
}

/**
 * Cálculo inverso entre dois pontos cartesianos A -> B.
 */
export function computeLeg(from, to) {
  const dE = to.E - from.E;
  const dN = to.N - from.N;
  const distance = Math.hypot(dE, dN);
  const az = distance > 1e-6 ? normalizeAzimuth((Math.atan2(dE, dN) * 180) / Math.PI) : 0;
  return {
    from,
    to,
    dE,
    dN,
    distance,
    az,
    bearing: azimuthToBearing(az),
  };
}

/**
 * Converte Azimute (0°..360°) em Rumo (0°..90° + quadrante NE/SE/SW/NW).
 */
export function azimuthToBearing(az) {
  const a = normalizeAzimuth(az);
  if (a <= 90) return `${a.toFixed(1)}° NE`;
  if (a <= 180) return `${(180 - a).toFixed(1)}° SE`;
  if (a <= 270) return `${(a - 180).toFixed(1)}° SW`;
  return `${(360 - a).toFixed(1)}° NW`;
}

/**
 * Calcula a área de um polígono fechado pela Fórmula de Gauss (Shoelace):
 * A = 0.5 * | Σ(E_i * N_{i+1} - N_i * E_{i+1}) |
 */
export function computeGaussArea(vertices) {
  const n = vertices.length;
  if (n < 3) {
    return { areaM2: 0, areaHa: 0, sumEN: 0, sumNE: 0, diff: 0, terms: [] };
  }

  let sumEN = 0;
  let sumNE = 0;
  const terms = [];

  for (let i = 0; i < n; i++) {
    const cur = vertices[i];
    const next = vertices[(i + 1) % n];
    const en = cur.E * next.N;
    const ne = cur.N * next.E;
    sumEN += en;
    sumNE += ne;
    terms.push({
      fromLabel: cur.label,
      toLabel: next.label,
      en,
      ne,
    });
  }

  const diff = sumEN - sumNE;
  const areaM2 = Math.abs(diff) * 0.5;
  return {
    areaM2,
    areaHa: areaM2 / 10000,
    sumEN,
    sumNE,
    diff,
    terms,
  };
}

/**
 * Monta a estrutura completa do levantamento planimétrico (vértices, trechos, perímetro e área).
 */
export function buildTraverseSurvey(marco, points, closePolygon = true) {
  const vertices = [
    { index: 0, label: 'M₀', E: marco.E, N: marco.N, isMarco: true },
    ...points.map((p, idx) => ({
      index: idx + 1,
      label: `P${idx + 1}`,
      E: p.E,
      N: p.N,
      isMarco: false,
    })),
  ];

  const legs = [];
  for (let i = 0; i < vertices.length - 1; i++) {
    const leg = computeLeg(vertices[i], vertices[i + 1]);
    legs.push({
      legIndex: i,
      label: `${vertices[i].label} → ${vertices[i + 1].label}`,
      pointIdx: i, // índice em `points[]` do destino
      isClosing: false,
      ...leg,
    });
  }

  const isClosed = Boolean(closePolygon && vertices.length >= 3);
  if (isClosed) {
    const last = vertices[vertices.length - 1];
    const closing = computeLeg(last, vertices[0]);
    legs.push({
      legIndex: legs.length,
      label: `${last.label} → M₀`,
      pointIdx: -1,
      isClosing: true,
      ...closing,
    });
  }

  const perimeter = legs.reduce((acc, l) => acc + l.distance, 0);
  const gauss = isClosed ? computeGaussArea(vertices) : computeGaussArea([]);

  // Centroide aproximado para rótulo de área dentro do polígono
  let centroidE = marco.E;
  let centroidN = marco.N;
  if (vertices.length >= 3) {
    centroidE = vertices.reduce((acc, v) => acc + v.E, 0) / vertices.length;
    centroidN = vertices.reduce((acc, v) => acc + v.N, 0) / vertices.length;
  }

  return {
    vertices,
    legs,
    isClosed,
    perimeter,
    gauss,
    centroid: { E: centroidE, N: centroidN },
  };
}
