import * as THREE from 'three';
import { buildBadNorthTarget } from './islandBiomes.js';
import { buildPracticeTheodolite, buildPracticeMarkersAndTapes, resolveTripodPlacement, updatePlacementRing } from './practiceProps.js';
import { createPracticeScenario, buildScenarioEnvironment } from './practiceTerrains.js';
import { PracticePlayer } from './practicePlayer.js';

/**
 * PracticeScene — Cena 3D em 3ª pessoa para a Prática de Campo da Fase 01 (estilo Bad North).
 * Ilhas em falésias escalonadas com trilhas exclusivas, mar com névoa densa e ondas animadas.
 */

export class PracticeScene {
  constructor(mountEl, callbacks) {
    this.mountEl = mountEl;
    this.callbacks = callbacks;
    Object.assign(this, {
      active: false, mode: 'walk', targetH: 24, station: null, hi: 1.5, tapeMode: 'none',
      camYaw: -Math.PI / 2, camPitch: 0.34, camDist: 9.8, dragState: null,
      hzDeg: 90, zenithDeg: 88, zoom: 1.5, maxZoom: 6, shiftDown: false, _lastNear: false,
    });
    this.camPos = new THREE.Vector3(-44, 5, 2);
    this.camLook = new THREE.Vector3(-34, 1.5, 2);
    this.keys = new Set();
    this.lastTime = performance.now();

    this.scenario = createPracticeScenario('flat', 'chalk');
    this.obstacles = this.scenario.obstacles;
    this.staticBoxes = [{ minX: 0, maxX: 7.7, minZ: -3.7, maxZ: 3.7 }];
    this.envUpdate = null;

    this._initThree();
    this.worldGroup = new THREE.Group();
    this.buildingGroup = new THREE.Group();
    this.scene.add(this.worldGroup, this.buildingGroup);
    this.billboards = [];
    this.theo = buildPracticeTheodolite(this.scene);
    Object.assign(this, buildPracticeMarkersAndTapes(this.scene));
    this.player = new PracticePlayer(this.scene);
    this._bindPointerEvents();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.mountEl);
    this.resize();
    this._animate();
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.scenario.biome.fogHex);
    this.scene.fog = new THREE.Fog(this.scenario.biome.fogHex, 44, 138);

    const w = this.mountEl.clientWidth || 800, h = this.mountEl.clientHeight || 500;
    this.camera = new THREE.PerspectiveCamera(44, w / h, 0.25, 280);
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.04;
    this.mountEl.appendChild(this.renderer.domElement);
    this.scene.add(new THREE.HemisphereLight(0xf2f7f7, 0x8a9999, 1.15));
    const sun = new THREE.DirectionalLight(0xfffaf0, 1.25);
    sun.position.set(-42, 68, 44); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0005;
    Object.assign(sun.shadow.camera, { near: 10, far: 190, left: -70, right: 35, top: 60, bottom: -30 });
    this.scene.add(sun);
  }

  setupScenario(scenario) {
    this.scenario = scenario;
    this.targetH = scenario.targetH;
    this.obstacles = scenario.obstacles;
    this.staticBoxes = [
      { minX: 0, maxX: 7.7, minZ: -3.7, maxZ: 3.7 },
      { minX: 7.7, maxX: 12.1, minZ: -2.5, maxZ: 2.5 },
    ];
    this.station = null;
    this.hi = 1.5;
    this.tapeMode = 'none';
    this.mode = 'walk';
    this.theo.group.visible = false;
    this.tapeHiMesh.visible = this.tapeDMesh.visible = false;
    this.hoverRing.visible = this.previewSight.visible = false;
    this.keys.clear();

    // Atmosfera e névoa do horizonte sincronizadas com o bioma da ilha
    this.scene.background = new THREE.Color(scenario.biome.fogHex);
    this.scene.fog = new THREE.Fog(scenario.biome.fogHex, 44, 138);

    const env = buildScenarioEnvironment(this.worldGroup, null, scenario);
    this.billboards = env.billboards || [];
    this.envUpdate = env.update || null;
    buildBadNorthTarget(this.buildingGroup, scenario.biome, scenario.targetH);
    this.buildingGroup.position.set(0, scenario.buildingBaseY, 0);

    const sx = scenario.spawn.x, sz = scenario.spawn.z, sy = scenario.getGroundY(sx, sz);
    this.player.reset(sx, sz, sy);
    this.player.setVisible(true);
    this.camYaw = -Math.PI / 2; this.camPitch = 0.42; this.camDist = 11.5;
    this.camPos.set(sx - 10.5, sy + 6.5, sz);
    this.camLook.set(sx, sy + 1.6, sz);
    this.camera.fov = 44; this.camera.updateProjectionMatrix();
    this._emitProximity(true);
  }

  setActive(isActive) {
    this.active = isActive;
    if (!isActive) this.keys.clear();
    else this.resize();
  }

  setMode(mode) {
    if (mode === 'ocular' && (!this.station || !this.isStationValid().valid)) return;
    this.mode = mode;
    this.keys.clear();
    if (mode === 'ocular' && this.station) {
      this.player.setVisible(false);
      this.theo.group.visible = false;
      this.hoverRing.visible = this.tapeHiMesh.visible = this.tapeDMesh.visible = false;
      this._applyOcularCamera();
      this.renderer.domElement.style.cursor = 'grab';
      return;
    }

    this.player.setVisible(true);
    this.theo.group.visible = Boolean(this.station);
    this.camera.fov = 48;
    this.camera.updateProjectionMatrix();
    this.renderer.domElement.style.cursor = 'default';
    if (mode === 'level' && this.station) {
      this.camera.position.set(this.station.x - 4.2, this.station.y + 2.7, this.station.z + 4.2);
      this.camera.lookAt(this.station.x, this.station.y + this.hi * 0.85, this.station.z);
    }
  }

  requestJump() { if (this.mode === 'walk') this.player.requestJump(); }
  triggerPlayerAction(name, dur) { this.player.triggerAction(name, dur); }

  isStationValid() {
    if (!this.station) return { valid: false, reason: 'Monte o tripé antes de operar o teodolito.' };
    return this.scenario.isPointInValidStationZone
      ? this.scenario.isPointInValidStationZone(this.station.x, this.station.z, this.station.y)
      : { valid: true, reason: '' };
  }

  installTripodAtPlayer() {
    if (!this.player.isGrounded) return { ok: false, reason: 'Aterrisse no solo antes de montar o tripé.' };
    const place = resolveTripodPlacement(this.player, this.scenario, this.obstacles);
    if (!place.valid) return { ok: false, reason: place.reason };
    const { x, y, z } = place;
    this.station = { x, y, z };
    this.hi = Math.round((1.35 + Math.random() * 0.27) * 100) / 100;
    this._updateTheodolitePose();
    this.theo.group.visible = true;
    this.hoverRing.visible = false;
    if (Math.hypot(this.player.x - x, this.player.z - z) < 0.7) {
      for (const [ox, oz] of [[-1.15, 0], [1.15, 0], [0, 1.15], [0, -1.15]]) {
        if (this.scenario.canStepTo(x, z, x + ox, z + oz)) { this.player.x = x + ox; this.player.z = z + oz; break; }
      }
      this.player.y = this.scenario.getGroundY(this.player.x, this.player.z);
      this.player.group.position.set(this.player.x, this.player.y, this.player.z);
    }
    this.player.facingYaw = Math.atan2(x - this.player.x, z - this.player.z);
    this.player.triggerAction('install', 0.9);
    this._emitProximity(true);
    return { ok: true, D: Math.hypot(x, z) };
  }

  pickupTripod() {
    this.station = null;
    this.theo.group.visible = false;
    this.setTapeMode('none');
    this.player.triggerAction('install', 0.65);
    this._emitProximity(true);
  }

  setInstrumentHeight(hi) {
    this.hi = hi;
    if (this.station) {
      this._updateTheodolitePose();
      if (this.tapeMode === 'hi') this._updateTapes();
    }
  }

  setTapeMode(tapeMode) {
    this.tapeMode = this.station ? tapeMode : 'none';
    this.tapeHiMesh.visible = this.tapeDMesh.visible = false;
    this.player.setHoldingTape(this.tapeMode !== 'none');
    if (this.tapeMode === 'none') this.callbacks.onTapeReading(null);
    else { this.player.triggerAction('tape', 0.52); this._updateTapes(); }
  }

  isNearTripod() {
    return Boolean(this.station) && Math.hypot(this.player.x - this.station.x, this.player.z - this.station.z) <= 3.1;
  }

  getStationDistance() {
    return this.station ? Math.hypot(this.station.x, this.station.z) : 0;
  }

  _updateTheodolitePose() {
    const { x, y, z } = this.station;
    this.theo.group.position.set(x, y, z);
    this.theo.updatePose(this.hi);
    this.theo.group.rotation.y = Math.atan2(-z, -x);
  }

  _updateTapes() {
    if (!this.station || this.mode !== 'walk') return;
    if (this.tapeMode === 'hi') {
      this.tapeHiMesh.scale.set(1, this.hi, 1);
      this.tapeHiMesh.position.set(this.station.x + 0.34, this.station.y + this.hi / 2, this.station.z + 0.2);
      this.tapeHiMesh.visible = true;
      this.callbacks.onTapeReading({ mode: 'hi', value: this.hi, snapped: false });
      return;
    }

    if (this.tapeMode === 'D') {
      const tip = this.player.getTapeAnchor2D();
      let ex = tip.x;
      let ez = tip.z;
      if (ex > -0.35 && ex < 0.45 && Math.abs(ez) <= 3.85) ex = 0;
      else if (ex >= 0 && ex <= 7.8 && Math.abs(Math.abs(ez) - 3.6) < 0.35) ez = Math.sign(ez) * 3.6;

      const dx = ex - this.station.x;
      const dz = ez - this.station.z;
      const horizD = Math.max(0.05, Math.hypot(dx, dz));
      const tipY = this.scenario.getGroundY(ex, ez);
      const dy = tipY - this.station.y;
      const visualLen = Math.hypot(horizD, dy);
      const yaw = Math.atan2(dz, dx);
      const pitch = Math.atan2(dy, horizD);

      this.tapeDMesh.scale.set(visualLen, 1, 1);
      this.tapeDMesh.rotation.set(0, -yaw, pitch, 'YXZ');
      this.tapeDMesh.position.set(this.station.x + dx / 2, this.station.y + dy / 2 + 0.18, this.station.z + dz / 2);
      this.tapeDMesh.visible = true;
      this.callbacks.onTapeReading({ mode: 'D', value: horizD });
    }
  }

  initOcularAim() {
    if (!this.station) return;
    const exactHz = ((Math.atan2(-this.station.x, this.station.z) * 180) / Math.PI + 360) % 360;
    this.hzDeg = (exactHz + (Math.random() - 0.5) * 10 + 360) % 360;
    this.zenithDeg = 86 + Math.random() * 4;
    this.zoom = 1.5;
    this._applyOcularCamera();
    this.callbacks.onOcularChange(this.hzDeg, this.zenithDeg, this.zoom);
  }

  nudgeOcular(dHz, dZ) {
    this.hzDeg = (this.hzDeg + dHz + 360) % 360;
    this.zenithDeg = Math.max(5, Math.min(160, this.zenithDeg + dZ));
    if (this.mode === 'ocular') this._applyOcularCamera();
    this.callbacks.onOcularChange(this.hzDeg, this.zenithDeg, this.zoom);
  }

  setOcularZoom(zoom) {
    this.zoom = Math.max(1, Math.min(this.maxZoom, zoom));
    if (this.mode === 'ocular') this._applyOcularCamera();
    this.callbacks.onOcularChange(this.hzDeg, this.zenithDeg, this.zoom);
  }

  _applyOcularCamera() {
    if (!this.station) return;
    const eyeY = this.station.y + this.hi;
    this.camera.fov = 34 / this.zoom;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(this.station.x, eyeY, this.station.z);

    const zRad = (this.zenithDeg * Math.PI) / 180;
    const azRad = (this.hzDeg * Math.PI) / 180;
    this.camera.lookAt(
      this.station.x + Math.sin(zRad) * Math.sin(azRad) * 40,
      eyeY + Math.cos(zRad) * 40,
      this.station.z - Math.sin(zRad) * Math.cos(azRad) * 40
    );
  }

  _bindPointerEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !this.active || this.mode === 'level') return;
      this.dragState = { x: e.clientX, y: e.clientY, yaw: this.camYaw, pitch: this.camPitch, hz: this.hzDeg, z: this.zenithDeg };
      dom.setPointerCapture(e.pointerId);
      dom.style.cursor = 'grabbing';
    });

    dom.addEventListener('pointermove', (e) => {
      if (!this.active || !this.dragState) return;
      const dx = e.clientX - this.dragState.x;
      const dy = e.clientY - this.dragState.y;
      if (this.mode === 'walk') {
        this.camYaw = this.dragState.yaw - dx * 0.006;
        // Permite olhar livremente PARA CIMA (-0.58) e para baixo (+1.05)
        this.camPitch = Math.max(-0.58, Math.min(1.05, this.dragState.pitch + dy * 0.0045));
      } else if (this.mode === 'ocular') {
        const sens = 0.085 / this.zoom;
        this.hzDeg = (this.dragState.hz - dx * sens + 360) % 360;
        this.zenithDeg = Math.max(5, Math.min(160, this.dragState.z - dy * sens));
        this._applyOcularCamera();
        this.callbacks.onOcularChange(this.hzDeg, this.zenithDeg, this.zoom);
      }
    });

    const stop = (e) => {
      if (!this.dragState) return;
      this.dragState = null;
      dom.style.cursor = this.mode === 'ocular' ? 'grab' : 'default';
      if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
    };
    dom.addEventListener('pointerup', stop);
    dom.addEventListener('pointercancel', stop);

    dom.addEventListener('wheel', (e) => {
      if (!this.active) return;
      if (this.mode === 'ocular') {
        e.preventDefault();
        this.setOcularZoom(this.zoom + (e.deltaY < 0 ? 0.3 : -0.3));
      } else if (this.mode === 'walk') {
        e.preventDefault();
        this.camDist = Math.max(5.0, Math.min(24.0, this.camDist + (e.deltaY > 0 ? 1.1 : -1.1)));
      }
    }, { passive: false });
  }

  _emitProximity(force = false) {
    const near = this.isNearTripod();
    if (force || near !== this._lastNear) {
      this._lastNear = near;
      this.callbacks.onProximityChange(near);
    }
  }

  resize() {
    const w = this.mountEl.clientWidth;
    const h = this.mountEl.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const now = performance.now();
    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    if (!this.active) return;

    if (this.mode === 'walk') {
      const circles = this.obstacles.map((o) => ({ x: o.x, z: o.z, r: o.r }));
      if (this.station) circles.push({ x: this.station.x, z: this.station.z, r: 0.45 });
      this.player.update(
        dt, this.keys, this.camYaw, this.camera.position,
        { boxes: this.staticBoxes, circles },
        (x, z) => this.scenario.getGroundHeight(x, z)
      );
      this._emitProximity(false);
      if (this.tapeMode !== 'none') this._updateTapes();
      const placement = !this.station ? resolveTripodPlacement(this.player, this.scenario, this.obstacles) : null;
      updatePlacementRing(this.hoverRing, placement, !this.station && this.player.isGrounded, now / 1000);

      // Câmera em 3ª pessoa livre (olha para cima sem enterrar no chão e acompanha o relevo)
      const horiz = Math.cos(this.camPitch) * this.camDist;
      const camX = this.player.x + Math.sin(this.camYaw) * horiz;
      const camZ = this.player.z + Math.cos(this.camYaw) * horiz;
      const groundAtCam = Math.max(0.2, this.scenario.getGroundY(camX, camZ));
      const rawCamY = this.player.y + 1.85 + Math.sin(this.camPitch) * this.camDist;
      const desiredPos = new THREE.Vector3(camX, Math.max(groundAtCam + 0.65, rawCamY), camZ);
      const lookUpBoost = Math.max(0, -this.camPitch) * 14;
      const desiredLook = new THREE.Vector3(this.player.x, this.player.y + 1.65 + lookUpBoost, this.player.z);
      const alpha = Math.min(1, dt * 10);
      this.camPos.lerp(desiredPos, alpha);
      this.camLook.lerp(desiredLook, alpha);
      this.camera.position.copy(this.camPos);
      this.camera.lookAt(this.camLook);
    } else if (this.mode === 'ocular' && this.keys.size > 0) {
      const spd = (this.shiftDown ? 4.5 : 18) / this.zoom;
      let dHz = 0;
      let dZ = 0;
      if (this.keys.has('arrowup') || this.keys.has('w')) dZ -= spd * dt;
      if (this.keys.has('arrowdown') || this.keys.has('s')) dZ += spd * dt;
      if (this.keys.has('arrowleft') || this.keys.has('a')) dHz -= spd * dt;
      if (this.keys.has('arrowright') || this.keys.has('d')) dHz += spd * dt;
      if (dHz || dZ) this.nudgeOcular(dHz, dZ);
    }

    if (this.envUpdate) this.envUpdate(now / 1000);
    this.renderer.render(this.scene, this.camera);
  }
}
