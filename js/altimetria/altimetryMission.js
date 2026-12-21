/**
 * AltimetryMission — Sorteio das 2 missões da Fase 02 (Taqueometria vs. Nivelamento Geométrico)
 * nos 3 mapas elevados ampliados (`mid` Dois Platôs, `below` Acrópole, `above` Mirante),
 * sorteio procedural variado das Estacas A e B (aclive/declive, distância >= 10 m, longe de bordas),
 * Cota A variada e Briefings obrigatórios no Walkie-Talkie.
 */

export const ALTIMETRY_TERRAIN_IDS = ['hills'];
export const COTA_A_OPTIONS = [50, 85, 100, 120, 150, 250];
export const COTA_A_REF = 100.0;

const SENDERS = [
  { key: 'boss',   caller: 'Chefe Ricardo (Sócio)', icon: '👔', pitch: 195 },
  { key: 'client', caller: 'Cliente — Sr. Roberto', icon: '💼', pitch: 230 },
  { key: 'intern', caller: 'Estagiário Lucas',      icon: '🎒', pitch: 340 },
];

const fmtCota = (v) => Number(v).toFixed(2).replace('.', ',');
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

let lastSenderKey = null;
let lastMode = null;
let lastCotaA = null;
let lastStakePair = null;

function pickSender() {
  const pool = SENDERS.filter((s) => s.key !== lastSenderKey);
  const s = pick(pool.length ? pool : SENDERS);
  lastSenderKey = s.key;
  return s;
}

function pickCotaA() {
  const pool = COTA_A_OPTIONS.filter((c) => c !== lastCotaA);
  const chosen = pick(pool.length ? pool : COTA_A_OPTIONS);
  lastCotaA = chosen;
  return chosen;
}

/** Verifica se (x, z) está em solo firme com margem segura das bordas de falésia/água. */
function isSafeStakeSpot(scenario, x, z, edgeMargin = 1.85) {
  const y = scenario.getGroundHeight(x, z);
  if (y < 0.55) return null;
  // Fora da edificação alvo (quando houver)
  if (!scenario.hideTargetBuilding && x >= -2.4 && x <= 14.5 && z >= -6.1 && z <= 6.1) return null;
  // Fora da casinha nórdica e do spawn imediato
  const cot = scenario.cottagePos || (scenario.id === 'flat' ? { x: -33, z: -16.5 } : { x: -52, z: 4.5 });
  if (Math.hypot(x - cot.x, z - cot.z) < 4.8) return null;
  if (Math.hypot(x - scenario.spawn.x, z - scenario.spawn.z) < 3.0) return null;

  const maxSlope = scenario.isSmoothTerrain ? 0.45 : 0.15;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const ny = scenario.getGroundHeight(x + Math.cos(a) * edgeMargin, z + Math.sin(a) * edgeMargin);
    if (ny < 0.45 || Math.abs(ny - y) > maxSlope) return null;
  }
  return { x: Number(x.toFixed(1)), z: Number(z.toFixed(1)), y: Number(y.toFixed(3)) };
}

/** Amostra candidatos caminháveis por toda a ilha (térreo, degraus largos/patamares e platô superior). */
function collectStakeCandidates(scenario) {
  const b = scenario.bounds || { minX: -66, maxX: 25, minZ: -29, maxZ: 28 };
  const spots = [];

  // Grade espaçada cobrindo os terraços baixos/médios da ilha com folga >= 1,85 m das falésias
  for (let x = b.minX + 2.5; x <= b.maxX - 2.5; x += 3.8) {
    for (let z = b.minZ + 2.5; z <= b.maxZ - 2.5; z += 3.8) {
      const jx = x + (Math.random() - 0.5) * 1.4;
      const jz = z + (Math.random() - 0.5) * 1.4;
      const sp = isSafeStakeSpot(scenario, jx, jz, 1.85);
      if (sp && (scenario.id !== 'hills' || sp.y <= 3.8)) spots.push(sp);
    }
  }

  // Inclui centros de degraus amplos / patamares intermediários (para nivelamento simples de 1 lance!)
  for (const blk of (scenario.upperBlocks || [])) {
    if (blk.isStep && Number.isFinite(blk.cx) && Number.isFinite(blk.cz)) {
      const sp = isSafeStakeSpot(scenario, blk.cx, blk.cz, 1.45);
      if (sp) spots.push(sp);
    }
  }
  return spots;
}

