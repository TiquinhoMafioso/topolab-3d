import { WORLD_SIZE, MIN_ELEVATION, MAX_ELEVATION } from './terrain.js';
import {
  getWorldPolygon,
  pointInPolygon,
  sampleTerrainUnderBuilding,
} from './buildings.js';

/**
 * Módulo de Implantação e Terraplenagem de Edificações (Passo 2)
 * - Modos de apoio no terreno: 'free' (Livre), 'plinth' (Embasamento), 'pilotis' (Pilotis)
 * - Cálculo de pilares estruturais e base de embasamento sobre o TerrainModel
 * - Geração automática de platô nivelado na cota Z com talude externo (corte/aterro)
 * - Pré-visualização geométrica da folga perimetral do platô na Planta 2D
 */

export const SUPPORT_MODES = {
  free: 'Livre',
  plinth: 'Embasamento',
  pilotis: 'Pilotis',
};

function distancePointToSegment(px, py, ax, ay, bx, by) {
  const dx = bx - ax;
  const dy = by - ay;
  const lenSq = dx * dx + dy * dy;
  let t = 0;
  if (lenSq > 1e-9) {
    t = ((px - ax) * dx + (py - ay) * dy) / lenSq;
    if (t < 0) t = 0;
    else if (t > 1) t = 1;
  }
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function minEdgeDistance(px, py, poly) {
  let minD = Infinity;
  const n = poly.length;
  for (let i = 0; i < n; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % n];
    const d = distancePointToSegment(px, py, a.x, a.y, b.x, b.y);
    if (d < minD) minD = d;
  }
  return minD;
}

export function distanceOutsidePolygon(px, py, poly) {
  if (pointInPolygon(px, py, poly)) return 0;
  return minEdgeDistance(px, py, poly);
}

/**
 * Gera um polígono expandido em `margin` metros para pré-visualização
 * do perímetro de folga do platô na Planta Baixa 2D.
 */
export function getExpandedPolygon(worldPoly, margin = 2) {
  const n = worldPoly.length;
  if (n < 3 || margin <= 0) return worldPoly;

  // Verifica orientação (área assinada em coordenadas de tela +Y para baixo)
  let signed2 = 0;
  for (let i = 0; i < n; i++) {
    const a = worldPoly[i];
    const b = worldPoly[(i + 1) % n];
    signed2 += a.x * b.y - b.x * a.y;
  }
  const sign = signed2 >= 0 ? 1 : -1;

  // Normais externas unitárias de cada aresta
  const normals = [];
  for (let i = 0; i < n; i++) {
    const a = worldPoly[i];
    const b = worldPoly[(i + 1) % n];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    normals.push({
      x: (dy / len) * sign,
      y: (-dx / len) * sign,
    });
  }

  const expanded = [];
  for (let i = 0; i < n; i++) {
    const nPrev = normals[(i - 1 + n) % n];
    const nNext = normals[i];
    const mx = nPrev.x + nNext.x;
    const my = nPrev.y + nNext.y;
    const mLen = Math.hypot(mx, my);

    if (mLen < 1e-4) {
      expanded.push({
        x: worldPoly[i].x + nNext.x * margin,
        y: worldPoly[i].y + nNext.y * margin,
      });
    } else {
      const ux = mx / mLen;
      const uy = my / mLen;
      const cosHalf = Math.max(0.42, nNext.x * ux + nNext.y * uy);
      const dist = Math.min(margin * 2.2, margin / cosHalf);
      expanded.push({
        x: worldPoly[i].x + ux * dist,
        y: worldPoly[i].y + uy * dist,
      });
    }
  }
  return expanded;
}

/**
 * Calcula a geometria de apoio da edificação sobre o TerrainModel:
 * - Embasamento: cota inferior abaixo do ponto mais baixo do terreno sob a projeção.
 * - Pilotis: pilares nos vértices, divisões de borda e malha interna onde z > cotaTerreno.
 */
