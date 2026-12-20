import * as THREE from 'three';
import { createSketchModeLabels } from './sketchModeLabels.js';

/**
 * SketchMode3D — Modo Croqui 3D ("Raio-X Didático") da Fase 01:
 * Paralisa o mundo, transiciona o cenário 3D para papel arquitetônico com arestas em grafite,
 * desenha o triângulo trigonométrico 3D real (D, hᵢ, Δh, H, Z₁, α, 90°) e libera voo criativo
 * com retorno suave exato para a câmera do jogador.
 */

const PAPER_BG = new THREE.Color(0xf2ede2);
const PAPER_MAT = new THREE.Color(0xebe5d8);
const TRANSITION_SEC = 0.65;
const FLY_SPEED = 14.5;

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

function makeLine(pts, color, dashed = false) {
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.48, gapSize: 0.28, transparent: true, opacity: 1 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 1 });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  line.renderOrder = 10;
  return line;
}

function makeArc3D(origin, dirA, dirB, radius, color) {
  const pts = [];
  const a = dirA.clone().normalize();
  const b = dirB.clone().normalize();
  const angle = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  const axis = new THREE.Vector3().crossVectors(a, b);
  if (axis.lengthSq() < 1e-6) return { line: null, mid: origin.clone().addScaledVector(a, radius) };
  axis.normalize();
  const segs = 24;
  for (let i = 0; i <= segs; i++) {
    const v = a.clone().applyAxisAngle(axis, (angle * i) / segs).multiplyScalar(radius);
    pts.push(origin.clone().add(v));
  }
  const midV = a.clone().applyAxisAngle(axis, angle * 0.5).multiplyScalar(radius * 1.28);
  return { line: makeLine(pts, color, false), mid: origin.clone().add(midV) };
}

function buildTriangleRig({ station, hi, targetH, baseY, hasZ1 }) {
  const group = new THREE.Group();
  group.name = 'sketch-3d-triangle';
  const tx = 0, tz = Math.max(-3.2, Math.min(3.2, station.z));
  const P_ground = new THREE.Vector3(station.x, station.y + 0.06, station.z);
  const O = new THREE.Vector3(station.x, station.y + hi, station.z);
  const B_base = new THREE.Vector3(tx, baseY + 0.06, tz);
  const B_horiz = new THREE.Vector3(tx, O.y, tz);
  const B_topo = new THREE.Vector3(tx, baseY + targetH, tz);

  const horizVec = new THREE.Vector3().subVectors(B_horiz, O);
  const D = Math.max(0.5, horizVec.length()), dirH = horizVec.clone().normalize();
  const dirUp = new THREE.Vector3(0, 1, 0);
  const sideVec = new THREE.Vector3().crossVectors(dirUp, dirH).normalize();
  const dirSight = new THREE.Vector3().subVectors(B_topo, O).normalize();

  group.add(makeLine([P_ground, B_base], 0xdc2626, true));
  group.add(makeLine([P_ground, O], 0xd97706, false), makeLine([B_base, B_horiz], 0xd97706, true));
  group.add(makeLine([O, B_horiz], 0xdc2626, false), makeLine([O, B_topo], 0xef4444, !hasZ1), makeLine([B_horiz, B_topo], 0xdc2626, false));

  const cOff = sideVec.clone().multiplyScalar(1.35), H_bot = B_base.clone().add(cOff), H_top = B_topo.clone().add(cOff);
  const tick = sideVec.clone().multiplyScalar(0.35);
  group.add(makeLine([H_bot, H_top], 0x991b1b, false), makeLine([H_bot.clone().sub(tick), H_bot.clone().add(tick)], 0x991b1b, false), makeLine([H_top.clone().sub(tick), H_top.clone().add(tick)], 0x991b1b, false));

  const triMesh = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([O, B_horiz, B_topo]),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
  );
  triMesh.renderOrder = 8;
  group.add(triMesh);

  const zenithTop = O.clone().add(new THREE.Vector3(0, Math.min(4.8, Math.max(2.6, D * 0.18)), 0));
  group.add(makeLine([O, zenithTop], 0x2563eb, true));
  const arcR = Math.min(3.6, Math.max(1.8, D * 0.14));
  const arcZ1 = makeArc3D(O, dirUp, dirSight, arcR * 0.88, 0x2563eb);
  const arcAlpha = makeArc3D(O, dirH, dirSight, arcR * 1.08, 0x059669);
  if (arcZ1.line) group.add(arcZ1.line);
  if (arcAlpha.line) group.add(arcAlpha.line);

  const sq = Math.min(1.1, D * 0.05), sqA = B_horiz.clone().addScaledVector(dirH, -sq);
  group.add(makeLine([sqA, sqA.clone().add(new THREE.Vector3(0, sq, 0)), B_horiz.clone().add(new THREE.Vector3(0, sq, 0))], 0xdc2626, false));

  const anchors = {
    D_base: P_ground.clone().lerp(B_base, 0.5).add(new THREE.Vector3(0, 0.35, 0)),
    D_horiz: O.clone().lerp(B_horiz, 0.5).add(new THREE.Vector3(0, -0.45, 0)),
    hi: P_ground.clone().lerp(O, 0.5).addScaledVector(sideVec, -0.85),
    Z1: arcZ1.mid, alpha: arcAlpha.mid,
    dh: B_horiz.clone().lerp(B_topo, 0.5).addScaledVector(dirH, -0.95),
    H: H_bot.clone().lerp(H_top, 0.5).addScaledVector(sideVec, 0.85),
  };
  const midTri = O.clone().lerp(B_topo, 0.5), span = Math.max(D, targetH);
  const idealPos = midTri.clone().addScaledVector(sideVec, Math.max(18, span * 1.18)).add(new THREE.Vector3(0, Math.max(4, targetH * 0.2), 0));
  return { group, anchors, idealPos, idealLook: midTri };
}

