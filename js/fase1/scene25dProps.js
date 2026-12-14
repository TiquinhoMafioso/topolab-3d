import * as THREE from 'three';
import { disposeGroup } from './buildingBuilder3d.js';

/**
 * Scene25DProps — Céu em gradiente 3D real, 5 nuvens em blocos (BoxGeometry),
 * solo em camadas com borda de grama em ressalto, árvores 3D em blocos (com sombra)
 * e camadas de fundo atmosféricas por bioma.
 */

export function buildSkyDome(biome) {
  const geom = new THREE.SphereGeometry(240, 20, 14);
  const pos = geom.attributes.position;
  const colors = new Float32Array(pos.count * 3);

  const cTop = new THREE.Color(biome.skyTop);
  const cMid = new THREE.Color(biome.skyBot);
  const cHor = new THREE.Color(biome.fogHex);

  const tmp = new THREE.Color();
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const t = Math.max(0, Math.min(1, y / 190));
    if (t < 0.28) {
      tmp.copy(cHor).lerp(cMid, t / 0.28);
    } else {
      tmp.copy(cMid).lerp(cTop, Math.pow((t - 0.28) / 0.72, 0.85));
    }
    colors[i * 3] = tmp.r;
    colors[i * 3 + 1] = tmp.g;
    colors[i * 3 + 2] = tmp.b;
  }
  geom.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const mat = new THREE.MeshBasicMaterial({
    vertexColors: true,
    side: THREE.BackSide,
    fog: false,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(geom, mat);
  mesh.renderOrder = -10;
  return mesh;
}

function createBlockCloud(scale = 1) {
  const grp = new THREE.Group();
  const mainMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, fog: true });
  const underMat = new THREE.MeshStandardMaterial({ color: 0xe2eef8, roughness: 0.98, fog: true });

  const parts = [
    [7.2, 2.2, 3.0, 0, 0, 0, mainMat],
    [4.4, 2.1, 2.6, -1.6, 1.3, 0.1, mainMat],
    [3.8, 1.8, 2.4, 1.9, 1.1, -0.1, mainMat],
    [6.6, 0.7, 2.7, 0, -1.0, 0, underMat],
  ];
  parts.forEach(([w, h, d, x, y, z, mat]) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w * scale, h * scale, d * scale), mat);
    m.position.set(x * scale, y * scale, z * scale);
    grp.add(m);
  });
  return grp;
}

function createBlockTree(biomeId, scale = 1) {
  const grp = new THREE.Group();
  if (biomeId === 'canyon') {
    // Cacto 3D em blocos projetando sombra
    const cMat = new THREE.MeshStandardMaterial({ color: 0x2f855a, roughness: 0.88 });
    const stem = new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 3.4 * scale, 0.65 * scale), cMat);
    stem.position.y = 1.7 * scale;
    stem.castShadow = true;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(1.1 * scale, 0.45 * scale, 0.48 * scale), cMat);
    arm.position.set(-0.65 * scale, 2.0 * scale, 0);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.45 * scale, 1.1 * scale, 0.48 * scale), cMat);
    tip.position.set(-1.05 * scale, 2.55 * scale, 0);
    arm.castShadow = tip.castShadow = true;
    grp.add(stem, arm, tip);
    return grp;
  }

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b3f20, roughness: 0.92 });
  const leafDark = new THREE.MeshStandardMaterial({ color: biomeId === 'ruins' ? 0x22543d : 0x2f855a, roughness: 0.86 });
  const leafLight = new THREE.MeshStandardMaterial({ color: biomeId === 'ruins' ? 0x2f855a : 0x48bb78, roughness: 0.84 });

  const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.65 * scale, 2.1 * scale, 0.65 * scale), trunkMat);
  trunk.position.y = 1.05 * scale;
  trunk.castShadow = true;

  // Copa em 2 níveis blocados
  const tier1 = new THREE.Mesh(new THREE.BoxGeometry(2.8 * scale, 1.7 * scale, 2.6 * scale), leafDark);
  tier1.position.y = 2.65 * scale;
  tier1.castShadow = tier1.receiveShadow = true;

  const tier2 = new THREE.Mesh(new THREE.BoxGeometry(1.9 * scale, 1.45 * scale, 1.8 * scale), leafLight);
  tier2.position.y = 4.05 * scale;
  tier2.castShadow = true;

  grp.add(trunk, tier1, tier2);
  return grp;
}

