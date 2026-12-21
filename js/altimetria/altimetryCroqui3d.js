import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SKETCH_PAPER_HEX, makeSketchLine } from '../croqui3dSketchProps.js';
import { buildMiraReadingSvg } from './altimetryMiraSvg.js';

/**
 * AltimetryCroqui3D — Visualizador 3D inline na folha do Caderno de Exercícios da Fase 02
 * (`altimetria-exercicios.html`) exclusivo para os exercícios do Farol distante.
 * Estética esfumada sobre as pautas (`css/croqui3dViewer.css`), sem barra de perspectivas,
 * com colina, faixa de mar, rochedo, Farol listrado, Mira Falante, triângulos translúcidos
 * e anticolisão 2D nas etiquetas.
 */

const fmtBR = (n, d = 1) => Number(n).toFixed(d).replace('.', ',');
const easeInOut = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const prefersReduced = () => Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);

const ICON_CUBE = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></svg>';
const ICON_2D = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>';
const ICON_MIRA = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><line x1="12" y1="3" x2="12" y2="21"/><line x1="3" y1="12" x2="21" y2="12"/></svg>';

function addEdgedMesh(parent, geo, color, x, y, z, edgeCol = 0x3a3a3a) {
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.88, flatShading: true }));
  m.position.set(x, y, z);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 22), new THREE.LineBasicMaterial({ color: edgeCol, transparent: true, opacity: 0.45 }));
  m.add(e);
  parent.add(m);
  return m;
}

function addTriFill(parent, a, b, c, color) {
  const m = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([a, b, c]),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
  );
  m.renderOrder = 4; parent.add(m);
}

function makeArc(origin, dirA, dirB, radius, color) {
  const pts = [], a = dirA.clone().normalize(), b = dirB.clone().normalize();
  const ang = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  const axis = new THREE.Vector3().crossVectors(a, b);
  if (axis.lengthSq() < 1e-6) return { line: null, mid: origin.clone().addScaledVector(a, radius) };
  axis.normalize();
  for (let i = 0; i <= 20; i++) pts.push(origin.clone().add(a.clone().applyAxisAngle(axis, (ang * i) / 20).multiplyScalar(radius)));
  return { line: makeSketchLine(pts, color, false), mid: origin.clone().add(a.clone().applyAxisAngle(axis, ang * 0.5).multiplyScalar(radius * 1.28)) };
}

