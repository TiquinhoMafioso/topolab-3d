import { WORLD_SIZE } from './terrain.js';

/**
 * Módulo de Volumes de Edificações (Passo 1)
 * - Biblioteca de edificações (BuildingLibrary)
 * - Utilitários geométricos: área, perímetro, centroide, rotação, terreno sob projeção
 * - Interseção exata de polígonos rotacionados com os cortes A-A' e B-B'
 */

export const BUILDING_PALETTE = [
  '#3b82f6', // Azul arquitetônico
  '#64748b', // Cinza concreto
  '#d97706', // Ocre / tijolo
  '#0d9488', // Verde petróleo
  '#6366f1', // Índigo
  '#e11d48', // Terracota vivo
];

export function computePolygonArea(points) {
  if (!points || points.length < 3) return 0;
  let sum = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    sum += a.x * b.y - b.x * a.y;
  }
  return Math.abs(sum) * 0.5;
}

export function computePolygonPerimeter(points) {
  if (!points || points.length < 2) return 0;
  let perim = 0;
  for (let i = 0; i < points.length; i++) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    perim += Math.hypot(b.x - a.x, b.y - a.y);
  }
  return perim;
}

/**
 * Centraliza o polígono em torno do seu centroide (0, 0) e remove vértices duplicados consecutivos.
 */
export function normalizePolygonToCentroid(points) {
  if (!points || points.length < 3) return [];

  const clean = [];
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const prev = clean[clean.length - 1];
    if (!prev || Math.hypot(p.x - prev.x, p.y - prev.y) > 0.05) {
      clean.push({ x: Number(p.x), y: Number(p.y) });
    }
  }
  if (clean.length > 2) {
    const first = clean[0];
    const last = clean[clean.length - 1];
    if (Math.hypot(first.x - last.x, first.y - last.y) <= 0.05) {
      clean.pop();
    }
  }
  if (clean.length < 3) return [];

  // Centroide ponderado por área (fallback para média simples se área degenerada)
  let signedArea2 = 0;
  let cx = 0;
  let cy = 0;
  for (let i = 0; i < clean.length; i++) {
    const a = clean[i];
    const b = clean[(i + 1) % clean.length];
    const cross = a.x * b.y - b.x * a.y;
    signedArea2 += cross;
    cx += (a.x + b.x) * cross;
    cy += (a.y + b.y) * cross;
  }

  if (Math.abs(signedArea2) > 1e-4) {
    cx /= 3 * signedArea2;
    cy /= 3 * signedArea2;
  } else {
    cx = clean.reduce((acc, p) => acc + p.x, 0) / clean.length;
    cy = clean.reduce((acc, p) => acc + p.y, 0) / clean.length;
  }

  const centered = clean.map((p) => ({
    x: Math.round((p.x - cx) * 100) / 100,
    y: Math.round((p.y - cy) * 100) / 100,
  }));

  // Garante orientação consistente (horária em coords de tela +Y para baixo => anti-horária no Shape 3D)
  if (signedArea2 < 0) {
    centered.reverse();
  }

  return centered;
}

/**
 * Transforma o polígono local de uma edificação para coordenadas do mundo [0..120] m
 * considerando posição (x, y) e rotação horária em planta (graus).
 */
export function getWorldPolygon(building) {
  const rad = ((building.rotation || 0) * Math.PI) / 180;
  const cos = Math.cos(rad);
  const sin = Math.sin(rad);

  return building.polygon.map((p) => ({
    x: building.x + (p.x * cos - p.y * sin),
    y: building.y + (p.x * sin + p.y * cos),
  }));
}

export function pointInPolygon(px, py, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const xi = poly[i].x;
    const yi = poly[i].y;
    const xj = poly[j].x;
    const yj = poly[j].y;

    const intersects =
      yi > py !== yj > py &&
      px < ((xj - xi) * (py - yi)) / (yj - yi || 1e-9) + xi;
    if (intersects) inside = !inside;
  }
  return inside;
}

/**
 * Amostra as cotas do TerrainModel sob a projeção real do edifício.
 * Retorna { minZ, maxZ, avgZ }.
 */
