import * as THREE from 'three';
import { InternCharacter3D } from './internCharacter3d.js';
import { InternWaterFX } from './internWaterFx.js';
import { getLighthouseRockSurfaceY } from './distantLighthouse3d.js';

/**
 * InternAI — IA autônoma, comandos diretos ([Q] Mira / [N] Nivelar), travessia a nado
 * ida e volta até o Farol distante, travessuras na ocular (`sway`, `hand`, `bee` + [G] Gritar!)
 * e efeitos sonoros leves via Web Audio API para o Estagiário Lucas na Fase 02.
 */

const WALK_SPEED = 2.6;
const HURRY_SPEED = 6.5;
const SWIM_SPEED = 8.4;
const WATER_Y = 0.08;
const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function getSurfaceY(scenario, x, z) {
  const rockY = getLighthouseRockSurfaceY(scenario?.lighthouse, x, z);
  if (rockY > 0.1) return rockY;
  return scenario.getGroundY(x, z);
}

// --- Efeitos sonoros leves próprios (Web Audio API) ---
let internAudioCtx = null;
function getAudioCtx() {
  try {
    if (!internAudioCtx) { const AC = window.AudioContext || window.webkitAudioContext; if (AC) internAudioCtx = new AC(); }
    if (internAudioCtx?.state === 'suspended') internAudioCtx.resume();
    return internAudioCtx;
  } catch { return null; }
}

function playTone(type, f0, f1, off, dur, vol) {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime + off;
  const osc = ctx.createOscillator(), g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(f0, t);
  osc.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(vol, t + Math.min(0.025, dur * 0.3));
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  osc.connect(g).connect(ctx.destination);
  osc.start(t); osc.stop(t + dur + 0.02);
}

function playShoutAndStartle() {
  playTone('sine', 980, 1420, 0, 0.11, 0.11);
  playTone('sine', 1180, 1780, 0.13, 0.18, 0.11);
  playTone('triangle', 420, 760, 0.22, 0.12, 0.08);
}

function playBeeBuzz() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator(), lfo = ctx.createOscillator(), lfoG = ctx.createGain();
  const filt = ctx.createBiquadFilter(), g = ctx.createGain();
  osc.type = 'sawtooth'; osc.frequency.setValueAtTime(195, t);
  lfo.frequency.setValueAtTime(24, t); lfoG.gain.setValueAtTime(22, t);
  lfo.connect(lfoG).connect(osc.frequency);
  filt.type = 'bandpass'; filt.frequency.setValueAtTime(420, t); filt.Q.setValueAtTime(2.5, t);
  g.gain.setValueAtTime(0.001, t);
  g.gain.linearRampToValueAtTime(0.045, t + 0.08);
  g.gain.exponentialRampToValueAtTime(0.001, t + 0.72);
  osc.connect(filt).connect(g).connect(ctx.destination);
  osc.start(t); lfo.start(t); osc.stop(t + 0.75); lfo.stop(t + 0.75);
}

function playSplashSound() {
  const ctx = getAudioCtx();
  if (!ctx) return;
  const dur = 0.28, len = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate), data = buf.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.5);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const filt = ctx.createBiquadFilter(); filt.type = 'bandpass'; filt.frequency.setValueAtTime(680, ctx.currentTime); filt.Q.value = 1.2;
  const g = ctx.createGain(); g.gain.setValueAtTime(0.11, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  src.connect(filt).connect(g).connect(ctx.destination); src.start();
}

export class InternAI {
  constructor(threeScene, callbacks = {}) {
    this.cb = callbacks; // { onToast, onPrankChange, onAutoLeveled }
    this.char = new InternCharacter3D();
    this.waterFx = new InternWaterFX(threeScene);
    threeScene.add(this.char.group);
    Object.assign(this, {
      x: -34, y: 1, z: 2, yaw: 0, state: 'free', freeSub: 'follow', freeTimer: 5,
      target: null, miraAnchor: null, levelTimer: 0, prank: null, lastPrank: null,
      prankTimer: rand(16, 24), prankClock: 0, beeBuzzCd: 0, startleT: 0, wasInOcular: false,
      inWater: false, isWet: false, wetDryTimer: 0, swimT: 0,
      hopT: 0, hopFromY: 1, hopToY: 1, stuckTimer: 0, lastProgressPos: { x: 0, z: 0 },
      bubbleText: '', bubbleTimer: 0, _projVec: new THREE.Vector3(),
    });
  }

  say(text, duration = 3.2) { this.bubbleText = text; this.bubbleTimer = duration; }

