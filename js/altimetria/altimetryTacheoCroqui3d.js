import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { SKETCH_PAPER_HEX, makeSketchLine } from '../croqui3dSketchProps.js';

/**
 * AltimetryTacheoCroqui3D — Croqui 3D inline da Taqueometria em Terreno Inclinado
 * (`altimetria-revisao.html`): colina/rampa proporcional ao ângulo Z, teodolito no tripé,
 * Mira Falante 3D alinhada na face frontal (x = frontX), feixe FS/FM/FI e Dₕ = ?.
 */

const DEG = Math.PI / 180;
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
function makeArc(origin, dirA, dirB, radius, color) {
  const pts = [], a = dirA.clone().normalize(), b = dirB.clone().normalize();
  const ang = Math.acos(Math.max(-1, Math.min(1, a.dot(b)))), axis = new THREE.Vector3().crossVectors(a, b);
  if (axis.lengthSq() < 1e-6) return { line: null, mid: origin.clone().addScaledVector(a, radius) };
  axis.normalize();
  for (let i = 0; i <= 20; i++) pts.push(origin.clone().add(a.clone().applyAxisAngle(axis, (ang * i) / 20).multiplyScalar(radius)));
  return { line: makeSketchLine(pts, color, false), mid: origin.clone().add(a.clone().applyAxisAngle(axis, ang * 0.5).multiplyScalar(radius * 1.28)) };
}