export function computeBuildingSupports(building, terrain) {
  const mode = building.supportMode || 'free';
  const poly = building.polygon || [];
  if (poly.length < 3 || mode === 'free') {
    return { supportMode: mode, minGroundZ: building.z, plinthBottomZ: building.z, pillars: [] };
  }

  const { minZ, maxZ, avgZ } = sampleTerrainUnderBuilding(building, terrain);
  const plinthBottomZ = Math.max(0, Math.min(building.z - 0.15, minZ - 1.5));

  if (mode === 'plinth') {
    return {
      supportMode: 'plinth',
      minGroundZ: minZ,
      maxGroundZ: maxZ,
      avgGroundZ: avgZ,
      plinthBottomZ,
      pillars: [],
    };
  }

  // Modo 'pilotis': gera pilares estruturais em coordenadas locais
  const candidates = [];
  const insetDist = 0.4;
  const maxSpan = 6.2;

  const pushUnique = (lx, ly, minSep = 1.8) => {
    for (let k = 0; k < candidates.length; k++) {
      if (Math.hypot(candidates[k].x - lx, candidates[k].y - ly) < minSep) return;
    }
    candidates.push({ x: lx, y: ly });
  };

  // 1. Vértices recuados levemente para dentro do perímetro da laje
  const insetVerts = poly.map((p) => {
    const len = Math.hypot(p.x, p.y);
    if (len <= insetDist * 2.2) return { x: p.x * 0.85, y: p.y * 0.85 };
    const scale = (len - insetDist) / len;
    return { x: p.x * scale, y: p.y * scale };
  });

  for (let i = 0; i < insetVerts.length; i++) {
    const a = insetVerts[i];
    const b = insetVerts[(i + 1) % insetVerts.length];
    pushUnique(a.x, a.y, 1.5);

    // Subdivisões intermediárias em fachadas compridas
    const edgeLen = Math.hypot(b.x - a.x, b.y - a.y);
    if (edgeLen > maxSpan) {
      const segs = Math.ceil(edgeLen / maxSpan);
      for (let s = 1; s < segs; s++) {
        const t = s / segs;
        pushUnique(a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t, 1.8);
      }
    }
  }

  // 2. Malha estrutural interna (~6 m) para plantas largas
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of poly) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const gridStep = 6.0;
  for (let y = Math.ceil(minY / gridStep) * gridStep; y < maxY; y += gridStep) {
    for (let x = Math.ceil(minX / gridStep) * gridStep; x < maxX; x += gridStep) {
      if (pointInPolygon(x, y, poly) && minEdgeDistance(x, y, poly) >= 2.2) {
        pushUnique(x, y, 2.2);
      }
    }
  }

  // 3. Projeta cada pilar no mundo e mede a cota real do terreno sob ele
  const rad = ((building.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);
  const pillars = [];

  for (const c of candidates) {
    const wx = building.x + (c.x * cos - c.y * sin);
    const wy = building.y + (c.x * sin + c.y * cos);
    const u = Math.max(0, Math.min(1, wx / WORLD_SIZE));
    const v = Math.max(0, Math.min(1, wy / WORLD_SIZE));
    const groundZ = terrain.sampleCurrent(u, v);

    if (building.z - groundZ > 0.08) {
      const bottomZ = Math.max(0, groundZ - 0.45);
      pillars.push({
        localX: c.x,
        localY: c.y,
        worldX: wx,
        worldY: wy,
        groundZ,
        bottomZ,
        topZ: building.z,
        height: building.z - bottomZ,
      });
    }
  }

  return {
    supportMode: 'pilotis',
    minGroundZ: minZ,
    maxGroundZ: maxZ,
    avgGroundZ: avgZ,
    plinthBottomZ,
    pillars,
  };
}

/**
 * Aplica terraplenagem automática criando um platô na cota `building.z` sob a edificação
 * (+ `margin` de folga perimetral) com transição em talude `1 : slopeRatio` (corte e aterro).
 * Retorna um snapshot de `terrain.heights` anterior à operação para permitir desfazer.
 */
export function applyBuildingPlateau(terrain, building, options = {}) {
  const margin = Math.max(0.5, Math.min(10, Number(options.margin) || 2));
  const slopeRatio = Math.max(0.5, Math.min(4, Number(options.slopeRatio) || 1.5));

  const prevHeights = new Float32Array(terrain.heights);
  const worldPoly = getWorldPolygon(building);
  if (worldPoly.length < 3) {
    return { changed: false, modifiedCells: 0, prevHeights, margin, slopeRatio };
  }

  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  for (const p of worldPoly) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
  }

  const N = terrain.gridSize;
  const cell = terrain.cellSize;
  const targetZ = Math.max(MIN_ELEVATION, Math.min(MAX_ELEVATION, building.z));

  // Raio máximo de alcance do talude para limitar a varredura ao necessário
  const maxReach = margin + MAX_ELEVATION * slopeRatio + cell * 2;
  const minI = Math.max(0, Math.floor((minX - maxReach) / cell));
  const maxI = Math.min(N - 1, Math.ceil((maxX + maxReach) / cell));
  const minJ = Math.max(0, Math.floor((minY - maxReach) / cell));
  const maxJ = Math.min(N - 1, Math.ceil((maxY + maxReach) / cell));

  let modifiedCells = 0;

  for (let j = minJ; j <= maxJ; j++) {
    const wy = j * cell;
    for (let i = minI; i <= maxI; i++) {
      const wx = i * cell;
      const d = distanceOutsidePolygon(wx, wy, worldPoly);
      const idx = j * N + i;
      const curH = terrain.heights[idx];
      let nextH = curH;

      if (d <= margin) {
        // Platô nivelado na cota de soleira
        nextH = targetZ;
      } else {
        // Faixa externa de transição respeitando o talude 1:slopeRatio (H:V)
        const maxDelta = (d - margin) / slopeRatio;
        if (curH > targetZ + maxDelta) {
          nextH = targetZ + maxDelta; // Talude de corte
        } else if (curH < targetZ - maxDelta) {
          nextH = targetZ - maxDelta; // Talude de aterro
        }
      }

      nextH = Math.max(MIN_ELEVATION, Math.min(MAX_ELEVATION, nextH));
      if (Math.abs(nextH - curH) > 1e-4) {
        terrain.heights[idx] = nextH;
        modifiedCells++;
      }
    }
  }

  building.hasPlateau = true;
  building.plateauMargin = margin;
  building.slopeRatio = slopeRatio;

  return {
    changed: modifiedCells > 0,
    modifiedCells,
    prevHeights,
    margin,
    slopeRatio,
  };
}
