/**
 * AltimetryMission — Sorteio das 2 missões da Fase 02 (Taqueometria vs. Nivelamento Geométrico)
 * nos 3 mapas com desnível (`mid` Dois Platôs, `below` Acrópole, `above` Mirante),
 * posicionamento garantido das Estacas A/B (alcançáveis pela Mira de 4,00 m) e Briefings no rádio.
 */

export const ALTIMETRY_TERRAIN_IDS = ['mid', 'below', 'above'];
export const COTA_A_REF = 100.0;

const SENDERS = [
  { key: 'boss',   caller: 'Chefe Ricardo (Sócio)', icon: '👔', pitch: 195 },
  { key: 'client', caller: 'Cliente — Sr. Roberto', icon: '💼', pitch: 230 },
  { key: 'intern', caller: 'Estagiário Lucas',      icon: '🎒', pitch: 340 },
];

let lastSenderKey = null;
let lastMode = null;

function pickSender() {
  const pool = SENDERS.filter((s) => s.key !== lastSenderKey);
  const s = (pool.length ? pool : SENDERS)[Math.floor(Math.random() * (pool.length ? pool.length : SENDERS.length))];
  lastSenderKey = s.key;
  return s;
}

/** Calcula posições seguras das Estacas A e B no mapa, garantindo desnível alcançável com mira de 4 m. */
function pickLevelingStakes(scenario) {
  const gy = (x, z) => scenario.getGroundHeight(x, z);
  const mk = (x, z) => ({ x, z, y: gy(x, z) });

  let candidates;
  if (scenario.id === 'mid') {
    candidates = [
      // Nivelamento simples (1 estação intermediária nos degraus)
      { a: mk(-14.5, 11.2), b: mk(-27.8, 13.4), kind: 'simples' },
      // Nivelamento composto (2 estações ligando o pátio ao platô superior)
      { a: mk(-14.5, 11.2), b: mk(-33.0, 5.5), kind: 'composto' },
    ];
  } else if (scenario.id === 'below') {
    candidates = [
      { a: mk(-14.8, 11.6), b: mk(-5.2, 13.4), kind: 'simples' },
      { a: mk(-14.8, 11.6), b: mk(-2.8, 6.2), kind: 'composto' },
    ];
  } else {
    // Mirante (`above`): degraus para patamar intermediário ou patamar -> mirante
    candidates = [
      { a: mk(-4.8, 13.2), b: mk(-25.5, 14.5), kind: 'composto' },
      { a: mk(-25.5, 14.5), b: mk(-33.5, 4.2), kind: 'composto' },
      { a: mk(-15.2, 15.6), b: mk(-25.5, 14.5), kind: 'simples' },
    ];
  }

  // Filtra pares válidos (ambos em solo seco com desnível > 0,6 m)
  const valid = candidates.filter((c) => c.a.y > 0.5 && c.b.y > 0.5 && Math.abs(c.b.y - c.a.y) >= 0.6);
  const chosen = valid[Math.floor(Math.random() * valid.length)] || candidates[0];

  // Às vezes inverte A e B para gerar também desníveis negativos (descida)!
  const swap = Math.random() < 0.35;
  const stakeA = swap ? chosen.b : chosen.a;
  const stakeB = swap ? chosen.a : chosen.b;
  const deltaH = Number((stakeB.y - stakeA.y).toFixed(3));
  const cotaB = Number((COTA_A_REF + deltaH).toFixed(3));
  const isCompound = Math.abs(deltaH) > 2.9;

  return { stakeA, stakeB, deltaH, cotaB, isCompound };
}

