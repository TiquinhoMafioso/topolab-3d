import * as THREE from 'three';
import { getIslandBiome, createBadNorthCottage, createNordicBoat } from './islandBiomes.js';
import {
  pointInPoly,
  createCliffStoneTexture,
  createGrassTopTexture,
  buildTerraceBlock,
  buildCarvedRamp,
  buildShorelineFoam,
} from './islandMeshBuilder.js';

/**
 * PracticeTerrains — Ilhas estilo Bad North com subidas esculpidas rente ao paredão (em "L"):
 *  - Platôs com paredes afuniladas (base mais larga que o topo) e beiral claro
 *  - Subidas tangenciais maciças abraçando a face do morro com patamares planos intermediários
 *  - Pedras e arbustos posicionados nas entradas e quinas das subidas para disfarçar emendas
 *  - Física contínua (`getGroundHeight` / `getGroundY`) + bloqueio apenas em penhascos e mar
 */

export const SCENARIO_IDS = ['flat', 'mid', 'below', 'above'];
const BASE_Y = 0.9;

const BASE_ISLAND_POLY = [
  [-54, -13], [-45, -23], [-18, -24], [6, -21], [20, -13],
  [21, 11], [9, 21], [-18, 23], [-46, 21], [-55, 9],
];

function makePhysics(basePoly, upperBlocks, ramps) {
  const sortedBlocks = [...upperBlocks].sort((a, b) => b.topY - a.topY);

  const getRampY = (x, z) => {
    for (const r of ramps) {
      if (r.axis === 'z') {
        const minZ = Math.min(r.z0, r.z1) - 0.55;
        const maxZ = Math.max(r.z0, r.z1) + 0.55;
        if (x >= r.xMin - 0.15 && x <= r.xMax + 0.15 && z >= minZ && z <= maxZ) {
          const t = Math.max(0, Math.min(1, (z - r.z0) / (r.z1 - r.z0 || 1)));
          return r.y0 + (r.y1 - r.y0) * t;
        }
      } else {
        const minX = Math.min(r.x0, r.x1) - 0.55;
        const maxX = Math.max(r.x0, r.x1) + 0.55;
        if (z >= r.zMin - 0.15 && z <= r.zMax + 0.15 && x >= minX && x <= maxX) {
          const t = Math.max(0, Math.min(1, (x - r.x0) / (r.x1 - r.x0 || 1)));
          return r.y0 + (r.y1 - r.y0) * t;
        }
      }
    }
    return null;
  };

  const getGroundHeight = (x, z) => {
    const ry = getRampY(x, z);
    if (ry !== null) return ry;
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
    if (Math.abs(ny - cy) > 0.62) return false;
    return true;
  };

  return { getGroundHeight, getGroundY: getGroundHeight, canStepTo };
}

