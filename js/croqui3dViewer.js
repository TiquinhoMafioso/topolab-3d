import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

/**
 * Croqui3DViewer — Visualizador 3D procedural embutido no espaço do croqui da Fase 01.
 * Constrói a maquete de caderno (arestas em nanquim #2D2622) fiel a D, Z₁, Z₂, hᵢ e ao alvo
 * atual, com transição suave saindo da vista de perfil (2D) para a perspectiva 3D,
 * 3 presets de câmera (`Perfil`, `Perspectiva 3D`, `Pela Luneta`) e rótulos sem spoiler.
 */

const PAPER_BG = 0xfaf5e8;
const INK_HEX = 0x2d2622;
const fmtBR = (n, d = 1) => Number(n).toFixed(d).replace('.', ',');
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function addInkMesh(parent, geo, color, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color }));
  mesh.position.set(x, y, z);
  const edges = new THREE.LineSegments(
    new THREE.EdgesGeometry(geo, 22),
    new THREE.LineBasicMaterial({ color: INK_HEX, transparent: true, opacity: 0.72 })
  );
  mesh.add(edges);
  parent.add(mesh);
  return mesh;
}

function makeLine(pts, color, dashed = false) {
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.65, gapSize: 0.35 })
    : new THREE.LineBasicMaterial({ color });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
  if (dashed) line.computeLineDistances();
  return line;
}

function makeArc(origin, dirA, dirB, radius, color) {
  const pts = [], a = dirA.clone().normalize(), b = dirB.clone().normalize();
  const ang = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  const axis = new THREE.Vector3().crossVectors(a, b);
  if (axis.lengthSq() < 1e-6) return { line: null, mid: origin.clone().addScaledVector(a, radius) };
  axis.normalize();
  for (let i = 0; i <= 20; i++) pts.push(origin.clone().add(a.clone().applyAxisAngle(axis, (ang * i) / 20).multiplyScalar(radius)));
  return { line: makeLine(pts, color, false), mid: origin.clone().add(a.clone().applyAxisAngle(axis, ang * 0.5).multiplyScalar(radius * 1.28)) };
}

function computeLayout(ex) {
  const D = Number(ex.D) || 30, H = Math.max(2, Number(ex.answerH) || 20);
  const hi = Number(ex.hi) || 1.5, h1 = Number(ex.h1) || 0, h2 = Number(ex.h2) || 0;
  let stG = 0, eyeY = hi, baseY = 0, topY = H;
  if (ex.situation === 'flat_rect_triangle') { stG = 0; eyeY = hi; baseY = 0; topY = H; }
  else if (ex.situation === 'mid_two_triangles') { baseY = 0; topY = H; eyeY = h2; stG = eyeY - hi; }
  else if (ex.situation === 'below_building') { stG = 0; eyeY = hi; baseY = eyeY + h2; topY = eyeY + h1; }
  else if (ex.situation === 'above_building') { baseY = 0; topY = H; eyeY = baseY + h2; stG = eyeY - hi; }
  else if (ex.situation === 'level_with_top') { baseY = 0; topY = H; eyeY = topY; stG = eyeY - hi; }
  else if (ex.situation === 'level_with_base') { baseY = 0; topY = H; eyeY = 0; stG = -hi; }
  const shift = Math.min(stG, baseY);
  return { D, H, hi, stX: -D * 0.5, tgtX: D * 0.5, stG: stG - shift, eyeY: eyeY - shift, baseY: baseY - shift, topY: topY - shift };
}