  resetNearSpawn(scenario) {
    const sx = scenario.spawn.x, sz = scenario.spawn.z;
    let px = sx + 1.8, pz = sz + 1.4, py = scenario.getGroundY(sx, sz);
    for (const [cx, cz] of [[sx + 2.0, sz + 1.6], [sx - 2.0, sz + 1.6], [sx + 1.8, sz - 1.8], [sx, sz + 2.1]]) {
      const gy = scenario.getGroundY(cx, cz);
      if (gy > 0.5 && Math.abs(gy - py) < 0.4) { px = cx; pz = cz; py = gy; break; }
    }
    Object.assign(this, {
      x: px, y: py, z: pz, yaw: 0, state: 'free', freeSub: 'follow', freeTimer: rand(4, 7),
      target: null, miraAnchor: null, prank: null, prankTimer: rand(16, 24), startleT: 0, hopT: 0,
      inWater: false, isWet: false, wetDryTimer: 0, swimT: 0,
      wasInOcular: false, stuckTimer: 0, lastProgressPos: { x: px, z: pz }, bubbleText: '', bubbleTimer: 0,
    });
    this.char.setWet(false);
    this.waterFx.reset();
    this.char.group.position.set(px, py, pz);
    this.cb.onPrankChange?.(null);
  }

  /** Comando [Q]: Estagiário corre (e nada se precisar) até segurar a Mira Falante no destino. */
  commandHoldMira(targetPos, snappedLabel = null, _station = null, mira = null) {
    this.prank = null; this.cb.onPrankChange?.(null);
    this.miraAnchor = { ...targetPos, snappedLabel };
    this.target = { x: targetPos.x, z: targetPos.z };
    this.state = 'goto_mira'; this.stuckTimer = 0;
    if (mira) { mira.setVisible(false); mira.setTilt(0, 0); }
    const farWater = snappedLabel === 'base do Farol' && Math.hypot(targetPos.x - this.x, targetPos.z - this.z) > 15;
    this.say(farWater ? pick(['Partiu nadar até o Farol!', 'Bora cair na água pro Farol!']) : pick(['Tô indo!', 'Chegando com a mira!', 'Já vou segurar aí!']), 2.8);
  }

  /** Comando [N]: Estagiário apressa o passo até o tripé e nivela o equipamento (~2,5 s). */
  commandLevelTripod(station, isAlreadyLeveled, mira = null) {
    if (!station) { this.say('Monta o tripé primeiro [E] que eu nivelo!', 3.2); return false; }
    if (isAlreadyLeveled) { this.say('Opa, a bolha já tá cravada no centro!', 3.0); return false; }
    this.prank = null; this.cb.onPrankChange?.(null); this.miraAnchor = null;
    if (mira) { mira.setVisible(false); mira.setTilt(0, 0); }
    this.target = { x: station.x, z: station.z };
    this.state = 'goto_level'; this.stuckTimer = 0;
    this.say(pick(['Deixa comigo!', 'Indo nivelar agora!', 'Tô correndo pro tripé!']), 2.8);
    return true;
  }

  releaseFromMira() {
    if (this.state === 'holding_mira' || this.state === 'goto_mira') {
      this.state = 'free'; this.prank = null; this.miraAnchor = null;
      this.cb.onPrankChange?.(null);
    }
  }

  /** Ação [G] Gritar!: espanta travessura, volta ao ponto exato e firma a mira por >= 12 s. */
  shoutAtIntern(mira, station) {
    if (this.state !== 'holding_mira') return false;
    playShoutAndStartle();
    const shoutMsg = this.prank === 'hand' ? 'Você gritou: "Ô estagiário, tira a mão da régua!"'
      : this.prank === 'bee' ? 'Você gritou: "Volta pra estaca! Esquece essa abelha!"'
      : 'Você gritou: "Ô estagiário, olha o prumo dessa mira!"';
    this.cb.onToast?.(shoutMsg);

    this.prank = null; this.prankTimer = rand(28, 38); this.startleT = 1.0;
    this.cb.onPrankChange?.(null);
    if (this.miraAnchor && mira) {
      this._snapBehindMira(this.miraAnchor, station);
      mira.setTilt(0, 0);
      mira.placeAt(this.miraAnchor.x, this.miraAnchor.y, this.miraAnchor.z, station || { x: this.x, z: this.z });
    }
    this.say(pick(['Foi mal, chefe! Prumo firme!', 'Desculpa! Já endireitei!', 'Atenção total agora!']), 2.8);
    return true;
  }

