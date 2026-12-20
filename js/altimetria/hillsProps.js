import * as THREE from 'three';
import { createBadNorthCottage } from '../fase1/islandBiomes.js';

/**
 * HillsProps — Ruínas costeiras baixas (muretas, pilares e arcos nas bordas externas),
 * 2 casinhas nórdicas caiadas de branco, vegetação rasteira com pontinhos creme/amarelos
 * agrupada nas quinas e anéis sutis de ondulação na água (estilo Bad North).
 */

function buildRuinWallSegment(x0, z0, x1, z1, h, getY, mat, trimMat) {
  const g = new THREE.Group();
  const len = Math.hypot(x1 - x0, z1 - z0);
  const ang = Math.atan2(x1 - x0, z1 - z0);
  const mx = (x0 + x1) * 0.5, mz = (z0 + z1) * 0.5;
  const my = Math.min(getY(x0, z0), getY(x1, z1));

  const wall = new THREE.Mesh(new THREE.BoxGeometry(0.75, h, len), mat);
  wall.position.set(mx, my + h * 0.5 - 0.08, mz);
  wall.rotation.y = ang;
  wall.castShadow = true; wall.receiveShadow = true;
  g.add(wall);

  // Pedras quebradas no topo para silhueta desgastada
  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.82, 0.12, len * 0.55), trimMat);
  cap.position.set(mx, my + h - 0.06, mz);
  cap.rotation.y = ang;
  g.add(cap);
  return { group: g, mid: { x: mx, z: mz, r: Math.min(1.2, len * 0.35) } };
}

function buildLowRuinArch(x, z, rotY, getY, mat) {
  const g = new THREE.Group();
  const y = getY(x, z);
  g.position.set(x, y - 0.08, z);
  g.rotation.y = rotY;

  for (const ox of [-0.95, 0.95]) {
    const col = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.32, 0.62), mat);
    col.position.set(ox, 0.66, 0);
    col.castShadow = true; col.receiveShadow = true;
    g.add(col);
  }
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.36, 0.68), mat);
  lintel.position.set(0, 1.38, 0);
  lintel.rotation.z = 0.03;
  lintel.castShadow = true;
  g.add(lintel);
  return { group: g, collider: { x, z, r: 1.0 } };
}

function buildBrokenPillar(x, z, h, getY, mat) {
  const y = getY(x, z);
  const m = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, h, 6), mat);
  m.position.set(x, y + h * 0.5 - 0.08, z);
  m.rotation.set(0.05, x * 0.5, -0.04);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}

function buildCornerFloraCluster(x, z, getY, bushMatA, bushMatB, dotMatA, dotMatB, scale = 1) {
  const y = getY(x, z);
  if (y < 0.45) return null;
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const bushGeo = new THREE.DodecahedronGeometry(0.36 * scale, 0);
  const dotGeo = new THREE.SphereGeometry(0.085 * scale, 5, 4);

  // 3 arbustos baixos agrupados (<= 0,52 m)
  [[0, 0.22, 0, 1.0, bushMatA], [0.42, 0.18, 0.22, 0.82, bushMatB], [-0.38, 0.16, 0.28, 0.72, bushMatA]]
    .forEach(([ox, oy, oz, s, mat]) => {
      const m = new THREE.Mesh(bushGeo, mat);
      m.scale.set(s * 1.15, s * 0.72, s);
      m.position.set(ox * scale, oy * scale, oz * scale);
      m.castShadow = true;
      g.add(m);
    });

  // Aglomerado de florzinhas/cogumelos claros creme e amarelo-claro
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + x;
    const rad = (0.35 + (i % 3) * 0.24) * scale;
    const dot = new THREE.Mesh(dotGeo, i % 2 === 0 ? dotMatA : dotMatB);
    dot.position.set(Math.cos(a) * rad, 0.09 + (i % 2) * 0.05, Math.sin(a) * rad);
    g.add(dot);
  }
  return g;
}

function buildWaterRipples(foamHex) {
  const g = new THREE.Group();
  const ringGeo = new THREE.RingGeometry(0.35, 0.52, 16);
  ringGeo.rotateX(-Math.PI / 2);
  const spots = [
    [-60, -14], [-55, 22], [-30, -34], [8, -32], [25, -8],
    [22, 18], [-8, 34], [-40, 32], [-64, -2], [18, 28],
  ];
  const ripples = spots.map(([rx, rz], i) => {
    const mat = new THREE.MeshBasicMaterial({
      color: foamHex, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false,
    });
    const mesh = new THREE.Mesh(ringGeo, mat);
    mesh.position.set(rx, 0.06, rz);
    g.add(mesh);
    return { mesh, mat, phase: (i * 0.37) % 1 };
  });
  return { group: g, ripples };
}

