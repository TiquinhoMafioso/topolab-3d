import * as THREE from 'three';
import { createSketchWave } from '../fase1/sketchWaveShader.js';
import { createAltimetrySketchLabels } from './altimetrySketchLabels.js';

/**
 * AltimetrySketchMode3D — Modo Croqui 3D ("Raio-X Didático") da Fase 02 (Altimetria & Mira Falante):
 * Reutiliza a onda radial a lápis (`sketchWaveShader.js`), pausa jogador/Estagiário/Walkie-Talkie
 * e desenha a geometria real da última visada (Plano Horizontal no Nível Óptico ou Cone Estadimétrico
 * FS/FM/FI K=100 no Teodolito), mantendo o estado limpo antes da 1ª visada.
 */

const PAPER_BG = new THREE.Color(0xefe7d6);
const ENTER_SEC = 1.1;
const EXIT_SEC = 0.75;
const MAX_RADIUS = 96;
const FLY_SPEED = 14.5;
const STADIA_HALF_RAD = Math.atan(0.005); // K = 100 -> Δtan = 1/(2K) = 0.005

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function playPencilSwoosh(entering = true) {
  try {
    if (localStorage.getItem('topolab_sound_muted') === '1') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC(); if (ctx.state === 'suspended') ctx.resume();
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
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.45, gapSize: 0.26, transparent: true, opacity: 0 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
  if (dashed) line.computeLineDistances();
  line.renderOrder = 10; return line;
}

function makeArc3D(origin, dirA, dirB, radius, color) {
  const pts = [], a = dirA.clone().normalize(), b = dirB.clone().normalize();
  const angle = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  const axis = new THREE.Vector3().crossVectors(a, b);
  if (axis.lengthSq() < 1e-6) return { line: null, mid: origin.clone().addScaledVector(a, radius) };
  axis.normalize();
  for (let i = 0; i <= 24; i++) pts.push(origin.clone().add(a.clone().applyAxisAngle(axis, (angle * i) / 24).multiplyScalar(radius)));
  return { line: makeLine(pts, color, false), mid: origin.clone().add(a.clone().applyAxisAngle(axis, angle * 0.5).multiplyScalar(radius * 1.32)) };
}

function intersectRayCircle2D(ox, oz, hx, hz, cx, cz, r) {
  const fx = cx - ox, fz = cz - oz, proj = fx * hx + fz * hz;
  return proj >= 0.8 && (fx * fx + fz * fz - proj * proj) <= r * r ? proj : null;
}

function intersectRayBoxes2D(ox, oz, dx, dz, boxes, pad = 0.4) {
  let bestT = Infinity;
  for (const b of boxes || []) {
    const minX = b.minX - pad, maxX = b.maxX + pad, minZ = b.minZ - pad, maxZ = b.maxZ + pad;
    let tmin = -Infinity, tmax = Infinity;
    if (Math.abs(dx) < 1e-6) { if (ox < minX || ox > maxX) continue; }
    else { const a = (minX - ox) / dx, c = (maxX - ox) / dx; tmin = Math.max(tmin, Math.min(a, c)); tmax = Math.min(tmax, Math.max(a, c)); }
    if (Math.abs(dz) < 1e-6) { if (oz < minZ || oz > maxZ) continue; }
    else { const a = (minZ - oz) / dz, c = (maxZ - oz) / dz; tmin = Math.max(tmin, Math.min(a, c)); tmax = Math.min(tmax, Math.max(a, c)); }
    if (tmax >= Math.max(0.4, tmin)) { const h = tmin > 0.4 ? tmin : tmax; if (h > 0.4 && h < bestT) bestT = h; }
  }
  return Number.isFinite(bestT) ? bestT : null;
}

function addStakeMarkers(group, anchors, stakes) {
  if (!stakes?.a || !stakes?.b) return;
  const { a, b } = stakes;
  const bBase = new THREE.Vector3(b.x, b.y + 0.08, b.z), bRef = new THREE.Vector3(b.x, a.y + 0.08, b.z);
  group.add(makeLine([new THREE.Vector3(a.x, a.y + 0.08, a.z), bRef], 0x2563eb, true), makeLine([bBase, bRef], 0xdc2626, false));
  anchors.dh = bBase.clone().lerp(bRef, 0.5).add(new THREE.Vector3(0, 0.45, 0));
  anchors.cotaB = new THREE.Vector3(b.x, Math.max(a.y, b.y) + 2.15, b.z);
}

function buildAltimetryRig({ station, hi, equipment, hasAimed, aimZ, aimHz, miraHeld, miraPos, targetBoxes, stakes }) {
  const group = new THREE.Group();
  group.name = 'altimetry-sketch-rig';
  const dirUp = new THREE.Vector3(0, 1, 0);
  const P_ground = new THREE.Vector3(station.x, station.y + 0.06, station.z);
  const O = new THREE.Vector3(station.x, station.y + hi, station.z);
  const isLevel = equipment === 'level';
  const aimed = Boolean(hasAimed) && Number.isFinite(aimZ) && Number.isFinite(aimHz);

  // Caso 1: Ainda não abriu/mirou pela ocular — apenas Zênite (se Teodolito) + Plano Horizontal tracejado
  if (!aimed) {
    const refPt = miraHeld && miraPos ? miraPos : (stakes?.a || { x: 0, z: 0 });
    const dx = refPt.x - station.x, dz = refPt.z - station.z;
    const len = Math.max(8, Math.min(26, Math.hypot(dx, dz) || 16));
    const dirH = (Math.hypot(dx, dz) > 0.3 ? new THREE.Vector3(dx, 0, dz) : new THREE.Vector3(1, 0, 0)).normalize();
    const sideVec = new THREE.Vector3().crossVectors(dirUp, dirH).normalize();
    const hEnd = O.clone().addScaledVector(dirH, len);
    if (!isLevel) group.add(makeLine([O, O.clone().add(new THREE.Vector3(0, 4.2, 0))], 0x2563eb, true));
    group.add(makeLine([O, hEnd], 0xdc2626, true));
    const mid = O.clone().lerp(hEnd, 0.45);
    const idealPos = mid.clone().addScaledVector(sideVec, Math.max(15, len * 0.9)).add(new THREE.Vector3(0, 5.5, 0));
    return { group, anchors: {}, idealPos, idealLook: mid, revealDist: 4 };
  }

  const azRad = (aimHz * Math.PI) / 180;
  const zRad = ((isLevel ? 90 : aimZ) * Math.PI) / 180;
  const hx = Math.sin(azRad), hz = -Math.cos(azRad);
  const dirH = new THREE.Vector3(hx, 0, hz).normalize();
  const sideVec = new THREE.Vector3().crossVectors(dirUp, dirH).normalize();

  const miraT = miraHeld && miraPos ? intersectRayCircle2D(station.x, station.z, hx, hz, miraPos.x, miraPos.z, 1.35) : null;
  const bldgT = intersectRayBoxes2D(station.x, station.z, hx, hz, targetBoxes, 0.45);
  const hitT = miraT ?? bldgT;
  const isHitMira = miraT !== null;

  // Caso 2: Nível Óptico (Z = 90° travado — Plano Horizontal)
  if (isLevel) {
    const D = hitT ?? 22, endX = station.x + hx * D, endZ = station.z + hz * D;
    const B_fm = new THREE.Vector3(endX, O.y, endZ), sH = D * Math.tan(STADIA_HALF_RAD);
    group.add(
      makeLine([P_ground, O], 0xd97706, false),
      makeLine([O, B_fm], hitT !== null ? 0xef4444 : 0xd97706, hitT === null),
      makeLine([O, new THREE.Vector3(endX, O.y + sH, endZ)], 0x2563eb, true),
      makeLine([O, new THREE.Vector3(endX, O.y - sH, endZ)], 0xd97706, true)
    );
    const anchors = { hi: P_ground.clone().lerp(O, 0.5).addScaledVector(sideVec, -1.0), Z: O.clone().lerp(B_fm, 0.32).add(new THREE.Vector3(0, 0.85, 0)) };
    if (isHitMira && miraPos) {
      const mBase = new THREE.Vector3(miraPos.x, miraPos.y + 0.04, miraPos.z);
      const mHit = new THREE.Vector3(miraPos.x, Math.max(miraPos.y + 0.05, Math.min(miraPos.y + 4.0, O.y)), miraPos.z);
      const tick = sideVec.clone().multiplyScalar(0.32);
      group.add(makeLine([mBase, mHit], 0x2563eb, false), makeLine([mBase.clone().sub(tick), mBase.clone().add(tick)], 0x2563eb, false), makeLine([mHit.clone().sub(tick), mHit.clone().add(tick)], 0x2563eb, false));
      anchors.FM = mBase.clone().lerp(mHit, 0.55).addScaledVector(sideVec, 1.0);
    } else if (hitT === null) anchors.offTarget = O.clone().lerp(B_fm, 0.7).add(new THREE.Vector3(0, 0.9, 0));
    addStakeMarkers(group, anchors, stakes);
    const mid = O.clone().lerp(B_fm, 0.5);
    return { group, anchors, idealPos: mid.clone().addScaledVector(sideVec, Math.max(16, D * 0.95)).add(new THREE.Vector3(0, 5.8, 0)), idealLook: mid, revealDist: Math.max(4, D * 0.35) };
  }

  // Caso 3: Teodolito (Cone Estadimétrico 3D FS / FM / FI + Z / α / D_H / Δh)
  const dirSight = new THREE.Vector3(Math.sin(zRad) * hx, Math.cos(zRad), Math.sin(zRad) * hz).normalize();
  const zFs = Math.max(0.05, zRad - STADIA_HALF_RAD), zFi = Math.min(Math.PI - 0.05, zRad + STADIA_HALF_RAD);
  const dirFs = new THREE.Vector3(Math.sin(zFs) * hx, Math.cos(zFs), Math.sin(zFs) * hz).normalize();
  const dirFi = new THREE.Vector3(Math.sin(zFi) * hx, Math.cos(zFi), Math.sin(zFi) * hz).normalize();

  if (hitT === null) {
    const pFm = O.clone().addScaledVector(dirSight, 20), pFs = O.clone().addScaledVector(dirFs, 20), pFi = O.clone().addScaledVector(dirFi, 20);
    group.add(
      makeLine([P_ground, O], 0xd97706, false), makeLine([O, O.clone().add(new THREE.Vector3(0, 3.8, 0))], 0x2563eb, true),
      makeLine([O, O.clone().addScaledVector(dirH, 20)], 0xb45309, true),
      makeLine([O, pFm], 0xd97706, true), makeLine([O, pFs], 0x2563eb, true), makeLine([O, pFi], 0xd97706, true)
    );
    const arcZ = makeArc3D(O, dirUp, dirSight, 2.3, 0x2563eb), arcA = makeArc3D(O, dirH, dirSight, 2.9, 0x059669);
    if (arcZ.line) group.add(arcZ.line); if (arcA.line) group.add(arcA.line);
    const anchors = { hi: P_ground.clone().lerp(O, 0.5).addScaledVector(sideVec, -1.0), Z: arcZ.mid, alpha: arcA.mid, offTarget: O.clone().lerp(pFm, 0.68).add(new THREE.Vector3(0, 0.9, 0)) };
    const mid = O.clone().lerp(pFm, 0.45);
    return { group, anchors, idealPos: mid.clone().addScaledVector(sideVec, 18).add(new THREE.Vector3(0, 6.2, 0)), idealLook: mid, revealDist: 5 };
  }

  const D = Math.max(0.8, hitT), hitX = station.x + hx * D, hitZ = station.z + hz * D;
  const alphaRad = ((90 - aimZ) * Math.PI) / 180, clampY = (y) => Math.max(0.08, Math.min(O.y + 38, y));
  const B_horiz = new THREE.Vector3(hitX, O.y, hitZ);
  const B_fm = new THREE.Vector3(hitX, clampY(O.y + D * Math.tan(alphaRad)), hitZ);
  const B_fs = new THREE.Vector3(hitX, clampY(O.y + D * Math.tan(alphaRad + STADIA_HALF_RAD)), hitZ);
  const B_fi = new THREE.Vector3(hitX, clampY(O.y + D * Math.tan(alphaRad - STADIA_HALF_RAD)), hitZ);

  group.add(
    makeLine([P_ground, O], 0xd97706, false), makeLine([O, B_horiz], 0xdc2626, false), makeLine([B_horiz, B_fm], 0xdc2626, false),
    makeLine([O, B_fm], 0xef4444, false), makeLine([O, B_fs], 0x2563eb, true), makeLine([O, B_fi], 0xd97706, true),
    makeLine([O, O.clone().add(new THREE.Vector3(0, Math.min(4.8, Math.max(2.6, D * 0.16)), 0))], 0x2563eb, true)
  );
  const coneMesh = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([O, B_fs, B_fi]),
    new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  coneMesh.renderOrder = 8; group.add(coneMesh);
  const arcR = Math.min(3.5, Math.max(1.8, D * 0.13));
  const arcZ = makeArc3D(O, dirUp, dirSight, arcR * 0.88, 0x2563eb), arcA = makeArc3D(O, dirH, dirSight, arcR * 1.12, 0x059669);
  if (arcZ.line) group.add(arcZ.line); if (arcA.line) group.add(arcA.line);

  const lOff = sideVec.clone().multiplyScalar(0.9);
  const anchors = {
    hi: P_ground.clone().lerp(O, 0.5).addScaledVector(sideVec, -1.0), Z: arcZ.mid, alpha: arcA.mid,
    FS: B_fs.clone().add(lOff).add(new THREE.Vector3(0, 0.45, 0)), FM: B_fm.clone().add(lOff),
    FI: B_fi.clone().add(lOff).add(new THREE.Vector3(0, -0.45, 0)),
    DH: O.clone().lerp(B_horiz, 0.5).add(new THREE.Vector3(0, -0.55, 0)),
    dh: B_horiz.clone().lerp(B_fm, 0.52).addScaledVector(dirH, -1.9),
  };
  addStakeMarkers(group, anchors, stakes);
  const mid = O.clone().lerp(B_fm, 0.5);
  return { group, anchors, idealPos: mid.clone().addScaledVector(sideVec, Math.max(17, D * 1.08)).add(new THREE.Vector3(0, 6.2, 0)), idealLook: mid, revealDist: Math.max(4, D * 0.4) };
}

export function createAltimetrySketchMode3d({
  scene, camera, renderer, container, worldGroup, buildingGroup, theoGroup, playerGroup, internGroup, miraGroup, getContext, onStateChange,
}) {
  let state = 'off', progress = 0, flyYaw = 0, flyPitch = 0, drag = null;
  let origBg = null, origFog = null, rig = null;
  const savedPos = new THREE.Vector3(), savedLook = new THREE.Vector3();
  const idealPos = new THREE.Vector3(), idealLook = new THREE.Vector3();
  const flyKeys = new Set();

  const wave = createSketchWave(scene);
  const labels = createAltimetrySketchLabels({ container, onRequestExit: () => exit(false) });

  function setRigOpacity(op) {
    if (!rig?.group) return;
    rig.group.traverse((o) => { if (o.material) o.material.opacity = o.isMesh ? 0.16 * op : op; });
  }

  function applyAtmosphereAndWave(eased) {
    const radius = eased * MAX_RADIUS;
    wave.update(radius, state === 'off' ? 0 : 1);
    const skyMix = clamp01((eased - 0.25) / 0.68);
    if (origBg && scene.background) scene.background.copy(origBg).lerp(PAPER_BG, skyMix);
    if (origFog && scene.fog?.color) scene.fog.color.copy(origFog).lerp(PAPER_BG, skyMix);
    const rigOp = rig ? clamp01((radius - rig.revealDist) / 14) : 0;
    setRigOpacity(rigOp);
    return rigOp;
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

    rig = buildAltimetryRig(ctx);
    scene.add(rig.group);

    const p = ctx.playerPos || ctx.station;
    wave.prepare(new THREE.Vector3(p.x, p.y, p.z), {
      excludeRoots: [rig.group].filter(Boolean),
      edgeRoots: [buildingGroup, theoGroup, worldGroup, miraGroup].filter(Boolean),
      softEdgeRoots: [playerGroup, internGroup].filter(Boolean),
    });

    idealPos.copy(rig.idealPos);
    idealLook.copy(rig.idealLook);
    syncAnglesFromLook(idealPos, idealLook);

    progress = 0; state = 'entering'; flyKeys.clear();
    labels.setVisible(true); playPencilSwoosh(true); onStateChange?.(true);
    return true;
  }

  function exit(immediate = false) {
    if (state === 'off') return;
    flyKeys.clear(); drag = null;
    if (immediate) {
      state = 'off'; progress = 0; disposeVisuals(); labels.setVisible(false); onStateChange?.(false); return;
    }
    if (state !== 'exiting') {
      idealPos.copy(camera.position);
      idealLook.copy(camera.position).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), 12);
      state = 'exiting'; playPencilSwoosh(false);
    }
  }

  const dom = renderer.domElement;
  dom.addEventListener('pointerdown', (e) => {
    if (state !== 'active' || (e.button !== 0 && e.button !== 2)) return;
    e.stopImmediatePropagation(); drag = { x: e.clientX, y: e.clientY, yaw: flyYaw, pitch: flyPitch }; dom.setPointerCapture(e.pointerId);
  }, true);
  dom.addEventListener('pointermove', (e) => {
    if (state !== 'active' || !drag) return;
    e.stopImmediatePropagation();
    flyYaw = drag.yaw - (e.clientX - drag.x) * 0.005;
    flyPitch = Math.max(-1.35, Math.min(1.35, drag.pitch - (e.clientY - drag.y) * 0.0045));
  }, true);
  const stopDrag = (e) => { if (!drag) return; drag = null; if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId); };
  dom.addEventListener('pointerup', stopDrag, true); dom.addEventListener('pointercancel', stopDrag, true);
  dom.addEventListener('wheel', (e) => {
    if (state !== 'active') return;
    e.preventDefault(); e.stopImmediatePropagation();
    camera.position.addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), e.deltaY < 0 ? 2.4 : -2.4);
    camera.position.y = Math.max(1.2, Math.min(68, camera.position.y));
  }, { capture: true, passive: false });

  window.addEventListener('keydown', (e) => {
    if (state !== 'active') return;
    const tag = document.activeElement?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    const k = e.key.toLowerCase();
    if (['w', 'a', 's', 'd', 'e', 'q', ' ', 'shift'].includes(k) || e.code === 'Space') flyKeys.add(e.code === 'Space' ? 'space' : k);
  });
  window.addEventListener('keyup', (e) => flyKeys.delete(e.code === 'Space' ? 'space' : e.key.toLowerCase()));
  window.addEventListener('blur', () => flyKeys.clear());

  function update(dt) {
    if (state === 'off') return false;
    const ctx = getContext?.(); let labelOp = 1;
    if (state === 'entering') {
      progress = Math.min(1, progress + dt / ENTER_SEC); const e = easeOutCubic(progress);
      labelOp = applyAtmosphereAndWave(e);
      camera.position.lerpVectors(savedPos, idealPos, e);
      camera.lookAt(new THREE.Vector3().lerpVectors(savedLook, idealLook, e));
      if (progress >= 1) { state = 'active'; syncAnglesFromLook(camera.position, idealLook); }
    } else if (state === 'active') {
      labelOp = applyAtmosphereAndWave(1);
      camera.quaternion.setFromEuler(new THREE.Euler(flyPitch, flyYaw, 0, 'YXZ'));
      const fwd = new THREE.Vector3(-Math.sin(flyYaw), 0, -Math.cos(flyYaw)), right = new THREE.Vector3(Math.cos(flyYaw), 0, -Math.sin(flyYaw)), move = new THREE.Vector3();
      if (flyKeys.has('w')) move.add(fwd); if (flyKeys.has('s')) move.sub(fwd);
      if (flyKeys.has('d')) move.add(right); if (flyKeys.has('a')) move.sub(right);
      if (flyKeys.has('space') || flyKeys.has('e')) move.y += 1; if (flyKeys.has('shift') || flyKeys.has('q')) move.y -= 1;
      if (move.lengthSq() > 0) camera.position.add(move.normalize().multiplyScalar(FLY_SPEED * dt));
      camera.position.set(Math.max(-95, Math.min(65, camera.position.x)), Math.max(1.2, Math.min(68, camera.position.y)), Math.max(-85, Math.min(85, camera.position.z)));
    } else if (state === 'exiting') {
      progress = Math.max(0, progress - dt / EXIT_SEC); const e = easeInOutCubic(progress);
      labelOp = applyAtmosphereAndWave(e);
      camera.position.lerpVectors(savedPos, idealPos, e);
      camera.lookAt(new THREE.Vector3().lerpVectors(savedLook, idealLook, e));
      if (progress <= 0) { state = 'off'; disposeVisuals(); labels.setVisible(false); onStateChange?.(false); return false; }
    }
    labels.update({
      anchors: rig?.anchors, camera, width: dom.clientWidth || window.innerWidth,
      height: dom.clientHeight || window.innerHeight, equipment: ctx?.equipment,
      aim: { hasAimed: ctx?.hasAimed, z: ctx?.aimZ }, measuredHi: ctx?.measuredHi, opacity: labelOp,
    });
    return true;
  }

  return { toggle: () => (state === 'off' ? enter() : exit(false)), enter, exit, isActive: () => state !== 'off', update };
}
