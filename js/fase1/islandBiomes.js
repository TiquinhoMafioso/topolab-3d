import * as THREE from 'three';

/**
 * IslandBiomes — Paletas minimalistas inspiradas em Bad North (4 biomas nórdicos)
 * e construtor de estruturas arquitetônicas alvo (torre, capela, farol, bastião)
 * com acabamento caiado de branco, arestas sutis e topo rigorosamente em y = targetH.
 */

export const ISLAND_BIOMES = {
  chalk: {
    id: 'chalk',
    name: 'Falésia Branca',
    fogHex: 0xc2d0d0,
    seaHex: 0x99b1b3,
    foamHex: 0xf4f9f8,
    grassHex: 0x89b274,
    grassAltHex: 0x769e63,
    cliffHex: 0xedf2ee,
    strataHex: 0xd0dad4,
    trailHex: 0xd8cdb8,
    treeStyle: 'puffy',
    treeColors: [0x2d4d3a, 0x3a6149, 0x4b7458],
    wallHex: 0xf6f5f0,
    roofHex: 0x9eb892,
    boatHex: 0x6f3934,
  },
  heather: {
    id: 'heather',
    name: 'Charneca & Pinheiros',
    fogHex: 0xb4c2c4,
    seaHex: 0x8ea6a9,
    foamHex: 0xf0f6f6,
    grassHex: 0xcfa191,
    grassAltHex: 0xc19182,
    cliffHex: 0x6f686d,
    strataHex: 0x585258,
    trailHex: 0xdec0b1,
    treeStyle: 'pine',
    treeColors: [0x3b313e, 0x4b3f4e, 0x2f2732],
    wallHex: 0xf7f3ee,
    roofHex: 0xd99b82,
    boatHex: 0x5e4947,
  },
  slate: {
    id: 'slate',
    name: 'Ardósia em Camadas',
    fogHex: 0xbac6c9,
    seaHex: 0x94aab0,
    foamHex: 0xf3f7f8,
    grassHex: 0xcab693,
    grassAltHex: 0xbaa582,
    cliffHex: 0x7b7880,
    strataHex: 0xd8d5ce,
    trailHex: 0xdfcfa8,
    treeStyle: 'puffy',
    treeColors: [0x88a863, 0x9db76f, 0xc4b566],
    wallHex: 0xf6f4ee,
    roofHex: 0x997c7a,
    boatHex: 0x69504d,
  },
  frost: {
    id: 'frost',
    name: 'Ilha do Norte',
    fogHex: 0xcad6dc,
    seaHex: 0x9ab1bc,
    foamHex: 0xf7fbfd,
    grassHex: 0xcfdcd6,
    grassAltHex: 0xb8cbc4,
    cliffHex: 0x8c9aa6,
    strataHex: 0xe3ebf0,
    trailHex: 0xc4c9cc,
    treeStyle: 'pine',
    treeColors: [0x26413b, 0x33534c, 0x456960],
    wallHex: 0xf8fafc,
    roofHex: 0x5f7489,
    boatHex: 0x574848,
  },
};

export const BIOME_IDS = Object.keys(ISLAND_BIOMES);

export function getIslandBiome(id = null) {
  if (id && ISLAND_BIOMES[id]) return ISLAND_BIOMES[id];
  const pick = BIOME_IDS[Math.floor(Math.random() * BIOME_IDS.length)];
  return ISLAND_BIOMES[pick];
}

function addCrispBox(parent, w, h, d, mat, x, y, z, edgeMat) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  if (edgeMat) {
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
  }
  parent.add(mesh);
  return mesh;
}

/**
 * Constrói a estrutura alvo no estilo minimalista de Bad North (torre/capela/farol caiado de branco
 * com contornos discretos, arco escuro e cobertura rigorosamente em y = targetH).
 * A face frontal de medição encosta exatamente em x = 0 (centro da torre em x = 4.6, z = 0).
 */
