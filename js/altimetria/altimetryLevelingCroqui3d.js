import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SKETCH_PAPER_HEX, makeSketchLine } from '../croqui3dSketchProps.js';

/**
 * AltimetryLevelingCroqui3D — Croqui 3D inline para Nivelamento Geométrico (Simples e Composto 2 lances)
 * em `altimetria-exercicios.html`: terreno proporcional, Miras Falantes 4 m, Nível Óptico (Z = 90°),
 * faixas verde (Ré) / âmbar (Vante) rente à face frontal das miras e etiquetas 2D com anticolisão.
 */

const fmtBR = (n, d = 2) => Number(n).toFixed(d).replace('.', ',');
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const prefersReduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
const smooth01 = (t) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };

const ICON_CUBE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>';
const ICON_2D = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';

function addEdged(parent, geo, color, x, y, z) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true }));
  m.position.set(x, y, z);
  m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), new THREE.LineBasicMaterial({ color: 0x3a3a3a, transparent: true, opacity: 0.45 })));
  parent.add(m);
}

function addMiraRod(parent, cx, gy) {
  addEdged(parent, new THREE.BoxGeometry(0.45, 0.14, 0.45), 0x92400e, cx, gy + 0.05, 0);
  for (let i = 0; i < 10; i++) {
    const col = i % 2 === 0 ? 0xfaf5e8 : (Math.floor(i / 2) % 2 === 0 ? 0x1e293b : 0xc93b2b);
    addEdged(parent, new THREE.BoxGeometry(0.32, 0.4, 0.2), col, cx, gy + 0.2 + i * 0.4, 0);
  }
}

function addLevelUnit(parent, x, gy, eyeY) {
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3 + 0.35;
    parent.add(makeSketchLine([new THREE.Vector3(x + Math.cos(a) * 0.52, gy, Math.sin(a) * 0.52), new THREE.Vector3(x, eyeY - 0.16, 0)], 0x3a3a3a, false));
  }
  addEdged(parent, new THREE.BoxGeometry(0.85, 0.36, 0.42), 0x0f766e, x, eyeY, 0);
  addEdged(parent, new THREE.CylinderGeometry(0.18, 0.22, 0.12, 8), 0xd97706, x, eyeY - 0.22, 0);
}

function addBand(parent, x, y0, y1, color, mats, op) {
  const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false });
  mats.push(mat);
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.54, Math.max(0.05, Math.abs(y1 - y0))), mat);
  mesh.position.set(x, (y0 + y1) * 0.5, 0.14); mesh.renderOrder = 5;
  parent.add(mesh, makeSketchLine([new THREE.Vector3(x, y0, 0.15), new THREE.Vector3(x, y1, 0.15)], color, false));
}

function addSightPlane(parent, x1, x2, y) {
  const p = new THREE.Mesh(
    new THREE.PlaneGeometry(Math.max(0.5, Math.abs(x2 - x1)), 1.5),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.13, side: THREE.DoubleSide, depthWrite: false })
  );
  p.rotation.x = -Math.PI / 2; p.position.set((x1 + x2) * 0.5, y, 0); p.renderOrder = 3;
  parent.add(p, makeSketchLine([new THREE.Vector3(x1, y, 0), new THREE.Vector3(x2, y, 0)], 0x2e5a88, true));
}

function buildTerrain(parent, spanW, heightFn) {
  const geo = new THREE.PlaneGeometry(spanW, 14, 44, 8); geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) pos.setY(i, heightFn(pos.getX(i)));
  geo.computeVertexNormals();
  parent.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.92, flatShading: true, side: THREE.DoubleSide })));
  const pts = [];
  for (let i = 0; i <= 40; i++) { const vx = -spanW * 0.48 + (spanW * 0.96 * i) / 40; pts.push(new THREE.Vector3(vx, heightFn(vx) + 0.04, 0)); }
  parent.add(makeSketchLine(pts, 0x3a3a3a, false));
}