/** Sorteia Estacas A e B variadas em aclive ou declive, dist >= 10 m, alcançáveis em 1 ou 2 lances. */
function pickLevelingStakes(scenario) {
  const cotaA = pickCotaA();
  const candidates = collectStakeCandidates(scenario);
  const wantClimb = Math.random() < 0.5; // 50% aclive (Δh > 0), 50% declive (Δh < 0)

  const isHills = scenario.id === 'hills';
  const minDh = isHills ? 0.7 : 0.8;
  const maxDh = isHills ? 2.8 : 5.8;
  const minDist = isHills ? 14.0 : 10.0;
  const maxDist = isHills ? 35.0 : 48.0;

  const buildPairs = (climbDir) => {
    const pairs = [];
    for (let i = 0; i < candidates.length; i++) {
      const a = candidates[i];
      for (let j = i + 1; j < candidates.length; j++) {
        const b = candidates[j];
        const dhRaw = b.y - a.y;
        const absDh = Math.abs(dhRaw);
        if (absDh < minDh || absDh > maxDh) continue;
        const dist = Math.hypot(b.x - a.x, b.z - a.z);
        if (dist < minDist || dist > maxDist) continue;

        const lo = dhRaw > 0 ? a : b;
        const hi = dhRaw > 0 ? b : a;
        const stA = climbDir ? lo : hi;
        const stB = climbDir ? hi : lo;

        // Pontuação para priorizar quadrantes diferentes da missão anterior
        let diversity = Math.random() * 6;
        if (lastStakePair) {
          const dPrevA = Math.hypot(stA.x - lastStakePair.a.x, stA.z - lastStakePair.a.z);
          const dPrevB = Math.hypot(stB.x - lastStakePair.b.x, stB.z - lastStakePair.b.z);
          diversity += Math.min(35, (dPrevA + dPrevB) * 0.5);
        }
        pairs.push({ stakeA: stA, stakeB: stB, absDh, score: diversity });
      }
    }
    return pairs;
  };

  let pairs = buildPairs(wantClimb);
  if (!pairs.length) pairs = buildPairs(!wantClimb);

  let chosen;
  if (pairs.length) {
    // Alterna organicamente entre simples (<= 3,2 m) e composto (> 3,2 m) quando ambos existem
    const simple = pairs.filter((p) => p.absDh <= 3.2);
    const compound = pairs.filter((p) => p.absDh > 3.2);
    const pool = (simple.length && compound.length)
      ? (Math.random() < 0.55 ? simple : compound)
      : pairs;
    pool.sort((u, v) => v.score - u.score);
    const topSlice = pool.slice(0, Math.max(1, Math.ceil(pool.length * 0.25)));
    chosen = pick(topSlice);
  } else {
    // Fallback de segurança caso algum relevo extremo falhe na amostragem
    const a = { x: -16, z: 14, y: scenario.getGroundHeight(-16, 14) };
    const b = { x: -34, z: 16, y: scenario.getGroundHeight(-34, 16) };
    chosen = { stakeA: a, stakeB: b };
  }

  lastStakePair = { a: chosen.stakeA, b: chosen.stakeB };
  const deltaH = Number((chosen.stakeB.y - chosen.stakeA.y).toFixed(3));
  const cotaB = Number((cotaA + deltaH).toFixed(3));
  const isCompound = Math.abs(deltaH) > 3.2;

  return { stakeA: chosen.stakeA, stakeB: chosen.stakeB, cotaA, deltaH, cotaB, isCompound };
}