export function buildBadNorthTarget(group, biome, targetH) {
  while (group.children.length) group.remove(group.children[0]);

  const wallMat = new THREE.MeshStandardMaterial({ color: biome.wallHex, roughness: 0.92, metalness: 0.02 });
  const roofMat = new THREE.MeshStandardMaterial({ color: biome.roofHex, roughness: 0.88, metalness: 0.04 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: 0.95 });
  const stoneMat = new THREE.MeshStandardMaterial({ color: biome.strataHex, roughness: 0.94 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x3b444e, transparent: true, opacity: 0.42 });

  const towerW = 7.6; // eixo X: [0 .. 7.6] -> face frontal rigorosamente em x = 0!
  const towerD = 7.2; // eixo Z: [-3.6 .. +3.6]
  const cx = towerW / 2;

  // Base de pedra sutil
  const plinthH = 0.9;
  addCrispBox(group, towerW + 0.3, plinthH, towerD + 0.3, stoneMat, cx, plinthH / 2, 0, edgeMat);

  // Corpo principal da torre caiada até logo abaixo da platibanda
  const capH = 0.65;
  const bodyH = Math.max(4, targetH - plinthH - capH);
  addCrispBox(group, towerW, bodyH, towerD, wallMat, cx, plinthH + bodyH / 2, 0, edgeMat);

  // Coroamento / platibanda superior cujo TOPO EXATO está em y = targetH!
  addCrispBox(group, towerW + 0.45, capH, towerD + 0.45, roofMat, cx, targetH - capH / 2, 0, edgeMat);

  // Portal em arco escuro na face frontal (x = 0)
  addCrispBox(group, 0.25, 2.5, 1.8, darkMat, -0.02, 1.25, 0, null);
  const arch = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.26, 12), darkMat);
  arch.rotation.z = Math.PI / 2;
  arch.position.set(-0.02, 2.5, 0);
  group.add(arch);

  // Rosácea / janelas verticais nórdicas minimalistas na face frontal e laterais
  const tiers = Math.max(1, Math.floor((bodyH - 2.6) / 3.4));
  for (let i = 0; i < tiers; i++) {
    const wy = plinthH + 3.6 + i * 3.3;
    if (wy > targetH - 1.8) break;
    if (i === tiers - 1) {
      // Rosácea circular característica da igreja/torre de Bad North
      const rose = new THREE.Mesh(new THREE.CylinderGeometry(1.05, 1.05, 0.18, 16), darkMat);
      rose.rotation.z = Math.PI / 2;
      rose.position.set(-0.02, wy, 0);
      group.add(rose);
    } else {
      addCrispBox(group, 0.16, 1.45, 0.65, darkMat, -0.02, wy, -1.6, null);
      addCrispBox(group, 0.16, 1.45, 0.65, darkMat, -0.02, wy, 1.6, null);
    }
    // Janelinhas laterais
    addCrispBox(group, 0.65, 1.35, 0.16, darkMat, cx, wy, -towerD / 2 - 0.02, null);
    addCrispBox(group, 0.65, 1.35, 0.16, darkMat, cx, wy, towerD / 2 + 0.02, null);
  }

  // Nave lateral mais baixa (estilo capela nórdica de Bad North, sempre abaixo de targetH)
  const naveH = Math.min(targetH * 0.45, 5.2);
  if (naveH >= 3.2) {
    addCrispBox(group, 4.4, naveH, 4.8, wallMat, towerW + 2.0, naveH / 2, 0, edgeMat);
    const roofGeo = new THREE.ConeGeometry(3.4, 1.9, 4);
    roofGeo.rotateY(Math.PI / 4);
    const roof = new THREE.Mesh(roofGeo, roofMat);
    roof.scale.set(1.0, 1, 1.12);
    roof.position.set(towerW + 2.0, naveH + 0.95, 0);
    roof.castShadow = true;
    roof.add(new THREE.LineSegments(new THREE.EdgesGeometry(roofGeo), edgeMat));
    group.add(roof);
  }
}

/**
 * Casinha nórdica decorativa pequena + barco de madeira atracado na praia (ambiente Bad North).
 */
export function createBadNorthCottage(biome) {
  const g = new THREE.Group();
  const wallMat = new THREE.MeshStandardMaterial({ color: biome.wallHex, roughness: 0.92 });
  const roofMat = new THREE.MeshStandardMaterial({ color: biome.roofHex, roughness: 0.88 });
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x2c333b, roughness: 0.95 });
  const edgeMat = new THREE.LineBasicMaterial({ color: 0x3b444e, transparent: true, opacity: 0.35 });

  addCrispBox(g, 3.4, 2.2, 2.5, wallMat, 0, 1.1, 0, edgeMat);
  const roofGeo = new THREE.CylinderGeometry(0, 2.35, 1.5, 4);
  roofGeo.rotateY(Math.PI / 4);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.scale.set(1.12, 1, 0.85);
  roof.position.set(0, 2.95, 0);
  roof.castShadow = true;
  roof.add(new THREE.LineSegments(new THREE.EdgesGeometry(roofGeo), edgeMat));
  g.add(roof);
  addCrispBox(g, 0.6, 1.1, 0.14, darkMat, -0.5, 0.55, 1.26, null);
  return g;
}

export function createNordicBoat(biome) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: biome.boatHex, roughness: 0.86 });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x3d2320, roughness: 0.92 });
  const hull = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.52, 1.25), mat);
  hull.castShadow = true;
  g.add(hull);
  // Proa e popa afiladas estilo drakkar minimalista
  [-2.55, 2.55].forEach((px) => {
    const prow = new THREE.Mesh(new THREE.ConeGeometry(0.66, 1.4, 4), mat);
    prow.rotation.z = px > 0 ? -Math.PI / 2 : Math.PI / 2;
    prow.rotation.x = Math.PI / 4;
    prow.position.set(px, 0.12, 0);
    g.add(prow);
  });
  const deck = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.92), innerMat);
  deck.position.set(0, 0.24, 0);
  g.add(deck);
  return g;
}
