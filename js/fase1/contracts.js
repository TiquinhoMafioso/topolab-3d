import { hasItem } from '../company.js';

/**
 * Contracts — Gerador de Ordens de Serviço (contratos) da Fase 01 (Altimetria com Teodolito).
 * Produz clientes, descrições realistas e recompensas base (R$ 180..360, Rep 50..90),
 * além de contratos VIP (1,6× pagamento e reputação) quando o alvará estiver adquirido.
 */

const STANDARD_ORDERS = [
  {
    client: 'Prefeitura Municipal — Habite-se',
    title: 'Conferência de Gabarito de Fachada',
    desc: 'Verificar a altura total construída até o topo da platibanda para emissão do Habite-se.',
  },
  {
    client: 'Construtora Horizonte Ltda.',
    title: 'Levantamento Altimétrico de Obra',
    desc: 'Aferir a cota final da cobertura antes da instalação do sistema de para-raios (SPDA).',
  },
  {
    client: 'Condomínio Residencial Parque Verde',
    title: 'Laudo de Altura para Reforma de Fachada',
    desc: 'Determinar a altura exata da edificação para dimensionamento de andaimes e balancins.',
  },
  {
    client: 'Escritório ArqForma Projetos',
    title: 'As-Built Altimétrico do Bloco Central',
    desc: 'Levantar a altura real da platibanda para compatibilizar o projeto executivo de ampliação.',
  },
  {
    client: 'Telecom Serra — Engenharia',
    title: 'Estudo de Visada para Antena de Rádio',
    desc: 'Medir a altura total do prédio vizinho para checar desobstrução da linha de enlace.',
  },
  {
    client: 'Defesa Civil — Vistoria Técnica',
    title: 'Cadastro Altimétrico de Edificação Pública',
    desc: 'Registrar a altura total do bloco escolar até a borda superior da cobertura.',
  },
];

const VIP_ORDERS = [
  {
    client: 'Hospital Regional — Ala de Heliponto (VIP)',
    title: 'Aferição Crítica de Gabarito Aeronáutico',
    desc: 'Contrato VIP de alta responsabilidade: determinar com precisão a altura total da torre para zona de aproximação.',
  },
  {
    client: 'Incorporadora Metrópole S.A. (VIP)',
    title: 'Auditoria Executiva de Torre Corporativa',
    desc: 'Contrato VIP: validar o gabarito final da cobertura junto ao plano diretor municipal.',
  },
  {
    client: 'Instituto Estadual de Patrimônio (VIP)',
    title: 'Documentação Altimétrica de Prédio Histórico',
    desc: 'Contrato VIP: levantamento indireto sem acesso ao telhado para ficha técnica de tombamento.',
  },
];

let seq = 1;

export function generatePhase1Contract() {
  const vipUnlocked = hasItem('vip_license');
  const isVip = vipUnlocked && Math.random() < 0.55;

  const pool = isVip ? VIP_ORDERS : STANDARD_ORDERS;
  const tpl = pool[Math.floor(Math.random() * pool.length)];

  // Pagamento base entre R$ 180 e R$ 360 (passos de R$ 10) e reputação base entre 50 e 90
  const rawPay = 180 + Math.floor(Math.random() * 19) * 10;
  const rawRep = 50 + Math.floor(Math.random() * 9) * 5;

  const mult = isVip ? 1.6 : 1.0;
  const basePay = Math.round((rawPay * mult) / 5) * 5;
  const baseRep = Math.round(rawRep * mult);

  // Prédios padrão: 12..38 m | Prédios VIP: 26..48 m (passos de 0,5 m)
  const targetH = isVip
    ? 26 + Math.floor(Math.random() * 45) * 0.5
    : 12 + Math.floor(Math.random() * 53) * 0.5;

  return {
    id: `OS-${String(seq++).padStart(3, '0')}-${Date.now().toString(36).slice(-3).toUpperCase()}`,
    client: tpl.client,
    title: tpl.title,
    desc: tpl.desc,
    basePay,
    baseRep,
    isVip,
    targetH,
  };
}
