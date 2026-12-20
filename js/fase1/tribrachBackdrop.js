import * as THREE from 'three';
import { getIslandBiome } from './islandBiomes.js';

/**
 * TribrachBackdrop — Cenário imersivo 360° do bioma ativo (`chalk`, `heather`, `slate`, `frost`)
 * para o viewport do modal de Nivelamento 3D: céu/neblina, terreno amplo contínuo (plano sob o
 * tripé com leve ondulação distante), piquete central, mar no horizonte e árvores/rochas low-poly.
 */

function groundHeightAt(x, z) {
  const r = Math.hypot(x, z);
  if (r <= 3.6) return 0;
  // Transição suave do platô central plano para ondulação leve
  const t = Math.min(1, (r - 3.6) / 3.2);
  const blend = t * t * (3 - 2 * t);
  let y = blend * (0.42 * Math.sin(x * 0.28 + z * 0.22) + 0.28 * Math.cos(x * 0.19 - z * 0.31) + 0.12);
  // Descida suave para a água nas bordas distantes (r > 13.5 m)
  if (r > 13.5) {
    const dt = Math.min(1, (r - 13.5) / 4.2);
    y -= dt * dt * 1.4;
  }
  return y;
}

export function createTribrachBackdrop(scene, hemiLight = null) {
  const group = new THREE.Group();
  group.name = 'tribrach-biome-backdrop';
  scene.add(group);

  // 1. Terreno amplo contínuo (raio ~18 m, 100% plano sob as 3 pernas do tripé)
  const terrainGeo = new THREE.CircleGeometry(18.5, 42);
  // Subdivide usando PlaneGeometry recortado radialmente para ter facetas low-poly ricas
  const planeGeo = new THREE.PlaneGeometry(36, 36, 34, 34);
  planeGeo.rotateX(-Math.PI / 2);
  const pos = planeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i);
    pos.setY(i, groundHeightAt(x, z));
  }
  planeGeo.computeVertexNormals();
  terrainGeo.dispose();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x89b274, roughness: 0.95, metalness: 0.02, flatShading: true,
  });
  const terrainMesh = new THREE.Mesh(planeGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Marca discreta de estação (piquete + anel vermelho sutil sob o eixo central)
  const stake = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.065, 0.09, 6),
    new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.9 })
  );
  stake.position.set(0, 0.02, 0);
  group.add(stake);

  const centerRing = new THREE.Mesh(
    new THREE.RingGeometry(0.11, 0.20, 24),
    new THREE.MeshBasicMaterial({ color: 0xdc2626, side: THREE.DoubleSide, transparent: true, opacity: 0.85 })
  );
  centerRing.rotation.x = -Math.PI / 2;
  centerRing.position.y = 0.012;
  group.add(centerRing);

  // 3. Mar distante fundindo-se à neblina do horizonte
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x99b1b3, roughness: 0.72, metalness: 0.05 });
  const sea = new THREE.Mesh(new THREE.RingGeometry(13.2, 46, 48), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.34;
  group.add(sea);

  // 4. Entorno 360° (árvores, arbustos e rochas entre raio 6,2 m e 12,2 m — fora da órbita da câmera)
  const propsGroup = new THREE.Group();
  group.add(propsGroup);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.94, flatShading: true });
  const leafMats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: 0x3a6149, roughness: 0.92, flatShading: true }));
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8c9aa6, roughness: 0.94, flatShading: true });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x769e63, roughness: 0.95, flatShading: true });

  const treeSpots = [
    [-7.6, -5.8, 1.05], [7.8, -6.4, 1.15], [9.6, 2.2, 0.95], [5.8, 8.6, 1.1],
    [-2.4, 9.8, 0.9], [-9.2, 4.4, 1.08], [-9.4, -1.6, 0.88], [1.4, -9.6, 1.0],
  ];
  const rockSpots = [
    [-6.2, -3.4, 0.75], [6.6, -2.5, 0.85], [4.8, 6.2, 0.7],
    [-5.8, 6.4, 0.8], [0.8, -7.2, 0.68], [-7.4, 1.2, 0.72],
  ];

  function rebuildProps(biome) {
    while (propsGroup.children.length) propsGroup.remove(propsGroup.children[0]);
    const isPine = biome.treeStyle === 'pine';

    treeSpots.forEach(([tx, tz, sc], i) => {
      const ty = groundHeightAt(tx, tz);
      const t = new THREE.Group();
      t.position.set(tx, ty - 0.08, tz);
      t.rotation.y = i * 1.1;

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.14 * sc, 0.22 * sc, 1.5 * sc, 5), trunkMat);
      trunk.position.y = 0.75 * sc;
      t.add(trunk);

      const lm = leafMats[i % leafMats.length];
      if (isPine) {
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(1.05 * sc, 2.1 * sc, 6), lm);
        c1.position.y = 2.0 * sc;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(0.75 * sc, 1.6 * sc, 6), leafMats[(i + 1) % 3]);
        c2.position.y = 3.05 * sc;
        t.add(c1, c2);
      } else {
        const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05 * sc, 0), lm);
        c1.position.set(0, 2.2 * sc, 0);
        const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(0.76 * sc, 0), leafMats[(i + 1) % 3]);
        c2.position.set(0.55 * sc, 1.95 * sc, 0.25 * sc);
        t.add(c1, c2);
      }
      propsGroup.add(t);
    });

    rockSpots.forEach(([rx, rz, sc], i) => {
      const ry = groundHeightAt(rx, rz);
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55 * sc, 0), rockMat);
      rock.scale.set(1.3, 0.65, 1.0);
      rock.position.set(rx, ry + 0.16 * sc, rz);
      rock.rotation.y = i * 0.9;
      propsGroup.add(rock);

      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.42 * sc, 0), bushMat);
      bush.scale.set(1.15, 0.72, 1.0);
      bush.position.set(rx + 0.55 * sc, ry + 0.22 * sc, rz + 0.35 * sc);
      propsGroup.add(bush);
    });
  }

  let currentBiomeId = null;

  function setBiome(biomeId = 'chalk') {
    const biome = getIslandBiome(biomeId);
    if (biome.id === currentBiomeId) return;
    currentBiomeId = biome.id;

    scene.background = new THREE.Color(biome.fogHex);
    scene.fog = new THREE.Fog(biome.fogHex, 13.5, 34);

    // No bioma frost (neve clara), escurece levemente o piso para manter contraste da bolha e travas
    const gCol = new THREE.Color(biome.grassHex);
    if (biome.id === 'frost') gCol.multiplyScalar(0.86);
    terrainMat.color.copy(gCol);
    seaMat.color.setHex(biome.seaHex);
    rockMat.color.setHex(biome.cliffHex);
    bushMat.color.setHex(biome.grassAltHex);
    biome.treeColors.forEach((hex, idx) => { if (leafMats[idx]) leafMats[idx].color.setHex(hex); });

    if (hemiLight) {
      hemiLight.color.setHex(biome.fogHex);
      hemiLight.groundColor.setHex(biome.grassAltHex);
      hemiLight.intensity = biome.id === 'frost' ? 1.12 : 1.32;
    }
    rebuildProps(biome);
  }

  setBiome('chalk');
  return { setBiome };
}
