/**
 * PlanimetryReviewData — Folha de consulta rápida minimalista (6 abas secas)
 * exibida dentro do modal "Preciso de ajuda?" em `fase2-revisao.html`.
 */

export const PLANIMETRY_HELP_TABS = [
  {
    id: 'circle360',
    tabLabel: '01 · Volta 360°',
    title: 'Volta Completa e Replementar',
    svg: `<svg viewBox="0 0 380 150" aria-label="Esquema volta completa 360 graus">
      <line x1="110" y1="78" x2="178" y2="54" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="110" y1="78" x2="152" y2="132" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="110" y1="78" x2="45" y2="95" stroke="#1e293b" stroke-width="2.2"/>
      <circle cx="110" cy="78" r="24" fill="none" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="5 3"/>
      <text x="128" y="84" fill="#1d4ed8" font-size="16" font-weight="700">α</text>
      <text x="64" y="62" fill="#dc2626" font-size="16" font-weight="700">360°−soma</text>
      <line x1="275" y1="78" x2="342" y2="60" stroke="#1e293b" stroke-width="2.2"/>
      <line x1="275" y1="78" x2="318" y2="128" stroke="#1e293b" stroke-width="2.2"/>
      <text x="294" y="88" fill="#1d4ed8" font-size="16" font-weight="700">α</text>
      <text x="210" y="64" fill="#dc2626" font-size="16" font-weight="700">360°−α</text>
    </svg>`,
    rules: [
      'Volta completa ao redor de um ponto = 360°',
      'Ângulo faltante no vértice = 360° − (soma dos demais)',
      'Replementar (arco externo) = 360° − ângulo interno',
    ],
  },
  {
    id: 'polygons',
    tabLabel: '02 · Poligonais (n)',
    title: 'Soma de Ângulos por Vértices',
    svg: `<svg viewBox="0 0 380 150" aria-label="Esquema poligonal de n vértices">
      <polygon points="115,24 176,62 154,126 76,126 54,62" fill="rgba(219,234,254,0.48)" stroke="#1e293b" stroke-width="2.2"/>
      <text x="92" y="84" fill="#1d4ed8" font-size="16" font-weight="700">n vért.</text>
      <text x="205" y="54" fill="#1d4ed8" font-size="18" font-weight="700">Sᵢ = (n − 2) × 180°</text>
      <text x="205" y="88" fill="#dc2626" font-size="18" font-weight="700">Sₑ = (n + 2) × 180°</text>
      <text x="205" y="118" fill="#475569" font-size="15">Ex.: n = 5 ⇒ Sᵢ = 540°</text>
    </svg>`,
    rules: [
      'n = número de vértices (ou lados) da poligonal fechada',
      'Soma dos ângulos internos: Sᵢ = (n − 2) × 180°',
      'Soma dos ângulos externos: Sₑ = (n + 2) × 180°',
      'Ângulo faltante = Sᵢ − (soma dos n − 1 ângulos dados)',
    ],
  },
  {
    id: 'azimuth',
    tabLabel: '03 · Azimute & Contra',
    title: 'Azimute e Contra-Azimute',
    svg: `<svg viewBox="0 0 380 150" aria-label="Esquema azimute e contra-azimute">
      <line x1="100" y1="112" x2="100" y2="38" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="4 3"/>
      <line x1="265" y1="54" x2="265" y2="12" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="4 3"/>
      <line x1="100" y1="112" x2="265" y2="54" stroke="#0f172a" stroke-width="2.4"/>
      <text x="94" y="32" fill="#0f172a" font-size="15" font-weight="700">N</text>
      <text x="259" y="12" fill="#0f172a" font-size="15" font-weight="700">N</text>
      <text x="114" y="84" fill="#1d4ed8" font-size="17" font-weight="700">Az</text>
      <text x="275" y="74" fill="#dc2626" font-size="17" font-weight="700">Contra-Az</text>
    </svg>`,
    rules: [
      'Azimute (Az): medido do Norte (0°) no sentido horário (0° a 360°)',
      'Se Az < 180° ⇒ Contra-Azimute = Az + 180°',
      'Se Az ≥ 180° ⇒ Contra-Azimute = Az − 180°',
    ],
  },
  {
    id: 'quadrants',
    tabLabel: '04 · Quadrantes',
    title: 'Rumo ↔ Azimute (4 Quadrantes)',
    svg: `<svg viewBox="0 0 380 150" aria-label="Esquema quadrantes NE SE SW NW">
      <line x1="190" y1="18" x2="190" y2="136" stroke="#334155" stroke-width="2"/>
      <line x1="110" y1="77" x2="270" y2="77" stroke="#334155" stroke-width="2"/>
      <text x="184" y="14" fill="#0f172a" font-size="15" font-weight="700">N (0°)</text>
      <text x="276" y="82" fill="#64748b" font-size="14" font-weight="700">E (90°)</text>
      <text x="178" y="149" fill="#64748b" font-size="14" font-weight="700">S (180°)</text>
      <text x="58" y="82" fill="#64748b" font-size="14" font-weight="700">W (270°)</text>
      <text x="206" y="54" fill="#1d4ed8" font-size="15" font-weight="700">1º NE: R</text>
      <text x="206" y="110" fill="#1d4ed8" font-size="15" font-weight="700">2º SE: 180−R</text>
      <text x="112" y="110" fill="#dc2626" font-size="15" font-weight="700">3º SW: 180+R</text>
      <text x="112" y="54" fill="#dc2626" font-size="15" font-weight="700">4º NW: 360−R</text>
    </svg>`,
    rules: [
      '1º Quadrante (NE): Az = R',
      '2º Quadrante (SE): Az = 180° − R',
      '3º Quadrante (SW): Az = 180° + R',
      '4º Quadrante (NW): Az = 360° − R',
    ],
  },
  {
    id: 'coords',
    tabLabel: '05 · Coordenadas',
    title: 'Projeções (ΔX, ΔY) e Transporte',
    svg: `<svg viewBox="0 0 380 150" aria-label="Esquema projeções ΔX e ΔY">
      <line x1="95" y1="120" x2="95" y2="24" stroke="#0f172a" stroke-width="1.8" stroke-dasharray="4 3"/>
      <text x="89" y="18" fill="#0f172a" font-size="15" font-weight="700">N</text>
      <line x1="95" y1="120" x2="235" y2="42" stroke="#0f172a" stroke-width="2.6"/>
      <line x1="95" y1="120" x2="235" y2="120" stroke="#1d4ed8" stroke-width="2.2" stroke-dasharray="5 3"/>
      <line x1="235" y1="120" x2="235" y2="42" stroke="#dc2626" stroke-width="2.2" stroke-dasharray="5 3"/>
      <text x="150" y="138" fill="#1d4ed8" font-size="16" font-weight="700">ΔX = D·sen(Az)</text>
      <text x="242" y="86" fill="#dc2626" font-size="16" font-weight="700">ΔY = D·cos(Az)</text>
      <text x="140" y="72" fill="#0f172a" font-size="16" font-weight="700">D</text>
    </svg>`,
    rules: [
      'ΔX (Leste/Oeste) = D × sen(Az)  (negativo se 180° < Az < 360°)',
      'ΔY (Norte/Sul) = D × cos(Az)  (negativo se 90° < Az < 270°)',
      'Transporte: X₁ = X₀ + ΔX  |  Y₁ = Y₀ + ΔY',
      'Mantenha a calculadora em DEG (graus)',
    ],
  },
  {
    id: 'laws',
    tabLabel: '06 · Senos & Cossenos',
    title: 'Lei dos Senos e Lei dos Cossenos',
    svg: `<svg viewBox="0 0 380 150" aria-label="Esquema triângulo qualquer A B C e lados a b c">
      <polygon points="52,124 236,124 118,26" fill="rgba(219,234,254,0.42)" stroke="#1e293b" stroke-width="2.4" stroke-linejoin="round"/>
      <circle cx="52" cy="124" r="3.4" fill="#1d4ed8"/>
      <circle cx="236" cy="124" r="3.4" fill="#1d4ed8"/>
      <circle cx="118" cy="26" r="3.4" fill="#dc2626"/>
      <text x="36" y="132" fill="#1d4ed8" font-size="16" font-weight="700">A</text>
      <text x="244" y="132" fill="#1d4ed8" font-size="16" font-weight="700">B</text>
      <text x="112" y="17" fill="#dc2626" font-size="16" font-weight="700">C</text>
      <text x="140" y="142" fill="#1e293b" font-size="16" font-weight="700">c</text>
      <text x="68" y="72" fill="#1e293b" font-size="16" font-weight="700">b</text>
      <text x="188" y="72" fill="#1e293b" font-size="16" font-weight="700">a</text>
      <text x="262" y="48" fill="#1d4ed8" font-size="14" font-weight="700">a ⇄ Âng. A</text>
      <text x="262" y="76" fill="#1d4ed8" font-size="14" font-weight="700">b ⇄ Âng. B</text>
      <text x="262" y="104" fill="#dc2626" font-size="14" font-weight="700">c ⇄ Âng. C</text>
    </svg>`,
    rules: [
      'Lei dos Cossenos: c² = a² + b² − 2 · a · b · cos(C)',
      'Lei dos Senos: a / sen(A) = b / sen(B) = c / sen(C)',
      'A + B + C = 180° (triângulo qualquer em planta)',
    ],
  },
];
