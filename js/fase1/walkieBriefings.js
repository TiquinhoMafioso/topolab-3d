/**
 * WalkieBriefings — Chamadas obrigatórias de Briefing de Missão no Walkie-Talkie (Fase 01).
 * Dispara 5 s após entrar ou trocar de mapa, apresentando o objetivo daquela ilha
 * por 3 remetentes do escritório (Chefe, Cliente ou Estagiário) sem repetir o último.
 */

const SENDERS = {
  boss:   { key: 'boss',   caller: 'Chefe Ricardo (Sócio)', icon: '👔', pitch: 195 },
  client: { key: 'client', caller: 'Cliente — Sr. Roberto', icon: '💼', pitch: 230 },
  intern: { key: 'intern', caller: 'Estagiário Lucas',      icon: '🎒', pitch: 340 },
};

const BRIEFINGS_BY_TERRAIN = {
  // Ilha Plana (`flat`)
  flat: [
    {
      sender: 'boss',
      text: 'Alô, campo! Missão limpa nessa ilha plana: precisamos da altura total H da edificação branca no relatório de hoje. Nivele bem o teodolito, meça hᵢ e D na trena — e se alguma árvore tampar a visada, mude o tripé de lugar!',
      options: [
        { label: 'Pode deixar, já vou montar o tripé!', reply: 'Show! Quero essa cota H redondinha na caderneta. Câmbio!' },
        { label: 'Entendido, vou buscar um ponto livre das árvores.', reply: 'Isso aí, topografia raiz não briga com galho! Bom trabalho!' },
      ],
    },
    {
      sender: 'client',
      text: 'Oi, topógrafo! A prefeitura travou o alvará daquela torre branca porque falta a altura total H exata. Arma o teodolito aí no terreno plano, puxa a trena e cuidado com as copas das árvores na frente da fachada!',
      options: [
        { label: 'Fica tranquilo, Sr. Roberto, medição em andamento!', reply: 'Maravilha! Confio no seu nível e na sua trigonometria!' },
        { label: 'Já vou procurar a melhor linha de visada agora.', reply: 'Perfeito! Assim que fechar o cálculo, manda no caderno!' },
      ],
    },
    {
      sender: 'intern',
      text: 'Chefia, cheguei com a prancheta! Hoje é só levantar a altura total H da construção branca aí na frente: tripé nivelado, trena pro hᵢ e pro D, e mira no topo. Só desvia daquelas árvores grandonas pra não mirar num galho!',
      options: [
        { label: 'Anotado, Lucas! Já vou escolher a estação.', reply: 'Boa! Se precisar de ajuda eu seguro o café aqui na base!' },
        { label: 'Pode deixar, sem mirar em passarinho hoje.', reply: 'Haha fechou! Manda bala nesse levantamento!' },
      ],
    },
  ],

  // Ilha Dois Platôs (`mid` — estação obrigatória no platô superior)
  mid: [
    {
      sender: 'boss',
      text: 'Atenção no rádio! Precisamos da altura total H da edificação lá embaixo, mas o pátio inferior foi interditado pra equipamento por solo instável. Estacione o teodolito obrigatoriamente no platô superior e faça as duas visadas: topo (Z₁) e base (Z₂)!',
      options: [
        { label: 'Entendido! Tripé no platô superior e visadas Z₁ e Z₂.', reply: 'Exato! Depois desce pelos degraus só com a trena pra medir D. Câmbio!' },
        { label: 'Pode deixar, chefe — dois triângulos no jeito!', reply: 'Aí eu vi domínio! Entrega esse H com precisão cirúrgica!' },
      ],
    },
    {
      sender: 'client',
      text: 'Alô! A defesa civil isolou o pátio lá de baixo pra montagem do tripé, então você vai precisar medir a altura H do meu prédio a partir do platô alto mesmo. Não esquece de mirar tanto o topo quanto a base lá de cima!',
      options: [
        { label: 'Sem problema! Vou armar a estação aqui no platô.', reply: 'Ótimo! O importante é esse H chegar certinho pro projeto!' },
        { label: 'Já tô procurando uma brecha limpa entre as árvores.', reply: 'Excelente! Qualquer coisa desce a trena pelos degraus depois!' },
      ],
    },
    {
      sender: 'intern',
      text: 'Chefia, aviso urgente da obra: o térreo tá interditado pro tripé! Tem que montar o teodolito aqui no platô de cima e ler o ângulo do topo e da base da edificação branca pra achar a altura total H — aí depois desce pra puxar o D na trena!',
      options: [
        { label: 'Beleza, Lucas! Estação em cima e trena embaixo.', reply: 'Isso! Lembra dos dois triângulos na hora de fechar na caderneta!' },
        { label: 'Entendido, medição em andamento.', reply: 'Show! Vou deixar a planilha pronta esperando seu resultado!' },
      ],
    },
  ],

  // Ilha Mirante (`above` — estação obrigatória no platô superior acima do prédio)
  above: [
    {
      sender: 'boss',
      text: 'Câmbio, mirante! O objetivo é a altura total H da edificação lá no nível de baixo, mas a área inferior tá interditada pra estação. Arme o teodolito no platô superior, mire topo e base olhando para baixo (Z₁ e Z₂ > 90°) e meça D descendo os degraus!',
      options: [
        { label: 'Pode deixar, já vou montar o tripé no mirante!', reply: 'Boa! Olho vivo na subtração dos desníveis lá na caderneta!' },
        { label: 'Entendido — estação no alto e duas visadas pra baixo.', reply: 'Perfeito! Mostra como se resolve mirante sem suar!' },
      ],
    },
    {
      sender: 'client',
      text: 'Oi! Como o terreno ao redor da casinha lá embaixo tá interditado pro tripé, o levantamento da altura H vai ter que sair aí do mirante mesmo. Nivele o aparelho no platô alto, leia o topo e a base e depois confira a distância D!',
      options: [
        { label: 'Combinado! Vou posicionar o teodolito no mirante.', reply: 'Maravilha! Cuidado pra não tropeçar nos degraus com a trena!' },
        { label: 'Entendido, medição em andamento.', reply: 'Beleza! Aguardo a altura H no relatório!' },
      ],
    },
    {
      sender: 'intern',
      text: 'Uau, que vista aí do mirante! Olha só: o solo lá embaixo tá proibido pro tripé, então monta o teodolito no platô superior, mira o topo e a base da torre lá embaixo e depois desce pelos degraus pra puxar a distância D e fechar o H!',
      options: [
        { label: 'Fechou, Lucas! Já vou nivelar o aparelho aqui.', reply: 'Show! Atenção nos ângulos zenitais maiores que 90°, hein!' },
        { label: 'Pode deixar, vou cuidar da diferença dos triângulos.', reply: 'Boa chefia! Depois me ensina essa conta no escritório!' },
      ],
    },
  ],

  // Ilha Acrópole (`below` — torre no topo da falésia leste)
  below: [
    {
      sender: 'boss',
      text: 'Alô, Acrópole! Nossa tarefa hoje é a altura real H da torre lá no topo da falésia. Escolha um bom ponto de estação com visada limpa pro topo e pra base da construção (sem árvore na frente!) e use os degraus na encosta sul pra medir D!',
      options: [
        { label: 'Pode deixar, já vou escolher o ponto de estação!', reply: 'Beleza! Lembra que a base tá acima do teodolito — lê topo e base!' },
        { label: 'Entendido, medição em andamento.', reply: 'Show! Entrega essa altura H na caderneta com capricho!' },
      ],
    },
    {
      sender: 'client',
      text: 'Olá! Precisamos da altura H da construção lá em cima do rochedo — só a altura do prédio, sem somar o barranco! Posicione bem o teodolito pra enxergar topo e base limpos, e suba pelos degraus da encosta se precisar levar a trena até a fachada.',
      options: [
        { label: 'Anotado! Só a altura H da edificação, sem a falésia.', reply: 'Exatamente! A diferença entre topo e base resolve certinho!' },
        { label: 'Já vou procurar uma linha de visada bem aberta.', reply: 'Perfeito! Muito obrigado e bom levantamento!' },
      ],
    },
    {
      sender: 'intern',
      text: 'Chefia, a torre dessa ilha ficou lá no alto da falésia! Escolhe um ponto massa pro tripé onde dê pra ver tanto o topo quanto a base da construção sem árvore atrapalhando, depois sobe os degraus pra medir D e fecha a altura H na caderneta!',
      options: [
        { label: 'Pode deixar, Lucas! Já vou montar o tripé.', reply: 'Boa! Só não confunde a altura do morro com a altura da torre!' },
        { label: 'Entendido, vou garantir visada limpa de topo e base.', reply: 'É isso aí! Câmbio e bom trabalho na subida!' },
      ],
    },
  ],
};

let lastSenderKey = null;

export function pickMissionBriefing(terrainId) {
  const list = BRIEFINGS_BY_TERRAIN[terrainId] || BRIEFINGS_BY_TERRAIN.flat;
  const pool = list.filter((b) => b.sender !== lastSenderKey);
  const chosen = (pool.length ? pool : list)[Math.floor(Math.random() * (pool.length ? pool.length : list.length))];
  lastSenderKey = chosen.sender;
  const meta = SENDERS[chosen.sender] || SENDERS.boss;
  return {
    id: `brief_${terrainId}_${chosen.sender}`,
    caller: meta.caller,
    icon: meta.icon,
    pitch: meta.pitch,
    text: chosen.text,
    options: chosen.options,
    mandatory: true,
  };
}