export function sampleTerrainUnderBuilding(building, terrain) {
  const poly = getWorldPolygon(building);
  if (poly.length < 3) {
    const h = terrain.sampleCurrent(building.x / WORLD_SIZE, building.y / WORLD_SIZE);
    return { minZ: h, maxZ: h, avgZ: h };
  }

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

  minX = Math.max(0, minX);
  maxX = Math.min(WORLD_SIZE, maxX);
  minY = Math.max(0, minY);
  maxY = Math.min(WORLD_SIZE, maxY);

  let minZ = Infinity;
  let maxZ = -Infinity;
  let sumZ = 0;
  let count = 0;

  const sampleAt = (wx, wy) => {
    const u = Math.max(0, Math.min(1, wx / WORLD_SIZE));
    const v = Math.max(0, Math.min(1, wy / WORLD_SIZE));
    const h = terrain.sampleCurrent(u, v);
    if (h < minZ) minZ = h;
    if (h > maxZ) maxZ = h;
    sumZ += h;
    count++;
  };

  // Sempre inclui os vértices e o centro
  for (const p of poly) sampleAt(p.x, p.y);
  sampleAt(building.x, building.y);

  // Malha interna densa dentro da projeção
  const span = Math.max(maxX - minX, maxY - minY);
  const step = Math.max(1.0, Math.min(2.0, span / 14));
  for (let y = minY + step * 0.5; y < maxY; y += step) {
    for (let x = minX + step * 0.5; x < maxX; x += step) {
      if (pointInPolygon(x, y, poly)) {
        sampleAt(x, y);
      }
    }
  }

  return {
    minZ,
    maxZ,
    avgZ: count > 0 ? sumZ / count : 15,
  };
}

/**
 * Calcula interseções do polígono rotacionado com o corte longitudinal A-A' (Y = ySectionMeters).
 * Retorna segmentos normalizados t0..t1 ao longo do eixo Oeste (0) -> Leste (1).
 */
export function intersectBuildingWithSectionAA(building, ySectionMeters, isSelected = false) {
  const poly = getWorldPolygon(building);
  if (poly.length < 3) return [];

  const xs = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if ((a.y <= ySectionMeters && b.y > ySectionMeters) || (b.y <= ySectionMeters && a.y > ySectionMeters)) {
      const frac = (ySectionMeters - a.y) / (b.y - a.y);
      xs.push(a.x + frac * (b.x - a.x));
    }
  }

  if (xs.length < 2) return [];
  xs.sort((a, b) => a - b);

  const totalHeight = building.floors * building.floorHeight;
  const slices = [];
  for (let i = 0; i + 1 < xs.length; i += 2) {
    const x0 = Math.max(0, Math.min(WORLD_SIZE, xs[i]));
    const x1 = Math.max(0, Math.min(WORLD_SIZE, xs[i + 1]));
    if (x1 - x0 < 0.05) continue;
    slices.push({
      id: building.id, name: building.name, color: building.color, selected: isSelected,
      supportMode: building.supportMode || 'free',
      t0: x0 / WORLD_SIZE, t1: x1 / WORLD_SIZE,
      zBase: building.z, zTop: building.z + totalHeight,
      floors: building.floors, floorHeight: building.floorHeight,
    });
  }
  return slices;
}

/**
 * Calcula interseções do polígono rotacionado com o corte transversal B-B' (X = xSectionMeters).
 * B-B' corre de Sul (y = 120 m, t = 0) para Norte (y = 0 m, t = 1).
 */
export function intersectBuildingWithSectionBB(building, xSectionMeters, isSelected = false) {
  const poly = getWorldPolygon(building);
  if (poly.length < 3) return [];

  const ys = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i];
    const b = poly[(i + 1) % poly.length];
    if ((a.x <= xSectionMeters && b.x > xSectionMeters) || (b.x <= xSectionMeters && a.x > xSectionMeters)) {
      const frac = (xSectionMeters - a.x) / (b.x - a.x);
      ys.push(a.y + frac * (b.y - a.y));
    }
  }

  if (ys.length < 2) return [];
  ys.sort((a, b) => a - b);

  const totalHeight = building.floors * building.floorHeight;
  const slices = [];
  for (let i = 0; i + 1 < ys.length; i += 2) {
    const y0 = Math.max(0, Math.min(WORLD_SIZE, ys[i]));
    const y1 = Math.max(0, Math.min(WORLD_SIZE, ys[i + 1]));
    if (y1 - y0 < 0.05) continue;
    slices.push({
      id: building.id, name: building.name, color: building.color, selected: isSelected,
      supportMode: building.supportMode || 'free',
      t0: 1 - y1 / WORLD_SIZE, t1: 1 - y0 / WORLD_SIZE,
      zBase: building.z, zTop: building.z + totalHeight,
      floors: building.floors, floorHeight: building.floorHeight,
    });
  }
  return slices;
}

export function getSectionBuildingSlices(buildings, axis, sectionMeters, selectedId = null) {
  const result = [];
  for (const b of buildings) {
    const isSel = b.id === selectedId;
    const slices =
      axis === 'AA'
        ? intersectBuildingWithSectionAA(b, sectionMeters, isSel)
        : intersectBuildingWithSectionBB(b, sectionMeters, isSel);
    for (const s of slices) result.push(s);
  }
  return result;
}

