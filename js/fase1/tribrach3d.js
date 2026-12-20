import * as THREE from 'three';

/**
 * Tribrach3D — Mini-cena Three.js de um tripé topográfico completo apoiado no solo:
 * - Disco de solo circular com sombra + 3 pernas abertas a 22° com sapatas metálicas no chão;
 * - Pernas telescópicas duplas (laranja/amarelo + haste metálica + trava lateral contrastada);
 * - Base nivelante verde-musgo (#7c9a79), 3 parafusos calantes serrilhados e níveis esférico/tubular;
 * - Órbita 3D livre (azimute 360°, polar 8°..85° e zoom livre) + atalhos suaves [1] / [2].
 */

export const LEG_ANGLES = [
  (150 * Math.PI) / 180, // P1: frente-esquerda
  (30 * Math.PI) / 180,  // P2: frente-direita
  (270 * Math.PI) / 180, // P3: fundo-centro
];
export const LEG_DIRS = LEG_ANGLES.map((a) => ({ x: Math.cos(a), z: Math.sin(a) }));

const HEAD_Y = 3.2;
const LEG_SPLAY_RAD = (22 * Math.PI) / 180;

function putMesh(parent, geom, mat, x, y, z, cast = false, receive = false) {
  const m = new THREE.Mesh(geom, mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function makeTriPlate(radius, height, mat) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 3; i++) {
    const a = LEG_ANGLES[i];
    const aNext = LEG_ANGLES[(i + 1) % 3];
    const x1 = Math.cos(a) * radius;
    const y1 = -Math.sin(a) * radius;
    const aMid = a + (((aNext - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * 0.5;
    if (i === 0) shape.moveTo(x1, y1);
    shape.quadraticCurveTo(Math.cos(aMid) * radius * 0.52, -Math.sin(aMid) * radius * 0.52, Math.cos(aNext) * radius, -Math.sin(aNext) * radius);
  }
  const geom = new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  geom.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(geom, mat);
  m.castShadow = m.receiveShadow = true;
  return m;
}

export class Tribrach3D {
  constructor(mountEl) {
    this.mountEl = mountEl;
    this.interactiveMeshes = [];
    this.defaultYaw = 0.28;
    this.cam = { yaw: 0.28, polar: 0.96, dist: 7.4, ty: 2.0, tz: 0 };
    this.animGoal = null;

    this._initThree();
    this._buildGround();
    this._buildTripodAndTribrach();

    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.mountEl);
    this.resize();
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x243a35);
    const w = this.mountEl.clientWidth || 640;
    const h = this.mountEl.clientHeight || 420;
    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.1, 60);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.16;
    this.mountEl.appendChild(this.renderer.domElement);

    // Iluminação de preenchimento para destacar parafusos pretos, travas e base verde
    this.scene.add(new THREE.HemisphereLight(0xf1f5f9, 0x64748b, 1.38));
    const sun = new THREE.DirectionalLight(0xfff9ec, 1.65);
    sun.position.set(5.5, 10.5, 6.5);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { near: 1, far: 26, left: -4.5, right: 4.5, top: 6, bottom: -4 });
    sun.shadow.bias = -0.001;
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xbae6fd, 0.92);
    fill.position.set(-5.5, 4.2, -4.5);
    const front = new THREE.DirectionalLight(0xffffff, 0.55);
    front.position.set(0, 3.0, 7.0);
    this.scene.add(fill, front);

    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
  }

  _buildGround() {
    putMesh(this.scene, new THREE.CylinderGeometry(3.15, 3.25, 0.14, 36), new THREE.MeshStandardMaterial({ color: 0x3f6d4e, roughness: 0.92 }), 0, -0.08, 0, false, true);
    putMesh(this.scene, new THREE.CylinderGeometry(2.55, 2.58, 0.04, 36), new THREE.MeshStandardMaterial({ color: 0xb8c5d4, roughness: 0.88 }), 0, -0.01, 0, false, true);
    const mark = putMesh(this.scene, new THREE.RingGeometry(0.1, 0.22, 20), new THREE.MeshBasicMaterial({ color: 0xef4444, side: THREE.DoubleSide }), 0, 0.016, 0);
    mark.rotation.x = -Math.PI / 2;
  }

  _tag(mesh, part, idx) {
    mesh.userData = { part, idx };
    this.interactiveMeshes.push(mesh);
    return mesh;
  }

  _buildTripodAndTribrach() {
    this.headTiltGroup = new THREE.Group();
    this.headTiltGroup.position.y = HEAD_Y;
    this.scene.add(this.headTiltGroup);

    const headMat = new THREE.MeshStandardMaterial({ color: 0x3b485b, metalness: 0.45, roughness: 0.42 });
    const legOutMat = new THREE.MeshStandardMaterial({ color: 0xea8c13, metalness: 0.18, roughness: 0.48 });
    const legInMat = new THREE.MeshStandardMaterial({ color: 0xdbe4ee, metalness: 0.58, roughness: 0.3 });
    const clampMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.25 });
    const steelMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.28 });
    const greenMat = new THREE.MeshStandardMaterial({ color: 0x7c9a79, metalness: 0.34, roughness: 0.4 });
    const greenDarkMat = new THREE.MeshStandardMaterial({ color: 0x5d785a, metalness: 0.35, roughness: 0.46 });
    const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a83e, metalness: 0.62, roughness: 0.32 });

    putMesh(this.headTiltGroup, new THREE.CylinderGeometry(0.92, 1.02, 0.22, 18), headMat, 0, 0, 0, true, true);

    // 3 Pernas telescópicas a 120° com abertura de 22° e sapatas tocando o solo (y = 0)
    this.legs = [];
    const upperLen = 1.95;
    const baseInnerY = -1.65;
    const innerLen = 1.52;

    for (let i = 0; i < 3; i++) {
      const { x: ux, z: uz } = LEG_DIRS[i];
      const legRoot = new THREE.Group();
      legRoot.position.set(ux * 0.76, -0.06, uz * 0.76);
      legRoot.rotation.order = 'YXZ';
      legRoot.rotation.y = Math.atan2(ux, uz);
      legRoot.rotation.x = -LEG_SPLAY_RAD;
      this.headTiltGroup.add(legRoot);

      const railMat = legOutMat.clone();
      this._tag(putMesh(legRoot, new THREE.BoxGeometry(0.1, upperLen, 0.12), railMat, -0.12, -upperLen / 2, 0, true), 'leg', i);
      this._tag(putMesh(legRoot, new THREE.BoxGeometry(0.1, upperLen, 0.12), railMat, 0.12, -upperLen / 2, 0, true), 'leg', i);
      this._tag(putMesh(legRoot, new THREE.BoxGeometry(0.42, 0.3, 0.24), clampMat, 0, -upperLen + 0.08, 0, true), 'leg', i);

      const innerGroup = new THREE.Group();
      innerGroup.position.set(0, baseInnerY, 0);
      this._tag(putMesh(innerGroup, new THREE.BoxGeometry(0.13, innerLen, 0.13), legInMat, 0, -innerLen / 2, 0, true), 'leg', i);
      putMesh(innerGroup, new THREE.BoxGeometry(0.28, 0.08, 0.24), clampMat, 0, -innerLen + 0.1, 0.05);
      const spike = putMesh(innerGroup, new THREE.ConeGeometry(0.085, 0.24, 10), steelMat, 0, -innerLen - 0.1, 0, true);
      spike.rotation.x = Math.PI;
      legRoot.add(innerGroup);

      const latchPivot = new THREE.Group();
      latchPivot.position.set(0, -upperLen + 0.08, 0.14);
      const latchMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.38, metalness: 0.25 });
      const latchMesh = this._tag(putMesh(latchPivot, new THREE.BoxGeometry(0.42, 0.22, 0.18), latchMat, 0, 0, 0.09), 'latch', i);
      const latchDot = this._tag(putMesh(latchPivot, new THREE.BoxGeometry(0.24, 0.07, 0.04), new THREE.MeshBasicMaterial({ color: 0x10b981 }), 0, 0, 0.19), 'latch', i);
      legRoot.add(latchPivot);

      this.legs.push({ innerGroup, baseInnerY, latchPivot, latchMesh, latchDot, railMat });
    }

    const lowerPlate = makeTriPlate(1.06, 0.14, greenDarkMat);
    lowerPlate.position.y = 0.11;
    this.headTiltGroup.add(lowerPlate);

    // 3 Parafusos calantes serrilhados com realce metálico
    this.screws = [];
    const ribMat = new THREE.MeshStandardMaterial({ color: 0x526075, roughness: 0.42, metalness: 0.35 });
    for (let i = 0; i < 3; i++) {
      const { x: ux, z: uz } = LEG_DIRS[i];
      const screwGroup = new THREE.Group();
      screwGroup.position.set(ux * 0.74, 0.48, uz * 0.74);
      this.headTiltGroup.add(screwGroup);
      putMesh(screwGroup, new THREE.CylinderGeometry(0.085, 0.085, 0.58, 12), brassMat, 0, 0, 0);

      const wheelGroup = new THREE.Group();
      const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2c3442, roughness: 0.48, metalness: 0.28 });
      this._tag(putMesh(wheelGroup, new THREE.CylinderGeometry(0.27, 0.27, 0.31, 18), wheelMat, 0, 0, 0, true), 'screw', i);
      const cap = this._tag(putMesh(wheelGroup, new THREE.TorusGeometry(0.25, 0.022, 8, 20), steelMat, 0, 0.15, 0), 'screw', i);
      cap.rotation.x = Math.PI / 2;

      for (let r = 0; r < 10; r++) {
        const ra = (r / 10) * Math.PI * 2;
        const rib = this._tag(putMesh(wheelGroup, new THREE.BoxGeometry(0.045, 0.27, 0.05), ribMat, Math.cos(ra) * 0.27, 0, Math.sin(ra) * 0.27), 'screw', i);
        rib.rotation.y = -ra;
      }
      screwGroup.add(wheelGroup);
      this.screws.push({ wheel: wheelGroup, wheelMat });
    }

    // Corpo superior verde-musgo metálico da base nivelante
    this.upperTiltGroup = new THREE.Group();
    this.upperTiltGroup.position.y = 0.74;
    this.headTiltGroup.add(this.upperTiltGroup);

    this.upperTiltGroup.add(makeTriPlate(1.04, 0.21, greenMat));
    putMesh(this.upperTiltGroup, new THREE.CylinderGeometry(0.46, 0.54, 0.16, 24), greenMat, 0, 0.27, 0, true);
    putMesh(this.upperTiltGroup, new THREE.CylinderGeometry(0.3, 0.3, 0.18, 24), clampMat, 0, 0.28, 0);
    this._buildLevels(brassMat, clampMat);
  }

  _buildLevels(brassMat, darkMat) {
    // Nível esférico (borda frontal +Z)
    const sph = new THREE.Group();
    sph.position.set(0, 0.25, 0.62);
    this.upperTiltGroup.add(sph);

    putMesh(sph, new THREE.CylinderGeometry(0.28, 0.31, 0.12, 24), brassMat, 0, 0, 0);
    const liquid = putMesh(sph, new THREE.CircleGeometry(0.235, 24), new THREE.MeshBasicMaterial({ color: 0x163126 }), 0, 0.062, 0);
    liquid.rotation.x = -Math.PI / 2;

    this.targetRingMat = new THREE.MeshBasicMaterial({ color: 0x0b0f17 });
    const cRing = putMesh(sph, new THREE.RingGeometry(0.058, 0.072, 24), this.targetRingMat, 0, 0.068, 0);
    const oRing = putMesh(sph, new THREE.RingGeometry(0.15, 0.162, 24), new THREE.MeshBasicMaterial({ color: 0x335a47 }), 0, 0.066, 0);
    cRing.rotation.x = oRing.rotation.x = -Math.PI / 2;

    this.bubbleMat = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x84cc16, emissiveIntensity: 0.58, roughness: 0.2 });
    this.sphBubble = putMesh(sph, new THREE.SphereGeometry(0.048, 16, 12), this.bubbleMat, 0, 0.075, 0);
    this.sphBubble.scale.set(1, 0.32, 1);

    // Nível tubular no topo (eixo X, paralelo a P1-P2)
    const tub = new THREE.Group();
    tub.position.set(0, 0.38, -0.28);
    this.upperTiltGroup.add(tub);

    putMesh(tub, new THREE.BoxGeometry(0.76, 0.1, 0.19), darkMat, 0, 0, 0);
    const vial = putMesh(tub, new THREE.CylinderGeometry(0.065, 0.065, 0.68, 16), new THREE.MeshStandardMaterial({ color: 0x1e3f30, roughness: 0.25 }), 0, 0.052, 0);
    vial.rotation.z = Math.PI / 2;
    putMesh(tub, new THREE.BoxGeometry(0.015, 0.14, 0.14), darkMat, -0.07, 0.055, 0);
    putMesh(tub, new THREE.BoxGeometry(0.015, 0.14, 0.14), darkMat, 0.07, 0.055, 0);
    this.tubBubble = putMesh(tub, new THREE.BoxGeometry(0.11, 0.04, 0.08), this.bubbleMat, 0, 0.11, 0);
  }

  setInitialYaw(yaw) {
    this.defaultYaw = yaw;
    this.cam.yaw = yaw;
  }

  animateToPreset(kind, resetYaw = false, immediate = false) {
    const yaw = resetYaw ? this.defaultYaw : this.cam.yaw;
    const goal = kind === 'inspect'
      ? { yaw, polar: 0.16, dist: 1.75, ty: HEAD_Y + 1.0, tz: 0.22 }
      : { yaw, polar: 0.96, dist: 7.4, ty: 2.0, tz: 0 };

    if (immediate) { Object.assign(this.cam, goal); this.animGoal = null; }
    else this.animGoal = goal;
  }

  cancelCameraAnim() { this.animGoal = null; }

  orbitBy(dYaw, dPolar) {
    this.animGoal = null;
    this.cam.yaw += dYaw;
    this.cam.polar = Math.max(0.14, Math.min(1.48, this.cam.polar + dPolar)); // 8°..85°
  }

  zoomBy(dDist) {
    this.animGoal = null;
    this.cam.dist = Math.max(1.25, Math.min(9.6, this.cam.dist + dDist));
  }

  applyState({ legHeights, legUnlocked, screwHeights, legTilt, screwTilt, bubble, lockedOk }) {
    const MAX_TILT = 0.14;
    this.headTiltGroup.rotation.set(-legTilt.z * MAX_TILT, 0, legTilt.x * MAX_TILT);
    this.upperTiltGroup.rotation.set(-screwTilt.z * MAX_TILT, 0, screwTilt.x * MAX_TILT);

    for (let i = 0; i < 3; i++) {
      const leg = this.legs[i];
      const open = legUnlocked[i];
      leg.innerGroup.position.y = leg.baseInnerY - legHeights[i] * 0.44;
      leg.latchPivot.rotation.x = open ? 0.82 : 0;
      leg.latchMesh.material.color.setHex(open ? 0xef4444 : 0x94a3b8);
      leg.latchMesh.material.emissive.setHex(open ? 0xb91c1c : 0x000000);
      leg.latchDot.material.color.setHex(open ? 0xfef08a : 0x10b981);
      leg.railMat.emissive.setHex(open ? 0x7c2d12 : 0x000000);
    }

    for (let i = 0; i < 3; i++) {
      this.screws[i].wheel.rotation.y = screwHeights[i] * Math.PI * 3.2;
      this.screws[i].wheel.position.y = screwHeights[i] * 0.06;
    }

    const r = Math.hypot(bubble.x, bubble.z);
    const clampR = Math.min(r, 1.0);
    const bx = r > 1e-6 ? (bubble.x / r) * clampR : 0;
    const bz = r > 1e-6 ? (bubble.z / r) * clampR : 0;
    this.sphBubble.position.set(bx * 0.175, 0.075, bz * 0.175);
    this.tubBubble.position.set(Math.max(-0.24, Math.min(0.24, bx * 0.24)), 0.11, 0);

    const col = lockedOk ? 0x34d399 : 0xa3e635;
    this.bubbleMat.color.setHex(col);
    this.bubbleMat.emissive.setHex(lockedOk ? 0x059669 : 0x84cc16);
    this.targetRingMat.color.setHex(lockedOk ? 0x34d399 : 0x0b0f17);
  }

  setHighlight(hit) {
    for (let i = 0; i < 3; i++) {
      const isSc = hit && hit.part === 'screw' && hit.idx === i;
      this.screws[i].wheelMat.emissive.setHex(isSc ? 0x38bdf8 : 0x000000);
      this.screws[i].wheelMat.emissiveIntensity = isSc ? 0.55 : 0;
      this.legs[i].latchMesh.scale.setScalar(hit && hit.part === 'latch' && hit.idx === i ? 1.16 : 1.0);
    }
  }

  raycast(clientX, clientY) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.ndc, this.camera);
    const hits = this.raycaster.intersectObjects(this.interactiveMeshes, false);
    return hits.length ? hits[0].object.userData : null;
  }

  render(dt) {
    if (this.animGoal) {
      const k = Math.min(1, dt * 8.5);
      let done = true;
      for (const key of ['yaw', 'polar', 'dist', 'ty', 'tz']) {
        const diff = this.animGoal[key] - this.cam[key];
        this.cam[key] += diff * k;
        if (Math.abs(diff) > 0.004) done = false;
      }
      if (done) this.animGoal = null;
    }

    const sinP = Math.sin(this.cam.polar);
    const cosP = Math.cos(this.cam.polar);
    this.camera.position.set(
      Math.sin(this.cam.yaw) * sinP * this.cam.dist,
      this.cam.ty + cosP * this.cam.dist,
      this.cam.tz + Math.cos(this.cam.yaw) * sinP * this.cam.dist
    );
    this.camera.lookAt(0, this.cam.ty, this.cam.tz);
    this.renderer.render(this.scene, this.camera);
  }

  resize() {
    const w = this.mountEl.clientWidth;
    const h = this.mountEl.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }
}