export function createAltimetryLevelingCroqui3d({ wrapEl, svgEl }) {
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button'; toggleBtn.className = 'croqui-3d-toggle'; toggleBtn.hidden = true;
  toggleBtn.innerHTML = `${ICON_CUBE}<span>Ver em 3D</span>`;

  const stage = document.createElement('div');
  stage.className = 'croqui-3d-stage';
  stage.innerHTML = `<div class="croqui-3d-canvas-wrap"></div><div class="c3d-labels"></div><span class="c3d-hint">Arraste para girar · Scroll para zoom</span>`;
  wrapEl.style.position = 'relative';
  wrapEl.appendChild(toggleBtn);
  wrapEl.appendChild(stage);

  const canvasWrap = stage.querySelector('.croqui-3d-canvas-wrap');
  const labelsLayer = stage.querySelector('.c3d-labels');
  let renderer = null, scene = null, camera = null, controls = null;
  let contentGroup = null, rafId = 0, isOpen = false, isTrans = false, currentEx = null;
  let anchors = [], bandMats = [], stepsOn = false, presets = null, tween = null, timers = [];
  const proj = new THREE.Vector3();
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const after = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); };

  function ensureThree() {
    if (renderer) return;
    scene = new THREE.Scene(); scene.background = new THREE.Color(SKETCH_PAPER_HEX); scene.fog = new THREE.Fog(SKETCH_PAPER_HEX, 42, 130);
    camera = new THREE.PerspectiveCamera(38, (stage.clientWidth || 640) / (stage.clientHeight || 320), 0.2, 260);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(stage.clientWidth || 640, stage.clientHeight || 320, false);
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    canvasWrap.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xfffdf7, 0xd8cdb8, 1.15));
    const sun = new THREE.DirectionalLight(0xffffff, 0.65); sun.position.set(-18, 34, 24); scene.add(sun);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.492;
    controls.addEventListener('start', () => { tween = null; });
  }

  function clearContent() {
    if (contentGroup) {
      contentGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      scene.remove(contentGroup); contentGroup = null;
    }
    labelsLayer.innerHTML = ''; anchors = []; bandMats = [];
  }

  function addTag(html, cls, pos) {
    const el = document.createElement('div');
    el.className = `c3d-tag ${cls}`; el.innerHTML = html;
    labelsLayer.appendChild(el); anchors.push({ el, pos });
  }

  function buildScene(ex) {
    ensureThree(); clearContent();
    contentGroup = new THREE.Group(); scene.add(contentGroup);
    const m = ex.meta, isComp = ex.type === 'nivelamento_composto', halfM = 0.16, op = stepsOn ? 0.5 : 0.25;

    if (!isComp) {
      const shift = Math.min(0, m.re - m.vante) - 0.5;
      const yA = -shift, yB = (m.re - m.vante) - shift, sightY = yA + m.re, xA = -6.5, xB = 6.5;
      const hFn = (x) => yA + (yB - yA) * smooth01((x + 2.8) / 5.6);
      buildTerrain(contentGroup, 26, hFn);
      addMiraRod(contentGroup, xA - halfM, yA); addMiraRod(contentGroup, xB + halfM, yB);
      addLevelUnit(contentGroup, 0, hFn(0), sightY);
      addSightPlane(contentGroup, xA + 0.02, xB - 0.02, sightY);
      addBand(contentGroup, xA + 0.03, yA, sightY, 0x2e7d5b, bandMats, op);
      addBand(contentGroup, xB - 0.03, yB, sightY, 0xd97706, bandMats, op);

      const dx = xB + 2.1;
      contentGroup.add(
        makeSketchLine([new THREE.Vector3(xA, yA + 0.05, 0.35), new THREE.Vector3(dx, yA + 0.05, 0.35)], 0x991b1b, true),
        makeSketchLine([new THREE.Vector3(dx, yA + 0.05, 0.35), new THREE.Vector3(dx, yB + 0.05, 0.35)], 0x991b1b, true)
      );
      addTag(`A (${fmtBR(m.cotaA)} m)`, 'is-green', new THREE.Vector3(xA, yA - 0.8, 0.5));
      addTag(m.askCota ? 'Cota B = ?' : 'Estaca B', m.askCota ? 'is-total' : 'is-amber', new THREE.Vector3(xB, yB - 0.8, 0.5));
      addTag('Nível (Z = 90°)', 'is-blue', new THREE.Vector3(0, sightY + 1.0, 0));
      addTag(`Ré = ${fmtBR(m.re)} m`, 'is-green', new THREE.Vector3(xA - 1.9, (yA + sightY) * 0.5, 0.2));
      addTag(`Vante = ${fmtBR(m.vante)} m`, 'is-amber', new THREE.Vector3(xB + 2.1, (yB + sightY) * 0.5, 0.2));
      if (!m.askCota) addTag('Δh (A → B) = ?', 'is-total', new THREE.Vector3(dx + 1.2, (yA + yB) * 0.5, 0.4));

      const midY = (Math.min(yA, yB) + Math.max(sightY + 1.2, yA + 4, yB + 4)) * 0.5, dist = 21, c = new THREE.Vector3(0, midY, 0);
      controls.minDistance = 6; controls.maxDistance = 48;
      presets = { profile: { pos: new THREE.Vector3(0, midY, dist), target: c.clone() }, perspective: { pos: new THREE.Vector3(-dist * 0.32, midY + dist * 0.34, dist * 0.86), target: c.clone() } };
    } else {
      const yMr = m.re1 - m.va1, yBr = yMr + (m.re2 - m.va2), shift = Math.min(0, yMr, yBr) - 0.5;
      const yA = -shift, yM = yMr - shift, yB = yBr - shift, s1 = yA + m.re1, s2 = yM + m.re2;
      const xA = -10.5, xM = 0, xB = 10.5;
      const hFn = (x) => (x < 0 ? yA + (yM - yA) * smooth01((x + 7.2) / 4.2) : yM + (yB - yM) * smooth01((x - 3.0) / 4.2));
      buildTerrain(contentGroup, 32, hFn);
      addMiraRod(contentGroup, xA - halfM, yA); addMiraRod(contentGroup, xM, yM); addMiraRod(contentGroup, xB + halfM, yB);
      addLevelUnit(contentGroup, -5.2, hFn(-5.2), s1); addLevelUnit(contentGroup, 5.2, hFn(5.2), s2);
      addSightPlane(contentGroup, xA + 0.02, xM - halfM - 0.02, s1); addSightPlane(contentGroup, xM + halfM + 0.02, xB - 0.02, s2);
      addBand(contentGroup, xA + 0.03, yA, s1, 0x2e7d5b, bandMats, op); addBand(contentGroup, xM - halfM - 0.03, yM, s1, 0xd97706, bandMats, op);
      addBand(contentGroup, xM + halfM + 0.03, yM, s2, 0x2e7d5b, bandMats, op); addBand(contentGroup, xB - 0.03, yB, s2, 0xd97706, bandMats, op);

      addTag(`A (${fmtBR(m.cotaA)} m)`, 'is-green', new THREE.Vector3(xA, yA - 0.85, 0.5));
      addTag('M₁ (PM)', 'is-blue', new THREE.Vector3(xM, yM - 0.85, 0.5));
      addTag('Cota B = ?', 'is-total', new THREE.Vector3(xB, yB - 0.85, 0.5));
      addTag(`Ré₁ = ${fmtBR(m.re1)}`, 'is-green', new THREE.Vector3(xA - 1.8, (yA + s1) * 0.5, 0.2));
      addTag(`V₁ = ${fmtBR(m.va1)}`, 'is-amber', new THREE.Vector3(xM - 1.9, (yM + s1) * 0.5, 0.2));
      addTag(`Ré₂ = ${fmtBR(m.re2)}`, 'is-green', new THREE.Vector3(xM + 1.9, (yM + s2) * 0.5, 0.2));
      addTag(`V₂ = ${fmtBR(m.va2)}`, 'is-amber', new THREE.Vector3(xB + 1.8, (yB + s2) * 0.5, 0.2));

      const midY = (Math.min(yA, yM, yB) + Math.max(s1, s2, yA + 4, yM + 4, yB + 4)) * 0.5, dist = 29, c = new THREE.Vector3(0, midY, 0);
      controls.minDistance = 8; controls.maxDistance = 64;
      presets = { profile: { pos: new THREE.Vector3(0, midY, dist), target: c.clone() }, perspective: { pos: new THREE.Vector3(-dist * 0.28, midY + dist * 0.32, dist * 0.88), target: c.clone() } };
    }
  }

  function goPreset(name, durMs = 650, fromProfile = false) {
    if (!presets?.[name]) return;
    if (fromProfile && presets.profile) { camera.position.copy(presets.profile.pos); controls.target.copy(presets.profile.target); controls.update(); }
    tween = { fromP: camera.position.clone(), toP: presets[name].pos.clone(), fromT: controls.target.clone(), toT: presets[name].target.clone(), t0: performance.now(), dur: durMs };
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
      camera.position.lerpVectors(tween.fromP, tween.toP, e); controls.target.lerpVectors(tween.fromT, tween.toT, e);
      if (k >= 1) tween = null;
    }
    controls.update(); renderer.render(scene, camera);
    const w = stage.clientWidth, h = stage.clientHeight, placed = [];
    for (const a of anchors) {
      proj.copy(a.pos).project(camera);
      if (proj.z < -1 || proj.z > 1) { a.el.hidden = true; continue; }
      const sx = (proj.x * 0.5 + 0.5) * w; let sy = (-proj.y * 0.5 + 0.5) * h;
      for (const p of placed) { if (Math.abs(sx - p.x) < 84 && Math.abs(sy - p.y) < 24) sy = p.y + (sy >= p.y ? 24 : -24); }
      placed.push({ x: sx, y: sy }); a.el.hidden = false; a.el.style.left = `${sx.toFixed(1)}px`; a.el.style.top = `${sy.toFixed(1)}px`;
    }
  }

  function finishHide() {
    clearTimers(); isOpen = false; isTrans = false; cancelAnimationFrame(rafId); rafId = 0; tween = null;
    clearContent(); stage.classList.remove('is-visible', 'is-leaving'); wrapEl.classList.remove('is-3d-active');
    if (svgEl) svgEl.style.opacity = '1';
    toggleBtn.classList.remove('is-active'); toggleBtn.innerHTML = `${ICON_CUBE}<span>Ver em 3D</span>`;
  }

  function show() {
    if (!currentEx || isOpen || isTrans) return;
    clearTimers(); isOpen = true; isTrans = true;
    buildScene(currentEx); resize(); controls.enabled = true;
    wrapEl.classList.add('is-3d-active');
    toggleBtn.classList.add('is-active'); toggleBtn.innerHTML = `${ICON_2D}<span>Voltar ao croqui 2D</span>`;
    stage.classList.remove('is-leaving');
    if (prefersReduced()) { camera.position.copy(presets.perspective.pos); controls.target.copy(presets.perspective.target); controls.update(); }
    else goPreset('perspective', 650, true);
    tick();
    requestAnimationFrame(() => { stage.classList.add('is-visible'); if (svgEl) svgEl.style.opacity = '0'; });
    after(260, () => { isTrans = false; });
  }

  function hide(immediate = false) {
    if (!isOpen) return;
    if (immediate) { finishHide(); return; }
    if (isTrans) return;
    clearTimers(); isTrans = true; if (controls) controls.enabled = false;
    stage.classList.add('is-leaving');
    if (prefersReduced()) { stage.classList.remove('is-visible'); wrapEl.classList.remove('is-3d-active'); if (svgEl) svgEl.style.opacity = '1'; after(240, finishHide); return; }
    goPreset('profile', 440, false);
    after(200, () => { stage.classList.remove('is-visible'); wrapEl.classList.remove('is-3d-active'); if (svgEl) svgEl.style.opacity = '1'; });
    after(460, finishHide);
  }

  toggleBtn.addEventListener('click', () => (isOpen ? hide(false) : show()));
  new ResizeObserver(() => resize()).observe(wrapEl);

  return {
    setExercise(ex) {
      stepsOn = false;
      const ok = Boolean(ex && !ex.isBreather && (ex.type === 'nivelamento_simples' || ex.type === 'nivelamento_composto'));
      currentEx = ok ? ex : null; toggleBtn.hidden = !ok;
      if (!ok) { hide(true); return; }
      if (isOpen && !isTrans) { buildScene(ex); resize(); goPreset('perspective', 650, true); }
    },
    setStepsHighlight(active) { stepsOn = Boolean(active); bandMats.forEach((m) => { m.opacity = stepsOn ? 0.5 : 0.25; }); },
    hide,
  };
}
