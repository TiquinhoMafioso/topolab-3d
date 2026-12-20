import * as THREE from 'three';
import { getIslandBiome, createNordicBoat } from '../fase1/islandBiomes.js';
import {
  pointInPoly,
  createCliffStoneTexture,
  createGrassTopTexture,
  buildTerraceBlock,
  buildShorelineFoam,
} from '../fase1/islandMeshBuilder.js';
import { populateMapTrees } from '../field3d/treeGenerator.js';
import { populateHillsDetails } from './hillsProps.js';

/**
 * GentleHillsTerrain — Mapa "Colinas" (`id: 'hills'`) no estilo Bad North de baixa altitude:
 * Ilha costeira assimétrica com enseadas, espuma branca dupla, 3 terraços baixos
 * (Orla 0,58 m -> Central 1,32 m -> Superiores 2,08 m / 2,48 m) ligados por rampas largas
 * 100% caminháveis sem pulo, calibrado para Nível Óptico e Mira Falante de 4 m (Δh máx 1,90 m).
 */

const Y_BEACH = 0.58;
const Y_MID = 1.32;
const Y_NORTH = 2.08;
const Y_EAST = 2.48;

// Contorno assimétrico com 3 enseadas orgânicas
const COAST_POLY = [
  [-52, -16], [-42, -26], [-26, -24], [-18, -29], [2, -27], [14, -18],
  [18, -4], [14, 12], [17, 22], [4, 28], [-11, 24], [-22, 29],
  [-38, 26], [-47, 17], [-43, 8], [-53, 2],
];

// Terraços baixos com forte contraste rocha escura / topo claro
const TERRACES = [
  { id: 'mid',   topY: Y_MID,   cornerR: 2.6, pts: [[-38, -13], [-4, -14], [-3, 13], [-37, 14]] },
  { id: 'north', topY: Y_NORTH, cornerR: 2.4, pts: [[-36, -24], [-10, -25], [-9, -14], [-35, -13]] },
  { id: 'east',  topY: Y_EAST,  cornerR: 2.4, pts: [[-1, -11], [12, -10], [13, 8], [-1, 9]] },
];

// Rampas largas e suaves conectando todos os níveis sem precisar pular
// axis: 'x' ou 'z', de (a0, y0) até (a1, y1), na faixa transversal [bMin, bMax]
const RAMPS = [
  { axis: 'x', a0: -44.5, a1: -37.2, bMin: -5.5, bMax: 2.5,  y0: Y_BEACH, y1: Y_MID },
  { axis: 'z', a0: 20.5,  a1: 13.0,  bMin: -23.5, bMax: -14.5, y0: Y_BEACH, y1: Y_MID },
  { axis: 'z', a0: -8.8,  a1: -14.2, bMin: -27.5, bMax: -19.5, y0: Y_MID,   y1: Y_NORTH },
  { axis: 'x', a0: -6.8,  a1: -0.6,  bMin: -5.0, bMax: 2.8,  y0: Y_MID,   y1: Y_EAST },
];

const HILLS_BOUNDS = { minX: -51, maxX: 16, minZ: -27, maxZ: 27 };
const COTTAGE_POS = { x: -31, z: 8.5 };

function sampleRampHeight(x, z) {
  for (const r of RAMPS) {
    const a = r.axis === 'x' ? x : z;
    const b = r.axis === 'x' ? z : x;
    if (b < r.bMin || b > r.bMax) continue;
    const minA = Math.min(r.a0, r.a1);
    const maxA = Math.max(r.a0, r.a1);
    if (a < minA || a > maxA) continue;
    const t = Math.max(0, Math.min(1, (a - r.a0) / (r.a1 - r.a0)));
    return r.y0 + (r.y1 - r.y0) * t;
  }
  return null;
}

/** Altura exata dos terraços, rampas e orla usada por malha, jogador, estagiário, tripé e estacas. */
export function getGentleHillsHeight(x, z) {
  const ry = sampleRampHeight(x, z);
  if (ry !== null) return ry;

  // Verifica terraços do mais alto para o mais baixo
  for (let i = TERRACES.length - 1; i >= 0; i--) {
    if (pointInPoly(x, z, TERRACES[i].pts)) return TERRACES[i].topY;
  }
  if (pointInPoly(x, z, COAST_POLY)) return Y_BEACH;
  return -1.8;
}

