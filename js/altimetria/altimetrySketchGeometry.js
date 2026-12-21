import * as THREE from 'three';

/**
 * AltimetrySketchGeometry — Construção geométrica didática do Modo Croqui 3D (Fase 02):
 *  - Memória das visadas Z₁ (topo) e Z₂ (base) no Farol distante
 *  - Triângulos retângulos com planos translúcidos (Verde #2E7D5B / Âmbar #D97706), símbolo 90° e colchete H = ?
 *  - Plano horizontal translúcido (Z = 90°) + barras Ré (verde), Vante (âmbar) e Δh = ? no Nivelamento
 *  - Enquadramento automático em vista de corte lateral (perfil perpendicular à visada)
 */

const STADIA_HALF_RAD = Math.atan(0.005); // K = 100
const GREEN = 0x2e7d5b;
const AMBER = 0xd97706;
const BLUE = 0x2563eb;
const RED = 0xb91c1c;

function makeLine(pts, color, dashed = false) {
  const mat = dashed
    ? new THREE.LineDashedMaterial({ color, dashSize: 0.55, gapSize: 0.3, transparent: true, opacity: 0 })
    : new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0 });
  const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(pts), mat);
  if (dashed) line.computeLineDistances();
  line.renderOrder = 10;
  return line;
}

function makeTriFill(a, b, c, color) {
  const mesh = new THREE.Mesh(
    new THREE.BufferGeometry().setFromPoints([a, b, c]),
    new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
  );
  mesh.userData.targetOpacity = 0.16;
  mesh.renderOrder = 7;
  return mesh;
}

function makeArc3D(origin, dirA, dirB, radius, color) {
  const pts = [], a = dirA.clone().normalize(), b = dirB.clone().normalize();
  const angle = Math.acos(Math.max(-1, Math.min(1, a.dot(b))));
  const axis = new THREE.Vector3().crossVectors(a, b);
  if (axis.lengthSq() < 1e-6) return { line: null, mid: origin.clone().addScaledVector(a, radius) };
  axis.normalize();
  for (let i = 0; i <= 22; i++) pts.push(origin.clone().add(a.clone().applyAxisAngle(axis, (angle * i) / 22).multiplyScalar(radius)));
  return { line: makeLine(pts, color, false), mid: origin.clone().add(a.clone().applyAxisAngle(axis, angle * 0.5).multiplyScalar(radius * 1.32)) };
}

function addRightAngle(group, corner, dirToO, dirVert, size, color) {
  const u = dirToO.clone().normalize().multiplyScalar(size);
  const v = dirVert.clone().normalize().multiplyScalar(size);
  group.add(makeLine([corner.clone().add(u), corner.clone().add(u).add(v), corner.clone().add(v)], color, false));
}

function intersectRayCircle2D(ox, oz, hx, hz, cx, cz, r) {
  const fx = cx - ox, fz = cz - oz, proj = fx * hx + fz * hz;
  return proj >= 0.8 && (fx * fx + fz * fz - proj * proj) <= r * r ? proj : null;
}

/** Memória das visadas feitas na ocular para o Farol (Z₁ topo, Z₂ base e Mira). */
export function createLighthouseSightMemory() {
  const mem = { z1: null, z2: null, seenMira: false };
  return {
    reset() { mem.z1 = null; mem.z2 = null; mem.seenMira = false; },
    get() { return { ...mem }; },
    record({ station, hi, aimHz, aimZ, lighthouse, miraHeld, miraPos }) {
      if (!station || !Number.isFinite(aimHz) || !Number.isFinite(aimZ)) return;
      const az = (aimHz * Math.PI) / 180, hx = Math.sin(az), hz = -Math.cos(az);
      if (miraHeld && miraPos && intersectRayCircle2D(station.x, station.z, hx, hz, miraPos.x, miraPos.z, 2.2) !== null) {
        mem.seenMira = true;
      }
      if (!lighthouse) return;
      const dLh = intersectRayCircle2D(station.x, station.z, hx, hz, lighthouse.pos.x, lighthouse.pos.z, 6.2);
      if (dLh === null) return;
      const eyeY = station.y + hi;
      const hitY = eyeY + dLh * Math.tan(((90 - aimZ) * Math.PI) / 180);
      const topY = lighthouse.baseY + lighthouse.targetH;
      const tol = Math.max(3.6, lighthouse.targetH * 0.34);
      if (Math.abs(hitY - topY) <= tol) mem.z1 = aimZ;
      else if (Math.abs(hitY - lighthouse.baseY) <= tol) mem.z2 = aimZ;
    },
  };
}

