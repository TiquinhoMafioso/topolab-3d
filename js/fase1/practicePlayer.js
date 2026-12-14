import * as THREE from 'three';
import { addMesh } from './practiceProps.js';

/**
 * PracticePlayer — Personagem topógrafo em 3ª pessoa estilizado em blocos 3D.
 * Possui capacete/boné, colete refletivo, pernas e braços articulados com animação
 * de caminhada, movimento WASD/Setas relativo à câmera e colisão simples no pátio.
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
  // Fallback se centro estiver dentro da caixa
  return { x: box.minX - pr, z: pz };
}

export class PracticePlayer {
  constructor(scene) {
    this.group = new THREE.Group();
    this.x = -34;
    this.z = 2;
    this.facingYaw = Math.PI / 2; // olhando para +X (prédio)
    this.radius = 0.52;
    this.speed = 7.4;
    this.walkPhase = 0;

    this._buildCharacter();
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.facingYaw;
    scene.add(this.group);
  }

  _buildCharacter() {
    const bootMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.9 });
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
    const vestMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.65 });
    const stripeMat = new THREE.MeshStandardMaterial({ color: 0xecfccb, emissive: 0x84cc16, emissiveIntensity: 0.25, roughness: 0.4 });
    const sleeveMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 });
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xf1c29b, roughness: 0.8 });
    const hatMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.45 });

    // Pernas com pivô no quadril (y = 0.78)
    this.legL = new THREE.Group();
    this.legL.position.set(-0.14, 0.78, 0);
    addMesh(this.legL, new THREE.BoxGeometry(0.2, 0.62, 0.22), pantsMat, 0, -0.31, 0, true);
    addMesh(this.legL, new THREE.BoxGeometry(0.22, 0.16, 0.28), bootMat, 0, -0.7, 0.03, true);

    this.legR = new THREE.Group();
    this.legR.position.set(0.14, 0.78, 0);
    addMesh(this.legR, new THREE.BoxGeometry(0.2, 0.62, 0.22), pantsMat, 0, -0.31, 0, true);
    addMesh(this.legR, new THREE.BoxGeometry(0.22, 0.16, 0.28), bootMat, 0, -0.7, 0.03, true);

    // Tronco + colete refletivo + faixas
    this.body = new THREE.Group();
    this.body.position.set(0, 0.78, 0);
    addMesh(this.body, new THREE.BoxGeometry(0.52, 0.66, 0.3), vestMat, 0, 0.34, 0, true);
    addMesh(this.body, new THREE.BoxGeometry(0.54, 0.07, 0.32), stripeMat, 0, 0.22, 0, false);
    addMesh(this.body, new THREE.BoxGeometry(0.54, 0.07, 0.32), stripeMat, 0, 0.44, 0, false);

    // Braços com pivô nos ombros
    this.armL = new THREE.Group();
    this.armL.position.set(-0.34, 0.6, 0);
    addMesh(this.armL, new THREE.BoxGeometry(0.16, 0.52, 0.18), sleeveMat, 0, -0.22, 0, true);
    addMesh(this.armL, new THREE.BoxGeometry(0.14, 0.12, 0.14), skinMat, 0, -0.5, 0, true);

    this.armR = new THREE.Group();
    this.armR.position.set(0.34, 0.6, 0);
    addMesh(this.armR, new THREE.BoxGeometry(0.16, 0.52, 0.18), sleeveMat, 0, -0.22, 0, true);
    addMesh(this.armR, new THREE.BoxGeometry(0.14, 0.12, 0.14), skinMat, 0, -0.5, 0, true);
    this.body.add(this.armL, this.armR);

    // Cabeça + capacete de obra/topografia com aba frontal (+Z local)
    addMesh(this.body, new THREE.BoxGeometry(0.34, 0.34, 0.34), skinMat, 0, 0.85, 0, true);
    addMesh(this.body, new THREE.BoxGeometry(0.4, 0.18, 0.4), hatMat, 0, 1.05, 0, true);
    addMesh(this.body, new THREE.BoxGeometry(0.36, 0.05, 0.18), hatMat, 0, 0.97, 0.22, true);

    this.group.add(this.legL, this.legR, this.body);
  }

  reset(x = -34, z = 2) {
    this.x = x;
    this.z = z;
    this.facingYaw = Math.PI / 2;
    this.walkPhase = 0;
    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.facingYaw;
    this.legL.rotation.x = this.legR.rotation.x = 0;
    this.armL.rotation.x = this.armR.rotation.x = 0;
  }

  setVisible(vis) {
    this.group.visible = vis;
  }

  /**
   * Posição aproximada da mão do personagem segurando a trena (projetada na frente do corpo).
   */
  getTapeAnchor2D() {
    return {
      x: this.x + Math.sin(this.facingYaw) * 0.45,
      z: this.z + Math.cos(this.facingYaw) * 0.45,
    };
  }

  /**
   * Atualiza posição, rotação, colisões e ciclo de caminhada.
   * cameraYaw: ângulo horizontal da câmera em torno do jogador (para frente = -sin(yaw), -cos(yaw)).
   */
  update(dt, keys, cameraYaw, colliders) {
    let forward = 0;
    let strafe = 0;
    if (keys.has('w') || keys.has('arrowup')) forward += 1;
    if (keys.has('s') || keys.has('arrowdown')) forward -= 1;
    if (keys.has('d') || keys.has('arrowright')) strafe += 1;
    if (keys.has('a') || keys.has('arrowleft')) strafe -= 1;

    const moving = forward !== 0 || strafe !== 0;
    if (moving) {
      const len = Math.hypot(forward, strafe);
      forward /= len;
      strafe /= len;

      // Direção "para frente" da câmera (da câmera olhando para o jogador)
      const fwdX = -Math.sin(cameraYaw);
      const fwdZ = -Math.cos(cameraYaw);
      const rightX = Math.cos(cameraYaw);
      const rightZ = -Math.sin(cameraYaw);

      const vx = fwdX * forward + rightX * strafe;
      const vz = fwdZ * forward + rightZ * strafe;

      let nx = this.x + vx * this.speed * dt;
      let nz = this.z + vz * this.speed * dt;

      // Limites do pátio pavimentado + pequena margem lateral
      nx = clamp(nx, -58.5, -0.55);
      nz = clamp(nz, -16.2, 16.2);

      // Colisão com prédio, banco e troncos de árvores
      for (const box of colliders.boxes) {
        ({ x: nx, z: nz } = resolveAABB(nx, nz, this.radius, box));
      }
      for (const c of colliders.circles) {
        ({ x: nx, z: nz } = resolveCircle(nx, nz, this.radius, c.x, c.z, c.r));
      }

      this.x = nx;
      this.z = nz;

      // Suaviza rotação do personagem na direção do deslocamento
      const targetYaw = Math.atan2(vx, vz);
      let diff = targetYaw - this.facingYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingYaw += diff * Math.min(1, dt * 12);

      // Animação de caminhada
      this.walkPhase += dt * 11;
      const swing = Math.sin(this.walkPhase) * 0.62;
      this.legL.rotation.x = swing;
      this.legR.rotation.x = -swing;
      this.armL.rotation.x = -swing * 0.72;
      this.armR.rotation.x = swing * 0.72;
      this.body.position.y = 0.78 + Math.abs(Math.cos(this.walkPhase)) * 0.05;
    } else {
      // Volta suavemente à postura de repouso
      const damp = Math.max(0, 1 - dt * 12);
      this.legL.rotation.x *= damp;
      this.legR.rotation.x *= damp;
      this.armL.rotation.x *= damp;
      this.armR.rotation.x *= damp;
      this.body.position.y = 0.78;
    }

    this.group.position.set(this.x, 0, this.z);
    this.group.rotation.y = this.facingYaw;
  }
}
