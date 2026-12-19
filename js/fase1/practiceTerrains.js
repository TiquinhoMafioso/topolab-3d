import * as THREE from 'three';
import { getIslandBiome, createBadNorthCottage, createNordicBoat } from './islandBiomes.js';
import {
  pointInPoly,
  createCliffStoneTexture,
  createGrassTopTexture,
  buildTerraceBlock,
  buildShorelineFoam,
} from './islandMeshBuilder.js';

/**
 * PracticeTerrains — Ilhas estilo Bad North com subidas em degraus naturais de rocha:
 *  - Sem rampas longas artificiais: cada subida é formada por blocos/patamares irregulares
 *    baixos (0,7 m a 0,95 m) encaixados rente à reentrância do paredão, escaláveis com `Espaço`
 *  - Mesma rocha com estrato contínuo em world-Y e mesmo topo gramado/beiral dos platôs
 */

export const SCENARIO_IDS = ['flat', 'mid', 'below', 'above'];
const BASE_Y = 0.9;

const BASE_ISLAND_POLY = [
  [-54, -13], [-45, -23], [-18, -24], [6, -21], [20, -13],
  [21, 11], [9, 21], [-18, 23], [-46, 21], [-55, 9],
];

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

export function createPracticeScenario(kind = null, biomeId = null) {
  const id = kind && SCENARIO_IDS.includes(kind)
    ? kind
    : SCENARIO_IDS[Math.floor(Math.random() * SCENARIO_IDS.length)];
  const biome = getIslandBiome(biomeId);

  let title, shortTag, desc, targetH, buildingBaseY, spawn, obstacles, upperBlocks, seamSpots;
  let validStationZone = null;

  if (id === 'flat') {
    targetH = Math.round((13 + Math.random() * 12) * 10) / 10;
    buildingBaseY = BASE_Y;
    title = `Ilha Plana · ${biome.name}`;
    shortTag = 'Terreno Plano';
    desc = 'Ilha nivelada com afloramento rochoso ao norte acessível pulando pelos degraus naturais de pedra (Espaço).';
    spawn = { x: -33, z: 2.5 };
    obstacles = [{ x: -20, z: 6.2, r: 1.5 }, { x: -30, z: -4.2, r: 1.5 }];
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
    desc = 'Por restrição do terreno inferior, estacione o teodolito no platô superior para realizar as visadas. Use os degraus naturais de rocha (Espaço) para descer até a base e medir D.';
    spawn = { x: -35, z: 0.5 };
    obstacles = [{ x: -42, z: -7.5, r: 1.5 }, { x: -30, z: -10.0, r: 1.5 }];
    const midPlateauPts = [[-50, -14], [-22, -15.5], [-21, 9.2], [-33, 10.2], [-49, 9.8]];
    validStationZone = {
      poly: midPlateauPts, minY: terraceY - 0.15, maxY: terraceY + 0.15,
      reason: 'Área inferior interditada para estação. Posicione o teodolito em qualquer ponto do platô superior.',
    };
    upperBlocks = [
      { pts: midPlateauPts, bottomY: 0.1, topY: terraceY, cornerR: 3.0 },
      // Esporão rochoso flanqueando a esquerda da reentrância (como "Roca"!)
      { pts: [[-49, 10.0], [-39.5, 10.2], [-39, 16.0], [-47.5, 15.8]], bottomY: 0.1, topY: terraceY + 0.7, cornerR: 2.2 },
      // 5 degraus naturais irregulares abraçando a face sul em L (cada um ~0,8 m)
      ...buildNaturalSteps([
        [-19.5, 12.2, 2.7, 2.5],
        [-23.6, 13.0, 2.8, 2.6],
        [-27.8, 13.4, 2.9, 2.6],
        [-32.2, 12.8, 3.0, 2.7],
        [-33.6, 9.8, 2.9, 2.5],
      ], BASE_Y, terraceY),
    ];
    seamSpots = [[-16.8, 10.4], [-17.4, 14.8], [-25.5, 16.0], [-37.6, 14.5], [-30.0, 9.8]];
  } else if (id === 'below') {
    targetH = Math.round((12 + Math.random() * 10) * 10) / 10;
    const hillY = Math.round((4.2 + Math.random() * 0.9) * 10) / 10;
    buildingBaseY = hillY;
    title = `Ilha Acrópole · ${biome.name}`;
    shortTag = 'Teodolito Abaixo';
    desc = 'A torre coroa a falésia leste. Estacione no platô baixo, mire topo e base e suba pulando pelos degraus de rocha na encosta sul.';
    spawn = { x: -35, z: 1.0 };
    obstacles = [{ x: -27, z: -8.5, r: 1.5 }, { x: -40, z: 6.5, r: 1.5 }];
    upperBlocks = [
      { pts: [[-6.5, -13], [14.5, -11.5], [16.5, 9.5], [-6.5, 10.2]], bottomY: 0.1, topY: hillY, cornerR: 3.0 },
      // Esporão rochoso flanqueando o canto leste
      { pts: [[6.0, 9.8], [15.0, 9.6], [14.5, 15.5], [6.5, 15.5]], bottomY: 0.1, topY: hillY + 0.6, cornerR: 2.2 },
      // 4 degraus naturais em L rente à parede sul da acrópole (~0,8 m cada)
      ...buildNaturalSteps([
        [-9.2, 12.6, 2.7, 2.5],
        [-5.2, 13.4, 2.8, 2.6],
        [-0.8, 13.2, 3.0, 2.7],
        [1.4, 10.2, 2.9, 2.5],
      ], BASE_Y, hillY),
    ];
    seamSpots = [[-11.8, 11.4], [-11.5, 15.2], [-3.2, 16.2], [5.4, 14.8], [-3.0, 10.2]];
  } else {
    targetH = Math.round((7.0 + Math.random() * 2.5) * 10) / 10;
    const lookoutY = Math.round((BASE_Y + targetH + 1.8) * 10) / 10;
    const midLandingY = Math.round(((BASE_Y + lookoutY) * 0.5) * 10) / 10;
    buildingBaseY = BASE_Y;
    title = `Ilha Mirante · ${biome.name}`;
    shortTag = 'Teodolito Acima';
    desc = 'Por restrição do terreno inferior, estacione o teodolito no platô superior para realizar as visadas. Mire topo e base olhando para baixo e desça pelos degraus na face sul para medir D.';
    spawn = { x: -36, z: 0.0 };
    obstacles = [{ x: -43, z: -7.5, r: 1.5 }, { x: -39, z: 5.0, r: 1.5 }];
    const lookoutPlateauPts = [[-51, -14], [-25, -15.5], [-23, 8.2], [-49, 9.2]];
    validStationZone = {
      poly: lookoutPlateauPts, minY: lookoutY - 0.15, maxY: lookoutY + 0.15,
      reason: 'Área inferior interditada para estação. Posicione o teodolito em qualquer ponto do platô superior.',
    };
    upperBlocks = [
      { pts: lookoutPlateauPts, bottomY: 0.1, topY: lookoutY, cornerR: 3.2 },
      // Esporão rochoso esquerdo
      { pts: [[-50, 9.4], [-41, 9.6], [-40.5, 15.6], [-49, 15.4]], bottomY: 0.1, topY: lookoutY + 0.5, cornerR: 2.2 },
      // Patamar intermediário plano (meia-encosta)
      { pts: [[-30.5, 11.5], [-21.5, 11.5], [-21.5, 17.5], [-30.5, 17.5]], bottomY: 0.1, topY: midLandingY, cornerR: 2.2 },
      // 4 degraus naturais do platô baixo -> patamar intermediário (~0,9 m cada)
      ...buildNaturalSteps([
        [-7.5, 14.5, 2.7, 2.5],
        [-11.2, 15.4, 2.8, 2.5],
        [-15.2, 15.6, 2.8, 2.6],
        [-19.2, 15.0, 2.9, 2.6],
      ], BASE_Y, midLandingY),
      // 4 degraus naturais do patamar intermediário -> cume do mirante (~0,9 m cada)
      ...buildNaturalSteps([
        [-32.5, 14.8, 2.8, 2.5],
        [-36.2, 13.8, 2.9, 2.6],
        [-37.2, 10.6, 2.9, 2.5],
        [-34.2, 8.2, 2.9, 2.4],
      ], midLandingY, lookoutY),
    ];
    seamSpots = [[-5.0, 13.0], [-5.2, 17.0], [-14.0, 18.2], [-29.5, 17.8], [-39.6, 14.8]];
  }

  const phys = makePhysics(BASE_ISLAND_POLY, upperBlocks);
  const isPointInValidStationZone = (x, z, y = null) => {
    const gy = y === null ? phys.getGroundHeight(x, z) : y;
    if (gy < 0.4 || x > 16 || x < -56 || Math.abs(z) > 21) {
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
    validStationZone, isPointInValidStationZone,
    basePoly: BASE_ISLAND_POLY, upperBlocks, seamSpots, ...phys,
  };
}

function createTreeCluster(biome, x, y, z, scale = 1) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  const cols = biome.treeColors;
  if (biome.treeStyle === 'pine') {
    [[0, 0, 1.15], [-1.0, 0.7, 0.9], [0.95, 0.55, 0.95], [0.2, -0.95, 0.85]].forEach(([ox, oz, s], idx) => {
      const mat = new THREE.MeshStandardMaterial({ color: cols[idx % cols.length], roughness: 0.92, flatShading: true });
      const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15 * s * scale, 4.0 * s * scale, 7), mat);
      cone.position.set(ox * scale, 2.0 * s * scale, oz * scale);
      cone.castShadow = true;
      g.add(cone);
    });
  } else {
    [[0, 1.65, 0, 1.55], [-1.15, 1.25, 0.5, 1.15], [1.1, 1.3, 0.4, 1.2], [0.35, 1.2, -1.0, 1.1], [-0.5, 2.2, -0.25, 1.05]].forEach(([ox, oy, oz, r], idx) => {
      const mat = new THREE.MeshStandardMaterial({ color: cols[idx % cols.length], roughness: 0.94, flatShading: true });
      const sph = new THREE.Mesh(new THREE.IcosahedronGeometry(r * scale, 1), mat);
      sph.position.set(ox * scale, oy * scale, oz * scale);
      sph.castShadow = true;
      g.add(sph);
    });
  }
  return g;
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

