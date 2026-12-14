import * as THREE from 'three';
import { getBiome } from './biomes.js';
import { createPixelTexturePack } from './pixelTextures.js';
import { buildSkyDome } from './scene25dProps.js';
import { buildThemedBuilding } from './buildingBuilder3d.js';
import {
  addMesh,
  buildPracticeCourtyard,
  buildPracticeTheodolite,
  buildPracticeMarkersAndTapes,
} from './practiceProps.js';

/**
 * PracticeScene — Cena 3D em Three.js para o Modo Prática de Campo (Fase 01).
 * Gerencia o pátio com prédio alvo oculto (12..45 m), validação de visada com obstáculos,
 * trenas animadas (hᵢ e D) e alternância entre visão externa e Visão da Ocular livre (Hz / Z / Zoom).
 */

function distPointToSeg2D(px, pz, ax, az, bx, bz) {
  const dx = bx - ax;
  const dz = bz - az;
  const lenSq = dx * dx + dz * dz || 1;
  const t = Math.max(0, Math.min(1, ((px - ax) * dx + (pz - az) * dz) / lenSq));
  return { dist: Math.hypot(px - (ax + t * dx), pz - (az + t * dz)), t };
}

export class PracticeScene {
  constructor(mountEl, callbacks) {
    this.mountEl = mountEl;
    this.callbacks = callbacks;

    this.active = false;
    this.step = 1;
    this.targetH = 24;
    this.station = null;
    this.hi = 1.5;

    this.hzDeg = 90;
    this.zenithDeg = 88;
    this.zoom = 1.5;
    this.ocularDrag = null;

    this.tapeHiProg = 0;
    this.tapeDProg = 0;
    this.tapeHiTarget = 0;
    this.tapeDTarget = 0;

    this.obstacles = [
      { x: -19, z: 5.5, r: 2.7, kind: 'tree' },
      { x: -33, z: -6.5, r: 2.8, kind: 'tree' },
    ];

    this.biome = getBiome('campus');
    this.textures = createPixelTexturePack(this.biome);

    this._initThree();
    this.buildingGroup = buildPracticeCourtyard(this.scene, this.textures, this.obstacles);
    this.theo = buildPracticeTheodolite(this.scene);
    Object.assign(this, buildPracticeMarkersAndTapes(this.scene));
    this._bindEvents();

    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.mountEl);
    this.resize();
    this._animate();
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.biome.fogHex);
    this.scene.fog = new THREE.Fog(this.biome.fogHex, 75, 210);

    const w = this.mountEl.clientWidth || 800;
    const h = this.mountEl.clientHeight || 460;
    this.width = w;
    this.height = h;

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.3, 300);
    this.camera.position.set(-46, 26, 36);
    this.camera.lookAt(-12, 8, 0);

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
    this.scene.add(sun);

    this.scene.add(buildSkyDome(this.biome));
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  }

  setupExercise(targetH) {
    this.targetH = targetH;
    this.station = null;
    this.hi = 1.5;
    this.tapeHiProg = this.tapeHiTarget = 0;
    this.tapeDProg = this.tapeDTarget = 0;
    this.tapeHiMesh.visible = this.tapeDMesh.visible = false;
    this.theo.group.visible = false;

    buildThemedBuilding(this.buildingGroup, this.biome, this.textures, targetH, 12);

    // Marco prismático vermelho exatamente em (0, targetH, 0) na quina frontal da platibanda
    addMesh(
      this.buildingGroup,
      new THREE.OctahedronGeometry(0.38, 0),
      new THREE.MeshBasicMaterial({ color: 0xef4444 }),
      0, targetH, 0
    );
    this.setStep(1);
  }

  setStep(step) {
    this.step = step;
    this.hoverRing.visible = this.previewSight.visible = false;

    if (step === 4 && this.station) {
      this.theo.group.visible = false;
      this.tapeHiMesh.visible = this.tapeDMesh.visible = false;
      this._applyOcularCamera();
      return;
    }

    if (this.station) this.theo.group.visible = true;
    this.camera.fov = 42;
    this.camera.updateProjectionMatrix();
    if (step === 1) {
      this.camera.position.set(-48, 25, 34);
      this.camera.lookAt(-12, 9, 0);
    } else if (this.station) {
      this.camera.position.set(this.station.x - 12, 9.5, this.station.z + 17);
      this.camera.lookAt(this.station.x * 0.45, Math.min(12, this.targetH * 0.35), this.station.z * 0.45);
    }
  }

  setStation(x, z, hi) {
    this.station = { x, z };
    this.hi = hi;
    this._updateTheodolitePose();
    this.theo.group.visible = true;
  }

  setInstrumentHeight(hi) {
    this.hi = hi;
    if (this.station) this._updateTheodolitePose();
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

  triggerTapeHi() { this.tapeHiTarget = 1; }
  triggerTapeD() { this.tapeDTarget = 1; }

  initOcularAim() {
    if (!this.station) return;
    const exactHz = ((Math.atan2(-this.station.x, this.station.z) * 180) / Math.PI + 360) % 360;
    this.hzDeg = (exactHz + (Math.random() - 0.5) * 8 + 360) % 360;
    this.zenithDeg = 86 + Math.random() * 4;
    this.zoom = 1.5;
    this._applyOcularCamera();
    this.callbacks.onOcularChange(this.hzDeg, this.zenithDeg);
  }

  nudgeOcular(dHz, dZ) {
    this.hzDeg = (this.hzDeg + dHz + 360) % 360;
    this.zenithDeg = Math.max(5, Math.min(130, this.zenithDeg + dZ));
    if (this.step === 4) this._applyOcularCamera();
    this.callbacks.onOcularChange(this.hzDeg, this.zenithDeg);
  }

  setOcularZoom(zoom) {
    this.zoom = Math.max(1, Math.min(5, zoom));
    if (this.step === 4) this._applyOcularCamera();
  }

  _applyOcularCamera() {
    if (!this.station) return;
    this.camera.fov = 34 / this.zoom;
    this.camera.updateProjectionMatrix();
    this.camera.position.set(this.station.x, this.hi, this.station.z);

    const zRad = (this.zenithDeg * Math.PI) / 180;
    const azRad = (this.hzDeg * Math.PI) / 180;
    const dx = Math.sin(zRad) * Math.sin(azRad);
    const dy = Math.cos(zRad);
    const dz = -Math.sin(zRad) * Math.cos(azRad);
    this.camera.lookAt(this.station.x + dx * 40, this.hi + dy * 40, this.station.z + dz * 40);
  }

  _validateStationPoint(x, z) {
    if (x > -8 || x < -60 || Math.abs(z) > 16) return { ok: false, reason: null };
    const D = Math.hypot(x, z);
    const elevDeg = (Math.atan2(this.targetH - 1.5, D) * 180) / Math.PI;
    if (elevDeg > 65 || D < 8) {
      return {
        ok: false,
        reason: `Muito colado à fachada (ângulo ≈ ${elevDeg.toFixed(0)}° > 65°)! Afaste-se mais: ângulos fechados ampliam muito o erro da tangente.`,
      };
    }
    for (const obs of this.obstacles) {
      const { dist, t } = distPointToSeg2D(obs.x, obs.z, x, z, 0, 0);
      if (t > 0.04 && t < 0.96 && dist < obs.r) {
        return {
          ok: false,
          reason: 'Linha de visada obstruída pela árvore! Na prática de campo, escolha um local com visada livre até a base e o topo do prédio.',
        };
      }
    }
    return { ok: true, D };
  }

  _raycastGround(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.groundPlane, hit) ? hit : null;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !this.active) return;
      if (this.step === 1) {
        const pt = this._raycastGround(e.clientX, e.clientY);
        if (!pt) return;
        const check = this._validateStationPoint(pt.x, pt.z);
        if (check.ok) this.callbacks.onStationPicked(pt.x, pt.z, check.D);
        else if (check.reason) this.callbacks.onStationInvalid(check.reason);
      } else if (this.step === 4) {
        this.ocularDrag = { x: e.clientX, y: e.clientY, hz: this.hzDeg, z: this.zenithDeg };
        dom.setPointerCapture(e.pointerId);
        dom.style.cursor = 'grabbing';
      }
    });

    dom.addEventListener('pointermove', (e) => {
      if (!this.active) return;
      if (this.step === 1) {
        const pt = this._raycastGround(e.clientX, e.clientY);
        if (!pt || pt.x > -6 || pt.x < -60 || Math.abs(pt.z) > 16) {
          this.hoverRing.visible = this.previewSight.visible = false;
          dom.style.cursor = 'default';
          return;
        }
        const check = this._validateStationPoint(pt.x, pt.z);
        const col = check.ok ? 0x10b981 : 0xef4444;
        this.hoverRing.material.color.setHex(col);
        this.hoverRing.position.set(pt.x, 0.14, pt.z);
        this.hoverRing.visible = true;

        this.previewSight.material.color.setHex(col);
        const pos = this.previewSight.geometry.attributes.position;
        pos.setXYZ(0, pt.x, 1.5, pt.z);
        pos.setXYZ(1, 0, this.targetH, 0);
        pos.needsUpdate = true;
        this.previewSight.computeLineDistances();
        this.previewSight.visible = true;
        dom.style.cursor = check.ok ? 'pointer' : 'not-allowed';
      } else if (this.step === 4 && this.ocularDrag) {
        const sens = 0.085 / this.zoom;
        this.hzDeg = (this.ocularDrag.hz - (e.clientX - this.ocularDrag.x) * sens + 360) % 360;
        this.zenithDeg = Math.max(5, Math.min(130, this.ocularDrag.z - (e.clientY - this.ocularDrag.y) * sens));
        this._applyOcularCamera();
        this.callbacks.onOcularChange(this.hzDeg, this.zenithDeg);
      } else if (this.step === 4) {
        dom.style.cursor = 'grab';
      }
    });

    const stop = (e) => {
      if (!this.ocularDrag) return;
      this.ocularDrag = null;
      dom.style.cursor = 'grab';
      if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
    };
    dom.addEventListener('pointerup', stop);
    dom.addEventListener('pointercancel', stop);
  }

  setActive(isActive) {
    this.active = isActive;
    if (isActive) this.resize();
  }

  resize() {
    const w = this.mountEl.clientWidth;
    const h = this.mountEl.clientHeight;
    if (!w || !h) return;
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    if (!this.active) return;

    if (this.station && this.step === 3) {
      if (this.tapeHiTarget > 0) {
        this.tapeHiProg = Math.min(1, this.tapeHiProg + 0.06);
        const curH = Math.max(0.05, this.hi * this.tapeHiProg);
        this.tapeHiMesh.scale.set(1, curH, 1);
        this.tapeHiMesh.position.set(this.station.x + 0.35, curH / 2, this.station.z + 0.2);
        this.tapeHiMesh.visible = true;
      }
      if (this.tapeDTarget > 0) {
        this.tapeDProg = Math.min(1, this.tapeDProg + 0.05);
        const D = Math.hypot(this.station.x, this.station.z);
        const curD = Math.max(0.1, D * this.tapeDProg);
        const ang = Math.atan2(-this.station.z, -this.station.x);
        this.tapeDMesh.scale.set(curD, 1, 1);
        this.tapeDMesh.rotation.y = -ang;
        this.tapeDMesh.position.set(
          this.station.x + Math.cos(ang) * (curD / 2),
          0.14,
          this.station.z + Math.sin(ang) * (curD / 2)
        );
        this.tapeDMesh.visible = true;
      }
    }
    this.renderer.render(this.scene, this.camera);
  }
}
