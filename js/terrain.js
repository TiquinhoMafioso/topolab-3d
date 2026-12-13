/**
 * TerrainModel — Grade de altitudes 60x60 com presets topográficos,
 * ferramentas de escultura (Escavar, Elevar, Aplainar), interpolação bilinear,
 * extração de perfis AA' / BB' e cálculo de volumes de corte/aterro.
 */

export const GRID_SIZE = 60;
export const WORLD_SIZE = 120; // 120m x 120m
export const MIN_ELEVATION = 0;
export const MAX_ELEVATION = 42;

export const TERRAIN_PRESETS = {
  colina_vale: {
    label: 'Colina e Vale',
    description: 'Dois morros, sela topográfica e vale sinuoso',
  },
  sela: {
    label: 'Sela Topográfica',
    description: 'Dois picos simétricos conectados por um colo',
  },
  encosta: {
    label: 'Encosta e Talvegue',
    description: 'Vertente inclinada com drenagem natural',
  },
  plano: {
    label: 'Terreno Plano (15 m)',
    description: 'Superfície nivelada pronta para modelagem livre',
  },
};

export class TerrainModel {
  constructor(presetId = 'colina_vale') {
    this.gridSize = GRID_SIZE;
    this.worldSize = WORLD_SIZE;
    this.cellSize = WORLD_SIZE / (GRID_SIZE - 1);

    this.originalHeights = new Float32Array(GRID_SIZE * GRID_SIZE);
    this.heights = new Float32Array(GRID_SIZE * GRID_SIZE);

    this.presetId = presetId;
    this.flattenTarget = null;

    this.loadPreset(presetId);
  }

  /**
   * Gera a superfície topográfica inicial a partir de funções analíticas suaves.
   */
  loadPreset(presetId) {
    this.presetId = presetId;
    const N = this.gridSize;

    for (let j = 0; j < N; j++) {
      const v = j / (N - 1); // 0 (Norte) -> 1 (Sul)
      for (let i = 0; i < N; i++) {
        const u = i / (N - 1); // 0 (Oeste) -> 1 (Leste)
        const h = this._evaluatePreset(presetId, u, v);
        const idx = j * N + i;
        this.originalHeights[idx] = h;
        this.heights[idx] = h;
      }
    }
  }

  _evaluatePreset(presetId, u, v) {
    const gauss = (x, y, cx, cy, sx, sy, amp) => {
      const dx = (x - cx) / sx;
      const dy = (y - cy) / sy;
      return amp * Math.exp(-0.5 * (dx * dx + dy * dy));
    };

    let h = 15;

    if (presetId === 'colina_vale') {
      // Base suave levemente inclinada + dois morros (sela entre eles) + talvegue sinuoso
      h = 12.5 + 2.2 * (1 - u) + 1.8 * (1 - v);
      // Morro principal (Noroeste-Centro)
      h += gauss(u, v, 0.34, 0.34, 0.18, 0.17, 17.5);
      // Morro secundário (Leste-Sul)
      h += gauss(u, v, 0.72, 0.64, 0.17, 0.18, 13.8);
      // Espigão suave ligando os morros (cria sela topográfica nítida)
      h += gauss(u, v, 0.53, 0.49, 0.14, 0.10, 4.2);
      // Pequeno outeiro a Nordeste
      h += gauss(u, v, 0.78, 0.24, 0.13, 0.12, 6.5);
      // Vale / talvegue curvo no quadrante Sudoeste
      const valleyCenter = 0.26 + 0.08 * Math.sin(v * Math.PI * 1.4);
      const dv = (u - valleyCenter) / 0.13;
      const valleyMask = Math.exp(-0.5 * Math.pow((v - 0.76) / 0.28, 2));
      h -= 7.8 * Math.exp(-0.5 * dv * dv) * valleyMask;
      // Ondulação natural de baixa amplitude
      h += 0.65 * Math.sin(u * Math.PI * 3.1) * Math.cos(v * Math.PI * 2.7);
    } else if (presetId === 'sela') {
      h = 12.0;
      h += gauss(u, v, 0.32, 0.50, 0.16, 0.20, 19.0);
      h += gauss(u, v, 0.68, 0.50, 0.16, 0.20, 17.5);
      // Depressões a Norte e Sul formando sela clássica no centro
      h -= gauss(u, v, 0.50, 0.16, 0.22, 0.16, 6.2);
      h -= gauss(u, v, 0.50, 0.84, 0.22, 0.16, 6.2);
    } else if (presetId === 'encosta') {
      // Encosta de Norte (alto) para Sul (baixo) com talvegue central em V
      const baseSlope = 31.0 - 23.0 * v + 2.5 * Math.sin(u * Math.PI);
      const streamCenter = 0.5 + 0.07 * Math.sin(v * Math.PI * 2.0);
      const distStream = Math.abs(u - streamCenter);
      const gully = 7.5 * Math.exp(-distStream / 0.11) * (0.25 + 0.75 * v);
      // Pequeno platô natural no topo
      h = baseSlope - gully + gauss(u, v, 0.22, 0.28, 0.14, 0.14, 4.0);
    } else if (presetId === 'plano') {
      h = 15.0;
    }

    return Math.max(MIN_ELEVATION + 1, Math.min(MAX_ELEVATION - 4, h));
  }