function buildBriefing(mode, scenario, levelInfo) {
  const sender = pickSender();
  const isElevatedLocked = scenario.id === 'mid' || scenario.id === 'above';

  if (mode === 'taqueometria') {
    const mapNote = isElevatedLocked
      ? 'O pátio inferior está interditado pro tripé, então arme o Teodolito no platô superior.'
      : 'Escolha uma boa estação com visada limpa da torre na falésia.';
    const texts = {
      boss: `Alô, campo! Sem trena hoje — em terreno com desnível a gente vai de TAQUEOMETRIA! ${mapNote} A Mira Falante já tá na base da edificação: leia FS, FM, FI e Z pra calcular D_H = 100·(FS−FI)·sen²(Z) e feche a altura total H!`,
      client: `Oi, topógrafo! Precisamos da altura total H daquela construção branca usando a Mira Falante! ${mapNote} Use o Teodolito na ocular pra ler os 3 fios (FS, FM, FI), achar a distância horizontal D_H e fechar a altura H!`,
      intern: `Chefia, já deixei a Mira Falante plantada lá na base do prédio! ${mapNote} Hoje é taqueometria pura: lê FS, FM, FI e o ângulo zenital Z na mira pra achar D_H, e depois lê topo e base pra entregar o H na caderneta!`,
    };
    return {
      id: `alt_brief_taq_${scenario.id}_${sender.key}`,
      caller: sender.caller,
      icon: sender.icon,
      pitch: sender.pitch,
      text: texts[sender.key],
      options: [
        { label: 'Pode deixar! Teodolito no tripé e olho nos 3 fios.', reply: 'Isso aí! D_H = 100·(FS−FI)·sen²(Z) resolve o desnível sem trena. Câmbio!' },
        { label: 'Entendido — se uma árvore tampar, movo a Mira com [M].', reply: 'Perfeito! Boa leitura na régua e capricho na caderneta!' },
      ],
      mandatory: true,
    };
  }

  // Nivelamento Geométrico
  const lanceHint = levelInfo.isCompound
    ? 'Como o desnível é alto pra uma mira de 4 m, faça em 2 lances (nivelamento composto usando um degrau intermediário como ponto de mudança)!'
    : 'Estacione o Nível Óptico num ponto intermediário de onde enxergue a Mira nas duas estacas (Ré em A e Vante em B)!';

  const texts = {
    boss: `Atenção, equipe! Missão de NIVELAMENTO GEOMÉTRICO: a Estaca A (azul) tem Cota = 100,00 m e precisamos descobrir a Cota da Estaca B (laranja). Troque o equipamento pro Nível Óptico, use a Mira com [M] e calcule Δh = Ré − Vante. ${lanceHint}`,
    client: `Olá! O projeto precisa da Cota exata da Estaca B (laranja) partindo da Estaca A (100,00 m). Monte o Nível Óptico (luneta travada na horizontal), faça a leitura de Ré em A e Vante em B movendo a Mira com [M]! ${lanceHint}`,
    intern: `Chefia, cravei as Estacas A (azul, 100,00 m) e B (laranja) no terreno e deixei a Mira lá na A! Agora é Nivelamento Geométrico com o Nível Óptico: Ré − Vante dá o Δh e soma na Cota A! ${lanceHint}`,
  };
  return {
    id: `alt_brief_niv_${scenario.id}_${sender.key}`,
    caller: sender.caller,
    icon: sender.icon,
    pitch: sender.pitch,
    text: texts[sender.key],
    options: [
      { label: 'Combinado! Vou equipar o Nível Óptico e ler Ré e Vante.', reply: 'Show! Lembra: Ré menos Vante (nunca ao contrário!). Bom levantamento!' },
      { label: 'Entendido, já vou posicionar o tripé e a Mira com [M].', reply: 'Beleza! Qualquer coisa usa os degraus intermediários. Câmbio!' },
    ],
    mandatory: true,
  };
}

/** Cria uma missão completa de Fase 02 (Taqueometria ou Nivelamento Geométrico) para o cenário atual. */
export function createAltimetryMission(scenario, forcedMode = null) {
  const mode = forcedMode === 'taqueometria' || forcedMode === 'nivelamento'
    ? forcedMode
    : (lastMode ? (Math.random() < 0.72 ? (lastMode === 'taqueometria' ? 'nivelamento' : 'taqueometria') : lastMode) : (Math.random() < 0.5 ? 'taqueometria' : 'nivelamento'));
  lastMode = mode;

  if (mode === 'taqueometria') {
    const miraY = scenario.getGroundHeight(-0.6, 0);
    const initialMira = { x: -0.6, y: miraY > 0.4 ? miraY : scenario.buildingBaseY, z: 0 };
    return {
      mode: 'taqueometria',
      badge: 'TAQUEOMETRIA',
      title: `Taqueometria · ${scenario.title}`,
      shortDesc: 'Leia FS, FM, FI e Z na Mira Falante (K = 100) para calcular D_H e determine a altura total H da edificação branca.',
      recommendedEquip: 'theodolite',
      enforceStationZone: true,
      targetH: scenario.targetH,
      initialMira,
      stakes: null,
      briefing: buildBriefing('taqueometria', scenario, null),
    };
  }

  const levelInfo = pickLevelingStakes(scenario);
  return {
    mode: 'nivelamento',
    badge: 'NIVELAMENTO GEOMÉTRICO',
    title: `Nivelamento · ${scenario.title}`,
    shortDesc: `Com Cota A = 100,00 m, use o Nível Óptico e a Mira Falante ([M]) para obter Ré e Vante e calcular a Cota da Estaca B${levelInfo.isCompound ? ' (em 2 lances pelos degraus)' : ''}.`,
    recommendedEquip: 'level',
    enforceStationZone: false, // Permite estacionar nos degraus intermediários para alcançar A e B com a mira de 4 m!
    cotaA: COTA_A_REF,
    deltaH: levelInfo.deltaH,
    cotaB: levelInfo.cotaB,
    isCompound: levelInfo.isCompound,
    initialMira: { ...levelInfo.stakeA },
    stakes: { a: levelInfo.stakeA, b: levelInfo.stakeB },
    briefing: buildBriefing('nivelamento', scenario, levelInfo),
  };
}