export function buildScenarioEnvironment(worldGroup, _textures, scenario) {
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

  // Bosques + ilhotas rochosas
  scenario.obstacles.forEach((o, i) => {
    const gy = getGroundHeight(o.x, o.z);
    if (gy > 0.4) worldGroup.add(createTreeCluster(biome, o.x, gy, o.z, i === 0 ? 1.05 : 0.92));
  });
  [[-47, 5], [-46, -11], [14, 13], [15, -11]].forEach(([tx, tz]) => {
    const gy = getGroundHeight(tx, tz);
    if (gy > 0.45) worldGroup.add(createTreeCluster(biome, tx, gy, tz, 0.76));
  });

  [[-66, -12, 5.4, 2.4], [32, 16, 4.8, 2.2], [-14, -34, 5.8, 2.6]].forEach(([rx, rz, rad, h]) => {
    const pts = [
      [rx - rad, rz - rad * 0.5], [rx, rz - rad * 0.85], [rx + rad, rz - rad * 0.4],
      [rx + rad * 0.85, rz + rad * 0.6], [rx - rad * 0.4, rz + rad * 0.8],
    ];
    worldGroup.add(buildTerraceBlock(pts, -1.2, h, biome, stoneTex, grassTex, 1.8).group);
  });

  // 5. Casinha nórdica + barcos balançando na praia
  const cotX = scenario.id === 'flat' ? -33 : -41;
  const cotZ = scenario.id === 'flat' ? -16.5 : 3.5;
  const cotY = getGroundHeight(cotX, cotZ);
  if (cotY > 0.5) {
    const cot = createBadNorthCottage(biome);
    cot.position.set(cotX, cotY, cotZ);
    cot.rotation.y = 0.4;
    worldGroup.add(cot);
  }

  const boats = [];
  [[-58, 6, 0.3], [-4, 25.2, -1.2], [17, -22.5, 2.2]].forEach(([bx, bz, rot], idx) => {
    const boat = createNordicBoat(biome);
    boat.position.set(bx, 0.14, bz);
    boat.rotation.y = rot;
    worldGroup.add(boat);
    boats.push({ mesh: boat, phase: idx * 2.1 });
  });

  return {
    billboards: [],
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
