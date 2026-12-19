import * as THREE from 'three';

/**
 * IslandMeshBuilder — Geometria escultural estilo Bad North:
 *  - Paredes de falésia levemente afuniladas (base mais larga que o topo) com UV em world-Y
 *    para continuidade perfeita dos estratos entre paredão, ombros rochosos e rampas
 *  - Beiral de rocha claro emoldurando o topo gramado contrastante
 *  - Rampas maciças tangenciais até o chão (nunca planos finos flutuantes) com mesmo solo/beiral
 *  - Espuma concêntrica suave acompanhando exatamente a linha da praia
 */

export function pointInPoly(x, z, poly) {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, zi] = poly[i];
    const [xj, zj] = poly[j];
    const hit = ((zi > z) !== (zj > z)) && (x < ((xj - xi) * (z - zi)) / (zj - zi + 1e-9) + xi);
    if (hit) inside = !inside;
  }
  return inside;
}

export function makeRoundedShape(pts, cornerR = 3.0) {
  const shape = new THREE.Shape();
  const n = pts.length;
  const sp = pts.map(([x, z]) => [x, -z]);
  for (let i = 0; i < n; i++) {
    const prev = sp[(i - 1 + n) % n];
    const curr = sp[i];
    const next = sp[(i + 1) % n];
    const d1x = prev[0] - curr[0], d1y = prev[1] - curr[1];
    const d2x = next[0] - curr[0], d2y = next[1] - curr[1];
    const l1 = Math.hypot(d1x, d1y) || 1;
    const l2 = Math.hypot(d2x, d2y) || 1;
    const r = Math.min(cornerR, l1 * 0.36, l2 * 0.36);
    const p1x = curr[0] + (d1x / l1) * r, p1y = curr[1] + (d1y / l1) * r;
    const p2x = curr[0] + (d2x / l2) * r, p2y = curr[1] + (d2y / l2) * r;
    if (i === 0) shape.moveTo(p1x, p1y);
    else shape.lineTo(p1x, p1y);
    shape.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  shape.closePath();
  return shape;
}

const hexStr = (n) => `#${n.toString(16).padStart(6, '0')}`;

/**
 * Textura de falésia estilo Bad North com estrato horizontal contínuo em coordenadas world-Y.
 */
export function createCliffStoneTexture(biome) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');

  ctx.fillStyle = hexStr(biome.cliffHex);
  ctx.fillRect(0, 0, 256, 256);

  // Faixa de estrato escuro marcante (alinha em world-Y entre paredão e rampa!)
  ctx.fillStyle = '#5c636b';
  ctx.globalAlpha = 0.58;
  ctx.beginPath();
  ctx.moveTo(0, 114); ctx.bezierCurveTo(85, 118, 170, 110, 256, 114);
  ctx.lineTo(256, 132); ctx.bezierCurveTo(170, 128, 85, 136, 0, 132);
  ctx.closePath();
  ctx.fill();

  ctx.globalAlpha = 0.42;
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 114); ctx.bezierCurveTo(85, 118, 170, 110, 256, 114);
  ctx.moveTo(0, 132); ctx.bezierCurveTo(85, 136, 170, 128, 256, 132);
  ctx.stroke();

  // Segunda banda clara/suave + facetas verticais bem sutis
  ctx.fillStyle = hexStr(biome.strataHex);
  ctx.globalAlpha = 0.34;
  ctx.fillRect(0, 206, 256, 30);
  ctx.globalAlpha = 0.08;
  ctx.fillStyle = '#1e293b';
  [32, 114, 198].forEach((x, i) => {
    ctx.beginPath();
    ctx.moveTo(x, 0); ctx.lineTo(x + 24 + i * 4, 0);
    ctx.lineTo(x + 14 + i * 4, 256); ctx.lineTo(x - 6, 256);
    ctx.closePath();
    ctx.fill();
  });

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createGrassTopTexture(biome) {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = hexStr(biome.grassHex);
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = hexStr(biome.grassAltHex);
  ctx.globalAlpha = 0.42;
  for (let i = 0; i < 18; i++) {
    ctx.beginPath();
    ctx.ellipse((i * 53) % 240, (i * 89) % 240, 22 + (i % 3) * 10, 14 + (i % 2) * 8, i, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 0.24;
  ctx.fillStyle = '#1e293b';
  for (let i = 0; i < 22; i++) {
    ctx.beginPath();
    ctx.arc((i * 71 + 19) % 246, (i * 43 + 11) % 246, 2.1 + (i % 2), 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(0.06, 0.06);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Calcula normais externas 2D de um anel fechado (x, z)
function offsetRing(ring, dist) {
  const n = ring.length;
  // Detecta orientação (área com sinal) para garantir deslocamento sempre PARA FORA
  let area = 0;
  for (let i = 0; i < n; i++) {
    const a = ring[i], b = ring[(i + 1) % n];
    area += a.x * b.z - b.x * a.z;
  }
  const sign = area >= 0 ? -1 : 1;
  return ring.map((p, i) => {
    const prev = ring[(i - 1 + n) % n];
    const next = ring[(i + 1) % n];
    const tx = next.x - prev.x;
    const tz = next.z - prev.z;
    const len = Math.hypot(tx, tz) || 1;
    const nx = sign * (tz / len);
    const nz = sign * (-tx / len);
    return { x: p.x + nx * dist, z: p.z + nz * dist };
  });
}

// Constrói malha loftada entre 2 anéis (base mais larga -> topo mais estreito) com UV em world-Y
function buildLoftedWall(botRing, botY, topRing, topY, mat) {
  const n = botRing.length;
  const pos = [];
  const uvs = [];
  const idx = [];
  let perim = 0;

  for (let i = 0; i <= n; i++) {
    const b = botRing[i % n];
    const t = topRing[i % n];
    if (i > 0) {
      const pb = botRing[(i - 1) % n];
      perim += Math.hypot(b.x - pb.x, b.z - pb.z);
    }
    pos.push(b.x, botY, b.z, t.x, topY, t.z);
    uvs.push(perim * 0.055, botY * 0.14, perim * 0.055, topY * 0.14);
  }
  for (let i = 0; i < n; i++) {
    const a = i * 2, b = a + 1, c = a + 2, d = a + 3;
    idx.push(a, c, b, b, c, d);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

/**
 * Platô estilo Bad North com paredes afuniladas (~9°), beiral claro de rocha emoldurando
 * o topo gramado e textura com estrato contínuo em world-Y.
 */
export function buildTerraceBlock(pts, bottomY, topY, biome, stoneTex, grassTex, cornerR = 3.0) {
  const group = new THREE.Group();
  const shape = makeRoundedShape(pts, cornerR);
  const height = Math.max(0.4, topY - bottomY);
  const samplePts = shape.getSpacedPoints(76).slice(0, -1).map((p) => ({ x: p.x, z: -p.y }));

  // Leve afunilamento natural: base mais larga que o topo (assinatura Bad North!)
  const batter = Math.min(1.55, height * 0.15);
  const botRing = offsetRing(samplePts, batter);
  const rimOuter = samplePts;
  const rimInner = offsetRing(samplePts, -0.32);

  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92, metalness: 0.02, side: THREE.DoubleSide });
  const lipMat = new THREE.MeshStandardMaterial({ color: biome.cliffHex, roughness: 0.9, side: THREE.DoubleSide });
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide });

  // 1. Parede principal afunilada + chanfro do beiral rochoso
  group.add(buildLoftedWall(botRing, bottomY, rimOuter, topY - 0.14, stoneMat));
  group.add(buildLoftedWall(rimOuter, topY - 0.14, rimInner, topY, lipMat));

  // 2. Superfície caminhável de grama recuada dentro do beiral claro (topo EXATO em y = topY)
  const innerShape = new THREE.Shape(rimInner.map((p) => new THREE.Vector2(p.x, -p.z)));
  const capGeo = new THREE.ShapeGeometry(innerShape);
  capGeo.rotateX(-Math.PI / 2);
  const capMesh = new THREE.Mesh(capGeo, grassMat);
  capMesh.position.y = topY;
  capMesh.receiveShadow = true;
  group.add(capMesh);

  // Contorno delicado delimitando a grama contra o beiral de rocha
  const edgePts = rimInner.map((p) => new THREE.Vector3(p.x, topY + 0.02, p.z));
  group.add(new THREE.LineLoop(
    new THREE.BufferGeometry().setFromPoints(edgePts),
    new THREE.LineBasicMaterial({ color: 0x2c3a35, transparent: true, opacity: 0.3 })
  ));

  return { group, shape };
}

/**
 * Rampa tangencial maciça (prisma sólido até o chão, sem plano flutuante):
 * - Laterais verticais com leve afunilamento e a MESMA textura de rocha em world-Y (estrato contínuo!)
 * - Topo inclinado com o MESMO piso gramado dos platôs e beiral rochoso acompanhando a inclinação
 */
export function buildCarvedRamp(ramp, biome, stoneTex, grassTex) {
  const isZ = ramp.axis === 'z';
  const a0 = isZ ? ramp.z0 : ramp.x0;
  const a1 = isZ ? ramp.z1 : ramp.x1;
  const { y0, y1 } = ramp;
  const bMin = isZ ? ramp.xMin : ramp.zMin;
  const bMax = isZ ? ramp.xMax : ramp.zMax;
  const width = bMax - bMin;
  const bMid = (bMin + bMax) * 0.5;
  const botY = Math.min(y0, y1) - 1.5;

  const g = new THREE.Group();
  const stoneMat = new THREE.MeshStandardMaterial({ map: stoneTex, roughness: 0.92, metalness: 0.02, side: THREE.DoubleSide });
  const lipMat = new THREE.MeshStandardMaterial({ color: biome.cliffHex, roughness: 0.9, side: THREE.DoubleSide });
  const grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide });

  // Converte coordenadas (along, across, y) para mundo (x, y, z)
  const toW = (a, b, y) => (isZ ? [b, y, a] : [a, y, b]);
  const batter = 0.55;
  const lip = 0.24;

  // 1. Prisma maciço de rocha com UV contínuo em world-Y nas faces externas laterais e frente
  const addQuad = (p0, p1, p2, p3, mat, isGrass = false) => {
    const geo = new THREE.BufferGeometry();
    const verts = new Float32Array([...p0, ...p1, ...p2, ...p3]);
    const u01 = Math.hypot(p1[0] - p0[0], p1[2] - p0[2]) * 0.055;
    const uvs = isGrass
      ? new Float32Array([p0[0], -p0[2], p1[0], -p1[2], p2[0], -p2[2], p3[0], -p3[2]])
      : new Float32Array([0, p0[1] * 0.14, u01, p1[1] * 0.14, u01, p2[1] * 0.14, 0, p3[1] * 0.14]);
    geo.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    geo.setIndex([0, 1, 2, 0, 2, 3]);
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = !isGrass;
    m.receiveShadow = true;
    g.add(m);
  };

  // Paredes laterais afuniladas (esquerda bMin e direita bMax) até botY
  addQuad(toW(a0, bMin - batter, botY), toW(a1, bMin - batter, botY), toW(a1, bMin, y1 - 0.12), toW(a0, bMin, y0 - 0.12), stoneMat);
  addQuad(toW(a1, bMax + batter, botY), toW(a0, bMax + batter, botY), toW(a0, bMax, y0 - 0.12), toW(a1, bMax, y1 - 0.12), stoneMat);
  // Fechamentos das extremidades até o chão
  addQuad(toW(a0, bMax + batter, botY), toW(a0, bMin - batter, botY), toW(a0, bMin, y0 - 0.12), toW(a0, bMax, y0 - 0.12), stoneMat);
  addQuad(toW(a1, bMin - batter, botY), toW(a1, bMax + batter, botY), toW(a1, bMax, y1 - 0.12), toW(a1, bMin, y1 - 0.12), stoneMat);

  // 2. Beiral fino claro acompanhando exatamente a inclinação nas duas laterais da rampa
  addQuad(toW(a0, bMin, y0 - 0.12), toW(a1, bMin, y1 - 0.12), toW(a1, bMin + lip, y1 + 0.01), toW(a0, bMin + lip, y0 + 0.01), lipMat);
  addQuad(toW(a1, bMax, y1 - 0.12), toW(a0, bMax, y0 - 0.12), toW(a0, bMax - lip, y0 + 0.01), toW(a1, bMax - lip, y1 + 0.01), lipMat);

  // 3. Superfície caminhável inclinada usando a MESMA textura de solo/grama dos platôs
  addQuad(
    toW(a0, bMin + lip, y0 + 0.01), toW(a1, bMin + lip, y1 + 0.01),
    toW(a1, bMax - lip, y1 + 0.01), toW(a0, bMax - lip, y0 + 0.01),
    grassMat, true
  );

  // Contorno fino acompanhando a inclinação (continuidade com o beiral dos platôs)
  const lineMat = new THREE.LineBasicMaterial({ color: 0x2c3a35, transparent: true, opacity: 0.3 });
  [bMin + lip, bMax - lip].forEach((b) => {
    const pA = toW(a0, b, y0 + 0.03);
    const pB = toW(a1, b, y1 + 0.03);
    g.add(new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(...pA), new THREE.Vector3(...pB)]),
      lineMat
    ));
  });

  // Pedra discreta integrada ao pé externo da subida (sem corrimão nem seta!)
  const rockMat = new THREE.MeshStandardMaterial({ color: biome.strataHex, roughness: 0.94, flatShading: true });
  const lowA = y0 < y1 ? a0 : a1;
  const lowY = Math.min(y0, y1);
  const rp = toW(lowA, bMid + width * 0.54, lowY + 0.25);
  const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.68, 0), rockMat);
  rock.scale.set(1.2, 0.72, 0.95);
  rock.position.set(...rp);
  rock.castShadow = true;
  g.add(rock);

  return g;
}

export function buildShorelineFoam(baseShape, foamHex) {
  const waveGroup = new THREE.Group();
  const rings = [];
  const rawPts = baseShape.getSpacedPoints(84);
  let cx = 0, cz = 0;
  rawPts.forEach((p) => { cx += p.x; cz += -p.y; });
  cx /= rawPts.length;
  cz /= rawPts.length;

  for (let rIdx = 0; rIdx < 3; rIdx++) {
    const pts3 = rawPts.map((p) => new THREE.Vector3(p.x - cx, 0.05 + rIdx * 0.01, -p.y - cz));
    const curve = new THREE.CatmullRomCurve3(pts3, true);
    const tube = new THREE.TubeGeometry(curve, 110, 0.22, 4, true);
    tube.scale(1, 0.12, 1);
    const mat = new THREE.MeshBasicMaterial({ color: foamHex, transparent: true, opacity: 0.78 });
    const mesh = new THREE.Mesh(tube, mat);
    mesh.position.set(cx, 0, cz);
    waveGroup.add(mesh);
    rings.push({ mesh, mat, phase: rIdx / 3 });
  }
  return { waveGroup, rings };
}
