import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { GRID_SIZE, WORLD_SIZE, MAX_ELEVATION, elevationToRGB } from './terrain.js';
import { computeBuildingSupports } from './implantation.js';

const TOOL_COLORS = {
  escavar: 0xd93829,
  elevar: 0x1e66d0,
  aplainar: 0xd97706,
};

const TEX_SIZE = 768;

function createAxisBadgeSprite(text, bgColor, scale = 9.0) {
  const size = 96;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.save();
  ctx.shadowColor = 'rgba(15, 23, 42, 0.25)';
  ctx.shadowBlur = 9;
  ctx.shadowOffsetY = 3;
  ctx.fillStyle = bgColor;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 33, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.arc(size / 2, size / 2, 33, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 32px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, size / 2, size / 2 + 2);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.SpriteMaterial({ map: texture, depthTest: false, transparent: true });
  const sprite = new THREE.Sprite(mat);
  sprite.scale.set(scale, scale, 1);
  sprite.renderOrder = 22;
  return sprite;
}

export class View3D {
  constructor(container, terrain, state, callbacks) {
    this.container = container;
    this.terrain = terrain;
    this.state = state;
    this.callbacks = callbacks;

    this.navMode = 'sculpt'; // 'sculpt' | 'orbit'
    this.showWireframe = false;
    this.showSectionPlanes = true;
    this.showHypsometric = true;
    this.showContours = true;
    this.showBaseGrid = true;

    this.latestContours = [];
    this.latestChallenge = null;
    this.isSculpting = false;
    this.hoverUV = null;
    this.lastFrameTime = performance.now();

    this._initSurfaceTexture();
    this._initScene();
    this._initTerrainMesh();
    this._initSkirt();
    this._initSectionVisuals();
    this._initChallengeVisuals();
    this._initBuildingVisuals();
    this._initBrushCursor();
    this._bindEvents();
    this.updateTerrainGeometry();
    this.updateSectionLines();

    this._resizeObserver = new ResizeObserver(() => this.resize());
    this._resizeObserver.observe(this.container);
    this.resize();
    this._animate();
  }

  _initSurfaceTexture() {
    // Offscreen 60x60 para gradiente hipsométrico suave
    this._tintCanvas = document.createElement('canvas');
    this._tintCanvas.width = GRID_SIZE;
    this._tintCanvas.height = GRID_SIZE;
    this._tintCtx = this._tintCanvas.getContext('2d');
    this._tintImageData = this._tintCtx.createImageData(GRID_SIZE, GRID_SIZE);

    // Canvas principal da textura projetada sobre o terreno 3D (tintura + curvas de nível)
    this._texCanvas = document.createElement('canvas');
    this._texCanvas.width = TEX_SIZE;
    this._texCanvas.height = TEX_SIZE;
    this._texCtx = this._texCanvas.getContext('2d');

    this.surfaceTexture = new THREE.CanvasTexture(this._texCanvas);
    this.surfaceTexture.colorSpace = THREE.SRGBColorSpace;
    this.surfaceTexture.wrapS = THREE.ClampToEdgeWrapping;
    this.surfaceTexture.wrapT = THREE.ClampToEdgeWrapping;
    this.surfaceTexture.generateMipmaps = true;
    this.surfaceTexture.minFilter = THREE.LinearMipmapLinearFilter;
    this.surfaceTexture.magFilter = THREE.LinearFilter;
  }