  _snapBehindMira(anchor, station) {
    const fx = station ? station.x - anchor.x : -1, fz = station ? station.z - anchor.z : 0;
    const len = Math.hypot(fx, fz) || 1;
    this.x = anchor.x - (fx / len) * 0.48;
    this.z = anchor.z - (fz / len) * 0.48;
    this.y = anchor.y;
    this.yaw = Math.atan2(fx, fz);
  }

  _pickFreeBehavior(ctx) {
    this.freeTimer = rand(5.5, 10.0);
    const opts = ctx.station ? ['follow', 'sea', 'sky', 'poke'] : ['follow', 'sea', 'sky'];
    this.freeSub = pick(opts.filter((o) => o !== this.freeSub)) || 'follow';
    if (this.freeSub === 'sea') {
      const spots = [[-60, -18], [-61, 16], [-22, -26], [10, -24], [18, 20], [-22, 26]]
        .filter(([x, z]) => ctx.scenario.getGroundY(x, z) > 0.5);
      const [sx, sz] = pick(spots.length ? spots : [[-45, 12]]);
      this.target = { x: sx, z: sz };
    } else if (this.freeSub === 'sky') {
      this.target = null;
      if (Math.random() < 0.65) this.say(pick(['Olha o formato daquela nuvem...', 'Será que vai chover?', 'Que céu bonito hoje!']), 3.0);
    } else if (this.freeSub === 'poke' && ctx.station) {
      this.target = { x: ctx.station.x, z: ctx.station.z };
    } else {
      this.target = null;
    }
  }

  _moveToward(tx, tz, speed, dt, scenario, obstacles, stopDist = 0.85, urgent = false, allowWater = false) {
    const dx = tx - this.x, dz = tz - this.z, dist = Math.hypot(dx, dz);
    if (dist <= stopDist) return true;

    const curSurf = getSurfaceY(scenario, this.x, this.z);
    const canCrossSea = allowWater || urgent || this.inWater || curSurf <= WATER_Y;
    const moveSpd = this.inWater ? SWIM_SPEED : speed;
    const step = Math.min(moveSpd * dt, dist - stopDist + 0.05), baseAng = Math.atan2(dx, dz);
    let moved = false;

    const offsets = canCrossSea ? [0, 0.45, -0.45] : [0, 0.55, -0.55, 1.15, -1.15];
    for (const off of offsets) {
      const ang = baseAng + off, nx = this.x + Math.sin(ang) * step, nz = this.z + Math.cos(ang) * step;
      const ny = getSurfaceY(scenario, nx, nz);
      const isSea = ny <= WATER_Y;
      if (isSea && !canCrossSea) continue;
      if (!isSea && !scenario.hideTargetBuilding && nx > -0.6 && nx < 12.6 && Math.abs(nz) < 4.1) continue;
      if (!isSea && obstacles.some((o) => Math.hypot(nx - o.x, nz - o.z) < (o.r || 0.5) + 0.32)) continue;
      if (!isSea && !this.inWater && Math.abs(ny - this.y) > (urgent ? 3.2 : 1.35)) continue;

      this.x = nx; this.z = nz; this.yaw = ang; moved = true;
      if (isSea && !this.inWater) {
        this.inWater = true; this.isWet = true; this.wetDryTimer = 14; this.hopT = 0;
        this.waterFx.spawnSplash(nx, nz, 8); playSplashSound();
      } else if (!isSea && this.inWater) {
        this.inWater = false; this.isWet = true; this.wetDryTimer = 12;
        this.waterFx.spawnSplash(nx, nz, 7); playSplashSound();
        this.hopT = 1.0; this.hopFromY = 0.05; this.hopToY = ny;
      } else if (!isSea) {
        const dy = Math.abs(ny - this.y);
        if (dy > 0.22 && this.hopT <= 0) { this.hopT = 1.0; this.hopFromY = this.y; this.hopToY = ny; }
        else if (this.hopT <= 0) this.y = ny;
      }
      break;
    }

    if (!moved && canCrossSea) {
      // Fallback direto em linha reta sobre água/pedra para nunca travar em quinas
      this.x += Math.sin(baseAng) * step; this.z += Math.cos(baseAng) * step; this.yaw = baseAng;
      const ny = getSurfaceY(scenario, this.x, this.z);
      if (ny <= WATER_Y && !this.inWater) { this.inWater = true; this.isWet = true; this.wetDryTimer = 14; this.waterFx.spawnSplash(this.x, this.z, 8); playSplashSound(); }
      else if (ny > WATER_Y) { this.inWater = false; this.y = ny; }
      return false;
    }

    this.stuckTimer += dt;
    if (this.stuckTimer > 1.35) {
      const prog = Math.hypot(this.x - this.lastProgressPos.x, this.z - this.lastProgressPos.z);
      this.lastProgressPos = { x: this.x, z: this.z }; this.stuckTimer = 0;
      if (prog < 0.45 && urgent) {
        const jd = Math.min(2.4, dist);
        this.x += Math.sin(baseAng) * jd; this.z += Math.cos(baseAng) * jd;
        const ny = getSurfaceY(scenario, this.x, this.z);
        if (ny > WATER_Y) { this.inWater = false; this.y = ny; }
      }
    }
    return !moved && !urgent;
  }

