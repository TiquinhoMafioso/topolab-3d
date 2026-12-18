import * as THREE from 'three';
import { createTreeSpriteTex, createBushSpriteTex } from './practiceProps.js';

/**
 * PracticeTerrains — 4 cenários 3D reais de campo com relevo (morros, encostas, lagos e pontes)
 * espelhando as situações dos exercícios da Fase 01:
 *  - 'flat'  : Pátio Plano (mesma cota — usa D, hᵢ e Z₁)
 *  - 'mid'   : Encosta & Lago (teodolito no meio do prédio — dois triângulos Z₁ e Z₂)
 *  - 'below' : Vale & Morro (teodolito abaixo da base do prédio — diferença Z₁ e Z₂)
 *  - 'above' : Mirante Alto (teodolito acima do topo do prédio — diferença Z₁ e Z₂)
 */

const clamp01 = (v) => Math.max(0, Math.min(1, v));
const smoothstep = (e0, e1, x) => {
  const t = clamp01((x - e0) / (e1 - e0 || 1));
  return t * t * (3 - 2 * t);
};
// Morro suave em cúpula (subível a pé)
const hillBump = (x, z, cx, cz, r, h) => {
  const d = Math.hypot(x - cx, z - cz);
  if (d >= r) return 0;
  const t = 1 - d / r;
  return h * t * t * (3 - 2 * t);
};

export const SCENARIO_IDS = ['flat', 'mid', 'below', 'above'];

