import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SKETCH_PAPER_HEX, makeSketchLine, buildSketchEnvironment, buildSketchTarget } from './croqui3dSketchProps.js';

/**
 * Croqui3DViewer — Visualizador 3D inline na estética "Croqui a Lápis" da Prática 3D.
 * Terreno contínuo cor de papel creme com névoa suave (sem grid), construções/árvores hachuradas,
 * triângulos trigonométricos translúcidos, ângulo reto exato em D e rótulos sem sobreposição.
 */

const fmtBR = (n, d = 1) => Number(n).toFixed(d).replace('.', ',');
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const prefersReducedMotion = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

function makeArc(origin, dirA, dirB, radius, color, labelMult = 1.26) {
  const pts = [], a = dirA.clone().normalize(), b = dirB.clone().normalize();
  const ang = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  const axis = new THREE.Vector3().crossVectors(a, b);
  if (axis.lengthSq() < 1e-6) return { line: null, mid: origin.clone().addScaledVector(a, radius) };
  axis.normalize();
  for (let i = 0; i <= 22; i++) pts.push(origin.clone().add(a.clone().applyAxisAngle(axis, (ang * i) / 22).multiplyScalar(radius)));
  return {
    line: makeSketchLine(pts, color, false),
    mid: origin.clone().add(a.clone().applyAxisAngle(axis, ang * 0.5).multiplyScalar(radius * labelMult)),
  };
}

