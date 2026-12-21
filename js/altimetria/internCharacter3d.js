import * as THREE from 'three';

/**
 * InternCharacter3D — Modelo 3D procedural do Estagiário Lucas em estilo chibi / toy-art fosco
 * (mesmo universo visual de `badNorthCharacter.js`, ~1,60 m, capacete branco, colete azul/laranja,
 * mochila menor, mão bloqueadora de mira e abelhinha low-poly orbital).
 */

const matStd = (color, roughness = 0.8, metalness = 0.06, extra = {}) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });

export class InternCharacter3D {
  constructor() {
    this.group = new THREE.Group();
    this.bodyPivot = new THREE.Group();
    this.group.add(this.bodyPivot);

    this.cycle = 0;
    this.idleT = 0;
    this.beeAngle = 0;

    this.m = {
      helmet: matStd(0xf8fafc, 0.72, 0.08, { flatShading: true }),
      strap: matStd(0x38bdf8, 0.76, 0.08),
      vest: matStd(0x2563eb, 0.82, 0.05),
      trim: matStd(0xfb923c, 0.80, 0.05),
      stripe: matStd(0xe2e8f0, 0.72, 0.14),
      shirt: matStd(0xe2e8f0, 0.85, 0.03),
      pants: matStd(0x475569, 0.86, 0.04),
      boot: matStd(0x6b4c35, 0.84, 0.06),
      skin: matStd(0xf5cfb3, 0.78, 0.02),
      blush: matStd(0xf4a29b, 0.85, 0.0, { transparent: true, opacity: 0.5 }),
      hair: matStd(0x5c3c24, 0.82, 0.04),
      eye: matStd(0x1f1916, 0.35, 0.08),
      white: matStd(0xffffff, 0.65, 0.02),
      pack: matStd(0x0284c7, 0.84, 0.05),
      packPocket: matStd(0xf59e0b, 0.84, 0.04),
      beeYellow: matStd(0xfacc15, 0.65, 0.05),
      beeBlack: matStd(0x18181b, 0.7, 0.05),
      wing: matStd(0xf8fafc, 0.4, 0.05, { transparent: true, opacity: 0.78 }),
    };

    this._buildShadow();
    this._buildLegs();
    this._buildTorso();
    this._buildBackpack();
    this._buildArms();
    this._buildHeadAndHelmet();
    this._buildBee();
    this._buildHandBlocker();
  }

  _part(parent, geo, mat, x, y, z, cast = true) {
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = cast;
    parent.add(mesh);
    return mesh;
  }

