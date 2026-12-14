import * as THREE from 'three';

/**
 * PracticeProps — Elementos 3D e sprites HD-2D (NearestFilter) do pátio de campo:
 * pisos pixelados, marco na base da fachada, árvores e arbustos em pixel art (billboards),
 * banco, tripé/teodolito 3D e trenas com marcações em pixel art.
 */

export function addMesh(parent, geom, mat, x, y, z, cast = false, receive = false) {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function makePixelTex(w, h, drawFn, repeatX = 1, repeatY = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  return tex;
}

function addOutline(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const d = img.data;
  const at = (x, y) => (y * w + x) * 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (src[i + 3] > 0) continue;
      if (
        (x > 0 && src[at(x - 1, y) + 3] > 0) || (x < w - 1 && src[at(x + 1, y) + 3] > 0) ||
        (y > 0 && src[at(x, y - 1) + 3] > 0) || (y < h - 1 && src[at(x, y + 1) + 3] > 0)
      ) {
        d[i] = 24; d[i + 1] = 35; d[i + 2] = 44; d[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function createPatioTex() {
  return makePixelTex(16, 16, (ctx) => {
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, 16, 16);
    ctx.fillStyle = '#dbe4ee';
    ctx.fillRect(1, 1, 6, 6);
    ctx.fillRect(9, 9, 6, 6);
    ctx.fillStyle = '#d3dde8';
    ctx.fillRect(9, 1, 6, 6);
    ctx.fillRect(1, 9, 6, 6);
    ctx.fillStyle = '#b6c3d1';
    ctx.fillRect(0, 7, 16, 1);
    ctx.fillRect(0, 15, 16, 1);
    ctx.fillRect(7, 0, 1, 8);
    ctx.fillRect(15, 8, 1, 8);
    ctx.fillStyle = '#e5edf5';
    ctx.fillRect(2, 2, 2, 1);
    ctx.fillRect(10, 10, 2, 1);
  }, 31, 17);
}

function createTreeSpriteTex() {
  return makePixelTex(32, 40, (ctx) => {
    // Tronco
    ctx.fillStyle = '#6b3f20'; ctx.fillRect(13, 24, 6, 15);
    ctx.fillStyle = '#8b572a'; ctx.fillRect(14, 24, 2, 14);
    ctx.fillStyle = '#4a2b14'; ctx.fillRect(17, 25, 2, 14);
    // Copa em camadas pixel art
    const blobs = [
      [6, 15, 20, 11, '#1e5f3b'],
      [4, 13, 24, 9, '#27794a'],
      [7, 7, 18, 10, '#2f9259'],
      [10, 3, 12, 7, '#43b36c'],
      [8, 12, 8, 5, '#43b36c'],
      [17, 11, 7, 4, '#369f5f'],
      [11, 4, 6, 3, '#68d388'],
      [9, 12, 4, 2, '#68d388'],
    ];
    for (const [x, y, w, h, c] of blobs) { ctx.fillStyle = c; ctx.fillRect(x, y, w, h); }
    addOutline(ctx, 32, 40);
  });
}

function createBushSpriteTex() {
  return makePixelTex(20, 14, (ctx) => {
    ctx.fillStyle = '#1f643e'; ctx.fillRect(3, 6, 14, 7);
    ctx.fillStyle = '#2d8a55'; ctx.fillRect(2, 5, 16, 6);
    ctx.fillStyle = '#48b86d'; ctx.fillRect(5, 3, 10, 5);
    ctx.fillStyle = '#74d98d'; ctx.fillRect(6, 3, 4, 2);
    ctx.fillStyle = '#f59e0b'; ctx.fillRect(12, 6, 2, 2); // flor/fruto pixelado
    addOutline(ctx, 20, 14);
  });
}

function createTapeTex() {
  return makePixelTex(16, 4, (ctx) => {
    ctx.fillStyle = '#facc15'; ctx.fillRect(0, 0, 16, 4);
    ctx.fillStyle = '#ca8a04'; ctx.fillRect(0, 3, 16, 1);
    ctx.fillStyle = '#1e293b';
    for (let x = 0; x < 16; x += 4) ctx.fillRect(x, 0, 1, x % 8 === 0 ? 3 : 2);
  }, 10, 1);
}

export function buildPracticeCourtyard(scene, textures, obstacles) {
  const billboards = [];

  const grassTex = textures.grassTop.clone();
  grassTex.magFilter = THREE.NearestFilter;
  grassTex.minFilter = THREE.NearestFilter;
  grassTex.generateMipmaps = false;
  grassTex.needsUpdate = true;
  grassTex.repeat.set(42, 26);

  const lawn = addMesh(
    scene,
    new THREE.PlaneGeometry(160, 110),
    new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 }),
    -25, 0, 0, false, true
  );
  lawn.rotation.x = -Math.PI / 2;

  // Pátio pavimentado em pixel art (X = -60..0) + grade métrica sutil de 5 m
  addMesh(
    scene,
    new THREE.BoxGeometry(62, 0.08, 34),
    new THREE.MeshStandardMaterial({ map: createPatioTex(), roughness: 0.9 }),
    -31, 0.04, 0, false, true
  );
  const grid = new THREE.GridHelper(60, 12, 0x94a3b8, 0xb8c5d6);
  grid.position.set(-30, 0.095, 0);
  grid.scale.set(1, 1, 34 / 60);
  scene.add(grid);

  // Árvores obstáculos em sprite pixel art HD-2D (billboard cilíndrico com sombra)
  const treeMat = new THREE.MeshStandardMaterial({
    map: createTreeSpriteTex(),
    transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9,
  });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28 });

  for (const obs of obstacles) {
    const tree = addMesh(scene, new THREE.PlaneGeometry(5.8, 7.2), treeMat, obs.x, 3.6, obs.z, true, false);
    billboards.push(tree);
    const sh = addMesh(scene, new THREE.CircleGeometry(1.75, 16), shadowMat, obs.x, 0.1, obs.z);
    sh.rotation.x = -Math.PI / 2;
  }

  // Arbustos pixel art decorativos nas bordas do pátio (sem atrapalhar o trajeto)
  const bushMat = new THREE.MeshStandardMaterial({
    map: createBushSpriteTex(),
    transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9,
  });
  [[-55, -15.4], [-41, -15.6], [-22, -15.4], [-9, -15.2], [-52, 15.4], [-28, 15.6], [-10, 15.2]].forEach(([bx, bz]) => {
    billboards.push(addMesh(scene, new THREE.PlaneGeometry(2.1, 1.45), bushMat, bx, 0.72, bz, true, false));
  });

  // Banco de pátio (escala humana)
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
    scene, new THREE.RingGeometry(0.18, 0.56, 20),
    new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }), 0, 0.11, 0
  );
  basePlate.rotation.x = -Math.PI / 2;
  const baseCenter = addMesh(
    scene, new THREE.CircleGeometry(0.18, 16),
    new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide }), 0, 0.115, 0
  );
  baseCenter.rotation.x = -Math.PI / 2;

  const buildingGroup = new THREE.Group();
  scene.add(buildingGroup);
  return { buildingGroup, billboards };
}

export function buildPracticeTheodolite(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const legMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.75 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.68 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.2 });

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
    scene, new THREE.RingGeometry(0.55, 0.85, 24),
    new THREE.MeshBasicMaterial({ color: 0x10b981, side: THREE.DoubleSide }), 0, 0.14, 0
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.visible = false;

  const sightGeom = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]);
  const previewSight = new THREE.Line(
    sightGeom, new THREE.LineDashedMaterial({ color: 0x10b981, dashSize: 1.2, gapSize: 0.8 })
  );
  previewSight.visible = false;
  scene.add(previewSight);

  const tapeMat = new THREE.MeshBasicMaterial({ map: createTapeTex() });
  const tapeHiMesh = addMesh(scene, new THREE.BoxGeometry(0.12, 1, 0.12), tapeMat, 0, 0, 0);
  tapeHiMesh.visible = false;
  const tapeDMesh = addMesh(scene, new THREE.BoxGeometry(1, 0.08, 0.22), tapeMat, 0, 0, 0);
  tapeDMesh.visible = false;

  return { hoverRing, previewSight, tapeHiMesh, tapeDMesh };
}
