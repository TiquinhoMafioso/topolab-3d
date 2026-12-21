import * as THREE from 'three';
import { createSketchModeLabels } from './sketchModeLabels.js';
import { createSketchWave } from './sketchWaveShader.js';

/**
 * SketchMode3D — Modo Croqui 3D ("Raio-X Didático") da Fase 01:
 * Dispara uma onda radial de croqui a lápis a partir dos pés do topógrafo (`sketchWaveShader.js`),
 * desenha o triângulo trigonométrico 3D real sem spoilers e libera voo criativo com retorno suave.
 */

const PAPER_BG = new THREE.Color(0xefe7d6);
const ENTER_SEC = 1.1;
const EXIT_SEC = 0.75;
const MAX_RADIUS = 92;
const FLY_SPEED = 14.5;

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function playPencilSwoosh(entering = true) {
  try {
    if (localStorage.getItem('topolab_sound_muted') === '1') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume();
    const dur = entering ? 0.34 : 0.24, len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI) * 0.22;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.Q.value = 1.6;
    filt.frequency.setValueAtTime(entering ? 1600 : 2600, ctx.currentTime);
    filt.frequency.exponentialRampToValueAtTime(entering ? 2900 : 1200, ctx.currentTime + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.14, ctx.currentTime);
    src.connect(filt).connect(g).connect(ctx.destination); src.start();
    setTimeout(() => { try { ctx.close(); } catch { /* noop */ } }, 600);
  } catch { /* silencioso */ }
}

function makeLine(pts, color, dashed = false) {
  const geo = new THREE.BufferGeometry().setFromPoints(pts);
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.48, gapSize: 0.28, transparent: true, opacity: 0 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 });
  const line = new THREE.Line(geo, mat);
  if (dashed) line.computeLineDistances();
  line.renderOrder = 10;
  return line;
}

function makeArc3D(origin, dirA, dirB, radius, color) {
  const pts = [], a = dirA.clone().normalize(), b = dirB.clone().normalize();
  const angle = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  const axis = new THREE.Vector3().crossVectors(a, b);
  if (axis.lengthSq() < 1e-6) return { line: null, mid: origin.clone().addScaledVector(a, radius) };
  axis.normalize();
  for (let i = 0; i <= 24; i++) {
    pts.push(origin.clone().add(a.clone().applyAxisAngle(axis, (angle * i) / 24).multiplyScalar(radius)));
  }
  const midV = a.clone().applyAxisAngle(axis, angle * 0.5).multiplyScalar(radius * 1.32);
  return { line: makeLine(pts, color, false), mid: origin.clone().add(midV) };
}

function intersectRayBoxes2D(ox, oz, dx, dz, boxes, pad = 0) {
  let bestT = Infinity;
  for (const b of boxes || []) {
    const minX = b.minX - pad, maxX = b.maxX + pad, minZ = b.minZ - pad, maxZ = b.maxZ + pad;
    let tmin = -Infinity, tmax = Infinity;
    if (Math.abs(dx) < 1e-6) { if (ox < minX || ox > maxX) continue; }
    else { const a = (minX - ox) / dx, c = (maxX - ox) / dx; tmin = Math.max(tmin, Math.min(a, c)); tmax = Math.min(tmax, Math.max(a, c)); }
    if (Math.abs(dz) < 1e-6) { if (oz < minZ || oz > maxZ) continue; }
    else { const a = (minZ - oz) / dz, c = (maxZ - oz) / dz; tmin = Math.max(tmin, Math.min(a, c)); tmax = Math.min(tmax, Math.max(a, c)); }
    if (tmax >= Math.max(0.2, tmin)) {
      const hitT = tmin > 0.2 ? tmin : tmax;
      if (hitT > 0.2 && hitT < bestT) bestT = hitT;
    }
  }
  return Number.isFinite(bestT) ? bestT : null;
}

