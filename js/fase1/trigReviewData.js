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
  {
    id: 'units',
    tabLabel: '06 · Unidades',
    title: 'Unidades de Comprimento (km, m, cm)',
    svg: `<svg viewBox="0 0 380 155" aria-label="Diagrama de conversão km m cm">
      <rect x="24" y="54" width="64" height="44" rx="8" fill="rgba(219,234,254,0.65)" stroke="#1d4ed8" stroke-width="2.2"/>
      <text x="56" y="83" text-anchor="middle" fill="#1d4ed8" font-size="22" font-weight="700">km</text>
      <rect x="158" y="54" width="64" height="44" rx="8" fill="rgba(209,250,229,0.7)" stroke="#047857" stroke-width="2.2"/>
      <text x="190" y="83" text-anchor="middle" fill="#047857" font-size="22" font-weight="700">m</text>
      <rect x="292" y="54" width="64" height="44" rx="8" fill="rgba(254,243,199,0.75)" stroke="#b45309" stroke-width="2.2"/>
      <text x="324" y="83" text-anchor="middle" fill="#b45309" font-size="22" font-weight="700">cm</text>
      <path d="M 68 50 Q 123 18 176 50" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>
      <polygon points="180,52 170,42 167,52" fill="#1d4ed8"/>
      <text x="123" y="25" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">× 1000</text>
      <path d="M 202 50 Q 257 18 310 50" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>
      <polygon points="314,52 304,42 301,52" fill="#1d4ed8"/>
      <text x="257" y="25" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">× 100</text>
      <path d="M 176 102 Q 123 136 68 102" fill="none" stroke="#dc2626" stroke-width="2.2"/>
      <polygon points="64,100 74,110 77,100" fill="#dc2626"/>
      <text x="123" y="144" text-anchor="middle" fill="#dc2626" font-size="16" font-weight="700">÷ 1000</text>
      <path d="M 310 102 Q 257 136 202 102" fill="none" stroke="#dc2626" stroke-width="2.2"/>
      <polygon points="198,100 208,110 211,100" fill="#dc2626"/>
      <text x="257" y="144" text-anchor="middle" fill="#dc2626" font-size="16" font-weight="700">÷ 100</text>
    </svg>`,
    rules: [
      '1 km = 1000 m  |  1 m = 100 cm  |  1 km = 100.000 cm',
      'Maior → menor: multiplica (ex.: 1,35 km × 1000 = 1350 m)',
      'Menor → maior: divide (ex.: 158 cm ÷ 100 = 1,58 m)',
      'Dica: para km ↔ cm, passe primeiro por metros (m)',
    ],
  },
  {
    id: 'sexagesimal',
    tabLabel: '07 · Sexagesimal',
    title: 'Conversão Sexagesimal (GMS ↔ Decimal)',
    svg: `<svg viewBox="0 0 380 155" aria-label="Diagrama conversão sexagesimal graus minutos segundos">
      <rect x="20" y="52" width="76" height="44" rx="8" fill="rgba(219,234,254,0.68)" stroke="#1d4ed8" stroke-width="2.2"/>
      <text x="58" y="80" text-anchor="middle" fill="#1d4ed8" font-size="19" font-weight="700">Graus (°)</text>
      <rect x="150" y="52" width="80" height="44" rx="8" fill="rgba(209,250,229,0.72)" stroke="#047857" stroke-width="2.2"/>
      <text x="190" y="80" text-anchor="middle" fill="#047857" font-size="18" font-weight="700">Min (')</text>
      <rect x="284" y="52" width="78" height="44" rx="8" fill="rgba(254,243,199,0.78)" stroke="#b45309" stroke-width="2.2"/>
      <text x="323" y="80" text-anchor="middle" fill="#b45309" font-size="18" font-weight="700">Seg (")</text>
      <!-- Setas por cima: ×60 (Decimal → GMS) -->
      <path d="M 74 48 Q 124 18 174 48" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>
      <polygon points="178,50 168,40 165,50" fill="#1d4ed8"/>
      <text x="124" y="24" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">× 60</text>
      <path d="M 206 48 Q 256 18 306 48" fill="none" stroke="#1d4ed8" stroke-width="2.2"/>
      <polygon points="310,50 300,40 297,50" fill="#1d4ed8"/>
      <text x="256" y="24" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="700">× 60</text>
      <!-- Setas por baixo: ÷60 e ÷3600 (GMS → Decimal) -->
      <path d="M 174 100 Q 124 128 74 100" fill="none" stroke="#dc2626" stroke-width="2.2"/>
      <polygon points="70,98 80,108 83,98" fill="#dc2626"/>
      <text x="124" y="131" text-anchor="middle" fill="#dc2626" font-size="15" font-weight="700">÷ 60</text>
      <path d="M 306 100 Q 256 128 206 100" fill="none" stroke="#dc2626" stroke-width="2.2"/>
      <polygon points="202,98 212,108 215,98" fill="#dc2626"/>
      <text x="256" y="131" text-anchor="middle" fill="#dc2626" font-size="15" font-weight="700">÷ 60</text>
      <text x="190" y="150" text-anchor="middle" fill="#475569" font-size="13.5" font-weight="700">1° = 60'   ·   1' = 60"   ·   1° = 3600"</text>
    </svg>`,
    rules: [
      'GMS → Decimal: some G + (M ÷ 60) + (S ÷ 3600)',
      'Ex.: 30° 15\' 36" = 30 + (15÷60) + (36÷3600) = 30 + 0,25 + 0,01 = 30,26°',
      'Decimal → GMS (passo 1): a parte inteira já é o grau (G°)',
      'Passo 2: multiplique só a sobra decimal por 60 → parte inteira = M\'',
      'Passo 3: multiplique a nova sobra por 60 → resultado = S"',
      'Ex.: 42,75° → G = 42°  |  0,75 × 60 = 45\'  |  sobra 0 → 42° 45\' 00"',
    ],
  },
  {
    id: 'overlap',
    tabLabel: '08 · Sobrepostos',
    title: 'Ângulos Sobrepostos (180° e 90°)',
    svg: `<svg viewBox="0 0 380 155" aria-label="Esquema ângulos sobrepostos na reta rasa">
      <line x1="34" y1="126" x2="346" y2="126" stroke="#1e293b" stroke-width="2.4" stroke-linecap="round"/>
      <line x1="190" y1="126" x2="122" y2="30" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
      <line x1="190" y1="126" x2="254" y2="32" stroke="#0f172a" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M 142 126 A 48 48 0 0 1 217 86" fill="none" stroke="#1d4ed8" stroke-width="2.6"/>
      <path d="M 155 77 A 60 60 0 0 1 250 126" fill="none" stroke="#0f5257" stroke-width="2.6"/>
      <path d="M 146 64 A 76 76 0 0 1 232 63" fill="none" stroke="#dc2626" stroke-width="3.1"/>
      <text x="86" y="102" fill="#1d4ed8" font-size="18" font-weight="700">A</text>
      <text x="276" y="102" fill="#0f5257" font-size="18" font-weight="700">B</text>
      <text x="184" y="42" fill="#dc2626" font-size="21" font-weight="700">?</text>
      <text x="190" y="148" text-anchor="middle" fill="#475569" font-size="13.5" font-weight="700">Reta rasa inteira = 180°   ·   Ângulo reto = 90°</text>
    </svg>`,
    rules: [
      'Passo 1 (Conceito): A reta rasa inteira vale 180° (e o ângulo reto vale 90°).',
      'Passo 2 (Por que passa do total?): Ao somar os dois arcos (A + B), a região central (?) é contada duas vezes por causa da sobreposição.',
      'Passo 3 (Fórmula): Subtraia o total da soma dos dois arcos → ? = (A + B) − 180° (ou − 90° no ângulo reto).',
    ],
  },
];
