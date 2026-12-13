/**
 * Marching Squares — Extração de curvas de nível (isolinhas) sobre grade 2D de altitudes.
 *
 * Recursos:
 * - Interpolação linear nas arestas de cada célula
 * - Desambiguação de casos de sela (casos 5 e 10) pela média central da célula
 * - Diferenciação entre curvas mestras (index contours) e intermediárias
 * - Encadeamento opcional de segmentos em polilinhas para rotulagem limpa das curvas mestras
 */

function interp(vA, vB, level) {
  const denom = vB - vA;
  if (Math.abs(denom) < 1e-6) return 0.5;
  const t = (level - vA) / denom;
  return t < 0 ? 0 : t > 1 ? 1 : t;
}

/**
 * Encadeia segmentos soltos [x1, y1, x2, y2] em polilinhas contínuas
 * para desenhar mais rápido e posicionar rótulos de cota nas curvas mestras.
 */
function chainSegments(segments) {
  if (segments.length === 0) return [];

  const QUANT = 1000;
  const keyOf = (x, y) => `${Math.round(x * QUANT)},${Math.round(y * QUANT)}`;

  const n = segments.length;
  const used = new Uint8Array(n);
  const adj = new Map();

  const addAdj = (key, segIdx, endIdx) => {
    let list = adj.get(key);
    if (!list) {
      list = [];
      adj.set(key, list);
    }
    list.push({ segIdx, endIdx });
  };

  for (let s = 0; s < n; s++) {
    const seg = segments[s];
    addAdj(keyOf(seg[0], seg[1]), s, 0);
    addAdj(keyOf(seg[2], seg[3]), s, 1);
  }

  const polylines = [];

  for (let s = 0; s < n; s++) {
    if (used[s]) continue;
    used[s] = 1;

    const seg = segments[s];
    const forward = [
      [seg[0], seg[1]],
      [seg[2], seg[3]],
    ];

    // Estender para frente
    while (true) {
      const tip = forward[forward.length - 1];
      const candidates = adj.get(keyOf(tip[0], tip[1]));
      if (!candidates) break;
      let next = null;
      for (let k = 0; k < candidates.length; k++) {
        if (!used[candidates[k].segIdx]) {
          next = candidates[k];
          break;
        }
      }
      if (!next) break;
      used[next.segIdx] = 1;
      const ns = segments[next.segIdx];
      if (next.endIdx === 0) {
        forward.push([ns[2], ns[3]]);
      } else {
        forward.push([ns[0], ns[1]]);
      }
    }

    // Estender para trás
    const backward = [];
    let head = forward[0];
    while (true) {
      const candidates = adj.get(keyOf(head[0], head[1]));
      if (!candidates) break;
      let next = null;
      for (let k = 0; k < candidates.length; k++) {
        if (!used[candidates[k].segIdx]) {
          next = candidates[k];
          break;
        }
      }
      if (!next) break;
      used[next.segIdx] = 1;
      const ns = segments[next.segIdx];
      const pt = next.endIdx === 0 ? [ns[2], ns[3]] : [ns[0], ns[1]];
      backward.push(pt);
      head = pt;
    }

    if (backward.length > 0) {
      backward.reverse();
      polylines.push(backward.concat(forward));
    } else {
      polylines.push(forward);
    }
  }

  return polylines;
}

/**
 * Extrai todas as curvas de nível para uma grade `heights` de tamanho `gridSize x gridSize`.
 * Coordenadas retornadas são normalizadas em [0, 1] (u, v).
 *
 * @param {Float32Array} heights
 * @param {number} gridSize
 * @param {number} interval Equidistância entre curvas intermediárias (em metros)
 * @param {number} masterEvery Quantas curvas até uma curva mestra (ex.: 5 -> a cada 5*interval)
 * @returns {Array<{ level: number, isMaster: boolean, segments: number[][], polylines: number[][][] }>}
 */
export function extractContours(heights, gridSize, interval = 1, masterEvery = 5) {
  let minH = Infinity;
  let maxH = -Infinity;
  for (let k = 0; k < heights.length; k++) {
    const h = heights[k];
    if (h < minH) minH = h;
    if (h > maxH) maxH = h;
  }

  const startLevel = Math.ceil(minH / interval) * interval;
  const endLevel = Math.floor(maxH / interval) * interval;
  const masterStep = interval * masterEvery;
  const invSpan = 1 / (gridSize - 1);

  const results = [];

  for (let level = startLevel; level <= endLevel + 1e-6; level += interval) {
    // Evitar flutuação de ponto flutuante
    const cleanLevel = Math.round(level * 100) / 100;
    const isMaster = Math.abs(cleanLevel % masterStep) < 1e-4 || Math.abs((cleanLevel % masterStep) - masterStep) < 1e-4;
    const segments = [];

    for (let j = 0; j < gridSize - 1; j++) {
      const row0 = j * gridSize;
      const row1 = (j + 1) * gridSize;

      for (let i = 0; i < gridSize - 1; i++) {
        // Cantos da célula no sentido horário:
        // v0 (TL) --- v1 (TR)
        //   |           |
        // v3 (BL) --- v2 (BR)
        const v0 = heights[row0 + i];
        const v1 = heights[row0 + i + 1];
        const v2 = heights[row1 + i + 1];
        const v3 = heights[row1 + i];

        let mask = 0;
        if (v0 >= cleanLevel) mask |= 8;
        if (v1 >= cleanLevel) mask |= 4;
        if (v2 >= cleanLevel) mask |= 2;
        if (v3 >= cleanLevel) mask |= 1;

        if (mask === 0 || mask === 15) continue;

        // Pontos interpolados nas 4 arestas em coordenadas normalizadas [0, 1]
        const top = () => [(i + interp(v0, v1, cleanLevel)) * invSpan, j * invSpan];
        const right = () => [(i + 1) * invSpan, (j + interp(v1, v2, cleanLevel)) * invSpan];
        const bottom = () => [(i + interp(v3, v2, cleanLevel)) * invSpan, (j + 1) * invSpan];
        const left = () => [i * invSpan, (j + interp(v0, v3, cleanLevel)) * invSpan];

        const pushSeg = (pA, pB) => {
          segments.push([pA[0], pA[1], pB[0], pB[1]]);
        };

        switch (mask) {
          case 1:
          case 14:
            pushSeg(left(), bottom());
            break;
          case 2:
          case 13:
            pushSeg(bottom(), right());
            break;
          case 3:
          case 12:
            pushSeg(left(), right());
            break;
          case 4:
          case 11:
            pushSeg(top(), right());
            break;
          case 6:
          case 9:
            pushSeg(top(), bottom());
            break;
          case 7:
          case 8:
            pushSeg(left(), top());
            break;
          case 5: {
            // Sela: v1 e v3 acima do nível
            const center = 0.25 * (v0 + v1 + v2 + v3);
            if (center >= cleanLevel) {
              pushSeg(left(), top());
              pushSeg(bottom(), right());
            } else {
              pushSeg(top(), right());
              pushSeg(left(), bottom());
            }
            break;
          }
          case 10: {
            // Sela: v0 e v2 acima do nível
            const center = 0.25 * (v0 + v1 + v2 + v3);
            if (center >= cleanLevel) {
              pushSeg(top(), right());
              pushSeg(left(), bottom());
            } else {
              pushSeg(left(), top());
              pushSeg(bottom(), right());
            }
            break;
          }
        }
      }
    }

    if (segments.length > 0) {
      results.push({
        level: cleanLevel,
        isMaster,
        segments,
        polylines: isMaster ? chainSegments(segments) : null,
      });
    }
  }

  return results;
}
