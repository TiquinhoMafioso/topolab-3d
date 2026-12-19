import * as THREE from 'three';
import { createSurveyorSpritesheet } from './pixelCharacter.js';

/**
 * PracticePlayer — Personagem topógrafo 2D em pixel art (HD-2D / Dave the Diver)
 * andando em 3ª pessoa sobre o relevo 3D com billboarding cilíndrico no eixo Y,
 * seleção direcional relativa à câmera (Frente/Costas/Esq./Dir.) e ciclo de caminhada.
 */

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function resolveCircle(px, pz, pr, cx, cz, cr) {
  const dx = px - cx;
  const dz = pz - cz;
  const minDist = pr + cr;
  const dSq = dx * dx + dz * dz;
  if (dSq >= minDist * minDist || dSq < 1e-8) return { x: px, z: pz };
  const d = Math.sqrt(dSq);
  return { x: cx + (dx / d) * minDist, z: cz + (dz / d) * minDist };
}

function resolveAABB(px, pz, pr, box) {
  const cx = clamp(px, box.minX, box.maxX);
  const cz = clamp(pz, box.minZ, box.maxZ);
  const dx = px - cx;
  const dz = pz - cz;
  const dSq = dx * dx + dz * dz;
  if (dSq >= pr * pr) return { x: px, z: pz };
  if (dSq > 1e-8) {
    const d = Math.sqrt(dSq);
    return { x: cx + (dx / d) * pr, z: cz + (dz / d) * pr };
  }
  return { x: box.minX - pr, z: pz };
}

export class PracticePlayer {
  constructor(scene) {
    this.group = new THREE.Group();
    this.x = -34;
    this.y = 0;
    this.z = 2;
    this.facingYaw = Math.PI / 2; // olhando para +X (prédio)
    this.radius = 0.42;
    this.speed = 7.8;

    this.walkCycle = 0;
    this.idleTime = 0;
    this.spriteBaseY = 0.9; // metade da altura 1.80 m

    this.sheet = createSurveyorSpritesheet('assets/sprites/topografo.png', 'default');
    this._buildSprite();

    this.group.position.set(this.x, this.y, this.z);
    scene.add(this.group);
  }