function makeContrastBiome(biome) {
  const darkRock = new THREE.Color(biome.rockHex).multiplyScalar(0.68).getHex();
  const deeperRock = new THREE.Color(biome.rockDarkHex).multiplyScalar(0.62).getHex();
  const darkStrata = new THREE.Color(biome.strataHex).multiplyScalar(0.58).getHex();
  return { ...biome, rockHex: darkRock, rockDarkHex: deeperRock, strataHex: darkStrata };
}

function buildSolidRampMesh(r, stoneMat, topMat, trimMat) {
  const g = new THREE.Group();
  const isX = r.axis === 'x';
  const dir = r.a1 > r.a0 ? 1 : -1;
  const len = Math.abs(r.a1 - r.a0);
  const wid = r.bMax - r.bMin;
  const midA = (r.a0 + r.a1) * 0.5;
  const midB = (r.bMin + r.bMax) * 0.5;
  const baseY = Math.min(r.y0, r.y1) - 0.55;

  // Perfil lateral trapezoidal (sólido até o solo abaixo)
  const h0 = r.y0 - baseY;
  const h1 = r.y1 - baseY;
  const shape = new THREE.Shape();
  shape.moveTo(-len * 0.5, 0);
  shape.lineTo(len * 0.5, 0);
  shape.lineTo(len * 0.5, dir > 0 ? h1 : h0);
  shape.lineTo(-len * 0.5, dir > 0 ? h0 : h1);
  shape.closePath();

  const bodyGeo = new THREE.ExtrudeGeometry(shape, { depth: wid, bevelEnabled: false });
  bodyGeo.translate(0, 0, -wid * 0.5);
  const body = new THREE.Mesh(bodyGeo, stoneMat);
  body.castShadow = true;
  body.receiveShadow = true;
  if (isX) {
    body.position.set(midA, baseY, midB);
  } else {
    body.rotation.y = -Math.PI / 2;
    body.position.set(midB, baseY, midA);
  }
  g.add(body);

  // Superfície caminhável inclinada + beiral fino
  const dy = r.y1 - r.y0;
  const slopeLen = Math.hypot(len, dy);
  const slopeAng = Math.atan2(dy, len) * (dir > 0 ? 1 : -1);
  const topGeo = new THREE.BoxGeometry(slopeLen + 0.12, 0.08, wid + 0.08);
  const top = new THREE.Mesh(topGeo, topMat);
  top.receiveShadow = true;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.16, 0.04, wid + 0.24), trimMat);
  trim.receiveShadow = true;

  const pivot = new THREE.Group();
  pivot.position.set(isX ? midA : midB, (r.y0 + r.y1) * 0.5, isX ? midB : midA);
  if (!isX) pivot.rotation.y = -Math.PI / 2;
  top.rotation.z = slopeAng;
  trim.rotation.z = slopeAng;
  trim.position.y = -0.04;
  pivot.add(top, trim);
  g.add(pivot);
  return g;
}

export function createGentleHillsScenario(biomeId = null) {
  const biome = getIslandBiome(biomeId);
  const spawn = { x: -24, z: 1.0 };
  const getGroundHeight = (x, z) => getGentleHillsHeight(x, z);

  const canStepTo = (x, z, nx, nz) => {
    const ny = getGroundHeight(nx, nz);
    if (ny < 0.45) return false;
    const cy = getGroundHeight(x, z);
    // Permite subir/descer rampas suaves e degraus baixos sem travar
    return Math.abs(ny - cy) <= 0.55;
  };

  const isPointInValidStationZone = (x, z, y = null) => {
    const gy = y === null ? getGroundHeight(x, z) : y;
    if (gy < 0.48 || !pointInPoly(x, z, COAST_POLY)) {
      return { valid: false, reason: 'Aproxime-se um pouco mais para dentro da ilha para armar o tripé.' };
    }
    if (Math.hypot(x - COTTAGE_POS.x, z - COTTAGE_POS.z) < 5.0) {
      return { valid: false, reason: 'Afaste-se um pouco das casinhas para armar o tripé.' };
    }
    return { valid: true, reason: '' };
  };

  return {
    id: 'hills',
    biome,
    title: `Ilha Colinas · ${biome.name}`,
    shortTag: 'Terraços Baixos',
    desc: 'Ilha costeira estilo Bad North com 3 terraços baixos e rampas suaves (Δh máx 1,90 m), calibrada para Nivelamento Geométrico com Nível Óptico.',
    targetH: 8.0,
    buildingBaseY: Y_MID,
    hideTargetBuilding: true,
    isSmoothTerrain: true,
    cottagePos: COTTAGE_POS,
    spawn,
    obstacles: [],
    validStationZone: null,
    isPointInValidStationZone,
    bounds: HILLS_BOUNDS,
    basePoly: COAST_POLY,
    upperBlocks: TERRACES,
    seamSpots: [],
    getGroundHeight,
    getGroundY: getGroundHeight,
    canStepTo,
  };
}