function buildTargetModel(parent, typeId, x, baseY, H) {
  const g = new THREE.Group();
  g.position.set(x, baseY, 0);
  const w = Math.max(3.2, Math.min(6.4, H * 0.24));
  if (typeId === 'water_tower') {
    const legH = H * 0.78, cabH = H * 0.22, s = w * 0.44;
    [[-s, -s], [s, -s], [-s, s], [s, s]].forEach(([lx, lz]) => {
      const m = addInkMesh(g, new THREE.CylinderGeometry(0.14, 0.2, legH, 6), 0xd8cfc0, lx * 0.78, legH * 0.5, lz * 0.78);
      m.rotation.z = lx > 0 ? 0.08 : -0.08; m.rotation.x = lz > 0 ? -0.08 : 0.08;
    });
    for (let f = 0.28; f < 0.74; f += 0.24) addInkMesh(g, new THREE.BoxGeometry(w * (0.95 - f * 0.3), 0.16, w * (0.95 - f * 0.3)), 0xc9beaa, 0, H * f, 0);
    addInkMesh(g, new THREE.BoxGeometry(w * 0.92, cabH, w * 0.92), 0xf3ead8, 0, legH + cabH * 0.5, 0);
  } else if (typeId === 'wind_turbine') {
    addInkMesh(g, new THREE.CylinderGeometry(0.32, 0.85, H, 10), 0xf3efe6, 0, H * 0.5, 0);
    addInkMesh(g, new THREE.BoxGeometry(1.7, 0.9, 1.1), 0xe6dfd0, 0, H, 0);
    for (let i = 0; i < 3; i++) {
      const b = addInkMesh(g, new THREE.BoxGeometry(0.28, H * 0.34, 0.1), 0xfaf5e8, -0.95, H, 0);
      b.geometry.translate(0, H * 0.17, 0); b.rotation.x = (i * Math.PI * 2) / 3 + 0.3;
    }
  } else if (typeId === 'lighthouse') {
    addInkMesh(g, new THREE.CylinderGeometry(w * 0.3, w * 0.48, H * 0.84, 10), 0xf5efe2, 0, H * 0.42, 0);
    addInkMesh(g, new THREE.CylinderGeometry(w * 0.38, w * 0.41, H * 0.16, 10), 0xd97062, 0, H * 0.48, 0);
    addInkMesh(g, new THREE.CylinderGeometry(w * 0.32, w * 0.32, H * 0.16, 10), 0xdbeafe, 0, H * 0.92, 0);
  } else if (typeId === 'windmill') {
    addInkMesh(g, new THREE.CylinderGeometry(w * 0.34, w * 0.54, H * 0.82, 8), 0xede4d3, 0, H * 0.41, 0);
    addInkMesh(g, new THREE.ConeGeometry(w * 0.42, H * 0.18, 8), 0xb8a37e, 0, H * 0.91, 0);
    for (let i = 0; i < 4; i++) {
      const sail = addInkMesh(g, new THREE.BoxGeometry(0.14, H * 0.32, w * 0.22), 0xe2d5be, -w * 0.44, H * 0.78, 0);
      sail.geometry.translate(0, H * 0.16, 0); sail.rotation.x = (i * Math.PI) / 2 + 0.4;
    }
  } else if (typeId === 'castle' || typeId === 'fortress_wall') {
    const bw = typeId === 'fortress_wall' ? w * 1.35 : w * 0.9;
    addInkMesh(g, new THREE.BoxGeometry(bw, H * 0.92, w * 0.88), 0xe8dfd0, 0, H * 0.46, 0);
    for (let i = -1; i <= 1; i++) addInkMesh(g, new THREE.BoxGeometry(bw * 0.24, H * 0.08, w * 0.24), 0xdfd3be, i * bw * 0.34, H * 0.96, 0);
  } else {
    addInkMesh(g, new THREE.BoxGeometry(w, H, w * 0.85), 0xf0e9da, 0, H * 0.5, 0);
    for (let f = 0.22; f < 0.86; f += 0.22) addInkMesh(g, new THREE.BoxGeometry(w + 0.06, H * 0.08, w * 0.65), 0xcbd5e1, 0, H * f, 0);
  }
  parent.add(g);
  return w;
}

