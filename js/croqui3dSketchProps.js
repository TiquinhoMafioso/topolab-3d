import * as THREE from 'three';

/**
 * Croqui3DSketchProps — Materiais procedurais com hachura diagonal a lápis,
 * terreno contínuo cor de papel creme, sombras hachuradas, árvores estilizadas
 * e os 7 alvos arquitetônicos da Fase 01 na estética "Croqui a Lápis" da Prática 3D.
 */

export const SKETCH_PAPER_HEX = 0xfaf6ee;
export const GRAPHITE_HEX = 0x3a3a3a;

const texCache = {};

function makeHatchTex(key, { bg, stroke, alpha = 0.24, step = 12, horizontal = false, cross = false, repeat = 2 }) {
  if (texCache[key]) return texCache[key];
  const s = 128, c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg; ctx.fillRect(0, 0, s, s);
  // Granulação suave de papel
  ctx.fillStyle = 'rgba(58, 58, 58, 0.035)';
  for (let i = 0; i < 180; i++) ctx.fillRect((i * 53) % s, (i * 97) % s, 2, 2);

  ctx.strokeStyle = stroke; ctx.globalAlpha = alpha; ctx.lineWidth = 1.25;
  if (horizontal) {
    for (let y = 4; y < s; y += step) {
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(s, y + ((y % 3) - 1) * 1.4); ctx.stroke();
    }
  } else {
    for (let i = -s; i < s * 2; i += step) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - s, s); ctx.stroke();
    }
    if (cross) {
      ctx.globalAlpha = alpha * 0.65;
      for (let i = -s; i < s * 2; i += step + 4) {
        ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + s, s); ctx.stroke();
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache[key] = tex;
  return tex;
}

function makeShadowHatchTex() {
  if (texCache.shadow) return texCache.shadow;
  const s = 128, c = document.createElement('canvas');
  c.width = s; c.height = s;
  const ctx = c.getContext('2d');
  ctx.save();
  ctx.beginPath(); ctx.ellipse(s / 2, s / 2, s * 0.44, s * 0.38, 0, 0, Math.PI * 2); ctx.clip();
  ctx.fillStyle = 'rgba(58, 58, 58, 0.08)'; ctx.fillRect(0, 0, s, s);
  ctx.strokeStyle = '#3a3a3a'; ctx.globalAlpha = 0.34; ctx.lineWidth = 2;
  for (let i = -s; i < s * 2; i += 8) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i - s, s); ctx.stroke();
  }
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.shadow = tex;
  return tex;
}

export function getSketchTextures() {
  return {
    terrain: makeHatchTex('terrain', { bg: '#faf6ee', stroke: '#4a4a4a', alpha: 0.08, step: 22, repeat: 18 }),
    wall:    makeHatchTex('wall',    { bg: '#f6f1e4', stroke: '#3a3a3a', alpha: 0.25, step: 11, repeat: 2 }),
    shade:   makeHatchTex('shade',   { bg: '#e3d8c3', stroke: '#3a3a3a', alpha: 0.32, step: 9, cross: true, repeat: 2 }),
    tree:    makeHatchTex('tree',    { bg: '#e7dfc9', stroke: '#3a3a3a', alpha: 0.28, step: 9, horizontal: true, repeat: 2 }),
    shadow:  makeShadowHatchTex(),
  };
}

export function addSketchMesh(parent, geo, { color = 0xffffff, map = null, edgeDeg = 24, edgeOp = 0.68 } = {}, x = 0, y = 0, z = 0) {
  const mat = new THREE.MeshLambertMaterial({ color, map });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo, edgeDeg),
    new THREE.LineBasicMaterial({ color: GRAPHITE_HEX, transparent: true, opacity: edgeOp })
  );
  mesh.add(edges);
  parent.add(mesh);
  return mesh;
}

export function makeSketchLine(pts, color, dashed = false) {
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.7, gapSize: 0.38 })
    : new THREE.LineBasicMaterial({ color });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
  if (dashed) line.computeLineDistances();
  return line;
}

function addHatchedShadow(parent, shadowTex, x, y, z, rx, rz) {
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(rx * 2, rz * 2),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.set(x, y + 0.05, z);
  parent.add(m);
}

