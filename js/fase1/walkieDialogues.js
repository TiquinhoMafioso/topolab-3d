/**
 * WalkieDialogues — Banco de chamadas bem-humoradas do Walkie-Talkie em campo
 * (contexto de escritório real de topografia & arquitetura: chefe, clientes,
 * estagiários, vizinhos intrometidos e família) com sorteio sem repetição (shuffle bag).
 */

export const NORMAL_CALLS = [
  {
    id: 'n1',
    caller: 'Chefe Ricardo (Sócio)',
    icon: '👔',
    pitch: 195,
    text: 'Alô, campo! A prefeitura pediu a altura exata dessa fachada ainda hoje. Já nivelou esse tripé ou tá só apreciando a vista?',
    options: [
      {
        label: 'Bolha cravada no centro, chefe! Precisão de escritório sério.',
        reply: 'Aí sim! Manda essa cota redondinha antes das cinco que eu pago o café!',
      },
      {
        label: 'Tô esperando o prédio colaborar e parar de mexer no vento.',
        reply: 'Se o prédio tiver mexendo, esquece a topografia e chama o engenheiro estrutural! Câmbio!',
      },
    ],
  },
  {
    id: 'n2',
    caller: 'Estagiário Lucas',
    icon: '🎒',
    pitch: 340,
    text: 'Chefia, socorro! Passei o último levantamento pro CAD e o prédio ficou 1,55 m mais baixo... acho que esqueci de somar o hᵢ de novo!',
    options: [
      {
        label: 'Respira! Soma a altura do instrumento antes de mandar pro arquiteto.',
        reply: 'Ufa!! Salvei o estágio mais um dia! Valeu, chefe!',
      },
      {
        label: 'Fala pro cliente que é pé-direito "aconchegante" estilo minimalista.',
        reply: 'Hahaha se eu falar isso o arquiteto me manda medir o estacionamento com régua de 30 cm!',
      },
    ],
  },
  {
    id: 'n3',
    caller: 'Cliente — Sr. Roberto',
    icon: '💼',
    pitch: 230,
    text: 'Oi, tudo bem? O arquiteto disse que você tá medindo a torre aí. Dá pra "arredondar" uns 3 metros pra cima pra caber uma cobertura gourmet?',
    options: [
      {
        label: 'Seu Roberto, o teodolito não negocia com a trigonometria não!',
        reply: 'Puxa vida, nem um chorinho na tangente? Tá bom, mede certinho então!',
      },
      {
        label: 'Só se o senhor assinar o termo de "altura emocional" da obra.',
        reply: 'Hahaha gostei da sinceridade! Manda o número real pro escritório depois!',
      },
    ],
  },
  {
    id: 'n4',
    caller: 'Dona Cleide (Vizinha da Janela)',
    icon: '🪟',
    pitch: 435,
    text: 'Ô moço do capacete! Essa luneta aí no tripé tá filmando minha sala? Se for pra construir um espigão tapando meu sol eu já vou reclamar!',
    options: [
      {
        label: 'Fica tranquila, dona Cleide! É um teodolito, nem tira foto... só mede ângulo.',
        reply: 'Sei não, viu? Mas já que não tira foto, tá desculpado. Bom trabalho aí!',
      },
      {
        label: 'Relaxa, tô só medindo pra ver se sua samambaia tá no prumo!',
        reply: 'A minha samambaia tá lindíssima, muito obrigada! E vê se não pisa no meu canteiro!',
      },
    ],
  },
  {
    id: 'n5',
    caller: 'Mãe (Linha Direta)',
    icon: '❤️',
    pitch: 465,
    text: 'Filho, consegui entrar nesse radinho! Você passou protetor solar aí no sol? E não esquece que hoje tem lasanha no almoço!',
    options: [
      {
        label: 'Passei sim, mãe! Termino essa medição e já tô indo pra lasanha!',
        reply: 'Ai que bom! Cuidado com esse telescópio caro aí no chão, viu? Beijo!',
      },
      {
        label: 'Mãe, isso é rádio de topografia... mas guarda um pedaço bem grande!',
        reply: 'Deixo separado no forno! E vê se não cai desse morro com essa trena!',
      },
    ],
  },
  {
    id: 'n6',
    caller: 'Arquiteta Camila (Escritório)',
    icon: '🏛️',
    pitch: 410,
    text: 'Oi! Tô fechando a fachada no 3D e o cliente jurou que o terreno era "retinho". Confirma pra mim se tem desnível aí ou se ele exagerou?',
    options: [
      {
        label: 'Retinho só na imaginação dele! Já tô puxando os ângulos do desnível.',
        reply: 'Sabia!! Todo cliente diz que o lote é plano até a gente chegar com o teodolito!',
      },
      {
        label: 'Plano tipo montanha-russa. Já te mando a altura exata da platibanda!',
        reply: 'Hahaha adoro! Manda na caderneta pra eu ajustar o corte longitudinal aqui!',
      },
    ],
  },
  {
    id: 'n7',
    caller: 'Estagiária Bia (No Escritório)',
    icon: '🧮',
    pitch: 485,
    text: 'Socorro! Joguei o ângulo zenital de 62° direto na tangente e deu que o sobrado do cliente tem 90 metros de altura! Quebrei a física?!',
    options: [
      {
        label: 'Calma, Bia! Faz 90° menos o zenital (α = 90° - Z) antes da tangente!',
        reply: 'Aaaah verdade!! Agora deu 18 metros! Obrigada por salvar o projeto!',
      },
      {
        label: 'Manda assim mesmo e pergunta se o cliente quer elevador panorâmico.',
        reply: 'Hahaha para! Se o Ricardo vê um sobrado de 30 andares no memorial ele infarta!',
      },
    ],
  },
  {
    id: 'n8',
    caller: 'Seu Osvaldo (Vizinho do Lado)',
    icon: '🧐',
    pitch: 175,
    text: 'Ei, engenheiro! Esse negócio amarelo aí no tripé é radar de velocidade? Porque a rua aqui é tranquila, não precisa multar ninguém não!',
    options: [
      {
        label: 'Haha não é radar não, Seu Osvaldo! É levantamento altimétrico da obra.',
        reply: 'Ah bom! Já tava até tirando meu Fusca da calçada por via das dúvidas!',
      },
      {
        label: 'É radar de prédio fora de esquadro... e o seu muro tá quase levando multa!',
        reply: 'Ô loco, aquele muro quem fez foi meu cunhado em 98! Deixa quieto, vai!',
      },
    ],
  },
  {
    id: 'n9',
    caller: 'Irmão (Zap no Rádio)',
    icon: '📱',
    pitch: 310,
    text: 'E aí, topógrafo! Já que você tá com trena e laser aí, passa lá em casa depois pra medir se uma TV de 75 polegadas cabe na minha sala?',
    options: [
      {
        label: 'Com teodolito na sala?! Vou cobrar taxa de projeto arquitetônico!',
        reply: 'Credo, nem pra fazer um precinho de família? Pago com pizza!',
      },
      {
        label: 'Se você me der uma pizza, eu faço até curva de nível do seu sofá.',
        reply: 'Fechado! Termina essa obra aí que eu já peço a calabresa!',
      },
    ],
  },
  {
    id: 'n10',
    caller: 'Cliente — Dona Márcia',
    icon: '🏡',
    pitch: 445,
    text: 'Alô! Uma dúvida boba: você consegue medir a altura da torre sem encostar nela mesmo? Achei que iam subir com escada gigante!',
    options: [
      {
        label: 'Pura trigonometria, dona Márcia! Só preciso da distância e da visada.',
        reply: 'Que chique! Muito melhor do que alguém se pendurando no telhado!',
      },
      {
        label: 'A escada de 30 metros não coube no carro, aí trouxemos o teodolito!',
        reply: 'Hahaha vocês de arquitetura são figuras! Bom trabalho aí!',
      },
    ],
  },
  {
    id: 'n11',
    caller: 'Chefe Ricardo (Sócio)',
    icon: '👔',
    pitch: 195,
    text: 'Dica rápida antes de fechar a caderneta: confere se a trena horizontal foi puxada até a mesma quina onde você mirou o topo, hein!',
    options: [
      {
        label: 'Pode deixar! Mesma prumada, zero retrabalho hoje.',
        reply: 'É disso que o escritório precisa! Qualquer coisa chama no canal 4.',
      },
      {
        label: 'Relaxa, chefe, minha visada tá mais alinhada que projeto premiado.',
        reply: 'Quero só ver o erro em centímetros quando você entregar o relatório!',
      },
    ],
  },
  {
    id: 'n12',
    caller: 'Estagiário Lucas',
    icon: '🎒',
    pitch: 340,
    text: 'Alô?! A calculadora científica aqui tá em RAD ou DEG? Calculei a fachada e deu altura negativa... o prédio tá no subsolo?!',
    options: [
      {
        label: 'Muda pra DEG agora, Lucas, senão a gente abre um túnel sem querer!',
        reply: 'Troquei aqui e o prédio voltou pra superfície! Valeu demais!',
      },
      {
        label: 'Diz pro arquiteto que é conceito de arquitetura subterrânea sustentável.',
        reply: 'Haha se eu falar isso hoje eu nem recebo o vale-transporte! Vou mudar pra DEG!',
      },
    ],
  },
];

