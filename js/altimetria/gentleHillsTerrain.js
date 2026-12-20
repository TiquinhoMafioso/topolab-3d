import * as THREE from 'three';
import { getIslandBiome, createBadNorthCottage, createNordicBoat } from '../fase1/islandBiomes.js';
import { populateMapTrees } from '../field3d/treeGenerator.js';
import { populateHillsDetails } from './hillsProps.js';

/**
 * GentleHillsTerrain — Mapa "Colinas" (`id: 'hills'`) da Fase 02 (Altimetria & Mira Falante):
 * Ilha ampla e suave (~80 m × 68 m), sem paredões nem degraus, com 5 morrinhos gaussianos
 * calibrados entre 0,0 m e ~3,1 m para prática de Nível Óptico e Mira Falante de 4 m.
 */

const CENTER_X = -18;
const CENTER_Z = 0;
const RX = 41;
const RZ = 34;
const BASE_Y = 0.72;

// 5 pequenos morros suaves distribuídos pela ilha (altura total 0,0 a ~2,8 m, 100% caminháveis)
const HILLS = [
  { x: -34, z: -13, h: 1.95, sx: 11.5, sz: 10.5 },
  { x: -6,  z: -14, h: 1.55, sx: 10.5, sz: 9.8 },
  { x: -20, z: 2,   h: 1.30, sx: 10.0, sz: 9.2 },
  { x: -35, z: 14,  h: 1.75, sx: 11.2, sz: 10.2 },
  { x: -3,  z: 13,  h: 2.02, sx: 12.0, sz: 10.6 },
];

const COTTAGE_POS = { x: -46, z: -15 };
const HILLS_BOUNDS = { minX: -54, maxX: 18, minZ: -29, maxZ: 29 };

function radialNorm(x, z) {
  const dx = (x - CENTER_X) / RX;
  const dz = (z - CENTER_Z) / RZ;
  const ang = Math.atan2(dz, dx);
  // Leve irregularidade orgânica na linha costeira
  const wobble = 1 + 0.055 * Math.sin(ang * 3 + 0.6) + 0.035 * Math.cos(ang * 5 - 0.4);
  return Math.hypot(dx, dz) / wobble;
}

/** Altura exata do terreno usada tanto pela malha 3D quanto por jogador, estagiário, tripé e estacas. */
export function getGentleHillsHeight(x, z) {
  const rn = radialNorm(x, z);
  if (rn >= 1.12) return -1.8;

  let h = BASE_Y;
  for (const m of HILLS) {
    const ux = (x - m.x) / m.sx;
    const uz = (z - m.z) / m.sz;
    h += m.h * Math.exp(-0.5 * (ux * ux + uz * uz));
  }
  // Ondulação micro suave de baixa frequência
  h += 0.14 * Math.sin(x * 0.11 + z * 0.08) * Math.cos(z * 0.09);

  // Descida suave até a praia/água a partir de rn = 0.78
  if (rn > 0.78) {
    const t = Math.min(1, (rn - 0.78) / 0.30);
    const smooth = t * t * (3 - 2 * t);
    return h * (1 - smooth) + (-1.45) * smooth;
  }
  return h;
}

export function createGentleHillsScenario(biomeId = null) {
  const biome = getIslandBiome(biomeId);
  const spawn = { x: -28, z: -2 };

  const getGroundHeight = (x, z) => getGentleHillsHeight(x, z);
  const canStepTo = (_x, _z, nx, nz) => getGroundHeight(nx, nz) >= 0.48;

  const isPointInValidStationZone = (x, z, y = null) => {
    const gy = y === null ? getGroundHeight(x, z) : y;
    if (gy < 0.55 || radialNorm(x, z) > 0.84) {
      return { valid: false, reason: 'Aproxime-se um pouco mais para dentro da ilha para armar o tripé.' };
    }
    if (Math.hypot(x - COTTAGE_POS.x, z - COTTAGE_POS.z) < 4.2) {
      return { valid: false, reason: 'Afaste-se um pouco do abrigo de campo para armar o tripé.' };
    }
    return { valid: true, reason: '' };
  };

  return {
    id: 'hills',
    biome,
    title: `Ilha Colinas · ${biome.name}`,
    shortTag: 'Colinas Suaves',
    desc: 'Ilha ampla de relevo ondulado suave (0 a 3 m), calibrada para praticar leituras horizontais na Mira Falante com o Nível Óptico.',
    targetH: 8.0,
    buildingBaseY: BASE_Y,
    hideTargetBuilding: true,
    isSmoothTerrain: true,
    cottagePos: COTTAGE_POS,
    spawn,
    obstacles: [],
    validStationZone: null,
    isPointInValidStationZone,
    bounds: HILLS_BOUNDS,
    basePoly: null,
    upperBlocks: [],
    seamSpots: [],
    getGroundHeight,
    getGroundY: getGroundHeight,
    canStepTo,
  };
}

