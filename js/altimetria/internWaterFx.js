import * as THREE from 'three';

/**
 * InternWaterFX — Pool leve de efeitos procedurais de água do Estagiário Lucas:
 * esteira de nado (anéis expansivos), respingos de entrada/saída (`spawnSplash`),
 * gotinhas pingando continuamente quando molhado (`isWet`) e poça sob os pés.
 */

export class InternWaterFX {
  constructor(threeScene) {
    this.group = new THREE.Group();
    threeScene.add(this.group);

    this.wakeTimer = 0; this.dripTimer = 0; this.swimDropTimer = 0; this.puddleScale = 0;

    // 1. Pool de 6 anéis de marolinha/esteira na superfície da água
    const ringGeo = new THREE.RingGeometry(0.18, 0.28, 16);
    this.rings = Array.from({ length: 6 }, () => {
      const mat = new THREE.MeshBasicMaterial({ color: 0xe6f4f8, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2; mesh.visible = false; this.group.add(mesh);
      return { mesh, mat, t: 0, dur: 0.9, active: false, maxSc: 3.4 };
    });

    // 2. Pool de 14 gotas de respingo (entrada/saída da água + braçadas)
    const splashGeo = new THREE.SphereGeometry(0.055, 6, 5);
    const splashMat = new THREE.MeshBasicMaterial({ color: 0xdcf3ff, transparent: true, opacity: 0.85, depthWrite: false });
    this.splashes = Array.from({ length: 14 }, () => {
      const mesh = new THREE.Mesh(splashGeo, splashMat); mesh.visible = false; this.group.add(mesh);
      return { mesh, vx: 0, vy: 0, vz: 0, t: 0, dur: 0.55, active: false };
    });

    // 3. Pool de 8 gotinhas pingando do capacete/mangas quando molhado (`isWet`)
    const dripGeo = new THREE.SphereGeometry(0.036, 5, 4);
    const dripMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.82, depthWrite: false });
    this.drips = Array.from({ length: 8 }, () => {
      const mesh = new THREE.Mesh(dripGeo, dripMat); mesh.visible = false; this.group.add(mesh);
      return { mesh, vy: 0, floorY: 0, active: false };
    });

    // 4. Poça discreta sob os pés enquanto estiver ensopado em terra firme
    const puddleMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.26, depthWrite: false });
    this.puddle = new THREE.Mesh(new THREE.CircleGeometry(0.62, 16), puddleMat);
    this.puddle.rotation.x = -Math.PI / 2; this.puddle.visible = false; this.group.add(this.puddle);
  }

  _spawnRing(x, y, z, maxSc = 3.2, dur = 0.85) {
    const r = this.rings.find((it) => !it.active) || this.rings[0];
    r.active = true; r.t = 0; r.dur = dur; r.maxSc = maxSc;
    r.mesh.position.set(x, y, z);
    r.mesh.scale.set(0.6, 0.6, 1);
    r.mesh.visible = true;
    r.mat.opacity = 0.72;
  }

  spawnSplash(x, z, count = 8) {
    this._spawnRing(x, 0.08, z, 4.4, 0.95);
    let spawned = 0;
    for (const s of this.splashes) {
      if (s.active) continue;
      const ang = (spawned / count) * Math.PI * 2 + Math.random() * 0.45;
      const spd = 1.4 + Math.random() * 1.4;
      s.active = true; s.t = 0; s.dur = 0.48 + Math.random() * 0.22;
      s.vx = Math.cos(ang) * spd; s.vz = Math.sin(ang) * spd; s.vy = 2.6 + Math.random() * 1.4;
      s.mesh.position.set(x, 0.14, z);
      s.mesh.visible = true;
      if (++spawned >= count) break;
    }
  }

  reset() {
    this.puddleScale = 0; this.puddle.visible = false;
    this.rings.forEach((r) => { r.active = false; r.mesh.visible = false; });
    this.splashes.forEach((s) => { s.active = false; s.mesh.visible = false; });
    this.drips.forEach((d) => { d.active = false; d.mesh.visible = false; });
  }

  update(dt, { x, y, z, yaw, inWater, isWet, groundY }) {
    // Esteira + gotículas de nado
    if (inWater) {
      if ((this.wakeTimer -= dt) <= 0) {
        this.wakeTimer = 0.22;
        this._spawnRing(x - Math.sin(yaw) * 0.35, 0.08, z - Math.cos(yaw) * 0.35, 3.2, 0.82);
      }
      if ((this.swimDropTimer -= dt) <= 0) {
        this.swimDropTimer = 0.14;
        const s = this.splashes.find((it) => !it.active);
        if (s) {
          const side = Math.random() < 0.5 ? 1 : -1;
          s.active = true; s.t = 0; s.dur = 0.36;
          s.vx = (Math.random() - 0.5) * 1.3; s.vz = (Math.random() - 0.5) * 1.3; s.vy = 1.6 + Math.random() * 0.9;
          s.mesh.position.set(x + Math.cos(yaw) * 0.35 * side, 0.12, z - Math.sin(yaw) * 0.35 * side);
          s.mesh.visible = true;
        }
      }
    }

    // Gotinhas pingando continuamente e poça sob os pés quando molhado fora d'água
    const showWetLand = isWet && !inWater;
    if (showWetLand) {
      this.puddleScale = Math.min(1, this.puddleScale + dt * 0.9);
      this.puddle.visible = true;
      this.puddle.position.set(x, groundY + 0.03, z);
      this.puddle.scale.set(this.puddleScale, this.puddleScale, 1);

      if ((this.dripTimer -= dt) <= 0) {
        this.dripTimer = 0.16 + Math.random() * 0.14;
        const d = this.drips.find((it) => !it.active);
        if (d) {
          const ang = Math.random() * Math.PI * 2;
          const r = 0.16 + Math.random() * 0.22;
          const h = 0.45 + Math.random() * 0.95; // aba do capacete, mangas ou barra do colete
          d.active = true; d.vy = -0.3; d.floorY = groundY + 0.03;
          d.mesh.position.set(x + Math.cos(ang) * r, y + h, z + Math.sin(ang) * r);
          d.mesh.visible = true;
        }
      }
    } else if (this.puddleScale > 0) {
      this.puddleScale = Math.max(0, this.puddleScale - dt * 1.4);
      this.puddle.scale.set(this.puddleScale, this.puddleScale, 1);
      if (this.puddleScale <= 0.01) this.puddle.visible = false;
    }

    // Atualiza anéis
    for (const r of this.rings) {
      if (!r.active) continue;
      r.t += dt;
      const u = r.t / r.dur;
      if (u >= 1) { r.active = false; r.mesh.visible = false; continue; }
      const sc = 0.6 + u * r.maxSc;
      r.mesh.scale.set(sc, sc, 1);
      r.mat.opacity = (1 - u) * 0.68;
    }

    // Atualiza respingos parabólicos
    for (const s of this.splashes) {
      if (!s.active) continue;
      s.t += dt;
      if (s.t >= s.dur || s.mesh.position.y < -0.1) { s.active = false; s.mesh.visible = false; continue; }
      s.vy -= 9.5 * dt;
      s.mesh.position.x += s.vx * dt; s.mesh.position.y += s.vy * dt; s.mesh.position.z += s.vz * dt;
    }

    // Atualiza gotinhas caindo até o chão
    for (const d of this.drips) {
      if (!d.active) continue;
      d.vy -= 6.8 * dt;
      d.mesh.position.y += d.vy * dt;
      if (d.mesh.position.y <= d.floorY) {
        this._spawnRing(d.mesh.position.x, d.floorY + 0.01, d.mesh.position.z, 0.95, 0.38);
        d.active = false; d.mesh.visible = false;
      }
    }
  }
}
