import * as THREE from 'three';
import { pointInPoly } from '../fase1/islandMeshBuilder.js';

/**
 * TreeGenerator — Gerador procedural de árvores low-poly estilizadas com copas generosas
 * para os mapas 3D da Prática de Campo (Plana, Dois Platôs, Acrópole, Mirante).
 *
 * Recursos:
 *  - Reuso de geometrias base e cache de materiais por bioma (alta performance)
 *  - 3 portes (small, medium, large) com troncos facetados, galhos e 3–5 icosaedros de copa
 *  - 2–3 árvores grandes posicionadas estrategicamente à frente do prédio alvo sem nunca
 *    bloquear 100% das linhas de visada
 *  - Colisores leves apenas no tronco para permitir caminhar sob as copas
 */

const GROUP_NAME = 'procedural-map-trees';

// Geometrias compartilhadas (base em y = 0 para troncos/galhos)
let SHARED_GEOS = null;
function getSharedGeos() {
  if (SHARED_GEOS) return SHARED_GEOS;
  const trunk = new THREE.CylinderGeometry(0.62, 1.0, 1.0, 6);
  trunk.translate(0, 0.5, 0);
  const branch = new THREE.CylinderGeometry(0.42, 0.85, 1.0, 5);
  branch.translate(0, 0.5, 0);
  const canopy = new THREE.IcosahedronGeometry(1.0, 1);
  SHARED_GEOS = { trunk, branch, canopy };
  return SHARED_GEOS;
}

// Paletas harmonizadas por bioma (folhagem em 4 variações + tronco marrom quente)
const BIOME_PALETTES = {
  chalk:   { trunk: 0x6d4c36, leaves: [0x2f5a3e, 0x3f704c, 0x568456, 0x6f9959] },
  heather: { trunk: 0x5d4336, leaves: [0x3b4d3f, 0x4b3f4e, 0x52654c, 0x697a5a] },
  slate:   { trunk: 0x6c503a, leaves: [0x5d7a46, 0x799654, 0x92ab60, 0xadb766] },
  frost:   { trunk: 0x5a4a40, leaves: [0x26433c, 0x355b52, 0x487266, 0x62867a] },
};

const MATERIAL_CACHE = new Map();

function getBiomeMaterials(biome) {
  const key = biome?.id || 'default';
  if (MATERIAL_CACHE.has(key)) return MATERIAL_CACHE.get(key);

  const preset = BIOME_PALETTES[key];
  const trunkHex = preset ? preset.trunk : 0x6b4b35;
  const leafHexes = preset
    ? preset.leaves
    : (biome?.treeColors?.length ? biome.treeColors : [0x355c40, 0x4b7752, 0x688f56, 0x82a362]);

  const trunkMat = new THREE.MeshStandardMaterial({
    color: trunkHex,
    roughness: 0.92,
    metalness: 0.02,
    flatShading: true,
  });
  const leafMats = leafHexes.map((hex) => new THREE.MeshStandardMaterial({
    color: hex,
    roughness: 0.88,
    metalness: 0.02,
    flatShading: true,
  }));

  const bundle = { trunkMat, leafMats };
  MATERIAL_CACHE.set(key, bundle);
  return bundle;
}

const randRange = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const TIER_SPECS = {
  small: {
    trunkH: [1.85, 2.45], trunkR: [0.16, 0.21], branches: [1, 1],
    canopyCount: [3, 4], mainR: [1.15, 1.45], lobeR: [0.78, 1.12], spread: 0.85,
    colliderR: 0.42,
  },
  medium: {
    trunkH: [2.75, 3.65], trunkR: [0.23, 0.30], branches: [1, 2],
    canopyCount: [4, 4], mainR: [1.65, 2.15], lobeR: [1.15, 1.65], spread: 1.32,
    colliderR: 0.52,
  },
  large: {
    trunkH: [3.9, 5.1], trunkR: [0.33, 0.42], branches: [2, 2],
    canopyCount: [4, 5], mainR: [2.35, 2.85], lobeR: [1.65, 2.25], spread: 1.85,
    colliderR: 0.62,
  },
};

