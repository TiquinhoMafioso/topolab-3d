/**
 * PlanimetryReviewData — Folha de consulta rápida didática (6 abas estruturadas)
 * exibida dentro do modal "Preciso de ajuda?" em `fase2-revisao.html`.
 */

export const PLANIMETRY_HELP_TABS = [
  {
    id: 'circle360',
    tabLabel: '01 · Volta 360°',
    title: 'Volta Completa e Replementar',
    svg: `<svg viewBox="0 0 400 160" aria-label="Esquema volta completa 360 graus">
      <line x1="112" y1="82" x2="184" y2="56" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="112" y1="82" x2="156" y2="138" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="112" y1="82" x2="44" y2="100" stroke="#1e293b" stroke-width="2.2"/>
      <circle cx="112" cy="82" r="24" fill="none" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="5 3"/>
      <text x="132" y="92" fill="#1d4ed8" font-size="16" font-weight="700">α</text>
      <text x="98" y="42" text-anchor="middle" fill="#dc2626" font-size="16" font-weight="700">?</text>
      <line x1="286" y1="82" x2="356" y2="62" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="286" y1="82" x2="332" y2="134" stroke="#1e293b" stroke-width="2.2"/>
      <text x="312" y="96" fill="#1d4ed8" font-size="16" font-weight="700">α</text>
      <text x="236" y="64" fill="#dc2626" font-size="15.5" font-weight="700">Replementar</text>
    </svg>`,
    lead: 'Ao girar completamente ao redor de qualquer vértice ou estação, a soma de todos os ângulos fecha sempre em 360°.',
    formulas: [
      { label: 'Ângulo faltante', expr: '<span class="help-var is-red">?</span> = 360° − (soma dos demais)' },
      { label: 'Replementar (externo)', expr: '<span class="help-var is-red">Externo</span> = 360° − <span class="help-var is-blue">α</span>' },
    ],
    steps: [
      'Some todos os ângulos já conhecidos ao redor do mesmo ponto.',
      'Subtraia essa soma de <strong>360°</strong> para encontrar o ângulo que falta.',
      'Para o arco externo (replementar), subtraia o ângulo interno de <strong>360°</strong>.',
    ],
    example: [
      '<strong>Dados:</strong> Ângulo interno α = 115° em um vértice.',
      '<strong>Conta:</strong> Replementar = 360° − 115°',
      '<strong>Resultado:</strong> Arco externo = <strong>245°</strong>',
    ],
  },
  {
    id: 'polygons',
    tabLabel: '02 · Poligonais (n)',
    title: 'Soma de Ângulos por Vértices',
    svg: `<svg viewBox="0 0 400 160" aria-label="Esquema poligonal de n vértices">
      <polygon points="122,24 188,64 164,132 80,132 56,64" fill="rgba(219,234,254,0.48)" stroke="#1e293b" stroke-width="2.2"/>
      <text x="122" y="88" text-anchor="middle" fill="#1d4ed8" font-size="17" font-weight="800">n vértices</text>
      <text x="224" y="62" fill="#1d4ed8" font-size="16" font-weight="700">Internos: S<tspan dy="3" font-size="0.72em">i</tspan></text>
      <text x="224" y="96" fill="#dc2626" font-size="16" font-weight="700">Externos: S<tspan dy="3" font-size="0.72em">e</tspan></text>
      <text x="224" y="128" fill="#475569" font-size="14" font-weight="600">Poligonal fechada</text>
    </svg>`,
    lead: 'Em uma poligonal fechada com n vértices, a soma teórica dos ângulos internos (S<sub>i</sub>) ou externos (S<sub>e</sub>) segue uma regra exata.',
    formulas: [
      { label: 'Soma interna', expr: '<span class="help-var is-blue">S<sub>i</sub></span> = (n − 2) × 180°' },
      { label: 'Soma externa', expr: '<span class="help-var is-red">S<sub>e</sub></span> = (n + 2) × 180°' },
    ],
    steps: [
      'Conte o número total de vértices (ou lados) da poligonal: esse é o valor de <strong>n</strong>.',
      'Use <strong>(n − 2) × 180°</strong> para soma interna (<span class="help-var is-blue">S<sub>i</sub></span>) ou <strong>(n + 2) × 180°</strong> para soma externa (<span class="help-var is-red">S<sub>e</sub></span>).',
      'Se faltar um único ângulo interno, subtraia a soma dos outros vértices de <span class="help-var is-blue">S<sub>i</sub></span>.',
    ],
    example: [
      '<strong>Dados:</strong> Poligonal fechada de 5 vértices (n = 5).',
      '<strong>Conta:</strong> S<sub>i</sub> = (5 − 2) × 180° = 3 × 180°',
      '<strong>Resultado:</strong> Soma interna = <strong>540°</strong>',
    ],
  },
  {
    id: 'azimuth',
    tabLabel: '03 · Azimute & Contra',
    title: 'Azimute e Contra-Azimute',
    svg: `<svg viewBox="0 0 400 160" aria-label="Esquema azimute e contra-azimute">
      <line x1="104" y1="120" x2="104" y2="38" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="4 3"/>
      <line x1="286" y1="58" x2="286" y2="16" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="4 3"/>
      <line x1="104" y1="120" x2="286" y2="58" stroke="#0f172a" stroke-width="2.4"/>
      <circle cx="104" cy="120" r="4" fill="#1d4ed8"/><circle cx="286" cy="58" r="4" fill="#dc2626"/>
      <text x="104" y="28" text-anchor="middle" fill="#0f172a" font-size="15" font-weight="700">N</text>
      <text x="286" y="12" text-anchor="middle" fill="#0f172a" font-size="15" font-weight="700">N</text>
      <text x="122" y="88" fill="#1d4ed8" font-size="17" font-weight="800">Az</text>
      <text x="298" y="80" fill="#dc2626" font-size="16" font-weight="800">Contra-Az</text>
    </svg>`,
    lead: 'O Azimute (Az) é o ângulo medido a partir do Norte (0°) no sentido horário; o Contra-Azimute aponta na direção oposta da mesma linha.',
    formulas: [
      { label: 'Se Az < 180°', expr: '<span class="help-var is-red">Contra-Az</span> = <span class="help-var is-blue">Az</span> + 180°' },
      { label: 'Se Az ≥ 180°', expr: '<span class="help-var is-red">Contra-Az</span> = <span class="help-var is-blue">Az</span> − 180°' },
    ],
    steps: [
      'Verifique se o Azimute (<span class="help-var is-blue">Az</span>) informado é menor ou maior/igual a <strong>180°</strong>.',
      'Se for menor que 180°, <strong>some 180°</strong> para inverter o sentido.',
      'Se for maior ou igual a 180°, <strong>subtraia 180°</strong> para manter o resultado entre 0° e 360°.',
    ],
    example: [
      '<strong>Dados:</strong> Azimute da linha A→B = 65°.',
      '<strong>Conta:</strong> Como 65° &lt; 180° → Contra-Az = 65° + 180°',
      '<strong>Resultado:</strong> Contra-Azimute (B→A) = <strong>245°</strong>',
    ],
  },
  {
    id: 'quadrants',
    tabLabel: '04 · Quadrantes',
    title: 'Rumo ↔ Azimute (4 Quadrantes)',
    svg: `<svg viewBox="0 0 400 160" aria-label="Esquema quadrantes NE SE SW NW">
      <line x1="200" y1="22" x2="200" y2="140" stroke="#334155" stroke-width="2"/>
      <line x1="108" y1="81" x2="292" y2="81" stroke="#334155" stroke-width="2"/>
      <text x="200" y="14" text-anchor="middle" fill="#0f172a" font-size="14.5" font-weight="700">N (0°)</text>
      <text x="302" y="86" fill="#64748b" font-size="14" font-weight="700">E (90°)</text>
      <text x="200" y="156" text-anchor="middle" fill="#64748b" font-size="14" font-weight="700">S (180°)</text>
      <text x="98" y="86" text-anchor="end" fill="#64748b" font-size="14" font-weight="700">W (270°)</text>
      <text x="218" y="56" fill="#1d4ed8" font-size="15" font-weight="700">1º NE</text>
      <text x="218" y="114" fill="#1d4ed8" font-size="15" font-weight="700">2º SE</text>
      <text x="182" y="114" text-anchor="end" fill="#dc2626" font-size="15" font-weight="700">3º SW</text>
      <text x="182" y="56" text-anchor="end" fill="#dc2626" font-size="15" font-weight="700">4º NW</text>
    </svg>`,
    lead: 'O Rumo (R) varia sempre de 0° a 90° junto ao Norte ou Sul; o quadrante (NE, SE, SW ou NW) define como convertê-lo para Azimute.',
    formulas: [
      { label: '1º NE / 2º SE', expr: 'NE: Az = R · SE: Az = 180° − R' },
      { label: '3º SW / 4º NW', expr: 'SW: Az = 180° + R · NW: Az = 360° − R' },
    ],
    steps: [
      'Identifique o quadrante pelas letras do rumo (<strong>NE</strong>, <strong>SE</strong>, <strong>SW</strong> ou <strong>NW</strong>) ou pela faixa do Azimute.',
      'Aplique a fórmula correspondente do cartão acima.',
      'Confira se o Azimute final caiu na faixa certa: NE (0–90°), SE (90–180°), SW (180–270°) ou NW (270–360°).',
    ],
    example: [
      '<strong>Dados:</strong> Rumo = 35° SE (2º quadrante).',
      '<strong>Conta:</strong> Az = 180° − 35°',
      '<strong>Resultado:</strong> Azimute = <strong>145°</strong>',
    ],
  },
  {
    id: 'coords',
    tabLabel: '05 · Coordenadas',
    title: 'Projeções (ΔX, ΔY) e Transporte',
    svg: `<svg viewBox="0 0 400 160" aria-label="Esquema projeções ΔX e ΔY">
      <line x1="100" y1="122" x2="100" y2="26" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="4 3"/>
      <text x="100" y="18" text-anchor="middle" fill="#0f172a" font-size="15" font-weight="700">N</text>
      <line x1="100" y1="122" x2="256" y2="42" stroke="#0f172a" stroke-width="2.6"/>
      <line x1="100" y1="122" x2="256" y2="122" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="5 3"/>
      <line x1="256" y1="122" x2="256" y2="42" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5 3"/>
      <text x="178" y="146" text-anchor="middle" fill="#1d4ed8" font-size="16" font-weight="800">ΔX (Leste / Oeste)</text>
      <text x="272" y="88" fill="#dc2626" font-size="16" font-weight="800">ΔY (Norte / Sul)</text>
      <text x="158" y="72" fill="#0f172a" font-size="16" font-weight="800">D</text>
    </svg>`,
    lead: 'As projeções decompõem uma distância (D) e seu Azimute (Az) em deslocamento horizontal (ΔX) e vertical (ΔY) a partir do marco inicial (M<sub>0</sub>).',
    formulas: [
      { label: 'Projeções', expr: '<span class="help-var is-blue">ΔX</span> = D × sen(Az) · <span class="help-var is-red">ΔY</span> = D × cos(Az)' },
      { label: 'Transporte', expr: 'X<sub>1</sub> = X<sub>0</sub> + <span class="help-var is-blue">ΔX</span> · Y<sub>1</sub> = Y<sub>0</sub> + <span class="help-var is-red">ΔY</span>' },
    ],
    steps: [
      'Mantenha a calculadora em <strong>DEG (graus)</strong> e use <strong>sen(Az)</strong> para <span class="help-var is-blue">ΔX</span> e <strong>cos(Az)</strong> para <span class="help-var is-red">ΔY</span>.',
      'Respeite o sinal que a calculadora devolve (Oeste e Sul produzem valores negativos).',
      'Se o exercício pedir a nova coordenada (X<sub>1</sub> ou Y<sub>1</sub>), some a projeção à coordenada do ponto inicial (M<sub>0</sub>).',
    ],
    example: [
      '<strong>Dados:</strong> M<sub>0</sub>(100; 200), D = 40 m e Az = 120°; queremos X<sub>1</sub>.',
      '<strong>Conta:</strong> ΔX = 40 × sen(120°) = +34,64 m → X<sub>1</sub> = 100 + 34,64',
      '<strong>Resultado:</strong> X<sub>1</sub> = <strong>134,64 m</strong>',
    ],
  },
  {
    id: 'laws',
    tabLabel: '06 · Senos & Cossenos',
    title: 'Lei dos Senos e Lei dos Cossenos',
    svg: `<svg viewBox="0 0 400 160" aria-label="Esquema triângulo qualquer A B C e lados a b c">
      <polygon points="56,126 244,126 124,28" fill="rgba(219,234,254,0.42)" stroke="#1e293b" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="56" cy="126" r="3.5" fill="#1d4ed8"/>
      <circle cx="244" cy="126" r="3.5" fill="#1d4ed8"/>
      <circle cx="124" cy="28" r="3.5" fill="#dc2626"/>
      <text x="38" y="134" fill="#1d4ed8" font-size="16" font-weight="700">A</text>
      <text x="254" y="134" fill="#1d4ed8" font-size="16" font-weight="700">B</text>
      <text x="118" y="18" fill="#dc2626" font-size="16" font-weight="700">C</text>
      <text x="150" y="148" text-anchor="middle" fill="#1e293b" font-size="16" font-weight="700">c</text>
      <text x="72" y="72" fill="#1e293b" font-size="16" font-weight="700">b</text>
      <text x="196" y="72" fill="#1e293b" font-size="16" font-weight="700">a</text>
      <text x="278" y="54" fill="#1d4ed8" font-size="14" font-weight="700">a oposto a A</text>
      <text x="278" y="84" fill="#1d4ed8" font-size="14" font-weight="700">b oposto a B</text>
      <text x="278" y="114" fill="#dc2626" font-size="14" font-weight="700">c oposto a C</text>
    </svg>`,
    lead: 'Quando o triângulo em planta não possui ângulo reto (90°), usamos a Lei dos Cossenos ou a Lei dos Senos.',
    formulas: [
      { label: 'Lei dos Cossenos', expr: 'c² = a² + b² − 2 · a · b · cos(C)' },
      { label: 'Lei dos Senos', expr: 'a ÷ sen(A) = b ÷ sen(B) = c ÷ sen(C)' },
    ],
    steps: [
      'Tem <strong>dois lados e o ângulo entre eles</strong>? Use a <strong>Lei dos Cossenos</strong> e tire a raiz no final.',
      'Tem <strong>dois ângulos e um lado</strong>? Ache primeiro o 3º ângulo (<strong>180° − A − B</strong>) e aplique a <strong>Lei dos Senos</strong>.',
      'Sempre pareie cada lado com o <strong>ângulo exatamente oposto</strong> a ele.',
    ],
    example: [
      '<strong>Dados:</strong> Lados a = 30 m, b = 40 m e ângulo entre eles C = 60°.',
      '<strong>Conta:</strong> c = √(30² + 40² − 2·30·40·cos(60°)) = √(2500 − 1200)',
      '<strong>Resultado:</strong> Lado c ≈ <strong>36,1 m</strong>',
    ],
  },
];