export function buildGentleHillsEnvironment(worldGroup, scenario, options = {}) {
  while (worldGroup.children.length) worldGroup.remove(worldGroup.children[0]);
  const cBiome = makeContrastBiome(scenario.biome);
  const stoneTex = createCliffStoneTexture(cBiome);
  const grassTex = createGrassTopTexture(cBiome);

  // 1. Mar infinito enevoado
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(540, 540),
    new THREE.MeshStandardMaterial({ color: cBiome.seaHex, roughness: 0.72, metalness: 0.05 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-18, 0, 0);
  sea.receiveShadow = true;
  worldGroup.add(sea);

  // 2. Orla costeira recortada (Nível 0) + linha dupla de espuma branca acompanhando as enseadas
  const beachBiome = { ...cBiome, grassHex: cBiome.trimHex, grassAltHex: cBiome.grassHex };
  const beachGrassTex = createGrassTopTexture(beachBiome);
  const baseBlock = buildTerraceBlock(COAST_POLY, -1.6, Y_BEACH, beachBiome, stoneTex, beachGrassTex, 3.8);
  worldGroup.add(baseBlock.group);

  const { waveGroup, rings } = buildShorelineFoam(baseBlock.shape, cBiome.foamHex);
  worldGroup.add(waveGroup);

  // 3. Terraços baixos (Central, Norte e Leste) com paredes escuras e beiral claro
  TERRACES.forEach((t) => {
    worldGroup.add(buildTerraceBlock(t.pts, 0.05, t.topY, cBiome, stoneTex, grassTex, t.cornerR).group);
  });

  // 4. Rampas largas e sólidas ligando todos os níveis
  const rampStoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.94, flatShading: true });
  const rampTopMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, flatShading: true });
  const rampTrimMat = new THREE.MeshStandardMaterial({ color: cBiome.trimHex, roughness: 0.95, flatShading: true });
  RAMPS.forEach((r) => worldGroup.add(buildSolidRampMesh(r, rampStoneMat, rampTopMat, rampTrimMat)));

  // 5. Ruínas costeiras, 2 casinhas brancas, vegetação nas quinas e ondulações na água
  const details = populateHillsDetails(worldGroup, scenario, cBiome, options.treeExcludePoints || []);

  // 6. Máximo 3–4 árvores só nas bordas externas (mantendo visada do Nível Óptico 100% limpa)
  const trees = populateMapTrees(worldGroup, {
    scenario,
    biome: scenario.biome,
    excludePoints: [...(options.treeExcludePoints || []), { x: COTTAGE_POS.x, z: COTTAGE_POS.z, r: 7.5 }],
    skipFront: true,
    maxTrees: 3 + Math.floor(Math.random() * 2),
    preferEdges: true,
  });
  scenario.obstacles = [...trees.colliders, ...details.colliders];

  // 7. Barcos balançando nas enseadas
  const boats = [];
  [[-56, 10, 0.4], [-10, 33, -1.2], [22, -16, 2.3]].forEach(([bx, bz, rot], idx) => {
    const boat = createNordicBoat(cBiome);
    boat.position.set(bx, 0.14, bz);
    boat.rotation.y = rot;
    worldGroup.add(boat);
    boats.push({ mesh: boat, phase: idx * 2.1 });
  });

  return {
    billboards: [],
    treeColliders: scenario.obstacles,
    update(tSec) {
      for (const r of rings) {
        const cyc = (tSec * 0.22 + r.phase) % 1;
        const sc = 1.005 + cyc * 0.08;
        r.mesh.scale.set(sc, 1, sc);
        r.mat.opacity = Math.sin(cyc * Math.PI) * 0.76;
      }
      for (const b of boats) {
        b.mesh.position.y = 0.12 + Math.sin(tSec * 1.4 + b.phase) * 0.06;
        b.mesh.rotation.z = Math.sin(tSec * 1.1 + b.phase) * 0.045;
      }
      details.update(tSec);
    },
  };
}
