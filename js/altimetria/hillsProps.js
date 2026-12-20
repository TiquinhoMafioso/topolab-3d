import * as THREE from 'three';

/**
 * HillsProps — Detalhes de cenário e props baixos (altura <= 0,80 m) para o mapa "Colinas"
 * (`gentleHillsTerrain.js`): píer de madeira, trilha de terra/pedrinhas, cerca rústica,
 * caixotes de obra, rochas facetadas, tufos de grama e flores por bioma.
 */

const FLOWER_PALETTES = {
  chalk:   [0xfef08a, 0xf9a8d4, 0xffffff],
  heather: [0xc084fc, 0xf472b6, 0xfde68a],
  slate:   [0xfbbf24, 0xfb923c, 0xfef3c7],
  frost:   [0xbae6fd, 0xe0f2fe, 0xf8fafc],
};

function isClearSpot(x, z, excludePoints, minDist = 3.2) {
  for (const p of excludePoints) {
    if (Math.hypot(x - p.x, z - p.z) < (p.r || minDist)) return false;
  }
  return true;
}

function buildWoodenPier(getY) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.92, flatShading: true });
  const darkWood = new THREE.MeshStandardMaterial({ color: 0x573922, roughness: 0.94, flatShading: true });

  // Píer saindo da margem oeste perto do barco drakkar (-57, 9) para fora (-64, 9)
  const startX = -54.5, z0 = 9.0, length = 7.4;
  const deckY = Math.max(0.52, getY(startX, z0) + 0.12);

  // Vigas longitudinais
  for (const oz of [-0.72, 0.72]) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(length, 0.14, 0.16), darkWood);
    beam.position.set(startX - length * 0.5, deckY - 0.1, z0 + oz);
    beam.castShadow = true; beam.receiveShadow = true;
    g.add(beam);
  }
  // Tábuas transversais
  const planks = 14;
  for (let i = 0; i < planks; i++) {
    const px = startX - 0.25 - (i / (planks - 1)) * (length - 0.5);
    const plank = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.08, 1.95), i % 3 === 0 ? darkWood : wood);
    plank.position.set(px, deckY, z0);
    plank.rotation.y = (Math.random() - 0.5) * 0.04;
    plank.castShadow = true; plank.receiveShadow = true;
    g.add(plank);
  }
  // Estacas de apoio e cabeços de amarração (<= 0,75 m acima do deck)
  for (let i = 0; i < 4; i++) {
    const px = startX - 0.5 - i * 2.1;
    for (const oz of [-0.88, 0.88]) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, deckY + 1.15, 6), darkWood);
      post.position.set(px, (deckY - 0.55) * 0.5 + 0.2, z0 + oz);
      post.castShadow = true;
      g.add(post);
    }
  }
  return g;
}

function buildDirtPath(getY, biome) {
  const g = new THREE.Group();
  const dirtMat = new THREE.MeshStandardMaterial({ color: biome.trimHex, roughness: 0.98, flatShading: true });
  const pebbleMat = new THREE.MeshStandardMaterial({ color: biome.strataHex, roughness: 0.95, flatShading: true });

  // Curva suave ligando a casinha (-46, -15) até o centro dos morros (-22, -2)
  const steps = 18;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const x = -45 + t * 23 + Math.sin(t * Math.PI) * 2.5;
    const z = -14 + t * 12 + Math.sin(t * Math.PI * 1.6) * 2.0;
    const y = getY(x, z);
    if (y < 0.55) continue;

    const patch = new THREE.Mesh(new THREE.CylinderGeometry(0.95 + (i % 3) * 0.22, 1.05, 0.06, 7), dirtMat);
    patch.position.set(x, y + 0.015, z);
    patch.scale.set(1.15, 1, 0.85);
    patch.rotation.y = i * 0.7;
    patch.receiveShadow = true;
    g.add(patch);

    if (i % 2 === 0) {
      const st = new THREE.Mesh(new THREE.DodecahedronGeometry(0.16, 0), pebbleMat);
      st.position.set(x + (i % 4 === 0 ? 0.9 : -0.9), y + 0.05, z + 0.35);
      st.scale.set(1.3, 0.5, 1.0);
      g.add(st);
    }
  }
  return g;
}

function buildCottageContext(getY, cotPos) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x7c5333, roughness: 0.92, flatShading: true });
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xa16207, roughness: 0.88, flatShading: true });

  // Trecho curto de cerca rústica baixa (0,64 m) atrás/ao lado da casinha
  const fencePts = [
    [cotPos.x - 3.6, cotPos.z - 2.6],
    [cotPos.x - 1.6, cotPos.z - 3.4],
    [cotPos.x + 0.6, cotPos.z - 3.6],
    [cotPos.x + 2.8, cotPos.z - 3.0],
  ];
  for (let i = 0; i < fencePts.length; i++) {
    const [fx, fz] = fencePts[i];
    const fy = getY(fx, fz);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.66, 5), wood);
    post.position.set(fx, fy + 0.30, fz);
    post.castShadow = true;
    g.add(post);

    if (i + 1 < fencePts.length) {
      const [nx, nz] = fencePts[i + 1];
      const ny = getY(nx, nz);
      const len = Math.hypot(nx - fx, nz - fz);
      const ang = Math.atan2(nx - fx, nz - fz);
      for (const hOff of [0.26, 0.50]) {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.08, len), wood);
        rail.position.set((fx + nx) * 0.5, (fy + ny) * 0.5 + hOff, (fz + nz) * 0.5);
        rail.rotation.y = ang;
        rail.castShadow = true;
        g.add(rail);
      }
    }
  }

  // Caixotes de obra e tronco empilhado baixos (<= 0,52 m) perto da casinha
  const bx = cotPos.x + 3.1, bz = cotPos.z + 1.4, by = getY(bx, bz);
  const crate1 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.48, 0.52), crateMat);
  crate1.position.set(bx, by + 0.22, bz); crate1.rotation.y = 0.35; crate1.castShadow = true;
  g.add(crate1);

  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 1.35, 6), wood);
  log.position.set(bx + 0.9, getY(bx + 0.9, bz - 0.7) + 0.14, bz - 0.7);
  log.rotation.set(0, 0.8, Math.PI / 2); log.castShadow = true;
  g.add(log);
  return g;
}

