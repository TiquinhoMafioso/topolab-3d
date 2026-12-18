/**
 * Company — Motor global do Escritório de Topografia do TopoLab 3D.
 * Persiste saldo, reputação, patentes, equipamentos, skins, histórico e ranking regional
 * em localStorage['topolab_company_v1'] e dispara 'topolab:company-change' em toda atualização.
 */

const STORAGE_KEY = 'topolab_company_v1';

export const RANKS = [
  { id: 'intern', title: 'Estagiário de Campo', minRep: 0 },
  { id: 'freelancer', title: 'Topógrafo Autônomo', minRep: 150 },
  { id: 'local', title: 'Escritório Local', minRep: 400 },
  { id: 'regional', title: 'Consultoria Regional', minRep: 800 },
  { id: 'national', title: 'Referência Nacional', minRep: 1500 },
];

export const SHOP_ITEMS = [
  {
    id: 'calc_pocket',
    name: 'Calculadora de Bolso',
    price: 250,
    icon: '🧮',
    type: 'upgrade',
    desc: 'Libera uma mini calculadora científica em graus (+ − × ÷, sen, cos, tan) na aba Anotações do caderno.',
  },
  {
    id: 'ocular_8x',
    name: 'Ocular de Longo Alcance',
    price: 450,
    icon: '🔭',
    type: 'upgrade',
    desc: 'Amplia o zoom máximo da luneta do teodolito de 5× para 8× para visadas de alta precisão.',
  },
  {
    id: 'vip_license',
    name: 'Alvará de Contratos VIP',
    price: 700,
    icon: '📜',
    type: 'upgrade',
    desc: 'Desbloqueia obras de grande porte (contratos VIP) com pagamento e reputação 1,6× maiores.',
  },
  {
    id: 'skin_eng',
    name: 'Uniforme Engenheiro',
    price: 200,
    icon: '👷',
    type: 'skin',
    desc: 'Capacete branco e colete azul-marinho refletivo equipável no sprite 2D do topógrafo.',
  },
  {
    id: 'skin_neon',
    name: 'Uniforme Alta Visibilidade',
    price: 300,
    icon: '🦺',
    type: 'skin',
    desc: 'Capacete verde-neon e colete limão de alta visibilidade equipável no sprite 2D.',
  },
];

const RIVAL_OFFICES = [
  { name: 'GeoPonto Levantamentos', reputation: 110, completedContracts: 3 },
  { name: 'Rumo Certo Topografia', reputation: 280, completedContracts: 6 },
  { name: 'Planimetria Sul Ltda.', reputation: 520, completedContracts: 11 },
  { name: 'Azimute & Nível Engenharia', reputation: 860, completedContracts: 18 },
  { name: 'Vértice Geotecnologia', reputation: 1290, completedContracts: 26 },
  { name: 'Horizonte Geodésia Nacional', reputation: 1760, completedContracts: 38 },
];

const FEEDBACK_COMMENTS = {
  S: [
    'Precisão impressionante! O laudo bateu na casa dos centímetros com o projeto executivo. Recomendo sem hesitar!',
    'Trabalho impecável em campo — entrega limpa, rápida e com rigor técnico exemplar. Já estamos separando novos contratos.',
    'Excelente levantamento altimétrico! Nossa equipe de engenharia aprovou de primeira sem nenhuma ressalva.',
  ],
  A: [
    'Muito bom serviço! A medição ficou bem dentro das normas técnicas e o relatório foi entregue com clareza.',
    'Atendimento profissional e medição confiável. Com certeza voltaremos a contratar seu escritório nas próximas obras.',
    'Ótimo resultado no levantamento da fachada. Cumpriu o prazo e os parâmetros de precisão solicitados.',
  ],
  B: [
    'Laudo aprovado dentro da tolerância, mas notamos uma pequena folga na precisão. Um ajuste mais fino na ocular ajudaria na próxima.',
    'Serviço entregue dentro do limite aceitável para o processo. Para obras críticas, busque reduzir ainda mais a margem de erro.',
    'Atendeu ao escopo mínimo da vistoria e foi liberado, embora haja espaço para melhorar a precisão angular.',
  ],
};

