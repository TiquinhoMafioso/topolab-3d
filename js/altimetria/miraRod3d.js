import * as THREE from 'three';

/**
 * MiraRod3D — Mira Falante topográfica 3D de 4,00 m (padrão clássico "E" vermelho/preto
 * com leitura nítida em decímetros e subdivisões de 1 cm), estacas A/B de nivelamento
 * e cabeçote 3D do Nível Óptico automático.
 */

const ROD_HEIGHT = 4.0;
const ROD_WIDTH = 0.16;
const ROD_DEPTH = 0.045;

/** Gera textura procedural de alta nitidez (256 × 2048 px = 5,12 px/cm) para a Mira Falante 0,00..4,00 m. */
function createMiraTexture(maxAnisotropy = 8) {
  const w = 256;
  const h = 2048;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = '#fafafa';
  ctx.fillRect(0, 0, w, h);

  // Bordas verticais discretas da régua
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(0, 0, 5, h);
  ctx.fillRect(w - 5, 0, 5, h);

  const pxPerMeter = h / ROD_HEIGHT;
  const pxPerCm = pxPerMeter / 100;

  // Desenha de 0 cm (base y = h) até 400 cm (topo y = 0)
  for (let dm = 0; dm < 40; dm++) {
    const meterIdx = Math.floor(dm / 10);
    const col = meterIdx % 2 === 0 ? '#111827' : '#dc2626';
    const dmBottomY = h - dm * 10 * pxPerCm;
    const dmTopY = h - (dm + 1) * 10 * pxPerCm;

    // Linha de referência do decímetro (0,10 m)
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(5, dmBottomY - 1, w - 10, 1.5);

    // Padrão clássico "E" de 5 cm na metade direita (0..5 cm do decímetro)
    const eLeft = 128;
    const eWidth = 114;
    const spineW = 28;
    ctx.fillStyle = col;
    // Haste vertical do "E" cobrindo os 5 cm inferiores do decímetro
    ctx.fillRect(eLeft + eWidth - spineW, dmBottomY - 5 * pxPerCm, spineW, 5 * pxPerCm);
    // 3 dentes horizontais de 1 cm (0-1, 2-3, 4-5 cm)
    [0, 2, 4].forEach((c) => {
      const yTop = dmBottomY - (c + 1) * pxPerCm;
      ctx.fillRect(eLeft, yTop, eWidth, pxPerCm);
    });

    // Metade superior do decímetro (5..10 cm): barras alternadas de 1 cm (6-7 e 8-9 cm)
    // com marcação de 5 cm reforçada
    ctx.fillStyle = col;
    [6, 8].forEach((c) => {
      const yTop = dmBottomY - (c + 1) * pxPerCm;
      ctx.fillRect(eLeft + 22, yTop, eWidth - 22, pxPerCm);
    });
    // Pequeno marcador na linha de 5 cm (meio decímetro)
    ctx.fillRect(eLeft - 14, dmBottomY - 5 * pxPerCm - 1, 16, 2.2);

    // Rótulo legível em metros/decímetros à esquerda (ex.: "1.4" alinhado à base do decímetro)
    const labelTxt = (dm / 10).toFixed(1);
    ctx.fillStyle = col;
    ctx.font = '800 34px "Inter", "Segoe UI", sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const midY = (dmBottomY + dmTopY) * 0.5;
    ctx.fillText(labelTxt, 112, midY + 1);

    // Pontinho de marcação na mudança exata de metro (0.0, 1.0, 2.0, 3.0)
    if (dm % 10 === 0) {
      ctx.fillStyle = col;
      ctx.fillRect(8, dmBottomY - 3, 114, 3);
    }
  }

  // Marcação de topo 4.0 m
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(6, 0, w - 12, 4);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(16, maxAnisotropy);
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

/** Cria a Mira Falante 3D de 4,00 m com pivô na base (y = 0) e tilt pronto para o Estagiário. */
export function createMiraRod3D(scene, maxAnisotropy = 8) {
  const root = new THREE.Group();
  const rodGroup = new THREE.Group();
  root.add(rodGroup);

  const faceTex = createMiraTexture(maxAnisotropy);
  const faceMat = new THREE.MeshStandardMaterial({ map: faceTex, roughness: 0.72, metalness: 0.04 });
  const sideMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.65, metalness: 0.25 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.55 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 });

  // Materiais por face do BoxGeometry (+X, -X, +Y, -Y, +Z frente, -Z verso — ambos graduados!)
  const rodMesh = new THREE.Mesh(
    new THREE.BoxGeometry(ROD_WIDTH, ROD_HEIGHT, ROD_DEPTH),
    [sideMat, sideMat, capMat, shoeMat, faceMat, faceMat]
  );
  rodMesh.position.y = ROD_HEIGHT * 0.5;
  rodMesh.castShadow = true;
  rodMesh.receiveShadow = true;
  rodGroup.add(rodMesh);

  // Base metálica fina encostada em y = 0 + anel de contato discreto no solo
  const shoe = new THREE.Mesh(new THREE.BoxGeometry(ROD_WIDTH + 0.02, 0.03, ROD_DEPTH + 0.02), shoeMat);
  shoe.position.y = 0.015;
  rodGroup.add(shoe);

  const shadow = new THREE.Mesh(
    new THREE.CircleGeometry(0.28, 16),
    new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28 })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.03;
  root.add(shadow);

  scene.add(root);

  const pos = { x: 0, y: 0, z: 0 };
  return {
    root,
    rodGroup,
    height: ROD_HEIGHT,
    placeAt(x, y, z, faceTarget = null) {
      pos.x = x; pos.y = y; pos.z = z;
      root.position.set(x, y, z);
      if (faceTarget) {
        root.rotation.y = Math.atan2(faceTarget.x - x, faceTarget.z - z);
      }
    },
    facePoint(tx, tz) {
      root.rotation.y = Math.atan2(tx - pos.x, tz - pos.z);
    },
    setTilt(radX = 0, radZ = 0) {
      rodGroup.rotation.x = radX;
      rodGroup.rotation.z = radZ;
    },
    getPosition() { return { ...pos }; },
    setVisible(v) { root.visible = Boolean(v); },
  };
}

