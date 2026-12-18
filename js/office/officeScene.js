import * as THREE from 'three';
import {
  createWoodDeskTex, createOfficeFloorTex, createPaperTex, createMonitorTex,
  createNameplateTex, updateNameplateTex, createPlantTex, createCoworkerFrames,
  createPedestrianTex, createCarTex,
} from './officeSprites.js';

/**
 * OfficeScene — Cena Three.js HD-2D em 1ª pessoa sentado na mesa do escritório:
 * - Primeiro plano: mesa de madeira com 4 objetos clicáveis (Papelada, Telefone, Pasta, Caixa de Entrada)
 *   + placa decorativa com o nome do escritório;
 * - Plano médio: mesas vizinhas com monitores, plantas pixel-art e 3 colegas trabalhando;
 * - Fundo: janela panorâmica voltada para rua viva com pedestres e carros passando continuamente.
 */

function addBox(parent, w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  parent.add(m);
  return m;
}

export class OfficeScene {
  constructor(mountEl, callbacks) {
    this.mountEl = mountEl;
    this.callbacks = callbacks; // { onSelect(id), onHover(info) }

    this.active = true;
    this.interactive = [];
    this.deskGroups = {};
    this.coworkers = [];
    this.walkers = [];
    this.cars = [];
    this.alerts = { phoneRinging: false, unreadFeedbacks: 0 };
    this.hoveredId = null;
    this.mouseTarget = { x: 0, y: 0 };
    this.mouseSmooth = { x: 0, y: 0 };
    this.time = 0;
    this.lastTime = performance.now();

    this._initThree();
    this._buildRoomAndStreet();
    this._buildMidgroundCoworkers();
    this._buildPlayerDesk();
    this._bindEvents();
    this._ro = new ResizeObserver(() => this.resize());
    this._ro.observe(this.mountEl);
    this.resize();
    this._animate();
  }

  _initThree() {
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x93c5fd);

    const w = this.mountEl.clientWidth || 960;
    const h = this.mountEl.clientHeight || 540;
    this.camera = new THREE.PerspectiveCamera(46, w / h, 0.1, 60);
    this.camera.position.set(0, 1.58, 2.28);
    this.camera.lookAt(0, 1.15, -1.8);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(w, h);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.mountEl.appendChild(this.renderer.domElement);