function defaultState() {
  return {
    ownerName: '',
    name: 'Meu Escritório Topográfico',
    isSetupDone: false,
    money: 0,
    reputation: 0,
    completedContracts: 0,
    totalErrorSum: 0,
    ownedItems: [],
    equippedSkin: 'default',
    history: [],
    feedbacks: [],
    hasUnreadCall: false,
  };
}

export function getCompany() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    return {
      ...defaultState(),
      ...parsed,
      ownedItems: Array.isArray(parsed.ownedItems) ? parsed.ownedItems : [],
      history: Array.isArray(parsed.history) ? parsed.history : [],
      feedbacks: Array.isArray(parsed.feedbacks) ? parsed.feedbacks : [],
    };
  } catch {
    return defaultState();
  }
}

function saveCompany(state, meta = {}) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Modo privado sem storage
  }
  window.dispatchEvent(new CustomEvent('topolab:company-change', { detail: { company: state, ...meta } }));
  return state;
}

export function hasItem(itemId) {
  return getCompany().ownedItems.includes(itemId);
}

export function getRankInfo(reputation) {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (reputation >= RANKS[i].minRep) idx = i;
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  const progressPct = next
    ? Math.max(0, Math.min(100, ((reputation - current.minRep) / (next.minRep - current.minRep)) * 100))
    : 100;
  return { current, next, progressPct, index: idx };
}

export function setCompanyName(name) {
  const clean = String(name || '').trim().slice(0, 42);
  if (!clean) return getCompany();
  const st = getCompany();
  st.name = clean;
  return saveCompany(st, { reason: 'rename' });
}

export function completeSetup(ownerName, companyName) {
  const cleanOwner = String(ownerName || '').trim().slice(0, 36);
  const cleanCompany = String(companyName || '').trim().slice(0, 42);
  const st = getCompany();
  if (cleanOwner) st.ownerName = cleanOwner;
  if (cleanCompany) st.name = cleanCompany;
  st.isSetupDone = true;
  st.hasUnreadCall = true; // ligação de boas-vindas ao abrir o escritório
  return saveCompany(st, { reason: 'setup' });
}

export function markFeedbacksRead() {
  const st = getCompany();
  let changed = false;
  st.feedbacks.forEach((fb) => {
    if (fb.unread) { fb.unread = false; changed = true; }
  });
  if (changed) saveCompany(st, { reason: 'feedback-read' });
  return st;
}

export function getUnreadFeedbackCount(st = getCompany()) {
  return st.feedbacks.filter((f) => f.unread).length;
}

export function clearUnreadCall() {
  const st = getCompany();
  if (!st.hasUnreadCall) return st;
  st.hasUnreadCall = false;
  return saveCompany(st, { reason: 'call-read' });
}

export function buyItem(itemId) {
  const item = SHOP_ITEMS.find((it) => it.id === itemId);
  if (!item) return { ok: false, reason: 'Item não encontrado.' };
  const st = getCompany();
  if (st.ownedItems.includes(itemId)) return { ok: false, reason: 'Item já adquirido.' };
  if (st.money < item.price) return { ok: false, reason: `Saldo insuficiente (faltam R$ ${item.price - st.money}).` };

  st.money -= item.price;
  st.ownedItems.push(itemId);
  if (item.type === 'skin') st.equippedSkin = itemId;
  saveCompany(st, { reason: 'buy', itemId });
  return { ok: true, company: st };
}

export function equipSkin(skinId) {
  const st = getCompany();
  if (skinId !== 'default' && !st.ownedItems.includes(skinId)) {
    return { ok: false, reason: 'Uniforme ainda não adquirido.' };
  }
  st.equippedSkin = skinId;
  saveCompany(st, { reason: 'skin', skinId });
  return { ok: true, company: st };
}

/**
 * Avalia recompensa de um contrato aprovado (erro ≤ 0,35 m).
 */