export function buildEnvironmentLayers(envGroup, biome, textures) {
  disposeGroup(envGroup);

  // 1. Esfera de céu com gradiente vertical real
  envGroup.add(buildSkyDome(biome));

  // 2. Terreno Z = 0: bloco de solo em camadas + borda de grama com leve ressalto frontal
  const groundW = 220;
  const groundH = 15.5;
  const groundD = 12.6;

  const topTex = textures.grassTop.clone();
  topTex.needsUpdate = true;
  topTex.repeat.set(groundW / 3, groundD / 3);

  const cliffTex = textures.soilLayers.clone();
  cliffTex.needsUpdate = true;
  cliffTex.repeat.set(groundW / 4, 1);

  const cliffMat = new THREE.MeshStandardMaterial({ map: cliffTex, roughness: 0.94 });
  const botMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 1 });
  const subBlock = new THREE.Mesh(
    new THREE.BoxGeometry(groundW, groundH, groundD),
    [cliffMat, cliffMat, cliffMat, botMat, cliffMat, cliffMat]
  );
  subBlock.position.set(-34, -groundH / 2 - 0.45, 0);
  subBlock.receiveShadow = true;
  envGroup.add(subBlock);

  // Ressalto frontal da grama/piso no nível 0,00 m (projetado +0,35 m sobre o barranco)
  const grassLipMat = new THREE.MeshStandardMaterial({ map: topTex, roughness: 0.86 });
  const grassEdgeMat = new THREE.MeshStandardMaterial({ color: biome.terrain.lip, roughness: 0.9 });
  const grassSlab = new THREE.Mesh(
    new THREE.BoxGeometry(groundW + 0.4, 0.52, groundD + 0.65),
    [grassEdgeMat, grassEdgeMat, grassLipMat, grassEdgeMat, grassEdgeMat, grassEdgeMat]
  );
  grassSlab.position.set(-34, -0.26, 0.15);
  grassSlab.castShadow = true;
  grassSlab.receiveShadow = true;
  envGroup.add(grassSlab);

  // Calçada de pedra sob o edifício
  const sidewalkMesh = new THREE.Mesh(
    new THREE.BoxGeometry(18, 0.2, 11.4),
    new THREE.MeshStandardMaterial({ color: biome.sidewalkHex, roughness: 0.86 })
  );
  sidewalkMesh.position.set(6, 0.1, 0);
  sidewalkMesh.receiveShadow = true;
  envGroup.add(sidewalkMesh);

  const addHill = (x, y, z, w, h, d, color) => {
    const m = new THREE.Mesh(
      new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({ color, roughness: 0.95 })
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

  // 3. Árvores 3D em blocos na margem traseira da grama (projetando sombras reais!)
  const treeCoords = biome.id === 'ruins'
    ? [[-68, -4.6, 1.1], [-50, -4.8, 1.25], [-36, -4.5, 0.95], [-19, -4.9, 1.15], [19, -4.4, 1.2], [29, -4.8, 1.05]]
    : [[-64, -4.7, 1.05], [-44, -4.6, 1.2], [-22, -4.8, 0.95], [19, -4.6, 1.15], [29, -4.7, 1.0]];
  treeCoords.forEach(([tx, tz, sc]) => {
    const tree = createBlockTree(biome.id, sc);
    tree.position.set(tx, 0, tz);
    envGroup.add(tree);
  });

  // 4. Camadas de colinas de fundo com gradação tonal atmosférica (Z = -13, -28, -56)
  const hn = biome.hills.near;
  const hm = biome.hills.mid;
  const hf = biome.hills.far;

  addHill(-60, 3.8, -14, 56, 9.5, 9, hn[0]);
  addHill(-12, 2.4, -15, 50, 7, 9, hn[1]);
  addHill(38, 4.8, -14, 48, 11.5, 9, hn[2]);

  addHill(-76, 8.5, -30, 74, 21, 13, hm[0]);
  addHill(-12, 6.2, -31, 66, 16, 13, hm[1]);
  addHill(46, 10, -30, 68, 23, 13, hm[2]);

  addHill(-62, 19, -58, 135, 44, 18, hf[0]);
  addHill(44, 23, -62, 125, 52, 18, hf[1]);

  const horizonFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(340, 58),
    new THREE.MeshBasicMaterial({ color: biome.seaHex })
  );
  horizonFloor.rotation.x = -Math.PI / 2;
  horizonFloor.position.set(-20, -1.2, -38);
  envGroup.add(horizonFloor);

  // 5. Props temáticos de segundo plano
  const bobbing = [];
  if (biome.id === 'lighthouse') {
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
  } else if (biome.id === 'ruins' || biome.id === 'canyon') {
    addSprite(textures.midProp, -45, 0.1, -10.5, 7.0, 5.8);
    addSprite(textures.midProp, 24, 0.1, -11.5, 6.2, 5.2);
  }

  // 6. 5 Nuvens estilizadas em grupos de BoxGeometry brancas flutuando devagar
  const clouds = [
    [-68, 34, -24, 1.15, 0.42],
    [-26, 44, -34, 1.35, 0.3],
    [18, 38, -28, 1.1, 0.36],
    [-46, 55, -46, 1.5, 0.22],
    [52, 48, -40, 1.25, 0.26],
  ].map(([x, y, z, sc, spd]) => {
    const grp = createBlockCloud(sc);
    grp.position.set(x, y, z);
    envGroup.add(grp);
    return { sp: grp, spd };
  });

  // 7. Aves temáticas (gaivotas / águia)
  const critters = [];
  if (textures.critter) {
    const specs = biome.id === 'lighthouse'
      ? [[-40, 22, -12, 2.4, 1.4, 2.6], [-18, 28, -16, 2.1, 1.2, 2.1], [10, 24, -14, 2.2, 1.3, 2.4]]
      : [[-30, 32, -18, 3.8, 2.2, 1.8]];
    specs.forEach(([x, y, z, w, h, spd], idx) => {
      critters.push({ sp: addSprite(textures.critter, x, y, z, w, h), baseY: y + h / 2, spd, phase: idx * 1.9 });
    });
  }

  // 8. Primeiro plano discreto nas bordas inferiores para paralaxe
  const fg = {
    leftBush: addSprite(textures.bush, -46, -0.2, 6.9, 2.5, 1.9),
    leftRock: addSprite(textures.rock, -50, -0.2, 7.4, 2.1, 1.5),
    rightBush: addSprite(textures.bush, 19, -0.2, 6.9, 2.7, 2.0),
    rightRock: addSprite(textures.rock, 23, -0.2, 7.4, 2.2, 1.6),
  };

  return { sidewalkMesh, clouds, critters, bobbing, fg };
}