  _updateHoldingMira(dt, ctx) {
    const { mode, station, mira } = ctx;
    if (!this.miraAnchor) { this.state = 'free'; return 'idle'; }

    const inOcular = mode === 'ocular';
    if (inOcular && !this.wasInOcular && !this.prank) {
      // Carência inicial ao abrir a ocular (16–24 s), preservando cooldown maior após [G] Gritar
      this.prankTimer = Math.max(this.prankTimer, rand(16, 24));
    }
    this.wasInOcular = inOcular;

    if (inOcular) {
      if (!this.prank) {
        this.prankTimer -= dt;
        if (this.prankTimer <= 0) {
          this.prank = pick(['sway', 'hand', 'bee'].filter((p) => p !== this.lastPrank));
          this.lastPrank = this.prank; this.prankClock = 0;
          this.cb.onPrankChange?.(this.prank);
          if (this.prank === 'bee') { playBeeBuzz(); this.beeBuzzCd = 1.9; this.say('Ai!! Uma abelha!!', 4.5); }
          else this.say(this.prank === 'hand' ? 'Ops, a mão escorregou na régua...' : 'Êpa, que ventinho na mira...', 3.2);
        }
      } else {
        this.prankClock += dt;
        if (this.prank === 'sway') {
          mira.setTilt(Math.sin(this.prankClock * 2.3) * 0.04, Math.sin(this.prankClock * 3.2) * 0.16);
        } else if (this.prank === 'bee') {
          this.beeBuzzCd -= dt;
          if (this.beeBuzzCd <= 0) { playBeeBuzz(); this.beeBuzzCd = 2.1; }
          const ang = this.prankClock * 3.8;
          const rx = this.miraAnchor.x + Math.cos(ang) * 1.35, rz = this.miraAnchor.z + Math.sin(ang) * 1.35;
          const ry = Math.max(this.miraAnchor.y, ctx.scenario.getGroundY(rx, rz));
          this.x = rx; this.z = rz; this.y = ry; this.yaw = -ang;
          mira.placeAt(rx + Math.sin(this.yaw) * 0.45, ry, rz + Math.cos(this.yaw) * 0.45, station);
          mira.setTilt(0.18 * Math.sin(ang), 0.28 * Math.cos(ang));
        }
      }
    } else if (this.prank) {
      this.prank = null; this.prankTimer = rand(25, 40); this.cb.onPrankChange?.(null);
      this._snapBehindMira(this.miraAnchor, station);
      mira.setTilt(0, 0);
      mira.placeAt(this.miraAnchor.x, this.miraAnchor.y, this.miraAnchor.z, station || { x: this.x, z: this.z });
    }
    return 'hold_mira';
  }