/** Calcula câmera de corte lateral (perfil perpendicular à linha de visada) enquadrando tudo. */
function makeProfileCamera(pA, pB, dirUp, extraSpanY = 4) {
  const mid = pA.clone().lerp(pB, 0.5);
  const dx = pB.x - pA.x, dz = pB.z - pA.z;
  const distH = Math.max(10, Math.hypot(dx, dz));
  const dirH = (distH > 0.2 ? new THREE.Vector3(dx, 0, dz) : new THREE.Vector3(1, 0, 0)).normalize();
  const side = new THREE.Vector3().crossVectors(dirUp, dirH).normalize();
  const camDist = Math.max(18, distH * 0.88, extraSpanY * 1.65);
  const idealPos = mid.clone().addScaledVector(side, camDist).add(new THREE.Vector3(0, Math.max(4.5, extraSpanY * 0.28), 0));
  return { idealPos, idealLook: mid, side, dirH };
}

export function buildAltimetryRig(ctx) {
  const { station, hi, equipment, hasAimed, aimZ, aimHz, miraHeld, miraPos, stakes, lighthouse, sightMem, rn, missionKind } = ctx;
  const group = new THREE.Group();
  group.name = 'altimetry-sketch-rig';
  const dirUp = new THREE.Vector3(0, 1, 0);
  const P_ground = new THREE.Vector3(station.x, station.y + 0.06, station.z);
  const O = new THREE.Vector3(station.x, station.y + hi, station.z);
  const isLevel = equipment === 'level';
  const aimed = Boolean(hasAimed) && Number.isFinite(aimZ) && Number.isFinite(aimHz);

  // 1) Antes da 1ª visada: apenas Zênite + Plano Horizontal tracejado
  if (!aimed) {
    const refPt = lighthouse?.pos || (miraHeld && miraPos ? miraPos : (stakes?.a || { x: 0, z: 0 }));
    const end = new THREE.Vector3(refPt.x, O.y, refPt.z);
    if (!isLevel) group.add(makeLine([O, O.clone().add(new THREE.Vector3(0, 4.5, 0))], BLUE, true));
    group.add(makeLine([O, end], GREEN, true));
    const cam = makeProfileCamera(O, end, dirUp, 8);
    return { group, anchors: {}, ...cam, revealDist: 4 };
  }

  // 2) Nivelamento Geométrico (Nível Óptico, Z = 90°)
  if (isLevel) {
    const a = stakes?.a || { x: station.x - 10, y: station.y, z: station.z };
    const b = stakes?.b || { x: station.x + 10, y: station.y, z: station.z };
    const pA = new THREE.Vector3(a.x, a.y + 0.06, a.z), pAHit = new THREE.Vector3(a.x, O.y, a.z);
    const pB = new THREE.Vector3(b.x, b.y + 0.06, b.z), pBHit = new THREE.Vector3(b.x, O.y, b.z);
    const cam = makeProfileCamera(pA, pB, dirUp, Math.abs(b.y - a.y) + 5);
    const offS = cam.side.clone().multiplyScalar(2.4);

    // Plano horizontal translúcido atravessando a linha da luneta entre Estaca A e Estaca B
    const q1 = pAHit.clone().add(offS), q2 = pAHit.clone().sub(offS);
    const q3 = pBHit.clone().add(offS), q4 = pBHit.clone().sub(offS);
    const plane = new THREE.Mesh(
      new THREE.BufferGeometry().setFromPoints([q1, q2, q4, q1, q4, q3]),
      new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false })
    );
    plane.userData.targetOpacity = 0.14; plane.renderOrder = 6;
    group.add(plane);

    // Linhas da luneta + barras verticais Ré (Verde) e Vante (Âmbar) + seta Δh
    const pBRef = new THREE.Vector3(b.x, a.y + 0.06, b.z);
    group.add(
      makeLine([P_ground, O], AMBER, false),
      makeLine([pAHit, pBHit], GREEN, true),
      makeLine([pA, pAHit], GREEN, false),
      makeLine([pB, pBHit], AMBER, false),
      makeLine([pA, pBRef], BLUE, true),
      makeLine([pB, pBRef], RED, true)
    );
    const anchors = {
      hi: P_ground.clone().lerp(O, 0.5).addScaledVector(cam.side, -1.2),
      Z: O.clone().add(new THREE.Vector3(0, 1.4, 0)),
      re: pA.clone().lerp(pAHit, 0.55).addScaledVector(cam.side, 1.1),
      vante: pB.clone().lerp(pBHit, 0.55).addScaledVector(cam.side, 1.1),
      dh: pB.clone().lerp(pBRef, 0.5).addScaledVector(cam.dirH, 1.6),
      cotaB: new THREE.Vector3(b.x, Math.max(a.y, b.y) + 2.5, b.z),
    };
    return { group, anchors, ...cam, revealDist: 5 };
  }

  // 3) Teodolito — Farol Distante (Mira Verde + Memória dos 2 Triângulos + 90° + Colchete H = ?)
  const lh = lighthouse || { pos: { x: 50, z: -12 }, baseY: 2.1, targetH: 18 };
  const lhPos = new THREE.Vector3(lh.pos.x, O.y, lh.pos.z);
  const D = Math.max(4, Math.hypot(lh.pos.x - station.x, lh.pos.z - station.z));
  const topY = lh.baseY + lh.targetH;
  const P_hor = new THREE.Vector3(lh.pos.x, O.y, lh.pos.z);
  const P_top = new THREE.Vector3(lh.pos.x, topY, lh.pos.z);
  const P_bot = new THREE.Vector3(lh.pos.x, lh.baseY, lh.pos.z);
  const cam = makeProfileCamera(O, new THREE.Vector3(lh.pos.x, (lh.baseY + topY) * 0.5, lh.pos.z), dirUp, lh.targetH + 6);
  const toO = O.clone().sub(P_hor).normalize();

  // Eixo Zênite + Linha Horizontal D_H (Verde) + Altura do instrumento hᵢ
  const zenithTop = O.clone().add(new THREE.Vector3(0, Math.min(8, Math.max(4.5, D * 0.12)), 0));
  group.add(makeLine([P_ground, O], AMBER, false), makeLine([O, zenithTop], BLUE, true), makeLine([O, P_hor], GREEN, true));

  const anchors = {
    hi: P_ground.clone().lerp(O, 0.45).addScaledVector(cam.side, -2.2),
    DH: O.clone().lerp(P_hor, 0.48).add(new THREE.Vector3(0, -1.3, 0)),
  };
  if (rn) {
    anchors.rn = P_ground.clone().addScaledVector(cam.side, 2.4).add(new THREE.Vector3(0, -0.4, 0));
    anchors.cotaFarol = P_bot.clone().addScaledVector(cam.dirH, -2.2).add(new THREE.Vector3(0, -0.8, 0));
  }

  // Feixe estadimétrico verde na Mira Falante (se posicionada no farol) + 1 cartão compacto afastado
  if (miraHeld && miraPos) {
    const mBase = new THREE.Vector3(miraPos.x, miraPos.y + 0.05, miraPos.z);
    const mMid = new THREE.Vector3(miraPos.x, miraPos.y + 2.0, miraPos.z);
    const mFs = new THREE.Vector3(miraPos.x, miraPos.y + 3.4, miraPos.z);
    const mFi = new THREE.Vector3(miraPos.x, miraPos.y + 0.6, miraPos.z);
    const cardPt = mBase.clone().addScaledVector(cam.dirH, -5.2).add(new THREE.Vector3(0, 3.2, 0));
    group.add(makeLine([O, mFs], GREEN, true), makeLine([O, mFi], GREEN, true), makeLine([mMid, cardPt], GREEN, true));
    anchors.miraCard = cardPt;
  }

  // Triângulos retângulos com preenchimento translúcido (memória de Z₁ topo e Z₂ base)
  const z1 = sightMem?.z1 ?? (aimZ < 90 ? aimZ : null);
  const z2 = sightMem?.z2 ?? (aimZ >= 90 ? aimZ : null);
  const sqSize = Math.min(2.6, Math.max(1.2, D * 0.045));
  const arcR = Math.min(6.2, Math.max(3.2, D * 0.11));

  if (z1 !== null) {
    group.add(makeTriFill(O, P_hor, P_top, GREEN), makeLine([O, P_top], GREEN, false), makeLine([P_hor, P_top], GREEN, false));
    addRightAngle(group, P_hor, toO, P_top.clone().sub(P_hor), sqSize, GREEN);
    const a1 = makeArc3D(O, dirUp, P_top.clone().sub(O), arcR, BLUE);
    if (a1.line) group.add(a1.line);
    anchors.Z1 = a1.mid;
  }
  if (z2 !== null) {
    group.add(makeTriFill(O, P_hor, P_bot, AMBER), makeLine([O, P_bot], AMBER, false), makeLine([P_hor, P_bot], AMBER, false));
    addRightAngle(group, P_hor, toO, P_bot.clone().sub(P_hor), sqSize * 0.85, AMBER);
    const a2 = makeArc3D(O, dirUp, P_bot.clone().sub(O), arcR * 1.42, AMBER);
    if (a2.line) group.add(a2.line);
    anchors.Z2 = a2.mid;
  }
  if (z1 === null && z2 === null) {
    const zRad = (aimZ * Math.PI) / 180;
    const hitY = Math.max(0.2, Math.min(topY + 10, O.y + D * Math.tan(((90 - aimZ) * Math.PI) / 180)));
    const pAim = new THREE.Vector3(lh.pos.x, hitY, lh.pos.z);
    group.add(makeTriFill(O, P_hor, pAim, GREEN), makeLine([O, pAim], GREEN, false), makeLine([P_hor, pAim], GREEN, false));
    const aZ = makeArc3D(O, dirUp, pAim.clone().sub(O), arcR, BLUE);
    if (aZ.line) group.add(aZ.line);
    anchors.Z = aZ.mid;
  }

  // Colchete vertical H = ? afastado ao lado do Farol (exibido em `farol_altura` e `farol_completo`)
  if (missionKind !== 'farol_cota') {
    const hOff = cam.dirH.clone().multiplyScalar(5.0);
    const hBot = P_bot.clone().add(hOff), hTop = P_top.clone().add(hOff);
    const tick = cam.dirH.clone().multiplyScalar(1.0);
    group.add(
      makeLine([hBot, hTop], RED, false),
      makeLine([hBot.clone().sub(tick), hBot.clone().add(tick)], RED, false),
      makeLine([hTop.clone().sub(tick), hTop.clone().add(tick)], RED, false)
    );
    anchors.H = hBot.clone().lerp(hTop, 0.5).addScaledVector(cam.dirH, 2.2);
  }

  return { group, anchors, ...cam, revealDist: Math.max(5, D * 0.32) };
}