function buildHillsMesh(biome) {
  const geo = new THREE.PlaneGeometry(RX * 2.38, RZ * 2.38, 60, 50);
  geo.rotateX(-Math.PI / 2);
  geo.translate(CENTER_X, 0, CENTER_Z);

  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cSand = new THREE.Color(biome.trimHex);
  const cValley = new THREE.Color(biome.grassHex).multiplyScalar(0.84);
  const cGrass = new THREE.Color(biome.grassHex);
  const cTop = new THREE.Color(biome.grassAltHex).offsetHSL(0.01, 0.08, 0.07);
  const cDirt = new THREE.Color(biome.strataHex).lerp(cSand, 0.45);
  const cDeep = new THREE.Color(biome.rockDarkHex);
  const tmp = new THREE.Color();

  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const y = getGentleHillsHeight(x, z);
    pos.setY(i, y);

    // Inclinação local para destacar faces das colinas
    const gx = getGentleHillsHeight(x + 1.2, z) - y;
    const gz = getGentleHillsHeight(x, z + 1.2) - y;
    const slope = Math.hypot(gx, gz);

    if (y < 0.08) {
      tmp.copy(cDeep).lerp(cSand, Math.max(0, (y + 1.2) / 1.28));
    } else if (y < 0.56) {
      tmp.copy(cSand).lerp(cValley, (y - 0.08) / 0.48);
    } else {
      const k = Math.min(1, Math.max(0, (y - 0.56) / 2.05));
      if (k < 0.35) tmp.copy(cValley).lerp(cGrass, k / 0.35);
      else tmp.copy(cGrass).lerp(cTop, (k - 0.35) / 0.65);

      // Manchas sutis de terra batida nas encostas mais inclinadas e perto da casinha
      const dirtNoise = Math.sin(x * 0.24) * Math.cos(z * 0.22);
      const nearCot = Math.max(0, 1 - Math.hypot(x - COTTAGE_POS.x, z - COTTAGE_POS.z) / 11);
      const dirtMix = Math.min(0.42, Math.max(0, slope * 1.15 - 0.14) + nearCot * 0.28 + (dirtNoise > 0.72 ? 0.14 : 0));
      if (dirtMix > 0) tmp.lerp(cDirt, dirtMix);
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.94, metalness: 0.02, flatShading: true })
  );
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  return mesh;
}

function buildOvalFoam(biome) {
  const pts = [];
  for (let i = 0; i <= 48; i++) {
    const a = (i / 48) * Math.PI * 2;
    const wob = 1 + 0.055 * Math.sin(a * 3 + 0.6) + 0.035 * Math.cos(a * 5 - 0.4);
    pts.push(new THREE.Vector2(Math.cos(a) * RX * 0.92 * wob, Math.sin(a) * RZ * 0.92 * wob));
  }
  const shape = new THREE.Shape(pts);
  const ringGeo = new THREE.ShapeGeometry(shape);
  ringGeo.rotateX(Math.PI / 2);

  const waveGroup = new THREE.Group();
  waveGroup.position.set(CENTER_X, 0.05, CENTER_Z);
  const rings = [0, 0.34, 0.68].map((phase) => {
    const mat = new THREE.MeshBasicMaterial({
      color: biome.foamHex, transparent: true, opacity: 0.4, side: THREE.DoubleSide, depthWrite: false,
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    waveGroup.add(mesh);
    return { mesh, mat, phase };
  });
  return { waveGroup, rings };
}

export function buildGentleHillsEnvironment(worldGroup, scenario, options = {}) {
  while (worldGroup.children.length) worldGroup.remove(worldGroup.children[0]);
  const { biome } = scenario;

  // 1. Mar infinito enevoado
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(540, 540),
    new THREE.MeshStandardMaterial({ color: biome.seaHex, roughness: 0.72, metalness: 0.05 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(CENTER_X, 0, CENTER_Z);
  sea.receiveShadow = true;
  worldGroup.add(sea);

  // 2. Malha suave de colinas + espuma costeira
  worldGroup.add(buildHillsMesh(biome));
  const { waveGroup, rings } = buildOvalFoam(biome);
  worldGroup.add(waveGroup);

  // 3. Abrigo de campo + píer + trilha + props baixos (<= 0,80 m)
  const cotY = getGentleHillsHeight(COTTAGE_POS.x, COTTAGE_POS.z);
  const cot = createBadNorthCottage(biome);
  cot.position.set(COTTAGE_POS.x, cotY - 0.08, COTTAGE_POS.z);
  cot.rotation.y = 0.55;
  worldGroup.add(cot);
  populateHillsDetails(worldGroup, scenario, options.treeExcludePoints || []);

  // 4. Vegetação controlada (6 a 10 árvores espalhadas mais pelas bordas/vales)
  const trees = populateMapTrees(worldGroup, {
    scenario,
    biome,
    excludePoints: options.treeExcludePoints || [],
    skipFront: true,
    maxTrees: 6 + Math.floor(Math.random() * 5),
    preferEdges: true,
  });
  scenario.obstacles = trees.colliders;

  // 5. Barcos balançando ao redor da ilha
  const boats = [];
  [[-64, 10, 0.35], [-16, 39, -1.35], [27, -22, 2.25]].forEach(([bx, bz, rot], idx) => {
    const boat = createNordicBoat(biome);
    boat.position.set(bx, 0.14, bz);
    boat.rotation.y = rot;
    worldGroup.add(boat);
    boats.push({ mesh: boat, phase: idx * 2.1 });
  });

  return {
    billboards: [],
    treeColliders: trees.colliders,
    update(tSec) {
      for (const r of rings) {
        const cyc = (tSec * 0.2 + r.phase) % 1;
        const sc = 1.01 + cyc * 0.09;
        r.mesh.scale.set(sc, 1, sc);
        r.mat.opacity = Math.sin(cyc * Math.PI) * 0.34;
      }
      for (const b of boats) {
        b.mesh.position.y = 0.12 + Math.sin(tSec * 1.4 + b.phase) * 0.06;
        b.mesh.rotation.z = Math.sin(tSec * 1.1 + b.phase) * 0.045;
      }
    },
  };
}
