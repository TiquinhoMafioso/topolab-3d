import * as THREE from 'three';

/**
 * DistantLighthouse3D — Farol costeiro distante no estilo Bad North / low-poly estilizado
 * sobre rochedo no mar (~55–75 m de Colinas), calibrado em 3 variações de desnível:
 *  - `below`: falésia alta (baseY 7,5–10,5 m, H 12–20 m) com degraus rochosos para o Estagiário
 *  - `mid`:   rochedo baixo (baseY 0,8–1,5 m, H 14–24 m)
 *  - `above`: rochedo raso (baseY 0,7 m, H 8,0–10,5 m, topo abaixo da colina mirante)
 */

const LIGHTHOUSE_POS = { x: 50, z: -12 };
const rand = (min, max) => min + Math.random() * (max - min);

export function createLighthouseConfig(variant = 'mid') {
  const v = variant === 'below' || variant === 'above' ? variant : 'mid';
  let baseY, targetH;
  if (v === 'below') {
    baseY = Number(rand(7.6, 10.2).toFixed(1));
    targetH = Math.round(rand(12, 20));
  } else if (v === 'above') {
    baseY = 0.7;
    targetH = Number((Math.round(rand(16, 21)) * 0.5).toFixed(1)); // 8,0..10,5 m
  } else {
    baseY = Number(rand(0.8, 1.5).toFixed(1));
    targetH = Math.round(rand(14, 24));
  }
  return {
    variant: v,
    pos: { ...LIGHTHOUSE_POS },
    baseY,
    targetH,
    miraPos: { x: LIGHTHOUSE_POS.x - 4.4, y: baseY, z: LIGHTHOUSE_POS.z + 0.6 },
  };
}

/** Altura de superfície no rochedo do farol (incluindo subida suave na face oeste em `below`). */
export function getLighthouseRockSurfaceY(lh, x, z) {
  if (!lh) return -2;
  const dx = x - lh.pos.x, dz = z - lh.pos.z;
  const d = Math.hypot(dx, dz);
  if (d <= 6.8) return lh.baseY;
  // Escadaria rochosa na face oeste voltada para a ilha (para o Estagiário subir/descer sem atravessar a rocha)
  if (dx < -4.5 && dx > -11.8 && Math.abs(dz) < 4.5) {
    const t = Math.max(0, Math.min(1, (-dx - 6.6) / 4.8));
    return Math.max(0.45, lh.baseY * (1 - t));
  }
  return -2;
}

function makeMat(hex, roughness = 0.85, extra = {}) {
  return new THREE.MeshStandardMaterial({ color: hex, roughness, flatShading: true, ...extra });
}