function buildTerrainAndTripod(parent, L) {
  const w = L.D * 2.15, d = Math.max(22, L.D * 0.9);
  const geo = new THREE.PlaneGeometry(w, d, 36, 8);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const vx = pos.getX(i), vz = pos.getZ(i);
    const t = Math.max(0, Math.min(1, (vx - (L.stX + 2.2)) / Math.max(2, L.D - 4.4)));
    const sm = t * t * (3 - 2 * t);
    const lat = Math.min(1, Math.abs(vz) / 6) * Math.sin(vz * 0.25 + vx * 0.12) * 0.35;
    pos.setY(i, L.stG + (L.baseY - L.stG) * sm + lat);
  }
  geo.computeVertexNormals();
  parent.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0xe9e1cf, side: THREE.DoubleSide })));

  // Perfil do terreno em nanquim ao longo de z = 0 + grade sutil
  const profPts = [];
  for (let i = 0; i <= 28; i++) {
    const vx = L.stX - 6 + ((L.D + 14) * i) / 28;
    const t = Math.max(0, Math.min(1, (vx - (L.stX + 2.2)) / Math.max(2, L.D - 4.4)));
    profPts.push(new THREE.Vector3(vx, L.stG + (L.baseY - L.stG) * (t * t * (3 - 2 * t)) + 0.06, 0));
  }
  parent.add(makeLine(profPts, INK_HEX, false));
  const grid = new THREE.GridHelper(Math.round(w), 18, 0xb8a37e, 0xd8cdb8);
  grid.position.y = -0.04;
  parent.add(grid);

  // Miniatura estilizada do teodolito + tripé
  const legH = Math.max(0.9, L.eyeY - L.stG);
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    parent.add(makeLine([
      new THREE.Vector3(L.stX + Math.cos(a) * 0.55, L.stG, Math.sin(a) * 0.55),
      new THREE.Vector3(L.stX, L.eyeY - 0.15, 0),
    ], INK_HEX, false));
  }
  addInkMesh(parent, new THREE.BoxGeometry(0.45, 0.52, 0.45), 0xd99b26, L.stX, L.eyeY, 0);
  const scope = addInkMesh(parent, new THREE.CylinderGeometry(0.11, 0.11, 0.9, 8), 0x3b4854, L.stX + 0.18, L.eyeY + 0.06, 0);
  scope.rotation.z = Math.PI / 2 - ((90 - (L.Z1 || 70)) * Math.PI) / 180;
}