  _buildShadow() {
    const sh = new THREE.Mesh(
      new THREE.CircleGeometry(0.4, 16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.26 })
    );
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.035;
    this.group.add(sh);
  }

  _buildLegs() {
    const makeLeg = (sx) => {
      const leg = new THREE.Group();
      leg.position.set(sx, 0.41, 0);
      this._part(leg, new THREE.CylinderGeometry(0.10, 0.09, 0.27, 10), this.m.pants, 0, -0.14, 0);
      this._part(leg, new THREE.BoxGeometry(0.14, 0.10, 0.22), this.m.boot, 0, -0.34, 0.03);
      this.bodyPivot.add(leg);
      return leg;
    };
    this.leftLeg = makeLeg(0.12);
    this.rightLeg = makeLeg(-0.12);
  }

  _buildTorso() {
    this.torsoPivot = new THREE.Group();
    this.torsoPivot.position.set(0, 0.41, 0);
    this.bodyPivot.add(this.torsoPivot);

    // Camisa clara + colete azul de estagiário com faixa refletiva e detalhes laranja
    this._part(this.torsoPivot, new THREE.CylinderGeometry(0.21, 0.23, 0.44, 12), this.m.shirt, 0, 0.22, 0);
    this._part(this.torsoPivot, new THREE.CylinderGeometry(0.225, 0.245, 0.36, 12), this.m.vest, 0, 0.20, 0);
    this._part(this.torsoPivot, new THREE.CylinderGeometry(0.242, 0.246, 0.055, 12), this.m.stripe, 0, 0.14, 0, false);
    this._part(this.torsoPivot, new THREE.BoxGeometry(0.08, 0.05, 0.28), this.m.trim, -0.14, 0.40, 0);
    this._part(this.torsoPivot, new THREE.BoxGeometry(0.08, 0.05, 0.28), this.m.trim, 0.14, 0.40, 0);
    // Crachá laranja de estagiário no peito (+Z)
    this._part(this.torsoPivot, new THREE.BoxGeometry(0.09, 0.11, 0.02), this.m.trim, 0.09, 0.29, 0.23, false);
  }

  _buildBackpack() {
    const pk = new THREE.Group();
    pk.position.set(0, 0.22, -0.25);
    this._part(pk, new THREE.BoxGeometry(0.28, 0.30, 0.13), this.m.pack, 0, 0, 0);
    this._part(pk, new THREE.BoxGeometry(0.20, 0.12, 0.05), this.m.packPocket, 0, -0.05, -0.08);
    this.torsoPivot.add(pk);
  }

  _buildArms() {
    const makeArm = (sx) => {
      const arm = new THREE.Group();
      arm.position.set(sx, 0.37, 0);
      this._part(arm, new THREE.CylinderGeometry(0.072, 0.064, 0.27, 8), this.m.shirt, 0, -0.13, 0);
      this._part(arm, new THREE.SphereGeometry(0.072, 10, 8), this.m.skin, 0, -0.29, 0);
      this.torsoPivot.add(arm);
      return arm;
    };
    this.leftArm = makeArm(0.27);
    this.rightArm = makeArm(-0.27);
  }

  _buildHeadAndHelmet() {
    this.headPivot = new THREE.Group();
    this.headPivot.position.set(0, 0.46, 0);
    this.torsoPivot.add(this.headPivot);

    // Cabeça chibi arredondada + orelhas
    this._part(this.headPivot, new THREE.SphereGeometry(0.32, 16, 14), this.m.skin, 0, 0.32, 0);
    this._part(this.headPivot, new THREE.SphereGeometry(0.065, 8, 8), this.m.skin, 0.31, 0.30, 0, false);
    this._part(this.headPivot, new THREE.SphereGeometry(0.065, 8, 8), this.m.skin, -0.31, 0.30, 0, false);

    // Cabelo castanho + franja curiosa
    this._part(this.headPivot, new THREE.SphereGeometry(0.33, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56), this.m.hair, 0, 0.35, -0.03);
    this._part(this.headPivot, new THREE.BoxGeometry(0.34, 0.09, 0.10), this.m.hair, 0, 0.48, 0.24, false);

    // Rosto curioso (olhos brilhantes, sobrancelhas arqueadas, bochechas e sorriso pequeno)
    [-0.105, 0.105].forEach((ex) => {
      this._part(this.headPivot, new THREE.SphereGeometry(0.046, 10, 8), this.m.eye, ex, 0.33, 0.285, false);
      this._part(this.headPivot, new THREE.SphereGeometry(0.015, 6, 6), this.m.white, ex + 0.015, 0.348, 0.32, false);
      this._part(this.headPivot, new THREE.BoxGeometry(0.09, 0.022, 0.02), this.m.hair, ex, 0.415, 0.285, false);
      this._part(this.headPivot, new THREE.SphereGeometry(0.042, 8, 6), this.m.blush, ex * 1.55, 0.265, 0.265, false);
    });
    this._part(this.headPivot, new THREE.TorusGeometry(0.036, 0.011, 6, 10, Math.PI), this.m.hair, 0, 0.24, 0.30, false).rotation.z = Math.PI;

    // Capacete branco de estagiário com aba e faixa azul-clara
    const helm = new THREE.Group();
    helm.position.set(0, 0.45, 0);
    this._part(helm, new THREE.SphereGeometry(0.365, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.54), this.m.helmet, 0, 0, 0);
    this._part(helm, new THREE.BoxGeometry(0.11, 0.09, 0.44), this.m.helmet, 0, 0.34, 0);
    this._part(helm, new THREE.CylinderGeometry(0.385, 0.40, 0.038, 12), this.m.helmet, 0, 0.02, 0.05);
    this._part(helm, new THREE.CylinderGeometry(0.372, 0.376, 0.045, 12), this.m.strap, 0, 0.09, 0, false);
    this.headPivot.add(helm);
  }

  _buildBee() {
    this.beeGroup = new THREE.Group();
    this.beeGroup.visible = false;
    this.headPivot.add(this.beeGroup);

    const bee = new THREE.Group();
    this.beeMesh = bee;
    this._part(bee, new THREE.SphereGeometry(0.075, 8, 6), this.m.beeYellow, 0, 0, 0, false).scale.set(1.2, 0.85, 0.85);
    this._part(bee, new THREE.CylinderGeometry(0.068, 0.068, 0.035, 8), this.m.beeBlack, 0.01, 0, 0, false).rotation.z = Math.PI / 2;
    this._part(bee, new THREE.CylinderGeometry(0.058, 0.058, 0.03, 8), this.m.beeBlack, -0.05, 0, 0, false).rotation.z = Math.PI / 2;
    this.wingL = this._part(bee, new THREE.BoxGeometry(0.05, 0.012, 0.11), this.m.wing, 0, 0.065, 0.06, false);
    this.wingR = this._part(bee, new THREE.BoxGeometry(0.05, 0.012, 0.11), this.m.wing, 0, 0.065, -0.06, false);
    this.beeGroup.add(bee);
  }

  /** Mão 3D posicionável na frente da régua graduada durante a travessura `hand`. */
  _buildHandBlocker() {
    this.handBlocker = new THREE.Group();
    this.handBlocker.visible = false;
    // Palma + 4 dedinhos chibi bem visíveis na ocular bloqueando a leitura
    this._part(this.handBlocker, new THREE.BoxGeometry(0.24, 0.22, 0.07), this.m.skin, 0, 0, 0, false);
    [-0.085, -0.03, 0.03, 0.085].forEach((fx, i) => {
      const len = i === 1 || i === 2 ? 0.15 : 0.12;
      this._part(this.handBlocker, new THREE.CylinderGeometry(0.026, 0.028, len, 7), this.m.skin, fx, 0.14, 0, false);
    });
    this._part(this.handBlocker, new THREE.CylinderGeometry(0.028, 0.03, 0.11, 7), this.m.skin, -0.14, 0.02, 0, false).rotation.z = 0.65;
    this.torsoPivot.add(this.handBlocker);
  }

  setWet(active) { this.isWet = Boolean(active); }

  update(dt, { mode = 'idle', prank = null, startleT = 0, handWorldOffsetY = 1.6 } = {}) {
    this.idleT += dt;
    const isSwim = mode === 'swim';
    const isMoving = isSwim || mode === 'walk' || mode === 'hurry' || prank === 'bee';
    const speedFreq = isSwim ? 13.5 : (mode === 'hurry' || prank === 'bee' ? 14.0 : 7.4);
    if (isMoving) this.cycle += dt * speedFreq;

    // Tremor rápido ocasional quando molhado em terra firme (não afeta a Mira Falante)
    let shiver = 0;
    if (this.isWet && !isSwim && mode === 'hold_mira' && !prank) {
      if (this.shiverT > 0) {
        this.shiverT = Math.max(0, this.shiverT - dt);
        shiver = Math.sin(this.idleT * 46) * 0.055;
      } else if ((this.shiverCd = (this.shiverCd ?? 4.0) - dt) <= 0) {
        this.shiverT = 0.36;
        this.shiverCd = 4.2 + Math.random() * 3.0;
      }
    }

    // Pulinho cômico de susto ao ouvir o grito [G]
    const hopY = startleT > 0 ? Math.sin(startleT * Math.PI) * 0.45 : 0;
    const walkBob = isSwim
      ? Math.sin(this.cycle * 0.5) * 0.045
      : isMoving ? Math.abs(Math.sin(this.cycle)) * (mode === 'hurry' ? 0.09 : 0.045) : Math.sin(this.idleT * 2.6) * 0.015;
    this.bodyPivot.position.y = walkBob + hopY;

    // Pernas
    const legAmp = isSwim ? 0.65 : prank === 'bee' ? 0.85 : mode === 'hurry' ? 0.72 : mode === 'walk' ? 0.46 : 0;
    this.leftLeg.rotation.x = isMoving ? Math.sin(this.cycle) * legAmp + (isSwim ? 0.55 : 0) : 0;
    this.rightLeg.rotation.x = isMoving ? -Math.sin(this.cycle) * legAmp + (isSwim ? 0.55 : 0) : 0;

    // Tronco e cabeça
    this.torsoPivot.rotation.x = isSwim ? 0.72 : (mode === 'hurry' ? 0.18 : (mode === 'poke_tripod' || mode === 'leveling' ? 0.24 : 0));
    this.torsoPivot.rotation.z = isSwim ? Math.sin(this.cycle) * 0.16 : (prank === 'sway' ? Math.sin(this.idleT * 3.1) * 0.12 : shiver);

    if (isSwim) {
      this.headPivot.rotation.x = -0.62;
      this.headPivot.rotation.y = Math.sin(this.cycle * 0.5) * 0.14;
    } else if (mode === 'look_sky') {
      this.headPivot.rotation.x = -0.68 + Math.sin(this.idleT * 1.4) * 0.07;
      this.headPivot.rotation.y = Math.sin(this.idleT * 0.9) * 0.32;
    } else if (prank === 'bee') {
      this.headPivot.rotation.x = -0.18;
      this.headPivot.rotation.y = Math.sin(this.idleT * 12) * 0.4;
    } else {
      this.headPivot.rotation.x = startleT > 0 ? -0.25 : 0;
      this.headPivot.rotation.y = shiver ? shiver * 1.6 : (mode === 'idle' ? Math.sin(this.idleT * 1.1) * 0.28 : 0);
    }

    // Braços
    if (isSwim) {
      this.leftArm.rotation.set(-1.75 + Math.sin(this.cycle) * 0.95, 0, 0.32);
      this.rightArm.rotation.set(-1.75 - Math.sin(this.cycle) * 0.95, 0, -0.32);
    } else if (startleT > 0) {
      this.leftArm.rotation.set(-2.2, 0, 0.4);
      this.rightArm.rotation.set(-2.2, 0, -0.4);
    } else if (mode === 'poke_tripod' || mode === 'leveling') {
      this.leftArm.rotation.set(-1.15 + Math.sin(this.idleT * 10) * 0.18, 0, -0.22);
      this.rightArm.rotation.set(-1.15 - Math.sin(this.idleT * 10) * 0.18, 0, 0.22);
    } else if (mode === 'hold_mira') {
      this.leftArm.rotation.set(-1.25, 0, -0.22);
      this.rightArm.rotation.set(prank === 'hand' ? -2.35 : -1.25, 0, prank === 'hand' ? 0.15 : 0.22);
    } else if (isMoving) {
      const armAmp = mode === 'hurry' || prank === 'bee' ? 0.78 : 0.42;
      this.leftArm.rotation.set(-Math.sin(this.cycle) * armAmp, 0, prank === 'bee' ? 0.55 : 0);
      this.rightArm.rotation.set(Math.sin(this.cycle) * armAmp, 0, prank === 'bee' ? -0.55 : 0);
    } else {
      this.leftArm.rotation.set(0, 0, 0.08);
      this.rightArm.rotation.set(0, 0, -0.08);
    }

    // Abelhinha orbital
    const showBee = prank === 'bee';
    this.beeGroup.visible = showBee;
    if (showBee) {
      this.beeAngle += dt * 7.8;
      this.beeMesh.position.set(
        Math.cos(this.beeAngle) * 0.54,
        0.58 + Math.sin(this.beeAngle * 2.1) * 0.14,
        Math.sin(this.beeAngle) * 0.54
      );
      this.beeMesh.rotation.y = -this.beeAngle;
      const flap = Math.sin(this.idleT * 52) * 0.55;
      this.wingL.rotation.x = flap;
      this.wingR.rotation.x = -flap;
    }

    // Mão bloqueando a face da Mira Falante
    this.handBlocker.visible = mode === 'hold_mira' && prank === 'hand';
    if (this.handBlocker.visible) {
      const localY = Math.max(0.55, Math.min(2.6, handWorldOffsetY - 0.41));
      this.handBlocker.position.set(Math.sin(this.idleT * 2.8) * 0.04, localY, 0.58);
      this.handBlocker.rotation.z = Math.sin(this.idleT * 3.4) * 0.14;
    }
  }
}