export function populateHillsDetails(worldGroup, scenario, cBiome, extraExcludes = []) {
  const { getGroundHeight: getY } = scenario;
  const group = new THREE.Group();
  group.name = 'bad-north-hills-details';
  const colliders = [];

  const stoneMat = new THREE.MeshStandardMaterial({ color: cBiome.cliffHex ?? 0x52525b, roughness: 0.94, flatShading: true });
  const stoneTrim = new THREE.MeshStandardMaterial({ color: cBiome.strataHex ?? 0x71717a, roughness: 0.92, flatShading: true });
  const bushMatA = new THREE.MeshStandardMaterial({ color: cBiome.grassAltHex, roughness: 0.95, flatShading: true });
  const bushMatB = new THREE.MeshStandardMaterial({ color: cBiome.treeColors[1] || cBiome.grassHex, roughness: 0.95, flatShading: true });
  const dotCream = new THREE.MeshStandardMaterial({ color: 0xfefce8, roughness: 0.78 });
  const dotWarm = new THREE.MeshStandardMaterial({ color: 0xfef08a, roughness: 0.78 });

  // 1. Muretas baixas de pedra escura exclusivamente nas bordas externas e cantos da ilha
  const walls = [
    [-49, -15, -42, -23, 0.95], // borda noroeste
    [-16, -27, -2, -26, 1.05],  // borda norte externa
    [6, -24, 13, -17, 0.90],    // canto nordeste
    [13, 12, 15, 20, 0.95],     // canto sudeste
    [4, 26, -7, 23, 0.85],      // borda sul
    [-46, 15, -39, 24, 0.92],   // canto sudoeste
  ];
  walls.forEach(([x0, z0, x1, z1, h]) => {
    const w = buildRuinWallSegment(x0, z0, x1, z1, h, getY, stoneMat, stoneTrim);
    group.add(w.group);
    colliders.push(w.mid);
  });

  // 2. Dois arcos baixos de ruína + pilares quebrados nos cantos externos
  const arches = [
    [10.5, 16.5, 0.45],
    [-44.5, -18.5, -0.6],
  ];
  arches.forEach(([ax, az, rot]) => {
    const a = buildLowRuinArch(ax, az, rot, getY, stoneMat);
    group.add(a.group);
    colliders.push(a.collider);
  });
  [[-48, -10, 0.95], [14.5, -12, 1.1], [9.5, 22.5, 0.85], [-34, 24.5, 0.9]].forEach(([px, pz, h]) => {
    group.add(buildBrokenPillar(px, pz, h, getY, stoneMat));
  });

  // 3. Duas casinhas nórdicas caiadas de branco agrupadas num canto aconchegante do Terraço Central
  const cottages = [
    { x: -33.5, z: 8.8, rot: 0.35 },
    { x: -27.8, z: 10.2, rot: -0.22 },
  ];
  cottages.forEach((c) => {
    const cy = getY(c.x, c.z);
    const house = createBadNorthCottage(scenario.biome);
    house.position.set(c.x, cy - 0.04, c.z);
    house.rotation.y = c.rot;
    group.add(house);
    colliders.push({ x: c.x, z: c.z, r: 2.5 });
  });

  // 4. Vegetação rasteira e florzinhas/cogumelos claros concentrados junto às muretas, quinas e casinhas
  const floraSpots = [
    [-35.8, 10.6, 1.0], [-25.2, 11.4, 0.95], [-30.4, 12.2, 0.85], // base das casinhas
    [-47.0, -14.5, 1.05], [-42.2, -21.0, 1.0], [-14.0, -25.2, 1.1], // muretas norte
    [7.5, -21.8, 1.0], [11.8, 14.5, 1.15], [8.2, 18.2, 1.1],      // ruínas leste/sudeste
    [2.5, 24.0, 1.0], [-37.5, 22.8, 1.05], [-44.5, 14.2, 0.95],   // borda sul/sudoeste
    [-36.5, -12.8, 0.9], [-9.2, -14.5, 0.95], [-1.5, 8.8, 0.95],  // quinas dos terraços
  ];
  floraSpots.forEach(([fx, fz, sc]) => {
    const blocked = extraExcludes.some((p) => Math.hypot(fx - p.x, fz - p.z) < (p.r || 2.6));
    if (blocked) return;
    const cl = buildCornerFloraCluster(fx, fz, getY, bushMatA, bushMatB, dotCream, dotWarm, sc);
    if (cl) group.add(cl);
  });

  // 5. Anéis sutis de ondulação na água ao redor da ilha
  const waterFx = buildWaterRipples(cBiome.foamHex);
  group.add(waterFx.group);

  worldGroup.add(group);
  return {
    group,
    colliders,
    update(tSec) {
      for (const r of waterFx.ripples) {
        const cyc = (tSec * 0.34 + r.phase) % 1;
        const sc = 0.65 + cyc * 2.1;
        r.mesh.scale.set(sc, 1, sc);
        r.mat.opacity = Math.sin(cyc * Math.PI) * 0.42;
      }
    },
  };
}
