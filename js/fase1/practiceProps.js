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

export function createTreeSpriteTex() {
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

export function createBushSpriteTex() {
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

  const buildingGroup = new THREE.Group();
  scene.add(buildingGroup);
  return { buildingGroup, billboards };
}

export function buildPracticeTheodolite(scene) {
  const group = new THREE.Group();
  group.visible = false;
  scene.add(group);

  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.15 });
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.36, metalness: 0.18 });
  const tribrachMat = new THREE.MeshStandardMaterial({ color: 0x7c9a79, roughness: 0.48, metalness: 0.25 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
  const steelMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.35, metalness: 0.65 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.65 });
  const lcdMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x4d7c0f, emissiveIntensity: 0.35, roughness: 0.4 });

  // Sombra de contato discreta sob o tripé
  const shadow = addMesh(
    group,
    new THREE.CircleGeometry(0.62, 18),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.22 }),
    0, 0.04, 0
  );
  shadow.rotation.x = -Math.PI / 2;

  // 3 pernas telescópicas reais (abertas em triângulo estável para fora!)
  const legPivots = [0, 1, 2].map((i) => {
    const az = (i * Math.PI * 2) / 3 + Math.PI / 6;
    const pivot = new THREE.Group();
    pivot.rotation.y = az;
    group.add(pivot);

    const leg = new THREE.Group();
    // Haste dupla superior amarela (estilo Leica/Topcon)
    addMesh(leg, new THREE.BoxGeometry(0.036, 0.54, 0.032), yellowMat, -0.036, -0.27, 0, true, false);
    addMesh(leg, new THREE.BoxGeometry(0.036, 0.54, 0.032), yellowMat, 0.036, -0.27, 0, true, false);
    // Braçadeira preta + trava lateral
    addMesh(leg, new THREE.BoxGeometry(0.115, 0.075, 0.055), darkMat, 0, -0.54, 0, true, false);
    addMesh(leg, new THREE.BoxGeometry(0.03, 0.05, 0.075), yellowMat, 0.06, -0.54, 0);
    // Haste inferior telescópica prateada + sapata metálica no chão
    addMesh(leg, new THREE.CylinderGeometry(0.022, 0.018, 0.48, 8), steelMat, 0, -0.78, 0, true, false);
    addMesh(leg, new THREE.ConeGeometry(0.032, 0.07, 6), darkMat, 0, -1.03, 0);
    pivot.add(leg);
    return { pivot, leg };
  });

  // Conjunto superior (cabeçote + tribrach verde + corpo do teodolito + luneta no eixo óptico)
  const upper = new THREE.Group();
  group.add(upper);

  // Cabeçote metálico + base nivelante verde-musgo (combinando com o nivelamento 3D)
  addMesh(upper, new THREE.CylinderGeometry(0.18, 0.21, 0.055, 6), darkMat, 0, -0.34, 0, true, false);
  addMesh(upper, new THREE.CylinderGeometry(0.16, 0.17, 0.04, 6), tribrachMat, 0, -0.295, 0, true, false);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    addMesh(upper, new THREE.CylinderGeometry(0.032, 0.032, 0.065, 10), darkMat, Math.cos(a) * 0.11, -0.245, Math.sin(a) * 0.11);
  }
  addMesh(upper, new THREE.CylinderGeometry(0.15, 0.16, 0.045, 12), tribrachMat, 0, -0.195, 0, true, false);

  // Alidade móvel (gira em Y conforme Azimute Hz) + Luneta (inclina em Z conforme Zênite)
  const alidadeGroup = new THREE.Group();
  upper.add(alidadeGroup);
  addMesh(alidadeGroup, new THREE.CylinderGeometry(0.11, 0.13, 0.07, 14), darkMat, 0, -0.14, 0, true, false);
  addMesh(alidadeGroup, new THREE.BoxGeometry(0.15, 0.26, 0.065), bodyMat, 0, -0.01, -0.115, true, false);
  addMesh(alidadeGroup, new THREE.BoxGeometry(0.15, 0.26, 0.065), bodyMat, 0, -0.01, 0.115, true, false);
  addMesh(alidadeGroup, new THREE.BoxGeometry(0.17, 0.09, 0.18), darkMat, 0, -0.10, 0, true, false);
  addMesh(alidadeGroup, new THREE.PlaneGeometry(0.09, 0.055), lcdMat, -0.088, -0.09, 0).rotation.y = -Math.PI / 2;
  // Alça de transporte no topo
  addMesh(alidadeGroup, new THREE.BoxGeometry(0.04, 0.032, 0.26), darkMat, 0, 0.175, 0, true, false);
  addMesh(alidadeGroup, new THREE.BoxGeometry(0.035, 0.07, 0.035), darkMat, 0, 0.135, -0.115);
  addMesh(alidadeGroup, new THREE.BoxGeometry(0.035, 0.07, 0.035), darkMat, 0, 0.135, 0.115);

  // Pivô da luneta óptica centrado exatamente em y = 0 de `upper` (= altura hᵢ)
  const telescopePivot = new THREE.Group();
  alidadeGroup.add(telescopePivot);
  const tube = addMesh(telescopePivot, new THREE.CylinderGeometry(0.055, 0.046, 0.44, 14), darkMat, 0.02, 0, 0, true, false);
  tube.rotation.z = Math.PI / 2;
  const ring = addMesh(telescopePivot, new THREE.CylinderGeometry(0.062, 0.062, 0.045, 14), yellowMat, 0.10, 0, 0);
  ring.rotation.z = Math.PI / 2;
  const hood = addMesh(telescopePivot, new THREE.CylinderGeometry(0.066, 0.058, 0.09, 14), darkMat, 0.26, 0, 0);
  hood.rotation.z = Math.PI / 2;
  const lens = addMesh(telescopePivot, new THREE.CircleGeometry(0.052, 14), lensMat, 0.308, 0, 0);
  lens.rotation.y = Math.PI / 2;
  // Ocular traseira voltada para o operador (-X) + botão lateral de foco
  const eyepiece = addMesh(telescopePivot, new THREE.CylinderGeometry(0.028, 0.038, 0.10, 12), darkMat, -0.23, 0, 0);
  eyepiece.rotation.z = Math.PI / 2;
  const knob = addMesh(telescopePivot, new THREE.CylinderGeometry(0.032, 0.032, 0.05, 10), steelMat, 0, 0, 0.16);
  knob.rotation.x = Math.PI / 2;

  const aim = { curHz: Math.PI / 2, tgtHz: Math.PI / 2, curZ: Math.PI / 2, tgtZ: Math.PI / 2 };
  function applyAim() {
    alidadeGroup.rotation.y = Math.PI / 2 - aim.curHz - group.rotation.y;
    telescopePivot.rotation.z = Math.PI / 2 - aim.curZ;
  }
  function setAim(hzRad, zRad = Math.PI / 2, instant = false) {
    if (Number.isFinite(hzRad)) aim.tgtHz = hzRad;
    if (Number.isFinite(zRad)) aim.tgtZ = zRad;
    if (instant) { aim.curHz = aim.tgtHz; aim.curZ = aim.tgtZ; applyAim(); }
  }
  function updateAim(dt) {
    const k = Math.min(1, dt * 10);
    let dHz = ((aim.tgtHz - aim.curHz + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (dHz < -Math.PI) dHz += Math.PI * 2;
    aim.curHz += dHz * k;
    aim.curZ += (aim.tgtZ - aim.curZ) * k;
    applyAim();
  }

  function updatePose(hi) {
    upper.position.set(0, hi, 0);
    const headY = Math.max(0.55, hi - 0.34);
    const spreadRad = 0.36; // ~21° para fora — base triangular bem aberta e firme no chão!
    const legLen = headY / Math.cos(spreadRad);
    const scaleY = legLen / 1.04;
    legPivots.forEach(({ pivot, leg }) => {
      pivot.position.set(0, headY, 0);
      leg.position.set(0, 0, 0.14); // sai da borda do cabeçote
      leg.rotation.x = -spreadRad;  // abre PARA FORA (+Z em relação ao centro!)
      leg.scale.set(1, scaleY, 1);
    });
  }

  updatePose(1.5);
  applyAim();
  return { group, upper, alidadeGroup, telescopePivot, scope: telescopePivot, updatePose, setAim, updateAim };
}

export function buildPracticeMarkersAndTapes(scene) {
  const hoverRing = addMesh(
    scene, new THREE.RingGeometry(0.46, 0.72, 28),
    new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.82 }), 0, 0.14, 0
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

/** Calcula o ponto alvo à frente do personagem (com fallback nos pés junto à borda) e valida a zona. */
export function resolveTripodPlacement(player, scenario, obstacles = []) {
  const fx = player.x + Math.sin(player.facingYaw) * 0.95;
  const fz = player.z + Math.cos(player.facingYaw) * 0.95;
  const fy = scenario.getGroundY(fx, fz);
  const py = scenario.getGroundY(player.x, player.z);
  const useFront = fy > 0.4 && Math.abs(fy - py) <= 0.25;
  const x = useFront ? fx : player.x;
  const z = useFront ? fz : player.z;
  const y = useFront ? fy : py;

  const blockedByObs = obstacles.some((o) => Math.hypot(x - o.x, z - o.z) < (o.r || 1.4) + 0.55);
  if (blockedByObs) return { x, y, z, valid: false, reason: 'Há um obstáculo neste ponto. Desloque-se um pouco para armar o tripé.' };
  const zoneCheck = scenario.isPointInValidStationZone ? scenario.isPointInValidStationZone(x, z, y) : { valid: true, reason: '' };
  return { x, y, z, valid: zoneCheck.valid, reason: zoneCheck.reason };
}

/** Atualiza posição, cor (verde = válido / vermelho = bloqueado) e pulso discreto do anel no chão. */
export function updatePlacementRing(hoverRing, placement, visible, tSec) {
  if (!hoverRing) return;
  hoverRing.visible = Boolean(visible && placement && placement.y > 0.35);
  if (!hoverRing.visible) return;
  hoverRing.position.set(placement.x, placement.y + 0.06, placement.z);
  hoverRing.material.color.setHex(placement.valid ? 0x22c55e : 0xef4444);
  const pulse = 1 + Math.sin(tSec * 4.5) * 0.055;
  hoverRing.scale.set(pulse, pulse, 1);
}
