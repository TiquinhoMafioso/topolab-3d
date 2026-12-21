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
import { createLighthouseConfig, buildDistantLighthouse, buildRnBenchmark3D } from './distantLighthouse3d.js';

/**
 * GentleHillsTerrain — Mapa único "Ilha Colinas" (`id: 'hills'`) da Fase 02 no estilo Bad North:
 * Suporta 3 perfis de relevo (`below`, `mid`, `above`) com 4–6+ terraços escaláveis por 1 pulo
 * (`0,74–0,80 m` por degrau, sem rampas) e Farol distante calibrado para os 3 regimes zenitais.
 */

const Y_BEACH = 0.58;
const STEP_H = 0.78;
const HILLS_BOUNDS = { minX: -51, maxX: 16, minZ: -27, maxZ: 27 };
const COTTAGE_POS = { x: -31, z: 12.5 };

const COAST_POLY = [
  [-52, -16], [-42, -26], [-26, -24], [-18, -29], [2, -27], [14, -18],
  [18, -4], [14, 12], [17, 22], [4, 28], [-11, 24], [-22, 29],
  [-38, 26], [-47, 17], [-43, 8], [-53, 2],
];

const rectPoly = (x1, z1, x2, z2) => [[x1, z1], [x2, z1], [x2, z2], [x1, z2]];
const shiftPoly = (pts, dx, dz) => pts.map(([x, z]) => [Number((x + dx).toFixed(1)), Number((z + dz).toFixed(1))]);

function buildTerraceLayout(variant) {
  const jx = (Math.random() - 0.5) * 2.2;
  const jz = (Math.random() - 0.5) * 2.0;

  // Base de terraços suaves (compatível com Nivelamento Geométrico em todos os perfis)
  const list = [
    { id: 'mid',   topY: Y_BEACH + STEP_H * 1, cornerR: 2.5, pts: [[-39, -15], [-2, -15], [-2, 14], [-38, 15]] },
    { id: 'north', topY: Y_BEACH + STEP_H * 2, cornerR: 2.3, pts: shiftPoly([[-36, -24], [-10, -25], [-9, -13], [-35, -12.5]], jx * 0.5, 0) },
    { id: 'east',  topY: Y_BEACH + STEP_H * 2, cornerR: 2.3, pts: [[-4, -10], [11.5, -9.5], [12.5, 8], [-4, 9]] },
    { id: 'south', topY: Y_BEACH + STEP_H * 3, cornerR: 2.1, pts: shiftPoly([[-24, 9.5], [-6, 9], [-5, 20], [-23, 20.5]], jx * 0.6, jz * 0.4) },
  ];

  if (variant === 'below') {
    // Colinas baixas (máx ~2,92 m) — garante estação sempre abaixo da falésia alta do farol
    list.push({ id: 'west_knoll', topY: Y_BEACH + STEP_H * 3, cornerR: 2.0, pts: shiftPoly([[-35, -19], [-20, -19], [-19, -7], [-34, -7]], jx * 0.4, jz * 0.4) });
    return list;
  }

  if (variant === 'mid') {
    // Colinas médias variadas (sobe em degraus de 0,78 m até ~5,26 m)
    list.push(
      { id: 'nw_3', topY: Y_BEACH + STEP_H * 3, cornerR: 2.1, pts: rectPoly(-36, -22, -13, -6) },
      { id: 'nw_4', topY: Y_BEACH + STEP_H * 4, cornerR: 2.0, pts: shiftPoly(rectPoly(-34, -20, -16, -8.5), jx * 0.4, jz * 0.3) },
      { id: 'nw_5', topY: Y_BEACH + STEP_H * 5, cornerR: 1.9, pts: shiftPoly(rectPoly(-31, -18, -19, -10.5), jx * 0.3, jz * 0.3) },
      { id: 'nw_6', topY: Y_BEACH + STEP_H * 6, cornerR: 1.8, pts: shiftPoly(rectPoly(-28, -16.5, -21, -12), jx * 0.2, jz * 0.2) },
    );
    return list;
  }

  // `above`: Colina Mirante alta em 14 degraus sucessivos puláveis (0,78 m cada -> topo em ~12,28 m)
  // Cada patamar recua um pouco formando uma subida contínua em espiral/escadaria natural até o mirante
  for (let lvl = 3; lvl <= 15; lvl++) {
    const k = lvl - 3; // 0..12
    const x1 = -44 + Math.min(11, k * 0.85);
    const x2 = -8 - Math.min(10, k * 0.78);
    const z1 = -23 + Math.min(7.5, k * 0.56);
    const z2 = 5 - Math.min(8.5, k * 0.64);
    list.push({
      id: `summit_${lvl}`,
      topY: Number((Y_BEACH + STEP_H * lvl).toFixed(2)),
      cornerR: Math.max(1.4, 2.2 - k * 0.06),
      isStep: lvl < 15,
      pts: rectPoly(Number(x1.toFixed(1)), Number(z1.toFixed(1)), Number(x2.toFixed(1)), Number(z2.toFixed(1))),
    });
  }
  return list;
}

function makeHeightFn(terraces) {
  return (x, z) => {
    for (let i = terraces.length - 1; i >= 0; i--) {
      if (pointInPoly(x, z, terraces[i].pts)) return terraces[i].topY;
    }
    if (pointInPoly(x, z, COAST_POLY)) return Y_BEACH;
    return -1.8;
  };
}