function buildLowPolyTree(tier, mats) {
  const spec = TIER_SPECS[tier] || TIER_SPECS.medium;
  const geos = getSharedGeos();
  const tree = new THREE.Group();

  const trunkH = randRange(spec.trunkH[0], spec.trunkH[1]);
  const trunkR = randRange(spec.trunkR[0], spec.trunkR[1]);

  // Tronco facetado levemente afunilado e inclinado
  const trunk = new THREE.Mesh(geos.trunk, mats.trunkMat);
  trunk.scale.set(trunkR, trunkH, trunkR);
  trunk.rotation.z = randRange(-0.045, 0.045);
  trunk.rotation.x = randRange(-0.045, 0.045);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // 1 ou 2 galhos curtos inclinados saindo da parte superior do tronco
  const branchCount = Math.round(randRange(spec.branches[0], spec.branches[1]));
  const baseAz = Math.random() * Math.PI * 2;
  for (let i = 0; i < branchCount; i++) {
    const bLen = trunkH * randRange(0.28, 0.4);
    const bRad = trunkR * randRange(0.42, 0.55);
    const branch = new THREE.Mesh(geos.branch, mats.trunkMat);
    branch.scale.set(bRad, bLen, bRad);
    const az = baseAz + i * (Math.PI * 0.85 + randRange(0.15, 0.5));
    const tilt = randRange(0.55, 0.85);
    branch.position.set(0, trunkH * randRange(0.62, 0.78), 0);
    branch.rotation.set(Math.cos(az) * tilt, az, Math.sin(az) * tilt);
    branch.castShadow = true;
    branch.receiveShadow = true;
    tree.add(branch);
  }

  // Copa generosa e volumosa: 3 a 5 icosaedros sobrepostos com tons variados
  const clusters = Math.round(randRange(spec.canopyCount[0], spec.canopyCount[1]));
  const mainR = randRange(spec.mainR[0], spec.mainR[1]);
  const crownBaseY = trunkH + mainR * 0.42;

  // Bloco central principal da copa
  const mainBlob = new THREE.Mesh(geos.canopy, pick(mats.leafMats));
  mainBlob.scale.set(mainR * randRange(0.95, 1.12), mainR * randRange(0.78, 0.92), mainR * randRange(0.95, 1.12));
  mainBlob.position.set(0, crownBaseY, 0);
  mainBlob.rotation.set(randRange(0, 2), randRange(0, 6), randRange(0, 2));
  mainBlob.castShadow = true;
  mainBlob.receiveShadow = true;
  tree.add(mainBlob);

  // Lobos periféricos sobrepostos para silhueta cheia e orgânica
  const lobeStartAz = Math.random() * Math.PI * 2;
  for (let i = 1; i < clusters; i++) {
    const az = lobeStartAz + ((i - 1) / (clusters - 1)) * Math.PI * 2 + randRange(-0.35, 0.35);
    const r = randRange(spec.lobeR[0], spec.lobeR[1]);
    const dist = spec.spread * randRange(0.72, 1.1);
    const oy = crownBaseY + randRange(-mainR * 0.28, mainR * 0.34);

    const lobe = new THREE.Mesh(geos.canopy, mats.leafMats[i % mats.leafMats.length]);
    lobe.scale.set(r * randRange(0.92, 1.15), r * randRange(0.75, 0.94), r * randRange(0.92, 1.15));
    lobe.position.set(Math.cos(az) * dist, oy, Math.sin(az) * dist);
    lobe.rotation.set(randRange(0, 3), randRange(0, 6), randRange(0, 3));
    lobe.castShadow = true;
    lobe.receiveShadow = true;
    tree.add(lobe);
  }

  tree.rotation.y = Math.random() * Math.PI * 2;
  return { mesh: tree, colliderR: spec.colliderR };
}