export function createPracticeScenario(kind = null) {
  const id = kind && SCENARIO_IDS.includes(kind)
    ? kind
    : SCENARIO_IDS[Math.floor(Math.random() * SCENARIO_IDS.length)];

  if (id === 'flat') {
    const targetH = Math.round((14 + Math.random() * 14) * 10) / 10;
    return {
      id,
      title: 'Pátio Plano (Terreno Nivelado)',
      shortTag: 'Terreno Plano',
      desc: 'Pátio nivelado na base do edifício com pequenos morros subíveis nas laterais. Escolha onde montar o tripé e meça a altura do prédio.',
      targetH,
      buildingBaseY: 0,
      spawn: { x: -34, z: 2 },
      obstacles: [
        { x: -19, z: 5.5, r: 0.72, kind: 'tree' },
        { x: -31, z: -6.5, r: 0.72, kind: 'tree' },
      ],
      extraBoxes: [{ minX: -15.3, maxX: -12.7, minZ: -8.3, maxZ: -6.7 }],
      hasLake: false,
      getGroundY(x, z) {
        // Pátio central totalmente plano; pequenos morros claros e subíveis nas bordas
        return hillBump(x, z, -44, -18, 12, 3.2) + hillBump(x, z, -24, 19, 11, 2.6) + hillBump(x, z, 18, 16, 12, 3.4);
      },
      isWalkable: () => true,
    };
  }

  if (id === 'mid') {
    const targetH = Math.round((15 + Math.random() * 10) * 10) / 10;
    const terraceY = Math.round(Math.min(8.5, targetH * 0.40) * 10) / 10;
    return {
      id,
      title: 'Encosta & Lago (Teodolito no Meio)',
      shortTag: 'Dois Triângulos',
      desc: 'Encosta intermediária acima do lago, no meio da altura do prédio. Use a passarela lateral para puxar a trena horizontal até a fachada.',
      targetH,
      buildingBaseY: 0,
      terraceY,
      spawn: { x: -36, z: 0.5 },
      obstacles: [
        { x: -42, z: -7.5, r: 0.72, kind: 'tree' },
        { x: -30, z: -9.0, r: 0.72, kind: 'tree' },
      ],
      extraBoxes: [],
      hasLake: true,
      lakeY: -0.35,
      getGroundY(x, z) {
        const extra = hillBump(x, z, -48, 16, 12, 2.8) + hillBump(x, z, 16, 16, 11, 2.6);
        if (x <= -25) return terraceY + extra;
        if (x >= -7) return extra;
        if (z >= 4.8 && z <= 10.0) {
          return terraceY * (1 - smoothstep(-25, -7, x));
        }
        const t = (x + 25) / 18;
        const edge = terraceY * (1 - smoothstep(0, 0.34, t));
        const dip = Math.sin(clamp01((t - 0.18) / 0.82) * Math.PI) * 1.35;
        return edge - dip;
      },
      isWalkable(x, z) {
        if (x > -22.2 && x < -8.8 && (z < 5.0 || z > 9.8)) return false;
        return true;
      },
    };
  }

  if (id === 'below') {
    const targetH = Math.round((13 + Math.random() * 11) * 10) / 10;
    const hillY = Math.round((4.5 + Math.random() * 2.2) * 10) / 10;
    return {
      id,
      title: 'Vale & Morro (Teodolito Abaixo)',
      shortTag: 'Teodolito Abaixo',
      desc: 'O edifício está no topo de um morro suave acima do vale. Estacione no vale (ou suba nos morrinhos laterais) e meça D horizontal até a fachada.',
      targetH,
      buildingBaseY: hillY,
      hillY,
      spawn: { x: -37, z: 1.5 },
      obstacles: [
        { x: -27, z: 7.5, r: 0.72, kind: 'tree' },
        { x: -34, z: -8.0, r: 0.72, kind: 'tree' },
      ],
      extraBoxes: [],
      hasLake: true,
      lakeY: -0.25,
      getGroundY(x, z) {
        const sideHills = hillBump(x, z, -46, 15, 11, 2.5) + hillBump(x, z, -24, 18, 10, 2.2);
        if (x <= -23) return sideHills;
        if (x >= -5) return hillY;
        return hillY * smoothstep(-23, -5, x) + sideHills * (1 - smoothstep(-23, -12, x));
      },
      isWalkable(x, z) {
        if (x > -48 && x < -25 && z < -12.5) return false;
        return true;
      },
    };
  }

  // 'above' — Mirante Alto (morro suave e claro acima do telhado)
  const targetH = Math.round((8.5 + Math.random() * 4.5) * 10) / 10;
  const lookoutY = Math.round((targetH + 2.8 + Math.random() * 1.6) * 10) / 10;
  return {
    id: 'above',
    title: 'Mirante Alto (Teodolito Acima)',
    shortTag: 'Teodolito Acima',
    desc: 'Você está em um mirante suave acima do telhado do edifício. Mire topo e base olhando para baixo e desça o morro para medir D horizontal.',
    targetH,
    buildingBaseY: 0,
    lookoutY,
    spawn: { x: -36, z: 0.5 },
    obstacles: [
      { x: -44, z: -6.5, r: 0.72, kind: 'tree' },
      { x: -43, z: 8.5, r: 0.72, kind: 'tree' },
    ],
    extraBoxes: [],
    hasLake: true,
    lakeY: -0.25,
    getGroundY(x, z) {
      const knoll = hillBump(x, z, 15, 16, 11, 2.8);
      if (x <= -28) return lookoutY;
      if (x >= -6) return knoll;
      return lookoutY * (1 - smoothstep(-28, -6, x));
    },
    isWalkable(x, z) {
      if (x > -8 && x < 16 && z < -11.5) return false;
      return true;
    },
  };
}

let cachedTreeTex = null;
let cachedBushTex = null;

function createTreeSprite(x, y, z, scale = 1) {
  if (!cachedTreeTex) cachedTreeTex = createTreeSpriteTex();
  const mat = new THREE.MeshStandardMaterial({
    map: cachedTreeTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9,
  });
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(4.2 * scale, 5.2 * scale), mat);
  sp.position.set(x, y + 2.55 * scale, z);
  sp.castShadow = true;
  return sp;
}