export class BuildingLibrary {
  constructor() {
    this.items = [];
    this.selectedId = null;
    this._seq = 1;
  }

  nextDefaultName() {
    const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const idx = this._seq - 1;
    const suffix = idx < letters.length ? letters[idx] : `${this._seq}`;
    return `Bloco ${suffix}`;
  }

  add(spec, terrain) {
    const id = `bld-${this._seq++}`;
    const polygon = normalizePolygonToCentroid(spec.polygon);
    const area = computePolygonArea(polygon);
    const perimeter = computePolygonPerimeter(polygon);

    const bld = {
      id,
      name: (spec.name || this.nextDefaultName()).trim() || 'Bloco',
      polygon,
      area,
      perimeter,
      floors: Math.max(1, Math.min(6, Math.round(spec.floors || 2))),
      floorHeight: Math.max(2.2, Math.min(6.0, Number(spec.floorHeight) || 3.0)),
      color: spec.color || BUILDING_PALETTE[(this.items.length) % BUILDING_PALETTE.length],
      x: typeof spec.x === 'number' ? spec.x : WORLD_SIZE / 2,
      y: typeof spec.y === 'number' ? spec.y : WORLD_SIZE / 2,
      rotation: typeof spec.rotation === 'number' ? spec.rotation : 0,
      z: 15,
      transparent3d: Boolean(spec.transparent3d),
      supportMode: spec.supportMode || 'free',
      plateauMargin: typeof spec.plateauMargin === 'number' ? spec.plateauMargin : 2,
      slopeRatio: typeof spec.slopeRatio === 'number' ? spec.slopeRatio : 1.5,
      hasPlateau: false,
    };

    if (terrain) {
      const stats = sampleTerrainUnderBuilding(bld, terrain);
      bld.z = Math.round(stats.avgZ * 10) / 10;
    }

    this.items.push(bld);
    this.selectedId = id;
    return bld;
  }

  updateGeometry(id, spec) {
    const bld = this.getById(id);
    if (!bld) return null;
    const polygon = normalizePolygonToCentroid(spec.polygon);
    if (polygon.length >= 3) {
      bld.polygon = polygon;
      bld.area = computePolygonArea(polygon);
      bld.perimeter = computePolygonPerimeter(polygon);
    }
    if (spec.name) bld.name = spec.name.trim() || bld.name;
    if (spec.floors) bld.floors = Math.max(1, Math.min(6, Math.round(spec.floors)));
    if (spec.floorHeight) bld.floorHeight = Math.max(2.2, Math.min(6.0, Number(spec.floorHeight)));
    if (spec.color) bld.color = spec.color;
    return bld;
  }

  patch(id, updates) {
    const bld = this.getById(id);
    if (!bld) return null;
    if (typeof updates.x === 'number') bld.x = Math.max(0, Math.min(WORLD_SIZE, updates.x));
    if (typeof updates.y === 'number') bld.y = Math.max(0, Math.min(WORLD_SIZE, updates.y));
    if (typeof updates.rotation === 'number') bld.rotation = ((updates.rotation % 360) + 360) % 360;
    if (typeof updates.z === 'number') bld.z = Math.max(0, Math.min(42, updates.z));
    if (typeof updates.transparent3d === 'boolean') bld.transparent3d = updates.transparent3d;
    if (updates.supportMode) bld.supportMode = updates.supportMode;
    if (typeof updates.plateauMargin === 'number') bld.plateauMargin = updates.plateauMargin;
    if (typeof updates.slopeRatio === 'number') bld.slopeRatio = updates.slopeRatio;
    return bld;
  }

  applyElevationPreset(id, mode, terrain) {
    const bld = this.getById(id);
    if (!bld || !terrain) return null;
    const { minZ, maxZ, avgZ } = sampleTerrainUnderBuilding(bld, terrain);
    const val = mode === 'max' ? maxZ : mode === 'min' ? minZ : avgZ;
    bld.z = Math.round(val * 10) / 10;
    return bld;
  }

  remove(id) {
    const idx = this.items.findIndex((b) => b.id === id);
    if (idx === -1) return false;
    this.items.splice(idx, 1);
    if (this.selectedId === id) {
      this.selectedId = this.items.length > 0 ? this.items[this.items.length - 1].id : null;
    }
    return true;
  }

  select(id) {
    this.selectedId = this.items.some((b) => b.id === id) ? id : null;
    return this.getSelected();
  }

  getById(id) {
    return this.items.find((b) => b.id === id) || null;
  }

  getSelected() {
    return this.selectedId ? this.getById(this.selectedId) : null;
  }
}
