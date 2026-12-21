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
import { createLighthouseConfig, buildDistantLighthouse } from './distantLighthouse3d.js';

/**
 * GentleHillsTerrain — Mapa "Colinas" (`id: 'hills'`) no estilo Bad North de baixa altitude:
 * Ilha costeira assimétrica com enseadas, espuma branca dupla e 3 terraços limpos com borda de
 * pedra (Orla 0,58 m -> Central 1,32 m -> Norte 2,08 m / Leste 2,14 m; degraus de 0,74–0,82 m
 * transponíveis com 1 pulo [Espaço]), calibrado para Nível Óptico e Mira Falante de 4 m.
 */

const Y_BEACH = 0.58;
const Y_MID = 1.32;   // +0,74 m acima da Orla
const Y_NORTH = 2.08; // +0,76 m acima do Central
const Y_EAST = 2.14;  // +0,82 m acima do Central (Δh máx 1,56 m)

// Contorno assimétrico com 3 enseadas orgânicas
const COAST_POLY = [
  [-52, -16], [-42, -26], [-26, -24], [-18, -29], [2, -27], [14, -18],
  [18, -4], [14, 12], [17, 22], [4, 28], [-11, 24], [-22, 29],
  [-38, 26], [-47, 17], [-43, 8], [-53, 2],
];

// Terraços baixos conectados (degraus de 0,74 m a 0,82 m, sem rampas)
const TERRACES = [
  { id: 'mid',   topY: Y_MID,   cornerR: 2.6, pts: [[-38, -13], [-3, -14], [-3, 13], [-37, 14]] },
  { id: 'north', topY: Y_NORTH, cornerR: 2.4, pts: [[-36, -24], [-10, -25], [-9, -13.5], [-35, -13]] },
  { id: 'east',  topY: Y_EAST,  cornerR: 2.4, pts: [[-4, -11], [12, -10], [13, 8], [-4, 9]] },
];

const HILLS_BOUNDS = { minX: -51, maxX: 16, minZ: -27, maxZ: 27 };
const COTTAGE_POS = { x: -31, z: 8.5 };

/** Altura exata dos terraços e orla usada por malha, jogador, estagiário, tripé e estacas. */
export function getGentleHillsHeight(x, z) {
  for (let i = TERRACES.length - 1; i >= 0; i--) {
    if (pointInPoly(x, z, TERRACES[i].pts)) return TERRACES[i].topY;
  }
  if (pointInPoly(x, z, COAST_POLY)) return Y_BEACH;
  return -1.8;
}

function makeContrastBiome(biome) {
  const cliff = new THREE.Color(biome.cliffHex ?? 0x7b7880).multiplyScalar(0.54).getHex();
  const strata = new THREE.Color(biome.strataHex ?? 0x585258).multiplyScalar(0.58).getHex();
  const trail = biome.trailHex ?? 0xd8cdb8;
  return { ...biome, cliffHex: cliff, strataHex: strata, trailHex: trail };
}

export function createGentleHillsScenario(biomeId = null) {
  const biome = getIslandBiome(biomeId);
  const spawn = { x: -24, z: 1.0 };
  const getGroundHeight = (x, z) => getGentleHillsHeight(x, z);

  const canStepTo = (x, z, nx, nz) => {
    const ny = getGroundHeight(nx, nz);
    if (ny < 0.45) return false;
    const cy = getGroundHeight(x, z);
    return Math.abs(ny - cy) <= 0.65;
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

  const lighthouse = createLighthouseConfig();
  return {
    id: 'hills',
    biome,
    title: `Ilha Colinas · ${biome.name}`,
    shortTag: 'Terraços Baixos + Farol',
    desc: 'Ilha costeira estilo Bad North com 3 terraços baixos e Farol distante no rochedo para Taqueometria (2 Triângulos) e Nivelamento Geométrico.',
    targetH: lighthouse.targetH,
    buildingBaseY: lighthouse.baseY,
    lighthouse,
    hideTargetBuilding: true,
    isSmoothTerrain: false,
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
  const beachBiome = { ...cBiome, grassHex: cBiome.trailHex, grassAltHex: cBiome.grassHex };
  const beachGrassTex = createGrassTopTexture(beachBiome);
  const baseBlock = buildTerraceBlock(COAST_POLY, -1.6, Y_BEACH, beachBiome, stoneTex, beachGrassTex, 3.8);
  worldGroup.add(baseBlock.group);

  const { waveGroup, rings } = buildShorelineFoam(baseBlock.shape, cBiome.foamHex);
  worldGroup.add(waveGroup);

  // 3. Terraços baixos limpos com borda de pedra (Central, Norte e Leste — sem rampas)
  TERRACES.forEach((t) => {
    worldGroup.add(buildTerraceBlock(t.pts, 0.05, t.topY, cBiome, stoneTex, grassTex, t.cornerR).group);
  });

  // 4. Ruínas costeiras, 2 casinhas brancas, vegetação nas quinas e Farol distante no rochedo
  const details = populateHillsDetails(worldGroup, scenario, cBiome, options.treeExcludePoints || []);
  const lh = scenario.lighthouse ? buildDistantLighthouse(worldGroup, cBiome, scenario.lighthouse) : null;

  // 5. Máximo 3–4 árvores só nas bordas externas (mantendo visada do Farol e do Nível 100% limpa)
  const trees = populateMapTrees(worldGroup, {
    scenario,
    biome: scenario.biome,
    excludePoints: [...(options.treeExcludePoints || []), { x: COTTAGE_POS.x, z: COTTAGE_POS.z, r: 7.5 }, { x: 10, z: -4, r: 10 }],
    skipFront: true,
    maxTrees: 3 + Math.floor(Math.random() * 2),
    preferEdges: true,
  });
  scenario.obstacles = [...trees.colliders, ...details.colliders];

  // 6. Barcos balançando nas enseadas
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
      if (lh) lh.update(tSec);
    },
  };
}
