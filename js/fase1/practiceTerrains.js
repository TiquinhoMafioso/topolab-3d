import * as THREE from 'three';
import { getIslandBiome, createBadNorthCottage, createNordicBoat } from './islandBiomes.js';
import {
  pointInPoly,
  createCliffStoneTexture,
  createGrassTopTexture,
  buildTerraceBlock,
  buildShorelineFoam,
} from './islandMeshBuilder.js';
import { populateMapTrees } from '../field3d/treeGenerator.js';
import { createGentleHillsScenario, buildGentleHillsEnvironment } from '../altimetria/gentleHillsTerrain.js';

/**
 * PracticeTerrains — Ilhas estilo Bad North com subidas em degraus naturais de rocha:
 *  - Sem rampas longas artificiais: cada subida é formada por blocos/patamares irregulares
 *    baixos (0,7 m a 0,95 m) encaixados rente à reentrância do paredão, escaláveis com `Espaço`
 *  - Mesma rocha com estrato contínuo em world-Y e mesmo topo gramado/beiral dos platôs
 */

export const SCENARIO_IDS = ['flat', 'hills', 'mid', 'below', 'above'];
const BASE_Y = 0.9;

const BASE_ISLAND_POLY = [
  [-67, -17], [-56, -30], [-22, -31], [10, -28], [26, -18],
  [27, 15], [13, 28], [-22, 30], [-57, 28], [-68, 12],
];
const ISLAND_BOUNDS = { minX: -66, maxX: 25, minZ: -29, maxZ: 28 };

// Gera um bloco irregular orgânico (5 vértices) centrado em (cx, cz) para degraus naturais de rocha
function rockStepPoly(cx, cz, rx, rz, skew = 0.35) {
  return [
    [cx - rx, cz - rz * 0.9],
    [cx + rx * 0.95, cz - rz],
    [cx + rx * (1 + skew * 0.12), cz + rz * 0.25],
    [cx + rx * 0.85, cz + rz],
    [cx - rx * 0.92, cz + rz * 0.92],
  ];
}

// Distribui degraus irregulares de altura uniforme (≤ 1,0 m) ao longo de uma lista de centros [cx, cz, rx, rz]
function buildNaturalSteps(specs, startY, endY) {
  const count = specs.length;
  const dy = (endY - startY) / (count + 1);
  return specs.map(([cx, cz, rx, rz], i) => ({
    pts: rockStepPoly(cx, cz, rx, rz, i % 2 === 0 ? 0.4 : -0.3),
    bottomY: 0.1,
    topY: Math.round((startY + dy * (i + 1)) * 100) / 100,
    cornerR: 1.5,
    isStep: true,
    cx,
    cz,
    rx,
    rz,
  }));
}

function makePhysics(basePoly, upperBlocks) {
  const sortedBlocks = [...upperBlocks].sort((a, b) => b.topY - a.topY);

  const getGroundHeight = (x, z) => {
    for (const b of sortedBlocks) {
      if (pointInPoly(x, z, b.pts)) return b.topY;
    }
    if (pointInPoly(x, z, basePoly)) return BASE_Y;
    return -2.0;
  };

  const canStepTo = (x, z, nx, nz) => {
    const ny = getGroundHeight(nx, nz);
    if (ny < 0.4) return false;
    const cy = getGroundHeight(x, z);
    if (Math.abs(ny - cy) > 0.65) return false;
    return true;
  };

  return { getGroundHeight, getGroundY: getGroundHeight, canStepTo };
}