function buildTriangleRig({ station, hi, targetH, baseY, hasAimed, aimZ, aimHz, targetBoxes }) {
  const group = new THREE.Group();
  group.name = 'sketch-3d-triangle';
  const dirUp = new THREE.Vector3(0, 1, 0);
  const P_ground = new THREE.Vector3(station.x, station.y + 0.06, station.z);
  const O = new THREE.Vector3(station.x, station.y + hi, station.z);
  const boxes = targetBoxes?.length ? targetBoxes : [{ minX: 0, maxX: 7.7, minZ: -3.7, maxZ: 3.7 }];

  const aimed = Boolean(hasAimed) && Number.isFinite(aimZ) && Number.isFinite(aimHz);

  // Caso 1: Ainda não abriu/mirou pela ocular — apenas Zênite (vertical) + Plano Horizontal tracejados
  if (!aimed) {
    const tz = Math.max(-3.2, Math.min(3.2, station.z));
    const B_horiz = new THREE.Vector3(0, O.y, tz);
    const horizVec = new THREE.Vector3().subVectors(B_horiz, O);
    const D = Math.max(0.5, horizVec.length()), dirH = horizVec.clone().normalize();
    const sideVec = new THREE.Vector3().crossVectors(dirUp, dirH).normalize();
    const zenithTop = O.clone().add(new THREE.Vector3(0, Math.min(5.2, Math.max(3.2, D * 0.2)), 0));
    group.add(makeLine([O, zenithTop], 0x2563eb, true), makeLine([O, B_horiz], 0xdc2626, true));
    const mid = O.clone().lerp(B_horiz, 0.45);
    const idealPos = mid.clone().addScaledVector(sideVec, Math.max(16, D * 0.92)).add(new THREE.Vector3(0, 5.5, 0));
    return { group, anchors: {}, idealPos, idealLook: mid, revealDist: Math.max(4, D * 0.35) };
  }

  const azRad = (aimHz * Math.PI) / 180, hx = Math.sin(azRad), hz = -Math.cos(azRad);
  const hitT = intersectRayBoxes2D(station.x, station.z, hx, hz, boxes, 0)
    ?? intersectRayBoxes2D(station.x, station.z, hx, hz, boxes, 0.45);

  // Caso 3: Já mirou, mas a luneta está apontada para fora do prédio alvo
  if (hitT === null) {
    const zRad = (aimZ * Math.PI) / 180;
    const dirH = new THREE.Vector3(hx, 0, hz).normalize();
    const dirSight = new THREE.Vector3(Math.sin(zRad) * hx, Math.cos(zRad), Math.sin(zRad) * hz).normalize();
    const sideVec = new THREE.Vector3().crossVectors(dirUp, dirH).normalize();
    const rayLen = 20;
    const rayEnd = O.clone().addScaledVector(dirSight, rayLen);
    rayEnd.y = Math.max(0.15, Math.min(O.y + 22, rayEnd.y));
    const hEnd = O.clone().addScaledVector(dirH, rayLen);
    const zenithTop = O.clone().add(new THREE.Vector3(0, 3.6, 0));
    group.add(makeLine([P_ground, O], 0xd97706, false), makeLine([O, rayEnd], 0xd97706, true), makeLine([O, hEnd], 0xb45309, true), makeLine([O, zenithTop], 0x2563eb, true));
    const arcZ1 = makeArc3D(O, dirUp, dirSight, 2.3, 0x2563eb), arcAlpha = makeArc3D(O, dirH, dirSight, 2.9, 0x059669);
    if (arcZ1.line) group.add(arcZ1.line);
    if (arcAlpha.line) group.add(arcAlpha.line);
    const H_bot = new THREE.Vector3(0, baseY + 0.06, -4.4), H_top = new THREE.Vector3(0, baseY + targetH, -4.4);
    group.add(makeLine([H_bot, H_top], 0x991b1b, false));
    const anchors = {
      hi: P_ground.clone().lerp(O, 0.5).addScaledVector(sideVec, -1.0),
      Z1: arcZ1.mid, alpha: arcAlpha.mid,
      offTarget: O.clone().lerp(rayEnd, 0.68).add(new THREE.Vector3(0, 0.85, 0)),
      H: H_bot.clone().lerp(H_top, 0.48).add(new THREE.Vector3(0, 0, -1.2)),
    };
    const mid = O.clone().lerp(rayEnd, 0.45);
    const idealPos = mid.clone().addScaledVector(sideVec, 18).add(new THREE.Vector3(0, 6.5, 0));
    return { group, anchors, idealPos, idealLook: mid, revealDist: 5 };
  }

  // Caso 2: Visada real acertando a fachada do prédio alvo
  const hitX = station.x + hx * hitT, hitZ = station.z + hz * hitT;
  const B_base = new THREE.Vector3(hitX, baseY + 0.06, hitZ);
  const B_horiz = new THREE.Vector3(hitX, O.y, hitZ);
  const B_roof = new THREE.Vector3(hitX, baseY + targetH, hitZ);

  const horizVec = new THREE.Vector3().subVectors(B_horiz, O);
  const D = Math.max(0.5, horizVec.length()), dirH = horizVec.clone().normalize();
  const sideVec = new THREE.Vector3().crossVectors(dirUp, dirH).normalize();

  const alphaRad = ((90 - aimZ) * Math.PI) / 180;
  const aimHitY = Math.max(baseY + 0.08, Math.min(baseY + targetH + 22, O.y + D * Math.tan(alphaRad)));
  const B_aim = new THREE.Vector3(hitX, aimHitY, hitZ);
  const dirSight = new THREE.Vector3().subVectors(B_aim, O).normalize();

  group.add(makeLine([P_ground, B_base], 0xdc2626, true));
  group.add(makeLine([P_ground, O], 0xd97706, false), makeLine([B_base, B_horiz], 0xd97706, true));
  group.add(makeLine([O, B_horiz], 0xdc2626, false), makeLine([O, B_aim], 0xef4444, false), makeLine([B_horiz, B_aim], 0xdc2626, false));

  // Linha de cota externa H acompanha SEMPRE a altura total real do prédio (contraste visual com a visada)
  const cOff = sideVec.clone().multiplyScalar(2.2);
  const H_bot = B_base.clone().add(cOff), H_top = B_roof.clone().add(cOff);
  const tick = sideVec.clone().multiplyScalar(0.4);
  group.add(
    makeLine([H_bot, H_top], 0x991b1b, false),
    makeLine([H_bot.clone().sub(tick), H_bot.clone().add(tick)], 0x991b1b, false),
    makeLine([H_top.clone().sub(tick), H_top.clone().add(tick)], 0x991b1b, false)
  );

  const triMesh = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([O, B_horiz, B_aim]),
    new THREE.MeshBasicMaterial({ color: 0xef4444, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  triMesh.renderOrder = 8;
  group.add(triMesh);

  const zenithTop = O.clone().add(new THREE.Vector3(0, Math.min(4.8, Math.max(2.6, D * 0.18)), 0));
  group.add(makeLine([O, zenithTop], 0x2563eb, true));
  const arcR = Math.min(3.6, Math.max(1.8, D * 0.14));
  const arcZ1 = makeArc3D(O, dirUp, dirSight, arcR * 0.88, 0x2563eb);
  const arcAlpha = makeArc3D(O, dirH, dirSight, arcR * 1.12, 0x059669);
  if (arcZ1.line) group.add(arcZ1.line);
  if (arcAlpha.line) group.add(arcAlpha.line);

  const sq = Math.min(1.1, D * 0.05), sqA = B_horiz.clone().addScaledVector(dirH, -sq);
  const sqSign = B_aim.y >= B_horiz.y ? 1 : -1;
  group.add(makeLine([sqA, sqA.clone().add(new THREE.Vector3(0, sq * sqSign, 0)), B_horiz.clone().add(new THREE.Vector3(0, sq * sqSign, 0))], 0xdc2626, false));

  const anchors = {
    D_horiz: O.clone().lerp(B_horiz, 0.5).add(new THREE.Vector3(0, -0.55, 0)),
    hi: P_ground.clone().lerp(O, 0.5).addScaledVector(sideVec, -1.0),
    Z1: arcZ1.mid, alpha: arcAlpha.mid,
    dh: B_horiz.clone().lerp(B_aim, 0.54).addScaledVector(dirH, -2.1),
    H: H_bot.clone().lerp(H_top, 0.44).addScaledVector(sideVec, 1.35),
  };

  const midTri = O.clone().lerp(B_roof, 0.5), span = Math.max(D, targetH);
  const idealPos = midTri.clone().addScaledVector(sideVec, Math.max(18, span * 1.18)).add(new THREE.Vector3(0, Math.max(4, targetH * 0.2), 0));
  return { group, anchors, idealPos, idealLook: midTri, revealDist: Math.max(4, D * 0.45) };
}

export function createSketchMode3d({
  scene, camera, renderer, container, worldGroup, buildingGroup, theoGroup, playerGroup, internGroup, getContext, onStateChange,
}) {
  let state = 'off', progress = 0, flyYaw = 0, flyPitch = 0, drag = null;
  let origBg = null, origFog = null, rig = null;
  const savedPos = new THREE.Vector3(), savedLook = new THREE.Vector3();
  const idealPos = new THREE.Vector3(), idealLook = new THREE.Vector3();
  const flyKeys = new Set();

  const wave = createSketchWave(scene);
  const labels = createSketchModeLabels({ container, onRequestExit: () => exit(false) });

  function setTriangleOpacity(op) {
    if (!rig?.group) return;
    rig.group.traverse((o) => { if (o.material) o.material.opacity = o.isMesh ? 0.14 * op : op; });
  }

  function applyAtmosphereAndWave(eased) {
    const radius = eased * MAX_RADIUS;
    wave.update(radius, state === 'off' ? 0 : 1);
    const skyMix = clamp01((eased - 0.25) / 0.68);
    if (origBg && scene.background) scene.background.copy(origBg).lerp(PAPER_BG, skyMix);
    if (origFog && scene.fog?.color) scene.fog.color.copy(origFog).lerp(PAPER_BG, skyMix);
    const triOp = rig ? clamp01((radius - rig.revealDist) / 14) : 0;
    setTriangleOpacity(triOp);
    return triOp;
  }

  function disposeVisuals() {
    wave.reset();
    if (origBg && scene.background) scene.background.copy(origBg);
    if (origFog && scene.fog?.color) scene.fog.color.copy(origFog);
    if (rig?.group) {
      rig.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      scene.remove(rig.group);
      rig = null;
    }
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
    savedLook.copy(camera.position).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), 12);

    if (rig) disposeVisuals();
    origBg = scene.background ? scene.background.clone() : new THREE.Color(0xc2d0d0);
    origFog = scene.fog?.color ? scene.fog.color.clone() : origBg.clone();

    rig = buildTriangleRig({
      station: ctx.station, hi: ctx.hi, targetH: ctx.targetH, baseY: ctx.baseY,
      hasAimed: ctx.hasAimed, aimZ: ctx.aimZ, aimHz: ctx.aimHz, targetBoxes: ctx.targetBoxes,
    });
    scene.add(rig.group);

    const p = ctx.playerPos || ctx.station;
    const origin = new THREE.Vector3(p.x, p.y, p.z);
    wave.prepare(origin, {
      excludeRoots: [rig.group].filter(Boolean),
      edgeRoots: [buildingGroup, theoGroup, worldGroup].filter(Boolean),
      softEdgeRoots: [playerGroup, internGroup].filter(Boolean),
    });

    idealPos.copy(rig.idealPos);
    idealLook.copy(rig.idealLook);
    syncAnglesFromLook(idealPos, idealLook);

    progress = 0;
    state = 'entering';
    flyKeys.clear();
    labels.setVisible(true);
    playPencilSwoosh(true);
    onStateChange?.(true);
    return true;
  }

  function refresh() {
    if (state === 'off') return;
    const ctx = getContext?.();
    if (!ctx?.station) return;
    if (rig?.group) {
      rig.group.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
      scene.remove(rig.group);
    }
    rig = buildTriangleRig({
      station: ctx.station, hi: ctx.hi, targetH: ctx.targetH, baseY: ctx.baseY,
      hasAimed: ctx.hasAimed, aimZ: ctx.aimZ, aimHz: ctx.aimHz, targetBoxes: ctx.targetBoxes,
    });
    scene.add(rig.group);
    if (state === 'active') setTriangleOpacity(1);
  }

  function exit(immediate = false) {
    if (state === 'off') return;
    flyKeys.clear();
    drag = null;
    if (immediate) {
      state = 'off'; progress = 0; disposeVisuals(); labels.setVisible(false); onStateChange?.(false); return;
    }
    if (state !== 'exiting') {
      idealPos.copy(camera.position);
      idealLook.copy(camera.position).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), 12);
      state = 'exiting';
      playPencilSwoosh(false);
    }
  }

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
    e.preventDefault(); e.stopImmediatePropagation();
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(fwd, e.deltaY < 0 ? 2.4 : -2.4);
    camera.position.y = Math.max(1.2, Math.min(68, camera.position.y));
  }, { capture: true, passive: false });

  window.addEventListener('keydown', (e) => {
    if (state !== 'active') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'e', 'q', ' ', 'shift'].includes(k) || e.code === 'Space') {
      flyKeys.add(e.code === 'Space' ? 'space' : k);
    }
  });
  window.addEventListener('keyup', (e) => flyKeys.delete(e.code === 'Space' ? 'space' : e.key.toLowerCase()));
  window.addEventListener('blur', () => flyKeys.clear());

  function update(dt) {
    if (state === 'off') return false;
    const ctx = getContext?.();
    let labelOp = 1;

    if (state === 'entering') {
      progress = Math.min(1, progress + dt / ENTER_SEC);
      const e = easeOutCubic(progress);
      labelOp = applyAtmosphereAndWave(e);
      camera.position.lerpVectors(savedPos, idealPos, e);
      camera.lookAt(new THREE.Vector3().lerpVectors(savedLook, idealLook, e));
      if (progress >= 1) { state = 'active'; syncAnglesFromLook(camera.position, idealLook); }
    } else if (state === 'active') {
      labelOp = applyAtmosphereAndWave(1);
      camera.quaternion.setFromEuler(new THREE.Euler(flyPitch, flyYaw, 0, 'YXZ'));
      const fwd = new THREE.Vector3(-Math.sin(flyYaw), 0, -Math.cos(flyYaw));
      const right = new THREE.Vector3(Math.cos(flyYaw), 0, -Math.sin(flyYaw));
      const move = new THREE.Vector3();
      if (flyKeys.has('w')) move.add(fwd);
      if (flyKeys.has('s')) move.sub(fwd);
      if (flyKeys.has('d')) move.add(right);
      if (flyKeys.has('a')) move.sub(right);
      if (flyKeys.has('space') || flyKeys.has('e')) move.y += 1;
      if (flyKeys.has('shift') || flyKeys.has('q')) move.y -= 1;
      if (move.lengthSq() > 0) camera.position.add(move.normalize().multiplyScalar(FLY_SPEED * dt));
      camera.position.y = Math.max(1.2, Math.min(68, camera.position.y));
      camera.position.x = Math.max(-95, Math.min(65, camera.position.x));
      camera.position.z = Math.max(-85, Math.min(85, camera.position.z));
    } else if (state === 'exiting') {
      progress = Math.max(0, progress - dt / EXIT_SEC);
      const e = easeInOutCubic(progress);
      labelOp = applyAtmosphereAndWave(e);
      camera.position.lerpVectors(savedPos, idealPos, e);
      camera.lookAt(new THREE.Vector3().lerpVectors(savedLook, idealLook, e));
      if (progress <= 0) {
        state = 'off'; disposeVisuals(); labels.setVisible(false); onStateChange?.(false); return false;
      }
    }

    labels.update({
      anchors: rig?.anchors, camera, width: dom.clientWidth || window.innerWidth,
      height: dom.clientHeight || window.innerHeight, measured: ctx?.measured || {},
      aim: { hasAimed: ctx?.hasAimed, z: ctx?.aimZ }, opacity: labelOp,
    });
    return true;
  }

  return { toggle: () => (state === 'off' ? enter() : exit(false)), enter, exit, refresh, isActive: () => state !== 'off', update };
}
