/**
 * TrigReviewData — Folha de consulta rápida didática (8 abas estruturadas)
 * exibida dentro do modal "Preciso de ajuda?" em `fase1-revisao.html`.
 */

export const HELP_TABS = [
  {
    id: 'angles',
    tabLabel: '01 · Ângulos',
    title: 'Ângulos e Retas Paralelas',
    svg: `<svg viewBox="0 0 400 165" aria-label="Esquema ângulos e paralelas">
      <line x1="22" y1="46" x2="218" y2="46" stroke="#334155" stroke-width="2"/>
      <line x1="22" y1="118" x2="218" y2="118" stroke="#334155" stroke-width="2"/>
      <line x1="176" y1="18" x2="66" y2="146" stroke="#0f172a" stroke-width="2.4"/>
      <text x="116" y="70" fill="#1d4ed8" font-size="17" font-weight="700">θ</text>
      <text x="166" y="36" fill="#1d4ed8" font-size="15" font-weight="700">θ (OPV)</text>
      <text x="112" y="110" fill="#1d4ed8" font-size="17" font-weight="700">θ</text>
      <text x="34" y="110" fill="#dc2626" font-size="14.5" font-weight="700">180°−θ</text>
      <line x1="262" y1="124" x2="372" y2="124" stroke="#334155" stroke-width="2"/>
      <line x1="262" y1="124" x2="262" y2="30" stroke="#334155" stroke-width="2"/>
      <line x1="262" y1="124" x2="352" y2="48" stroke="#0f172a" stroke-width="2.2"/>
      <text x="312" y="114" fill="#1d4ed8" font-size="17" font-weight="700">α</text>
      <text x="274" y="72" fill="#dc2626" font-size="17" font-weight="700">β</text>
    </svg>`,
    lead: 'Relações entre ângulos permitem descobrir aberturas desconhecidas usando somas fixas de 90° e 180° ou simetria entre paralelas.',
    formulas: [
      { label: 'Complementares', expr: '<span class="help-var is-blue">α</span> + <span class="help-var is-red">β</span> = 90°' },
      { label: 'Suplementares (reta)', expr: '<span class="help-var is-blue">α</span> + <span class="help-var is-red">β</span> = 180°' },
    ],
    steps: [
      'Verifique se os ângulos formam um <strong>canto reto (90°)</strong> ou uma <strong>linha reta (180°)</strong>.',
      'Ângulos <strong>opostos pelo vértice (OPV)</strong> e <strong>alternos internos ("Regra do Z")</strong> são sempre iguais.',
      'Ângulos colaterais internos entre retas paralelas sempre somam <strong>180°</strong>.',
    ],
    example: [
      '<strong>Dados:</strong> Dois ângulos em uma reta rasa, sendo um deles 62°.',
      '<strong>Conta:</strong> ? = 180° − 62°',
      '<strong>Resultado:</strong> Ângulo suplementar = <strong>118°</strong>',
    ],
  },
  {
    id: 'polygons',
    tabLabel: '02 · Polígonos',
    title: 'Soma dos Ângulos Internos',
    svg: `<svg viewBox="0 0 400 165" aria-label="Esquema triângulo e quadrilátero">
      <polygon points="34,126 174,126 120,26" fill="rgba(219,234,254,0.48)" stroke="#1e293b" stroke-width="2.2"/>
      <text x="64" y="116" fill="#1d4ed8" font-size="17" font-weight="700">α</text>
      <text x="140" y="116" fill="#1d4ed8" font-size="17" font-weight="700">β</text>
      <text x="112" y="60" fill="#dc2626" font-size="17" font-weight="700">γ</text>
      <text x="104" y="150" text-anchor="middle" fill="#334155" font-size="14.5" font-weight="700">Triângulo = 180°</text>
      <polygon points="224,126 246,34 352,44 368,126" fill="rgba(254,243,199,0.52)" stroke="#1e293b" stroke-width="2.2"/>
      <text x="242" y="116" fill="#1d4ed8" font-size="16" font-weight="700">A</text>
      <text x="256" y="58" fill="#1d4ed8" font-size="16" font-weight="700">B</text>
      <text x="330" y="64" fill="#1d4ed8" font-size="16" font-weight="700">C</text>
      <text x="338" y="116" fill="#dc2626" font-size="16" font-weight="700">D</text>
      <text x="296" y="150" text-anchor="middle" fill="#334155" font-size="14.5" font-weight="700">Quadrilátero = 360°</text>
    </svg>`,
    lead: 'A soma de todos os ângulos internos de uma figura fechada depende apenas da quantidade de lados.',
    formulas: [
      { label: 'Triângulo (3 lados)', expr: '<span class="help-var is-blue">α</span> + <span class="help-var is-blue">β</span> + <span class="help-var is-red">γ</span> = 180°' },
      { label: 'Quadrilátero (4 lados)', expr: '<span class="help-var is-blue">A</span> + <span class="help-var is-blue">B</span> + <span class="help-var is-blue">C</span> + <span class="help-var is-red">D</span> = 360°' },
    ],
    steps: [
      'Conte os lados da figura para saber o total (<strong>180°</strong> no triângulo ou <strong>360°</strong> no quadrilátero).',
      'Lembre que o quadradinho no canto representa um ângulo reto de <strong>90°</strong>.',
      'Some os ângulos conhecidos e subtraia do total para achar o ângulo faltante.',
    ],
    example: [
      '<strong>Dados:</strong> Triângulo com ângulos de 55° e 70°.',
      '<strong>Conta:</strong> ? = 180° − (55° + 70°) = 180° − 125°',
      '<strong>Resultado:</strong> Terceiro ângulo = <strong>55°</strong>',
    ],
  },
  {
    id: 'pythagoras',
    tabLabel: '03 · Pitágoras',
    title: 'Catetos e Hipotenusa',
    svg: `<svg viewBox="0 0 400 165" aria-label="Esquema Teorema de Pitágoras">
      <polygon points="88,128 292,128 292,28" fill="rgba(209,250,229,0.48)" stroke="#1e293b" stroke-width="2.4"/>
      <path d="M 276 128 L 276 112 L 292 112" fill="none" stroke="#334155" stroke-width="1.8"/>
      <text x="190" y="150" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">c (cateto)</text>
      <text x="306" y="84" fill="#dc2626" font-size="16" font-weight="700">b (cateto)</text>
      <text x="150" y="64" text-anchor="middle" fill="#047857" font-size="16" font-weight="700">a (hipotenusa)</text>
    </svg>`,
    lead: 'Em todo triângulo retângulo, o quadrado da hipotenusa (maior lado) é igual à soma dos quadrados dos dois catetos.',
    formulas: [
      { label: 'Achar hipotenusa', expr: '<span class="help-var is-green">a</span> = √(<span class="help-var is-red">b</span>² + <span class="help-var is-blue">c</span>²)' },
      { label: 'Achar um cateto', expr: '<span class="help-var is-red">b</span> = √(<span class="help-var is-green">a</span>² − <span class="help-var is-blue">c</span>²)' },
    ],
    steps: [
      'Localize primeiro a <strong>hipotenusa (<span class="help-var is-green">a</span>)</strong>: ela fica sempre na frente do ângulo de 90°.',
      'Se o valor desconhecido for a hipotenusa, <strong>some</strong> os quadrados dos catetos e tire a raiz.',
      'Se o valor desconhecido for um cateto, faça <strong>hipotenusa² − outro cateto²</strong> e tire a raiz.',
    ],
    example: [
      '<strong>Dados:</strong> Catetos b = 6 m e c = 8 m.',
      '<strong>Conta:</strong> a = √(6² + 8²) = √(36 + 64) = √100',
      '<strong>Resultado:</strong> Hipotenusa a = <strong>10 m</strong>',
    ],
  },
  {
    id: 'sohcahtoa',
    tabLabel: '04 · SOH-CAH-TOA',
    title: 'Seno, Cosseno e Tangente',
    svg: `<svg viewBox="0 0 400 165" aria-label="Esquema SOH-CAH-TOA">
      <polygon points="82,128 286,128 286,28" fill="rgba(219,234,254,0.45)" stroke="#1e293b" stroke-width="2.4"/>
      <path d="M 270 128 L 270 112 L 286 112" fill="none" stroke="#334155" stroke-width="1.8"/>
      <text x="128" y="118" fill="#b45309" font-size="18" font-weight="700">α</text>
      <text x="184" y="150" text-anchor="middle" fill="#1d4ed8" font-size="15.5" font-weight="700">CA (adjacente)</text>
      <text x="300" y="84" fill="#dc2626" font-size="15.5" font-weight="700">CO (oposto)</text>
      <text x="158" y="64" text-anchor="middle" fill="#047857" font-size="16" font-weight="700">Hipotenusa</text>
    </svg>`,
    lead: 'As razões trigonométricas ligam um ângulo agudo (α) aos lados do triângulo retângulo: Oposto (CO), Adjacente (CA) e Hipotenusa (Hip).',
    formulas: [
      { label: 'SOH (Seno)', expr: 'sen(<span class="help-var is-amber">α</span>) = <span class="help-var is-red">CO</span> ÷ <span class="help-var is-green">Hip</span>' },
      { label: 'CAH (Cosseno)', expr: 'cos(<span class="help-var is-amber">α</span>) = <span class="help-var is-blue">CA</span> ÷ <span class="help-var is-green">Hip</span>' },
      { label: 'TOA (Tangente)', expr: 'tan(<span class="help-var is-amber">α</span>) = <span class="help-var is-red">CO</span> ÷ <span class="help-var is-blue">CA</span>' },
    ],
    steps: [
      'A partir do ângulo <span class="help-var is-amber">α</span>, identifique qual lado é o <strong>oposto (CO)</strong> e qual encosta nele (<strong>adjacente, CA</strong>).',
      'Escolha a fórmula que usa exatamente o lado que você <strong>tem</strong> e o lado que você <strong>quer</strong>.',
      'Confirme que a calculadora está em <strong>DEG (graus)</strong> antes de calcular.',
    ],
    example: [
      '<strong>Dados:</strong> α = 30° e Cateto Adjacente (CA) = 20 m; queremos CO.',
      '<strong>Conta:</strong> CO = 20 × tan(30°) = 20 × 0,577',
      '<strong>Resultado:</strong> CO ≈ <strong>11,5 m</strong>',
    ],
  },
  {
    id: 'zenith',
    tabLabel: '05 · Zênite',
    title: 'Ângulo Zenital (Z) do Teodolito',
    svg: `<svg viewBox="0 0 400 165" aria-label="Esquema ângulo zenital Z">
      <line x1="98" y1="90" x2="98" y2="20" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 3"/>
      <line x1="98" y1="90" x2="340" y2="90" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="5 3"/>
      <line x1="98" y1="90" x2="316" y2="30" stroke="#0f172a" stroke-width="2.4"/>
      <line x1="98" y1="90" x2="316" y2="140" stroke="#64748b" stroke-width="2"/>
      <text x="54" y="30" fill="#dc2626" font-size="14.5" font-weight="700">Z = 0°</text>
      <text x="116" y="54" fill="#dc2626" font-size="17" font-weight="800">Z</text>
      <text x="235" y="76" fill="#047857" font-size="16" font-weight="700">α (acima)</text>
      <text x="235" y="114" fill="#b45309" font-size="16" font-weight="700">β (abaixo)</text>
    </svg>`,
    lead: 'O teodolito mede o ângulo zenital (Z) a partir da vertical para cima (Z = 0°), enquanto o plano horizontal fica exatamente em 90°.',
    formulas: [
      { label: 'Visada para cima (Z < 90°)', expr: '<span class="help-var is-green">α</span> = 90° − <span class="help-var is-red">Z</span>' },
      { label: 'Visada para baixo (Z > 90°)', expr: '<span class="help-var is-amber">β</span> = <span class="help-var is-red">Z</span> − 90°' },
    ],
    steps: [
      'Compare o valor de <span class="help-var is-red">Z</span> com a horizontal (<strong>90°</strong>).',
      'Se <span class="help-var is-red">Z</span> for menor que 90°, a luneta aponta para cima: subtraia de 90° para obter o ângulo interno <span class="help-var is-green">α</span>.',
      'Se <span class="help-var is-red">Z</span> for maior que 90°, a luneta aponta para baixo: faça <span class="help-var is-red">Z</span> − 90° para obter <span class="help-var is-amber">β</span>.',
    ],
    example: [
      '<strong>Dados:</strong> Leitura zenital Z = 68° (visada para o topo).',
      '<strong>Conta:</strong> α = 90° − 68°',
      '<strong>Resultado:</strong> Ângulo interno α = <strong>22°</strong>',
    ],
  },
  {
    id: 'units',
    tabLabel: '06 · Unidades',
    title: 'Unidades de Comprimento (km, m, cm)',
    svg: `<svg viewBox="0 0 400 165" aria-label="Diagrama de conversão km m cm">
      <rect x="26" y="58" width="68" height="44" rx="8" fill="rgba(219,234,254,0.65)" stroke="#1d4ed8" stroke-width="2.2"/>
      <text x="60" y="87" text-anchor="middle" fill="#1d4ed8" font-size="22" font-weight="700">km</text>
      <rect x="166" y="58" width="68" height="44" rx="8" fill="rgba(209,250,229,0.7)" stroke="#047857" stroke-width="2.2"/>
      <text x="200" y="87" text-anchor="middle" fill="#047857" font-size="22" font-weight="700">m</text>
      <rect x="306" y="58" width="68" height="44" rx="8" fill="rgba(254,243,199,0.75)" stroke="#b45309" stroke-width="2.2"/>
      <text x="340" y="87" text-anchor="middle" fill="#b45309" font-size="22" font-weight="700">cm</text>
      <path d="M 74 52 Q 130 20 184 52" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>
      <polygon points="188,54 178,44 175,54" fill="#1d4ed8"/>
      <text x="130" y="25" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">× 1000</text>
      <path d="M 214 52 Q 270 20 324 52" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>
      <polygon points="328,54 318,44 315,54" fill="#1d4ed8"/>
      <text x="270" y="25" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">× 100</text>
      <path d="M 184 108 Q 130 140 74 108" fill="none" stroke="#dc2626" stroke-width="2.2"/>
      <polygon points="70,106 80,116 83,106" fill="#dc2626"/>
      <text x="130" y="150" text-anchor="middle" fill="#dc2626" font-size="16" font-weight="700">÷ 1000</text>
      <path d="M 324 108 Q 270 140 214 108" fill="none" stroke="#dc2626" stroke-width="2.2"/>
      <polygon points="210,106 220,116 223,106" fill="#dc2626"/>
      <text x="270" y="150" text-anchor="middle" fill="#dc2626" font-size="16" font-weight="700">÷ 100</text>
    </svg>`,
    lead: 'Para converter unidades de comprimento, basta multiplicar ao descer para uma unidade menor ou dividir ao subir para uma maior.',
    formulas: [
      { label: 'Equivalências', expr: '1 km = 1000 m · 1 m = 100 cm' },
    ],
    steps: [
      '<strong>Unidade maior → menor</strong> (km → m → cm): <strong>multiplique</strong> seguindo as setas azuis.',
      '<strong>Unidade menor → maior</strong> (cm → m → km): <strong>divida</strong> seguindo as setas vermelhas.',
      'Se precisar ir direto de <strong>km para cm</strong> (ou vice-versa), passe primeiro por <strong>metros (m)</strong>.',
    ],
    example: [
      '<strong>Dados:</strong> Converter 158 cm para metros (m).',
      '<strong>Conta:</strong> 158 ÷ 100',
      '<strong>Resultado:</strong> <strong>1,58 m</strong>',
    ],
  },
  {
    id: 'sexagesimal',
    tabLabel: '07 · Sexagesimal',
    title: 'Conversão Sexagesimal (GMS ↔ Decimal)',
    svg: `<svg viewBox="0 0 400 165" aria-label="Diagrama conversão sexagesimal graus minutos segundos">
      <rect x="20" y="54" width="82" height="44" rx="8" fill="rgba(219,234,254,0.68)" stroke="#1d4ed8" stroke-width="2.2"/>
      <text x="61" y="82" text-anchor="middle" fill="#1d4ed8" font-size="18" font-weight="700">Graus (°)</text>
      <rect x="158" y="54" width="84" height="44" rx="8" fill="rgba(209,250,229,0.72)" stroke="#047857" stroke-width="2.2"/>
      <text x="200" y="82" text-anchor="middle" fill="#047857" font-size="18" font-weight="700">Min (')</text>
      <rect x="298" y="54" width="82" height="44" rx="8" fill="rgba(254,243,199,0.78)" stroke="#b45309" stroke-width="2.2"/>
      <text x="339" y="82" text-anchor="middle" fill="#b45309" font-size="18" font-weight="700">Seg (")</text>
      <path d="M 78 48 Q 130 18 182 48" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>
      <polygon points="186,50 176,40 173,50" fill="#1d4ed8"/>
      <text x="130" y="24" text-anchor="middle" fill="#1d4ed8" font-size="15.5" font-weight="700">× 60</text>
      <path d="M 218 48 Q 270 18 322 48" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>
      <polygon points="326,50 316,40 313,50" fill="#1d4ed8"/>
      <text x="270" y="24" text-anchor="middle" fill="#1d4ed8" font-size="15.5" font-weight="700">× 60</text>
      <path d="M 182 104 Q 130 132 78 104" fill="none" stroke="#dc2626" stroke-width="2.2"/>
      <polygon points="74,102 84,112 87,102" fill="#dc2626"/>
      <text x="130" y="138" text-anchor="middle" fill="#dc2626" font-size="15.5" font-weight="700">÷ 60</text>
      <path d="M 322 104 Q 270 132 218 104" fill="none" stroke="#dc2626" stroke-width="2.2"/>
      <polygon points="214,102 224,112 227,102" fill="#dc2626"/>
      <text x="270" y="138" text-anchor="middle" fill="#dc2626" font-size="15.5" font-weight="700">÷ 60</text>
    </svg>`,
    lead: 'Ângulos em topografia usam base 60 (como um relógio): 1 grau tem 60 minutos e 1 minuto tem 60 segundos.',
    formulas: [
      { label: 'GMS → Decimal', expr: 'Decimal = G + (M ÷ 60) + (S ÷ 3600)' },
      { label: 'Decimal → GMS', expr: 'Inteiro = G° · (sobra × 60) → M\' · (nova sobra × 60) → S"' },
    ],
    steps: [
      '<strong>GMS → Decimal:</strong> divida os minutos por <strong>60</strong>, os segundos por <strong>3600</strong> e some tudo aos graus.',
      '<strong>Decimal → GMS (Graus):</strong> separe a parte inteira — ela já é o valor de <strong>G°</strong>.',
      '<strong>Decimal → GMS (Min e Seg):</strong> multiplique só a sobra decimal por <strong>60</strong> para achar <strong>M\'</strong>; repita com a nova sobra para achar <strong>S"</strong>.',
    ],
    example: [
      '<strong>Dados:</strong> Converter 30° 15\' 36" para grau decimal.',
      '<strong>Conta:</strong> 30 + (15 ÷ 60) + (36 ÷ 3600) = 30 + 0,25 + 0,01',
      '<strong>Resultado:</strong> <strong>30,26°</strong>',
    ],
  },
  {
    id: 'overlap',
    tabLabel: '08 · Sobrepostos',
    title: 'Ângulos Sobrepostos (180° e 90°)',
    svg: `<svg viewBox="0 0 400 165" aria-label="Esquema ângulos sobrepostos na reta rasa">
      <line x1="36" y1="126" x2="364" y2="126" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="200" y1="126" x2="128" y2="30" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="200" y1="126" x2="268" y2="32" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M 152 126 A 48 48 0 0 1 227 86" fill="none" stroke="#1d4ed8" stroke-width="2.6"/>
      <path d="M 165 77 A 60 60 0 0 1 260 126" fill="none" stroke="#0f5257" stroke-width="2.6"/>
      <path d="M 156 64 A 76 76 0 0 1 242 63" fill="none" stroke="#dc2626" stroke-width="3.1"/>
      <text x="90" y="102" fill="#1d4ed8" font-size="18" font-weight="700">A</text>
      <text x="292" y="102" fill="#0f5257" font-size="18" font-weight="700">B</text>
      <text x="194" y="40" fill="#dc2626" font-size="21" font-weight="700">?</text>
      <text x="200" y="152" text-anchor="middle" fill="#475569" font-size="13.5" font-weight="700">Reta rasa = 180° · Ângulo reto = 90°</text>
    </svg>`,
    lead: 'Quando dois arcos se cruzam dentro de 180° (ou 90°), a fatia do meio (?) é somada duas vezes — o excesso revela exatamente o valor dela.',
    formulas: [
      { label: 'Na reta rasa (180°)', expr: '<span class="help-var is-red">?</span> = (<span class="help-var is-blue">A</span> + <span class="help-var is-green">B</span>) − 180°' },
      { label: 'No ângulo reto (90°)', expr: '<span class="help-var is-red">?</span> = (<span class="help-var is-blue">A</span> + <span class="help-var is-green">B</span>) − 90°' },
    ],
    steps: [
      'Identifique o total do espaço: <strong>180°</strong> se for uma reta rasa ou <strong>90°</strong> se houver o quadradinho de ângulo reto.',
      'Some os dois arcos informados (<span class="help-var is-blue">A</span> + <span class="help-var is-green">B</span>).',
      'Subtraia o total (180° ou 90°) dessa soma: o que sobrar é exatamente o ângulo sobreposto <span class="help-var is-red">?</span>.',
    ],
    example: [
      '<strong>Dados:</strong> Arcos A = 120° e B = 95° sobre uma reta rasa (180°).',
      '<strong>Conta:</strong> ? = (120° + 95°) − 180° = 215° − 180°',
      '<strong>Resultado:</strong> Ângulo central = <strong>35°</strong>',
    ],
  },
];
