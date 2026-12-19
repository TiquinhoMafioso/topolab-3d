import * as THREE from 'three';
import { BadNorthCharacter } from './badNorthCharacter.js';

/**
 * PracticePlayer — Controlador em 3ª pessoa do topógrafo 3D estilo Bad North:
 *  - Física vertical suave com pulo (`Espaço`), gravidade, coyote time (0,12 s) e pouso firme
 *  - Colisão inteligente por altura (permite pular sobre degraus naturais de rocha, bloqueia paredões e mar)
 *  - Rotação suave no eixo Y na direção da caminhada + compatibilidade com skins de `js/company.js`
 */

const GRAVITY = 24.0;
const JUMP_VEL = 8.45; // Altura máxima ~1,48 m (ideal para degraus de 0,6 m a 1,0 m)
const COYOTE_MAX = 0.12;
const JUMP_BUFFER_MAX = 0.10;
const STEP_UP_MAX = 0.48;

function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}

function lerpAngle(a, b, t) {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * Math.min(1, t);
}

function readEquippedSkin() {
  try {
    const raw = localStorage.getItem('topolab_company_v1');
    return raw ? JSON.parse(raw)?.equippedSkin || 'default' : 'default';
  } catch {
    return 'default';
  }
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
    this.x = -34;
    this.y = 0.9;
    this.z = 2;
    this.vy = 0;
    this.isGrounded = true;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;

    this.facingYaw = Math.PI / 2;
    this.visualYaw = Math.PI / 2;
    this.radius = 0.42;
    this.speed = 7.8;

    this.character = new BadNorthCharacter(readEquippedSkin());
    this.group = this.character.group;
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y = this.visualYaw;
    scene.add(this.group);

    // Mantém compatibilidade com a troca de uniformes da Loja do Escritório
    window.addEventListener('topolab:company-change', (e) => {
      const skin = e.detail?.company?.equippedSkin || readEquippedSkin();
      this.setSkin(skin);
    });
  }

  setSkin(skinId) {
    this.character.setSkin(skinId);
  }

  reset(x = -34, z = 2, y = 0.9) {
    this.x = x;
    this.y = y;
    this.z = z;
    this.vy = 0;
    this.isGrounded = true;
    this.coyoteTimer = COYOTE_MAX;
    this.jumpBuffer = 0;
    this.facingYaw = Math.PI / 2;
    this.visualYaw = Math.PI / 2;
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y = this.visualYaw;
    this.character.setHoldingTape(false);
    this.character.updateAnim(0.016, { moveSpeed: 0, isGrounded: true, airHeight: 0 });
  }

  triggerAction(name, dur = 0.85) { this.character.triggerAction(name, dur); }
  setHoldingTape(active) { this.character.setHoldingTape(active); }

  setVisible(vis) {
    this.group.visible = vis;
  }

  requestJump() {
    this.jumpBuffer = JUMP_BUFFER_MAX;
  }

  getTapeAnchor2D() {
    return {
      x: this.x + Math.sin(this.facingYaw) * 0.45,
      z: this.z + Math.cos(this.facingYaw) * 0.45,
    };
  }

  /**
   * Atualiza caminhada, física de pulo (gravidade + coyote time + pouso),
   * colisão horizontal sensível à altitude do jogador e animação 3D Bad North.
   */
  update(dt, keys, cameraYaw, _cameraPos, colliders, getGroundHeight = () => 0.9) {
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

    // Verifica se pode avançar até (tx, tz) considerando a altura atual dos pés (this.y)
    const canOccupy = (tx, tz) => {
      const gh = getGroundHeight(tx, tz);
      if (gh < 0.4) return false; // Água do mar
      // Bloqueia paredões mais altos que os pés atuais + degrau tolerável
      if (gh > this.y + STEP_UP_MAX) return false;
      return true;
    };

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

      if (!canOccupy(nx, nz)) {
        if (canOccupy(nx, this.z)) nz = this.z;
        else if (canOccupy(this.x, nz)) nx = this.x;
        else { nx = this.x; nz = this.z; }
      }

      moveSpeed = Math.hypot(nx - this.x, nz - this.z) / Math.max(dt, 1e-4);
      this.x = nx;
      this.z = nz;
      this.facingYaw = Math.atan2(vx, vz);
    }

    // Física vertical: coyote time, buffer de pulo, gravidade e aterrissagem suave
    const groundY = Math.max(0.4, getGroundHeight(this.x, this.z));

    if (this.isGrounded) this.coyoteTimer = COYOTE_MAX;
    else this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);

    if (this.jumpBuffer > 0) {
      this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);
      if (this.coyoteTimer > 0) {
        this.vy = JUMP_VEL;
        this.isGrounded = false;
        this.coyoteTimer = 0;
        this.jumpBuffer = 0;
        this.character.triggerJumpSquash();
      }
    }

    if (!this.isGrounded) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= groundY) {
        this.y = groundY;
        this.vy = 0;
        this.isGrounded = true;
        this.character.triggerLandSquash();
      }
    } else if (this.y > groundY + 0.14) {
      // Saiu da borda de um degrau/platô: entra em queda livre suave (com coyote time ativo!)
      this.isGrounded = false;
      this.vy = 0;
    } else {
      // Acompanha pequenos desníveis no chão suavemente
      this.y = THREE.MathUtils.lerp(this.y, groundY, Math.min(1, dt * 18));
      if (Math.abs(this.y - groundY) < 0.02) this.y = groundY;
    }

    this.visualYaw = lerpAngle(this.visualYaw, this.facingYaw, dt * 12);
    this.group.position.set(this.x, this.y, this.z);
    this.group.rotation.y = this.visualYaw;

    this.character.updateAnim(dt, {
      moveSpeed,
      isGrounded: this.isGrounded,
      airHeight: Math.max(0, this.y - groundY),
    });
  }
}