function terrainYAt(vx, vz, L) {
  const t = Math.max(0, Math.min(1, (vx - (L.stX + 2.4)) / Math.max(2, L.D - 4.8)));
  const sm = t * t * (3 - 2 * t);
  const lat = Math.min(1, Math.abs(vz) / 8) * Math.sin(vz * 0.12 + vx * 0.06) * 0.45;
  return L.stG + (L.baseY - L.stG) * sm + lat;
}

export function buildSketchEnvironment(parent, L) {
  const tex = getSketchTextures();
  const size = Math.max(160, L.D * 5.8);
  const geo = new THREE.PlaneGeometry(size, size, 48, 22);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, terrainYAt(pos.getX(i), pos.getZ(i), L));
  geo.computeVertexNormals();
  parent.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: tex.terrain, side: THREE.DoubleSide })));

  // Linha fina de perfil topográfico em grafite ao longo do plano do croqui (z = 0)
  const profPts = [];
  for (let i = 0; i <= 36; i++) {
    const vx = L.stX - 18 + ((L.D + 38) * i) / 36;
    profPts.push(new THREE.Vector3(vx, terrainYAt(vx, 0, L) + 0.06, 0));
  }
  parent.add(makeSketchLine(profPts, GRAPHITE_HEX, false));

  // Miniatura estilizada do teodolito + tripé
  addHatchedShadow(parent, tex.shadow, L.stX + 0.25, L.stG, 0.2, 1.3, 1.1);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    parent.add(makeSketchLine([
      new THREE.Vector3(L.stX + Math.cos(a) * 0.55, L.stG, Math.sin(a) * 0.55),
      new THREE.Vector3(L.stX, L.eyeY - 0.14, 0),
    ], GRAPHITE_HEX, false));
  }
  addSketchMesh(parent, new THREE.BoxGeometry(0.46, 0.52, 0.46), { color: 0xe6c37a, map: tex.wall }, L.stX, L.eyeY, 0);
  const scope = addSketchMesh(parent, new THREE.CylinderGeometry(0.11, 0.11, 0.92, 8), { map: tex.shade }, L.stX + 0.18, L.eyeY + 0.06, 0);
  scope.rotation.z = Math.PI / 2 - ((90 - (L.Z1 || 70)) * Math.PI) / 180;

  // 4 árvores hachuradas leves ao redor (fora do plano z = 0, dando escala sem tampar a visada)
  const spots = [
    [L.stX - 7.5, -11.5, 1.1],
    [L.tgtX + 9.5, -13.0, 1.25],
    [0, -16.5, 0.95],
    [L.tgtX + 11.0, 12.5, 1.05],
  ];
  for (const [tx, tz, sc] of spots) {
    const ty = terrainYAt(tx, tz, L);
    const tg = new THREE.Group(); tg.position.set(tx, ty, tz);
    addSketchMesh(tg, new THREE.CylinderGeometry(0.18 * sc, 0.3 * sc, 2.2 * sc, 6), { map: tex.shade, edgeDeg: 32 }, 0, 1.1 * sc, 0);
    addSketchMesh(tg, new THREE.IcosahedronGeometry(1.75 * sc, 1), { map: tex.tree, edgeDeg: 34, edgeOp: 0.48 }, 0, 3.1 * sc, 0);
    addSketchMesh(tg, new THREE.IcosahedronGeometry(1.25 * sc, 1), { map: tex.tree, edgeDeg: 34, edgeOp: 0.44 }, 0.9 * sc, 2.6 * sc, 0.5 * sc);
    parent.add(tg);
    addHatchedShadow(parent, tex.shadow, tx + 0.7 * sc, ty, tz + 0.5 * sc, 2.3 * sc, 1.9 * sc);
  }
}

