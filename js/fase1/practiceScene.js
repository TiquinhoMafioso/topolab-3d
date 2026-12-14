import * as THREE from 'three';
import { getBiome } from './biomes.js';
import { createPixelTexturePack } from './pixelTextures.js';
import { buildSkyDome } from './scene25dProps.js';
import { buildThemedBuilding } from './buildingBuilder3d.js';
import {
  buildPracticeCourtyard,
  buildPracticeTheodolite,
  buildPracticeMarkersAndTapes,
} from './practiceProps.js';
import { PracticePlayer } from './practicePlayer.js';
import { hasItem } from '../company.js';

/**
 * PracticeScene — Cena 3D em 3ª pessoa para o Modo Prática de Campo (Fase 01).
 * Personagem caminhando livremente pelo pátio com câmera orbital suave, instalação livre
 * do tripé (sem avisos de árvores), trena física acompanhando o jogador e Visão da Ocular.
 */

export class PracticeScene {
  constructor(mountEl, callbacks) {
    this.mountEl = mountEl;
    this.callbacks = callbacks;

    this.active = false;
    this.mode = 'walk';
    this.targetH = 24;
    this.station = null;
    this.hi = 1.5;
    this.tapeMode = 'none';
    this.camYaw = -Math.PI / 2;
    this.camPitch = 0.34;
    this.camDist = 9.8;
    this.camPos = new THREE.Vector3(-44, 5, 2);
    this.camLook = new THREE.Vector3(-34, 1.5, 2);
    this.dragState = null;
    this.hzDeg = 90;
    this.zenithDeg = 88;
    this.zoom = 1.5;
    this.maxZoom = hasItem('ocular_8x') ? 8 : 5;
    this.keys = new Set();
    this.shiftDown = false;
    this.lastTime = performance.now();
    this._lastNear = false;

    this.obstacles = [
      { x: -19, z: 5.5, r: 0.72, kind: 'tree' },
      { x: -33, z: -6.5, r: 0.72, kind: 'tree' },
    ];
    this.staticBoxes = [
      { minX: 0, maxX: 12.2, minZ: -4.2, maxZ: 4.2 }, // Prédio (faces exatas em x = 0 e z = ±4.2)
      { minX: -15.3, maxX: -12.7, minZ: -8.3, maxZ: -6.7 }, // Banco
    ];

    this.biome = getBiome('campus');
    this.textures = createPixelTexturePack(this.biome);
    Object.values(this.textures).forEach((t) => {
      if (t && t.isTexture) {
        t.magFilter = THREE.NearestFilter;
        t.minFilter = THREE.NearestFilter;
        t.generateMipmaps = false;
      }
    });

    this._initThree();
    const env = buildPracticeCourtyard(this.scene, this.textures, this.obstacles);
    this.buildingGroup = env.buildingGroup;
    this.billboards = env.billboards;
    this.theo = buildPracticeTheodolite(this.scene);
    Object.assign(this, buildPracticeMarkersAndTapes(this.scene));
    this.player = new PracticePlayer(this.scene);
    this._bindPointerEvents();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.mountEl);
    window.addEventListener('topolab:company-change', () => { this.maxZoom = hasItem('ocular_8x') ? 8 : 5; });
    this.resize();
    this._animate();
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.biome.fogHex);
    this.scene.fog = new THREE.Fog(this.biome.fogHex, 80, 220);

    const w = this.mountEl.clientWidth || 800;
    const h = this.mountEl.clientHeight || 500;
    this.camera = new THREE.PerspectiveCamera(48, w / h, 0.25, 300);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.mountEl.appendChild(this.renderer.domElement);

    this.scene.add(new THREE.HemisphereLight(0xbbe1ff, 0x7c6750, 0.96));
    const sun = new THREE.DirectionalLight(0xfff5e0, 1.55);
    sun.position.set(-45, 72, 48);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { near: 10, far: 200, left: -75, right: 35, top: 65, bottom: -30 });
    this.scene.add(sun, buildSkyDome(this.biome));
  }

  setupExercise(targetH) {
    this.targetH = targetH;
    this.station = null;
    this.hi = 1.5;
    this.tapeMode = 'none';
    this.mode = 'walk';
    this.theo.group.visible = false;
    this.tapeHiMesh.visible = this.tapeDMesh.visible = false;
    this.hoverRing.visible = this.previewSight.visible = false;
    this.keys.clear();
    this.player.reset(-36, 2);
    this.player.setVisible(true);
    this.camYaw = -Math.PI / 2;
    this.camPitch = 0.34;
    this.camPos.set(-45.5, 5.2, 2);
    this.camLook.set(-36, 1.5, 2);
    buildThemedBuilding(this.buildingGroup, this.biome, this.textures, targetH, 12, { showRoofMarker: false });
    this.camera.fov = 48;
    this.camera.updateProjectionMatrix();
    this._emitProximity(true);
  }

  setActive(isActive) {
    this.active = isActive;
    if (!isActive) this.keys.clear();
    else this.resize();
  }

  setMode(mode) {
    this.mode = mode;
    this.keys.clear();
    if (mode === 'ocular' && this.station) {
      this.player.setVisible(false);
      this.theo.group.visible = false;
      this.tapeHiMesh.visible = this.tapeDMesh.visible = false;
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
      this.camera.position.set(this.station.x - 4.2, 2.7, this.station.z + 4.2);
      this.camera.lookAt(this.station.x, this.hi * 0.85, this.station.z);
    }
  }

  installTripodAtPlayer() {
    const x = this.player.x;
    const z = this.player.z;
    if (x > -1.4 || x < -58 || Math.abs(z) > 15.8) {
      return { ok: false, reason: 'Aproxime-se um pouco mais para dentro do pátio para abrir o tripé.' };
    }
    this.station = { x, z };
    this.hi = Math.round((1.35 + Math.random() * 0.27) * 100) / 100;
    this._updateTheodolitePose();
    this.theo.group.visible = true;

    // Afasta levemente o jogador do centro do tripé para não ficar sobreposto
    this.player.x = Math.max(-58.2, x - 1.15);
    this.player.group.position.set(this.player.x, 0, this.player.z);
    this._emitProximity(true);
    return { ok: true, D: Math.hypot(x, z) };
  }

  pickupTripod() {
    this.station = null;
    this.theo.group.visible = false;
    this.setTapeMode('none');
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
    if (this.tapeMode === 'none') this.callbacks.onTapeReading(null);
    else this._updateTapes();
  }

  isNearTripod() {
    return Boolean(this.station) && Math.hypot(this.player.x - this.station.x, this.player.z - this.station.z) <= 3.1;
  }

  getStationDistance() {
    return this.station ? Math.hypot(this.station.x, this.station.z) : 0;
  }

  _updateTheodolitePose() {
    const { x, z } = this.station;
    const hi = this.hi;
    this.theo.group.position.set(x, 0, z);
    const legH = Math.max(0.5, hi - 0.18);
    [[-0.42, -0.32, 0.24, -0.18], [0.42, -0.32, -0.24, -0.18], [0, 0.48, 0, 0.26]].forEach(([ox, oz, rz, rx], i) => {
      const leg = this.theo.tripodLegs[i];
      leg.scale.set(1, legH * 1.08, 1);
      leg.position.set(ox * 0.5, legH / 2, oz * 0.5);
      leg.rotation.set(rx, 0, rz);
    });
    this.theo.tribrach.position.set(0, hi - 0.18, 0);
    this.theo.head.position.set(0, hi, 0);
    this.theo.barrel.position.set(0.12, hi, 0);
    this.theo.group.rotation.y = Math.atan2(-z, -x);
  }

  _updateTapes() {
    if (!this.station || this.mode !== 'walk') return;
    if (this.tapeMode === 'hi') {
      this.tapeHiMesh.scale.set(1, this.hi, 1);
      this.tapeHiMesh.position.set(this.station.x + 0.34, this.hi / 2, this.station.z + 0.2);
      this.tapeHiMesh.visible = true;
      this.callbacks.onTapeReading({ mode: 'hi', value: this.hi, snapped: false });
      return;
    }

    if (this.tapeMode === 'D') {
      const tip = this.player.getTapeAnchor2D();
      // Contato natural com as paredes da fachada/laterais ao encostar no prédio
      let ex = tip.x;
      let ez = tip.z;
      if (ex > -0.32 && ex < 0.45 && Math.abs(ez) <= 4.35) ex = 0;
      else if (ex >= 0 && ex <= 12.2 && Math.abs(Math.abs(ez) - 4.2) < 0.32) ez = Math.sign(ez) * 4.2;

      const dx = ex - this.station.x;
      const dz = ez - this.station.z;
      const len = Math.max(0.05, Math.hypot(dx, dz));
      const ang = Math.atan2(dz, dx);

      this.tapeDMesh.scale.set(len, 1, 1);
      this.tapeDMesh.rotation.y = -ang;
      this.tapeDMesh.position.set(this.station.x + dx / 2, 0.14, this.station.z + dz / 2);
      this.tapeDMesh.visible = true;
      this.callbacks.onTapeReading({ mode: 'D', value: len });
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
    this.zenithDeg = Math.max(5, Math.min(130, this.zenithDeg + dZ));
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
    this.camera.fov = 34 / this.zoom;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(this.station.x, this.hi, this.station.z);

    const zRad = (this.zenithDeg * Math.PI) / 180;
    const azRad = (this.hzDeg * Math.PI) / 180;
    this.camera.lookAt(
      this.station.x + Math.sin(zRad) * Math.sin(azRad) * 40,
      this.hi + Math.cos(zRad) * 40,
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
        this.camPitch = Math.max(0.14, Math.min(0.82, this.dragState.pitch + dy * 0.004));
      } else if (this.mode === 'ocular') {
        const sens = 0.085 / this.zoom;
        this.hzDeg = (this.dragState.hz - dx * sens + 360) % 360;
        this.zenithDeg = Math.max(5, Math.min(130, this.dragState.z - dy * sens));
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
      if (!this.active || this.mode !== 'ocular') return;
      e.preventDefault();
      this.setOcularZoom(this.zoom + (e.deltaY < 0 ? 0.3 : -0.3));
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
      this.player.update(dt, this.keys, this.camYaw, this.camera.position, { boxes: this.staticBoxes, circles });
      this._emitProximity(false);
      if (this.tapeMode !== 'none') this._updateTapes();

      // Câmera em 3ª pessoa suave atrás/acima do personagem
      const horiz = Math.cos(this.camPitch) * this.camDist;
      const desiredPos = new THREE.Vector3(
        this.player.x + Math.sin(this.camYaw) * horiz,
        Math.max(1.8, 1.8 + Math.sin(this.camPitch) * this.camDist),
        this.player.z + Math.cos(this.camYaw) * horiz
      );
      const desiredLook = new THREE.Vector3(this.player.x, 1.65, this.player.z);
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

    // Billboarding cilíndrico nos sprites orgânicos HD-2D (árvores e arbustos)
    const cx = this.camera.position.x;
    const cz = this.camera.position.z;
    for (const sp of this.billboards) {
      sp.rotation.y = Math.atan2(cx - sp.position.x, cz - sp.position.z);
    }

    this.renderer.render(this.scene, this.camera);
  }
}