export function evaluateContractResult({ contract, errorMeters, attempts = 1 }) {
  const absErr = Math.abs(errorMeters);
  let rank = 'B';
  let stars = 3;
  let payMult = 0.85;
  let repMult = 0.55;
  let precisionBonus = 0;

  if (absErr <= 0.05) {
    rank = 'S';
    stars = 5;
    payMult = 1.3;
    repMult = 1.0;
    precisionBonus = 25;
  } else if (absErr <= 0.15) {
    rank = 'A';
    stars = 4;
    payMult = 1.0;
    repMult = 0.8;
  }

  const wrongAttempts = Math.max(0, attempts - 1);
  const attemptFactor = Math.max(0.3, 1 - 0.2 * wrongAttempts);
  const rawRep = contract.baseRep * repMult + precisionBonus;
  const earnedMoney = Math.round(contract.basePay * payMult);
  const earnedRep = Math.max(1, Math.round(rawRep * attemptFactor));

  return {
    rank,
    stars,
    errorMeters: absErr,
    errorCm: Math.round(absErr * 100),
    earnedMoney,
    earnedRep,
    wrongAttempts,
    attemptFactor,
  };
}

export function completeContract({ contract, errorMeters, attempts = 1 }) {
  const st = getCompany();
  const prevRank = getRankInfo(st.reputation).current;
  const result = evaluateContractResult({ contract, errorMeters, attempts });

  st.money += result.earnedMoney;
  st.reputation += result.earnedRep;
  st.completedContracts += 1;
  st.totalErrorSum = Number((st.totalErrorSum + result.errorMeters).toFixed(4));
  st.history.unshift({
    id: contract.id,
    client: contract.client,
    title: contract.title,
    isVip: Boolean(contract.isVip),
    rank: result.rank,
    stars: result.stars,
    errorCm: result.errorCm,
    earnedMoney: result.earnedMoney,
    earnedRep: result.earnedRep,
    date: new Date().toLocaleDateString('pt-BR'),
  });
  st.history = st.history.slice(0, 15);

  const pool = FEEDBACK_COMMENTS[result.rank] || FEEDBACK_COMMENTS.A;
  const comment = pool[Math.floor(Math.random() * pool.length)];
  st.feedbacks.unshift({
    id: `FB-${Date.now().toString(36)}`,
    client: contract.client,
    service: contract.title,
    rank: result.rank,
    stars: result.stars,
    errorCm: result.errorCm,
    comment,
    date: new Date().toLocaleDateString('pt-BR'),
    unread: true,
  });
  st.feedbacks = st.feedbacks.slice(0, 20);
  st.hasUnreadCall = true;

  const newRankInfo = getRankInfo(st.reputation);
  const promoted = newRankInfo.current.id !== prevRank.id;
  saveCompany(st, { reason: 'reward', earnedMoney: result.earnedMoney, earnedRep: result.earnedRep });

  return {
    ...result,
    company: st,
    rankInfo: newRankInfo,
    promoted,
    promotedTo: promoted ? newRankInfo.current.title : null,
  };
}

export function getAverageErrorCm(st = getCompany()) {
  if (!st.completedContracts) return null;
  return (st.totalErrorSum / st.completedContracts) * 100;
}

export function getLeaderboard() {
  const st = getCompany();
  const all = [
    ...RIVAL_OFFICES.map((r) => ({ ...r, isPlayer: false, rankTitle: getRankInfo(r.reputation).current.title })),
    {
      name: st.name,
      reputation: st.reputation,
      completedContracts: st.completedContracts,
      isPlayer: true,
      rankTitle: getRankInfo(st.reputation).current.title,
    },
  ].sort((a, b) => b.reputation - a.reputation);

  const entries = all.map((row, idx) => ({ ...row, position: idx + 1 }));
  const playerPosition = entries.find((e) => e.isPlayer)?.position || entries.length;
  return { entries, playerPosition };
}

export function buildCompanySummaryText() {
  const st = getCompany();
  const rank = getRankInfo(st.reputation).current.title;
  const { playerPosition } = getLeaderboard();
  const avgCm = getAverageErrorCm(st);
  const errStr = avgCm !== null ? `${avgCm.toFixed(1).replace('.', ',')} cm` : '—';
  return [
    '=== RESUMO DO ESCRITÓRIO — TOPOLAB 3D ===',
    `Empresa: ${st.name}`,
    `Patente: ${rank}`,
    `Reputação: ${st.reputation} pts (${playerPosition}º no Ranking Regional)`,
    `Saldo: R$ ${st.money}`,
    `Contratos Concluídos: ${st.completedContracts}`,
    `Erro Médio de Precisão: ${errStr}`,
  ].join('\n');
}