export const ANGRY_CALLS = [
  {
    id: 'a1',
    caller: 'Chefe Ricardo (Puto da Vida)',
    icon: '😤',
    pitch: 170,
    text: 'Ah, FINALMENTE atendeu o rádio! Já me silenciou várias vezes! O cliente tá na sala de reunião esperando essa altura faz meia hora!',
    options: [
      {
        label: 'Desculpa, chefe! Tava 100% concentrado zerando a bolha do nível!',
        reply: 'Hum... se esse levantamento vier com erro mínimo, eu esqueço os mutes!',
      },
      {
        label: 'Deve ser interferência da fachada... *kshhh*... alô, tá cortando!',
        reply: 'Você acabou de imitar chiado de rádio com a boca?! Volta pra medição agora!',
      },
    ],
  },
  {
    id: 'a2',
    caller: 'Estagiário Lucas (Em Pânico)',
    icon: '🥵',
    pitch: 365,
    text: 'ALÔ?! Eu tô chamando nesse rádio desesperado faz dez minutos e você só clicando em silenciar! A prancha tá toda travada esperando suas cotas!',
    options: [
      {
        label: 'Foi mal, Lucas! Se eu atendesse ia perder a visada da platibanda!',
        reply: 'Tá bom, tá perdoado... mas agiliza essa conta antes que o Ricardo passe aqui!',
      },
      {
        label: 'Calma, respira! Tava testando se o botão de mudo tava funcionando.',
        reply: 'Testa o botão de mandar a altura do prédio agora, pelo amor de Deus!',
      },
    ],
  },
  {
    id: 'a3',
    caller: 'Cliente — Sr. Roberto (Impaciente)',
    icon: '💢',
    pitch: 215,
    text: 'Olha só quem lembrou que tem cliente! Liguei duas vezes e caiu no mudo! Vocês estão medindo minha obra ou tirando cochilo atrás da árvore?!',
    options: [
      {
        label: 'Perdão, Seu Roberto! Tava puxando a trena no morro, já tô finalizando!',
        reply: 'Ah bom! Quero esse laudo impecável pra aprovar na prefeitura essa semana!',
      },
      {
        label: 'Aqui é precisão artesanal, Seu Roberto — sem pressa pra não errar um centímetro!',
        reply: 'Tá certo... argumento técnico sempre me vence. Aguardo o número certinho!',
      },
    ],
  },
  {
    id: 'a4',
    caller: 'Mãe (Preocupada & Brava)',
    icon: '🩴',
    pitch: 480,
    text: 'VOCÊ TÁ ME IGNORANDO NO RADINHO?! Silenciou sua mãe duas vezes! Já achei que você tinha rolado barranco abaixo com esse tripé!',
    options: [
      {
        label: 'Desculpa, mãe!! Tô inteiro, de capacete e quase acabando a medição!',
        reply: 'Acho bom mesmo! Na próxima atende no primeiro toque senão vou aí no pátio!',
      },
      {
        label: 'Tava em modo avião topográfico, mãe, juro que não muto mais!',
        reply: 'Modo avião no meio da obra?! Chega logo pra comer que a lasanha tá esfriando!',
      },
    ],
  },
];

function createShuffleBag(items) {
  let bag = [];
  let lastId = null;

  function refill() {
    bag = items.slice();
    for (let i = bag.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [bag[i], bag[j]] = [bag[j], bag[i]];
    }
    if (bag.length > 1 && bag[bag.length - 1].id === lastId) {
      [bag[0], bag[bag.length - 1]] = [bag[bag.length - 1], bag[0]];
    }
  }

  return () => {
    if (bag.length === 0) refill();
    const next = bag.pop();
    lastId = next.id;
    return next;
  };
}

export function createDialogueDeck() {
  const nextNormal = createShuffleBag(NORMAL_CALLS);
  const nextAngry = createShuffleBag(ANGRY_CALLS);
  return { nextNormal, nextAngry };
}