export function createCroqui3dViewer({ wrapEl, canvas2dEl }) {
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button'; toggleBtn.className = 'croqui-3d-toggle';
  toggleBtn.innerHTML = '🧊 Ver em 3D';

  const stage = document.createElement('div');
  stage.className = 'croqui-3d-stage'; stage.hidden = true;
  stage.innerHTML = `
    <div class="c3d-labels"></div>
    <div class="c3d-cam-bar" role="group" aria-label="Câmeras 3D">
      <button type="button" class="c3d-cam-btn" data-cam="profile">Perfil (2D)</button>
      <button type="button" class="c3d-cam-btn is-active" data-cam="perspective">Perspectiva 3D</button>
      <button type="button" class="c3d-cam-btn" data-cam="ocular">Pela Luneta</button>
    </div>
    <span class="c3d-hint">Arraste para girar · Scroll para zoom</span>
  `;
  wrapEl.appendChild(toggleBtn);
  wrapEl.appendChild(stage);

  const labelsLayer = stage.querySelector('.c3d-labels');
  const camBtns = stage.querySelectorAll('.c3d-cam-btn');

  let renderer = null, scene = null, camera = null, controls = null;
  let contentGroup = null, rafId = 0, isOpen = false, currentEx = null;
  let anchors = [], presets = null, tween = null;
  const proj = new THREE.Vector3();

  function ensureThree() {
    if (renderer) return;
    scene = new THREE.Scene(); scene.background = new THREE.Color(PAPER_BG);
    camera = new THREE.PerspectiveCamera(40, (stage.clientWidth || 640) / (stage.clientHeight || 360), 0.2, 420);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(stage.clientWidth || 640, stage.clientHeight || 360, false);
    stage.prepend(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xfffdf7, 0xd4c7ad, 1.05));
    const sun = new THREE.DirectionalLight(0xffffff, 0.72); sun.position.set(-28, 48, 36); scene.add(sun);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.495;
    controls.addEventListener('start', () => { tween = null; });
  }

  function clearContent() {
    if (contentGroup) {
      contentGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      scene.remove(contentGroup); contentGroup = null;
    }
    labelsLayer.innerHTML = ''; anchors = [];
  }

  function addTag(text, cls, pos) {
    const el = document.createElement('div');
    el.className = `c3d-tag ${cls}`; el.textContent = text;
    labelsLayer.appendChild(el);
    anchors.push({ el, pos });
  }

  function buildSceneForExercise(ex) {
    ensureThree(); clearContent();
    contentGroup = new THREE.Group(); scene.add(contentGroup);
    const L = { ...computeLayout(ex), Z1: ex.Z1 };
    buildTerrainAndTripod(contentGroup, L);
    const bw = buildTargetModel(contentGroup, ex.target?.id || 'building', L.tgtX, L.baseY, L.H);

    const O = new THREE.Vector3(L.stX, L.eyeY, 0);
    const P_hor = new THREE.Vector3(L.tgtX, L.eyeY, 0);
    const P_top = new THREE.Vector3(L.tgtX, L.topY, 0);
    const P_bot = new THREE.Vector3(L.tgtX, L.baseY, 0);
    const dirUp = new THREE.Vector3(0, 1, 0);
    const zenithTop = O.clone().add(new THREE.Vector3(0, Math.max(5, L.H * 0.36), 0));

    // Eixo do Zênite (0°), Distância Horizontal D (vermelha) + 90°, Visadas Z₁/Z₂ (azuis)
    contentGroup.add(makeLine([O, zenithTop], 0x2e5a88, true), makeLine([O, P_hor], 0xc93b2b, true), makeLine([O, P_top], 0x2e5a88, false));
    if (ex.Z2 !== null && ex.Z2 !== undefined) contentGroup.add(makeLine([O, P_bot], 0x2e5a88, false));
    if (ex.situation === 'flat_rect_triangle') contentGroup.add(makeLine([new THREE.Vector3(L.stX, L.stG, 0), O], 0xb45309, false));

    const sq = Math.min(1.6, L.D * 0.06), sqS = L.topY >= L.eyeY ? 1 : -1;
    contentGroup.add(makeLine([
      new THREE.Vector3(L.tgtX - sq, L.eyeY, 0), new THREE.Vector3(L.tgtX - sq, L.eyeY + sq * sqS, 0), new THREE.Vector3(L.tgtX, L.eyeY + sq * sqS, 0),
    ], 0xc93b2b, false));

    const arcR = Math.min(5.2, Math.max(2.6, L.D * 0.16));
    const a1 = makeArc(O, dirUp, P_top.clone().sub(O), arcR, 0x2e5a88);
    if (a1.line) contentGroup.add(a1.line);
    addTag('Zênite (0°)', 'is-blue', zenithTop.clone().add(new THREE.Vector3(0, 0.9, 0)));
    addTag(`D = ${L.D} m`, 'is-red', O.clone().lerp(P_hor, 0.5).add(new THREE.Vector3(0, -1.1, 0)));
    addTag(`Z₁ = ${fmtBR(ex.Z1, 1)}°`, 'is-blue', a1.mid);

    if (ex.Z2 !== null && ex.Z2 !== undefined) {
      const a2 = makeArc(O, dirUp, P_bot.clone().sub(O), arcR * 1.28, 0x2e5a88);
      if (a2.line) contentGroup.add(a2.line);
      addTag(`Z₂ = ${fmtBR(ex.Z2, 1)}°`, 'is-blue', a2.mid);
    } else if (ex.hi) {
      addTag(`hᵢ = ${fmtBR(ex.hi, 2)} m`, 'is-amber', new THREE.Vector3(L.stX - 1.8, (L.stG + L.eyeY) * 0.5, 0));
    }

    // Cota externa H = ? (sem revelar o valor numérico)
    const hx = L.tgtX + bw * 0.5 + 2.2;
    contentGroup.add(
      makeLine([new THREE.Vector3(hx, L.baseY, 0), new THREE.Vector3(hx, L.topY, 0)], 0x991b1b, false),
      makeLine([new THREE.Vector3(hx - 0.5, L.baseY, 0), new THREE.Vector3(hx + 0.5, L.baseY, 0)], 0x991b1b, false),
      makeLine([new THREE.Vector3(hx - 0.5, L.topY, 0), new THREE.Vector3(hx + 0.5, L.topY, 0)], 0x991b1b, false)
    );
    addTag('H = ?', 'is-total', new THREE.Vector3(hx + 1.5, (L.baseY + L.topY) * 0.5, 0));

    const midY = (Math.min(L.stG, L.baseY) + Math.max(L.topY, L.eyeY)) * 0.5;
    const span = Math.max(L.D * 1.15, L.H * 1.45, 22), dist = span * 1.38;
    const center = new THREE.Vector3(0, midY, 0);
    controls.minDistance = Math.max(4, span * 0.25); controls.maxDistance = span * 3.6;
    presets = {
      profile:     { pos: new THREE.Vector3(0, midY, dist), target: center.clone() },
      perspective: { pos: new THREE.Vector3(-dist * 0.42, midY + dist * 0.34, dist * 0.84), target: center.clone() },
      ocular:      { pos: new THREE.Vector3(L.stX + 0.6, L.eyeY + 0.2, 0.3), target: new THREE.Vector3(L.tgtX, (L.baseY + L.topY) * 0.5, 0) },
    };
  }

  function goPreset(name, durMs = 600, fromProfile = false) {
    if (!presets?.[name]) return;
    camBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === name));
    if (fromProfile && presets.profile) {
      camera.position.copy(presets.profile.pos); controls.target.copy(presets.profile.target); controls.update();
    }
    tween = {
      fromP: camera.position.clone(), toP: presets[name].pos.clone(),
      fromT: controls.target.clone(), toT: presets[name].target.clone(),
      t0: performance.now(), dur: durMs,
    };
  }

  function resize() {
    if (!renderer || !isOpen) return;
    const w = stage.clientWidth, h = stage.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h, false);
  }

  function tick() {
    if (!isOpen) return;
    rafId = requestAnimationFrame(tick);
    if (tween) {
      const k = Math.min(1, (performance.now() - tween.t0) / tween.dur), e = easeInOut(k);
      camera.position.lerpVectors(tween.fromP, tween.toP, e);
      controls.target.lerpVectors(tween.fromT, tween.toT, e);
      if (k >= 1) tween = null;
    }
    controls.update();
    renderer.render(scene, camera);
    const w = stage.clientWidth, h = stage.clientHeight;
    for (const a of anchors) {
      proj.copy(a.pos).project(camera);
      if (proj.z < -1 || proj.z > 1) { a.el.hidden = true; continue; }
      a.el.hidden = false;
      a.el.style.left = `${((proj.x * 0.5 + 0.5) * w).toFixed(1)}px`;
      a.el.style.top = `${((-proj.y * 0.5 + 0.5) * h).toFixed(1)}px`;
    }
  }

  function show() {
    if (!currentEx || currentEx.isBreather || isOpen) return;
    isOpen = true; stage.hidden = false; canvas2dEl.style.visibility = 'hidden';
    toggleBtn.classList.add('is-active'); toggleBtn.innerHTML = '✏️ Voltar ao croqui 2D';
    buildSceneForExercise(currentEx); resize(); goPreset('perspective', 750, true); tick();
  }

  function hide() {
    if (!isOpen) return;
    isOpen = false; cancelAnimationFrame(rafId); rafId = 0; tween = null;
    clearContent(); stage.hidden = true; canvas2dEl.style.visibility = '';
    toggleBtn.classList.remove('is-active'); toggleBtn.innerHTML = '🧊 Ver em 3D';
  }

  toggleBtn.addEventListener('click', () => (isOpen ? hide() : show()));
  camBtns.forEach((b) => b.addEventListener('click', () => goPreset(b.dataset.cam, 550, false)));
  new ResizeObserver(() => resize()).observe(wrapEl);

  return {
    setExercise(ex) {
      currentEx = ex;
      const isValid = Boolean(ex && !ex.isBreather);
      toggleBtn.hidden = !isValid;
      if (!isValid) { hide(); return; }
      if (isOpen) { buildSceneForExercise(ex); resize(); goPreset('perspective', 650, true); }
    },
    hide,
    isOpen: () => isOpen,
  };
}
