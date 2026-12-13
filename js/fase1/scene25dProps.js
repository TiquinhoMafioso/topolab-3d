import * as THREE from 'three';

/**
 * Scene25DProps — Montagem do terreno em camadas pixeladas (Z = 0),
 * primeiro plano de paralaxe (Z = +6.8..+7.4) e fundos atmosféricos (Z = -12, -28, -55).
 */

export function buildEnvironmentLayers(scene, textures) {
  // === PLANO DE MEDIÇÃO (Z = 0): Terreno em bloco 3D com corte frontal em camadas ===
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
  const botMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 1 });

  const groundMesh = new THREE.Mesh(
    new THREE.BoxGeometry(groundW, groundH, groundD),
    [sideMat, sideMat, topMat, botMat, sideMat, sideMat]
  );
  groundMesh.position.set(-34, -groundH / 2, 0);
  groundMesh.receiveShadow = true;
  scene.add(groundMesh);

  // Calçada de pedra/concreto sob o prédio no nível 0
  const sidewalkMesh = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.25, 11.5),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85 })
  );
  sidewalkMesh.position.set(6, 0.125, 0);
  sidewalkMesh.receiveShadow = true;
  scene.add(sidewalkMesh);

  const addHill = (x, y, z, w, h, d, color) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.94 })
    );
    m.position.set(x, y, z);
    scene.add(m);
  };

  const addSprite = (tex, x, y, z, w, h) => {
    const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.1 });
    const sp = new THREE.Sprite(mat);
    sp.scale.set(w, h, 1);
    sp.position.set(x, y + h / 2, z);
    scene.add(sp);
    return sp;
  };

  // === CAMADA Z = -12: colinas verdes próximas + árvores pixeladas ===
  addHill(-58, 3.5, -13, 52, 9, 8, 0x5ca44a);
  addHill(-12, 2.2, -14, 48, 6.5, 8, 0x67b352);
  addHill(36, 4.5, -13, 46, 11, 8, 0x539644);

  [[-72, -10, 0], [-52, -11, 1], [-34, -10.5, 0], [-18, -11.5, 1], [22, -10.5, 0], [34, -11, 1]].forEach(
    ([tx, tz, v]) => addSprite(v ? textures.treePine : textures.treeRound, tx, 0.2, tz, 4.4, 5.8)
  );

  // === CAMADA Z = -28: colinas costeiras + silhuetas urbanas baixas ===
  addHill(-75, 8, -28, 70, 20, 12, 0x6ba69a);
  addHill(-14, 6, -29, 64, 15, 12, 0x77b0a5);
  addHill(45, 9.5, -28, 66, 22, 12, 0x629b90);
  [[-46, 17, 5, 8], [-39, 16, 4, 6], [28, 19, 6, 9], [36, 18, 5, 7]].forEach(([bx, by, bw, bh]) =>
    addHill(bx, by, -26, bw, bh, 4, 0x8ea9bc)
  );

  // === CAMADA Z = -55: montanhas/promontório distante + mar no horizonte ===
  addHill(-60, 18, -55, 130, 42, 16, 0x8fb5d1);
  addHill(42, 22, -58, 120, 50, 16, 0x99bdd7);
  const sea = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 46),
    new THREE.MeshBasicMaterial({ color: 0x93c5fd })
  );
  sea.rotation.x = -Math.PI / 2;
  sea.position.set(-20, -1.2, -38);
  scene.add(sea);

  // Nuvens pixel-art flutuando lentamente no céu
  const clouds = [
    [-65, 36, -24, 15, 6.2, 0.35],
    [-22, 44, -34, 19, 7.6, 0.25],
    [26, 38, -28, 16, 6.6, 0.3],
    [-45, 56, -46, 22, 9.0, 0.18],
  ].map(([x, y, z, w, h, spd]) => ({ sp: addSprite(textures.cloud, x, y, z, w, h), spd }));

  // === PRIMEIRO PLANO (Z = +6.8..+7.4): arbustos/pedras nas bordas inferiores ===
  const fg = {
    leftBush: addSprite(textures.bush, -46, -0.3, 6.8, 2.6, 2.0),
    leftRock: addSprite(textures.rock, -50, -0.3, 7.4, 2.2, 1.6),
    rightBush: addSprite(textures.bush, 19, -0.3, 6.8, 2.8, 2.1),
    rightRock: addSprite(textures.rock, 23, -0.3, 7.4, 2.3, 1.7),
  };

  return { sidewalkMesh, clouds, fg };
}