export function createPracticeScenario(kind = null, biomeId = null) {
  const id = kind && SCENARIO_IDS.includes(kind)
    ? kind
    : SCENARIO_IDS[Math.floor(Math.random() * SCENARIO_IDS.length)];
  const biome = getIslandBiome(biomeId);

  let title, shortTag, desc, targetH, buildingBaseY, spawn, obstacles, upperBlocks, ramps, seamSpots;

  if (id === 'flat') {
    targetH = Math.round((13 + Math.random() * 12) * 10) / 10;
    buildingBaseY = BASE_Y;
    title = `Ilha Plana · ${biome.name}`;
    shortTag = 'Terreno Plano';
    desc = 'Ilha nivelada com um afloramento em falésia ao norte acessível por uma passagem tangencial esculpida na rocha.';
    spawn = { x: -33, z: 2.5 };
    obstacles = [{ x: -20, z: 6.2, r: 1.5 }, { x: -30, z: -4.2, r: 1.5 }];
    // Morro norte com reentrância abraçando a subida tangencial em 2 trechos
    upperBlocks = [
      { pts: [[-45, -20.5], [-24, -21], [-23, -13], [-46, -12.5]], bottomY: 0.1, topY: 4.6, cornerR: 2.6 },
      { pts: [[-25, -18.5], [-15, -18.5], [-14.5, -12.5], [-24.5, -12.5]], bottomY: 0.1, topY: 2.7, cornerR: 2.0 },
    ];
    ramps = [
      { axis: 'x', x0: -15.0, y0: 2.7, x1: -7.5, y1: BASE_Y, zMin: -16.8, zMax: -12.8 },
      { axis: 'x', x0: -23.5, y0: 4.6, x1: -17.5, y1: 2.7, zMin: -18.2, zMax: -14.5 },
    ];
    seamSpots = [[-7.2, -12.4], [-7.5, -17.1], [-15.2, -12.2], [-23.4, -13.0]];
  } else if (id === 'mid') {
    targetH = Math.round((15 + Math.random() * 9) * 10) / 10;
    const terraceY = Math.round(Math.min(7.2, BASE_Y + targetH * 0.38) * 10) / 10;
    const midY = Math.round(((BASE_Y + terraceY) * 0.5) * 10) / 10;
    buildingBaseY = BASE_Y;
    title = `Ilha Dois Platôs · ${biome.name}`;
    shortTag = 'Dois Triângulos';
    desc = 'Platô oeste na meia-altura da torre, com passagem em L esculpida rente ao paredão sul para descer até a base e puxar a trena horizontal.';
    spawn = { x: -35, z: 0.5 };
    obstacles = [{ x: -42, z: -7.5, r: 1.5 }, { x: -30, z: -10.0, r: 1.5 }];
    // Platô principal + ombro rochoso flanqueando a entrada (como "Roca"!) + patamar em L rente à parede
    upperBlocks = [
      { pts: [[-50, -14], [-22, -15.5], [-21, 9.5], [-33, 10.5], [-49, 10]], bottomY: 0.1, topY: terraceY, cornerR: 3.0 },
      // Ombro/esporão rochoso à esquerda da entrada formando reentrância natural
      { pts: [[-49, 10.2], [-39, 10.5], [-38.5, 16.5], [-47.5, 16.2]], bottomY: 0.1, topY: terraceY + 0.8, cornerR: 2.2 },
      // Patamar plano intermediário encaixado rente à parede sul
      { pts: [[-36.5, 10.0], [-21.5, 10.0], [-21.5, 15.6], [-36.5, 15.6]], bottomY: 0.1, topY: midY, cornerR: 2.0 },
    ];
    ramps = [
      // Trecho 1 (tangencial rente ao paredão sul, subindo do leste para o patamar)
      { axis: 'x', x0: -22.2, y0: midY, x1: -11.5, y1: BASE_Y, zMin: 10.6, zMax: 15.0 },
      // Trecho 2 (curva em L encaixada entre o ombro rochoso e o platô superior!)
      { axis: 'z', z0: 11.4, y0: midY, z1: 6.2, y1: terraceY, xMin: -36.0, xMax: -31.2 },
    ];
    seamSpots = [[-11.2, 10.3], [-11.4, 15.4], [-21.6, 15.8], [-37.6, 15.5], [-30.6, 10.6]];
  } else if (id === 'below') {
    targetH = Math.round((12 + Math.random() * 10) * 10) / 10;
    const hillY = Math.round((5.2 + Math.random() * 1.8) * 10) / 10;
    const midY = Math.round(((BASE_Y + hillY) * 0.52) * 10) / 10;
    buildingBaseY = hillY;
    title = `Ilha Acrópole · ${biome.name}`;
    shortTag = 'Teodolito Abaixo';
    desc = 'A torre coroa a falésia leste. Estacione no platô baixo, mire topo e base e suba pela passagem tangencial em L rente à face sul.';
    spawn = { x: -35, z: 1.0 };
    obstacles = [{ x: -27, z: -8.5, r: 1.5 }, { x: -40, z: 6.5, r: 1.5 }];
    upperBlocks = [
      { pts: [[-6.5, -13], [14.5, -11.5], [16.5, 9.5], [-6.5, 10.5]], bottomY: 0.1, topY: hillY, cornerR: 3.0 },
      // Esporão rochoso flanqueando o canto leste da subida
      { pts: [[5.5, 10.0], [15.0, 9.8], [14.5, 15.8], [6.0, 15.8]], bottomY: 0.1, topY: hillY + 0.6, cornerR: 2.2 },
      // Patamar intermediário encaixado rente à parede sul da acrópole
      { pts: [[-9.5, 10.0], [5.2, 10.0], [5.2, 15.5], [-9.5, 15.5]], bottomY: 0.1, topY: midY, cornerR: 2.0 },
    ];
    ramps = [
      // Trecho 1 (tangencial vindo do oeste rente à face sul)
      { axis: 'x', x0: -19.5, y0: BASE_Y, x1: -8.8, y1: midY, zMin: 10.5, zMax: 15.0 },
      // Trecho 2 (curva em L subindo rente ao esporão rochoso para a acrópole!)
      { axis: 'z', z0: 11.4, y0: midY, z1: 6.8, y1: hillY, xMin: -0.5, xMax: 4.4 },
    ];
    seamSpots = [[-19.8, 10.2], [-19.6, 15.4], [-9.2, 15.8], [5.6, 15.5], [-1.2, 10.4]];
  } else {
    targetH = Math.round((8.5 + Math.random() * 4.0) * 10) / 10;
    const lookoutY = Math.round((BASE_Y + targetH + 2.2 + Math.random() * 1.2) * 10) / 10;
    const step2Y = Math.round((BASE_Y + (lookoutY - BASE_Y) * 0.66) * 10) / 10;
    const step1Y = Math.round((BASE_Y + (lookoutY - BASE_Y) * 0.33) * 10) / 10;
    buildingBaseY = BASE_Y;
    title = `Ilha Mirante · ${biome.name}`;
    shortTag = 'Teodolito Acima';
    desc = 'Grande bastião rochoso acima da torre. Mire topo e base olhando para baixo e desça pelos terraços tangenciais esculpidos na encosta sul.';
    spawn = { x: -36, z: 0.0 };
    obstacles = [{ x: -43, z: -7.5, r: 1.5 }, { x: -39, z: 5.5, r: 1.5 }];
    upperBlocks = [
      { pts: [[-51, -14], [-25, -15.5], [-23, 8.5], [-49, 9.5]], bottomY: 0.1, topY: lookoutY, cornerR: 3.2 },
      // Esporão rochoso à esquerda da reentrância
      { pts: [[-50, 9.6], [-41, 9.8], [-40.5, 16.0], [-49, 15.8]], bottomY: 0.1, topY: lookoutY + 0.5, cornerR: 2.2 },
      // Patamar 2 rente à parede sul
      { pts: [[-40.5, 9.0], [-23.5, 9.0], [-23.5, 15.0], [-40.5, 15.0]], bottomY: 0.1, topY: step2Y, cornerR: 2.0 },
      // Patamar 1 rente à parede sudeste
      { pts: [[-18.0, 11.2], [-10.0, 11.2], [-10.0, 17.5], [-18.0, 17.5]], bottomY: 0.1, topY: step1Y, cornerR: 2.0 },
    ];
    ramps = [
      { axis: 'z', z0: 6.2, y0: lookoutY, z1: 11.2, y1: step2Y, xMin: -38.5, xMax: -33.8 },
      { axis: 'x', x0: -24.2, y0: step2Y, x1: -17.2, y1: step1Y, zMin: 11.4, zMax: 15.2 },
      { axis: 'x', x0: -10.6, y0: step1Y, x1: -2.2, y1: BASE_Y, zMin: 12.2, zMax: 16.6 },
    ];
    seamSpots = [[-2.0, 11.9], [-2.2, 17.0], [-10.5, 17.8], [-23.8, 15.4], [-39.6, 15.2]];
  }

  const phys = makePhysics(BASE_ISLAND_POLY, upperBlocks, ramps);
  return {
    id, biome, title, shortTag, desc, targetH, buildingBaseY, spawn, obstacles,
    basePoly: BASE_ISLAND_POLY, upperBlocks, ramps, seamSpots, ...phys,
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
  const { biome, basePoly, upperBlocks, ramps, seamSpots, getGroundHeight } = scenario;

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

  // 2. Platô base afunilado + ondas concêntricas na praia
  const baseBlock = buildTerraceBlock(basePoly, -1.8, BASE_Y, biome, stoneTex, grassTex, 5.2);
  worldGroup.add(baseBlock.group);

  const { waveGroup, rings } = buildShorelineFoam(baseBlock.shape, biome.foamHex);
  worldGroup.add(waveGroup);

  // 3. Platôs superiores afunilados + rampas maciças tangenciais em L rente à falésia
  upperBlocks.forEach((b) => {
    worldGroup.add(buildTerraceBlock(b.pts, b.bottomY, b.topY, biome, stoneTex, grassTex, b.cornerR).group);
  });
  ramps.forEach((r) => worldGroup.add(buildCarvedRamp(r, biome, stoneTex, grassTex)));

  // 4. Disfarce natural das emendas (pedras e arbustos nas entradas e quinas das subidas)
  (seamSpots || []).forEach(([sx, sz], i) => {
    const gy = getGroundHeight(sx, sz);
    if (gy > 0.4) worldGroup.add(createSeamBushAndRocks(biome, sx, gy, sz, 0.92 + (i % 3) * 0.2));
  });

  // Bosques + vegetação ambiente + ilhotas rochosas ao redor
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

  // 5. Casinha nórdica + barcos balançando na água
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
