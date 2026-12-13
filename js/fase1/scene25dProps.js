import * as THREE from 'three';

/**
 * Scene25DProps — Constrói as camadas de ambiente temáticas (solo geológico,
 * paralaxe, props e vida aérea) e a edificação 3D específica de cada bioma.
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

export function buildEnvironmentLayers(envGroup, biome, textures) {
  disposeGroup(envGroup);

  const groundW = 220;
  const groundH = 16;
  const groundD = 13;

  const topTex = textures.grassTop.clone();
  topTex.needsUpdate = true;
  topTex.repeat.set(groundW / 3, groundD / 3);

  const cliffTex = textures.soilLayers.clone();
  cliffTex.needsUpdate = true;
  cliffTex.repeat.set(groundW / 4, 1);

  const sideMat = new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.92 });
  const topMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.88 });
  const botMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 1 });

  const groundMesh = new THREE.Mesh(
    new THREE.BoxGeometry(groundW, groundH, groundD),
    [sideMat, sideMat, topMat, botMat, sideMat, sideMat]
  );
  groundMesh.position.set(-34, -groundH / 2, 0);
  groundMesh.receiveShadow = true;
  envGroup.add(groundMesh);

  // Calçada/base sob o edifício
  const sidewalkMesh = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.25, 11.5),
    new THREE.MeshStandardMaterial({ color: biome.sidewalkHex, roughness: 0.88 })
  );
  sidewalkMesh.position.set(6, 0.125, 0);
  sidewalkMesh.receiveShadow = true;
  envGroup.add(sidewalkMesh);

  const addHill = (x, y, z, w, h, d, color) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.94 })
    );
    m.position.set(x, y, z);
    envGroup.add(m);
  };

  const addSprite = (tex, x, y, z, w, h) => {
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.1 });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(w, h, 1);
    sp.position.set(x, y + h / 2, z);
    envGroup.add(sp);
    return sp;
  };

  // === CAMADAS DE FUNDO (Z = -12, -28, -55) ===
  const hn = biome.hills.near;
  const hm = biome.hills.mid;
  const hf = biome.hills.far;

  addHill(-58, 3.5, -13, 52, 9, 8, hn[0]);
  addHill(-12, 2.2, -14, 48, 6.5, 8, hn[1]);
  addHill(36, 4.5, -13, 46, 11, 8, hn[2]);

  // Vegetação / cactos em Z = -10..-11.5
  const treePositions = biome.id === 'ruins'
    ? [[-76, -10, 0], [-62, -11, 1], [-48, -10.5, 0], [-36, -11, 1], [-22, -10.5, 0], [-10, -11.5, 1], [22, -10.5, 0], [34, -11, 1]]
    : [[-72, -10, 0], [-52, -11, 1], [-34, -10.5, 0], [-18, -11.5, 1], [22, -10.5, 0], [34, -11, 1]];
  treePositions.forEach(([tx, tz, v]) => {
    const w = biome.id === 'canyon' ? 3.2 : 4.4;
    const h = biome.id === 'canyon' ? 4.4 : 5.8;
    addSprite(v ? textures.treeB : textures.treeA, tx, 0.2, tz, w, h);
  });

  // Colinas médias Z = -28
  addHill(-75, 8, -28, 70, 20, 12, hm[0]);
  addHill(-14, 6, -29, 64, 15, 12, hm[1]);
  addHill(45, 9.5, -28, 66, 22, 12, hm[2]);

  // Montanhas distantes Z = -55 + plano de mar ou vale árido
  addHill(-60, 18, -55, 130, 42, 16, hf[0]);
  addHill(42, 22, -58, 120, 50, 16, hf[1]);

  const horizonFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 54),
    new THREE.MeshBasicMaterial({ color: biome.seaHex })
  );
  horizonFloor.rotation.x = -Math.PI / 2;
  horizonFloor.position.set(-20, -1.2, -36);
  envGroup.add(horizonFloor);

  // === PROPS TEMÁTICOS NO SEGUNDO PLANO ===
  const bobbing = [];
  if (biome.id === 'lighthouse') {
    // Píer de madeira + estacas + barco + boia vermelha
    addHill(-26, 0.3, -15, 2.2, 0.5, 16, 0x784421);
    [-10, -15, -20].forEach((pz) => addHill(-26, -1.2, pz, 0.45, 3, 0.45, 0x451a03));
    bobbing.push({ sp: addSprite(textures.midProp, -38, -1.1, -19, 6.2, 5.2), baseY: 1.5, phase: 0 });
    const buoy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.45, 0.65, 1.4, 6),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.5 })
    );
    buoy.position.set(-14, -0.5, -21);
    envGroup.add(buoy);
    bobbing.push({ sp: buoy, baseY: -0.5, phase: 1.8 });
  } else if (biome.id === 'campus') {
    bobbing.push({ sp: addSprite(textures.midProp, -42, -1.0, -22, 6.0, 5.2), baseY: 1.6, phase: 0 });
    bobbing.push({ sp: addSprite(textures.midProp, 26, -1.0, -26, 5.2, 4.4), baseY: 1.2, phase: 2.1 });
  } else if (biome.id === 'ruins') {
    addSprite(textures.midProp, -44, 0.1, -9.5, 6.8, 5.6);
    addSprite(textures.midProp, 25, 0.1, -10.5, 6.0, 5.0);
  } else if (biome.id === 'canyon') {
    addSprite(textures.midProp, -45, 0.1, -11, 7.2, 6.0);
    addSprite(textures.midProp, 24, 0.1, -12, 6.5, 5.5);
  }

  // Nuvens pixel-art
  const clouds = [
    [-65, 36, -24, 15, 6.2, 0.35],
    [-22, 44, -34, 19, 7.6, 0.25],
    [26, 38, -28, 16, 6.6, 0.3],
    [-45, 56, -46, 22, 9.0, 0.18],
  ].map(([x, y, z, w, h, spd]) => ({ sp: addSprite(textures.cloud, x, y, z, w, h), spd }));

  // Vida aérea temática (gaivotas no farol, águia no cânion)
  const critters = [];
  if (textures.critter) {
    const specs = biome.id === 'lighthouse'
      ? [[-40, 22, -12, 2.4, 1.4, 2.6], [-18, 28, -16, 2.1, 1.2, 2.1], [10, 24, -14, 2.2, 1.3, 2.4]]
      : [[-30, 32, -18, 3.8, 2.2, 1.8]];
    specs.forEach(([x, y, z, w, h, spd], idx) => {
      critters.push({ sp: addSprite(textures.critter, x, y, z, w, h), baseY: y + h / 2, spd, phase: idx * 1.9 });
    });
  }

  // === PRIMEIRO PLANO (Z = +6.8..+7.4): paralaxe sem obstruir o triângulo ===
  const fg = {
    leftBush: addSprite(textures.bush, -46, -0.3, 6.8, 2.6, 2.0),
    leftRock: addSprite(textures.rock, -50, -0.3, 7.4, 2.2, 1.6),
    rightBush: addSprite(textures.bush, 19, -0.3, 6.8, 2.8, 2.1),
    rightRock: addSprite(textures.rock, 23, -0.3, 7.4, 2.3, 1.7),
  };

  return { sidewalkMesh, clouds, critters, bobbing, fg };
}

/**
 * Constrói o prédio temático 3D do bioma alcançando exatamente y = H no ponto mais alto.
 */