export function createPracticeScenario(kind = null, biomeId = null, opts = null) {
  if (kind === 'hills') return createGentleHillsScenario(biomeId, opts?.hillsVariant);
  const id = kind && SCENARIO_IDS.includes(kind)
    ? kind
    : SCENARIO_IDS[Math.floor(Math.random() * SCENARIO_IDS.length)];
  if (id === 'hills') return createGentleHillsScenario(biomeId, opts?.hillsVariant);
  const biome = getIslandBiome(biomeId);

  let title, shortTag, desc, targetH, buildingBaseY, spawn, upperBlocks, seamSpots;
  let obstacles = [];
  let validStationZone = null;

  if (id === 'flat') {
    targetH = Math.round((13 + Math.random() * 12) * 10) / 10;
    buildingBaseY = BASE_Y;
    title = `Ilha Plana · ${biome.name}`;
    shortTag = 'Terreno Plano';
    desc = 'Ilha nivelada com afloramento rochoso ao norte acessível pulando pelos degraus naturais de pedra (Espaço).';
    spawn = { x: -33, z: 2.5 };
    const bluffY = 3.5;
    upperBlocks = [
      { pts: [[-45, -20.5], [-24, -21], [-23, -13], [-46, -12.5]], bottomY: 0.1, topY: bluffY, cornerR: 2.6 },
      ...buildNaturalSteps([
        [-17.2, -14.2, 2.7, 2.4],
        [-20.8, -15.4, 2.8, 2.6],
        [-23.6, -16.2, 2.5, 2.5],
      ], BASE_Y, bluffY),
    ];
    seamSpots = [[-14.6, -13.6], [-18.2, -12.0], [-23.2, -12.8]];
  } else if (id === 'mid') {
    targetH = Math.round((14 + Math.random() * 8) * 10) / 10;
    const terraceY = Math.round(Math.min(5.6, BASE_Y + targetH * 0.34) * 10) / 10;
    buildingBaseY = BASE_Y;
    title = `Ilha Dois Platôs · ${biome.name}`;
    shortTag = 'Dois Triângulos';
    desc = 'Por restrição do terreno inferior, estacione o teodolito no platô superior para realizar as visadas. Use os degraus naturais de rocha (Espaço) para descer até a base.';
    spawn = { x: -40, z: 0.5 };
    const midPlateauPts = [[-62, -21], [-22, -22.5], [-21, 12.2], [-35, 13.5], [-61, 13.0]];
    validStationZone = {
      poly: midPlateauPts, minY: terraceY - 0.15, maxY: terraceY + 0.15,
      reason: 'Área inferior interditada para estação. Posicione o teodolito em qualquer ponto do platô superior.',
    };
    upperBlocks = [
      { pts: midPlateauPts, bottomY: 0.1, topY: terraceY, cornerR: 3.4 },
      // Esporão rochoso flanqueando a esquerda da reentrância
      { pts: [[-61, 13.2], [-48.5, 13.4], [-48, 20.5], [-59.5, 20.2]], bottomY: 0.1, topY: terraceY + 0.7, cornerR: 2.4 },
      // 5 degraus naturais irregulares abraçando a face sul em L (cada um ~0,8 m)
      ...buildNaturalSteps([
        [-19.5, 15.6, 3.0, 2.8],
        [-24.0, 16.8, 3.2, 2.9],
        [-28.8, 17.2, 3.2, 2.9],
        [-33.8, 16.4, 3.3, 3.0],
        [-35.4, 13.2, 3.2, 2.8],
      ], BASE_Y, terraceY),
    ];
    seamSpots = [[-16.4, 13.6], [-17.2, 18.6], [-26.5, 20.2], [-41.5, 18.2], [-31.5, 13.0]];
  } else if (id === 'below') {
    targetH = Math.round((12 + Math.random() * 10) * 10) / 10;
    const hillY = Math.round((4.2 + Math.random() * 0.9) * 10) / 10;
    buildingBaseY = hillY;
    title = `Ilha Acrópole · ${biome.name}`;
    shortTag = 'Teodolito Abaixo';
    desc = 'A torre coroa a falésia leste. Estacione no platô baixo, mire topo e base e suba pulando pelos degraus de rocha na encosta sul.';
    spawn = { x: -40, z: 1.0 };
    upperBlocks = [
      { pts: [[-7.5, -19.5], [19.5, -17.5], [21.5, 13.0], [-7.5, 14.0]], bottomY: 0.1, topY: hillY, cornerR: 3.4 },
      // Esporão rochoso flanqueando o canto leste
      { pts: [[8.5, 13.6], [19.5, 13.4], [19.0, 20.8], [9.0, 20.8]], bottomY: 0.1, topY: hillY + 0.6, cornerR: 2.4 },
      // 4 degraus naturais em L rente à parede sul da acrópole (~0,8 m cada)
      ...buildNaturalSteps([
        [-10.2, 16.8, 3.0, 2.8],
        [-5.6, 17.8, 3.2, 2.9],
        [-0.8, 17.5, 3.3, 3.0],
        [1.8, 14.0, 3.2, 2.8],
      ], BASE_Y, hillY),
    ];
    seamSpots = [[-13.0, 15.2], [-12.6, 19.8], [-3.2, 21.0], [7.2, 19.6], [-3.2, 14.0]];
  } else {
    targetH = Math.round((7.0 + Math.random() * 2.5) * 10) / 10;
    const lookoutY = Math.round((BASE_Y + targetH + 1.8) * 10) / 10;
    const midLandingY = Math.round(((BASE_Y + lookoutY) * 0.5) * 10) / 10;
    buildingBaseY = BASE_Y;
    title = `Ilha Mirante · ${biome.name}`;
    shortTag = 'Teodolito Acima';
    desc = 'Por restrição do terreno inferior, estacione o teodolito no platô superior para realizar as visadas. Mire topo e base olhando para baixo e desça pelos degraus na face sul.';
    spawn = { x: -41, z: 0.0 };
    const lookoutPlateauPts = [[-63, -20.5], [-25, -22.0], [-23, 10.5], [-61, 11.8]];
    validStationZone = {
      poly: lookoutPlateauPts, minY: lookoutY - 0.15, maxY: lookoutY + 0.15,
      reason: 'Área inferior interditada para estação. Posicione o teodolito em qualquer ponto do platô superior.',
    };
    upperBlocks = [
      { pts: lookoutPlateauPts, bottomY: 0.1, topY: lookoutY, cornerR: 3.5 },
      // Esporão rochoso esquerdo
      { pts: [[-62, 12.0], [-50, 12.2], [-49.5, 19.6], [-60.5, 19.4]], bottomY: 0.1, topY: lookoutY + 0.5, cornerR: 2.4 },
      // Patamar intermediário amplo (meia-encosta)
      { pts: [[-35.0, 14.8], [-22.0, 14.8], [-22.0, 23.0], [-35.0, 23.0]], bottomY: 0.1, topY: midLandingY, cornerR: 2.4, isLanding: true },
      // 4 degraus naturais do platô baixo -> patamar intermediário (~0,9 m cada)
      ...buildNaturalSteps([
        [-6.5, 18.2, 3.0, 2.8],
        [-10.6, 19.4, 3.1, 2.8],
        [-14.8, 19.8, 3.2, 2.9],
        [-19.2, 19.2, 3.2, 2.9],
      ], BASE_Y, midLandingY),
      // 4 degraus naturais do patamar intermediário -> cume do mirante (~0,9 m cada)
      ...buildNaturalSteps([
        [-37.4, 19.2, 3.1, 2.8],
        [-41.5, 17.6, 3.2, 2.9],
        [-42.2, 14.2, 3.2, 2.8],
        [-39.0, 11.4, 3.2, 2.7],
      ], midLandingY, lookoutY),
    ];
    seamSpots = [[-4.2, 16.5], [-4.5, 21.0], [-14.2, 22.8], [-35.2, 23.2], [-45.5, 18.8]];
  }

  const phys = makePhysics(BASE_ISLAND_POLY, upperBlocks);
  const isPointInValidStationZone = (x, z, y = null) => {
    const gy = y === null ? phys.getGroundHeight(x, z) : y;
    if (gy < 0.4 || x > ISLAND_BOUNDS.maxX || x < ISLAND_BOUNDS.minX || z < ISLAND_BOUNDS.minZ || z > ISLAND_BOUNDS.maxZ) {
      return { valid: false, reason: 'Aproxime-se um pouco mais para dentro da área de medição para abrir o tripé.' };
    }
    if (validStationZone) {
      const inPoly = pointInPoly(x, z, validStationZone.poly);
      const inY = gy >= validStationZone.minY && gy <= validStationZone.maxY;
      if (!inPoly || !inY) return { valid: false, reason: validStationZone.reason };
    }
    return { valid: true, reason: '' };
  };
  return {
    id, biome, title, shortTag, desc, targetH, buildingBaseY, spawn, obstacles,
    validStationZone, isPointInValidStationZone, bounds: ISLAND_BOUNDS,
    basePoly: BASE_ISLAND_POLY, upperBlocks, seamSpots, ...phys,
  };
}

