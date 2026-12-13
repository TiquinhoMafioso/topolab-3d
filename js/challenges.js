import { WORLD_SIZE } from './terrain.js';

/**
 * Módulo de Desafios Didáticos do TopoLab 3D:
 * - Desafio 1: Platô de Edificação (nivelamento dentro de tolerância + equilíbrio de corte/aterro)
 * - Desafio 2: Acesso em Rampa (declividade média e local dentro do limite configurado)
 */

export const PLATEAU_ZONE = {
  uMin: 0.375, // 45 m
  uMax: 0.625, // 75 m (largura 30 m)
  vMin: 0.40,  // 48 m
  vMax: 0.60,  // 72 m (profundidade 24 m)
  widthMeters: 30,
  depthMeters: 24,
  toleranceMeters: 0.6,
  maxImbalanceRatio: 0.28,
  maxImbalanceVolume: 350,
};

export const RAMP_PATH = {
  p1: { u: 0.16, v: 0.76, label: 'P1' },
  p2: { u: 0.76, v: 0.32, label: 'P2' },
  corridorWidthMeters: 10,
};

/**
 * Calcula a cota alvo ideal (média do terreno original dentro da área do platô)
 * para possibilitar compensação de terra próxima de zero.
 */
export function getPlateauTargetElevation(terrain) {
  const { uMin, uMax, vMin, vMax } = PLATEAU_ZONE;
  const stepsU = 15;
  const stepsV = 12;
  let sum = 0;
  let count = 0;

  for (let j = 0; j <= stepsV; j++) {
    const v = vMin + (vMax - vMin) * (j / stepsV);
    for (let i = 0; i <= stepsU; i++) {
      const u = uMin + (uMax - uMin) * (i / stepsU);
      sum += terrain.sampleOriginal(u, v);
      count++;
    }
  }

  return Math.round((sum / count) * 2) / 2;
}

/**
 * Avalia o estado atual do desafio selecionado.
 * @param {'free'|'plateau'|'ramp'} mode
 * @param {import('./terrain.js').TerrainModel} terrain
 * @param {object} stats Resultado de terrain.getStats()
 * @param {number} rampSlopeLimit Limite configurado de declividade média (%)
 */
export function evaluateChallenge(mode, terrain, stats, rampSlopeLimit = 12) {
  if (mode === 'plateau') {
    const targetH = getPlateauTargetElevation(terrain);
    const { uMin, uMax, vMin, vMax, toleranceMeters, maxImbalanceRatio, maxImbalanceVolume } = PLATEAU_ZONE;

    const stepsU = 18;
    const stepsV = 14;
    let totalSamples = 0;
    let withinTol = 0;
    let maxDev = 0;
    let sumH = 0;

    for (let j = 0; j <= stepsV; j++) {
      const v = vMin + (vMax - vMin) * (j / stepsV);
      for (let i = 0; i <= stepsU; i++) {
        const u = uMin + (uMax - uMin) * (i / stepsU);
        const h = terrain.sampleCurrent(u, v);
        const dev = Math.abs(h - targetH);
        if (dev <= toleranceMeters) withinTol++;
        if (dev > maxDev) maxDev = dev;
        sumH += h;
        totalSamples++;
      }
    }

    const flatPct = (withinTol / totalSamples) * 100;
    const meanH = sumH / totalSamples;
    const absNet = Math.abs(stats.netVol);
    const imbalanceRatio = stats.totalVol > 1 ? absNet / stats.totalVol : 0;

    const flatOk = flatPct >= 92 && maxDev <= toleranceMeters * 1.65;
    const balanceOk = absNet <= maxImbalanceVolume || imbalanceRatio <= maxImbalanceRatio;
    const passed = flatOk && balanceOk;

    return {
      mode: 'plateau',
      title: 'Desafio 1: Platô de Edificação',
      zone: PLATEAU_ZONE,
      targetH,
      meanH,
      flatPct,
      maxDev,
      toleranceMeters,
      absNet,
      imbalanceRatio,
      flatOk,
      balanceOk,
      passed,
      summary: passed
        ? `Platô nivelado em ${targetH.toFixed(1)} m com equilíbrio de terra aprovado!`
        : !flatOk
          ? `Nivele a área demarcada (${PLATEAU_ZONE.widthMeters}×${PLATEAU_ZONE.depthMeters} m) na cota ${targetH.toFixed(1)} m (±${toleranceMeters.toFixed(1)} m).`
          : `Platô nivelado! Agora reduza o desequilíbrio entre Corte e Aterro para equilibrar o balanço.`,
    };
  }

  if (mode === 'ramp') {
    const { p1, p2, corridorWidthMeters } = RAMP_PATH;
    const dx = (p2.u - p1.u) * WORLD_SIZE;
    const dy = (p2.v - p1.v) * WORLD_SIZE;
    const totalDist = Math.hypot(dx, dy);

    const numSamples = 36;
    const heights = new Float32Array(numSamples);
    for (let k = 0; k < numSamples; k++) {
      const t = k / (numSamples - 1);
      const u = p1.u + (p2.u - p1.u) * t;
      const v = p1.v + (p2.v - p1.v) * t;
      heights[k] = terrain.sampleCurrent(u, v);
    }

    // Declividade média dos trechos (mede inclinação real ao longo do trajeto, penalizando lombadas)
    const stepSpan = 2; // janela de ~5 m para evitar ruído pontual de célula
    const ds = (totalDist / (numSamples - 1)) * stepSpan;
    let sumSlope = 0;
    let maxLocalSlope = 0;
    let countSlopes = 0;

    for (let k = 0; k < numSamples - stepSpan; k++) {
      const dh = Math.abs(heights[k + stepSpan] - heights[k]);
      const slopePct = (dh / ds) * 100;
      sumSlope += slopePct;
      if (slopePct > maxLocalSlope) maxLocalSlope = slopePct;
      countSlopes++;
    }

    const avgSlope = countSlopes > 0 ? sumSlope / countSlopes : 0;
    const hStart = heights[0];
    const hEnd = heights[numSamples - 1];
    const netSlope = (Math.abs(hEnd - hStart) / totalDist) * 100;

    const avgOk = avgSlope <= rampSlopeLimit;
    const localLimit = rampSlopeLimit + 5;
    const localOk = maxLocalSlope <= localLimit;
    const passed = avgOk && localOk;

    return {
      mode: 'ramp',
      title: 'Desafio 2: Acesso em Rampa',
      path: RAMP_PATH,
      corridorWidthMeters,
      totalDist,
      hStart,
      hEnd,
      avgSlope,
      maxLocalSlope,
      netSlope,
      slopeLimit: rampSlopeLimit,
      localLimit,
      avgOk,
      localOk,
      passed,
      summary: passed
        ? `Rampa aprovada! Declividade média de ${avgSlope.toFixed(1)}% dentro do limite de ${rampSlopeLimit}%.`
        : !avgOk
          ? `Suavize o trajeto P1 → P2 até atingir declividade média ≤ ${rampSlopeLimit}%.`
          : `Média atingida, mas há trecho íngreme (${maxLocalSlope.toFixed(1)}% > ${localLimit}%). Suavize o pico local.`,
    };
  }

  return {
    mode: 'free',
    passed: false,
  };
}