export function buildThemedBuilding(group, biome, textures, H, bldW) {
  disposeGroup(group);

  const bldD = 8.2;
  const cx = bldW / 2;
  const style = biome.building.style;

  const gfTex = textures.groundFloor.clone();
  gfTex.needsUpdate = true;
  const upTex = textures.facade.clone();
  upTex.needsUpdate = true;
  const roofTex = textures.roof.clone();
  roofTex.needsUpdate = true;

  const gfMat = new THREE.MeshStandardMaterial({ map: gfTex, roughness: 0.86 });
  const upMat = new THREE.MeshStandardMaterial({ map: upTex, roughness: 0.82 });
  const darkMat = new THREE.MeshStandardMaterial({ color: biome.building.parapetHex, roughness: 0.78 });

  if (style === 'lighthouse') {
    const lanternH = Math.min(3.4, Math.max(1.5, H * 0.14));
    const bodyH = Math.max(2.0, H - lanternH);
    const baseH = Math.min(2.4, bodyH * 0.35);
    const shaftH = Math.max(0.6, bodyH - baseH);

    // Base em pedra marítima
    const base = new THREE.Mesh(new THREE.CylinderGeometry(bldW * 0.42, bldW * 0.48, baseH, 8), gfMat);
    base.position.set(cx, baseH / 2, 0);
    base.castShadow = base.receiveShadow = true;
    group.add(base);

    // Torre cônica listrada vermelho/branco
    upTex.repeat.set(2, Math.max(1, shaftH / 4.2));
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(bldW * 0.28, bldW * 0.41, shaftH, 8), upMat);
    shaft.position.set(cx, baseH + shaftH / 2, 0);
    shaft.castShadow = shaft.receiveShadow = true;
    group.add(shaft);

    // Mirante / galeria circular
    const gallery = new THREE.Mesh(new THREE.CylinderGeometry(bldW * 0.38, bldW * 0.33, 0.45, 8), darkMat);
    gallery.position.set(cx, bodyH + 0.1, 0);
    group.add(gallery);

    // Lanterna luminosa + cúpula vermelha atingindo exatamente y = H
    const glassH = lanternH * 0.52;
    const capH = lanternH * 0.48;
    const lantern = new THREE.Mesh(
      new THREE.CylinderGeometry(bldW * 0.21, bldW * 0.21, glassH, 8),
      new THREE.MeshBasicMaterial({ color: 0xfef08a })
    );
    lantern.position.set(cx, bodyH + glassH / 2, 0);
    group.add(lantern);

    const cap = new THREE.Mesh(
      new THREE.ConeGeometry(bldW * 0.26, capH, 8),
      new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.6 })
    );
    cap.position.set(cx, bodyH + glassH + capH / 2, 0);
    cap.castShadow = true;
    group.add(cap);
    return;
  }

  if (style === 'lookout') {
    const cabinH = Math.min(3.6, Math.max(1.8, H * 0.18));
    const towerH = Math.max(1.8, H - cabinH);
    const tW = bldW * 0.72;
    upTex.repeat.set(Math.max(1, Math.round(tW / 3)), Math.max(1, towerH / 3));

    const frame = new THREE.Mesh(new THREE.BoxGeometry(tW, towerH, tW), upMat);
    frame.position.set(cx, towerH / 2, 0);
    frame.castShadow = frame.receiveShadow = true;
    group.add(frame);

    // Plataforma mirante de madeira
    const deck = new THREE.Mesh(new THREE.BoxGeometry(bldW * 0.96, 0.42, bldW * 0.96), darkMat);
    deck.position.set(cx, towerH + 0.1, 0);
    deck.castShadow = true;
    group.add(deck);

    // Cabine envidraçada + telhado piramidal de madeira atingindo y = H
    const cabBodyH = cabinH * 0.56;
    const roofH = cabinH * 0.44;
    const cabin = new THREE.Mesh(
      new THREE.BoxGeometry(bldW * 0.78, cabBodyH, bldW * 0.78),
      new THREE.MeshStandardMaterial({ color: 0x93d5eb, roughness: 0.4 })
    );
    cabin.position.set(cx, towerH + cabBodyH / 2, 0);
    group.add(cabin);

    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(bldW * 0.74, roofH, 4),
      new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.85 })
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.set(cx, towerH + cabBodyH + roofH / 2, 0);
    roof.castShadow = true;
    group.add(roof);
    return;
  }

  // === OBSERVATÓRIO (campus) ou TORRE DE PEDRA HISTÓRICA (ruins) ===
  const crownH = style === 'observatory'
    ? Math.min(3.2, Math.max(1.4, H * 0.14))
    : Math.min(1.2, Math.max(0.65, H * 0.07));
  const bodyH = Math.max(2.0, H - crownH);
  const gfH = Math.min(bodyH, 3.0);
  const upH = Math.max(0, bodyH - gfH);

  gfTex.repeat.set(Math.max(1, Math.round(bldW / 3)), 1);
  const gf = new THREE.Mesh(new THREE.BoxGeometry(bldW, gfH, bldD), gfMat);
  gf.position.set(cx, gfH / 2, 0);
  gf.castShadow = gf.receiveShadow = true;
  group.add(gf);

  if (upH > 0.05) {
    upTex.repeat.set(Math.max(1, Math.round(bldW / 3)), upH / 3);
    const up = new THREE.Mesh(new THREE.BoxGeometry(bldW, upH, bldD), upMat);
    up.position.set(cx, gfH + upH / 2, 0);
    up.castShadow = up.receiveShadow = true;
    group.add(up);
  }

  const parapet = new THREE.Mesh(new THREE.BoxGeometry(bldW + 0.45, 0.35, bldD + 0.45), darkMat);
  parapet.position.set(cx, bodyH + 0.05, 0);
  group.add(parapet);

  if (style === 'observatory') {
    // Cúpula metálica do Observatório atingindo exatamente y = H
    const domeR = Math.min(bldW * 0.4, bldD * 0.42);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(domeR, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.45, metalness: 0.18 })
    );
    dome.scale.set(1, crownH / domeR, 1);
    dome.position.set(cx, bodyH, 0);
    dome.castShadow = true;
    group.add(dome);

    // Fenda escura da cúpula
    const slit = new THREE.Mesh(new THREE.BoxGeometry(domeR * 1.15, crownH * 0.85, 0.65), darkMat);
    slit.position.set(cx - domeR * 0.35, bodyH + crownH * 0.42, 0);
    group.add(slit);
  } else {
    // Ameias de pedra (ruínas históricas) atingindo exatamente y = H
    const merlonMat = new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.92 });
    const count = Math.max(3, Math.round(bldW / 2.2));
    const stepX = bldW / count;
    for (let i = 0; i < count; i++) {
      const mx = stepX * (i + 0.5);
      [-bldD / 2 + 0.5, bldD / 2 - 0.5].forEach((mz) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(stepX * 0.56, crownH, 0.95), merlonMat);
        m.position.set(mx, bodyH + crownH / 2, mz);
        m.castShadow = true;
        group.add(m);
      });
    }
  }
}