function addTriFill(parent, a, b, c) {
  const mesh = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([a, b, c]),
    new THREE.MeshBasicMaterial({ color: 0xe05347, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
  );
  mesh.renderOrder = 4;
  parent.add(mesh);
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

const ICON_CUBE = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>';
const ICON_2D = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

export function createCroqui3dViewer({ wrapEl, canvas2dEl }) {
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button'; toggleBtn.className = 'croqui-3d-toggle';
  toggleBtn.innerHTML = `${ICON_CUBE}<span>Ver em 3D</span>`;

  const stage = document.createElement('div');
  stage.className = 'croqui-3d-stage';
  stage.innerHTML = `
    <div class="croqui-3d-canvas-wrap"></div>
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

  const canvasWrap = stage.querySelector('.croqui-3d-canvas-wrap');
  const labelsLayer = stage.querySelector('.c3d-labels');
  const camBtns = stage.querySelectorAll('.c3d-cam-btn');

  let renderer = null, scene = null, camera = null, controls = null;
  let contentGroup = null, rafId = 0, isOpen = false, isTransitioning = false, currentEx = null;
  let anchors = [], presets = null, tween = null, timers = [];
  const proj = new THREE.Vector3();

  function clearTimers() { timers.forEach(clearTimeout); timers = []; }
  function after(ms, fn) { const id = setTimeout(fn, ms); timers.push(id); return id; }

  function ensureThree() {
    if (renderer) return;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(SKETCH_PAPER_HEX);
    scene.fog = new THREE.Fog(SKETCH_PAPER_HEX, 58, 175);
    camera = new THREE.PerspectiveCamera(40, (stage.clientWidth || 640) / (stage.clientHeight || 360), 0.2, 420);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(stage.clientWidth || 640, stage.clientHeight || 360, false);
    canvasWrap.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xfffdf7, 0xd8cdb8, 1.12));
    const sun = new THREE.DirectionalLight(0xffffff, 0.65); sun.position.set(-28, 52, 36); scene.add(sun);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08;
    controls.maxPolarAngle = Math.PI * 0.492;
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
    const span = Math.max(L.D * 1.15, L.H * 1.45, 22);
    scene.fog.near = Math.max(46, span * 1.7);
    scene.fog.far = Math.max(130, span * 4.4);

    buildSketchEnvironment(contentGroup, L);
    const bw = buildSketchTarget(contentGroup, ex.target?.id || 'building', L.tgtX, L.baseY, L.H);

    const O = new THREE.Vector3(L.stX, L.eyeY, 0);
    const P_hor = new THREE.Vector3(L.tgtX, L.eyeY, 0);
    const P_top = new THREE.Vector3(L.tgtX, L.topY, 0);
    const P_bot = new THREE.Vector3(L.tgtX, L.baseY, 0);
    const dirUp = new THREE.Vector3(0, 1, 0);
    const zenithH = Math.max(7.2, L.D * 0.26, L.H * 0.38);
    const zenithTop = O.clone().add(new THREE.Vector3(0, zenithH, 0));

    // Planos translúcidos coral dos triângulos trigonométricos (estilo Prática 3D)
    if (Math.abs(L.topY - L.eyeY) > 0.25) addTriFill(contentGroup, O, P_hor, P_top);
    if (ex.Z2 !== null && ex.Z2 !== undefined && Math.abs(L.baseY - L.eyeY) > 0.25) addTriFill(contentGroup, O, P_hor, P_bot);

    // Eixo do Zênite (0°), Distância Horizontal D (vermelha tracejada), Visadas Z₁/Z₂ (azuis)
    contentGroup.add(makeSketchLine([O, zenithTop], 0x2e5a88, true), makeSketchLine([O, P_hor], 0xc93b2b, true), makeSketchLine([O, P_top], 0x2e5a88, false));
    if (ex.Z2 !== null && ex.Z2 !== undefined) contentGroup.add(makeSketchLine([O, P_bot], 0x2e5a88, false));
    if (ex.situation === 'flat_rect_triangle') contentGroup.add(makeSketchLine([new THREE.Vector3(L.stX, L.stG, 0), O], 0xb45309, false));

    // Símbolo de 90° ancorado exatamente no encontro da horizontal D com o eixo vertical do alvo
    const sq = Math.min(1.6, L.D * 0.055);
    const sqS = Math.abs(L.topY - L.eyeY) > 0.25 ? (L.topY >= L.eyeY ? 1 : -1) : (L.baseY >= L.eyeY ? 1 : -1);
    contentGroup.add(makeSketchLine([
      new THREE.Vector3(L.tgtX - sq, L.eyeY, 0), new THREE.Vector3(L.tgtX - sq, L.eyeY + sq * sqS, 0), new THREE.Vector3(L.tgtX, L.eyeY + sq * sqS, 0),
    ], 0xc93b2b, false));

    // Arcos com raios claramente distintos para Z₁ (interno) e Z₂ (externo) sem sobreposição
    const r1 = Math.min(4.8, Math.max(2.8, L.D * 0.14));
    const a1 = makeArc(O, dirUp, P_top.clone().sub(O), r1, 0x2e5a88, 1.24);
    if (a1.line) contentGroup.add(a1.line);
    addTag('Zênite (0°)', 'is-blue', zenithTop.clone().add(new THREE.Vector3(0, 1.15, 0)));
    addTag(`D = ${L.D} m`, 'is-red', O.clone().lerp(P_hor, 0.52).add(new THREE.Vector3(0, -1.2, 0)));
    addTag(`Z₁ = ${fmtBR(ex.Z1, 1)}°`, 'is-blue', a1.mid);

    if (ex.Z2 !== null && ex.Z2 !== undefined) {
      const a2 = makeArc(O, dirUp, P_bot.clone().sub(O), r1 * 1.62, 0x1e40af, 1.22);
      if (a2.line) contentGroup.add(a2.line);
      addTag(`Z₂ = ${fmtBR(ex.Z2, 1)}°`, 'is-blue', a2.mid);
    } else if (ex.hi) {
      addTag(`hᵢ = ${fmtBR(ex.hi, 2)} m`, 'is-amber', new THREE.Vector3(L.stX - 2.0, (L.stG + L.eyeY) * 0.5, 0));
    }

    // Cota externa H = ? (sem spoiler)
    const hx = L.tgtX + bw * 0.5 + 2.2;
    contentGroup.add(
      makeSketchLine([new THREE.Vector3(hx, L.baseY, 0), new THREE.Vector3(hx, L.topY, 0)], 0x991b1b, false),
      makeSketchLine([new THREE.Vector3(hx - 0.5, L.baseY, 0), new THREE.Vector3(hx + 0.5, L.baseY, 0)], 0x991b1b, false),
      makeSketchLine([new THREE.Vector3(hx - 0.5, L.topY, 0), new THREE.Vector3(hx + 0.5, L.topY, 0)], 0x991b1b, false)
    );
    addTag('H = ?', 'is-total', new THREE.Vector3(hx + 1.6, (L.baseY + L.topY) * 0.5, 0));

    const midY = (Math.min(L.stG, L.baseY) + Math.max(L.topY, L.eyeY)) * 0.5;
    const dist = span * 1.38, center = new THREE.Vector3(0, midY, 0);
    controls.minDistance = Math.max(4, span * 0.25); controls.maxDistance = span * 3.4;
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

    // Projeção 3D -> 2D com repulsão vertical leve para evitar qualquer sobreposição de rótulos
    const w = stage.clientWidth, h = stage.clientHeight, placed = [];
    for (const a of anchors) {
      proj.copy(a.pos).project(camera);
      if (proj.z < -1 || proj.z > 1) { a.el.hidden = true; continue; }
      const sx = (proj.x * 0.5 + 0.5) * w;
      let sy = (-proj.y * 0.5 + 0.5) * h;
      for (const p of placed) {
        if (Math.abs(sx - p.x) < 78 && Math.abs(sy - p.y) < 24) sy = p.y + (sy >= p.y ? 24 : -24);
      }
      placed.push({ x: sx, y: sy });
      a.el.hidden = false;
      a.el.style.left = `${sx.toFixed(1)}px`;
      a.el.style.top = `${sy.toFixed(1)}px`;
    }
  }

  function finishHide() {
    clearTimers();
    isOpen = false; isTransitioning = false;
    cancelAnimationFrame(rafId); rafId = 0; tween = null;
    clearContent();
    stage.classList.remove('is-visible', 'is-leaving');
    canvas2dEl.style.opacity = '1';
    toggleBtn.classList.remove('is-active');
    toggleBtn.innerHTML = `${ICON_CUBE}<span>Ver em 3D</span>`;
  }

  function show() {
    if (!currentEx || currentEx.isBreather || isOpen || isTransitioning) return;
    clearTimers();
    isOpen = true; isTransitioning = true;
    buildSceneForExercise(currentEx); resize();
    controls.enabled = true;
    toggleBtn.classList.add('is-active');
    toggleBtn.innerHTML = `${ICON_2D}<span>Voltar ao croqui 2D</span>`;
    stage.classList.remove('is-leaving');

    if (prefersReducedMotion()) {
      camera.position.copy(presets.perspective.pos);
      controls.target.copy(presets.perspective.target);
      controls.update();
      camBtns.forEach((b) => b.classList.toggle('is-active', b.dataset.cam === 'perspective'));
    } else {
      goPreset('perspective', 750, true);
    }

    tick();
    requestAnimationFrame(() => {
      stage.classList.add('is-visible');
      canvas2dEl.style.opacity = '0';
    });
    after(260, () => { isTransitioning = false; });
  }

  function hide(immediate = false) {
    if (!isOpen) return;
    if (immediate) { finishHide(); return; }
    if (isTransitioning) return;
    clearTimers();
    isTransitioning = true;
    if (controls) controls.enabled = false;
    stage.classList.add('is-leaving');

    if (prefersReducedMotion()) {
      stage.classList.remove('is-visible');
      canvas2dEl.style.opacity = '1';
      after(260, finishHide);
      return;
    }

    goPreset('profile', 450, false);
    after(210, () => {
      stage.classList.remove('is-visible');
      canvas2dEl.style.opacity = '1';
    });
    after(480, finishHide);
  }

  toggleBtn.addEventListener('click', () => (isOpen ? hide(false) : show()));
  camBtns.forEach((b) => b.addEventListener('click', () => { if (!isTransitioning) goPreset(b.dataset.cam, 550, false); }));
  new ResizeObserver(() => resize()).observe(wrapEl);

  return {
    setExercise(ex) {
      currentEx = ex;
      const isValid = Boolean(ex && !ex.isBreather);
      toggleBtn.hidden = !isValid;
      if (!isValid) { hide(true); return; }
      if (isOpen && !isTransitioning) { buildSceneForExercise(ex); resize(); goPreset('perspective', 650, true); }
    },
    hide,
    isOpen: () => isOpen,
  };
}