  /**
   * Restaura o terreno editado para o terreno original do preset atual.
   */
  reset() {
    this.heights.set(this.originalHeights);
    this.flattenTarget = null;
  }

  /**
   * Interpolação bilinear para coordenadas normalizadas u, v ∈ [0, 1].
   */
  sampleHeight(array, u, v) {
    const N = this.gridSize;
    const cu = Math.max(0, Math.min(1, u)) * (N - 1);
    const cv = Math.max(0, Math.min(1, v)) * (N - 1);

    const i0 = Math.floor(cu);
    const j0 = Math.floor(cv);
    const i1 = Math.min(N - 1, i0 + 1);
    const j1 = Math.min(N - 1, j0 + 1);

    const fx = cu - i0;
    const fy = cv - j0;

    const h00 = array[j0 * N + i0];
    const h10 = array[j0 * N + i1];
    const h01 = array[j1 * N + i0];
    const h11 = array[j1 * N + i1];

    const top = h00 + (h10 - h00) * fx;
    const bot = h01 + (h11 - h01) * fx;
    return top + (bot - top) * fy;
  }

  sampleCurrent(u, v) {
    return this.sampleHeight(this.heights, u, v);
  }

  sampleOriginal(u, v) {
    return this.sampleHeight(this.originalHeights, u, v);
  }

  /**
   * Define a cota alvo ao iniciar um traço de Aplainar.
   */
  beginStroke(tool, u, v) {
    if (tool === 'aplainar') {
      this.flattenTarget = this.sampleCurrent(u, v);
    } else {
      this.flattenTarget = null;
    }
  }

  endStroke() {
    this.flattenTarget = null;
  }

  /**
   * Aplica o pincel no ponto normalizado (u, v).
   * @param {'escavar'|'elevar'|'aplainar'} tool
   * @param {number} u 0..1 (Oeste -> Leste)
   * @param {number} v 0..1 (Norte -> Sul)
   * @param {number} radiusMeters raio do pincel em metros
   * @param {number} intensity 0.05..1.0
   * @param {number} dt fator de tempo normalizado (~1 por frame de 16ms)
   * @returns {boolean} true se algum vértice foi alterado
   */
  applyBrush(tool, u, v, radiusMeters, intensity, dt = 1) {
    const N = this.gridSize;
    const cx = u * this.worldSize;
    const cz = v * this.worldSize;
    const r = Math.max(2, radiusMeters);
    const rSq = r * r;

    const minI = Math.max(0, Math.floor((cx - r) / this.cellSize));
    const maxI = Math.min(N - 1, Math.ceil((cx + r) / this.cellSize));
    const minJ = Math.max(0, Math.floor((cz - r) / this.cellSize));
    const maxJ = Math.min(N - 1, Math.ceil((cz + r) / this.cellSize));

    const targetH = this.flattenTarget !== null ? this.flattenTarget : this.sampleCurrent(u, v);
    const stepDelta = intensity * 0.55 * dt; // metros por passo no centro
    const flattenRate = Math.min(0.65, intensity * 0.35 * dt);

    let changed = false;

    for (let j = minJ; j <= maxJ; j++) {
      const z = j * this.cellSize;
      const dz = z - cz;
      for (let i = minI; i <= maxI; i++) {
        const x = i * this.cellSize;
        const dx = x - cx;
        const distSq = dx * dx + dz * dz;
        if (distSq >= rSq) continue;

        // Falloff suave quártico: (1 - (d/r)^2)^2
        const t = 1 - distSq / rSq;
        const weight = t * t;

        const idx = j * N + i;
        let h = this.heights[idx];

        if (tool === 'elevar') {
          h += stepDelta * weight;
        } else if (tool === 'escavar') {
          h -= stepDelta * weight;
        } else if (tool === 'aplainar') {
          h += (targetH - h) * Math.min(1, flattenRate * (0.25 + 0.75 * weight));
        }

        h = Math.max(MIN_ELEVATION, Math.min(MAX_ELEVATION, h));
        if (Math.abs(h - this.heights[idx]) > 1e-5) {
          this.heights[idx] = h;
          changed = true;
        }
      }
    }

    return changed;
  }