  _initScene() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xf8fafc);

    const w = this.container.clientWidth || 600;
    const h = this.container.clientHeight || 400;

    this.camera = new THREE.PerspectiveCamera(38, w / h, 0.5, 900);
    this.defaultCameraPos = new THREE.Vector3(24, 96, 136);
    this.defaultTarget = new THREE.Vector3(0, 11, 0);
    this.camera.position.copy(this.defaultCameraPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: false,
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.02;
    this.container.appendChild(this.renderer.domElement);

    this.surfaceTexture.anisotropy = Math.min(8, this.renderer.capabilities.getMaxAnisotropy());

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.08;
    this.controls.maxPolarAngle = Math.PI * 0.485;
    this.controls.minDistance = 48;
    this.controls.maxDistance = 320;
    this.controls.target.copy(this.defaultTarget);
    this.controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    this.controls.update();

    // Iluminação estilo maquete topográfica de laboratório
    const hemi = new THREE.HemisphereLight(0xffffff, 0x94a3b8, 0.96);
    this.scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffcf5, 1.18);
    sun.position.set(85, 140, 75);
    this.scene.add(sun);

    const fill = new THREE.DirectionalLight(0xdbeafe, 0.42);
    fill.position.set(-90, 65, -80);
    this.scene.add(fill);

    // Grade de referência sutil na base do bloco (nível 0 m)
    this.baseGrid = new THREE.GridHelper(WORLD_SIZE + 56, 16, 0xcbd5e1, 0xe2e8f0);
    this.baseGrid.position.y = -0.15;
    this.baseGrid.visible = this.showBaseGrid;
    this.scene.add(this.baseGrid);

    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();
  }

  _initTerrainMesh() {
    const geom = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE, GRID_SIZE - 1, GRID_SIZE - 1);
    geom.rotateX(-Math.PI / 2);

    const mat = new THREE.MeshStandardMaterial({
      map: this.surfaceTexture,
      roughness: 0.86,
      metalness: 0.02,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: 1,
      polygonOffsetUnits: 1,
    });

    this.terrainMesh = new THREE.Mesh(geom, mat);
    this.scene.add(this.terrainMesh);

    // Malha de referência wireframe opcional (60x60)
    const wireMat = new THREE.MeshBasicMaterial({
      color: 0x334155,
      wireframe: true,
      transparent: true,
      opacity: 0.18,
    });
    this.wireMesh = new THREE.Mesh(geom, wireMat);
    this.wireMesh.visible = this.showWireframe;
    this.wireMesh.position.y = 0.08;
    this.scene.add(this.wireMesh);
  }

  _initSkirt() {
    // 4 paredes laterais com visual de bloco-maquete topográfica
    const skirtMat = new THREE.MeshStandardMaterial({
      color: 0x86705d,
      roughness: 0.92,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });

    const createWall = () => {
      const N = GRID_SIZE;
      const positions = new Float32Array(N * 2 * 3);
      const indices = [];
      for (let i = 0; i < N - 1; i++) {
        const a = i * 2;
        const b = a + 1;
        const c = (i + 1) * 2;
        const d = c + 1;
        indices.push(a, b, c, c, b, d);
      }
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
      geom.setIndex(indices);
      return new THREE.Mesh(geom, skirtMat);
    };

    this.skirts = {
      north: createWall(),
      south: createWall(),
      west: createWall(),
      east: createWall(),
    };
    Object.values(this.skirts).forEach((m) => this.scene.add(m));

    // Base fechada no nível 0
    const baseGeom = new THREE.PlaneGeometry(WORLD_SIZE, WORLD_SIZE);
    baseGeom.rotateX(Math.PI / 2);
    const baseMat = new THREE.MeshBasicMaterial({ color: 0x5c4d40 });
    this.baseMesh = new THREE.Mesh(baseGeom, baseMat);
    this.baseMesh.position.y = 0;
    this.scene.add(this.baseMesh);
  }

  _initSectionVisuals() {
    this.sectionGroup = new THREE.Group();
    this.scene.add(this.sectionGroup);

    const samples = 120;
    const makeDashedLine = (color) => {
      const geom = new THREE.BufferGeometry();
      geom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(samples * 3), 3));
      const mat = new THREE.LineDashedMaterial({
        color,
        dashSize: 2.6,
        gapSize: 1.8,
        depthTest: true,
      });
      const line = new THREE.Line(geom, mat);
      line.renderOrder = 10;
      return line;
    };

    this.lineAA = makeDashedLine(0xd93829);
    this.lineBB = makeDashedLine(0x1e66d0);
    this.sectionGroup.add(this.lineAA, this.lineBB);

    // Planos verticais translúcidos de corte
    const planeHeight = MAX_ELEVATION + 2;
    const planeGeomAA = new THREE.PlaneGeometry(WORLD_SIZE, planeHeight);
    const planeMatAA = new THREE.MeshBasicMaterial({
      color: 0xd93829,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.planeAA = new THREE.Mesh(planeGeomAA, planeMatAA);
    this.planeAA.position.y = planeHeight / 2;

    const planeGeomBB = new THREE.PlaneGeometry(WORLD_SIZE, planeHeight);
    planeGeomBB.rotateY(Math.PI / 2);
    const planeMatBB = new THREE.MeshBasicMaterial({
      color: 0x1e66d0,
      transparent: true,
      opacity: 0.1,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    this.planeBB = new THREE.Mesh(planeGeomBB, planeMatBB);
    this.planeBB.position.y = planeHeight / 2;

    this.sectionGroup.add(this.planeAA, this.planeBB);

    // Badges 3D (A Oeste -> A' Leste, B Sul -> B' Norte)
    this.badges = {
      A: createAxisBadgeSprite('A', '#d93829'),
      Ap: createAxisBadgeSprite("A'", '#d93829'),
      B: createAxisBadgeSprite('B', '#1e66d0'),
      Bp: createAxisBadgeSprite("B'", '#1e66d0'),
    };
    Object.values(this.badges).forEach((s) => this.sectionGroup.add(s));
  }

  _initChallengeVisuals() {
    this.challengeGroup = new THREE.Group();
    this.challengeGroup.visible = false;
    this.scene.add(this.challengeGroup);

    // Desafio 1: Contorno do platô + plano translúcido da cota alvo
    const plateauLoopPts = 84;
    const pGeom = new THREE.BufferGeometry();
    pGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(plateauLoopPts * 3), 3));
    this.plateauOutline = new THREE.Line(
      pGeom,
      new THREE.LineBasicMaterial({ color: 0xd97706, depthTest: false })
    );
    this.plateauOutline.renderOrder = 16;

    const planeGeom = new THREE.PlaneGeometry(1, 1);
    planeGeom.rotateX(-Math.PI / 2);
    this.plateauTargetPlane = new THREE.Mesh(
      planeGeom,
      new THREE.MeshBasicMaterial({
        color: 0xf59e0b,
        transparent: true,
        opacity: 0.16,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    this.plateauTargetPlane.renderOrder = 12;

    // Desafio 2: Linha central e bordas do corredor da rampa + marcadores P1 / P2
    const rampSamples = 40;
    const makeRampLine = (color) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(rampSamples * 3), 3));
      const l = new THREE.Line(g, new THREE.LineBasicMaterial({ color, depthTest: false }));
      l.renderOrder = 16;
      return l;
    };
    this.rampCenterLine = makeRampLine(0xd97706);
    this.rampLeftLine = makeRampLine(0xf59e0b);
    this.rampRightLine = makeRampLine(0xf59e0b);
    this.rampBadgeP1 = createAxisBadgeSprite('P1', '#d97706', 8.0);
    this.rampBadgeP2 = createAxisBadgeSprite('P2', '#d97706', 8.0);

    this.challengeGroup.add(
      this.plateauOutline,
      this.plateauTargetPlane,
      this.rampCenterLine,
      this.rampLeftLine,
      this.rampRightLine,
      this.rampBadgeP1,
      this.rampBadgeP2
    );
  }

  _initBuildingVisuals() {
    this.buildingsGroup = new THREE.Group();
    this.scene.add(this.buildingsGroup);
  }

  /**
   * Renderiza cada edificação como THREE.ExtrudeGeometry na cota Z,
   * com arestas sutis, linhas de pavimentos e transparência opcional.
   */
  syncBuildings(buildings = [], selectedId = null) {
    // Limpa e libera geometrias/materiais anteriores
    while (this.buildingsGroup.children.length > 0) {
      const grp = this.buildingsGroup.children[0];
      grp.traverse((obj) => {
        if (obj.geometry) obj.geometry.dispose();
        if (obj.material) {
          if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
          else obj.material.dispose();
        }
      });
      this.buildingsGroup.remove(grp);
    }

    const half = WORLD_SIZE / 2;

    for (const b of buildings) {
      if (!b.polygon || b.polygon.length < 3) continue;

      const isSel = b.id === selectedId;
      const totalH = b.floors * b.floorHeight;

      const shape = new THREE.Shape();
      shape.moveTo(b.polygon[0].x, -b.polygon[0].y);
      for (let i = 1; i < b.polygon.length; i++) {
        shape.lineTo(b.polygon[i].x, -b.polygon[i].y);
      }
      shape.closePath();

      const extrudeGeom = new THREE.ExtrudeGeometry(shape, {
        depth: totalH,
        bevelEnabled: false,
      });
      extrudeGeom.rotateX(-Math.PI / 2);

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(b.color),
        roughness: 0.62,
        metalness: 0.04,
        transparent: b.transparent3d,
        opacity: b.transparent3d ? 0.42 : 0.96,
        depthWrite: !b.transparent3d,
        side: THREE.DoubleSide,
      });

      const bldGroup = new THREE.Group();
      const mesh = new THREE.Mesh(extrudeGeom, mat);
      mesh.renderOrder = b.transparent3d ? 14 : 6;
      bldGroup.add(mesh);

      // Arestas arquitetônicas sutis (realçadas quando selecionada)
      const edgesGeom = new THREE.EdgesGeometry(extrudeGeom, 18);
      const edgesMat = new THREE.LineBasicMaterial({
        color: isSel ? 0x0f172a : 0x334155,
        transparent: true,
        opacity: isSel ? 0.92 : 0.45,
      });
      const edges = new THREE.LineSegments(edgesGeom, edgesMat);
      edges.renderOrder = 15;
      bldGroup.add(edges);

      // Linhas horizontais externas marcando as lajes dos pavimentos
      if (b.floors > 1) {
        const ringMat = new THREE.LineBasicMaterial({
          color: 0x0f172a,
          transparent: true,
          opacity: isSel ? 0.48 : 0.28,
        });
        for (let f = 1; f < b.floors; f++) {
          const fy = f * b.floorHeight;
          const pts = b.polygon.map((p) => new THREE.Vector3(p.x, fy, p.y));
          const ringGeom = new THREE.BufferGeometry().setFromPoints(pts);
          const ring = new THREE.LineLoop(ringGeom, ringMat);
          ring.renderOrder = 15;
          bldGroup.add(ring);
        }
      }

      // Apoio estrutural no terreno (Embasamento ou Pilotis)
      const supports = computeBuildingSupports(b, this.terrain);
      if (supports.supportMode === 'plinth') {
        const plinthH = b.z - supports.plinthBottomZ;
        if (plinthH > 0.05) {
          const plinthGeom = new THREE.ExtrudeGeometry(shape, { depth: plinthH, bevelEnabled: false });
          plinthGeom.rotateX(-Math.PI / 2);
          plinthGeom.translate(0, -plinthH, 0);
          const plinthMat = new THREE.MeshStandardMaterial({
            color: 0x475569,
            roughness: 0.92,
            metalness: 0.03,
            transparent: b.transparent3d,
            opacity: b.transparent3d ? 0.48 : 0.98,
            depthWrite: !b.transparent3d,
            side: THREE.DoubleSide,
          });
          const plinthMesh = new THREE.Mesh(plinthGeom, plinthMat);
          plinthMesh.renderOrder = b.transparent3d ? 13 : 5;
          bldGroup.add(plinthMesh);

          const pEdges = new THREE.LineSegments(
            new THREE.EdgesGeometry(plinthGeom, 18),
            new THREE.LineBasicMaterial({ color: 0x1e293b, transparent: true, opacity: 0.45 })
          );
          bldGroup.add(pEdges);
        }
      } else if (supports.supportMode === 'pilotis' && supports.pillars.length > 0) {
        const pillarMat = new THREE.MeshStandardMaterial({
          color: 0x475569,
          roughness: 0.84,
          metalness: 0.05,
        });
        for (const p of supports.pillars) {
          const pGeom = new THREE.BoxGeometry(0.4, p.height, 0.4);
          const pMesh = new THREE.Mesh(pGeom, pillarMat);
          pMesh.position.set(p.localX, -p.height / 2, p.localY);
          bldGroup.add(pMesh);
        }
      }

      bldGroup.position.set(b.x - half, b.z, b.y - half);
      bldGroup.rotation.y = -((b.rotation || 0) * Math.PI) / 180;
      this.buildingsGroup.add(bldGroup);
    }
  }

  focusBuilding(building) {
    if (!building) return;
    const half = WORLD_SIZE / 2;
    const tx = building.x - half;
    const tz = building.y - half;
    const ty = building.z + (building.floors * building.floorHeight) * 0.35;
    this.controls.target.set(tx, ty, tz);
    this.camera.position.set(tx + 34, ty + 48, tz + 56);
    this.controls.update();
  }

  _initBrushCursor() {
    const segs = 48;
    const positions = new Float32Array((segs + 1) * 3);
    const geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.LineBasicMaterial({
      color: TOOL_COLORS[this.state.tool] || 0xd93829,
      depthTest: false,
    });
    this.brushRing = new THREE.Line(geom, mat);
    this.brushRing.visible = false;
    this.brushRing.renderOrder = 25;
    this.scene.add(this.brushRing);
  }

  /**
   * Atualiza a textura dinâmica projetada sobre o terreno 3D
   * (tintura hipsométrica + curvas de nível do Marching Squares).
   */
  updateSurfaceTexture(contours = this.latestContours) {
    if (contours) {
      this.latestContours = contours;
    }

    const ctx = this._texCtx;
    const S = TEX_SIZE;

    if (this.showHypsometric) {
      const data = this._tintImageData.data;
      const heights = this.terrain.heights;
      for (let k = 0; k < heights.length; k++) {
        const [r, g, b] = elevationToRGB(heights[k]);
        const p = k * 4;
        data[p] = Math.round(r * 255);
        data[p + 1] = Math.round(g * 255);
        data[p + 2] = Math.round(b * 255);
        data[p + 3] = 255;
      }
      this._tintCtx.putImageData(this._tintImageData, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.drawImage(this._tintCanvas, 0, 0, S, S);
    } else {
      ctx.fillStyle = '#e7e4dc';
      ctx.fillRect(0, 0, S, S);
    }

    // Projeção direta das curvas de nível (mesmas isolinhas da Planta 2D)
    if (this.showContours && this.latestContours && this.latestContours.length > 0) {
      // Curvas intermediárias
      ctx.strokeStyle = this.showHypsometric
        ? 'rgba(92, 52, 22, 0.34)'
        : 'rgba(100, 72, 46, 0.42)';
      ctx.lineWidth = 1.25;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let c = 0; c < this.latestContours.length; c++) {
        const layer = this.latestContours[c];
        if (layer.isMaster) continue;
        const segs = layer.segments;
        for (let s = 0; s < segs.length; s++) {
          const seg = segs[s];
          ctx.moveTo(seg[0] * S, seg[1] * S);
          ctx.lineTo(seg[2] * S, seg[3] * S);
        }
      }
      ctx.stroke();

      // Curvas mestras
      ctx.strokeStyle = 'rgba(84, 38, 12, 0.80)';
      ctx.lineWidth = 2.4;
      ctx.lineJoin = 'round';
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let c = 0; c < this.latestContours.length; c++) {
        const layer = this.latestContours[c];
        if (!layer.isMaster) continue;
        const polys = layer.polylines;
        if (!polys) continue;
        for (let p = 0; p < polys.length; p++) {
          const poly = polys[p];
          if (poly.length < 2) continue;
          ctx.moveTo(poly[0][0] * S, poly[0][1] * S);
          for (let k = 1; k < poly.length; k++) {
            ctx.lineTo(poly[k][0] * S, poly[k][1] * S);
          }
        }
      }
      ctx.stroke();
    }

    this.surfaceTexture.needsUpdate = true;
  }

  updateTerrainGeometry(contours = null) {
    const pos = this.terrainMesh.geometry.attributes.position;
    const heights = this.terrain.heights;

    for (let k = 0; k < heights.length; k++) {
      pos.setY(k, heights[k]);
    }

    pos.needsUpdate = true;
    this.terrainMesh.geometry.computeVertexNormals();

    this._updateSkirts();
    this.updateSectionLines();
    if (contours) {
      this.updateSurfaceTexture(contours);
    }
    if (this.latestChallenge && this.latestChallenge.mode !== 'free') {
      this.updateChallengeOverlay(this.latestChallenge);
    }
    if (this.hoverUV) {
      this._updateBrushRing(this.hoverUV.u, this.hoverUV.v);
    }
  }

  _updateSkirts() {
    const N = GRID_SIZE;
    const half = WORLD_SIZE / 2;
    const step = WORLD_SIZE / (N - 1);
    const heights = this.terrain.heights;

    const fillWall = (mesh, getXZ, getH) => {
      const arr = mesh.geometry.attributes.position.array;
      for (let i = 0; i < N; i++) {
        const [x, z] = getXZ(i);
        const h = getH(i);
        const topIdx = i * 6;
        const botIdx = topIdx + 3;
        arr[topIdx] = x;
        arr[topIdx + 1] = h;
        arr[topIdx + 2] = z;
        arr[botIdx] = x;
        arr[botIdx + 1] = 0;
        arr[botIdx + 2] = z;
      }
      mesh.geometry.attributes.position.needsUpdate = true;
      mesh.geometry.computeVertexNormals();
    };

    fillWall(this.skirts.north, (i) => [-half + i * step, -half], (i) => heights[i]);
    fillWall(this.skirts.south, (i) => [-half + i * step, half], (i) => heights[(N - 1) * N + i]);
    fillWall(this.skirts.west, (j) => [-half, -half + j * step], (j) => heights[j * N]);
    fillWall(this.skirts.east, (j) => [half, -half + j * step], (j) => heights[j * N + (N - 1)]);
  }

  updateSectionLines() {
    const half = WORLD_SIZE / 2;
    const samples = 120;

    // Eixo A-A' (Oeste -> Leste, Z fixo por posAA)
    const posAA = this.state.posAA;
    const zAA = -half + posAA * WORLD_SIZE;
    const arrAA = this.lineAA.geometry.attributes.position.array;
    for (let k = 0; k < samples; k++) {
      const u = k / (samples - 1);
      const x = -half + u * WORLD_SIZE;
      const y = this.terrain.sampleCurrent(u, posAA) + 0.42;
      arrAA[k * 3] = x;
      arrAA[k * 3 + 1] = y;
      arrAA[k * 3 + 2] = zAA;
    }
    this.lineAA.geometry.attributes.position.needsUpdate = true;
    this.lineAA.computeLineDistances();
    this.planeAA.position.z = zAA;

    const hA = this.terrain.sampleCurrent(0, posAA);
    const hAp = this.terrain.sampleCurrent(1, posAA);
    this.badges.A.position.set(-half - 5.5, hA + 5.5, zAA);
    this.badges.Ap.position.set(half + 5.5, hAp + 5.5, zAA);

    // Eixo B-B' (Sul -> Norte, X fixo por posBB)
    const posBB = this.state.posBB;
    const xBB = -half + posBB * WORLD_SIZE;
    const arrBB = this.lineBB.geometry.attributes.position.array;
    for (let k = 0; k < samples; k++) {
      const v = 1 - k / (samples - 1);
      const z = -half + v * WORLD_SIZE;
      const y = this.terrain.sampleCurrent(posBB, v) + 0.42;
      arrBB[k * 3] = xBB;
      arrBB[k * 3 + 1] = y;
      arrBB[k * 3 + 2] = z;
    }
    this.lineBB.geometry.attributes.position.needsUpdate = true;
    this.lineBB.computeLineDistances();
    this.planeBB.position.x = xBB;

    // B fica no Sul (+half Z), B' fica no Norte (-half Z)
    const hBSouth = this.terrain.sampleCurrent(posBB, 1);
    const hBNorth = this.terrain.sampleCurrent(posBB, 0);
    this.badges.B.position.set(xBB, hBSouth + 5.5, half + 5.5);
    this.badges.Bp.position.set(xBB, hBNorth + 5.5, -half - 5.5);

    this.sectionGroup.visible = this.showSectionPlanes;
  }

  updateChallengeOverlay(result) {
    this.latestChallenge = result;
    if (!result || result.mode === 'free') {
      this.challengeGroup.visible = false;
      return;
    }

    this.challengeGroup.visible = true;
    const half = WORLD_SIZE / 2;
    const colorHex = result.passed ? 0x059669 : 0xd97706;

    const isPlateau = result.mode === 'plateau';
    const isRamp = result.mode === 'ramp';

    this.plateauOutline.visible = isPlateau;
    this.plateauTargetPlane.visible = isPlateau;
    this.rampCenterLine.visible = isRamp;
    this.rampLeftLine.visible = isRamp;
    this.rampRightLine.visible = isRamp;
    this.rampBadgeP1.visible = isRamp;
    this.rampBadgeP2.visible = isRamp;

    if (isPlateau) {
      const { uMin, uMax, vMin, vMax } = result.zone;
      const sidePts = 20;
      const pos = this.plateauOutline.geometry.attributes.position;
      let idx = 0;

      const setSample = (u, v) => {
        const wx = -half + u * WORLD_SIZE;
        const wz = -half + v * WORLD_SIZE;
        const wy = this.terrain.sampleCurrent(u, v) + 0.55;
        pos.setXYZ(idx++, wx, wy, wz);
      };

      for (let k = 0; k <= sidePts; k++) setSample(uMin + (uMax - uMin) * (k / sidePts), vMin);
      for (let k = 1; k <= sidePts; k++) setSample(uMax, vMin + (vMax - vMin) * (k / sidePts));
      for (let k = 1; k <= sidePts; k++) setSample(uMax - (uMax - uMin) * (k / sidePts), vMax);
      for (let k = 1; k <= sidePts; k++) setSample(uMin, vMax - (vMax - vMin) * (k / sidePts));
      while (idx < pos.count) setSample(uMin, vMin);

      pos.needsUpdate = true;
      this.plateauOutline.material.color.setHex(colorHex);

      const widthW = (uMax - uMin) * WORLD_SIZE;
      const depthW = (vMax - vMin) * WORLD_SIZE;
      const cx = -half + ((uMin + uMax) / 2) * WORLD_SIZE;
      const cz = -half + ((vMin + vMax) / 2) * WORLD_SIZE;
      this.plateauTargetPlane.scale.set(widthW, 1, depthW);
      this.plateauTargetPlane.position.set(cx, result.targetH + 0.15, cz);
      this.plateauTargetPlane.material.color.setHex(colorHex);
    }

    if (isRamp) {
      const { p1, p2, corridorWidthMeters } = result.path;
      const du = p2.u - p1.u;
      const dv = p2.v - p1.v;
      const len = Math.hypot(du, dv) || 1;
      const halfWUV = (corridorWidthMeters / 2) / WORLD_SIZE;
      const perpU = (-dv / len) * halfWUV;
      const perpV = (du / len) * halfWUV;

      const fillLine = (lineObj, offU, offV, hex) => {
        const pos = lineObj.geometry.attributes.position;
        const count = pos.count;
        for (let k = 0; k < count; k++) {
          const t = k / (count - 1);
          const u = Math.max(0, Math.min(1, p1.u + du * t + offU));
          const v = Math.max(0, Math.min(1, p1.v + dv * t + offV));
          const wx = -half + u * WORLD_SIZE;
          const wz = -half + v * WORLD_SIZE;
          const wy = this.terrain.sampleCurrent(u, v) + 0.55;
          pos.setXYZ(k, wx, wy, wz);
        }
        pos.needsUpdate = true;
        lineObj.material.color.setHex(hex);
      };

      fillLine(this.rampCenterLine, 0, 0, colorHex);
      fillLine(this.rampLeftLine, perpU, perpV, colorHex);
      fillLine(this.rampRightLine, -perpU, -perpV, colorHex);

      const h1 = this.terrain.sampleCurrent(p1.u, p1.v);
      const h2 = this.terrain.sampleCurrent(p2.u, p2.v);
      this.rampBadgeP1.position.set(-half + p1.u * WORLD_SIZE, h1 + 6.5, -half + p1.v * WORLD_SIZE);
      this.rampBadgeP2.position.set(-half + p2.u * WORLD_SIZE, h2 + 6.5, -half + p2.v * WORLD_SIZE);
    }
  }

  _updateBrushRing(u, v) {
    const half = WORLD_SIZE / 2;
    const cx = -half + u * WORLD_SIZE;
    const cz = -half + v * WORLD_SIZE;
    const radius = this.state.brushRadius;
    const pos = this.brushRing.geometry.attributes.position;
    const segs = pos.count - 1;

    for (let k = 0; k <= segs; k++) {
      const ang = (k / segs) * Math.PI * 2;
      const wx = Math.max(-half, Math.min(half, cx + Math.cos(ang) * radius));
      const wz = Math.max(-half, Math.min(half, cz + Math.sin(ang) * radius));
      const su = (wx + half) / WORLD_SIZE;
      const sv = (wz + half) / WORLD_SIZE;
      const wy = this.terrain.sampleCurrent(su, sv) + 0.5;
      pos.setXYZ(k, wx, wy, wz);
    }
    pos.needsUpdate = true;
    this.brushRing.material.color.setHex(TOOL_COLORS[this.state.tool] || 0xd93829);
    this.brushRing.visible = this.navMode === 'sculpt';
  }

  _raycastTerrain(event) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    this.pointerNDC.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.camera);
    const hits = this.raycaster.intersectObject(this.terrainMesh, false);
    if (hits.length === 0) return null;

    const pt = hits[0].point;
    const half = WORLD_SIZE / 2;
    const u = Math.max(0, Math.min(1, (pt.x + half) / WORLD_SIZE));
    const v = Math.max(0, Math.min(1, (pt.z + half) / WORLD_SIZE));
    return { u, v, point: pt };
  }

  _bindEvents() {
    const dom = this.renderer.domElement;

    dom.addEventListener('contextmenu', (e) => e.preventDefault());

    dom.addEventListener('pointerdown', (e) => {
      if (e.button === 0 && this.navMode === 'sculpt' && !e.altKey) {
        const hit = this._raycastTerrain(e);
        if (hit) {
          this.isSculpting = true;
          this.hoverUV = { u: hit.u, v: hit.v };
          this.controls.enabled = false;
          dom.setPointerCapture(e.pointerId);
          this.terrain.beginStroke(this.state.tool, hit.u, hit.v);
          this._updateBrushRing(hit.u, hit.v);
          this.callbacks.onSculpt(hit.u, hit.v, 1.0);
        }
      }
    });

    dom.addEventListener('pointermove', (e) => {
      const hit = this._raycastTerrain(e);
      if (hit) {
        this.hoverUV = { u: hit.u, v: hit.v };
        this._updateBrushRing(hit.u, hit.v);
        this.callbacks.onHover(hit.u, hit.v);
        if (this.isSculpting) {
          this.callbacks.onSculpt(hit.u, hit.v, 0.7);
        }
      } else {
        this.hoverUV = null;
        this.brushRing.visible = false;
        this.callbacks.onHover(null, null);
      }
    });

    const endSculpt = (e) => {
      if (this.isSculpting) {
        this.isSculpting = false;
        this.controls.enabled = true;
        this.terrain.endStroke();
        if (dom.hasPointerCapture(e.pointerId)) {
          dom.releasePointerCapture(e.pointerId);
        }
      }
    };

    dom.addEventListener('pointerup', endSculpt);
    dom.addEventListener('pointercancel', endSculpt);
    dom.addEventListener('pointerleave', () => {
      if (!this.isSculpting) {
        this.hoverUV = null;
        this.brushRing.visible = false;
        this.callbacks.onHover(null, null);
      }
    });
  }

  setNavMode(mode) {
    this.navMode = mode;
    this.renderer.domElement.style.cursor = mode === 'orbit' ? 'grab' : 'crosshair';
    if (mode === 'orbit') {
      this.brushRing.visible = false;
    }
  }

  setWireframe(enabled) {
    this.showWireframe = enabled;
    this.wireMesh.visible = enabled;
  }

  setShowSectionPlanes(enabled) {
    this.showSectionPlanes = enabled;
    this.sectionGroup.visible = enabled;
  }

  setShowHypsometric(enabled) {
    this.showHypsometric = enabled;
    this.updateSurfaceTexture();
  }

  setShowContours(enabled) {
    this.showContours = enabled;
    this.updateSurfaceTexture();
  }

  setShowBaseGrid(enabled) {
    this.showBaseGrid = enabled;
    this.baseGrid.visible = enabled;
  }

  resetCamera() {
    this.camera.position.copy(this.defaultCameraPos);
    this.controls.target.copy(this.defaultTarget);
    this.controls.update();
  }

  resize() {
    const w = this.container.clientWidth;
    const h = this.container.clientHeight;
    if (w === 0 || h === 0) return;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h, false);
  }

  _animate() {
    requestAnimationFrame(() => this._animate());

    const now = performance.now();
    const dt = Math.min(2.2, (now - this.lastFrameTime) / 16.67);
    this.lastFrameTime = now;

    if (this.isSculpting && this.hoverUV) {
      this.callbacks.onSculpt(this.hoverUV.u, this.hoverUV.v, dt * 0.65);
    }

    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