function buildBriefing(kind, scenario, extra) {
  const sender = pickSender();

  if (kind === 'farol_completo') {
    const cStr = `${fmtCota(extra.rn.cota)} m`;
    const vHint = scenario.hillsVariant === 'above'
      ? 'Suba até o Marco RN verde no topo da colina mirante para instalar o tripé!'
      : 'Instale o Teodolito no mesmo terraço do Marco RN verde!';
    return {
      id: `alt_brief_full_${scenario.hillsVariant}`,
      caller: 'Chefe Ricardo (Sócio)', icon: '👔', pitch: 195,
      text: `Alô, equipe! A engenharia vai reformar o Farol distante e precisamos do SERVIÇO COMPLETO: (1) a Cota da base do rochedo partindo da RN (${cStr}) e (2) a Altura total H da torre! ${vHint} Meça hᵢ com [T], mande o Estagiário nadar com a Mira ([Q]) e feche os dois valores na caderneta!`,
      options: [
        { label: 'Pode deixar! Marco RN + hᵢ + Mira no Farol + Z₁/Z₂.', reply: 'Isso aí! Transporte de cota + 2 triângulos no mesmo relatório. Câmbio!' },
        { label: 'Entendido — vou conferir tudo no Modo Croqui 3D [B] antes de entregar.', reply: 'Excelente! Precisão total pra reforma do Farol!' },
      ],
      mandatory: true,
    };
  }

  if (kind === 'farol_cota') {
    const cStr = `${fmtCota(extra.rn.cota)} m`;
    return {
      id: `alt_brief_cota_${scenario.hillsVariant}_${sender.key}`,
      caller: sender.caller, icon: sender.icon, pitch: sender.pitch,
      text: `Oi, campo! Precisamos transportar a Cota do Marco RN verde (${cStr}) até a base do rochedo do Farol! Instale o Teodolito no platô da RN, meça hᵢ com [T], envie o Estagiário com a Mira ([Q]) e calcule Cota = Cota RN + hᵢ + Δh − FM!`,
      options: [
        { label: 'Combinado! Vou montar na RN, medir hᵢ e ler FS/FM/FI/Z.', reply: 'Perfeito! Atenção ao sinal de Δh quando Z > 90°!' },
        { label: 'Já vou mandar o Estagiário nadar até a base do Farol!', reply: 'Show! Boa leitura na ocular 12×!' },
      ],
      mandatory: true,
    };
  }

  if (kind === 'farol_altura') {
    const v = scenario.hillsVariant || 'mid';
    const hint = v === 'above'
      ? 'Suba pulando os degraus até o topo da colina mirante mais alta da ilha para ficar acima do topo do Farol (Z₁ > 90° e Z₂ > 90°)!'
      : v === 'below'
        ? 'O Farol está no alto de uma falésia costeira (Z₁ < 90° e Z₂ < 90°) — lembre de subtrair os dois triângulos!'
        : 'Arme o Teodolito em um terraço intermediário de Colinas (Z₁ < 90° no topo e Z₂ > 90° na base) e some os dois triângulos!';
    const texts = {
      boss: `Alô, campo! Sem trena hoje — precisamos da altura total H do FAROL distante! ${hint} Mande o Estagiário nadar até a base do Farol com a Mira Falante ([Q]), leia FS, FI e Z para achar Dₕ = 100·(FS−FI)·sen²(Z) e feche H!`,
      client: `Oi, topógrafo! Queremos a altura exata H do Farol costeiro lá no mar! ${hint} Envie o estagiário com a Mira Falante ([Q]), calcule Dₕ pela taqueometria e feche H com as visadas de topo (Z₁) e base (Z₂)!`,
      intern: `Chefia, já tô pronto pra cair na água e nadar até a base do Farol com a Mira Falante! ${hint} Aperte [Q], use zoom até 12× na ocular para ler FS, FI e Z, e feche H na caderneta!`,
    };
    return {
      id: `alt_brief_taq_${v}_${sender.key}`,
      caller: sender.caller, icon: sender.icon, pitch: sender.pitch,
      text: texts[sender.key],
      options: [
        { label: 'Pode deixar! Teodolito no terraço e Mira na base do Farol.', reply: 'Isso aí! Dₕ = 100·(FS−FI)·sen²(Z) + 2 triângulos resolve o Farol sem trena. Câmbio!' },
        { label: 'Entendido — vou usar o zoom 12× na ocular para ler os 3 fios.', reply: 'Perfeito! Capricha nas leituras de FS, FI, Z₁ e Z₂!' },
      ],
      mandatory: true,
    };
  }

  const levelInfo = extra;

  const cotaStr = `${fmtCota(levelInfo.cotaA)} m`;
  const dirTxt = levelInfo.deltaH >= 0 ? 'em subida (aclive)' : 'em descida (declive, atenção ao sinal negativo!)';
  const lanceHint = scenario.id === 'hills'
    ? 'O relevo de colinas suaves é ideal para praticar com o Nível Óptico e a Mira Falante — chame o estagiário com [Q] nas estacas A e B!'
    : levelInfo.isCompound
      ? 'Como o desnível supera o alcance de 1 lance da mira de 4 m, faça em 2 lances usando um degrau intermediário!'
      : 'Estacione o Nível Óptico num ponto intermediário de onde enxergue a Mira nas duas estacas (Ré em A e Vante em B)!';

  const texts = {
    boss: `Atenção, equipe! Missão de NIVELAMENTO GEOMÉTRICO ${dirTxt}: a Estaca A (azul) tem Cota = ${cotaStr} e precisamos descobrir a Cota da Estaca B (laranja). Use o Nível Óptico, chame o estagiário com [Q] e calcule Δh = Ré − Vante. ${lanceHint}`,
    client: `Olá! Precisamos da Cota exata da Estaca B (laranja) partindo da Estaca A (${cotaStr}), num trecho ${dirTxt}. Monte o Nível Óptico (Z = 90°), faça Ré em A e Vante em B! ${lanceHint}`,
    intern: `Chefia, cravei a Estaca A (azul, ${cotaStr}) e a Estaca B (laranja) ${dirTxt}! Me chama com [Q] perto da estaca que eu corro segurar a Mira Falante pra você ler Ré − Vante! ${lanceHint}`,
  };
  return {
    id: `alt_brief_niv_${scenario.id}_${sender.key}`,
    caller: sender.caller, icon: sender.icon, pitch: sender.pitch,
    text: texts[sender.key],
    options: [
      { label: 'Combinado! Vou equipar o Nível Óptico e ler Ré e Vante.', reply: 'Show! Lembra: Ré menos Vante (nunca ao contrário!). Bom levantamento!' },
      { label: 'Entendido, já vou posicionar o tripé e a Mira.', reply: 'Beleza! Qualquer coisa me chama com [Q] pra segurar a mira! Câmbio!' },
    ],
    mandatory: true,
  };
}