  /**
   * Extrai perfil longitudinal (eixo AA': Oeste -> Leste em v = posAA).
   */
  getProfileAA(posAA, samples = 120) {
    const original = new Float32Array(samples);
    const current = new Float32Array(samples);
    for (let k = 0; k < samples; k++) {
      const u = k / (samples - 1);
      original[k] = this.sampleOriginal(u, posAA);
      current[k] = this.sampleCurrent(u, posAA);
    }
    return { original, current, length: this.worldSize };
  }

  /**
   * Extrai perfil transversal (eixo BB': Sul -> Norte em u = posBB).
   */
  getProfileBB(posBB, samples = 120) {
    const original = new Float32Array(samples);
    const current = new Float32Array(samples);
    for (let k = 0; k < samples; k++) {
      const v = 1 - k / (samples - 1);
      original[k] = this.sampleOriginal(posBB, v);
      current[k] = this.sampleCurrent(posBB, v);
    }
    return { original, current, length: this.worldSize };
  }

  /**
   * Estatísticas altimétricas e volumes aproximados de corte/aterro (m³).
   */
  getStats() {
    let minH = Infinity;
    let maxH = -Infinity;
    let maxIdx = 0;
    let minIdx = 0;
    let cutVol = 0;
    let fillVol = 0;
    const cellArea = this.cellSize * this.cellSize;
    const N = this.gridSize;

    for (let k = 0; k < this.heights.length; k++) {
      const h = this.heights[k];
      if (h < minH) {
        minH = h;
        minIdx = k;
      }
      if (h > maxH) {
        maxH = h;
        maxIdx = k;
      }

      const diff = h - this.originalHeights[k];
      if (diff < -0.005) {
        cutVol += -diff * cellArea;
      } else if (diff > 0.005) {
        fillVol += diff * cellArea;
      }
    }

    const maxU = (maxIdx % N) / (N - 1);
    const maxV = Math.floor(maxIdx / N) / (N - 1);
    const minU = (minIdx % N) / (N - 1);
    const minV = Math.floor(minIdx / N) / (N - 1);

    return {
      minH,
      maxH,
      maxU,
      maxV,
      minU,
      minV,
      cutVol,
      fillVol,
      netVol: cutVol - fillVol,
      totalVol: cutVol + fillVol,
    };
  }
}

/**
 * Mapeamento hipsométrico de cor [r, g, b] (0..1) usado tanto no 3D quanto na tintura 2D.
 */
const COLOR_STOPS = [
  { h: 0,  r: 0.23, g: 0.45, b: 0.41 }, // Vale profundo / verde-azulado
  { h: 7,  r: 0.42, g: 0.62, b: 0.44 }, // Baixada verde
  { h: 14, r: 0.66, g: 0.74, b: 0.50 }, // Encosta suave verde-oliva
  { h: 21, r: 0.85, g: 0.78, b: 0.56 }, // Média encosta areia/ocre
  { h: 28, r: 0.81, g: 0.61, b: 0.44 }, // Alta encosta terracota
  { h: 35, r: 0.72, g: 0.52, b: 0.46 }, // Topo rochoso
  { h: 42, r: 0.90, g: 0.88, b: 0.85 }, // Pico elevado
];

export function elevationToRGB(h) {
  if (h <= COLOR_STOPS[0].h) {
    const s = COLOR_STOPS[0];
    return [s.r, s.g, s.b];
  }
  for (let i = 0; i < COLOR_STOPS.length - 1; i++) {
    const a = COLOR_STOPS[i];
    const b = COLOR_STOPS[i + 1];
    if (h <= b.h) {
      const t = (h - a.h) / (b.h - a.h);
      return [
        a.r + (b.r - a.r) * t,
        a.g + (b.g - a.g) * t,
        a.b + (b.b - a.b) * t,
      ];
    }
  }
  const last = COLOR_STOPS[COLOR_STOPS.length - 1];
  return [last.r, last.g, last.b];
}
