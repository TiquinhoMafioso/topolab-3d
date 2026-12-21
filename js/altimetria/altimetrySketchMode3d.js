import * as THREE from 'three';
import { createSketchWave } from '../fase1/sketchWaveShader.js';
import { bindSketchCameraInput } from '../fase1/sketchCameraInput.js';
import { createAltimetrySketchLabels } from './altimetrySketchLabels.js';
import { buildAltimetryRig, createLighthouseSightMemory } from './altimetrySketchGeometry.js';

/**
 * AltimetrySketchMode3D — Modo Croqui 3D ("Raio-X Didático") da Fase 02 (Altimetria & Mira Falante):
 * Onda radial a lápis (`sketchWaveShader.js`), abertura automática suave em corte lateral (~0,68 s),
 * voo livre com Pointer Lock/arraste, memória das visadas Z₁/Z₂ e retorno animado exato.
 */

const PAPER_BG = new THREE.Color(0xefe7d6);
const ENTER_SEC = 0.68;
const EXIT_SEC = 0.65;
const MAX_RADIUS = 135;
const FLY_SPEED = 15.5;

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
const clamp01 = (v) => Math.max(0, Math.min(1, v));

function playPencilSwoosh(entering = true) {
  try {
    if (localStorage.getItem('topolab_sound_muted') === '1') return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC(); if (ctx.state === 'suspended') ctx.resume();
    const dur = entering ? 0.32 : 0.24, len = Math.floor(ctx.sampleRate * dur);
    const buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI) * 0.22;
    const src = ctx.createBufferSource(); src.buffer = buf;
    const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.Q.value = 1.6;
    filt.frequency.setValueAtTime(entering ? 1600 : 2600, ctx.currentTime);
    filt.frequency.exponentialRampToValueAtTime(entering ? 2900 : 1200, ctx.currentTime + dur);
    const g = ctx.createGain(); g.gain.setValueAtTime(0.14, ctx.currentTime);
    src.connect(filt).connect(g).connect(ctx.destination); src.start();
    setTimeout(() => { try { ctx.close(); } catch { /* noop */ } }, 550);
  } catch { /* silencioso */ }
}

export function createAltimetrySketchMode3d({
  scene, camera, renderer, container, worldGroup, buildingGroup, theoGroup, playerGroup, internGroup, miraGroup,
  getContext, getPrefs, requestPointerLock, onStateChange,
}) {
  let state = 'off', progress = 0, flyYaw = 0, flyPitch = 0;
  let origBg = null, origFog = null, rig = null;
  const savedPos = new THREE.Vector3(), savedLook = new THREE.Vector3();
  const idealPos = new THREE.Vector3(), idealLook = new THREE.Vector3();
  const flyKeys = new Set();

  const wave = createSketchWave(scene);
  const sightMem = createLighthouseSightMemory();
  const labels = createAltimetrySketchLabels({ container, onRequestExit: () => exit(false) });

  function setRigOpacity(op) {
    if (!rig?.group) return;
    rig.group.traverse((o) => {
      if (!o.material) return;
      const targetOp = o.userData?.targetOpacity ?? (o.isMesh ? 0.16 : 1);
      o.material.opacity = targetOp * op;
    });
  }

  function applyAtmosphereAndWave(eased) {
    const radius = eased * MAX_RADIUS;
    wave.update(radius, state === 'off' ? 0 : 1);
    const skyMix = clamp01((eased - 0.22) / 0.68);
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
      scene.remove(rig.group); rig = null;
    }
  }

  function syncAnglesFromLook(from, to) {
    const d = to.clone().sub(from).normalize();
    flyYaw = Math.atan2(-d.x, -d.z);
    flyPitch = Math.asin(Math.max(-0.98, Math.min(0.98, d.y)));
  }

  function enter() {
    const ctx = getContext?.();
    if (!ctx?.station || state === 'entering' || state === 'active') return false;
    savedPos.copy(camera.position);
    savedLook.copy(camera.position).addScaledVector(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion), 12);

    if (rig) disposeVisuals();
    origBg = scene.background ? scene.background.clone() : new THREE.Color(0xc2d0d0);
    origFog = scene.fog?.color ? scene.fog.color.clone() : origBg.clone();

    rig = buildAltimetryRig({ ...ctx, sightMem: sightMem.get() });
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
    flyKeys.clear(); camInput.clearDrag();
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
  const camInput = bindSketchCameraInput({
    dom, camera, isActive: () => state === 'active',
    getAngles: () => ({ yaw: flyYaw, pitch: flyPitch }),
    setAngles: (y, p) => { flyYaw = y; flyPitch = p; },
    getPrefs, requestPointerLock,
  });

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
      camera.position.set(Math.max(-95, Math.min(115, camera.position.x)), Math.max(1.2, Math.min(72, camera.position.y)), Math.max(-90, Math.min(90, camera.position.z)));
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
      aim: { hasAimed: ctx?.hasAimed, z: ctx?.aimZ }, sightMem: sightMem.get(),
      measuredHi: ctx?.measuredHi, rn: ctx?.rn || null, opacity: labelOp,
    });
    return true;
  }

  return {
    toggle: () => (state === 'off' ? enter() : exit(false)),
    enter, exit, isActive: () => state !== 'off', update,
    recordAim: (c) => sightMem.record(c),
    resetSightMemory: () => sightMem.reset(),
  };
}
