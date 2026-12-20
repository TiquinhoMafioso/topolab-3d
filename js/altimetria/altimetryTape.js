import * as THREE from 'three';

/**
 * AltimetryVerticalTape — Trena vertical graduada 3D para medir a altura real
 * do instrumento (`hᵢ`, do solo sob o eixo do tripé até o centro óptico da luneta)
 * na Fase 02 — Altimetria (`altimetria-pratica.html`).
 */

function createVerticalTapeTexture() {
  const c = document.createElement('canvas');
  c.width = 24;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 24, 128);
  ctx.fillStyle = '#1e293b';
  // Marcas de graduação (traço maior a cada 10 cm, menor a cada 5 cm)
  for (let y = 0; y < 128; y += 8) {
    const isMajor = y % 16 === 0;
    ctx.fillRect(0, y, isMajor ? 14 : 8, isMajor ? 2.5 : 1.5);
  }
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(19, 0, 5, 128);

  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.repeat.set(1, 3);
  return tex;
}

export class AltimetryVerticalTape {
  constructor(scene) {
    this.active = false;
    this.animT = 0;
    this.group = new THREE.Group();
    this.group.visible = false;

    const tapeTex = createVerticalTapeTexture();
    const tapeMat = new THREE.MeshStandardMaterial({
      map: tapeTex,
      roughness: 0.55,
      emissive: 0x3b2c04,
      emissiveIntensity: 0.25,
    });
    const metalMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.65, roughness: 0.3 });
    const reelMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.65 });

    // Carretel apoiado no solo sob o eixo central do tripé
    this.reel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 12), reelMat);
    this.reel.rotation.z = Math.PI / 2;
    this.reel.position.set(0.08, 0.11, 0);
    this.reel.castShadow = true;
    this.group.add(this.reel);

    // Fita vertical graduada (escala Y dinâmica = hᵢ)
    this.tapeMesh = new THREE.Mesh(new THREE.BoxGeometry(0.048, 1.0, 0.014), tapeMat);
    this.tapeMesh.position.set(0, 0.5, 0);
    this.tapeMesh.castShadow = true;
    this.group.add(this.tapeMesh);

    // Ponteira metálica no topo (eixo da luneta) e disco no solo
    this.topTip = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.025, 0.04), metalMat);
    this.group.add(this.topTip);

    this.baseDot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.08, 0.08, 0.015, 12),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 })
    );
    this.baseDot.position.set(0, 0.01, 0);
    this.group.add(this.baseDot);

    scene.add(this.group);
  }

  isActive() {
    return this.active;
  }

  show(station, hi) {
    if (!station) return false;
    this.active = true;
    this.animT = 0;
    this.group.visible = true;
    this._applyPose(station, hi, 0.08);
    return true;
  }

  hide() {
    this.active = false;
    this.group.visible = false;
  }

  toggle(station, hi) {
    if (this.active) {
      this.hide();
      return false;
    }
    return this.show(station, hi);
  }

  update(dt, station, hi) {
    if (!this.active) return;
    if (!station) {
      this.hide();
      return;
    }
    this.animT = Math.min(1, this.animT + dt * 4.5);
    const ease = 1 - Math.pow(1 - this.animT, 3);
    this._applyPose(station, hi, Math.max(0.05, hi * ease));
  }

  _applyPose(station, hi, curH) {
    this.group.position.set(station.x, station.y, station.z);
    this.tapeMesh.scale.y = curH;
    this.tapeMesh.position.y = curH * 0.5;
    this.topTip.position.y = curH;
    if (this.tapeMesh.material.map) {
      this.tapeMesh.material.map.repeat.set(1, Math.max(1, curH * 2.2));
    }
  }
}