function createSeamBushAndRocks(biome, x, y, z, s = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const matA = new THREE.MeshStandardMaterial({ color: biome.grassAltHex, roughness: 0.95, flatShading: true });
  const matB = new THREE.MeshStandardMaterial({ color: biome.treeColors[2], roughness: 0.95, flatShading: true });
  const rockMat = new THREE.MeshStandardMaterial({ color: biome.strataHex, roughness: 0.94, flatShading: true });

  [[0, 0.36, 0, 0.58, matB], [-0.5, 0.26, 0.25, 0.42, matA], [0.46, 0.28, -0.22, 0.44, matB]].forEach(([ox, oy, oz, r, m]) => {
    const sp = new THREE.Mesh(new THREE.DodecahedronGeometry(r * s, 0), m);
    sp.position.set(ox * s, oy * s, oz * s);
    sp.castShadow = true;
    g.add(sp);
  });
  const pebble = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 * s, 0), rockMat);
  pebble.scale.set(1.3, 0.65, 1.0);
  pebble.position.set(0.55 * s, 0.16 * s, 0.42 * s);
  g.add(pebble);
  return g;
}

export function buildScenarioEnvironment(worldGroup, _textures, scenario, options = {}) {
  if (scenario.id === 'hills') return buildGentleHillsEnvironment(worldGroup, scenario, options);
  while (worldGroup.children.length) worldGroup.remove(worldGroup.children[0]);
  const { biome, basePoly, upperBlocks, seamSpots, getGroundHeight } = scenario;

  const stoneTex = createCliffStoneTexture(biome);
  const grassTex = createGrassTopTexture(biome);

  // 1. Mar infinito enevoado
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(520, 520),
    new THREE.MeshStandardMaterial({ color: biome.seaHex, roughness: 0.72, metalness: 0.05 })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-17, 0, 0);
  sea.receiveShadow = true;
  worldGroup.add(sea);

  // 2. Platô base afunilado + espuma concêntrica na praia
  const baseBlock = buildTerraceBlock(basePoly, -1.8, BASE_Y, biome, stoneTex, grassTex, 5.2);
  worldGroup.add(baseBlock.group);

  const { waveGroup, rings } = buildShorelineFoam(baseBlock.shape, biome.foamHex);
  worldGroup.add(waveGroup);

  // 3. Platôs superiores e degraus naturais de rocha (todos com a mesma textura/estrato/beiral!)
  upperBlocks.forEach((b) => {
    worldGroup.add(buildTerraceBlock(b.pts, b.bottomY, b.topY, biome, stoneTex, grassTex, b.cornerR).group);
  });

  // 4. Disfarce natural com arbustos e pedras nas entradas e quinas das subidas
  (seamSpots || []).forEach(([sx, sz], i) => {
    const gy = getGroundHeight(sx, sz);
    if (gy > 0.4) worldGroup.add(createSeamBushAndRocks(biome, sx, gy, sz, 0.92 + (i % 3) * 0.2));
  });

  // 4b. Árvores low-poly procedurais aleatórias (copas generosas + colisores apenas no tronco)
  const trees = populateMapTrees(worldGroup, { scenario, biome, excludePoints: options.treeExcludePoints || [] });
  scenario.obstacles = trees.colliders;

  // Ilhotas rochosas ao redor da ilha
  [[-80, -15, 6.2, 2.5], [39, 19, 5.4, 2.2], [-18, -42, 6.4, 2.6]].forEach(([rx, rz, rad, h]) => {
    const pts = [
      [rx - rad, rz - rad * 0.5], [rx, rz - rad * 0.85], [rx + rad, rz - rad * 0.4],
      [rx + rad * 0.85, rz + rad * 0.6], [rx - rad * 0.4, rz + rad * 0.8],
    ];
    worldGroup.add(buildTerraceBlock(pts, -1.2, h, biome, stoneTex, grassTex, 1.8).group);
  });

  // 5. Casinha nórdica + barcos balançando na praia
  const cotX = scenario.id === 'flat' ? -33 : -52;
  const cotZ = scenario.id === 'flat' ? -16.5 : 4.5;
  const cotY = getGroundHeight(cotX, cotZ);
  if (cotY > 0.5) {
    const cot = createBadNorthCottage(biome);
    cot.position.set(cotX, cotY, cotZ);
    cot.rotation.y = 0.4;
    worldGroup.add(cot);
  }

  const boats = [];
  [[-72, 8, 0.3], [-6, 33.5, -1.2], [24, -29.5, 2.2]].forEach(([bx, bz, rot], idx) => {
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
        const cyc = (tSec * 0.22 + r.phase) % 1;
        const sc = 1.005 + cyc * 0.085;
        r.mesh.scale.set(sc, 1, sc);
        r.mat.opacity = Math.sin(cyc * Math.PI) * 0.78;
      }
      for (const b of boats) {
        b.mesh.position.y = 0.12 + Math.sin(tSec * 1.4 + b.phase) * 0.06;
        b.mesh.rotation.z = Math.sin(tSec * 1.1 + b.phase) * 0.045;
      }
    },
  };
}