    const sun = new THREE.DirectionalLight(0xfff7e6, 1.35);
    sun.position.set(3.5, 6, -6);
    const lamp = new THREE.PointLight(0xffe8c2, 0.9, 8);
    lamp.position.set(0, 2.5, 1.6);
    this.scene.add(new THREE.HemisphereLight(0xe0f2fe, 0x7c5d41, 1.2), sun, lamp);
    this.raycaster = new THREE.Raycaster();
    this.ndc = new THREE.Vector2();
  }

  _buildRoomAndStreet() {
    const floorMat = new THREE.MeshStandardMaterial({ map: createOfficeFloorTex(), roughness: 0.88 });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 9), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(0, 0, -0.4);
    this.scene.add(floor);

    const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8e2d5, roughness: 0.9 });
    const frameMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });
    const sillMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.7 });

    // Paredes laterais, teto e mureta abaixo da janela panorâmica
    addBox(this.scene, 0.2, 4.2, 9, wallMat, -5.2, 2.1, -0.5);
    addBox(this.scene, 0.2, 4.2, 9, wallMat, 5.2, 2.1, -0.5);
    addBox(this.scene, 11, 0.2, 9, new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.92 }), 0, 3.8, -0.5);
    addBox(this.scene, 10.6, 1.05, 0.35, wallMat, 0, 0.52, -3.55);
    addBox(this.scene, 10.6, 0.7, 0.35, wallMat, 0, 3.5, -3.55);
    addBox(this.scene, 10.2, 0.08, 0.42, sillMat, 0, 1.06, -3.52);

    // Montantes escuros da janela panorâmica
    [-3.4, -1.15, 1.15, 3.4].forEach((mx) => addBox(this.scene, 0.09, 2.25, 0.14, frameMat, mx, 2.15, -3.55));
    addBox(this.scene, 10.2, 0.09, 0.14, frameMat, 0, 3.18, -3.55);

    // Quadro de mapa topográfico decorativo na parede esquerda
    addBox(this.scene, 0.06, 1.05, 1.4, frameMat, -5.08, 2.1, -1.4);
    addBox(this.scene, 0.07, 0.9, 1.25, new THREE.MeshBasicMaterial({ map: createPaperTex() }), -5.06, 2.1, -1.4);

    // Rua lá fora: calçada, asfalto, faixa amarela e prédios ao fundo
    const sidewalk = new THREE.Mesh(new THREE.PlaneGeometry(30, 2.8), new THREE.MeshStandardMaterial({ color: 0xdbe3ec, roughness: 0.95 }));
    sidewalk.rotation.x = -Math.PI / 2;
    sidewalk.position.set(0, 0.04, -5.1);
    this.scene.add(sidewalk);

    const road = new THREE.Mesh(new THREE.PlaneGeometry(30, 6.2), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.95 }));
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0.02, -8.8);
    this.scene.add(road);

    for (let dx = -12; dx <= 12; dx += 2.2) {
      addBox(this.scene, 1.1, 0.02, 0.14, new THREE.MeshBasicMaterial({ color: 0xfacc15 }), dx, 0.04, -8.6);
    }

    // Prédios do outro lado da rua
    const bColors = [0xd6c7b2, 0xc7d2df, 0xd8b4a0, 0xc4d4c5, 0xd4c5d8];
    [-9.5, -5.0, -0.4, 4.2, 9.0].forEach((bx, idx) => {
      const bh = 5.5 + (idx % 3) * 2.2;
      addBox(this.scene, 3.9, bh, 2.6, new THREE.MeshStandardMaterial({ color: bColors[idx], roughness: 0.88 }), bx, bh / 2, -13.6);
      for (let wy = 1.6; wy < bh - 0.8; wy += 1.35) {
        [-1.0, 0, 1.0].forEach((wx) => addBox(this.scene, 0.55, 0.72, 0.08, new THREE.MeshBasicMaterial({ color: 0x64748b }), bx + wx, wy, -12.28));
      }
    });

    // Pedestres pixel art andando na calçada
    const pedSpecs = [
      { coat: '#2563eb', hair: '#3b2414', x: -7, spd: 1.15, z: -4.9 },
      { coat: '#dc2626', hair: '#1e293b', x: 4, spd: -0.95, z: -5.5 },
      { coat: '#059669', hair: '#78350f', x: -1, spd: 0.85, z: -5.2 },
      { coat: '#d97706', hair: '#0f172a', x: 8, spd: -1.25, z: -4.8 },
    ];
    for (const p of pedSpecs) {
      const mat = new THREE.MeshBasicMaterial({ map: createPedestrianTex(p.coat, p.hair), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.45), mat);
      mesh.position.set(p.x, 0.78, p.z);
      if (p.spd < 0) mesh.scale.x = -1;
      this.scene.add(mesh);
      this.walkers.push({ mesh, spd: p.spd, baseY: 0.78, phase: Math.random() * 6 });
    }

    // Carros pixel art passando na rua
    const carSpecs = [
      { col: '#facc15', x: -10, spd: 4.8, z: -7.4 },
      { col: '#3b82f6', x: 6, spd: -5.4, z: -9.8 },
      { col: '#ef4444', x: -2, spd: 3.9, z: -7.5 },
    ];
    for (const c of carSpecs) {
      const mat = new THREE.MeshBasicMaterial({ map: createCarTex(c.col), transparent: true, alphaTest: 0.5, side: THREE.DoubleSide });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.45), mat);
      mesh.position.set(c.x, 0.76, c.z);
      if (c.spd < 0) mesh.scale.x = -1;
      this.scene.add(mesh);
      this.cars.push({ mesh, spd: c.spd });
    }
  }

  _buildMidgroundCoworkers() {
    const deskWood = new THREE.MeshStandardMaterial({ map: createWoodDeskTex(), roughness: 0.8 });
    const darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    const plantTex = createPlantTex();

    // 3 mesas vizinhas com monitores acesos e colegas pixel-art trabalhando
    const spots = [
      { x: -2.45, z: -1.45, shirt: '#3b82f6', hair: '#3b2414', screen: '#38bdf8' },
      { x: 0.25, z: -2.05, shirt: '#10b981', hair: '#1e293b', screen: '#34d399' },
      { x: 2.55, z: -1.45, shirt: '#f59e0b', hair: '#7c2d12', screen: '#fbbf24' },
    ];
    for (const s of spots) {
      addBox(this.scene, 1.55, 0.06, 0.75, deskWood, s.x, 0.78, s.z);
      addBox(this.scene, 0.07, 0.76, 0.65, darkMat, s.x - 0.7, 0.38, s.z);
      addBox(this.scene, 0.07, 0.76, 0.65, darkMat, s.x + 0.7, 0.38, s.z);
      // Monitor aceso
      addBox(this.scene, 0.56, 0.38, 0.05, darkMat, s.x, 1.08, s.z - 0.2);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.32), new THREE.MeshBasicMaterial({ map: createMonitorTex(s.screen) }));
      scr.position.set(s.x, 1.08, s.z - 0.17);
      this.scene.add(scr);

      // Sprite 2D do colega trabalhando
      const frames = createCoworkerFrames(s.shirt, s.hair);
      const mat = new THREE.MeshStandardMaterial({ map: frames[0], transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
      const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 1.15), mat);
      sp.position.set(s.x, 0.92, s.z + 0.28);
      this.scene.add(sp);
      this.coworkers.push({ mesh: sp, mat, frames, timer: Math.random() * 0.5, frame: 0 });
    }

    // Plantas pixel-art decorativas
    const plantMat = new THREE.MeshStandardMaterial({ map: plantTex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 });
    [[-3.9, -2.8], [3.9, -2.8], [-3.8, 0.2]].forEach(([px, pz]) => {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 1.12), plantMat);
      pl.position.set(px, 0.58, pz);
      this.scene.add(pl);
    });
  }

  _tagDesk(group, id, baseY, tipYOffset = 0.22) {
    group.traverse((obj) => {
      if (obj.isMesh) {
        obj.userData.deskId = id;
        this.interactive.push(obj);
      }
    });
    this.deskGroups[id] = { group, baseY, tipYOffset };
  }

  _buildPlayerDesk() {
    const deskY = 0.86;
    const deskWood = new THREE.MeshStandardMaterial({ map: createWoodDeskTex(), roughness: 0.72 });
    const darkMetal = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.3 });
    addBox(this.scene, 3.8, 0.08, 1.45, deskWood, 0, deskY, 1.2);
    addBox(this.scene, 0.1, 0.84, 1.2, darkMetal, -1.75, 0.42, 1.2);
    addBox(this.scene, 0.1, 0.84, 1.2, darkMetal, 1.75, 0.42, 1.2);

    // Plaquinha decorativa com o nome do escritório
    this.nameplateTex = createNameplateTex('Meu Escritório');
    const np = new THREE.Group();
    np.position.set(0, deskY + 0.095, 0.74);
    addBox(np, 0.62, 0.13, 0.06, new THREE.MeshStandardMaterial({ color: 0x3b2414, roughness: 0.7 }), 0, 0, 0);
    const plateFace = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.11), new THREE.MeshBasicMaterial({ map: this.nameplateTex }));
    plateFace.position.set(0, 0, 0.032);
    np.add(plateFace);
    this.scene.add(np);

    // 1. PILHA DE PAPELADA (Ordens de Serviço)
    const gContracts = new THREE.Group();
    gContracts.position.set(-0.92, deskY + 0.04, 1.18);
    const paperMat = new THREE.MeshStandardMaterial({ map: createPaperTex(), roughness: 0.85 });
    for (let i = 0; i < 4; i++) {
      const sheet = addBox(gContracts, 0.42, 0.014, 0.52, paperMat.clone(), (i - 1.5) * 0.012, i * 0.015, (i % 2) * 0.01);
      sheet.rotation.y = (i - 1.5) * 0.06;
    }
    addBox(gContracts, 0.03, 0.03, 0.36, new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.5 }), 0.24, 0.025, 0.05).rotation.y = 0.28;
    this.scene.add(gContracts);
    this._tagDesk(gContracts, 'contracts', deskY + 0.04, 0.24);

    // 2. TELEFONE DO ESCRITÓRIO
    const gPhone = new THREE.Group();
    gPhone.position.set(-0.34, deskY + 0.04, 1.06);
    const phoneMat = new THREE.MeshStandardMaterial({ color: 0x263142, roughness: 0.48, metalness: 0.2 });
    addBox(gPhone, 0.34, 0.1, 0.32, phoneMat, 0, 0.05, 0);
    this.phoneHandset = addBox(gPhone, 0.38, 0.07, 0.1, new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4 }), 0, 0.14, -0.05);
    this.phoneLed = addBox(gPhone, 0.06, 0.025, 0.06, new THREE.MeshBasicMaterial({ color: 0x22c55e }), 0.11, 0.105, 0.08);
    this.scene.add(gPhone);
    this._tagDesk(gPhone, 'phone', deskY + 0.04, 0.28);

    // 3. PASTA OFICIAL (Alvarás & Equipamentos)
    const gPermits = new THREE.Group();
    gPermits.position.set(0.36, deskY + 0.04, 1.08);
    gPermits.rotation.y = -0.14;
    addBox(gPermits, 0.44, 0.06, 0.52, new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.65 }), 0, 0.03, 0);
    addBox(gPermits, 0.14, 0.015, 0.14, new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.3 }), 0, 0.065, 0.04);
    this.scene.add(gPermits);
    this._tagDesk(gPermits, 'permits', deskY + 0.04, 0.24);

    // 4. CAIXA DE ENTRADA (Feedbacks & Classificação)
    const gFeedback = new THREE.Group();
    gFeedback.position.set(0.96, deskY + 0.04, 1.16);
    gFeedback.rotation.y = -0.22;
    const trayMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.35 });
    addBox(gFeedback, 0.44, 0.02, 0.52, trayMat, 0, 0.01, 0);
    addBox(gFeedback, 0.03, 0.11, 0.52, trayMat, -0.21, 0.06, 0);
    addBox(gFeedback, 0.03, 0.11, 0.52, trayMat, 0.21, 0.06, 0);
    addBox(gFeedback, 0.44, 0.11, 0.03, trayMat, 0, 0.06, -0.25);
    addBox(gFeedback, 0.36, 0.04, 0.42, new THREE.MeshStandardMaterial({ color: 0xfef3c7, roughness: 0.85 }), 0, 0.04, 0.02);
    this.feedbackPip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    this.feedbackPip.position.set(0.18, 0.15, 0.18);
    this.feedbackPip.visible = false;
    gFeedback.add(this.feedbackPip);
    this.scene.add(gFeedback);
    this._tagDesk(gFeedback, 'feedback', deskY + 0.04, 0.28);
  }

  setActive(isActive) { this.active = isActive; if (isActive) this.resize(); }
  setOfficeName(name) { updateNameplateTex(this.nameplateTex, name); }
  setAlerts({ phoneRinging, unreadFeedbacks }) {
    this.alerts = { phoneRinging: Boolean(phoneRinging), unreadFeedbacks: unreadFeedbacks || 0 };
    if (this.feedbackPip) this.feedbackPip.visible = this.alerts.unreadFeedbacks > 0;
  }

  _projectTooltip(id) {
    const entry = this.deskGroups[id];
    if (!entry) return null;
    const v = entry.group.position.clone();
    v.y += entry.tipYOffset;
    v.project(this.camera);
    const rect = this.renderer.domElement.getBoundingClientRect();
    return { id, x: (v.x * 0.5 + 0.5) * rect.width, y: (-v.y * 0.5 + 0.5) * rect.height };
  }

  _bindEvents() {
    const dom = this.renderer.domElement;
    dom.addEventListener('pointermove', (e) => {
      if (!this.active) return;
      const rect = dom.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -((e.clientY - rect.top) / rect.height) * 2 + 1;
      this.mouseTarget.x = nx;
      this.mouseTarget.y = ny;

      this.ndc.set(nx, ny);
      this.raycaster.setFromCamera(this.ndc, this.camera);
      const hits = this.raycaster.intersectObjects(this.interactive, false);
      const nextId = hits.length ? hits[0].object.userData.deskId : null;
      this.hoveredId = nextId;
      dom.style.cursor = nextId ? 'pointer' : 'default';
      this.callbacks.onHover(nextId ? this._projectTooltip(nextId) : null);
    });

    dom.addEventListener('pointerleave', () => {
      this.hoveredId = null;
      this.callbacks.onHover(null);
    });

    dom.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || !this.active || !this.hoveredId) return;
      this.callbacks.onSelect(this.hoveredId);
    });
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
    this.time += dt;

    // Paralaxe suave da câmera em 1ª pessoa seguindo o mouse
    const k = Math.min(1, dt * 5.5);
    this.mouseSmooth.x += (this.mouseTarget.x - this.mouseSmooth.x) * k;
    this.mouseSmooth.y += (this.mouseTarget.y - this.mouseSmooth.y) * k;
    this.camera.position.set(this.mouseSmooth.x * 0.22, 1.58 + this.mouseSmooth.y * 0.07, 2.28);
    this.camera.lookAt(this.mouseSmooth.x * 0.34, 1.15 + this.mouseSmooth.y * 0.14, -1.8);

    // Destaque sutil no hover dos 4 objetos da mesa
    for (const [id, entry] of Object.entries(this.deskGroups)) {
      const targetY = entry.baseY + (id === this.hoveredId ? 0.032 : 0);
      entry.group.position.y += (targetY - entry.group.position.y) * Math.min(1, dt * 12);
    }

    // Tremor do telefone + LED piscando quando há ligação nova
    if (this.alerts.phoneRinging) {
      const ringBurst = Math.sin(this.time * 4.5) > 0.25;
      this.phoneHandset.rotation.z = ringBurst ? Math.sin(this.time * 48) * 0.09 : 0;
      this.phoneLed.material.color.setHex(ringBurst ? 0xfbbf24 : 0x22c55e);
    } else {
      this.phoneHandset.rotation.z = 0;
      this.phoneLed.material.color.setHex(0x16a34a);
    }

    // Animação dos colegas digitando
    for (const cw of this.coworkers) {
      cw.timer += dt;
      if (cw.timer >= 0.45) {
        cw.timer = 0;
        cw.frame = 1 - cw.frame;
        cw.mat.map = cw.frames[cw.frame];
      }
      cw.mesh.position.y = 0.92 + Math.sin(this.time * 2.4 + cw.mesh.position.x) * 0.012;
    }

    // Pedestres e carros passando na rua pela janela
    for (const w of this.walkers) {
      w.mesh.position.x += w.spd * dt;
      w.mesh.position.y = w.baseY + Math.abs(Math.sin(this.time * 6 + w.phase)) * 0.045;
      if (w.spd > 0 && w.mesh.position.x > 13) w.mesh.position.x = -13;
      if (w.spd < 0 && w.mesh.position.x < -13) w.mesh.position.x = 13;
    }
    for (const c of this.cars) {
      c.mesh.position.x += c.spd * dt;
      if (c.spd > 0 && c.mesh.position.x > 15) c.mesh.position.x = -15;
      if (c.spd < 0 && c.mesh.position.x < -15) c.mesh.position.x = 15;
    }

    this.renderer.render(this.scene, this.camera);
  }
}
