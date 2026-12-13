import * as THREE from 'three';
import { createPixelTexturePack } from './pixelTextures.js';
import { buildEnvironmentLayers, buildThemedBuilding, disposeGroup } from './scene25dProps.js';

/**
 * Scene25D — Cena Three.js 2.5D (HD-2D) com suporte a troca instantânea de biomas
 * (Campus, Farol, Cânion e Ruínas), auto-enquadramento suave e raycasting em Z = 0.
 */

export class Scene25D {
  constructor(mountEl, initialBiome, callbacks) {
    this.mountEl = mountEl;
    this.biome = initialBiome;
    this.callbacks = callbacks;

    this.state = null;
    this.metrics = null;
    this.dragMode = null;
    this._initializedCam = false;
    this._lastBuiltH = null;
    this._lastBuiltBiomeId = null;

    this.camCurrent = { x: -8, y: 12, z: 68, tx: -8, ty: 10 };
    this.camTarget = { x: -8, y: 12, z: 68, tx: -8, ty: 10 };
    this.clockStart = performance.now();

    this._initScene();
    this.envGroup = new THREE.Group();
    this.buildingGroup = new THREE.Group();
    this.scene.add(this.envGroup, this.buildingGroup);

    this.textures = createPixelTexturePack(this.biome);
    this._applyBiomeEnvironment();
    this._initTheodoliteAndSurveyor();
    this._bindEvents();

    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.mountEl);
    this.resize();
    this._animate();
  }

  getBuildingWidth(H) {
    return Math.max(9, Math.min(12, Math.round((7.5 + H * 0.1) / 3) * 3));
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.biome.skyHex);
    this.scene.fog = new THREE.Fog(this.biome.fogHex, 68, 195);

    const w = this.mountEl.clientWidth || 800;
    const h = this.mountEl.clientHeight || 420;
    this.width = w;
    this.height = h;

    this.camera = new THREE.PerspectiveCamera(30, w / h, 1, 320);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.mountEl.appendChild(this.renderer.domElement);

    this.hemiLight = new THREE.HemisphereLight(this.biome.hemiSky, this.biome.hemiGround, 0.96);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(this.biome.sunHex, this.biome.sunIntensity);
    this.sunLight.position.set(-48, 72, 52);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 220;
    this.sunLight.shadow.camera.left = -95;
    this.sunLight.shadow.camera.right = 45;
    this.sunLight.shadow.camera.top = 75;
    this.sunLight.shadow.camera.bottom = -15;
    this.sunLight.shadow.bias = -0.0005;
    this.scene.add(this.sunLight);

    const rim = new THREE.DirectionalLight(0x93c5fd, 0.4);
    rim.position.set(55, 30, -40);
    this.scene.add(rim);

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
    this.measurePlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  }

  _applyBiomeEnvironment() {
    this.scene.background.setHex(this.biome.skyHex);
    this.scene.fog.color.setHex(this.biome.fogHex);
    this.hemiLight.color.setHex(this.biome.hemiSky);
    this.hemiLight.groundColor.setHex(this.biome.hemiGround);
    this.sunLight.color.setHex(this.biome.sunHex);
    this.sunLight.intensity = this.biome.sunIntensity;

    const env = buildEnvironmentLayers(this.envGroup, this.biome, this.textures);
    this.sidewalkMesh = env.sidewalkMesh;
    this.clouds = env.clouds;
    this.critters = env.critters;
    this.bobbing = env.bobbing;
    this.fg = env.fg;
  }

  setBiome(nextBiome) {
    if (!nextBiome || nextBiome.id === this.biome.id) return;
    this.biome = nextBiome;

    // Libera texturas anteriores antes de gerar o novo pacote do bioma
    Object.values(this.textures).forEach((tex) => { if (tex && tex.dispose) tex.dispose(); });
    this.textures = createPixelTexturePack(this.biome);

    this._applyBiomeEnvironment();
    if (this.surveyorSprite) {
      this.surveyorSprite.material.map = this.textures.surveyor;
      this.surveyorSprite.material.needsUpdate = true;
    }

    this._lastBuiltBiomeId = null;
    if (this.state && this.metrics) {
      this._updateWorldGeometry(this.state);
    }
  }

  _initTheodoliteAndSurveyor() {
    const survMat = new THREE.SpriteMaterial({ map: this.textures.surveyor, transparent: true, alphaTest: 0.1 });
    this.surveyorSprite = new THREE.Sprite(survMat);
    this.surveyorSprite.scale.set(1.38, 1.84, 1);
    this.scene.add(this.surveyorSprite);

    this.theodoliteGroup = new THREE.Group();
    this.scene.add(this.theodoliteGroup);

    const legMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.72 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.65 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.42, metalness: 0.25 });

    this.tripodLegs = [];
    for (let i = 0; i < 3; i++) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.11, 1, 0.11), legMat);
      leg.castShadow = true;
      this.tripodLegs.push(leg);
      this.theodoliteGroup.add(leg);
    }

    this.tribrach = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.18, 0.56), darkMat);
    this.alidade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.34, 0.36), brassMat);
    this.theodoliteGroup.add(this.tribrach, this.alidade);

    this.telescopePivot = new THREE.Group();
    const barrel = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.22, 0.22), brassMat);
    barrel.position.set(0.14, 0, 0);
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.2, 0.2), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
    lens.position.set(0.68, 0, 0);
    const eye = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.15, 0.15), darkMat);
    eye.position.set(-0.44, 0, 0);
    this.telescopePivot.add(barrel, lens, eye);
    this.theodoliteGroup.add(this.telescopePivot);
  }

  _updateWorldGeometry(state) {
    const bldW = this.getBuildingWidth(state.H);

    // Reconstrói o prédio temático quando H ou o bioma mudam
    if (this._lastBuiltH !== state.H || this._lastBuiltBiomeId !== this.biome.id) {
      buildThemedBuilding(this.buildingGroup, this.biome, this.textures, state.H, bldW);
      this._lastBuiltH = state.H;
      this._lastBuiltBiomeId = this.biome.id;
    }

    this.sidewalkMesh.scale.set((bldW + 5) / 18, 1, 1);
    this.sidewalkMesh.position.set(bldW / 2, 0.125, 0);

    const tx = -state.D;
    const hi = state.hi;
    this.surveyorSprite.position.set(tx - 1.05, 0.92, 0.35);

    this.theodoliteGroup.position.set(tx, 0, 0);
    const legH = Math.max(0.5, hi - 0.18);
    [[-0.45, -0.35, 0.25, -0.18], [0.45, -0.35, -0.25, -0.18], [0, 0.52, 0, 0.28]].forEach(([ox, oz, rz, rx], i) => {
      const leg = this.tripodLegs[i];
      leg.scale.set(1, legH * 1.08, 1);
      leg.position.set(ox * 0.5, legH / 2, oz * 0.5);
      leg.rotation.set(rx, 0, rz);
    });

    this.tribrach.position.set(0, hi - 0.18, 0);
    this.alidade.position.set(0, hi - 0.02, 0);
    this.telescopePivot.position.set(0, hi, 0);
    this.telescopePivot.rotation.z = (state.alphaDeg * Math.PI) / 180;

    this.fg.leftBush.position.x = tx - 10;
    this.fg.leftRock.position.x = tx - 14;
    this.fg.rightBush.position.x = bldW + 6;
    this.fg.rightRock.position.x = bldW + 10;
  }

  _computeAutoCamera(state, metrics, snap = false) {
    const bldW = this.getBuildingWidth(state.H);
    const leftX = -state.D - 4.2;
    const rightX = bldW + 5.8;
    const spanW = rightX - leftX;

    const visAimH = Math.min(Math.max(state.H + 8, state.H * 1.25), metrics.hTotal);
    const maxY = Math.max(6, state.H, visAimH) + 2.4;
    const spanH = maxY + 3.6;

    const aspect = this.width / Math.max(1, this.height);
    const tanHalfV = Math.tan((this.camera.fov * Math.PI) / 360);
    const distV = (spanH / 0.72) / (2 * tanHalfV);
    const distH = (spanW / 0.74) / (2 * tanHalfV * aspect);
    const camZ = Math.max(22, Math.min(185, Math.max(distV, distH)));

    const centerX = (leftX + rightX) / 2 - spanW * 0.03;
    const centerY = maxY * 0.46;

    this.camTarget = {
      x: centerX,
      y: centerY + Math.min(3.2, camZ * 0.035),
      z: camZ,
      tx: centerX,
      ty: centerY,
    };

    if (snap || !this._initializedCam) {
      Object.assign(this.camCurrent, this.camTarget);
      this._applyCamera();
      this._initializedCam = true;
    }
  }

  _applyCamera() {
    this.camera.position.set(this.camCurrent.x, this.camCurrent.y, this.camCurrent.z);
    this.camera.lookAt(this.camCurrent.tx, this.camCurrent.ty, 0);
    this.camera.updateMatrixWorld();
  }

  project(wx, wy, wz = 0) {
    const v = new THREE.Vector3(wx, wy, wz).project(this.camera);
    return {
      x: (v.x * 0.5 + 0.5) * this.width,
      y: (-v.y * 0.5 + 0.5) * this.height,
    };
  }

  _raycastZ0(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hit = new THREE.Vector3();
    return this.raycaster.ray.intersectPlane(this.measurePlane, hit) ? hit : null;
  }

  _hitTestHandle(clientX, clientY) {
    if (!this.state || !this.metrics) return null;
    const rect = this.renderer.domElement.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;

    const bldW = this.getBuildingWidth(this.state.H);
    const target = this.project(0, this.metrics.hTotal, 0);
    const roofL = this.project(0, this.state.H, 0);
    const roofR = this.project(bldW, this.state.H, 0);
    const inst = this.project(-this.state.D, this.state.hi, 0);
    const base = this.project(-this.state.D, 0, 0);

    if (Math.hypot(px - target.x, py - target.y) <= 18) return 'angle';
    if (px >= roofL.x - 8 && px <= roofR.x + 10 && Math.abs(py - roofL.y) <= 16) return 'height';
    if (Math.abs(px - inst.x) <= 26 && py >= inst.y - 26 && py <= base.y + 18) return 'dist';
    return null;
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      const hit = this._hitTestHandle(e.clientX, e.clientY);
      if (!hit) return;
      this.dragMode = hit;
      dom.setPointerCapture(e.pointerId);
      dom.style.cursor = hit === 'dist' ? 'ew-resize' : hit === 'height' ? 'ns-resize' : 'grabbing';
    });

    dom.addEventListener('pointermove', (e) => {
      if (!this.dragMode) {
        const hit = this._hitTestHandle(e.clientX, e.clientY);
        dom.style.cursor = hit === 'dist' ? 'ew-resize' : hit === 'height' ? 'ns-resize' : hit === 'angle' ? 'grab' : 'default';
        return;
      }
      const pt = this._raycastZ0(e.clientX, e.clientY);
      if (!pt) return;

      if (this.dragMode === 'dist') {
        this.callbacks.onChangeDist(Math.max(5, Math.min(80, Math.round(-pt.x * 2) / 2)));
      } else if (this.dragMode === 'height') {
        this.callbacks.onChangeHeight(Math.max(4, Math.min(60, Math.round(pt.y * 2) / 2)));
      } else if (this.dragMode === 'angle') {
        const dx = Math.max(0.5, pt.x + this.state.D);
        const dy = Math.max(0, pt.y - this.state.hi);
        this.callbacks.onChangeAngle(Math.round(Math.max(0, Math.min(82, (Math.atan2(dy, dx) * 180) / Math.PI)) * 10) / 10);
      }
    });

    const stop = (e) => {
      if (!this.dragMode) return;
      this.dragMode = null;
      dom.style.cursor = 'default';
      if (dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
      if (this.state && this.metrics) this._computeAutoCamera(this.state, this.metrics, false);
    };
    dom.addEventListener('pointerup', stop);
    dom.addEventListener('pointercancel', stop);
  }

  update(state, metrics) {
    this.state = state;
    this.metrics = metrics;
    this._updateWorldGeometry(state);
    if (!this.dragMode) this._computeAutoCamera(state, metrics, !this._initializedCam);
  }

  resize() {
    const w = this.mountEl.clientWidth;
    const h = this.mountEl.clientHeight;
    if (w === 0 || h === 0) return;
    this.width = w;
    this.height = h;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
    if (this.state && this.metrics) this._computeAutoCamera(this.state, this.metrics, true);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const tSec = (performance.now() - this.clockStart) / 1000;

    for (const c of this.clouds) {
      c.sp.position.x += c.spd * 0.016;
      if (c.sp.position.x > 85) c.sp.position.x = -95;
    }
    for (const b of this.critters) {
      b.sp.position.x += b.spd * 0.016;
      b.sp.position.y = b.baseY + Math.sin(tSec * 2.2 + b.phase) * 0.6;
      if (b.sp.position.x > 60) b.sp.position.x = -75;
    }
    for (const item of this.bobbing) {
      item.sp.position.y = item.baseY + Math.sin(tSec * 1.9 + item.phase) * 0.22;
    }

    if (!this.dragMode) {
      const k = 0.12;
      this.camCurrent.x += (this.camTarget.x - this.camCurrent.x) * k;
      this.camCurrent.y += (this.camTarget.y - this.camCurrent.y) * k;
      this.camCurrent.z += (this.camTarget.z - this.camCurrent.z) * k;
      this.camCurrent.tx += (this.camTarget.tx - this.camCurrent.tx) * k;
      this.camCurrent.ty += (this.camTarget.ty - this.camCurrent.ty) * k;
      this._applyCamera();
    }

    this.renderer.render(this.scene, this.camera);
    if (this.callbacks.onFrame && this.state && this.metrics) {
      this.callbacks.onFrame(this);
    }
  }
}