export function populateHillsDetails(worldGroup, scenario, extraExcludes = []) {
  const { biome, getGroundHeight: getY, cottagePos, spawn, bounds } = scenario;
  const group = new THREE.Group();
  group.name = 'hills-low-details';

  const excludes = [
    ...extraExcludes.map((p) => ({ x: p.x, z: p.z, r: Math.max(3.2, p.r || 3.2) })),
    { x: spawn.x, z: spawn.z, r: 3.8 },
    { x: cottagePos.x, z: cottagePos.z, r: 5.2 },
  ];

  group.add(buildWoodenPier(getY));
  group.add(buildDirtPath(getY, biome));
  group.add(buildCottageContext(getY, cottagePos));

  const rockMatA = new THREE.MeshStandardMaterial({ color: biome.rockHex, roughness: 0.94, flatShading: true });
  const rockMatB = new THREE.MeshStandardMaterial({ color: biome.strataHex, roughness: 0.95, flatShading: true });
  const bushMatA = new THREE.MeshStandardMaterial({ color: biome.grassAltHex, roughness: 0.95, flatShading: true });
  const bushMatB = new THREE.MeshStandardMaterial({ color: biome.treeColors[1] || biome.grassHex, roughness: 0.95, flatShading: true });
  const flowerCols = FLOWER_PALETTES[biome.id] || FLOWER_PALETTES.chalk;
  const flowerMats = flowerCols.map((hex) => new THREE.MeshStandardMaterial({ color: hex, roughness: 0.85, flatShading: true }));

  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const tuftGeo = new THREE.ConeGeometry(0.24, 0.34, 5);
  const flowerGeo = new THREE.DodecahedronGeometry(0.09, 0);

  // 14 grupos baixos de pedras/arbustos (altura <= 0,68 m)
  let placedClusters = 0;
  for (let tries = 0; tries < 140 && placedClusters < 14; tries++) {
    const x = bounds.minX + 3 + Math.random() * (bounds.maxX - bounds.minX - 6);
    const z = bounds.minZ + 3 + Math.random() * (bounds.maxZ - bounds.minZ - 6);
    const y = getY(x, z);
    if (y < 0.62 || !isClearSpot(x, z, excludes, 3.4)) continue;

    const cl = new THREE.Group();
    cl.position.set(x, y, z);
    const isRock = placedClusters % 2 === 0;
    const count = 2 + (placedClusters % 3);
    for (let k = 0; k < count; k++) {
      const r = isRock ? (0.24 + Math.random() * 0.28) : (0.28 + Math.random() * 0.24);
      const m = new THREE.Mesh(rockGeo, isRock ? (k === 0 ? rockMatA : rockMatB) : (k === 0 ? bushMatB : bushMatA));
      m.scale.set(r * (isRock ? 1.35 : 1.1), r * (isRock ? 0.65 : 0.78), r * 1.1);
      m.position.set((k - 0.8) * 0.38, r * 0.35, ((k % 2) - 0.5) * 0.32);
      m.rotation.y = Math.random() * Math.PI;
      m.castShadow = true; m.receiveShadow = true;
      cl.add(m);
    }
    group.add(cl);
    placedClusters++;
  }

  // 24 tufos de grama e pontinhos de flores (altura <= 0,34 m — nunca atrapalham visadas)
  let placedTufts = 0;
  for (let tries = 0; tries < 120 && placedTufts < 24; tries++) {
    const x = bounds.minX + 2.5 + Math.random() * (bounds.maxX - bounds.minX - 5);
    const z = bounds.minZ + 2.5 + Math.random() * (bounds.maxZ - bounds.minZ - 5);
    const y = getY(x, z);
    if (y < 0.65 || !isClearSpot(x, z, excludes, 2.4)) continue;

    const tuft = new THREE.Mesh(tuftGeo, placedTufts % 2 === 0 ? bushMatA : bushMatB);
    tuft.position.set(x, y + 0.14, z);
    tuft.rotation.y = Math.random() * Math.PI;
    group.add(tuft);

    if (placedTufts % 2 === 0) {
      const fl = new THREE.Mesh(flowerGeo, flowerMats[placedTufts % flowerMats.length]);
      fl.position.set(x + 0.22, y + 0.14, z + 0.16);
      group.add(fl);
    }
    placedTufts++;
  }

  worldGroup.add(group);
  return group;
}
