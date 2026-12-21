/**
 * AltimetryReviewData — Folha de consulta rápida (6 abas enxutas) para o modal
 * "Preciso de ajuda?" de `altimetria-revisao.html`.
 */

export const ALT_HELP_TABS = [
  {
    id: 'mira',
    tabLabel: '01 · Ler a Mira "E"',
    title: 'Como ler a Mira Falante (padrão "E")',
    svg: `<svg viewBox="0 0 380 155" aria-label="Leitura da Mira Falante padrão E">
      <rect x="46" y="14" width="84" height="128" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
      <rect x="92" y="74" width="34" height="12" fill="#dc2626"/>
      <rect x="92" y="98" width="34" height="12" fill="#dc2626"/>
      <rect x="92" y="122" width="34" height="12" fill="#dc2626"/>
      <rect x="92" y="74" width="9" height="60" fill="#dc2626"/>
      <rect x="92" y="50" width="34" height="12" fill="#dc2626"/>
      <rect x="92" y="26" width="34" height="12" fill="#dc2626"/>
      <rect x="117" y="14" width="9" height="60" fill="#dc2626"/>
      <text x="68" y="114" text-anchor="middle" fill="#dc2626" font-size="24" font-weight="800">14</text>
      <line x1="28" y1="92" x2="152" y2="92" stroke="#0f172a" stroke-width="2"/>
      <text x="166" y="42" fill="#1e293b" font-size="14" font-weight="700">14 → 1,40 m (1 m + 4 dm)</text>
      <text x="166" y="68" fill="#dc2626" font-size="14" font-weight="700">Cada barra/espaço = 1 cm</text>
      <text x="166" y="96" fill="#0f172a" font-size="14" font-weight="800">Fio em 3,5 cm → 1,435 m</text>
      <text x="166" y="124" fill="#475569" font-size="13" font-weight="700">Meio de uma barra = +5 mm</text>
    </svg>`,
    rules: [
      'O número grande mostra metro e decímetro: 14 = 1,40 m | 08 = 0,80 m | 21 = 2,10 m.',
      'Cada barra pintada ou espaço em branco do "E" vale exatamente 1 cm (0,01 m).',
      'Um "E" completo soma 5 cm (0,05 m); dois blocos formam 10 cm (1 decímetro).',
      'Fio passando no meio de um bloco de 1 cm adiciona 5 mm (0,005 m).',
    ],
  },
  {
    id: 'slope',
    tabLabel: '02 · Ré vs. Vante',
    title: 'Regra de Ouro: Sobe ou Desce?',
    svg: `<svg viewBox="0 0 380 155" aria-label="Comparação visual Ré e Vante">
      <line x1="26" y1="36" x2="354" y2="36" stroke="#dc2626" stroke-width="2" stroke-dasharray="6 4"/>
      <path d="M 30 116 L 155 116 L 235 84 L 350 84" fill="none" stroke="#334155" stroke-width="2.6"/>
      <rect x="74" y="36" width="8" height="80" fill="#1d4ed8" opacity="0.75"/>
      <rect x="292" y="36" width="8" height="48" fill="#059669" opacity="0.75"/>
      <text x="90" y="84" fill="#1d4ed8" font-size="14" font-weight="700">Ré maior (A baixo)</text>
      <text x="218" y="64" fill="#059669" font-size="14" font-weight="700">Vante menor (B alto)</text>
      <text x="190" y="142" text-anchor="middle" fill="#6d28d9" font-size="14" font-weight="800">Δh = Ré − Vante  (se positivo, SUBIU!)</text>
    </svg>`,
    rules: [
      'A linha de visada do Nível Óptico é perfeitamente horizontal.',
      'Quanto MAIOR a leitura na mira, mais BAIXO está o terreno naquele ponto.',
      'Se Ré > Vante → Δh > 0 → o terreno SUBIU (Aclive) de A para B.',
      'Se Ré < Vante → Δh < 0 → o terreno DESCEU (Declive) de A para B.',
    ],
  },
  {
    id: 'stadia_check',
    tabLabel: '03 · Checagem FM',
    title: 'Fio Médio e Conferência dos Fios',
    svg: `<svg viewBox="0 0 380 155" aria-label="Checagem FS FM FI">
      <rect x="148" y="16" width="36" height="122" fill="#fffdf9" stroke="#334155" stroke-width="2"/>
      <line x1="110" y1="38" x2="225" y2="38" stroke="#1d4ed8" stroke-width="2"/>
      <line x1="95" y1="77" x2="240" y2="77" stroke="#dc2626" stroke-width="2.4"/>
      <line x1="110" y1="116" x2="225" y2="116" stroke="#b45309" stroke-width="2"/>
      <text x="234" y="42" fill="#1d4ed8" font-size="15" font-weight="800">FS (superior)</text>
      <text x="248" y="82" fill="#dc2626" font-size="15" font-weight="800">FM (médio)</text>
      <text x="234" y="120" fill="#b45309" font-size="15" font-weight="800">FI (inferior)</text>
    </svg>`,
    rules: [
      'O Fio Médio (FM) fica sempre exatamente no meio entre FS e FI.',
      'Fórmula de checagem: FM = (FS + FI) ÷ 2.',
      'Para achar FS faltando: FS = 2 × FM − FI.',
      'Para achar FI faltando: FI = 2 × FM − FS.',
    ],
  },
  {
    id: 'stadia_dist',
    tabLabel: '04 · Distância K=100',
    title: 'Distância Estadimétrica Rápida (Z = 90°)',
    svg: `<svg viewBox="0 0 380 155" aria-label="Distância estadimétrica K=100">
      <line x1="56" y1="84" x2="306" y2="34" stroke="#1d4ed8" stroke-width="1.8" stroke-dasharray="5 3"/>
      <line x1="56" y1="84" x2="306" y2="84" stroke="#dc2626" stroke-width="2.2"/>
      <line x1="56" y1="84" x2="306" y2="134" stroke="#b45309" stroke-width="1.8" stroke-dasharray="5 3"/>
      <rect x="306" y="20" width="14" height="122" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
      <text x="180" y="75" text-anchor="middle" fill="#dc2626" font-size="16" font-weight="800">D_H = 100 · (FS − FI)</text>
      <text x="330" y="40" fill="#1d4ed8" font-size="14" font-weight="700">FS</text>
      <text x="330" y="138" fill="#b45309" font-size="14" font-weight="700">FI</text>
    </svg>`,
    rules: [
      'Com a luneta na horizontal (Z = 90°), sen²(90°) = 1.',
      'Subtraia o Fio Inferior do Fio Superior: H_mira = FS − FI (em metros).',
      'Multiplique pela constante estadimétrica K = 100: D_H = 100 × (FS − FI).',
      'Dica rápida: cada 1 cm (0,01 m) entre FS e FI equivale a 1 metro de distância!',
    ],
  },
  {
    id: 'grade',
    tabLabel: '05 · Declividade i%',
    title: 'Declividade (%) e Desnível de Rampas',
    svg: `<svg viewBox="0 0 380 155" aria-label="Triângulo de declividade i%">
      <polygon points="58,124 308,124 308,42" fill="rgba(109,40,217,0.12)" stroke="#1e293b" stroke-width="2.4"/>
      <text x="182" y="144" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">D_H (distância horizontal)</text>
      <text x="320" y="88" fill="#dc2626" font-size="16" font-weight="700">|Δh|</text>
      <text x="155" y="70" fill="#6d28d9" font-size="17" font-weight="800">i% = (|Δh| ÷ D_H) × 100</text>
    </svg>`,
    rules: [
      'Achar a declividade (%): i% = (|Δh| ÷ D_H) × 100.',
      'Achar o desnível (m): |Δh| = (i% ÷ 100) × D_H.',
      'Exemplo: rampa de 8% em 25 m horizontais → |Δh| = 0,08 × 25 = 2,00 m.',
      'Na Fase 04 (Planialtimetria), rampas de acesso usam exatamente essa relação!',
    ],
  },
  {
    id: 'challenges',
    tabLabel: '06 · Desafios',
    title: 'Roteiro dos Desafios de Altimetria',
    svg: `<svg viewBox="0 0 380 155" aria-label="Resumo dos desafios de altimetria">
      <rect x="24" y="22" width="154" height="110" rx="10" fill="rgba(219,234,254,0.5)" stroke="#1d4ed8" stroke-width="1.8"/>
      <text x="101" y="50" text-anchor="middle" fill="#1d4ed8" font-size="14" font-weight="800">Mira + Desnível</text>
      <text x="101" y="78" text-anchor="middle" fill="#1e293b" font-size="13" font-weight="700">1) Leia o FM na mira</text>
      <text x="101" y="102" text-anchor="middle" fill="#dc2626" font-size="15" font-weight="800">2) Δh = Ré − Vante</text>
      <rect x="202" y="22" width="154" height="110" rx="10" fill="rgba(243,232,255,0.6)" stroke="#6d28d9" stroke-width="1.8"/>
      <text x="279" y="50" text-anchor="middle" fill="#6d28d9" font-size="14" font-weight="800">Rampa + Cota B</text>
      <text x="279" y="78" text-anchor="middle" fill="#1e293b" font-size="13" font-weight="700">1) Δh = (i%÷100)·D_H</text>
      <text x="279" y="102" text-anchor="middle" fill="#059669" font-size="14" font-weight="800">2) Cota B = A ± Δh</text>
    </svg>`,
    rules: [
      'Desafio Mira + Δh: leia primeiro a mira "E" com calma e aplique Δh = Ré − Vante (respeitando o sinal negativo se Vante > Ré).',
      'Desafio Rampa + Cota: calcule |Δh| = (i% ÷ 100) × D_H.',
      'Se a rampa SOBE (aclive): Cota B = Cota A + |Δh|.',
      'Se a rampa DESCE (declive): Cota B = Cota A − |Δh|.',
    ],
  },
];