export function buildSketchTarget(parent, typeId, frontX, baseY, H) {
  const tex = getSketchTextures();
  const w = Math.max(3.2, Math.min(6.4, H * 0.24));
  const halfX = typeId === 'fortress_wall' ? w * 0.675
    : typeId === 'castle' ? w * 0.45
    : typeId === 'water_tower' ? w * 0.46
    : typeId === 'wind_turbine' ? 0.85
    : typeId === 'lighthouse' ? w * 0.48
    : typeId === 'windmill' ? w * 0.54
    : (w + 0.06) * 0.5;
  const centerX = frontX + halfX;
  const g = new THREE.Group(); g.position.set(centerX, baseY, 0);

  if (typeId === 'water_tower') {
    const legH = H * 0.78, cabH = H * 0.22, s = w * 0.44;
    [[-s, -s], [s, -s], [-s, s], [s, s]].forEach(([lx, lz]) => {
      const m = addSketchMesh(g, new THREE.CylinderGeometry(0.14, 0.22, legH, 6), { map: tex.shade }, lx * 0.78, legH * 0.5, lz * 0.78);
      m.rotation.z = lx > 0 ? 0.08 : -0.08; m.rotation.x = lz > 0 ? -0.08 : 0.08;
    });
    for (let f = 0.26; f < 0.74; f += 0.24) addSketchMesh(g, new THREE.BoxGeometry(w * (0.95 - f * 0.3), 0.18, w * (0.95 - f * 0.3)), { map: tex.shade }, 0, H * f, 0);
    addSketchMesh(g, new THREE.BoxGeometry(w * 0.92, cabH, w * 0.92), { map: tex.wall }, 0, legH + cabH * 0.5, 0);
  } else if (typeId === 'wind_turbine') {
    addSketchMesh(g, new THREE.CylinderGeometry(0.32, 0.85, H, 10), { map: tex.wall, edgeDeg: 30 }, 0, H * 0.5, 0);
    addSketchMesh(g, new THREE.BoxGeometry(1.7, 0.9, 1.1), { map: tex.shade }, 0, H, 0);
    for (let i = 0; i < 3; i++) {
      const b = addSketchMesh(g, new THREE.BoxGeometry(0.28, H * 0.34, 0.1), { map: tex.wall }, -0.95, H, 0);
      b.geometry.translate(0, H * 0.17, 0); b.rotation.x = (i * Math.PI * 2) / 3 + 0.3;
    }
  } else if (typeId === 'lighthouse') {
    addSketchMesh(g, new THREE.CylinderGeometry(w * 0.3, w * 0.48, H * 0.84, 10), { map: tex.wall, edgeDeg: 30 }, 0, H * 0.42, 0);
    addSketchMesh(g, new THREE.CylinderGeometry(w * 0.38, w * 0.41, H * 0.16, 10), { color: 0xe3b1a8, map: tex.shade, edgeDeg: 30 }, 0, H * 0.48, 0);
    addSketchMesh(g, new THREE.CylinderGeometry(w * 0.32, w * 0.32, H * 0.16, 10), { map: tex.shade, edgeDeg: 30 }, 0, H * 0.92, 0);
  } else if (typeId === 'windmill') {
    addSketchMesh(g, new THREE.CylinderGeometry(w * 0.34, w * 0.54, H * 0.82, 8), { map: tex.wall }, 0, H * 0.41, 0);
    addSketchMesh(g, new THREE.ConeGeometry(w * 0.42, H * 0.18, 8), { map: tex.shade }, 0, H * 0.91, 0);
    for (let i = 0; i < 4; i++) {
      const sail = addSketchMesh(g, new THREE.BoxGeometry(0.14, H * 0.32, w * 0.22), { map: tex.shade }, -w * 0.44, H * 0.78, 0);
      sail.geometry.translate(0, H * 0.16, 0); sail.rotation.x = (i * Math.PI) / 2 + 0.4;
    }
  } else if (typeId === 'castle' || typeId === 'fortress_wall') {
    const bw = typeId === 'fortress_wall' ? w * 1.35 : w * 0.9;
    addSketchMesh(g, new THREE.BoxGeometry(bw, H * 0.92, w * 0.88), { map: tex.wall }, 0, H * 0.46, 0);
    for (let i = -1; i <= 1; i++) addSketchMesh(g, new THREE.BoxGeometry(bw * 0.24, H * 0.08, w * 0.24), { map: tex.shade }, i * bw * 0.34, H * 0.96, 0);
  } else {
    addSketchMesh(g, new THREE.BoxGeometry(w, H, w * 0.85), { map: tex.wall }, 0, H * 0.5, 0);
    for (let f = 0.22; f < 0.86; f += 0.22) addSketchMesh(g, new THREE.BoxGeometry(w + 0.06, H * 0.08, w * 0.65), { map: tex.shade }, 0, H * f, 0);
  }

  parent.add(g);
  addHatchedShadow(parent, tex.shadow, centerX + w * 0.35, baseY, w * 0.3, w * 1.05, w * 0.88);
  return halfX * 2;
}