export function buildDistantLighthouse(worldGroup, biome, cfg) {
  const group = new THREE.Group();
  const { pos, baseY, targetH, miraPos } = cfg;
  group.position.set(pos.x, 0, pos.z);

  const rockMat = makeMat(biome.cliffHex ?? 0x45454d, 0.94);
  const topRockMat = makeMat(biome.grassHex ?? 0x9aa47b, 0.92);
  const whiteMat = makeMat(0xf8f5ee, 0.78);
  const redMat = makeMat(0xb9382c, 0.76);
  const darkMat = makeMat(0x283238, 0.72);
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a, emissive: 0xf59e0b, emissiveIntensity: 0.95, roughness: 0.25,
  });

  // 1. Rochedo/falésia costeira (platô plano exato em y = baseY)
  const rockH = baseY + 1.8;
  const rock = new THREE.Mesh(new THREE.CylinderGeometry(7.2, 9.6 + baseY * 0.28, rockH, 9), rockMat);
  rock.position.y = (baseY - 1.8) * 0.5;
  rock.castShadow = true; rock.receiveShadow = true;
  group.add(rock);

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(6.8, 7.1, 0.24, 9), topRockMat);
  topCap.position.y = baseY - 0.12;
  topCap.receiveShadow = true;
  group.add(topCap);

  // Degraus rochosos na face oeste quando a falésia é alta (`below`) para o Estagiário subir do mar
  if (baseY > 2.5) {
    const steps = 4;
    for (let i = 0; i < steps; i++) {
      const frac = (i + 1) / (steps + 1);
      const sy = baseY * (1 - frac);
      const sx = -6.8 - i * 1.15;
      const ledge = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.7, sy + 1.2, 7), rockMat);
      ledge.position.set(sx, (sy - 1.2) * 0.5, 0.3);
      ledge.castShadow = true; ledge.receiveShadow = true;
      group.add(ledge);
    }
  }

  // Esporões rochosos laterais + anel de espuma ao redor do rochedo
  [[-6.4, 3.8, 2.3], [5.8, -3.5, 2.0], [2.4, 6.2, 1.8]].forEach(([sx, sz, sr]) => {
    const spur = new THREE.Mesh(new THREE.DodecahedronGeometry(sr, 0), rockMat);
    spur.position.set(sx, 0.45, sz); spur.scale.set(1.2, 0.75, 1.1);
    group.add(spur);
  });

  const foamR = 9.4 + baseY * 0.25;
  const foamMat = new THREE.MeshBasicMaterial({ color: biome.foamHex ?? 0xf4f7f5, transparent: true, opacity: 0.55, side: THREE.DoubleSide });
  const foam = new THREE.Mesh(new THREE.RingGeometry(foamR, foamR + 1.4, 20), foamMat);
  foam.rotation.x = -Math.PI / 2; foam.position.y = 0.06;
  group.add(foam);

  // 2. Torre do Farol calibrada: base exata em y = baseY, topo exato em y = baseY + targetH
  const plinthH = 0.65;
  const galleryH = 0.4;
  const lanternH = Math.min(2.4, Math.max(1.35, targetH * 0.14));
  const roofH = Math.min(2.0, Math.max(1.15, targetH * 0.12));
  const shaftH = Math.max(3.6, targetH - plinthH - galleryH - lanternH - roofH);

  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.7, plinthH, 8), darkMat);
  plinth.position.y = baseY + plinthH * 0.5;
  plinth.castShadow = true; plinth.receiveShadow = true;
  group.add(plinth);

  const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(2.74, 2.74, 0.18, 8), redMat);
  baseRing.position.y = baseY + 0.09;
  group.add(baseRing);

  const rBot = 2.2, rTop = 1.45;
  const segRatios = [0.34, 0.18, 0.30, 0.18];
  let curY = baseY + plinthH;
  segRatios.forEach((ratio, idx) => {
    const h = shaftH * ratio;
    const t0 = (curY - (baseY + plinthH)) / shaftH;
    const t1 = (curY + h - (baseY + plinthH)) / shaftH;
    const rb = rBot + (rTop - rBot) * t0;
    const rt = rBot + (rTop - rBot) * t1;
    const seg = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h + 0.02, 8), idx % 2 === 0 ? whiteMat : redMat);
    seg.position.y = curY + h * 0.5;
    seg.castShadow = true; seg.receiveShadow = true;
    group.add(seg);
    curY += h;
  });

  const gallery = new THREE.Mesh(new THREE.CylinderGeometry(1.92, 1.75, galleryH, 8), darkMat);
  gallery.position.y = curY + galleryH * 0.5;
  group.add(gallery);
  curY += galleryH;

  const lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.25, 1.25, lanternH, 8), glassMat);
  lantern.position.y = curY + lanternH * 0.5;
  group.add(lantern);
  curY += lanternH;

  const roof = new THREE.Mesh(new THREE.ConeGeometry(1.5, roofH, 8), redMat);
  roof.position.y = curY + roofH * 0.5;
  roof.castShadow = true;
  group.add(roof);

  // 3. Estaca visível da base do Farol (local da Mira Falante)
  const sx = miraPos.x - pos.x, sz = miraPos.z - pos.z;
  const stake = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.85, 6), redMat);
  stake.position.set(sx, baseY + 0.42, sz);
  const stakeRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.65, 16), new THREE.MeshBasicMaterial({ color: 0xf59e0b, side: THREE.DoubleSide }));
  stakeRing.rotation.x = -Math.PI / 2;
  stakeRing.position.set(sx, baseY + 0.04, sz);
  group.add(stake, stakeRing);

  worldGroup.add(group);
  return {
    group,
    update(tSec) {
      glassMat.emissiveIntensity = 0.85 + Math.sin(tSec * 2.4) * 0.25;
      const sc = 1.0 + ((tSec * 0.18) % 1) * 0.09;
      foam.scale.set(sc, sc, 1);
      foamMat.opacity = Math.sin(((tSec * 0.18) % 1) * Math.PI) * 0.65;
    },
  };
}

/** Constrói o Marco Topográfico RN de concreto com placa verde flutuante `RN · Cota = XXX,XX m`. */
export function buildRnBenchmark3D(worldGroup, rn) {
  if (!rn) return null;
  const g = new THREE.Group();
  g.position.set(rn.x, rn.y, rn.z);

  const concrete = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.28, 0.42, 6), makeMat(0xcbd5e1, 0.9));
  concrete.position.y = 0.21; concrete.castShadow = true; concrete.receiveShadow = true;
  const brass = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 8), makeMat(0xd99b26, 0.45));
  brass.position.y = 0.43;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.45, 0.62, 18),
    new THREE.MeshBasicMaterial({ color: 0x2e7d5b, transparent: true, opacity: 0.72, side: THREE.DoubleSide })
  );
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03;

  const cv = document.createElement('canvas');
  cv.width = 360; cv.height = 84;
  const ctx = cv.getContext('2d');
  ctx.fillStyle = '#faf5e8'; ctx.strokeStyle = '#2e7d5b'; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.roundRect(6, 6, 348, 72, 14); ctx.fill(); ctx.stroke();
  ctx.fillStyle = '#2e7d5b'; ctx.font = '800 28px Inter, sans-serif'; ctx.textAlign = 'center';
  const cotaTxt = Number(rn.cota).toFixed(2).replace('.', ',');
  ctx.fillText(`RN · Cota = ${cotaTxt} m`, 180, 52);

  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), transparent: true, depthTest: false }));
  sp.scale.set(3.2, 0.75, 1); sp.position.set(0, 1.38, 0);
  g.add(concrete, brass, ring, sp);
  worldGroup.add(g);
  return g;
}