export function createAltimetryTacheoCroqui3d({ wrapEl, svgEl }) {
  const toggleBtn = document.createElement('button');
  toggleBtn.type = 'button'; toggleBtn.className = 'croqui-3d-toggle'; toggleBtn.hidden = true;
  toggleBtn.innerHTML = `${ICON_CUBE}<span>Ver em 3D</span>`;

  const stage = document.createElement('div');
  stage.className = 'croqui-3d-stage';
  stage.innerHTML = `<div class="croqui-3d-canvas-wrap"></div><div class="c3d-labels"></div><span class="c3d-hint">Arraste para girar · Scroll para zoom</span>`;
  wrapEl.style.position = 'relative'; wrapEl.appendChild(toggleBtn); wrapEl.appendChild(stage);

  const canvasWrap = stage.querySelector('.croqui-3d-canvas-wrap'), labelsLayer = stage.querySelector('.c3d-labels');
  let renderer = null, scene = null, camera = null, controls = null, contentGroup = null;
  let rafId = 0, isOpen = false, isTrans = false, currentEx = null, anchors = [], presets = null, tween = null, timers = [];
  const proj = new THREE.Vector3();
  const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };
  const after = (ms, fn) => { const id = setTimeout(fn, ms); timers.push(id); };

  function ensureThree() {
    if (renderer) return;
    scene = new THREE.Scene(); scene.background = new THREE.Color(SKETCH_PAPER_HEX); scene.fog = new THREE.Fog(SKETCH_PAPER_HEX, 50, 160);
    camera = new THREE.PerspectiveCamera(38, (stage.clientWidth || 640) / (stage.clientHeight || 300), 0.2, 320);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(stage.clientWidth || 640, stage.clientHeight || 300, false);
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault());
    canvasWrap.appendChild(renderer.domElement);
    scene.add(new THREE.HemisphereLight(0xfffdf7, 0xd8cdb8, 1.15));
    const sun = new THREE.DirectionalLight(0xffffff, 0.65); sun.position.set(-20, 38, 26); scene.add(sun);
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
    labelsLayer.appendChild(el); anchors.push({ el, pos });
  }

  function buildScene(ex) {
    ensureThree(); clearContent();
    contentGroup = new THREE.Group(); scene.add(contentGroup);
    const { fs, fm, fi, zDeg, dh, isCota, cotaA, hi, mode } = ex.meta;
    const isFlat = isCota && mode === 'flat';
    const eyeH = hi || 1.55;
    const D = Math.max(16, Math.min(34, dh * 0.45)), dyFM = isFlat ? 0 : D * Math.tan((90 - zDeg) * DEG);
    const miraGraw = eyeH + dyFM - fm, shift = Math.min(0, miraGraw) - 0.6;
    const stG = -shift, eyeY = eyeH - shift, miraG = miraGraw - shift;
    const stX = -D * 0.5, frontX = D * 0.5, halfM = 0.18, lineX = frontX - 0.02;

    // 1. Terreno com platô do teodolito + rampa proporcional + platô da Mira
    const spanW = D + 16, hFn = (x) => stG + (miraG - stG) * smooth01((x - (stX + 3.2)) / Math.max(3, D - 6.4));
    const geo = new THREE.PlaneGeometry(spanW, 14, 44, 8); geo.rotateX(-Math.PI / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) pos.setY(i, hFn(pos.getX(i)));
    geo.computeVertexNormals();
    contentGroup.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0xe6decb, roughness: 0.92, flatShading: true, side: THREE.DoubleSide })));
    const prof = [];
    for (let i = 0; i <= 40; i++) { const vx = -spanW * 0.48 + (spanW * 0.96 * i) / 40; prof.push(new THREE.Vector3(vx, hFn(vx) + 0.04, 0)); }
    contentGroup.add(makeSketchLine(prof, 0x3a3a3a, false));

    // 2. Teodolito + Mira Falante (4 m) alinhada na face frontal em x = frontX
    const O = new THREE.Vector3(stX, eyeY, 0);
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3 + 0.35;
      contentGroup.add(makeSketchLine([new THREE.Vector3(stX + Math.cos(a) * 0.5, stG, Math.sin(a) * 0.5), new THREE.Vector3(stX, eyeY - 0.14, 0)], 0x3a3a3a, false));
    }
    addEdged(contentGroup, new THREE.BoxGeometry(0.75, 0.56, 0.52), 0xd97706, stX, eyeY, 0);
    addEdged(contentGroup, new THREE.BoxGeometry(0.48, 0.14, 0.48), 0x92400e, frontX + halfM, miraG + 0.05, 0);
    for (let i = 0; i < 10; i++) {
      const col = i % 2 === 0 ? 0xfaf5e8 : (Math.floor(i / 2) % 2 === 0 ? 0x1e293b : 0xc93b2b);
      addEdged(contentGroup, new THREE.BoxGeometry(halfM * 2, 0.4, 0.22), col, frontX + halfM, miraG + 0.2 + i * 0.4, 0);
    }

    // 3. Feixe FS/FM/FI encostado na face frontal (lineX) + triângulo translúcido + Zênite + Dₕ
    const pHor = new THREE.Vector3(lineX, eyeY, 0), pFS = new THREE.Vector3(lineX, miraG + fs, 0);
    const pFM = new THREE.Vector3(lineX, miraG + fm, 0), pFI = new THREE.Vector3(lineX, miraG + fi, 0);
    const zTop = O.clone().add(new THREE.Vector3(0, Math.max(4.5, D * 0.22), 0));
    const dhY = Math.min(stG, miraG) - 0.55;
    if (!isFlat) {
      const tri = new THREE.Mesh(
        new THREE.BufferGeometry().setFromPoints([O, pHor, pFM]),
        new THREE.MeshBasicMaterial({ color: 0x2e7d5b, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })
      );
      tri.renderOrder = 4; contentGroup.add(tri, makeSketchLine([pHor, pFM], 0xd97706, false));
    }
    contentGroup.add(
      makeSketchLine([O, zTop], 0x2e5a88, true),
      makeSketchLine([O, pHor], isFlat ? 0x2e7d5b : 0xc93b2b, !isFlat),
      makeSketchLine([O, pFM], isFlat ? 0x2e7d5b : 0x1d4ed8, false),
      makeSketchLine([O, pFS], 0x64748b, true), makeSketchLine([O, pFI], 0x64748b, true),
      makeSketchLine([new THREE.Vector3(stX, dhY, 0.3), new THREE.Vector3(lineX, dhY, 0.3)], 0xc93b2b, true),
      makeSketchLine([new THREE.Vector3(stX, dhY - 0.35, 0.3), new THREE.Vector3(stX, dhY + 0.35, 0.3)], 0xc93b2b, false),
      makeSketchLine([new THREE.Vector3(lineX, dhY - 0.35, 0.3), new THREE.Vector3(lineX, dhY + 0.35, 0.3)], 0xc93b2b, false)
    );
    const arcZ = makeArc(O, new THREE.Vector3(0, 1, 0), pFM.clone().sub(O), Math.min(3.8, D * 0.16), 0x1d4ed8);
    if (arcZ.line) contentGroup.add(arcZ.line);

    addTag('Zênite (0°)', 'is-blue', zTop.clone().add(new THREE.Vector3(0, 0.85, 0)));
    addTag(isFlat ? 'Z = 90° (Δh = 0)' : `Z = ${zDeg}°`, isFlat ? 'is-green' : 'is-blue', isFlat ? O.clone().lerp(pHor, 0.45).add(new THREE.Vector3(0, 0.9, 0)) : arcZ.mid);
    addTag(`FS = ${fmtBR(fs)}`, 'is-blue', new THREE.Vector3(frontX + 2.2, miraG + fs + 0.2, 0));
    addTag(`FM = ${fmtBR(fm)}`, 'is-amber', new THREE.Vector3(frontX + 2.2, miraG + fm, 0));
    addTag(`FI = ${fmtBR(fi)}`, 'is-blue', new THREE.Vector3(frontX + 2.2, miraG + fi - 0.2, 0));
    addTag(isCota ? 'D<sub>H</sub>' : 'D<sub>H</sub> = ?', isCota ? 'is-red' : 'is-total', new THREE.Vector3(0, dhY - 0.5, 0.3));
    if (isCota) {
      addTag(`Cota A = ${fmtBR(cotaA)} m`, 'is-green', new THREE.Vector3(stX, stG - 0.85, 0.5));
      addTag(`h<sub>i</sub> = ${fmtBR(eyeH)} m`, 'is-amber', new THREE.Vector3(stX - 2.3, (stG + eyeY) * 0.5, 0));
      addTag('Cota B = ?', 'is-total', new THREE.Vector3(frontX + 0.5, miraG - 0.95, 0.5));
      if (!isFlat) addTag('Δh', 'is-amber', new THREE.Vector3(lineX - 1.1, (eyeY + miraG + fm) * 0.5, 0.2));
    }

    const midY = (Math.min(stG, miraG) + Math.max(eyeY + 3, miraG + 4)) * 0.5, dist = Math.max(22, D * 1.25), c = new THREE.Vector3(0, midY, 0);
    controls.minDistance = 6; controls.maxDistance = 56;
    presets = { profile: { pos: new THREE.Vector3(0, midY, dist), target: c.clone() }, perspective: { pos: new THREE.Vector3(-dist * 0.34, midY + dist * 0.32, dist * 0.86), target: c.clone() } };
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
      for (const p of placed) { if (Math.abs(sx - p.x) < 82 && Math.abs(sy - p.y) < 24) sy = p.y + (sy >= p.y ? 24 : -24); }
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
    wrapEl.classList.add('is-3d-active'); toggleBtn.classList.add('is-active'); toggleBtn.innerHTML = `${ICON_2D}<span>Voltar ao croqui 2D</span>`;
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
      const ok = Boolean(ex && !ex.isBreather && ex.has3dViewer && String(ex.type || '').startsWith('tacheo_'));
      currentEx = ok ? ex : null; toggleBtn.hidden = !ok;
      if (!ok) { hide(true); return; }
      if (isOpen && !isTrans) { buildScene(ex); resize(); goPreset('perspective', 650, true); }
    },
    hide,
  };
}