export function createAltimetryCroqui3d({ wrapEl, svgEl }) {
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button'; toggleBtn.className = 'croqui-3d-toggle'; toggleBtn.hidden = true;
  toggleBtn.innerHTML = `${ICON_CUBE}<span>Ver em 3D</span>`;

  const stage = document.createElement('div');
  stage.className = 'croqui-3d-stage';
  stage.innerHTML = `
    <div class="croqui-3d-canvas-wrap"></div>
    <div class="c3d-labels"></div>
    <button type="button" class="c3d-mira-btn">${ICON_MIRA}<span>Ver Mira</span></button>
    <div class="c3d-mira-card" hidden>
      <div class="c3d-mira-head">
        <span>Ocular · Mira Falante</span>
        <button type="button" class="c3d-mira-close" aria-label="Fechar ocular da Mira">&times;</button>
      </div>
      <div class="c3d-mira-svg"></div>
      <div class="c3d-mira-vals"></div>
    </div>
    <span class="c3d-hint">Arraste para girar · Scroll para zoom</span>`;
  wrapEl.style.position = 'relative';
  wrapEl.appendChild(toggleBtn);
  wrapEl.appendChild(stage);

  const canvasWrap = stage.querySelector('.croqui-3d-canvas-wrap');
  const labelsLayer = stage.querySelector('.c3d-labels');
  const miraBtn = stage.querySelector('.c3d-mira-btn');
  const miraCard = stage.querySelector('.c3d-mira-card');
  const miraClose = stage.querySelector('.c3d-mira-close');
  const miraSvgWrap = stage.querySelector('.c3d-mira-svg');
  const miraVals = stage.querySelector('.c3d-mira-vals');

  let renderer = null, scene = null, camera = null, controls = null;
  let contentGroup = null, rafId = 0, isOpen = false, isTrans = false, currentEx = null;
  let anchors = [], presets = null, tween = null, timers = [];
  const proj = new THREE.Vector3();

  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const after = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); };

  function setMiraOpen(open) {
    if (!open || !currentEx?.meta) {
      miraCard.hidden = true;
      miraBtn.classList.remove('is-open');
      return;
    }
    const m = currentEx.meta;
    const half = Math.min(0.068, Math.max(0.032, (m.fs - m.fi) * 0.12));
    miraSvgWrap.innerHTML = buildMiraReadingSvg({
      readingM: m.fm,
      showStadia: true,
      stadiaHalfM: half,
      sideNote: { kicker: 'Leitura Óptica', line1: `Z = ${fmtBR(m.zMira, 1)}°`, line2: `FM = ${fmtBR(m.fm, 2)} m` },
    });
    miraVals.innerHTML = `
      <span class="is-fs">FS = ${fmtBR(m.fs, 2)} m</span>
      <span class="is-fm">FM = ${fmtBR(m.fm, 2)} m</span>
      <span class="is-fi">FI = ${fmtBR(m.fi, 2)} m</span>
      <span>Z = ${fmtBR(m.zMira, 1)}°</span>`;
    miraCard.hidden = false;
    miraBtn.classList.add('is-open');
  }

  function ensureThree() {
    if (renderer) return;
    scene = new THREE.Scene();
    scene.background = new THREE.Color(SKETCH_PAPER_HEX);
    scene.fog = new THREE.Fog(SKETCH_PAPER_HEX, 68, 210);
    camera = new THREE.PerspectiveCamera(40, (stage.clientWidth || 640) / (stage.clientHeight || 320), 0.2, 420);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(stage.clientWidth || 640, stage.clientHeight || 320, false);
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    canvasWrap.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xfffdf7, 0xd8cdb8, 1.15));
    const sun = new THREE.DirectionalLight(0xffffff, 0.65); sun.position.set(-28, 52, 36); scene.add(sun);
    controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.08; controls.maxPolarAngle = Math.PI * 0.492;
    controls.addEventListener('start', () => { tween = null; });
  }

  function clearContent() {
    if (contentGroup) {
      contentGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      scene.remove(contentGroup); contentGroup = null;
    }
    labelsLayer.innerHTML = ''; anchors = [];
  }

  function addTag(html, cls, pos) {
    const el = document.createElement('div');
    el.className = `c3d-tag ${cls}`; el.innerHTML = html;
    labelsLayer.appendChild(el);
    anchors.push({ el, pos });
  }

  function buildScene(ex) {
    ensureThree(); clearContent();
    contentGroup = new THREE.Group(); scene.add(contentGroup);
    const m = ex.meta;
    const D = Math.max(22, Math.min(54, m.dh || 38));
    const shift = Math.min(m.stG, m.baseY) - 1.2;
    const stG = m.stG - shift, eyeY = m.eyeY - shift, baseY = m.baseY - shift, topY = baseY + m.targetH;
    const stX = -D * 0.5, frontX = D * 0.5, baseTowerR = 1.7, lhCenterX = frontX + baseTowerR;

    // 1. Mar suave + Colina da estação + Rochedo do Farol (centrado sob o farol)
    const sea = new THREE.Mesh(
      new THREE.PlaneGeometry(D * 4.5, D * 3.2),
      new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false })
    );
    sea.rotation.x = -Math.PI / 2; sea.position.y = 0.02; contentGroup.add(sea);
    addEdgedMesh(contentGroup, new THREE.CylinderGeometry(8.5, 11.5, stG + 0.5, 8), 0xe6decb, stX, (stG - 0.5) * 0.5, 0);
    addEdgedMesh(contentGroup, new THREE.CylinderGeometry(6.0, 8.0, baseY + 0.5, 8), 0xd8cfc0, lhCenterX, (baseY - 0.5) * 0.5, 0);

    // 2. Teodolito + Farol listrado deslocado p/ trás (face frontal em x = frontX) + Mira alinhada em x = frontX
    const O = new THREE.Vector3(stX, eyeY, 0);
    contentGroup.add(makeSketchLine([new THREE.Vector3(stX, stG, 0), O], 0xb45309, false));
    addEdgedMesh(contentGroup, new THREE.BoxGeometry(0.9, 0.7, 0.7), 0xd97706, stX, eyeY, 0);

    const h = m.targetH, segH = h * 0.72;
    addEdgedMesh(contentGroup, new THREE.CylinderGeometry(1.15, baseTowerR, segH * 0.5, 8), 0xf8f5ee, lhCenterX, baseY + segH * 0.25, 0);
    addEdgedMesh(contentGroup, new THREE.CylinderGeometry(0.95, 1.15, segH * 0.5, 8), 0xc93b2b, lhCenterX, baseY + segH * 0.75, 0);
    addEdgedMesh(contentGroup, new THREE.ConeGeometry(1.25, h * 0.28, 8), 0xc93b2b, lhCenterX, baseY + segH + h * 0.14, 0);

    const miraX = frontX, miraZ = baseTowerR + 0.9;
    for (let i = 0; i < 8; i++) {
      addEdgedMesh(contentGroup, new THREE.BoxGeometry(0.36, 0.45, 0.18), i % 2 === 0 ? 0xfaf5e8 : 0xc93b2b, miraX, baseY + 0.225 + i * 0.45, miraZ, 0x3a3a3a);
    }

    // 3. Triângulos translúcidos + 90° rente à face frontal (x = frontX - 0.02) + Cota A / hᵢ / Cota = ?
    const lineX = frontX - 0.02;
    const P_hor = new THREE.Vector3(lineX, eyeY, 0), P_top = new THREE.Vector3(lineX, topY, 0), P_bot = new THREE.Vector3(lineX, baseY, 0);
    const dirUp = new THREE.Vector3(0, 1, 0), zTop = O.clone().add(new THREE.Vector3(0, Math.max(6, D * 0.22), 0));
    contentGroup.add(
      makeSketchLine([O, zTop], 0x2e5a88, true),
      makeSketchLine([O, P_hor], 0x2e7d5b, true),
      makeSketchLine([new THREE.Vector3(lineX, Math.min(baseY, eyeY), 0), new THREE.Vector3(lineX, Math.max(m.askHeight ? topY : baseY, eyeY), 0)], 0x2e7d5b, false)
    );
    addTag('Zênite (0°)', 'is-blue', zTop.clone().add(new THREE.Vector3(0, 1.1, 0)));
    addTag('D<sub>H</sub> = ?', 'is-blue', O.clone().lerp(P_hor, 0.48).add(new THREE.Vector3(0, -1.35, 0)));
    addTag(`Cota A = ${fmtBR(m.cotaA, 2)} m`, 'is-green', new THREE.Vector3(stX, stG - 1.3, 0.6));
    addTag(`h<sub>i</sub> = ${fmtBR(m.hi, 2)} m`, 'is-amber', new THREE.Vector3(stX - 3.2, (stG + eyeY) * 0.5, 0));
    addTag('Mira', 'is-red', new THREE.Vector3(miraX, baseY + 4.1, miraZ + 0.4));
    addTag('Cota = ?', 'is-total', new THREE.Vector3(frontX + 0.5, baseY - 1.35, -1.4));

    const sq = Math.min(1.9, D * 0.055);
    const r1 = Math.min(5.0, D * 0.14);
    addTriFill(contentGroup, O, P_hor, P_bot, 0xd97706);
    contentGroup.add(makeSketchLine([O, P_bot], 0xd97706, false));
    const sqS = (m.askHeight ? topY : baseY) >= eyeY ? 1 : -1;
    contentGroup.add(makeSketchLine([new THREE.Vector3(lineX - sq, eyeY, 0), new THREE.Vector3(lineX - sq, eyeY + sq * sqS, 0), new THREE.Vector3(lineX, eyeY + sq * sqS, 0)], 0x2e7d5b, false));

    if (m.askHeight) {
      addTriFill(contentGroup, O, P_hor, P_top, 0x2e7d5b);
      contentGroup.add(makeSketchLine([O, P_top], 0x2e7d5b, false));
      const a1 = makeArc(O, dirUp, P_top.clone().sub(O), r1, 0x2e5a88);
      const a2 = makeArc(O, dirUp, P_bot.clone().sub(O), r1 * 1.55, 0xb45309);
      if (a1.line) contentGroup.add(a1.line); if (a2.line) contentGroup.add(a2.line);
      addTag(`Z<sub>1</sub> = ${fmtBR(m.z1, 1)}°`, 'is-blue', a1.mid);
      addTag(`Z<sub>2</sub> = ${fmtBR(m.z2, 1)}°`, 'is-amber', a2.mid);
      const hx = lhCenterX + baseTowerR + 2.4;
      contentGroup.add(makeSketchLine([new THREE.Vector3(hx, baseY, 0), new THREE.Vector3(hx, topY, 0)], 0x991b1b, false));
      addTag('H = ?', 'is-total', new THREE.Vector3(hx + 2.1, (baseY + topY) * 0.5, 0));
    } else {
      const a2 = makeArc(O, dirUp, P_bot.clone().sub(O), r1 * 1.25, 0xb45309);
      if (a2.line) contentGroup.add(a2.line);
      addTag(`Z<sub>2</sub> = ${fmtBR(m.z2, 1)}°`, 'is-amber', a2.mid);
    }

    const midY = (Math.min(stG, baseY) + Math.max(topY, eyeY)) * 0.5;
    const span = Math.max(D * 1.15, (topY - Math.min(stG, baseY)) * 1.5, 24);
    const dist = span * 1.32, center = new THREE.Vector3(0, midY, 0);
    controls.minDistance = Math.max(6, span * 0.28); controls.maxDistance = span * 3.2;
    presets = {
      profile:     { pos: new THREE.Vector3(0, midY, dist), target: center.clone() },
      perspective: { pos: new THREE.Vector3(-dist * 0.38, midY + dist * 0.34, dist * 0.86), target: center.clone() },
    };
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
      camera.position.lerpVectors(tween.fromP, tween.toP, e);
      controls.target.lerpVectors(tween.fromT, tween.toT, e);
      if (k >= 1) tween = null;
    }
    controls.update(); renderer.render(scene, camera);

    const w = stage.clientWidth, h = stage.clientHeight, placed = [];
    for (const a of anchors) {
      proj.copy(a.pos).project(camera);
      if (proj.z < -1 || proj.z > 1) { a.el.hidden = true; continue; }
      const sx = (proj.x * 0.5 + 0.5) * w; let sy = (-proj.y * 0.5 + 0.5) * h;
      for (const p of placed) { if (Math.abs(sx - p.x) < 84 && Math.abs(sy - p.y) < 24) sy = p.y + (sy >= p.y ? 24 : -24); }
      placed.push({ x: sx, y: sy });
      a.el.hidden = false; a.el.style.left = `${sx.toFixed(1)}px`; a.el.style.top = `${sy.toFixed(1)}px`;
    }
  }

  function finishHide() {
    clearTimers(); isOpen = false; isTrans = false; cancelAnimationFrame(rafId); rafId = 0; tween = null;
    setMiraOpen(false); clearContent();
    stage.classList.remove('is-visible', 'is-leaving');
    wrapEl.classList.remove('is-3d-active');
    if (svgEl) svgEl.style.opacity = '1';
    toggleBtn.classList.remove('is-active'); toggleBtn.innerHTML = `${ICON_CUBE}<span>Ver em 3D</span>`;
  }

  function show() {
    if (!currentEx?.has3dViewer || isOpen || isTrans) return;
    clearTimers(); isOpen = true; isTrans = true;
    setMiraOpen(false); buildScene(currentEx); resize(); controls.enabled = true;
    wrapEl.classList.add('is-3d-active');
    toggleBtn.classList.add('is-active'); toggleBtn.innerHTML = `${ICON_2D}<span>Voltar ao croqui 2D</span>`;
    stage.classList.remove('is-leaving');
    if (prefersReduced()) { camera.position.copy(presets.perspective.pos); controls.target.copy(presets.perspective.target); controls.update(); }
    else goPreset('perspective', 750, true);
    tick();
    requestAnimationFrame(() => { stage.classList.add('is-visible'); if (svgEl) svgEl.style.opacity = '0'; });
    after(260, () => { isTrans = false; });
  }

  function hide(immediate = false) {
    if (!isOpen) return;
    setMiraOpen(false);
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
  miraBtn.addEventListener('click', () => setMiraOpen(miraCard.hidden));
  miraClose.addEventListener('click', () => setMiraOpen(false));
  new ResizeObserver(() => resize()).observe(wrapEl);

  return {
    setExercise(ex) {
      currentEx = ex;
      setMiraOpen(false);
      const ok = Boolean(ex?.has3dViewer && !ex.isBreather);
      toggleBtn.hidden = !ok;
      if (!ok) { hide(true); return; }
      if (isOpen && !isTrans) { buildScene(ex); resize(); goPreset('perspective', 650, true); }
    },
    hide,
  };
}