export function createSketchMode3d({
  scene, camera, renderer, container, worldGroup, buildingGroup, theoGroup, getContext, onStateChange,
}) {
  let state = 'off', progress = 0, flyYaw = 0, flyPitch = 0, drag = null;
  let origBg = null, origFog = null, cachedMats = [], edgesGroup = null, rig = null;
  const savedPos = new THREE.Vector3(), savedLook = new THREE.Vector3();
  const idealPos = new THREE.Vector3(), idealLook = new THREE.Vector3();
  const flyKeys = new Set();

  const labels = createSketchModeLabels({ container, onRequestExit: () => exit() });

  function cacheAndCreateEdges() {
    origBg = scene.background ? scene.background.clone() : new THREE.Color(0xc2d0d0);
    origFog = scene.fog?.color ? scene.fog.color.clone() : origBg.clone();
    cachedMats = [];
    const seen = new Set();
    edgesGroup = new THREE.Group();
    edgesGroup.name = 'sketch-graphite-edges';
    const edgeMat = new THREE.LineBasicMaterial({ color: 0x475569, transparent: true, opacity: 0 });
    edgesGroup.userData.edgeMat = edgeMat;

    const processRoot = (root, addEdges) => {
      if (!root) return;
      root.traverse((obj) => {
        if (!obj.isMesh) return;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && m.color && !seen.has(m)) {
            seen.add(m);
            cachedMats.push({ mat: m, origColor: m.color.clone() });
          }
        });
        if (addEdges && obj.geometry && obj.visible) {
          const eGeo = new THREE.EdgesGeometry(obj.geometry, 24);
          const lines = new THREE.LineSegments(eGeo, edgeMat);
          obj.updateWorldMatrix(true, false);
          lines.matrixAutoUpdate = false;
          lines.matrix.copy(obj.matrixWorld);
          edgesGroup.add(lines);
        }
      });
    };

    processRoot(buildingGroup, true);
    processRoot(theoGroup, true);
    processRoot(worldGroup, false); // ilha/árvores suavizam para papel; bordas só nos blocos principais
    scene.add(edgesGroup);
  }

  function applySketchBlend(p) {
    if (origBg && scene.background) scene.background.copy(origBg).lerp(PAPER_BG, p);
    if (origFog && scene.fog?.color) scene.fog.color.copy(origFog).lerp(PAPER_MAT, p);
    for (const item of cachedMats) item.mat.color.copy(item.origColor).lerp(PAPER_MAT, p * 0.88);
    if (edgesGroup?.userData.edgeMat) edgesGroup.userData.edgeMat.opacity = p * 0.55;
    if (rig?.group) {
      rig.group.traverse((o) => {
        if (o.material) o.material.opacity = o.isMesh ? 0.14 * p : p;
      });
    }
  }

  function disposeVisuals() {
    applySketchBlend(0);
    if (edgesGroup) {
      edgesGroup.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
      edgesGroup.userData.edgeMat?.dispose();
      scene.remove(edgesGroup);
      edgesGroup = null;
    }
    if (rig?.group) {
      rig.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      scene.remove(rig.group);
      rig = null;
    }
    cachedMats = [];
  }

  function syncAnglesFromLook(fromPos, lookAtPos) {
    const dir = new THREE.Vector3().subVectors(lookAtPos, fromPos).normalize();
    flyYaw = Math.atan2(-dir.x, -dir.z);
    flyPitch = Math.asin(Math.max(-0.98, Math.min(0.98, dir.y)));
  }

  function enter() {
    const ctx = getContext?.();
    if (!ctx?.station || state === 'entering' || state === 'active') return false;
    savedPos.copy(camera.position);
    const forward = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    savedLook.copy(camera.position).addScaledVector(forward, 12);

    if (edgesGroup || rig) disposeVisuals();
    cacheAndCreateEdges();
    rig = buildTriangleRig({
      station: ctx.station, hi: ctx.hi, targetH: ctx.targetH,
      baseY: ctx.baseY, hasZ1: Number.isFinite(ctx.measured?.z1),
    });
    scene.add(rig.group);
    idealPos.copy(rig.idealPos);
    idealLook.copy(rig.idealLook);
    syncAnglesFromLook(idealPos, idealLook);

    progress = 0;
    state = 'entering';
    flyKeys.clear();
    labels.setVisible(true);
    onStateChange?.(true);
    return true;
  }

  function exit(immediate = false) {
    if (state === 'off') return;
    flyKeys.clear();
    drag = null;
    if (immediate) {
      state = 'off';
      progress = 0;
      disposeVisuals();
      labels.setVisible(false);
      onStateChange?.(false);
      return;
    }
    if (state !== 'exiting') {
      idealPos.copy(camera.position);
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      idealLook.copy(camera.position).addScaledVector(fwd, 12);
      state = 'exiting';
    }
  }

  // Listeners de voo criativo (só atuam quando state === 'active')
  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', (e) => {
    if (state !== 'active' || (e.button !== 0 && e.button !== 2)) return;
    e.stopImmediatePropagation();
    drag = { x: e.clientX, y: e.clientY, yaw: flyYaw, pitch: flyPitch };
    dom.setPointerCapture(e.pointerId);
  }, true);
  dom.addEventListener('pointermove', (e) => {
    if (state !== 'active' || !drag) return;
    e.stopImmediatePropagation();
    flyYaw = drag.yaw - (e.clientX - drag.x) * 0.005;
    flyPitch = Math.max(-1.35, Math.min(1.35, drag.pitch - (e.clientY - drag.y) * 0.0045));
  }, true);
  const stopDrag = (e) => {
    if (!drag) return;
    drag = null;
    if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
  };
  dom.addEventListener('pointerup', stopDrag, true);
  dom.addEventListener('pointercancel', stopDrag, true);
  dom.addEventListener('wheel', (e) => {
    if (state !== 'active') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(fwd, e.deltaY < 0 ? 2.4 : -2.4);
    camera.position.y = Math.max(1.2, Math.min(68, camera.position.y));
  }, { capture: true, passive: false });

  window.addEventListener('keydown', (e) => {
    if (state !== 'active') return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'e', 'q', ' ', 'shift'].includes(k) || e.code === 'Space') {
      flyKeys.add(e.code === 'Space' ? 'space' : k);
    }
  });
  window.addEventListener('keyup', (e) => {
    flyKeys.delete(e.code === 'Space' ? 'space' : e.key.toLowerCase());
  });
  window.addEventListener('blur', () => flyKeys.clear());

  function update(dt) {
    if (state === 'off') return false;
    const ctx = getContext?.();
    if (state === 'entering') {
      progress = Math.min(1, progress + dt / TRANSITION_SEC);
      const e = easeOutCubic(progress);
      applySketchBlend(e);
      camera.position.lerpVectors(savedPos, idealPos, e);
      const curLook = new THREE.Vector3().lerpVectors(savedLook, idealLook, e);
      camera.lookAt(curLook);
      if (progress >= 1) { state = 'active'; syncAnglesFromLook(camera.position, idealLook); }
    } else if (state === 'active') {
      const q = new THREE.Quaternion().setFromEuler(new THREE.Euler(flyPitch, flyYaw, 0, 'YXZ'));
      camera.quaternion.copy(q);
      const fwd = new THREE.Vector3(-Math.sin(flyYaw), 0, -Math.cos(flyYaw));
      const right = new THREE.Vector3(Math.cos(flyYaw), 0, -Math.sin(flyYaw));
      const move = new THREE.Vector3();
      if (flyKeys.has('w')) move.add(fwd);
      if (flyKeys.has('s')) move.sub(fwd);
      if (flyKeys.has('d')) move.add(right);
      if (flyKeys.has('a')) move.sub(right);
      if (flyKeys.has('space') || flyKeys.has('e')) move.y += 1;
      if (flyKeys.has('shift') || flyKeys.has('q')) move.y -= 1;
      if (move.lengthSq() > 0) {
        move.normalize().multiplyScalar(FLY_SPEED * dt);
        camera.position.add(move);
      }
      camera.position.y = Math.max(1.2, Math.min(68, camera.position.y));
      camera.position.x = Math.max(-95, Math.min(65, camera.position.x));
      camera.position.z = Math.max(-85, Math.min(85, camera.position.z));
    } else if (state === 'exiting') {
      progress = Math.max(0, progress - dt / TRANSITION_SEC);
      const e = easeInOutCubic(progress);
      applySketchBlend(e);
      camera.position.lerpVectors(savedPos, idealPos, e);
      const curLook = new THREE.Vector3().lerpVectors(savedLook, idealLook, e);
      camera.lookAt(curLook);
      if (progress <= 0) {
        state = 'off';
        disposeVisuals();
        labels.setVisible(false);
        onStateChange?.(false);
        return false;
      }
    }

    labels.update({
      anchors: rig?.anchors, camera, width: dom.clientWidth || window.innerWidth,
      height: dom.clientHeight || window.innerHeight, measured: ctx?.measured || {}, opacity: progress,
    });
    return true;
  }

  return { toggle: () => (state === 'off' ? enter() : exit(false)), enter, exit, isActive: () => state !== 'off', update };
}
