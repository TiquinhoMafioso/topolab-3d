import * as THREE from 'three';

/**
 * BuildingBuilder3D — Construtor procedural de edificações 3D modulares em relevo
 * (térreo com porta recuada e marquise, frisos de laje a cada 3 m, janelas 3D com
 * moldura/vidro/peitoril nas faces +Z e -X, platibanda, coroamento temático e marco de topo).
 */

export function disposeGroup(group) {
  while (group.children.length > 0) {
    const child = group.children[0];
    child.traverse((obj) => {
      if (obj.geometry) obj.geometry.dispose();
      if (obj.material) {
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material.dispose();
      }
    });
    group.remove(child);
  }
}

function addBox(group, w, h, d, x, y, z, mat, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  group.add(m);
  return m;
}

/**
 * Marco topográfico de alvo no topo da edificação (antena/prisma bem visível na luneta 3D).
 */
function addRoofTargetBeacon(group, x, baseY, topY, z) {
  const h = Math.max(0.55, topY - baseY);
  const poleMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4, metalness: 0.3 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.35 });
  const emMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });

  addBox(group, 0.14, h * 0.78, 0.14, x, baseY + h * 0.39, z, poleMat, true, false);
  // Alvo xadrez/prisma no topo exato y = topY
  const target = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), redMat);
  target.position.set(x, topY - 0.12, z);
  group.add(target);
  const ring = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.1, 0.46), emMat);
  ring.position.set(x, topY - 0.12, z);
  group.add(ring);
}

/**
 * Adiciona uma janela 3D com moldura, vidro azulado levemente brilhante e peitoril.
 */
function addWindow3D(group, x, y, z, w, h, facingX, mats) {
  const depth = 0.16;
  if (facingX) {
    // Face -X (voltada diretamente para o teodolito e câmera da luneta!)
    addBox(group, depth, h + 0.18, w + 0.18, x - depth * 0.35, y, z, mats.frame, false, true);
    addBox(group, depth * 0.6, h, w, x - depth * 0.65, y, z, mats.glass, false, false);
    addBox(group, 0.24, 0.12, w + 0.28, x - 0.1, y - h / 2 - 0.08, z, mats.trim, true, true);
  } else {
    // Face +Z (frontal da cena 2.5D)
    addBox(group, w + 0.18, h + 0.18, depth, x, y, z + depth * 0.35, mats.frame, false, true);
    addBox(group, w, h, depth * 0.6, x, y, z + depth * 0.65, mats.glass, false, false);
    addBox(group, w + 0.28, 0.12, 0.24, x, y - h / 2 - 0.08, z + 0.1, mats.trim, true, true);
  }
}

