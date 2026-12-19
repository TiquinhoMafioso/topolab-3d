/**
 * TrigReviewData — Folha de consulta rápida minimalista (5 abas secas)
 * exibida exclusivamente dentro do modal "Preciso de ajuda?" em `fase1-revisao.html`.
 */

export const HELP_TABS = [
  {
    id: 'angles',
    tabLabel: '01 · Ângulos',
    title: 'Ângulos e Retas Paralelas',
    svg: `<svg viewBox="0 0 380 155" aria-label="Esquema ângulos e paralelas">
      <line x1="25" y1="42" x2="215" y2="42" stroke="#334155" stroke-width="2"/>
      <line x1="25" y1="114" x2="215" y2="114" stroke="#334155" stroke-width="2"/>
      <line x1="175" y1="18" x2="65" y2="138" stroke="#0f172a" stroke-width="2.4"/>
      <text x="112" y="64" fill="#1d4ed8" font-size="18" font-weight="700">θ</text>
      <text x="164" y="34" fill="#1d4ed8" font-size="16" font-weight="700">θ (OPV)</text>
      <text x="108" y="106" fill="#1d4ed8" font-size="18" font-weight="700">θ</text>
      <text x="68" y="106" fill="#dc2626" font-size="16" font-weight="700">180°−θ</text>
      <line x1="255" y1="118" x2="355" y2="118" stroke="#334155" stroke-width="2"/>
      <line x1="255" y1="118" x2="255" y2="30" stroke="#334155" stroke-width="2"/>
      <line x1="255" y1="118" x2="338" y2="48" stroke="#0f172a" stroke-width="2.2"/>
      <text x="295" y="110" fill="#1d4ed8" font-size="17" font-weight="700">α</text>
      <text x="266" y="74" fill="#dc2626" font-size="17" font-weight="700">β</text>
    </svg>`,
    rules: [
      'Complementares: α + β = 90°',
      'Suplementares (reta): α + β = 180°',
      'Opostos pelo vértice (OPV): iguais',
      'Paralelas (r // s): alternos internos iguais ("Regra do Z")',
      'Paralelas (r // s): colaterais internos somam 180°',
    ],
  },
  {
    id: 'polygons',
    tabLabel: '02 · Polígonos',
    title: 'Soma dos Ângulos Internos',
    svg: `<svg viewBox="0 0 380 155" aria-label="Esquema triângulo e quadrilátero">
      <polygon points="30,126 168,126 116,28" fill="rgba(219,234,254,0.5)" stroke="#1e293b" stroke-width="2.2"/>
      <text x="58" y="116" fill="#1d4ed8" font-size="17" font-weight="700">α</text>
      <text x="134" y="116" fill="#1d4ed8" font-size="17" font-weight="700">β</text>
      <text x="108" y="60" fill="#dc2626" font-size="17" font-weight="700">γ</text>
      <text x="58" y="146" fill="#334155" font-size="15" font-weight="700">Soma = 180°</text>
      <polygon points="216,126 238,34 344,44 358,126" fill="rgba(254,243,199,0.55)" stroke="#1e293b" stroke-width="2.2"/>
      <text x="234" y="116" fill="#1d4ed8" font-size="16" font-weight="700">A</text>
      <text x="248" y="58" fill="#1d4ed8" font-size="16" font-weight="700">B</text>
      <text x="322" y="64" fill="#1d4ed8" font-size="16" font-weight="700">C</text>
      <text x="330" y="116" fill="#dc2626" font-size="16" font-weight="700">D</text>
      <text x="238" y="146" fill="#334155" font-size="15" font-weight="700">Soma = 360°</text>
    </svg>`,
    rules: [
      'Triângulo qualquer: α + β + γ = 180°',
      'Triângulo retângulo: 90° + α + β = 180° ⇒ α + β = 90°',
      'Quadrilátero (4 lados): A + B + C + D = 360°',
      'Ângulo reto (quadradinho no canto) = 90°',
    ],
  },
  {
    id: 'pythagoras',
    tabLabel: '03 · Pitágoras',
    title: 'Catetos e Hipotenusa',
    svg: `<svg viewBox="0 0 380 155" aria-label="Esquema Teorema de Pitágoras">
      <polygon points="85,128 285,128 285,26" fill="rgba(209,250,229,0.5)" stroke="#1e293b" stroke-width="2.4"/>
      <path d="M 270 128 L 270 113 L 285 113" fill="none" stroke="#334155" stroke-width="1.8"/>
      <text x="178" y="146" fill="#1d4ed8" font-size="18" font-weight="700">c (cateto)</text>
      <text x="294" y="84" fill="#dc2626" font-size="18" font-weight="700">b (cateto)</text>
      <text x="115" y="68" fill="#047857" font-size="18" font-weight="700">a (hipotenusa)</text>
    </svg>`,
    rules: [
      'Hipotenusa (a): maior lado, sempre oposto ao ângulo de 90°',
      'Teorema de Pitágoras: a² = b² + c²',
      'Achar hipotenusa: a = √(b² + c²)',
      'Achar um cateto: b = √(a² − c²)',
    ],
  },
  {
    id: 'sohcahtoa',
    tabLabel: '04 · SOH-CAH-TOA',
    title: 'Seno, Cosseno e Tangente',
    svg: `<svg viewBox="0 0 380 155" aria-label="Esquema SOH-CAH-TOA">
      <polygon points="75,126 275,126 275,26" fill="rgba(219,234,254,0.48)" stroke="#1e293b" stroke-width="2.4"/>
      <path d="M 260 126 L 260 111 L 275 111" fill="none" stroke="#334155" stroke-width="1.8"/>
      <text x="118" y="118" fill="#b45309" font-size="19" font-weight="700">α</text>
      <text x="155" y="146" fill="#1d4ed8" font-size="17" font-weight="700">CA (adjacente)</text>
      <text x="284" y="82" fill="#dc2626" font-size="17" font-weight="700">CO (oposto)</text>
      <text x="130" y="66" fill="#047857" font-size="17" font-weight="700">Hip</text>
    </svg>`,
    rules: [
      'SOH: sen(α) = CO ÷ Hip',
      'CAH: cos(α) = CA ÷ Hip',
      'TOA: tan(α) = CO ÷ CA',
      'Calculadora sempre em DEG (graus)',
    ],
  },
  {
    id: 'zenith',
    tabLabel: '05 · Zênite',
    title: 'Ângulo Zenital (Z) do Teodolito',
    svg: `<svg viewBox="0 0 380 155" aria-label="Esquema ângulo zenital Z">
      <line x1="95" y1="88" x2="95" y2="16" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 3"/>
      <line x1="95" y1="88" x2="310" y2="88" stroke="#1d4ed8" stroke-width="2" stroke-dasharray="5 3"/>
      <line x1="95" y1="88" x2="295" y2="30" stroke="#0f172a" stroke-width="2.4"/>
      <line x1="95" y1="88" x2="295" y2="132" stroke="#64748b" stroke-width="2"/>
      <text x="48" y="26" fill="#dc2626" font-size="15" font-weight="700">Z=0°</text>
      <text x="118" y="54" fill="#dc2626" font-size="17" font-weight="700">Z</text>
      <text x="182" y="80" fill="#047857" font-size="17" font-weight="700">α = 90°−Z</text>
      <text x="182" y="114" fill="#b45309" font-size="17" font-weight="700">β = Z−90°</text>
    </svg>`,
    rules: [
      'Z = 0° (vertical para cima) · Z = 90° (horizontal)',
      'Visada para cima (Z < 90°): α = 90° − Z',
      'Visada para baixo (Z > 90°): β = Z − 90°',
      'Fórmula geral: ângulo interno = |90° − Z|',
    ],
  },
];