function isFlatSafeGround(getGroundHeight, x, z, checkRadius, maxDiff = 0.15) {
  const y = getGroundHeight(x, z);
  if (y < 0.5) return null;
  const samples = 8;
  for (let i = 0; i < samples; i++) {
    const a = (i / samples) * Math.PI * 2;
    const ny = getGroundHeight(x + Math.cos(a) * checkRadius, z + Math.sin(a) * checkRadius);
    if (ny < 0.45 || Math.abs(ny - y) > maxDiff) return null;
  }
  return y;
}

function buildStepExclusions(upperBlocks = []) {
  return upperBlocks
    .filter((b) => b.isStep || b.isLanding)
    .map((b) => {
      if (Number.isFinite(b.cx) && Number.isFinite(b.cz)) {
        return { cx: b.cx, cz: b.cz, r: Math.max(b.rx || 2.8, b.rz || 2.6) + 2.3, pts: b.pts };
      }
      const xs = b.pts.map((p) => p[0]);
      const zs = b.pts.map((p) => p[1]);
      const cx = (Math.min(...xs) + Math.max(...xs)) * 0.5;
      const cz = (Math.min(...zs) + Math.max(...zs)) * 0.5;
      const r = Math.hypot(Math.max(...xs) - cx, Math.max(...zs) - cz) + 2.0;
      return { cx, cz, r, pts: b.pts };
    });
}

function isPointAllowed(x, z, tier, ctx, placed, minSpacing) {
  const { scenario, buildingBox, stepZones, cottage, excludePoints } = ctx;
  const wallPad = tier === 'large' ? 5.6 : 4.2;

  // 1. Prédio alvo (evita copa invadindo a fachada x = 0 ou laterais)
  if (
    !scenario.hideTargetBuilding &&
    x >= buildingBox.minX - wallPad && x <= buildingBox.maxX + 3.4 &&
    z >= buildingBox.minZ - wallPad && z <= buildingBox.maxZ + wallPad
  ) return false;

  // 2. Degraus naturais e patamares de acesso
  for (const s of stepZones) {
    if (pointInPoly(x, z, s.pts) || Math.hypot(x - s.cx, z - s.cz) < s.r) return false;
  }

  // 3. Arbustos de costura das entradas
  for (const [sx, sz] of (scenario.seamSpots || [])) {
    if (Math.hypot(x - sx, z - sz) < 2.1) return false;
  }

  // 4. Spawn do jogador e casinha nórdica
  if (Math.hypot(x - scenario.spawn.x, z - scenario.spawn.z) < 4.8) return false;
  if (Math.hypot(x - cottage.x, z - cottage.z) < 5.4) return false;

  // 5. Pontos extras excluídos (ex.: tripé ativo)
  for (const ex of excludePoints) {
    if (Math.hypot(x - ex.x, z - ex.z) < (ex.r || 2.8)) return false;
  }

  // 6. Distância mínima entre troncos já posicionados
  for (const p of placed) {
    const req = Math.max(minSpacing, p.isFrontLarge && tier === 'large' ? 6.8 : 4.5);
    if (Math.hypot(x - p.x, z - p.z) < req) return false;
  }
  return true;
}

/**
 * Limpa árvores anteriores e popula o mapa 3D com árvores low-poly aleatórias.
 * Retorna `{ group, colliders, count }` onde `colliders` são círculos apenas de tronco.
 */