  update(dt, ctx) {
    if (this.startleT > 0) this.startleT = Math.max(0, this.startleT - dt * 2.4);
    if (this.bubbleTimer > 0 && (this.bubbleTimer -= dt) <= 0) this.bubbleText = '';
    if (this.hopT > 0) {
      this.hopT = Math.max(0, this.hopT - dt * 3.6);
      const u = 1 - this.hopT;
      this.y = this.hopFromY + (this.hopToY - this.hopFromY) * u + Math.sin(u * Math.PI) * 0.42;
    }

    let animMode = 'idle';
    // Mira Falante só fica erguida e visível exclusivamente nas mãos do estagiário
    if (ctx.mira && this.state !== 'holding_mira') {
      ctx.mira.setVisible(false);
    }
    if (this.state === 'goto_mira' && this.miraAnchor) {
      const arrived = this._moveToward(this.miraAnchor.x, this.miraAnchor.z, HURRY_SPEED, dt, ctx.scenario, ctx.obstacles, 0.95, true, true);
      animMode = this.inWater ? 'swim' : 'hurry';
      if (arrived) {
        this.state = 'holding_mira'; this.inWater = false; this.prankTimer = rand(16, 24); this.wasInOcular = false;
        this._snapBehindMira(this.miraAnchor, ctx.station);
        ctx.mira.setVisible(true); ctx.mira.setTilt(0, 0);
        ctx.mira.placeAt(this.miraAnchor.x, this.miraAnchor.y, this.miraAnchor.z, ctx.station || { x: this.x, z: this.z });
        const atLh = this.miraAnchor.snappedLabel === 'base do Farol';
        if (atLh) this.isWet = true;
        this.say(atLh ? pick(['Água gelada demais, chefe! Já tô segurando a mira!', 'Pronto... só tô ensopado! Pode ler a mira!']) : (this.miraAnchor.snappedLabel ? `Mira firme na ${this.miraAnchor.snappedLabel}!` : 'Mira aprumada aqui!'), 3.4);
        animMode = 'hold_mira';
      }
    } else if (this.state === 'holding_mira') {
      ctx.mira?.setVisible(true); animMode = this._updateHoldingMira(dt, ctx);
    } else if (this.state === 'goto_level' && this.target) {
      const arrived = this._moveToward(this.target.x, this.target.z, HURRY_SPEED, dt, ctx.scenario, ctx.obstacles, 1.3, true, true);
      animMode = this.inWater ? 'swim' : 'hurry';
      if (arrived) {
        this.state = 'leveling_tripod'; this.inWater = false; this.levelTimer = 2.5;
        if (ctx.station) this.yaw = Math.atan2(ctx.station.x - this.x, ctx.station.z - this.z);
        this.say('Ajustando os parafusos calantes...', 2.5);
      }
    } else if (this.state === 'leveling_tripod') {
      animMode = 'leveling';
      if ((this.levelTimer -= dt) <= 0) { this.state = 'free'; this.freeTimer = rand(5, 8); this.say('Prontinho, bolha no centro!', 3.2); this.cb.onAutoLeveled?.(); }
    } else {
      const onRock = ctx.scenario?.lighthouse && Math.hypot(this.x - ctx.scenario.lighthouse.pos.x, this.z - ctx.scenario.lighthouse.pos.z) < 9;
      if ((this.freeTimer -= dt) <= 0) this._pickFreeBehavior(ctx);
      if (this.inWater || onRock || (this.freeSub === 'follow' && Math.hypot(ctx.player.x - this.x, ctx.player.z - this.z) > 4.6)) {
        this._moveToward(ctx.player.x, ctx.player.z, onRock || this.inWater ? HURRY_SPEED : WALK_SPEED, dt, ctx.scenario, ctx.obstacles, 3.4, onRock || this.inWater, onRock || this.inWater);
        animMode = this.inWater ? 'swim' : 'walk';
      } else if (this.freeSub === 'sea' && this.target) {
        animMode = this._moveToward(this.target.x, this.target.z, WALK_SPEED, dt, ctx.scenario, ctx.obstacles, 1.2, false) ? 'idle' : 'walk';
      } else if (this.freeSub === 'sky') {
        animMode = 'look_sky';
      } else if (this.freeSub === 'poke' && ctx.station) {
        const done = this._moveToward(ctx.station.x, ctx.station.z, WALK_SPEED, dt, ctx.scenario, ctx.obstacles, 1.3, false);
        animMode = done ? 'poke_tripod' : 'walk';
        if (done) this.yaw = Math.atan2(ctx.station.x - this.x, ctx.station.z - this.z);
      }
    }

    if (this.inWater) {
      this.swimT += dt;
      this.y = -0.52 + Math.sin(this.swimT * 7.5) * 0.08;
    } else if (this.isWet && !(this.state === 'holding_mira' && this.miraAnchor?.snappedLabel === 'base do Farol')) {
      if ((this.wetDryTimer -= dt) <= 0) this.isWet = false;
    }

    const groundY = Math.max(0.05, getSurfaceY(ctx.scenario, this.x, this.z));
    this.char.setWet(this.isWet);
    this.waterFx.update(dt, { x: this.x, y: this.y, z: this.z, yaw: this.yaw, inWater: this.inWater, isWet: this.isWet, groundY });

    const handY = ctx.station && this.miraAnchor
      ? Math.max(0.85, Math.min(2.8, (ctx.station.y + ctx.hi) - this.miraAnchor.y)) : 1.7;
    this.char.group.position.set(this.x, this.y, this.z);
    this.char.group.rotation.y = this.yaw;
    this.char.update(dt, { mode: animMode, prank: this.prank, startleT: this.startleT, handWorldOffsetY: handY });
  }

  getBubbleScreenPos(camera, width, height) {
    if (!this.bubbleText) return null;
    this._projVec.set(this.x, this.y + 1.92, this.z).project(camera);
    if (this._projVec.z > 1) return null;
    return { x: (this._projVec.x * 0.5 + 0.5) * width, y: (-this._projVec.y * 0.5 + 0.5) * height };
  }
}
