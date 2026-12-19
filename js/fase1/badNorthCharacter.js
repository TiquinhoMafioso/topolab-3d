import * as THREE from 'three';

/**
 * BadNorthCharacter — Topógrafo 3D procedural em estilo chibi / toy-art estilizado:
 *  - Proporção chibi (~1,72 m totais, cabeça ~44% da altura) com acabamento fosco suave
 *  - Capacete facetado com lanterna frontal + faixa, cabelo em blocos, rosto amigável minimalista
 *  - Camisa azul-marinho, colete refletivo em V com faixas prata, rádio no ombro direito
 *  - Mochila cáqui com bolsos/fivelas + rolo de planta diagonal, prancheta na mão esquerda
 *  - Animações de caminhada, respiração idle, pulo com squash & stretch e skins da Loja
 */

const SKIN_PALETTES = {
  default: { helmet: 0xfacc15, vest: 0xf97316, stripe: 0xdbe3eb },
  skin_eng: { helmet: 0xf8fafc, vest: 0x2563eb, stripe: 0xe2e8f0 },
  skin_neon: { helmet: 0xbef264, vest: 0x16a34a, stripe: 0xfef08a },
};

const matStd = (color, roughness = 0.8, metalness = 0.06, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export class BadNorthCharacter {
  constructor(skinId = 'default') {
    this.group = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.group.add(this.bodyPivot);

    this.walkCycle = 0;
    this.idleTime = 0;
    this.squashY = 1;
    this.squashVel = 0;
    this.action = null; // { name: 'write'|'tape'|'install', t: 0, dur: 0.8 }
    this.holdingTape = false;

    this.mats = {
      helmet: matStd(0xfacc15, 0.72, 0.10, { flatShading: true }),
      vest: matStd(0xf97316, 0.80, 0.05),
      stripe: matStd(0xdbe3eb, 0.72, 0.14),
      shirt: matStd(0x34495e, 0.84, 0.05),
      pants: matStd(0x3a424c, 0.85, 0.05),
      cuff: matStd(0x5b6572, 0.84, 0.05),
      boot: matStd(0x8a5a36, 0.82, 0.06),
      sole: matStd(0x3f2a1d, 0.85, 0.05),
      skin: matStd(0xf5cfb3, 0.78, 0.02),
      blush: matStd(0xf19c92, 0.85, 0.0, { transparent: true, opacity: 0.55 }),
      hair: matStd(0x4b3222, 0.82, 0.04),
      eye: matStd(0x231b16, 0.35, 0.08),
      white: matStd(0xffffff, 0.65, 0.02),
      darkGear: matStd(0x323a44, 0.78, 0.12),
      lampLens: matStd(0xfefce8, 0.55, 0.05, { emissive: 0xfef3c7, emissiveIntensity: 0.45 }),
      pack: matStd(0xb0926a, 0.84, 0.04),
      packDark: matStd(0x8c6f4b, 0.84, 0.05),
      strap: matStd(0x6e5338, 0.82, 0.05),
      mapRoll: matStd(0xefe6d2, 0.82, 0.02),
      board: matStd(0xa87c50, 0.80, 0.04),
      metal: matStd(0x94a3b8, 0.55, 0.25),
    };

    this._buildShadow();
    this._buildLegs();
    this._buildTorsoAndVest();
    this._buildBackpack();
    this._buildArms();
    this._buildHeadAndHelmet();
    this.applySkin(skinId);
  }

  _part(parent, geo, mat, x, y, z, cast = true) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = cast;
    m.receiveShadow = false;
    parent.add(m);
    return m;
  }

  _buildShadow() {
    this.shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.44, 18),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.28 })
    );
    this.shadowDisc.rotation.x = -Math.PI / 2;
    this.shadowDisc.position.set(0, 0.04, 0);
    this.group.add(this.shadowDisc);
  }

  _buildLegs() {
    const makeLeg = (sx) => {
      const leg = new THREE.Group();
      leg.position.set(sx, 0.44, 0);
      // Calça cargo cinza-chumbo + bolso lateral sutil + barra dobrada
      this._part(leg, new THREE.CylinderGeometry(0.11, 0.10, 0.28, 10), this.mats.pants, 0, -0.14, 0);
      this._part(leg, new THREE.BoxGeometry(0.05, 0.12, 0.11), this.mats.cuff, Math.sign(sx) * 0.10, -0.14, 0.01);
      this._part(leg, new THREE.CylinderGeometry(0.108, 0.108, 0.06, 10), this.mats.cuff, 0, -0.28, 0);
      // Bota marrom robusta + solado escuro + biqueira arredondada (+Z)
      this._part(leg, new THREE.BoxGeometry(0.16, 0.11, 0.24), this.mats.boot, 0, -0.355, 0.035);
      this._part(leg, new THREE.SphereGeometry(0.08, 8, 8), this.mats.boot, 0, -0.36, 0.13);
      this._part(leg, new THREE.BoxGeometry(0.17, 0.045, 0.26), this.mats.sole, 0, -0.415, 0.04);
      this.bodyPivot.add(leg);
      return leg;
    };
    this.leftLeg = makeLeg(0.13);
    this.rightLeg = makeLeg(-0.13);
  }

  _buildTorsoAndVest() {
    this.torsoGroup = new THREE.Group();
    this.torsoGroup.position.set(0, 0.44, 0);
    this.bodyPivot.add(this.torsoGroup);
    const t = this.torsoGroup;

    // Núcleo da camisa azul-marinho + gola em V no pescoço
    this._part(t, new THREE.CylinderGeometry(0.22, 0.25, 0.48, 12), this.mats.shirt, 0, 0.24, 0);
    this._part(t, new THREE.CylinderGeometry(0.11, 0.13, 0.10, 10), this.mats.skin, 0, 0.49, 0);
    // Golas da camisa saindo no decote V
    const colL = this._part(t, new THREE.BoxGeometry(0.10, 0.07, 0.07), this.mats.shirt, 0.09, 0.47, 0.11);
    colL.rotation.z = -0.35;
    const colR = this._part(t, new THREE.BoxGeometry(0.10, 0.07, 0.07), this.mats.shirt, -0.09, 0.47, 0.11);
    colR.rotation.z = 0.35;

    // Colete refletivo compacto envolvendo o tronco (com abertura V na frente)
    this._part(t, new THREE.CylinderGeometry(0.235, 0.275, 0.37, 12), this.mats.vest, 0, 0.185, 0);
    // Abas superiores do colete nos ombros deixando o V central livre para a camisa
    this._part(t, new THREE.BoxGeometry(0.14, 0.14, 0.34), this.mats.vest, 0.145, 0.41, -0.01);
    this._part(t, new THREE.BoxGeometry(0.14, 0.14, 0.34), this.mats.vest, -0.145, 0.41, -0.01);
    // Zíper frontal discreto
    this._part(t, new THREE.BoxGeometry(0.018, 0.34, 0.02), this.mats.darkGear, 0, 0.17, 0.265, false);

    // Duas faixas refletivas horizontais + faixas verticais nos ombros
    this._part(t, new THREE.CylinderGeometry(0.270, 0.276, 0.055, 12), this.mats.stripe, 0, 0.09, 0, false);
    this._part(t, new THREE.CylinderGeometry(0.252, 0.260, 0.055, 12), this.mats.stripe, 0, 0.23, 0, false);
    [-0.14, 0.14].forEach((sx) => {
      this._part(t, new THREE.BoxGeometry(0.055, 0.22, 0.02), this.mats.stripe, sx, 0.35, 0.24, false);
      this._part(t, new THREE.BoxGeometry(0.055, 0.22, 0.02), this.mats.stripe, sx, 0.35, -0.24, false);
    });

    // Rádio / walkie-talkie escuro preso na alça do ombro direito (-X, +Z) com anteninha
    const radio = new THREE.Group();
    radio.position.set(-0.20, 0.36, 0.23);
    radio.rotation.z = 0.08;
    this._part(radio, new THREE.BoxGeometry(0.08, 0.14, 0.055), this.mats.darkGear, 0, 0, 0);
    this._part(radio, new THREE.BoxGeometry(0.055, 0.04, 0.01), this.mats.metal, 0, 0.025, 0.028, false);
    this._part(radio, new THREE.CylinderGeometry(0.008, 0.01, 0.12, 6), this.mats.darkGear, -0.02, 0.12, 0);
    t.add(radio);
  }

  _buildBackpack() {
    this.packGroup = new THREE.Group();
    this.packGroup.position.set(0, 0.24, -0.28);
    this.torsoGroup.add(this.packGroup);
    const bp = this.packGroup;

    // Corpo da mochila cáqui + tampa superior arredondada
    this._part(bp, new THREE.BoxGeometry(0.36, 0.42, 0.19), this.mats.pack, 0, 0, 0);
    this._part(bp, new THREE.BoxGeometry(0.34, 0.12, 0.21), this.mats.packDark, 0, 0.18, -0.01);
    // Dois bolsos frontais (traseiros no mundo) com tirinhas e fivelas
    this._part(bp, new THREE.BoxGeometry(0.28, 0.14, 0.06), this.mats.packDark, 0, -0.10, -0.11);
    this._part(bp, new THREE.BoxGeometry(0.24, 0.12, 0.05), this.mats.pack, 0, 0.05, -0.10);
    [-0.08, 0.08].forEach((bx) => {
      this._part(bp, new THREE.BoxGeometry(0.032, 0.26, 0.02), this.mats.strap, bx, 0.02, -0.135, false);
      this._part(bp, new THREE.BoxGeometry(0.045, 0.035, 0.028), this.mats.metal, bx, -0.06, -0.14, false);
    });
    // Alças contornando os ombros
    [-0.19, 0.19].forEach((sx) => {
      this._part(this.torsoGroup, new THREE.BoxGeometry(0.055, 0.04, 0.44), this.mats.packDark, sx, 0.48, -0.03);
      this._part(this.torsoGroup, new THREE.BoxGeometry(0.055, 0.24, 0.03), this.mats.packDark, sx, 0.36, 0.20, false);
    });

    // Rolo de planta / mapa bege saindo na diagonal do lado esquerdo (+X) da mochila
    const roll = new THREE.Group();
    roll.position.set(0.22, 0.14, -0.01);
    roll.rotation.z = -0.34;
    this._part(roll, new THREE.CylinderGeometry(0.058, 0.052, 0.48, 12), this.mats.mapRoll, 0, 0.12, 0);
    this._part(roll, new THREE.CylinderGeometry(0.028, 0.028, 0.02, 10), this.mats.strap, 0, 0.36, 0, false);
    bp.add(roll);
  }

  _buildArms() {
    const makeArm = (sx, withClipboard = false) => {
      const arm = new THREE.Group();
      arm.position.set(sx, 0.42, 0.01);
      // Manga azul-escura arredondada + punho + mãozinha
      this._part(arm, new THREE.CapsuleGeometry(0.085, 0.22, 5, 10), this.mats.shirt, 0, -0.16, 0);
      this._part(arm, new THREE.CylinderGeometry(0.082, 0.086, 0.05, 10), this.mats.cuff, 0, -0.29, 0);
      this._part(arm, new THREE.SphereGeometry(0.085, 10, 10), this.mats.skin, 0, -0.36, 0.01);

      if (withClipboard) {
        // Pequena prancheta de campo presa discretamente na mão esquerda (+X)
        const clip = new THREE.Group();
        clip.position.set(0.02, -0.36, 0.11);
        clip.rotation.set(-0.55, -0.25, 0.15);
        this._part(clip, new THREE.BoxGeometry(0.19, 0.25, 0.022), this.mats.board, 0, 0, 0);
        this._part(clip, new THREE.BoxGeometry(0.155, 0.20, 0.008), this.mats.white, 0, -0.01, 0.014, false);
        this._part(clip, new THREE.BoxGeometry(0.075, 0.032, 0.026), this.mats.metal, 0, 0.11, 0.016, false);
        arm.add(clip);
      }

      this.torsoGroup.add(arm);
      return arm;
    };
    this.leftArm = makeArm(0.32, true);
    this.rightArm = makeArm(-0.32, false);
    // Carretel amarelo da trena preso na mão direita (visível ao puxar a trena)
    this.tapeReel = new THREE.Group();
    this.tapeReel.position.set(0, -0.36, 0.08);
    this.tapeReel.visible = false;
    this._part(this.tapeReel, new THREE.CylinderGeometry(0.075, 0.075, 0.045, 12), this.mats.helmet, 0, 0, 0).rotation.z = Math.PI / 2;
    this._part(this.tapeReel, new THREE.CylinderGeometry(0.038, 0.038, 0.052, 10), this.mats.darkGear, 0, 0, 0, false).rotation.z = Math.PI / 2;
    this.rightArm.add(this.tapeReel);
  }

  _buildHeadAndHelmet() {
    this.headGroup = new THREE.Group();
    this.headGroup.position.set(0, 1.24, 0);
    this.bodyPivot.add(this.headGroup);
    const h = this.headGroup;

    // Cabeça chibi grande e arredondada + pequenas orelhas laterais
    const skull = this._part(h, new THREE.SphereGeometry(0.34, 18, 16), this.mats.skin, 0, 0, 0);
    skull.scale.set(1.04, 0.96, 0.98);
    this._part(h, new THREE.SphereGeometry(0.08, 10, 8), this.mats.skin, -0.34, -0.03, -0.02);
    this._part(h, new THREE.SphereGeometry(0.08, 10, 8), this.mats.skin, 0.34, -0.03, -0.02);

    // Rosto amigável minimalista (+Z): olhos brilhantes, ponto de luz, sobrancelhas, rubor e sorriso
    [-0.125, 0.125].forEach((ex) => {
      const eye = this._part(h, new THREE.SphereGeometry(0.048, 10, 10), this.mats.eye, ex, -0.01, 0.315, false);
      eye.scale.set(0.88, 1.15, 0.55);
      this._part(h, new THREE.SphereGeometry(0.014, 6, 6), this.mats.white, ex + 0.015, 0.012, 0.338, false);
      const brow = this._part(h, new THREE.BoxGeometry(0.085, 0.022, 0.02), this.mats.hair, ex, 0.075, 0.318, false);
      brow.rotation.z = ex > 0 ? -0.1 : 0.1;
      const blush = this._part(h, new THREE.SphereGeometry(0.046, 8, 8), this.mats.blush, ex * 1.48, -0.085, 0.285, false);
      blush.scale.set(1.2, 0.65, 0.3);
    });
    const smile = this._part(h, new THREE.TorusGeometry(0.055, 0.011, 6, 12, Math.PI * 0.72), this.mats.hair, 0, -0.10, 0.315, false);
    smile.rotation.z = Math.PI * 1.14;

    // Cabelo castanho escuro em blocos arredondados (volume na nuca -Z + franja frontal +Z)
    this._part(
      h,
      new THREE.SphereGeometry(0.358, 14, 12, Math.PI * 0.92, Math.PI * 1.16, 0.18, Math.PI * 0.66),
      this.mats.hair, 0, 0.01, -0.01
    );
    // Franja fofa saindo por baixo do capacete + costeletas
    [[-0.19, 0.12, 0.25, 0.095], [-0.07, 0.15, 0.29, 0.10], [0.07, 0.15, 0.29, 0.10], [0.19, 0.12, 0.25, 0.095]].forEach(([bx, by, bz, r]) => {
      const tuft = this._part(h, new THREE.SphereGeometry(r, 8, 8), this.mats.hair, bx, by, bz);
      tuft.scale.set(1.15, 0.9, 0.75);
    });
    [-0.31, 0.31].forEach((sx) => {
      this._part(h, new THREE.BoxGeometry(0.07, 0.16, 0.12), this.mats.hair, sx, 0.01, 0.06);
    });

    // Capacete de obra facetado com crista superior, aba frontal, faixa cinza e lanterna
    const helm = new THREE.Group();
    helm.position.set(0, 0.14, 0);
    h.add(helm);

    const dome = this._part(helm, new THREE.SphereGeometry(0.385, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.56), this.mats.helmet, 0, 0, 0);
    dome.scale.set(1.03, 0.94, 1.02);
    // Crista central superior
    this._part(helm, new THREE.BoxGeometry(0.11, 0.08, 0.48), this.mats.helmet, 0, 0.34, 0.0);
    // Aba frontal e borda contornando o casco
    const brim = this._part(helm, new THREE.CylinderGeometry(0.40, 0.42, 0.045, 14), this.mats.helmet, 0, 0.02, 0.065);
    brim.scale.set(1.0, 1.0, 1.12);
    // Faixa elástica cinza escura contornando o capacete + faixa na nuca
    this._part(helm, new THREE.CylinderGeometry(0.392, 0.398, 0.065, 14), this.mats.darkGear, 0, 0.09, 0, false);
    const napeStrap = this._part(helm, new THREE.TorusGeometry(0.30, 0.026, 6, 14, Math.PI), this.mats.darkGear, 0, -0.14, -0.05, false);
    napeStrap.rotation.x = Math.PI * 0.42;
    napeStrap.rotation.z = Math.PI;
    // Lanterna frontal (aro escuro + lente creme luminosa)
    const lamp = new THREE.Group();
    lamp.position.set(0, 0.13, 0.395);
    lamp.rotation.x = 0.12;
    const housing = this._part(lamp, new THREE.CylinderGeometry(0.095, 0.105, 0.09, 12), this.mats.darkGear, 0, 0, 0);
    housing.rotation.x = Math.PI / 2;
    const lens = this._part(lamp, new THREE.CylinderGeometry(0.072, 0.072, 0.025, 12), this.mats.lampLens, 0, 0, 0.042, false);
    lens.rotation.x = Math.PI / 2;
    helm.add(lamp);
  }

  applySkin(skinId = 'default') {
    const pal = SKIN_PALETTES[skinId] || SKIN_PALETTES.default;
    this.mats.helmet.color.setHex(pal.helmet);
    this.mats.vest.color.setHex(pal.vest);
    this.mats.stripe.color.setHex(pal.stripe);
  }

  setSkin(skinId = 'default') {
    this.applySkin(skinId);
  }

  triggerJumpSquash() { this.squashY = 1.22; this.squashVel = 0; }
  triggerLandSquash() { this.squashY = 0.80; this.squashVel = 0; }

  triggerAction(name, dur = 0.85) {
    this.action = { name, t: 0, dur };
    if (name === 'install') { this.squashY = 0.88; this.squashVel = 0; }
  }

  setHoldingTape(active) {
    this.holdingTape = Boolean(active);
    if (this.tapeReel) this.tapeReel.visible = this.holdingTape;
  }

  updateAnim(dt, { moveSpeed = 0, isGrounded = true, airHeight = 0 } = {}) {
    const force = (1 - this.squashY) * 145;
    this.squashVel = (this.squashVel + force * dt) * Math.exp(-11.5 * dt);
    this.squashY = Math.max(0.75, Math.min(1.28, this.squashY + this.squashVel * dt));
    const xzScale = 1 / Math.sqrt(this.squashY);

    let actName = null;
    let actT = 0;
    if (this.action) {
      this.action.t += dt;
      if (this.action.t >= this.action.dur) {
        if (this.action.name === 'install') { this.squashY = 1.12; this.squashVel = 0; }
        this.action = null;
      } else {
        actName = this.action.name;
        actT = this.action.t;
      }
    }

    if (isGrounded && moveSpeed > 0.35) {
      this.walkCycle += dt * moveSpeed * 1.85;
      const s = Math.sin(this.walkCycle);
      this.leftLeg.rotation.x = s * 0.62;
      this.rightLeg.rotation.x = -s * 0.62;
      this.leftArm.rotation.set(-s * 0.42 - 0.14, 0, 0);
      this.rightArm.rotation.set(s * 0.52, 0, 0);
      this.bodyPivot.rotation.z = s * 0.075;
      this.bodyPivot.rotation.x = THREE.MathUtils.lerp(this.bodyPivot.rotation.x, 0.07, dt * 10);
      this.headGroup.rotation.set(THREE.MathUtils.lerp(this.headGroup.rotation.x, 0, dt * 10), 0, -s * 0.045);
      this.packGroup.rotation.z = s * 0.05;
      this.bodyPivot.position.y = Math.abs(Math.cos(this.walkCycle)) * 0.06;
    } else if (!isGrounded) {
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0.34, dt * 10);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, -0.24, dt * 10);
      this.leftArm.rotation.set(THREE.MathUtils.lerp(this.leftArm.rotation.x, -0.65, dt * 10), 0, 0);
      this.rightArm.rotation.set(THREE.MathUtils.lerp(this.rightArm.rotation.x, -0.65, dt * 10), 0, 0);
      this.bodyPivot.rotation.set(THREE.MathUtils.lerp(this.bodyPivot.rotation.x, 0.04, dt * 8), 0, THREE.MathUtils.lerp(this.bodyPivot.rotation.z, 0, dt * 8));
      this.headGroup.rotation.set(0, 0, THREE.MathUtils.lerp(this.headGroup.rotation.z, 0, dt * 8));
      this.bodyPivot.position.y = 0;
    } else {
      this.idleTime += dt;
      const breath = Math.sin(this.idleTime * 2.5) * 0.014;
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, 0, dt * 12);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, 0, dt * 12);
      this.leftArm.rotation.set(THREE.MathUtils.lerp(this.leftArm.rotation.x, -0.18, dt * 10), 0, THREE.MathUtils.lerp(this.leftArm.rotation.z, 0, dt * 10));
      this.rightArm.rotation.set(THREE.MathUtils.lerp(this.rightArm.rotation.x, 0, dt * 10), 0, THREE.MathUtils.lerp(this.rightArm.rotation.z, 0, dt * 10));
      this.bodyPivot.rotation.set(THREE.MathUtils.lerp(this.bodyPivot.rotation.x, 0, dt * 10), 0, THREE.MathUtils.lerp(this.bodyPivot.rotation.z, 0, dt * 10));
      this.headGroup.rotation.set(THREE.MathUtils.lerp(this.headGroup.rotation.x, 0, dt * 10), 0, THREE.MathUtils.lerp(this.headGroup.rotation.z, 0, dt * 10));
      this.packGroup.rotation.z = THREE.MathUtils.lerp(this.packGroup.rotation.z, 0, dt * 10);
      this.headGroup.position.y = 1.24 + breath;
      this.torsoGroup.position.y = 0.44 + breath * 0.55;
      this.bodyPivot.position.y = 0;
    }

    // Sobreposição das animações de ação (caderneta, trena e instalação do teodolito)
    if (actName === 'write') {
      const scribble = Math.sin(actT * 24) * 0.16;
      this.leftArm.rotation.set(-1.12, 0, -0.34);
      this.rightArm.rotation.set(-1.08 + scribble * 0.6, 0, 0.42 + scribble);
      this.headGroup.rotation.x = 0.28 + Math.sin(actT * 10) * 0.04;
    } else if (actName === 'install') {
      const dip = Math.sin((actT / this.action.dur) * Math.PI);
      const work = Math.sin(actT * 22) * 0.24;
      this.bodyPivot.position.y -= dip * 0.15;
      this.bodyPivot.rotation.x = 0.32 * dip;
      this.leftArm.rotation.set(-1.05 + work, 0, -0.18);
      this.rightArm.rotation.set(-1.05 - work, 0, 0.18);
      this.headGroup.rotation.x = 0.22 * dip;
    } else if (this.holdingTape || actName === 'tape') {
      const reach = actName === 'tape' ? Math.sin((actT / this.action.dur) * Math.PI) * 0.28 : 0;
      this.rightArm.rotation.set(-0.82 - reach, 0, 0.08);
      if (actName === 'tape') this.bodyPivot.rotation.x = 0.16 * (reach / 0.28);
    }

    this.bodyPivot.scale.set(xzScale, this.squashY, xzScale);
    const hAir = Math.max(0, airHeight);
    this.shadowDisc.position.y = -hAir + 0.045;
    const sc = 1 / (1 + hAir * 0.42);
    this.shadowDisc.scale.set(sc, sc, 1);
    this.shadowDisc.material.opacity = 0.28 * sc;
  }
}
