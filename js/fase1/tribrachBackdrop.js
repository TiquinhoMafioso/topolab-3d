import * as THREE from 'three';
import { getIslandBiome } from './islandBiomes.js';

/**
 * TribrachBackdrop — Cenário imersivo 360° em escala real calibrada pela altura do tripé
 * (`u = tripodH / 1.5`, unidades da cena por metro real): terreno amplo (~46·u),
 * árvores de 5,5·u a 8,5·u a 14·u–30·u de distância, pedrinhas próximas na escala das sapatas,
 * rochas maiores ao fundo e horizonte suave na neblina do bioma ativo.
 */

export function createTribrachBackdrop(scene, hemiLight = null, tripodH = 3.6) {
  const u = Math.max(1.0, tripodH / 1.5); // ~2,4 unidades por metro real
  const group = new THREE.Group();
  group.name = 'tribrach-biome-backdrop';
  scene.add(group);

  const groundHeightAt = (x, z) => {
    const r = Math.hypot(x, z);
    const flatR = 4.5 * u;
    if (r <= flatR) return 0;

    // Transição muito suave do platô plano sob o tripé para colinas gentis ao longe
    const t = Math.min(1, (r - flatR) / (8 * u));
    const blend = t * t * (3 - 2 * t);
    let y = blend * (
      0.85 * u * Math.sin(x * (0.09 / u) + z * (0.07 / u)) +
      0.55 * u * Math.cos(x * (0.06 / u) - z * (0.10 / u)) +
      0.22 * u
    );
    // Descida suave para o mar distante somente após 38·u
    const shoreR = 38 * u;
    if (r > shoreR) {
      const dt = Math.min(1, (r - shoreR) / (10 * u));
      y -= dt * dt * (2.6 * u);
    }
    return y;
  };

  // 1. Solo amplo (~96·u × 96·u, sem efeito "planetinha")
  const terrainSize = 96 * u;
  const planeGeo = new THREE.PlaneGeometry(terrainSize, terrainSize, 42, 42);
  planeGeo.rotateX(-Math.PI / 2);
  const pos = planeGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, groundHeightAt(pos.getX(i), pos.getZ(i)));
  }
  planeGeo.computeVertexNormals();

  const terrainMat = new THREE.MeshStandardMaterial({
    color: 0x89b274, roughness: 0.95, metalness: 0.02, flatShading: true,
  });
  const terrainMesh = new THREE.Mesh(planeGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);

  // 2. Marca discreta de estação sob o eixo do tripé (piquete + anel vermelho fino)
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
  centerRing.position.y = 0.014;
  group.add(centerRing);

  // 3. Mar amplo ao longe fundindo-se à neblina do horizonte
  const seaMat = new THREE.MeshStandardMaterial({ color: 0x99b1b3, roughness: 0.72, metalness: 0.05 });
  const sea = new THREE.Mesh(new THREE.RingGeometry(36 * u, 118 * u, 48), seaMat);
  sea.rotation.x = -Math.PI / 2;
  sea.position.y = -0.55 * u;
  group.add(sea);

  // 4. Entorno 360° em escala real
  const propsGroup = new THREE.Group();
  group.add(propsGroup);

  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4a33, roughness: 0.94, flatShading: true });
  const leafMats = [0, 1, 2].map(() => new THREE.MeshStandardMaterial({ color: 0x3a6149, roughness: 0.92, flatShading: true }));
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x8c9aa6, roughness: 0.94, flatShading: true });
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x769e63, roughness: 0.95, flatShading: true });

  // 11 árvores em anel distante (14·u a 30·u) com altura real entre 5,5·u e 8,5·u (3,6x–5,6x o tripé)
  const treeSpecs = [
    [0.22, 16, 6.2], [0.78, 22, 7.6], [1.32, 18, 6.8], [1.90, 27, 8.2],
    [2.48, 15, 5.8], [3.05, 24, 7.4], [3.62, 19, 6.5], [4.18, 29, 8.4],
    [4.75, 17, 6.0], [5.32, 23, 7.8], [5.85, 21, 7.0],
  ];

  // Pedrinhas/tufos pequenos próximos (4,5·u–9,5·u, altura 0,15·u–0,32·u) na escala das sapatas
  const nearPebbles = [
    [0.4, 5.2, 0.22], [1.6, 6.8, 0.28], [2.7, 5.8, 0.18],
    [3.9, 7.4, 0.30], [5.1, 6.0, 0.20], [5.9, 8.2, 0.25],
  ];

  // Rochas maiores (0,6·u–1,15·u) apenas ao fundo perto das árvores (13·u–24·u)
  const farBoulders = [
    [0.55, 15, 0.85], [1.65, 19, 1.05], [2.75, 16, 0.72],
    [3.85, 22, 1.12], [4.95, 17, 0.90], [5.60, 20, 0.78],
  ];

  function rebuildProps(biome) {
    while (propsGroup.children.length) propsGroup.remove(propsGroup.children[0]);
    const isPine = biome.treeStyle === 'pine';

    treeSpecs.forEach(([ang, rMeters, hMeters], i) => {
      const tx = Math.cos(ang) * rMeters * u;
      const tz = Math.sin(ang) * rMeters * u;
      const ty = groundHeightAt(tx, tz);
      const totalH = hMeters * u;

      const t = new THREE.Group();
      t.position.set(tx, ty - 0.12 * u, tz);
      t.rotation.y = i * 1.3;

      const trunkH = totalH * (isPine ? 0.30 : 0.42);
      const trunkR = totalH * 0.048;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(trunkR * 0.65, trunkR, trunkH, 6), trunkMat);
      trunk.position.y = trunkH * 0.5;
      t.add(trunk);

      const lmA = leafMats[i % 3], lmB = leafMats[(i + 1) % 3], lmC = leafMats[(i + 2) % 3];
      if (isPine) {
        const c1 = new THREE.Mesh(new THREE.ConeGeometry(totalH * 0.24, totalH * 0.46, 6), lmA);
        c1.position.y = trunkH + totalH * 0.16;
        const c2 = new THREE.Mesh(new THREE.ConeGeometry(totalH * 0.18, totalH * 0.40, 6), lmB);
        c2.position.y = trunkH + totalH * 0.38;
        const c3 = new THREE.Mesh(new THREE.ConeGeometry(totalH * 0.11, totalH * 0.30, 6), lmC);
        c3.position.y = trunkH + totalH * 0.58;
        t.add(c1, c2, c3);
      } else {
        const rMain = totalH * 0.26;
        const c1 = new THREE.Mesh(new THREE.IcosahedronGeometry(rMain, 1), lmA);
        c1.position.set(0, trunkH + rMain * 0.72, 0);
        const c2 = new THREE.Mesh(new THREE.IcosahedronGeometry(rMain * 0.78, 1), lmB);
        c2.position.set(rMain * 0.65, trunkH + rMain * 0.48, rMain * 0.22);
        const c3 = new THREE.Mesh(new THREE.IcosahedronGeometry(rMain * 0.72, 1), lmC);
        c3.position.set(-rMain * 0.58, trunkH + rMain * 0.56, -rMain * 0.25);
        t.add(c1, c2, c3);
      }
      propsGroup.add(t);
    });

    nearPebbles.forEach(([ang, rMeters, szMeters], i) => {
      const rx = Math.cos(ang) * rMeters * u, rz = Math.sin(ang) * rMeters * u;
      const ry = groundHeightAt(rx, rz), sz = szMeters * u;
      const peb = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), rockMat);
      peb.scale.set(1.25, 0.55, 1.0);
      peb.position.set(rx, ry + sz * 0.28, rz);
      peb.rotation.y = i * 1.1;
      propsGroup.add(peb);
    });

    farBoulders.forEach(([ang, rMeters, szMeters], i) => {
      const rx = Math.cos(ang) * rMeters * u, rz = Math.sin(ang) * rMeters * u;
      const ry = groundHeightAt(rx, rz), sz = szMeters * u;
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(sz, 0), rockMat);
      rock.scale.set(1.35, 0.72, 1.05);
      rock.position.set(rx, ry + sz * 0.34, rz);
      rock.rotation.y = i * 0.9;
      propsGroup.add(rock);

      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(sz * 0.78, 0), bushMat);
      bush.scale.set(1.2, 0.75, 1.0);
      bush.position.set(rx + sz * 1.1, ry + sz * 0.42, rz + sz * 0.45);
      propsGroup.add(bush);
    });
  }

  let currentBiomeId = null;
  function setBiome(biomeId = 'chalk') {
    const biome = getIslandBiome(biomeId);
    if (biome.id === currentBiomeId) return;
    currentBiomeId = biome.id;

    scene.background = new THREE.Color(biome.fogHex);
    scene.fog = new THREE.Fog(biome.fogHex, 18 * u, 58 * u);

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