const MISSION_KINDS = ['nivelamento', 'farol_altura', 'farol_cota', 'farol_completo'];

/** Cria uma missão da Fase 02 em Colinas (`nivelamento`, `farol_altura`, `farol_cota` ou `farol_completo`). */
export function createAltimetryMission(scenario, forcedKind = null) {
  const pool = MISSION_KINDS.filter((k) => k !== lastMode);
  const kind = MISSION_KINDS.includes(forcedKind) ? forcedKind : pick(pool.length ? pool : MISSION_KINDS);
  lastMode = kind;

  if (kind !== 'nivelamento') {
    const lh = scenario.lighthouse;
    const v = scenario.hillsVariant || 'mid';
    const needsRn = kind === 'farol_cota' || kind === 'farol_completo';
    const baseCota = pickCotaA();
    const rnPt = scenario.rnPos || { x: -24, y: 1.34, z: -12 };
    const rn = needsRn ? { x: rnPt.x, y: rnPt.y, z: rnPt.z, cota: Number((baseCota + rnPt.y).toFixed(2)) } : null;
    const cotaFarol = rn && lh ? Number((rn.cota + (lh.baseY - rn.y)).toFixed(2)) : null;
    const badgeMap = { farol_altura: 'FAROL · ALTURA H', farol_cota: 'FAROL · COTA (RN)', farol_completo: 'REFORMA DO FAROL · COMPLETO' };
    const titleMap = { farol_altura: 'Altura do Farol (2 Triângulos)', farol_cota: 'Transporte de Cota até o Farol', farol_completo: 'Serviço Completo — Reforma do Farol' };
    const descMap = {
      farol_altura: 'Envie o Estagiário com a Mira para a base do Farol ([Q]), calcule Dₕ e feche a altura total H com Z₁ (topo) e Z₂ (base).',
      farol_cota: `Monte o Teodolito no Marco RN (${fmtCota(rn?.cota ?? 100)} m), meça hᵢ ([T]), leia FS/FM/FI/Z na Mira do Farol e calcule a Cota da base.`,
      farol_completo: `Monte o Teodolito no Marco RN (${fmtCota(rn?.cota ?? 100)} m), meça hᵢ ([T]), leia a Mira no Farol e entregue a Cota da base + a Altura total H.`,
    };
    return {
      mode: 'taqueometria',
      missionKind: kind,
      hillsVariant: v,
      badge: badgeMap[kind],
      title: titleMap[kind],
      shortDesc: descMap[kind],
      recommendedEquip: 'theodolite',
      enforceStationZone: false,
      targetH: lh ? lh.targetH : scenario.targetH,
      lighthouse: lh || null,
      rn,
      cotaFarol,
      initialMira: lh ? { ...lh.miraPos } : { x: 45.6, y: 2.1, z: -11.4 },
      stakes: null,
      briefing: buildBriefing(kind, scenario, { rn }),
    };
  }

  const levelInfo = pickLevelingStakes(scenario);
  const cotaStr = `${fmtCota(levelInfo.cotaA)} m`;
  const dirLabel = levelInfo.deltaH >= 0 ? 'aclive' : 'declive';
  return {
    mode: 'nivelamento',
    missionKind: 'nivelamento',
    badge: 'NIVELAMENTO GEOMÉTRICO',
    title: `Nivelamento · ${scenario.title}`,
    shortDesc: `Trecho em ${dirLabel}: com Cota A = ${cotaStr}, use o Nível Óptico e a Mira Falante para obter Ré e Vante e calcular a Cota da Estaca B${levelInfo.isCompound ? ' (2 lances pelos degraus)' : ''}.`,
    recommendedEquip: 'level',
    enforceStationZone: false,
    cotaA: levelInfo.cotaA,
    deltaH: levelInfo.deltaH,
    cotaB: levelInfo.cotaB,
    isCompound: levelInfo.isCompound,
    rn: null,
    initialMira: { ...levelInfo.stakeA },
    stakes: { a: levelInfo.stakeA, b: levelInfo.stakeB },
    briefing: buildBriefing('nivelamento', scenario, levelInfo),
  };
}