  _buildSprite() {
    const mat = new THREE.MeshStandardMaterial({
      map: this.sheet.texture,
      transparent: true,
      alphaTest: 0.5,
      side: THREE.DoubleSide,
      roughness: 0.9,
      metalness: 0.0,
    });

    this.spriteMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 1.80), mat);
    this.spriteMesh.position.set(0, this.spriteBaseY, 0);
    this.spriteMesh.castShadow = true;
    this.spriteMesh.receiveShadow = false;
    this.group.add(this.spriteMesh);

    // Sombra de contato discreta sob os pés para ancorar o sprite 2D no solo 3D
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(0.46, 16),
      new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.3 })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.set(0, 0.105, 0);
    this.group.add(shadowDisc);
  }

  reset(x = -34, z = 2, y = 0) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.facingYaw = Math.PI / 2;
    this.walkCycle = 0;
    this.idleTime = 0;
    this.group.position.set(this.x, this.y, this.z);
    this.spriteMesh.position.y = this.spriteBaseY;
    this.spriteMesh.scale.set(1, 1, 1);
    this.sheet.setFrame(1, 0, false);
  }

  setVisible(vis) {
    this.group.visible = vis;
  }

  /**
   * Posição aproximada da mão do personagem segurando a trena no chão.
   */
  getTapeAnchor2D() {
    return {
      x: this.x + Math.sin(this.facingYaw) * 0.45,
      z: this.z + Math.cos(this.facingYaw) * 0.45,
    };
  }

  /**
   * Atualiza movimento, colisões, billboarding cilíndrico (eixo Y) e quadro do spritesheet.
   */
  update(dt, keys, cameraYaw, cameraPos, colliders, getGroundY = () => 0, canStepTo = () => true) {
    let forward = 0;
    let strafe = 0;
    if (keys.has('w') || keys.has('arrowup')) forward += 1;
    if (keys.has('s') || keys.has('arrowdown')) forward -= 1;
    if (keys.has('d') || keys.has('arrowright')) strafe += 1;
    if (keys.has('a') || keys.has('arrowleft')) strafe -= 1;

    const fwdX = -Math.sin(cameraYaw);
    const fwdZ = -Math.cos(cameraYaw);
    const rightX = Math.cos(cameraYaw);
    const rightZ = -Math.sin(cameraYaw);

    const moving = forward !== 0 || strafe !== 0;
    let moveSpeed = 0;

    if (moving) {
      const len = Math.hypot(forward, strafe);
      forward /= len;
      strafe /= len;

      const vx = fwdX * forward + rightX * strafe;
      const vz = fwdZ * forward + rightZ * strafe;

      let nx = clamp(this.x + vx * this.speed * dt, -56.0, 22.0);
      let nz = clamp(this.z + vz * this.speed * dt, -22.0, 22.0);

      for (const box of colliders.boxes) ({ x: nx, z: nz } = resolveAABB(nx, nz, this.radius, box));
      for (const c of colliders.circles) ({ x: nx, z: nz } = resolveCircle(nx, nz, this.radius, c.x, c.z, c.r));

      // Bloqueia mar e paredes de falésia íngremes (só permite subir/descer pelas trilhas!)
      if (!canStepTo(this.x, this.z, nx, nz)) {
        if (canStepTo(this.x, this.z, nx, this.z)) nz = this.z;
        else if (canStepTo(this.x, this.z, this.x, nz)) nx = this.x;
        else { nx = this.x; nz = this.z; }
      }

      moveSpeed = Math.hypot(nx - this.x, nz - this.z) / Math.max(dt, 1e-4);
      this.x = nx;
      this.z = nz;
      this.facingYaw = Math.atan2(vx, vz);
    }

    this.y = getGroundY(this.x, this.z);
    this.group.position.set(this.x, this.y, this.z);

    // Billboarding cilíndrico: gira apenas no eixo Y para encarar a câmera
    if (cameraPos) {
      this.spriteMesh.rotation.y = Math.atan2(cameraPos.x - this.x, cameraPos.z - this.z);
    } else {
      this.spriteMesh.rotation.y = cameraYaw;
    }

    // Direção do personagem relativa ao olhar da câmera -> linha 0 (Frente), 1 (Costas), 2 (Perfil)
    const fx = Math.sin(this.facingYaw);
    const fz = Math.cos(this.facingYaw);
    const dotFwd = fx * fwdX + fz * fwdZ;
    const dotRight = fx * rightX + fz * rightZ;

    let row = 0;
    let flipX = false;
    if (Math.abs(dotRight) > Math.abs(dotFwd) * 1.05) {
      row = 2;
      flipX = dotRight < 0; // Perfil esquerdo = espelho do perfil direito
    } else {
      row = dotFwd > 0 ? 1 : 0; // Andando para longe = Costas (1), para a câmera = Frente (0)
    }

    // Quadros da caminhada proporcionais à velocidade + bobbing / respiração sutil
    let col = 0;
    if (moving && moveSpeed > 0.35) {
      this.walkCycle = (this.walkCycle + dt * moveSpeed * 1.15) % 4;
      col = Math.floor(this.walkCycle) % 4;
      const bob = Math.abs(Math.sin(this.walkCycle * Math.PI * 0.5)) * 0.065;
      this.spriteMesh.position.y = this.spriteBaseY + bob;
      this.spriteMesh.scale.set(1, 1, 1);
    } else {
      this.walkCycle = 0;
      this.idleTime += dt;
      const breath = Math.sin(this.idleTime * 2.8) * 0.014;
      this.spriteMesh.scale.set(1 - breath * 0.45, 1 + breath, 1);
      this.spriteMesh.position.y = this.spriteBaseY + breath * 0.85;
    }

    this.sheet.setFrame(row, col, flipX);
  }
}