export function buildThemedBuilding(group, biome, textures, H, bldW, options = {}) {
  disposeGroup(group);

  const showRoofMarker = options.showRoofMarker !== false;
  const bldD = 8.4;
  const cx = bldW / 2;
  const style = biome.building.style;

  const mats = {
    frame: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 }),
    glass: new THREE.MeshStandardMaterial({ color: 0x67c6e3, roughness: 0.18, metalness: 0.28, emissive: 0x12384a, emissiveIntensity: 0.22 }),
    trim: new THREE.MeshStandardMaterial({ color: biome.building.parapetHex, roughness: 0.78 }),
    canopy: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.15 }),
    plinth: new THREE.MeshStandardMaterial({ color: biome.building.groundBase, roughness: 0.88 }),
  };

  if (style === 'lighthouse') {
    const lanternH = Math.min(3.4, Math.max(1.6, H * 0.14));
    const bodyH = Math.max(2.0, H - lanternH);
    const baseH = Math.min(2.6, bodyH * 0.34);
    const shaftH = Math.max(0.6, bodyH - baseH);

    // Base poligonal em pedra + porta recuada com marquise na face -X e +Z
    const base = new THREE.Mesh(new THREE.CylinderGeometry(bldW * 0.42, bldW * 0.48, baseH, 8), mats.plinth);
    base.position.set(cx, baseH / 2, 0);
    base.castShadow = base.receiveShadow = true;
    group.add(base);

    const upTex = textures.facade.clone();
    upTex.needsUpdate = true;
    upTex.repeat.set(2, Math.max(1, shaftH / 4.2));
    const shaft = new THREE.Mesh(
      new THREE.CylinderGeometry(bldW * 0.27, bldW * 0.4, shaftH, 8),
      new THREE.MeshStandardMaterial({ map: upTex, roughness: 0.78 })
    );
    shaft.position.set(cx, baseH + shaftH / 2, 0);
    shaft.castShadow = shaft.receiveShadow = true;
    group.add(shaft);

    // Frisos horizontais + janelas náuticas na face -X
    const floors = Math.floor(bodyH / 3);
    for (let f = 1; f < floors; f++) {
      const y = f * 3;
      const frac = Math.max(0, (y - baseH) / Math.max(1, shaftH));
      const rad = bldW * (0.4 - 0.13 * frac);
      addWindow3D(group, cx - rad + 0.05, y + 1.4, 0, 0.9, 1.1, true, mats);
    }

    // Galeria circular + guarda-corpo
    const gal = new THREE.Mesh(new THREE.CylinderGeometry(bldW * 0.39, bldW * 0.32, 0.45, 8), mats.trim);
    gal.position.set(cx, bodyH + 0.12, 0);
    gal.castShadow = true;
    group.add(gal);

    // Lanterna luminosa + cúpula vermelha atingindo y = H
    const glassH = lanternH * 0.52;
    const capH = lanternH * 0.48;
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(bldW * 0.21, bldW * 0.21, glassH, 8),
      new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.75, roughness: 0.2 })
    );
    lantern.position.set(cx, bodyH + glassH / 2, 0);
    group.add(lantern);

    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(bldW * 0.27, capH, 8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.55 })
    );
    cap.position.set(cx, bodyH + glassH + capH / 2, 0);
    cap.castShadow = true;
    group.add(cap);
    addRoofTargetBeacon(group, 0.15, bodyH + 0.2, H, 0);
    return;
  }

  if (style === 'lookout') {
    const cabinH = Math.min(3.8, Math.max(2.0, H * 0.18));
    const towerH = Math.max(1.8, H - cabinH);
    const tW = bldW * 0.72;
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8f572e, roughness: 0.88 });
    const braceMat = new THREE.MeshStandardMaterial({ color: 0x6b3d1e, roughness: 0.9 });

    // 4 pilares de madeira robustos + pisos de plataforma a cada 3 m
    const off = tW / 2 - 0.3;
    [[-off, -off], [off, -off], [-off, off], [off, off]].forEach(([px, pz]) => {
      addBox(group, 0.48, towerH, 0.48, cx + px, towerH / 2, pz, woodMat);
    });
    // Núcleo de escada interna
    addBox(group, tW * 0.45, towerH, tW * 0.45, cx, towerH / 2, 0, braceMat, false, true);

    for (let y = 3; y < towerH; y += 3) {
      addBox(group, tW + 0.25, 0.26, tW + 0.25, cx, y, 0, braceMat);
    }

    // Plataforma mirante + cabine envidraçada 3D + telhado piramidal até y = H
    addBox(group, bldW * 0.98, 0.4, bldW * 0.98, cx, towerH + 0.1, 0, mats.trim);
    const cabBodyH = cabinH * 0.56;
    const roofH = cabinH * 0.44;
    addBox(group, bldW * 0.76, cabBodyH, bldW * 0.76, cx, towerH + cabBodyH / 2, 0, woodMat);
    addWindow3D(group, cx - bldW * 0.38, towerH + cabBodyH * 0.55, 0, bldW * 0.52, cabBodyH * 0.52, true, mats);
    addWindow3D(group, cx, towerH + cabBodyH * 0.55, bldW * 0.38, bldW * 0.52, cabBodyH * 0.52, false, mats);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(bldW * 0.75, roofH, 4),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(cx, towerH + cabBodyH + roofH / 2, 0);
    roof.castShadow = true;
    group.add(roof);
    addRoofTargetBeacon(group, 0.15, towerH + 0.2, H, 0);
    return;
  }

  // === PRÉDIO MODULAR EM RELEVO: OBSERVATÓRIO (campus) ou TORRE HISTÓRICA (ruins) ===
  const crownH = !showRoofMarker
    ? 0
    : style === 'observatory'
      ? Math.min(2.8, Math.max(1.2, H * 0.12))
      : Math.min(1.1, Math.max(0.65, H * 0.06));
  const parapetH = !showRoofMarker ? 0.42 : 0;
  const bodyH = Math.max(2.4, H - crownH - parapetH);
  const gfH = Math.min(bodyH, 3.0);
  const upH = Math.max(0, bodyH - gfH);

  // 1. Base / Térreo diferenciado + porta recuada + marquise projetada
  addBox(group, bldW, gfH, bldD, cx, gfH / 2, 0, mats.plinth);
  if (gfH >= 2.2) {
    // Porta recuada e marquise na fachada +Z (frontal) e -X (medição)
    const doorH = Math.min(2.2, gfH - 0.55);
    addBox(group, 2.2, doorH, 0.22, cx, doorH / 2, bldD / 2 + 0.02, mats.frame, false, true);
    addBox(group, 1.85, doorH - 0.15, 0.18, cx, doorH / 2, bldD / 2 + 0.08, mats.glass, false, false);
    addBox(group, 3.2, 0.22, 1.15, cx, doorH + 0.18, bldD / 2 + 0.5, mats.canopy);

    // Marquise e porta voltadas para o teodolito (-X)
    addBox(group, 0.22, doorH, 2.2, -0.02, doorH / 2, 0, mats.frame, false, true);
    addBox(group, 0.18, doorH - 0.15, 1.85, -0.08, doorH / 2, 0, mats.glass, false, false);
    addBox(group, 1.05, 0.22, 3.0, -0.45, doorH + 0.18, 0, mats.canopy);
  }

  // 2. Corpo superior com textura sutil + frisos de laje salientes a cada 3 m
  if (upH > 0.05) {
    const wallMat = new THREE.MeshStandardMaterial({
      color: biome.building.facadeBase,
      roughness: 0.86,
    });
    addBox(group, bldW, upH, bldD, cx, gfH + upH / 2, 0, wallMat);

    // Pilastras de canto em relevo leve
    const cornerMat = new THREE.MeshStandardMaterial({ color: biome.building.facadeAlt, roughness: 0.9 });
    [[0.18, bldD / 2 - 0.18], [bldW - 0.18, bldD / 2 - 0.18], [0.18, -bldD / 2 + 0.18], [bldW - 0.18, -bldD / 2 + 0.18]].forEach(([px, pz]) => {
      addBox(group, 0.42, upH, 0.42, px, gfH + upH / 2, pz, cornerMat, false, true);
    });
  }

  // Frisos horizontais salientes a cada 3 m + janelas 3D com profundidade (faces +Z e -X)
  const floorCount = Math.floor(bodyH / 3);
  const colsZ = Math.max(2, Math.round(bldW / 3.2));
  const winW = style === 'ruins' ? 0.95 : 1.45;
  const winH = 1.45;

  for (let f = 1; f <= floorCount; f++) {
    const slabY = f * 3;
    if (slabY <= bodyH - 0.2) {
      addBox(group, bldW + 0.36, 0.22, bldD + 0.36, cx, slabY, 0, mats.trim);
    }
    const winY = slabY + 1.5;
    if (winY + winH / 2 < bodyH - 0.25) {
      // Janelas na face frontal (+Z)
      for (let c = 0; c < colsZ; c++) {
        const wx = ((c + 0.5) / colsZ) * bldW;
        addWindow3D(group, wx, winY, bldD / 2, winW, winH, false, mats);
      }
      // Janelas na face do teodolito (-X) — visíveis em 3D real na luneta!
      [-2.1, 2.1].forEach((wz) => {
        addWindow3D(group, 0, winY, wz, winW, winH, true, mats);
      });
    }
  }

  // 3. Platibanda / beiral no topo
  if (!showRoofMarker) {
    // No Modo Prática: platibanda alinhada às faces (x = 0, z = ±4.2) com topo rigorosamente em y = H
    const copBase = addBox(group, bldW, parapetH - 0.1, bldD, cx, H - parapetH + (parapetH - 0.1) / 2, 0, mats.trim);
    const capMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.72 });
    const copTop = addBox(group, bldW + 0.04, 0.1, bldD + 0.04, cx, H - 0.05, 0, capMat);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(copTop.geometry),
      new THREE.LineBasicMaterial({ color: 0x0f172a })
    );
    edges.position.copy(copTop.position);
    group.add(edges);
    void copBase;
    return;
  }

  addBox(group, bldW + 0.55, 0.38, bldD + 0.55, cx, bodyH + 0.06, 0, mats.trim);

  // 4. Coroamento temático + marco de alvo no ponto exato (0.15, H, 0)
  if (style === 'observatory') {
    const domeR = Math.min(bldW * 0.38, bldD * 0.4);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(domeR, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.42, metalness: 0.22 })
    );
    dome.scale.set(1, crownH / domeR, 1);
    dome.position.set(cx, bodyH + 0.2, 0);
    dome.castShadow = true;
    group.add(dome);
    addBox(group, domeR * 1.1, crownH * 0.8, 0.65, cx - domeR * 0.35, bodyH + 0.2 + crownH * 0.4, 0, mats.frame, false, false);
    addRoofTargetBeacon(group, 0.2, bodyH + 0.22, H, 0);
  } else {
    const merlonMat = new THREE.MeshStandardMaterial({ color: 0x6f7780, roughness: 0.92 });
    const mossMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.95 });
    const count = Math.max(3, Math.round(bldW / 2.2));
    const stepX = bldW / count;
    for (let i = 0; i < count; i++) {
      const mx = stepX * (i + 0.5);
      [-bldD / 2 + 0.45, bldD / 2 - 0.45].forEach((mz) => {
        addBox(group, stepX * 0.56, crownH, 0.9, mx, bodyH + crownH / 2, mz, merlonMat);
        if (i % 2 === 0) addBox(group, stepX * 0.38, 0.14, 0.6, mx, bodyH + crownH + 0.04, mz, mossMat, false, true);
      });
    }
    addRoofTargetBeacon(group, 0.2, bodyH + 0.2, H, 0);
  }
}
