import * as THREE from 'three';
import { buildBadNorthTarget } from '../fase1/islandBiomes.js';
import { buildPracticeTheodolite, resolveTripodPlacement, updatePlacementRing } from '../fase1/practiceProps.js';
import { createPracticeScenario, buildScenarioEnvironment } from '../fase1/practiceTerrains.js';
import { PracticePlayer } from '../fase1/practicePlayer.js';
import { bindSceneCameraInput } from '../fase1/practicePauseMenu.js';
import { createMiraRod3D, createLevelingStakes, buildOpticalLevelHead } from './miraRod3d.js';
import { InternAI } from './internAi.js';
import { AltimetryVerticalTape } from './altimetryTape.js';

/**
 * AltimetryScene — Cena 3D da Fase 02 (Altimetria & Mira Falante) nos 3 mapas elevados,
 * com troca de equipamento (`theodolite` | `level`), Mira Falante 4,00 m e ocular K = 100 (zoom 12×).
 */

const STADIA_HALF_TAN = 0.005; // tan(δ) = 1 / (2K) com K = 100

export class AltimetryScene {
  constructor(mountEl, callbacks) {
    this.mountEl = mountEl;
    this.callbacks = callbacks;
    Object.assign(this, {
      active: false, mode: 'walk', equipment: 'theodolite', station: null, hi: 1.5,
      camYaw: -Math.PI / 2, camPitch: 0.38, camDist: 11.0, camSensitivity: 1.0,
      pointerLockEnabled: false, _suppressLockEsc: false, _wasLocked: false, dragState: null,
      hzDeg: 90, zenithDeg: 90, zoom: 2.5, maxZoom: 12, shiftDown: false, _lastNear: false,
      mission: null, envUpdate: null, obstacles: [], sketchCtrl: null,
      staticBoxes: [{ minX: 0, maxX: 7.7, minZ: -3.7, maxZ: 3.7 }],
    });
    this.camPos = new THREE.Vector3(-44, 6, 2);
    this.camLook = new THREE.Vector3(-34, 2, 2);
    this.keys = new Set();
    this.lastTime = performance.now();
    this.scenario = createPracticeScenario('hills', 'chalk');

    this._initThree();
    this.worldGroup = new THREE.Group();
    this.buildingGroup = new THREE.Group();
    this.scene.add(this.worldGroup, this.buildingGroup);

    this.theo = buildPracticeTheodolite(this.scene);
    this.levelHead = buildOpticalLevelHead(); this.theo.group.add(this.levelHead);
    this.hoverRing = new THREE.Mesh(
      new THREE.RingGeometry(0.46, 0.72, 28),
      new THREE.MeshBasicMaterial({ color: 0x22c55e, side: THREE.DoubleSide, transparent: true, opacity: 0.82 })
    );
    this.hoverRing.rotation.x = -Math.PI / 2; this.hoverRing.visible = false; this.scene.add(this.hoverRing);

    this.mira = createMiraRod3D(this.scene, this.renderer.capabilities.getMaxAnisotropy());
    this.vTape = new AltimetryVerticalTape(this.scene);
    this.stakes = createLevelingStakes(this.scene);
    this.player = new PracticePlayer(this.scene);
    this.intern = new InternAI(this.scene, {
      onToast: (msg) => this.callbacks.onToast?.(msg),
      onPrankChange: (p) => this.callbacks.onInternPrank?.(p),
      onAutoLeveled: () => this.callbacks.onInternLeveled?.(),
    });

    bindSceneCameraInput(this);
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.mountEl);
    this.resize();
    this._animate();
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.scenario.biome.fogHex);
    this.scene.fog = new THREE.Fog(this.scenario.biome.fogHex, 95, 240);

    const w = this.mountEl.clientWidth || 800, h = this.mountEl.clientHeight || 500;
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.2, 360);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true; this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping; this.renderer.toneMappingExposure = 1.04;
    this.mountEl.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xf2f7f7, 0x8a9999, 1.15));
    const sun = new THREE.DirectionalLight(0xfffaf0, 1.25);
    sun.position.set(-42, 68, 44); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0005;
    Object.assign(sun.shadow.camera, { near: 10, far: 190, left: -70, right: 35, top: 60, bottom: -30 });
    this.scene.add(sun);
  }

  _getZoneScenario() {
    if (!this.mission || this.mission.enforceStationZone) return this.scenario;
    // No Nivelamento Geométrico, permite estacionar nos degraus intermediários para alcançar A e B
    return {
      ...this.scenario,
      isPointInValidStationZone: (x, z, y = null) => {
        const gy = y === null ? this.scenario.getGroundHeight(x, z) : y;
        const b = this.scenario.bounds || { minX: -66, maxX: 25, minZ: -29, maxZ: 28 };
        if (gy < 0.45 || x > b.maxX || x < b.minX || z < b.minZ || z > b.maxZ) {
          return { valid: false, reason: 'Aproxime-se mais para dentro do terreno seco para armar o tripé.' };
        }
        return { valid: true, reason: '' };
      },
    };
  }

  setupMission(scenario, mission) {
    this.scenario = scenario;
    this.mission = mission;
    this.staticBoxes = scenario.hideTargetBuilding
      ? (scenario.cottagePos ? [{ minX: scenario.cottagePos.x - 2.6, maxX: scenario.cottagePos.x + 2.6, minZ: scenario.cottagePos.z - 2.6, maxZ: scenario.cottagePos.z + 2.6 }] : [])
      : [
          { minX: 0, maxX: 7.7, minZ: -3.7, maxZ: 3.7 },
          { minX: 7.7, maxX: 12.1, minZ: -2.5, maxZ: 2.5 },
        ];
    this.station = null; this.hi = 1.5; this.mode = 'walk'; this.sketchCtrl?.exit(true);
    this.theo.group.visible = false; this.hoverRing.visible = false; this.vTape.hide();
    this.keys.clear();

    this.scene.background = new THREE.Color(scenario.biome.fogHex);
    this.scene.fog = new THREE.Fog(scenario.biome.fogHex, 95, 240);

    const treeExcludePoints = mission.stakes
      ? [{ x: mission.stakes.a.x, z: mission.stakes.a.z, r: 2.6 }, { x: mission.stakes.b.x, z: mission.stakes.b.z, r: 2.6 }]
      : [];
    const env = buildScenarioEnvironment(this.worldGroup, null, scenario, { treeExcludePoints, rnBenchmark: mission.rn });
    this.obstacles = env.treeColliders || [];
    this.envUpdate = env.update || null;

    if (scenario.hideTargetBuilding) {
      while (this.buildingGroup.children.length) this.buildingGroup.remove(this.buildingGroup.children[0]);
      this.buildingGroup.visible = false;
    } else {
      this.buildingGroup.visible = true;
      buildBadNorthTarget(this.buildingGroup, scenario.biome, scenario.targetH);
      this.buildingGroup.position.set(0, scenario.buildingBaseY, 0);
    }
    this.setEquipment(mission.recommendedEquip || 'theodolite');

    if (mission.stakes) this.stakes.show(mission.stakes.a, mission.stakes.b, mission.cotaA);
    else this.stakes.hide();

    this.mira.setVisible(false);
    this.mira.setTilt(0, 0);

    const sx = scenario.spawn.x, sz = scenario.spawn.z, sy = scenario.getGroundY(sx, sz);
    this.player.reset(sx, sz, sy); this.player.setVisible(true);
    this.intern.resetNearSpawn(scenario);
    this.camYaw = -Math.PI / 2; this.camPitch = 0.42; this.camDist = 11.5;
    this.camPos.set(sx - 10.5, sy + 6.5, sz); this.camLook.set(sx, sy + 1.6, sz);
    this.camera.fov = 44; this.camera.updateProjectionMatrix();
    this._emitProximity(true);
  }

  setEquipment(kind) {
    this.equipment = kind === 'level' ? 'level' : 'theodolite';
    this.theo.upper.visible = this.equipment === 'theodolite';
    this.levelHead.visible = this.equipment === 'level';
    if (this.equipment === 'level') { this.zenithDeg = 90; if (this.mode === 'ocular') { this._applyOcularCamera(); this._emitOcular(); } }
  }

  setSketchController(ctrl) { this.sketchCtrl = ctrl; }
  setActive(isActive) { this.active = isActive; if (!isActive) this.keys.clear(); else this.resize(); }

  setMode(mode) {
    if (mode === 'ocular' && (!this.station || !this.isStationValid().valid)) return;
    this.mode = mode; this.keys.clear();
    if (mode === 'ocular' && this.station) {
      this.vTape.hide(); this.player.setVisible(false); this.theo.group.visible = false; this.hoverRing.visible = false;
      this._applyOcularCamera(); this._emitOcular();
      this.renderer.domElement.style.cursor = 'grab';
      return;
    }
    this.player.setVisible(true);
    this.theo.group.visible = Boolean(this.station);
    this.camera.fov = 46; this.camera.updateProjectionMatrix();
    this.renderer.domElement.style.cursor = 'default';
    if (mode === 'level' && this.station) {
      this.camera.position.set(this.station.x - 4.2, this.station.y + 2.7, this.station.z + 4.2);
      this.camera.lookAt(this.station.x, this.station.y + this.hi * 0.85, this.station.z);
    }
  }

  requestJump() { if (this.mode === 'walk') this.player.requestJump(); }
  triggerPlayerAction(name, dur) { this.player.triggerAction(name, dur); }

  isStationValid() {
    if (!this.station) return { valid: false, reason: 'Monte o tripé antes de operar o aparelho.' };
    return this._getZoneScenario().isPointInValidStationZone(this.station.x, this.station.z, this.station.y);
  }

  installTripodAtPlayer() {
    if (!this.player.isGrounded) return { ok: false, reason: 'Aterrisse no solo antes de montar o tripé.' };
    const place = resolveTripodPlacement(this.player, this._getZoneScenario(), this.obstacles);
    if (!place.valid) return { ok: false, reason: place.reason };
    this.station = { x: place.x, y: place.y, z: place.z };
    this.hi = Math.round((1.35 + Math.random() * 0.27) * 100) / 100;
    this._updateInstrumentPose();
    const mp = this.mira.getPosition(), initHz = Math.atan2(mp.x - place.x, -(mp.z - place.z));
    this.theo.setAim(initHz, Math.PI / 2, true); this.levelHead.setAim(initHz, true);
    this.theo.group.visible = true; this.hoverRing.visible = false;
    this.mira.facePoint(place.x, place.z);

    if (Math.hypot(this.player.x - place.x, this.player.z - place.z) < 0.7) {
      for (const [ox, oz] of [[-1.15, 0], [1.15, 0], [0, 1.15], [0, -1.15]]) {
        if (this.scenario.canStepTo(place.x, place.z, place.x + ox, place.z + oz)) {
          this.player.x = place.x + ox; this.player.z = place.z + oz; break;
        }
      }
      this.player.y = this.scenario.getGroundY(this.player.x, this.player.z);
      this.player.group.position.set(this.player.x, this.player.y, this.player.z);
    }
    this.player.facingYaw = Math.atan2(place.x - this.player.x, place.z - this.player.z);
    this.player.triggerAction('install', 0.85);
    this._emitProximity(true);
    return { ok: true };
  }

  pickupTripod() {
    this.sketchCtrl?.exit(true); this.station = null; this.theo.group.visible = false; this.vTape.hide();
    this.player.triggerAction('install', 0.65); this._emitProximity(true);
  }
  toggleVerticalTape() {
    if (!this.station || !this.isNearTripod()) return { ok: false, active: false };
    const active = this.vTape.toggle(this.station, this.hi);
    if (active) this.player.triggerAction('tape', 0.9);
    return { ok: true, active, hi: this.hi };
  }

  setInstrumentHeight(hi) { this.hi = hi; if (this.station) this._updateInstrumentPose(); }

  _resolveMiraTarget() {
    if (this.mission?.mode === 'taqueometria' && this.mission.lighthouse) {
      return { pos: { ...this.mission.lighthouse.miraPos }, snappedTo: 'base do Farol' };
    }
    let tx = this.player.x + Math.sin(this.player.facingYaw) * 0.9;
    let tz = this.player.z + Math.cos(this.player.facingYaw) * 0.9;
    let ty = this.scenario.getGroundY(tx, tz);
    if (ty < 0.45) { tx = this.player.x; tz = this.player.z; ty = this.player.y; }
    let snappedTo = null;
    if (this.mission?.stakes) {
      const { a, b } = this.mission.stakes;
      const cA = Number(this.mission.cotaA ?? 100).toFixed(2).replace('.', ',');
      if (Math.hypot(this.player.x - a.x, this.player.z - a.z) < 2.1) { tx = a.x; ty = a.y; tz = a.z; snappedTo = `Estaca A (${cA} m)`; }
      else if (Math.hypot(this.player.x - b.x, this.player.z - b.z) < 2.1) { tx = b.x; ty = b.y; tz = b.z; snappedTo = 'Estaca B'; }
    }
    return { pos: { x: tx, y: ty, z: tz }, snappedTo };
  }

  isMiraHeldByIntern() { return this.intern.state === 'holding_mira'; }

  commandInternHoldMira() {
    const { pos, snappedTo } = this._resolveMiraTarget();
    this.intern.commandHoldMira(pos, snappedTo, this.station, this.mira);
    return snappedTo;
  }
  commandInternLevel(isAlreadyLeveled) { return this.intern.commandLevelTripod(this.station, isAlreadyLeveled, this.mira); }
  shoutAtIntern() { return this.intern.shoutAtIntern(this.mira, this.station); }

  isNearTripod() {
    return Boolean(this.station) && Math.hypot(this.player.x - this.station.x, this.player.z - this.station.z) <= 3.1;
  }

  _updateInstrumentPose() {
    const { x, y, z } = this.station;
    this.theo.group.position.set(x, y, z); this.theo.group.rotation.y = 0;
    this.theo.updatePose(this.hi); this.levelHead.position.y = this.hi;
  }

  initOcularAim() {
    if (!this.station) return;
    const mp = this.isMiraHeldByIntern()
      ? this.mira.getPosition()
      : (this.mission?.initialMira || { x: 0, y: this.scenario.buildingBaseY, z: 0 });
    const dx = mp.x - this.station.x, dz = mp.z - this.station.z;
    const exactHz = ((Math.atan2(dx, -dz) * 180) / Math.PI + 360) % 360;
    this.hzDeg = (exactHz + (Math.random() - 0.5) * 6 + 360) % 360;
    if (this.equipment === 'level') {
      this.zenithDeg = 90;
    } else {
      const dh = Math.max(1, Math.hypot(dx, dz));
      const exactZ = 90 - (Math.atan2(mp.y + 1.8 - (this.station.y + this.hi), dh) * 180) / Math.PI;
      this.zenithDeg = Math.max(20, Math.min(160, exactZ + (Math.random() - 0.5) * 3));
    }
    this.zoom = 2.5;
    this._applyOcularCamera(); this._emitOcular();
  }

  nudgeOcular(dHz, dZ) {
    this.hzDeg = (this.hzDeg + dHz + 360) % 360;
    this.zenithDeg = this.equipment === 'level' ? 90 : Math.max(20, Math.min(160, this.zenithDeg + dZ));
    if (this.mode === 'ocular') { this._applyOcularCamera(); this._emitOcular(); }
  }

  setOcularZoom(zoom) {
    this.zoom = Math.max(1, Math.min(this.maxZoom, zoom));
    if (this.mode === 'ocular') { this._applyOcularCamera(); this._emitOcular(); }
  }

  _applyOcularCamera() {
    if (!this.station) return;
    const eyeY = this.station.y + this.hi;
    this.camera.fov = 34 / this.zoom;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(this.station.x, eyeY, this.station.z);
    const zRad = (this.zenithDeg * Math.PI) / 180, azRad = (this.hzDeg * Math.PI) / 180;
    this.theo.setAim(azRad, zRad); this.levelHead.setAim(azRad);
    this.camera.lookAt(
      this.station.x + Math.sin(zRad) * Math.sin(azRad) * 40,
      eyeY + Math.cos(zRad) * 40,
      this.station.z - Math.sin(zRad) * Math.cos(azRad) * 40
    );
  }

  _emitOcular() {
    const fovRad = ((34 / this.zoom) * Math.PI) / 180;
    const stadiaHalfPct = (50 * STADIA_HALF_TAN) / Math.tan(fovRad * 0.5);
    this.callbacks.onOcularChange(this.hzDeg, this.zenithDeg, this.zoom, stadiaHalfPct);
  }

  getDiagnosticTruth() {
    const mp = this.mira.getPosition(), st = this.station;
    const dh = st ? Math.hypot(mp.x - st.x, mp.z - st.z) : 0;
    const zRad = st ? Math.PI / 2 - Math.atan2(mp.y + 1.8 - (st.y + this.hi), Math.max(0.5, dh)) : Math.PI / 2;
    return { mission: this.mission, station: st, hi: this.hi, dhToMira: dh, zMiraDeg: (zRad * 180) / Math.PI };
  }

  setCameraPrefs({ sensitivity, pointerLock } = {}) {
    if (Number.isFinite(sensitivity)) this.camSensitivity = Math.max(0.5, Math.min(2.0, sensitivity));
    if (typeof pointerLock === 'boolean') this.pointerLockEnabled = pointerLock;
  }

  requestPointerLock() {
    if (!this.pointerLockEnabled || !this.active || this.mode === 'level') return;
    const dom = this.renderer?.domElement;
    if (dom && document.pointerLockElement !== dom) dom.requestPointerLock?.();
  }

  releasePointerLock() {
    if (document.pointerLockElement) { this._suppressLockEsc = true; document.exitPointerLock?.(); }
  }

  _emitProximity(force = false) {
    const near = this.isNearTripod();
    if (force || near !== this._lastNear) {
      this._lastNear = near; if (!near) this.vTape.hide();
      this.callbacks.onProximityChange(near);
    }
  }

  resize() {
    const w = this.mountEl.clientWidth, h = this.mountEl.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.mode === 'ocular') this._emitOcular();
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const now = performance.now(), dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.active) return;
    if (this.station) { this.theo.updateAim(dt); this.levelHead.updateAim(dt); }
    if (this.sketchCtrl?.isActive()) { this.sketchCtrl.update(dt); this.renderer.render(this.scene, this.camera); return; }
    if (this.mode === 'walk') {
      const circles = this.obstacles.map((o) => ({ x: o.x, z: o.z, r: o.r }));
      if (this.station) circles.push({ x: this.station.x, z: this.station.z, r: 0.45 });
      this.player.update(dt, this.keys, this.camYaw, this.camera.position, { boxes: this.staticBoxes, circles }, (x, z) => this.scenario.getGroundHeight(x, z));
      this._emitProximity(false);
      const placement = !this.station ? resolveTripodPlacement(this.player, this._getZoneScenario(), this.obstacles) : null;
      updatePlacementRing(this.hoverRing, placement, !this.station && this.player.isGrounded, now / 1000);

      const horiz = Math.cos(this.camPitch) * this.camDist;
      const camX = this.player.x + Math.sin(this.camYaw) * horiz, camZ = this.player.z + Math.cos(this.camYaw) * horiz;
      const groundAtCam = Math.max(0.2, this.scenario.getGroundY(camX, camZ));
      const rawCamY = this.player.y + 1.85 + Math.sin(this.camPitch) * this.camDist;
      const alpha = Math.min(1, dt * 10);
      this.camPos.lerp(new THREE.Vector3(camX, Math.max(groundAtCam + 0.65, rawCamY), camZ), alpha);
      this.camLook.lerp(new THREE.Vector3(this.player.x, this.player.y + 1.65 + Math.max(0, -this.camPitch) * 14, this.player.z), alpha);
      this.camera.position.copy(this.camPos); this.camera.lookAt(this.camLook);
    } else if (this.mode === 'ocular' && this.keys.size > 0) {
      const spd = (this.shiftDown ? 3.5 : 16) / this.zoom;
      let dHz = 0, dZ = 0;
      if (this.equipment !== 'level') {
        if (this.keys.has('arrowup') || this.keys.has('w')) dZ -= spd * dt;
        if (this.keys.has('arrowdown') || this.keys.has('s')) dZ += spd * dt;
      }
      if (this.keys.has('arrowleft') || this.keys.has('a')) dHz -= spd * dt;
      if (this.keys.has('arrowright') || this.keys.has('d')) dHz += spd * dt;
      if (dHz || dZ) this.nudgeOcular(dHz, dZ);
    }

    this.intern.update(dt, {
      mode: this.mode, scenario: this.scenario, obstacles: this.obstacles,
      player: this.player, station: this.station, hi: this.hi, mira: this.mira,
    });
    const bPos = this.intern.getBubbleScreenPos(this.camera, this.mountEl.clientWidth, this.mountEl.clientHeight);
    this.callbacks.onInternBubble?.(bPos, this.intern.bubbleText, this.mode === 'ocular');

    this.vTape.update(dt, this.station, this.hi);
    if (this.envUpdate) this.envUpdate(now / 1000);
    this.renderer.render(this.scene, this.camera);
  }
}