/** Cria uma placa sprite legível flutuando acima de cada estaca de nivelamento (A ou B). */
function makeStakeBadge(text, bgHex, borderHex) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 96;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bgHex;
  ctx.strokeStyle = borderHex;
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(8, 12, 240, 72, 18);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffffff';
  ctx.font = '800 32px "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, 128, 49);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true }));
  sp.scale.set(1.55, 0.58, 1);
  return sp;
}

/** Cria o par de piquetes sinalizados Estaca A (azul) e Estaca B (laranja) para Nivelamento. */
export function createLevelingStakes(scene) {
  const buildStake = (colorHex, badgeTxt, bgHex, borderHex) => {
    const g = new THREE.Group();
    const wood = new THREE.Mesh(
      new THREE.BoxGeometry(0.11, 0.48, 0.11),
      new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.85 })
    );
    wood.position.y = 0.24; wood.castShadow = true; g.add(wood);
    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(0.13, 0.12, 0.13),
      new THREE.MeshStandardMaterial({ color: colorHex, roughness: 0.45 })
    );
    cap.position.y = 0.46; g.add(cap);
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.28, 0.42, 22),
      new THREE.MeshBasicMaterial({ color: colorHex, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
    );
    ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04; g.add(ring);
    const badge = makeStakeBadge(badgeTxt, bgHex, borderHex);
    badge.position.y = 1.12; g.add(badge);
    g.visible = false;
    scene.add(g);
    return g;
  };

  const stakeA = buildStake(0x2563eb, 'ESTACA A · 100,00m', '#1d4ed8', '#93c5fd');
  const stakeB = buildStake(0xea580c, 'ESTACA B · Cota ?', '#c2410c', '#fdba74');
  const badgeA = stakeA.children.find((c) => c.isSprite);

  return {
    stakeA,
    stakeB,
    show(posA, posB, cotaA = 100) {
      if (badgeA) {
        const txt = `ESTACA A · ${Number(cotaA).toFixed(2).replace('.', ',')}m`;
        const fresh = makeStakeBadge(txt, '#1d4ed8', '#93c5fd');
        badgeA.material.map?.dispose();
        badgeA.material.map = fresh.material.map;
        badgeA.material.needsUpdate = true;
      }
      stakeA.position.set(posA.x, posA.y, posA.z);
      stakeB.position.set(posB.x, posB.y, posB.z);
      stakeA.visible = stakeB.visible = true;
    },
    hide() { stakeA.visible = stakeB.visible = false; },
  };
}

/** Constrói o cabeçote 3D de um Nível Óptico automático (corpo compacto horizontal verde/laranja). */
export function buildOpticalLevelHead() {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.38, metalness: 0.2 });
  const accentMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.42, metalness: 0.12 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.35 });
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.12, metalness: 0.65 });

  // Cabeçote + tribrach verde-musgo integrados para acoplar direto nas pernas do tripé
  const triMat = new THREE.MeshStandardMaterial({ color: 0x7c9a79, roughness: 0.48, metalness: 0.25 });
  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.055, 6), darkMat);
  plate.position.y = -0.34; g.add(plate);
  const tri = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.16, 0.12, 10), triMat);
  tri.position.y = -0.25; g.add(tri);

  // Pivô horizontal móvel do Nível Óptico (gira apenas em Hz; Z sempre travado em 90°)
  const headPivot = new THREE.Group();
  g.add(headPivot);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.06, 12), darkMat);
  base.position.y = -0.14; base.castShadow = true; headPivot.add(base);

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.14), bodyMat);
  body.position.set(0.02, -0.02, 0); body.castShadow = true; headPivot.add(body);

  const cap = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.035, 0.13), accentMat);
  cap.position.set(0.01, 0.06, 0); cap.castShadow = true; headPivot.add(cap);

  const obj = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.065, 0.12, 14), darkMat);
  obj.rotation.z = Math.PI / 2; obj.position.set(0.21, -0.02, 0); headPivot.add(obj);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 14), lensMat);
  glass.rotation.z = Math.PI / 2; glass.position.set(0.27, -0.02, 0); headPivot.add(glass);

  const eye = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.044, 0.08, 12), darkMat);
  eye.rotation.z = Math.PI / 2; eye.position.set(-0.17, -0.02, 0); headPivot.add(eye);

  const knob = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.05, 10), accentMat);
  knob.rotation.x = Math.PI / 2; knob.position.set(0.02, -0.02, 0.095); headPivot.add(knob);

  const aim = { curHz: Math.PI / 2, tgtHz: Math.PI / 2 };
  g.setAim = (hzRad, instant = false) => {
    if (Number.isFinite(hzRad)) aim.tgtHz = hzRad;
    if (instant) { aim.curHz = aim.tgtHz; headPivot.rotation.y = Math.PI / 2 - aim.curHz; }
  };
  g.updateAim = (dt) => {
    let dHz = ((aim.tgtHz - aim.curHz + Math.PI) % (Math.PI * 2)) - Math.PI;
    if (dHz < -Math.PI) dHz += Math.PI * 2;
    aim.curHz += dHz * Math.min(1, dt * 10);
    headPivot.rotation.y = Math.PI / 2 - aim.curHz;
  };
  g.visible = false;
  return g;
}
