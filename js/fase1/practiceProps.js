import * as THREE from 'three';

/**
 * PracticeProps — Construtor dos elementos 3D do pátio de campo, obstáculos (árvores e banco),
 * tripé com teodolito 3D, marcadores de estação e trenas animadas (hᵢ e D).
 */

export function addMesh(parent, geom, mat, x, y, z, cast = false, receive = false) {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

export function buildPracticeCourtyard(scene, textures, obstacles) {
  const grassTex = textures.grassTop.clone();
  grassTex.needsUpdate = true;
  grassTex.repeat.set(42, 26);

  const lawn = addMesh(
    scene,
    new THREE.PlaneGeometry(160, 110),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 }),
    -25, 0, 0, false, true
  );
  lawn.rotation.x = -Math.PI / 2;

  // Pátio plano pavimentado (X = -60..0) + grade métrica 5 m
  addMesh(
    scene,
    new THREE.BoxGeometry(62, 0.08, 34),
    new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.88 }),
    -31, 0.04, 0, false, true
  );
  const grid = new THREE.GridHelper(60, 12, 0x94a3b8, 0xcbd5e1);
  grid.position.set(-30, 0.1, 0);
  grid.scale.set(1, 1, 34 / 60);
  scene.add(grid);

  // Árvores obstáculos de visada
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b3f20, roughness: 0.92 });
  const leafA = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.86 });
  const leafB = new THREE.MeshStandardMaterial({ color: 0x48bb78, roughness: 0.84 });
  for (const obs of obstacles) {
    const tree = new THREE.Group();
    addMesh(tree, new THREE.BoxGeometry(0.85, 3.0, 0.85), trunkMat, 0, 1.5, 0, true, false);
    addMesh(tree, new THREE.BoxGeometry(4.2, 2.8, 4.2), leafA, 0, 4.2, 0, true, true);
    addMesh(tree, new THREE.BoxGeometry(2.8, 2.2, 2.8), leafB, 0, 6.4, 0, true, false);
    tree.position.set(obs.x, 0, obs.z);
    scene.add(tree);
  }

  // Banco de pátio (referência de escala humana)
  const bench = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.85 });
  const metal = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.7 });
  addMesh(bench, new THREE.BoxGeometry(2.4, 0.14, 0.7), wood, 0, 0.5, 0, true, false);
  addMesh(bench, new THREE.BoxGeometry(2.4, 0.45, 0.12), wood, 0, 0.82, -0.32, true, false);
  addMesh(bench, new THREE.BoxGeometry(0.14, 0.5, 0.6), metal, -0.95, 0.25, 0);
  addMesh(bench, new THREE.BoxGeometry(0.14, 0.5, 0.6), metal, 0.95, 0.25, 0);
  bench.position.set(-14, 0.08, -7.5);
  bench.rotation.y = 0.3;
  scene.add(bench);

  // Marco de referência na base da fachada (0, 0, 0) alinhado sob o prisma vermelho do topo
  const basePlate = addMesh(
    scene,
    new THREE.RingGeometry(0.18, 0.56, 20),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }),
    0, 0.11, 0
  );
  basePlate.rotation.x = -Math.PI / 2;
  const baseCenter = addMesh(
    scene,
    new THREE.CircleGeometry(0.18, 16),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide }),
    0, 0.115, 0
  );
  baseCenter.rotation.x = -Math.PI / 2;

  const buildingGroup = new THREE.Group();
  scene.add(buildingGroup);
  return buildingGroup;
}

export function buildPracticeTheodolite(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const legMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4, metalness: 0.25 });

  const tripodLegs = [0, 1, 2].map(() =>
    addMesh(group, new THREE.BoxGeometry(0.11, 1, 0.11), legMat, 0, 0, 0, true, false)
  );
  const tribrach = addMesh(group, new THREE.BoxGeometry(0.55, 0.18, 0.55), darkMat, 0, 0, 0);
  const head = addMesh(group, new THREE.BoxGeometry(0.38, 0.36, 0.38), brassMat, 0, 0, 0);
  const barrel = addMesh(group, new THREE.BoxGeometry(1.05, 0.22, 0.22), brassMat, 0, 0, 0);
  return { group, tripodLegs, tribrach, head, barrel };
}

export function buildPracticeMarkersAndTapes(scene) {
  const hoverRing = addMesh(
    scene,
    new THREE.RingGeometry(0.55, 0.85, 24),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide }),
    0, 0.14, 0
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.visible = false;

  const sightGeom = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const previewSight = new THREE.Line(
    sightGeom,
    new THREE.LineDashedMaterial({ color: 0x10b981, dashSize: 1.2, gapSize: 0.8 })
  );
  previewSight.visible = false;
  scene.add(previewSight);

  const tapeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const tapeHiMesh = addMesh(scene, new THREE.BoxGeometry(0.12, 1, 0.12), tapeMat, 0, 0, 0);
  tapeHiMesh.visible = false;
  const tapeDMesh = addMesh(scene, new THREE.BoxGeometry(1, 0.08, 0.22), tapeMat, 0, 0, 0);
  tapeDMesh.visible = false;

  return { hoverRing, previewSight, tapeHiMesh, tapeDMesh };
}