function makeContrastBiome(biome) {
  const cliff = new THREE.Color(biome.cliffHex ?? 0x7b7880).multiplyScalar(0.54).getHex();
  const strata = new THREE.Color(biome.strataHex ?? 0x585258).multiplyScalar(0.58).getHex();
  return { ...biome, cliffHex: cliff, strataHex: strata, trailHex: biome.trailHex ?? 0xd8cdb8 };
}

export function createGentleHillsScenario(biomeId = null, hillsVariant = null) {
  const biome = getIslandBiome(biomeId);
  const variant = ['below', 'mid', 'above'].includes(hillsVariant)
    ? hillsVariant
    : ['below', 'mid', 'above'][Math.floor(Math.random() * 3)];

  const terraces = buildTerraceLayout(variant);
  const getGroundHeight = makeHeightFn(terraces);
  const lighthouse = createLighthouseConfig(variant);
  const summitY = terraces[terraces.length - 1].topY;
  const spawn = variant === 'above' ? { x: -12, z: 8.5 } : { x: -24, z: 3.0 };
  const rnRaw = variant === 'above' ? { x: -25, z: -8 } : variant === 'mid' ? { x: -24, z: -13.5 } : { x: 4, z: -1 };
  const rnPos = { x: rnRaw.x, z: rnRaw.z, y: Number(getGroundHeight(rnRaw.x, rnRaw.z).toFixed(3)) };

  const canStepTo = (x, z, nx, nz) => {
    const ny = getGroundHeight(nx, nz);
    if (ny < 0.45) return false;
    return Math.abs(ny - getGroundHeight(x, z)) <= 0.65;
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

  const tagMap = { below: 'Abaixo do Farol', mid: 'Nível Intermediário', above: 'Colina Mirante' };
  return {
    id: 'hills',
    hillsVariant: variant,
    summitY,
    biome,
    title: `Ilha Colinas · ${biome.name}`,
    shortTag: tagMap[variant],
    desc: `Ilha costeira estilo Bad North (${tagMap[variant]}) com terraços escaláveis com Espaço e Farol distante no rochedo.`,
    targetH: lighthouse.targetH,
    buildingBaseY: lighthouse.baseY,
    lighthouse,
    rnPos,
    hideTargetBuilding: true,
    isSmoothTerrain: false,
    cottagePos: COTTAGE_POS,
    spawn,
    obstacles: [],
    validStationZone: null,
    isPointInValidStationZone,
    bounds: HILLS_BOUNDS,
    basePoly: COAST_POLY,
    upperBlocks: terraces,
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
  const terraces = scenario.upperBlocks || [];

  // 1. Mar infinito
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(540, 540),
    new THREE.MeshStandardMaterial({ color: cBiome.seaHex, roughness: 0.72, metalness: 0.05 })
  );
  sea.rotation.x = -Math.PI / 2; sea.position.set(-18, 0, 0); sea.receiveShadow = true;
  worldGroup.add(sea);

  // 2. Orla costeira recortada + espuma dupla
  const beachBiome = { ...cBiome, grassHex: cBiome.trailHex, grassAltHex: cBiome.grassHex };
  const baseBlock = buildTerraceBlock(COAST_POLY, -1.6, Y_BEACH, beachBiome, stoneTex, createGrassTopTexture(beachBiome), 3.8);
  worldGroup.add(baseBlock.group);

  const { waveGroup, rings } = buildShorelineFoam(baseBlock.shape, cBiome.foamHex);
  worldGroup.add(waveGroup);

  // 3. Todos os terraços do perfil sorteado (sempre com base firme até 0,05 m)
  terraces.forEach((t, idx) => {
    const botY = idx > 3 ? Math.max(0.05, t.topY - 2.6) : 0.05;
    worldGroup.add(buildTerraceBlock(t.pts, botY, t.topY, cBiome, stoneTex, grassTex, t.cornerR).group);
  });

  // 4. Ruínas costeiras, casinhas, vegetação e Farol distante calibrado
  const details = populateHillsDetails(worldGroup, scenario, cBiome, options.treeExcludePoints || []);
  const lh = scenario.lighthouse ? buildDistantLighthouse(worldGroup, cBiome, scenario.lighthouse) : null;
  if (options.rnBenchmark) buildRnBenchmark3D(worldGroup, options.rnBenchmark);

  // 5. Máximo 3–4 árvores só nas bordas externas (mantendo visada do Farol 100% limpa)
  const trees = populateMapTrees(worldGroup, {
    scenario,
    biome: scenario.biome,
    excludePoints: [...(options.treeExcludePoints || []), { x: COTTAGE_POS.x, z: COTTAGE_POS.z, r: 7.5 }, { x: 10, z: -4, r: 11 }],
    skipFront: true,
    maxTrees: 3 + Math.floor(Math.random() * 2),
    preferEdges: true,
  });
  scenario.obstacles = [...trees.colliders, ...details.colliders];

  // 6. Barcos balançando nas enseadas
  const boats = [];
  [[-56, 10, 0.4], [-10, 33, -1.2], [22, -16, 2.3]].forEach(([bx, bz, rot], idx) => {
    const boat = createNordicBoat(cBiome);
    boat.position.set(bx, 0.14, bz); boat.rotation.y = rot;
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
        r.mesh.scale.set(sc, 1, sc); r.mat.opacity = Math.sin(cyc * Math.PI) * 0.76;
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