function createBushSprite(x, y, z, scale = 1) {
  if (!cachedBushTex) cachedBushTex = createBushSpriteTex();
  const mat = new THREE.MeshStandardMaterial({
    map: cachedBushTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.92,
  });
  const sp = new THREE.Mesh(new THREE.PlaneGeometry(2.1 * scale, 1.5 * scale), mat);
  sp.position.set(x, y + 0.72 * scale, z);
  sp.castShadow = true;
  return sp;
}

function buildTerrainMesh(scenario, textures) {
  const segX = 64;
  const segZ = 34;
  const geo = new THREE.PlaneGeometry(150, 96, segX, segZ);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  const colors = new Float32Array(pos.count * 3);
  const cGrass = new THREE.Color(0xf6fff0); // Tinta clara para manter a grama pixel-art luminosa
  const cHill = new THREE.Color(0xffffff);
  const cRock = new THREE.Color(0xe2ddd2);
  const cTrail = new THREE.Color(0xf7ead0);
  const cShore = new THREE.Color(0xf2e2be);

  for (let i = 0; i < pos.count; i++) {
    const wx = pos.getX(i) - 20;
    const wz = pos.getZ(i);
    pos.setX(i, wx);
    const y = scenario.getGroundY(wx, wz);
    pos.setY(i, y);

    const slope = Math.abs(scenario.getGroundY(wx + 0.8, wz) - y);
    let col = y > 1.2 ? cHill : cGrass;
    if (scenario.id === 'mid' && wx > -25 && wx < -7 && wz >= 4.8 && wz <= 10.0) col = cTrail;
    else if (scenario.id !== 'flat' && wx > -28 && wx < -5 && Math.abs(wz - 7.2) < 2.4) col = cTrail;
    else if (y < 0.08 && scenario.hasLake && scenario.id === 'mid' && wx > -25 && wx < -7) col = cShore;
    else if (slope > 0.42) col = cRock;
    colors[i * 3] = col.r;
    colors[i * 3 + 1] = col.g;
    colors[i * 3 + 2] = col.b;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  geo.computeVertexNormals();

  const grassTex = textures.grassTop.clone();
  grassTex.needsUpdate = true;
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(36, 24);
  grassTex.magFilter = grassTex.minFilter = THREE.NearestFilter;
  grassTex.generateMipmaps = false;

  const mesh = new THREE.Mesh(
    geo,
    new THREE.MeshStandardMaterial({
      map: grassTex, vertexColors: true, roughness: 0.96, metalness: 0.0,
    })
  );
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Constrói todo o ambiente 3D do cenário (relevo, lago, passarela, árvores, arbustos, morros ao fundo).
 */
export function buildScenarioEnvironment(worldGroup, textures, scenario) {
  while (worldGroup.children.length) worldGroup.remove(worldGroup.children[0]);
  const billboards = [];

  worldGroup.add(buildTerrainMesh(scenario, textures));

  // Piso pavimentado no platô plano ou ao redor da base do prédio
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 32;
  tileCanvas.height = 32;
  const tctx = tileCanvas.getContext('2d');
  tctx.fillStyle = '#cbd5e1';
  tctx.fillRect(0, 0, 32, 32);
  tctx.fillStyle = '#b9c6d6';
  tctx.fillRect(0, 0, 16, 16);
  tctx.fillRect(16, 16, 16, 16);
  tctx.strokeStyle = '#94a3b8';
  tctx.lineWidth = 2;
  tctx.strokeRect(0, 0, 32, 32);
  const tileTex = new THREE.CanvasTexture(tileCanvas);
  tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.magFilter = tileTex.minFilter = THREE.NearestFilter;
  tileTex.generateMipmaps = false;

  if (scenario.id === 'flat') {
    tileTex.repeat.set(36, 18);
    const courtyard = new THREE.Mesh(
      new THREE.BoxGeometry(66, 0.14, 34),
      new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.95 })
    );
    courtyard.position.set(-25, 0.01, 0);
    courtyard.receiveShadow = true;
    worldGroup.add(courtyard);
  } else {
    // Base pavimentada limpa ao redor do prédio no morro/vale
    tileTex.repeat.set(12, 10);
    const pad = new THREE.Mesh(
      new THREE.BoxGeometry(22, 0.14, 18),
      new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.95 })
    );
    pad.position.set(3, scenario.buildingBaseY + 0.02, 0);
    pad.receiveShadow = true;
    worldGroup.add(pad);
  }

  // Lago cintilante pixel-art nos cenários de campo com relevo
  if (scenario.hasLake) {
    const waterMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8, roughness: 0.25, metalness: 0.12, transparent: true, opacity: 0.84,
    });
    const lakeW = scenario.id === 'mid' ? 16.5 : 26;
    const lakeD = scenario.id === 'mid' ? 54 : 18;
    const lake = new THREE.Mesh(new THREE.PlaneGeometry(lakeW, lakeD), waterMat);
    lake.rotation.x = -Math.PI / 2;
    if (scenario.id === 'mid') lake.position.set(-16, scenario.lakeY, -4);
    else if (scenario.id === 'below') lake.position.set(-36, scenario.lakeY, -19);
    else lake.position.set(2, scenario.lakeY, -18);
    worldGroup.add(lake);
  }

  // Passarela de madeira com guarda-corpo ligando a encosta à fachada (cenário 'mid')
  if (scenario.id === 'mid') {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.9 });
    const postMat = new THREE.MeshStandardMaterial({ color: 0x5c3a1e, roughness: 0.92 });
    const steps = 14;
    for (let i = 0; i <= steps; i++) {
      const x = -24 + (i / steps) * 16;
      const y = scenario.getGroundY(x, 7.4);
      const plank = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.16, 4.6), woodMat);
      plank.position.set(x, y + 0.06, 7.4);
      plank.receiveShadow = true;
      worldGroup.add(plank);
      if (i % 3 === 0) {
        [5.2, 9.6].forEach((pz) => {
          const post = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.0, 0.18), postMat);
          post.position.set(x, y + 0.55, pz);
          post.castShadow = true;
          worldGroup.add(post);
        });
      }
    }
  }

  // Obstáculos de árvores em sprite pixel-art apoiados na cota exata do terreno
  scenario.obstacles.forEach((o, idx) => {
    const gy = scenario.getGroundY(o.x, o.z);
    const sp = createTreeSprite(o.x, gy, o.z, idx === 0 ? 1.05 : 0.95);
    worldGroup.add(sp);
    billboards.push(sp);
  });

  // Arbustos decorativos + árvores de fundo apoiados no relevo
  [[-46, 12], [-14, 13.5], [-40, -13], [16, 11], [15, -10]].forEach(([bx, bz], i) => {
    const gy = scenario.getGroundY(bx, bz);
    if (scenario.hasLake && gy < scenario.lakeY + 0.2) return;
    const b = createBushSprite(bx, gy, bz, 0.85 + (i % 2) * 0.25);
    worldGroup.add(b);
    billboards.push(b);
  });

  // Banco no cenário plano
  if (scenario.id === 'flat') {
    const wood = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 });
    const seat = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.65), wood);
    seat.position.set(-14, 0.56, -7.5);
    seat.castShadow = true;
    worldGroup.add(seat);
  }

  // Colinas suaves e baixas no horizonte para compor o fundo sem bloquear a vista
  const hillMat = new THREE.MeshStandardMaterial({ color: 0x8bc984, roughness: 0.98 });
  [[-22, -52, 32, 6.5], [26, -48, 28, 7.5], [46, 26, 28, 6.5], [-60, 42, 34, 7.0]].forEach(([hx, hz, r, h]) => {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(r, h, 9), hillMat);
    cone.position.set(hx, h * 0.42 - 0.8, hz);
    worldGroup.add(cone);
  });

  return { billboards };
}
