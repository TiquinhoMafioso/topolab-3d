/**
 * AltimetryReviewData — Folha de consulta rápida didática (6 abas estruturadas)
 * para o modal "Preciso de ajuda?" de `altimetria-revisao.html`.
 */

export const ALT_HELP_TABS = [
  {
    id: 'mira',
    tabLabel: '01 · Ler a Mira "E"',
    title: 'Como ler a Mira Falante (padrão "E")',
    svg: `<svg viewBox="0 0 400 165" aria-label="Leitura da Mira Falante padrão E">
      <rect x="44" y="16" width="84" height="132" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
      <rect x="90" y="78" width="34" height="12" fill="#dc2626"/>
      <rect x="90" y="102" width="34" height="12" fill="#dc2626"/>
      <rect x="90" y="126" width="34" height="12" fill="#dc2626"/>
      <rect x="90" y="78" width="9" height="60" fill="#dc2626"/>
      <rect x="90" y="54" width="34" height="12" fill="#dc2626"/>
      <rect x="90" y="30" width="34" height="12" fill="#dc2626"/>
      <rect x="115" y="18" width="9" height="60" fill="#dc2626"/>
      <text x="66" y="118" text-anchor="middle" fill="#dc2626" font-size="24" font-weight="800">14</text>
      <line x1="22" y1="96" x2="152" y2="96" stroke="#0f172a" stroke-width="2.2"/>
      <text x="168" y="42" fill="#1e293b" font-size="14" font-weight="700">14 → 1,40 m (1 m + 4 dm)</text>
      <text x="168" y="72" fill="#dc2626" font-size="14" font-weight="700">Cada barra ou vão = 1 cm</text>
      <text x="168" y="102" fill="#0f172a" font-size="14" font-weight="800">Fio em 3,5 cm → 1,435 m</text>
      <text x="168" y="132" fill="#475569" font-size="13.5" font-weight="600">Meio de uma faixa = +5 mm</text>
    </svg>`,
    lead: 'A Mira Falante é uma régua vertical dividida em decímetros (números grandes) e faixas de 1 cm no formato da letra "E".',
    formulas: [
      { label: 'Decímetro', expr: '14 = 1,40 m · 08 = 0,80 m · 21 = 2,10 m' },
      { label: 'Bloco "E"', expr: '1 faixa = 1 cm (0,01 m) · 1 "E" inteiro = 5 cm (0,05 m)' },
    ],
    steps: [
      'Leia primeiro o <strong>número grande</strong> logo abaixo do Fio Médio (<span class="help-var is-red">FM</span>): ele dá o metro e o decímetro.',
      'Conte quantas faixas pintadas e vãos brancos existem de baixo até o fio — cada um vale <strong>1 cm (0,01 m)</strong>.',
      'Se o fio passar exatamente no meio de uma faixa ou vão, some <strong>5 mm (0,005 m)</strong>.',
    ],
    example: [
      '<strong>Dados:</strong> Número 14 abaixo do fio, mais 3 faixas e meia acima.',
      '<strong>Conta:</strong> 1,40 m + 0,035 m',
      '<strong>Resultado:</strong> Leitura = <strong>1,435 m</strong>',
    ],
  },
  {
    id: 'slope',
    tabLabel: '02 · Ré vs. Vante',
    title: 'Regra de Ouro: Sobe ou Desce?',
    svg: `<svg viewBox="0 0 400 165" aria-label="Comparação visual Ré e Vante">
      <line x1="26" y1="30" x2="374" y2="30" stroke="#dc2626" stroke-width="2" stroke-dasharray="6 4"/>
      <text x="200" y="20" text-anchor="middle" fill="#dc2626" font-size="13" font-weight="700">Plano horizontal do Nível Óptico</text>
      <path d="M 30 124 L 160 124 L 245 86 L 370 86" fill="none" stroke="#334155" stroke-width="2.6" stroke-linecap="round"/>
      <rect x="78" y="30" width="9" height="94" fill="#1d4ed8" opacity="0.8"/>
      <rect x="306" y="30" width="9" height="56" fill="#059669" opacity="0.8"/>
      <text x="98" y="84" fill="#1d4ed8" font-size="14" font-weight="700">Ré maior (A baixo)</text>
      <text x="294" y="62" text-anchor="end" fill="#059669" font-size="14" font-weight="700">Vante menor (B alto)</text>
      <text x="82" y="146" text-anchor="middle" fill="#1d4ed8" font-size="14" font-weight="700">Ponto A</text>
      <text x="310" y="108" text-anchor="middle" fill="#059669" font-size="14" font-weight="700">Ponto B</text>
    </svg>`,
    lead: 'Como a visada do Nível Óptico é sempre horizontal, a leitura na mira é inversamente proporcional à altura do terreno.',
    formulas: [
      { label: 'Desnível (Δh)', expr: '<span class="help-var is-violet">Δh</span> = <span class="help-var is-blue">Ré</span> − <span class="help-var is-green">Vante</span>' },
    ],
    steps: [
      'Compare a leitura de <strong>Ré (Ponto A)</strong> com a leitura de <strong>Vante (Ponto B)</strong>.',
      '<strong>Ré &gt; Vante</strong> (<span class="help-var is-violet">Δh</span> positivo): a mira ficou mais "curta" em B, logo o terreno <strong>SUBIU (Aclive)</strong>.',
      '<strong>Ré &lt; Vante</strong> (<span class="help-var is-violet">Δh</span> negativo): a mira ficou mais "comprida" em B, logo o terreno <strong>DESCEU (Declive)</strong>.',
    ],
    example: [
      '<strong>Dados:</strong> Ré = 2,10 m (ponto A) e Vante = 1,45 m (ponto B).',
      '<strong>Conta:</strong> Δh = 2,10 − 1,45 = +0,65 m',
      '<strong>Resultado:</strong> Sinal positivo → o terreno <strong>subiu 0,65 m</strong> de A para B.',
    ],
  },
  {
    id: 'stadia_check',
    tabLabel: '03 · Checagem FM',
    title: 'Fio Médio e Conferência dos Fios',
    svg: `<svg viewBox="0 0 400 165" aria-label="Checagem FS FM FI">
      <rect x="138" y="18" width="38" height="128" fill="#fffdf9" stroke="#334155" stroke-width="2"/>
      <line x1="94" y1="42" x2="220" y2="42" stroke="#1d4ed8" stroke-width="2.2"/>
      <line x1="78" y1="82" x2="236" y2="82" stroke="#dc2626" stroke-width="2.6"/>
      <line x1="94" y1="122" x2="220" y2="122" stroke="#b45309" stroke-width="2.2"/>
      <text x="234" y="47" fill="#1d4ed8" font-size="14.5" font-weight="800">FS (fio superior)</text>
      <text x="248" y="87" fill="#dc2626" font-size="14.5" font-weight="800">FM (fio médio)</text>
      <text x="234" y="127" fill="#b45309" font-size="14.5" font-weight="800">FI (fio inferior)</text>
    </svg>`,
    lead: 'Na ocular do instrumento, o Fio Médio (FM) fica sempre exatamente na metade do caminho entre o Fio Superior (FS) e o Fio Inferior (FI).',
    formulas: [
      { label: 'Achar FM', expr: '<span class="help-var is-red">FM</span> = (<span class="help-var is-blue">FS</span> + <span class="help-var is-amber">FI</span>) ÷ 2' },
      { label: 'Achar FS', expr: '<span class="help-var is-blue">FS</span> = (2 × <span class="help-var is-red">FM</span>) − <span class="help-var is-amber">FI</span>' },
      { label: 'Achar FI', expr: '<span class="help-var is-amber">FI</span> = (2 × <span class="help-var is-red">FM</span>) − <span class="help-var is-blue">FS</span>' },
    ],
    steps: [
      'Identifique qual dos três fios está faltando no croqui (<span class="help-var is-blue">FS</span>, <span class="help-var is-red">FM</span> ou <span class="help-var is-amber">FI</span>).',
      'Se faltar o do meio (<span class="help-var is-red">FM</span>), basta fazer a média simples somando os extremos e dividindo por 2.',
      'Se faltar uma ponta (<span class="help-var is-blue">FS</span> ou <span class="help-var is-amber">FI</span>), multiplique o <span class="help-var is-red">FM</span> por 2 e subtraia a outra ponta.',
    ],
    example: [
      '<strong>Dados:</strong> FS = 1,800 m e FI = 1,400 m.',
      '<strong>Conta:</strong> FM = (1,800 + 1,400) ÷ 2 = 3,200 ÷ 2',
      '<strong>Resultado:</strong> FM = <strong>1,600 m</strong>',
    ],
  },
  {
    id: 'stadia_dist',
    tabLabel: '04 · Distância K=100',
    title: 'Distância Estadimétrica Rápida (Z = 90°)',
    svg: `<svg viewBox="0 0 400 165" aria-label="Distância estadimétrica K=100">
      <line x1="48" y1="84" x2="310" y2="34" stroke="#1d4ed8" stroke-width="1.8" stroke-dasharray="5 3"/>
      <line x1="48" y1="84" x2="310" y2="84" stroke="#dc2626" stroke-width="2.4"/>
      <line x1="48" y1="84" x2="310" y2="134" stroke="#b45309" stroke-width="1.8" stroke-dasharray="5 3"/>
      <rect x="310" y="20" width="14" height="126" fill="#fffdf9" stroke="#1e293b" stroke-width="2"/>
      <text x="178" y="70" text-anchor="middle" fill="#dc2626" font-size="16" font-weight="800">D<tspan dy="3" font-size="0.72em">H</tspan><tspan dy="-3"> (horizontal)</tspan></text>
      <text x="178" y="106" text-anchor="middle" fill="#475569" font-size="13.5" font-weight="700">Z = 90° · K = 100</text>
      <text x="334" y="40" fill="#1d4ed8" font-size="15" font-weight="800">FS</text>
      <text x="334" y="138" fill="#b45309" font-size="15" font-weight="800">FI</text>
    </svg>`,
    lead: 'Com a luneta perfeitamente nivelada (Z = 90°), a distância horizontal (D<sub>H</sub>) até a mira é 100 vezes o intervalo entre os fios extremos.',
    formulas: [
      { label: 'Distância horizontal', expr: '<span class="help-var is-red">D<sub>H</sub></span> = 100 × (<span class="help-var is-blue">FS</span> − <span class="help-var is-amber">FI</span>)' },
    ],
    steps: [
      'Subtraia o Fio Inferior (<span class="help-var is-amber">FI</span>) do Fio Superior (<span class="help-var is-blue">FS</span>), ambos em metros.',
      'Multiplique essa diferença pela constante estadimétrica <strong>K = 100</strong>.',
      '<strong>Atalho mental:</strong> cada <strong>1 cm (0,01 m)</strong> de diferença entre FS e FI equivale a exatamente <strong>1 metro</strong> de distância.',
    ],
    example: [
      '<strong>Dados:</strong> FS = 1,860 m e FI = 1,520 m (Z = 90°).',
      '<strong>Conta:</strong> D<sub>H</sub> = 100 × (1,860 − 1,520) = 100 × 0,340',
      '<strong>Resultado:</strong> D<sub>H</sub> = <strong>34,0 m</strong>',
    ],
  },
  {
    id: 'grade',
    tabLabel: '05 · Declividade i%',
    title: 'Declividade (%) e Desnível de Rampas',
    svg: `<svg viewBox="0 0 400 165" aria-label="Triângulo de declividade i%">
      <polygon points="56,126 300,126 300,44" fill="rgba(109,40,217,0.10)" stroke="#1e293b" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M 284 126 L 284 110 L 300 110" fill="none" stroke="#475569" stroke-width="1.8"/>
      <text x="150" y="64" text-anchor="middle" fill="#6d28d9" font-size="18" font-weight="800">i%</text>
      <text x="318" y="90" fill="#dc2626" font-size="17" font-weight="800">|Δh|</text>
      <text x="178" y="150" text-anchor="middle" fill="#1d4ed8" font-size="15.5" font-weight="700">D<tspan dy="3" font-size="0.72em">H</tspan><tspan dy="-3"> (distância horizontal)</tspan></text>
    </svg>`,
    lead: 'A declividade (i%) indica quantos metros a rampa sobe ou desce a cada 100 metros de distância horizontal (D<sub>H</sub>).',
    formulas: [
      { label: 'Achar declividade', expr: '<span class="help-var is-violet">i%</span> = (<span class="help-var is-red">|Δh|</span> ÷ <span class="help-var is-blue">D<sub>H</sub></span>) × 100' },
      { label: 'Achar desnível', expr: '<span class="help-var is-red">|Δh|</span> = (<span class="help-var is-violet">i%</span> ÷ 100) × <span class="help-var is-blue">D<sub>H</sub></span>' },
    ],
    steps: [
      'Identifique o que o exercício pede: a <strong>declividade (<span class="help-var is-violet">i%</span>)</strong> ou o <strong>desnível (<span class="help-var is-red">|Δh|</span>)</strong>.',
      'Para achar <strong>i%</strong>, divida o desnível pela distância horizontal (<span class="help-var is-blue">D<sub>H</sub></span>) e multiplique por 100.',
      'Para achar <strong>|Δh|</strong>, transforme a porcentagem em decimal (divida por 100) e multiplique por <span class="help-var is-blue">D<sub>H</sub></span>.',
    ],
    example: [
      '<strong>Dados:</strong> Rampa com i = 8% e D<sub>H</sub> = 25 m.',
      '<strong>Conta:</strong> |Δh| = (8 ÷ 100) × 25 = 0,08 × 25',
      '<strong>Resultado:</strong> Desnível = <strong>2,00 m</strong>',
    ],
  },
  {
    id: 'challenges',
    tabLabel: '06 · Desafios',
    title: 'Roteiro dos Desafios de Altimetria',
    svg: `<svg viewBox="0 0 400 165" aria-label="Resumo dos desafios de altimetria">
      <rect x="20" y="24" width="166" height="116" rx="10" fill="rgba(219,234,254,0.45)" stroke="#1d4ed8" stroke-width="1.8"/>
      <text x="103" y="54" text-anchor="middle" fill="#1d4ed8" font-size="14.5" font-weight="800">Mira + Desnível</text>
      <text x="103" y="84" text-anchor="middle" fill="#1e293b" font-size="13.5" font-weight="600">1) Ler FM na mira</text>
      <text x="103" y="112" text-anchor="middle" fill="#dc2626" font-size="15" font-weight="800">2) Δh = Ré − Vante</text>
      <rect x="214" y="24" width="166" height="116" rx="10" fill="rgba(243,232,255,0.55)" stroke="#6d28d9" stroke-width="1.8"/>
      <text x="297" y="54" text-anchor="middle" fill="#6d28d9" font-size="14.5" font-weight="800">Rampa + Cota B</text>
      <text x="297" y="84" text-anchor="middle" fill="#1e293b" font-size="13.5" font-weight="600">1) Achar |Δh| por i%</text>
      <text x="297" y="112" text-anchor="middle" fill="#059669" font-size="15" font-weight="800">2) Cota B = A ± |Δh|</text>
    </svg>`,
    lead: 'Os Desafios combinam dois conceitos seguidos: primeiro você descobre um valor intermediário, depois fecha o cálculo final.',
    formulas: [
      { label: 'Mira + Desnível', expr: '<span class="help-var is-violet">Δh</span> = <span class="help-var is-blue">Ré</span> − <span class="help-var is-green">Vante</span>' },
      { label: 'Rampa + Cota', expr: 'Cota B = Cota A ± [(<span class="help-var is-violet">i%</span> ÷ 100) × <span class="help-var is-blue">D<sub>H</sub></span>]' },
    ],
    steps: [
      'No desafio de <strong>Mira + Desnível</strong>, leia com calma o Fio Médio (<span class="help-var is-red">FM</span>) e depois faça <strong>Ré − Vante</strong> mantendo o sinal negativo se Vante for maior.',
      'No desafio de <strong>Rampa + Cota</strong>, calcule primeiro o desnível <strong>|Δh|</strong> usando a declividade e a distância horizontal (<span class="help-var is-blue">D<sub>H</sub></span>).',
      'Some <strong>+|Δh|</strong> na Cota A se a rampa <strong>sobe (aclive)</strong> ou subtraia <strong>−|Δh|</strong> se a rampa <strong>desce (declive)</strong>.',
    ],
    example: [
      '<strong>Dados:</strong> Cota A = 120,00 m, rampa desce 5% por D<sub>H</sub> = 40 m.',
      '<strong>Conta:</strong> |Δh| = 0,05 × 40 = 2,00 m → Cota B = 120,00 − 2,00',
      '<strong>Resultado:</strong> Cota B = <strong>118,00 m</strong>',
    ],
  },
];