export function populateMapTrees(scene, mapConfig = {}) {
  const prev = scene.getObjectByName(GROUP_NAME);
  if (prev) scene.remove(prev);

  const scenario = mapConfig.scenario;
  if (!scenario) return { group: null, colliders: [], count: 0 };

  const biome = mapConfig.biome || scenario.biome;
  const mats = getBiomeMaterials(biome);
  const treesGroup = new THREE.Group();
  treesGroup.name = GROUP_NAME;

  const buildingBox = mapConfig.buildingBox || { minX: 0, maxX: 12.1, minZ: -3.7, maxZ: 3.7 };
  const cottage = scenario.id === 'flat' ? { x: -33, z: -16.5 } : { x: -52, z: 4.5 };
  const ctx = {
    scenario,
    buildingBox,
    cottage,
    stepZones: buildStepExclusions(scenario.upperBlocks),
    excludePoints: mapConfig.excludePoints || [],
  };

  const placed = [];
  const colliders = [];
  const addTreeAt = (x, y, z, tier, isFrontLarge = false) => {
    const { mesh, colliderR } = buildLowPolyTree(tier, mats);
    mesh.position.set(x, y - 0.14, z);
    treesGroup.add(mesh);
    placed.push({ x, y, z, tier, isFrontLarge });
    colliders.push({ x, z, r: colliderR });
  };

  // PASSO 1 — 2 a 3 árvores de copa grande na frente do prédio alvo (omitido quando skipFront = true)
  const frontMinX = scenario.id === 'below' ? -23.5 : -18.8;
  const frontMaxX = scenario.id === 'below' ? -9.2 : -6.0;
  const frontSlots = [
    { zMin: -10.2, zMax: -2.6 }, // flanco esquerdo
    { zMin: 2.6, zMax: 10.2 },   // flanco direito
    { zMin: -5.8, zMax: 5.8 },   // 3ª opcional (deslocada sem fechar o corredor central)
  ];
  const wantFront = mapConfig.skipFront ? 0 : (Math.random() < 0.55 ? 3 : 2);
  let centralFrontCount = 0;

  for (let sIdx = 0; sIdx < wantFront; sIdx++) {
    const slot = frontSlots[sIdx];
    for (let tries = 0; tries < 55; tries++) {
      const x = randRange(frontMinX, frontMaxX);
      const z = randRange(slot.zMin, slot.zMax);
      if (Math.abs(z) < 2.8 && centralFrontCount >= 1) continue;
      const y = isFlatSafeGround(scenario.getGroundHeight, x, z, 1.55);
      if (y === null) continue;
      if (!isPointAllowed(x, z, 'large', ctx, placed, 6.8)) continue;
      addTreeAt(x, y, z, 'large', true);
      if (Math.abs(z) < 2.8) centralFrontCount++;
      break;
    }
  }

  // PASSO 2 — Árvores médias e pequenas distribuídas pelo restante da ilha
  const b = scenario.bounds || { minX: -64, maxX: 24, minZ: -28, maxZ: 27 };
  const scatterTarget = Number.isFinite(mapConfig.maxTrees) ? mapConfig.maxTrees : (10 + Math.floor(Math.random() * 7));
  let upperPlateauTrees = 0;
  let addedScatter = 0;

  for (let tries = 0; tries < 420 && addedScatter < scatterTarget; tries++) {
    const x = randRange(b.minX + 1.5, b.maxX - 1.5);
    const z = randRange(b.minZ + 1.5, b.maxZ - 1.5);

    // Mantém o corredor principal em frente à fachada dominado pelas árvores do Passo 1
    if (!mapConfig.skipFront && x > frontMinX + 1.5 && x < frontMaxX + 1.0 && Math.abs(z) < 6.2) continue;
    // Em mapas abertos (ex.: Colinas), mantém o miolo dos morros mais livre para visadas do Nível Óptico
    if (mapConfig.preferEdges && Math.hypot(x + 18, z) < 16 && Math.random() < 0.85) continue;

    const isUpperZone = scenario.validStationZone && pointInPoly(x, z, scenario.validStationZone.poly);
    if (isUpperZone && upperPlateauTrees >= 4) continue;

    const rRoll = Math.random();
    const tier = rRoll < 0.14 && !isUpperZone ? 'large' : (rRoll < 0.58 ? 'medium' : 'small');
    const checkR = tier === 'large' ? 1.5 : 1.15;
    const y = isFlatSafeGround(scenario.getGroundHeight, x, z, checkR, scenario.isSmoothTerrain ? 0.45 : 0.15);
    if (y === null) continue;
    if (!isPointAllowed(x, z, tier, ctx, placed, 4.7)) continue;

    addTreeAt(x, y, z, tier, false);
    if (isUpperZone) upperPlateauTrees++;
    addedScatter++;
  }

  scene.add(treesGroup);
  return { group: treesGroup, colliders, count: placed.length };
}
