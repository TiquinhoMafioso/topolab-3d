/**
 * AltimetryLevelSymbolSvg — Simbologia técnica de Cota de Nível em Corte (ABNT NBR 6492)
 * para os croquis SVG 2D da Fase 02: triângulo invertido meio preenchido tocando exatamente
 * a linha do terreno (x, y), haste vertical e bandeirola lateral com valor e sub-rótulo.
 */

export function buildSectionLevelMarkerSvg({
  x,
  y,
  label,
  sublabel = '',
  side = 'left',
  color = '#2E7D5B',
  stemH = 26,
  flagW = 70,
}) {
  const dir = side === 'left' ? -1 : 1;
  const xEnd = x + dir * flagW;
  const yFlag = y - stemH;
  const tx = x + dir * (flagW * 0.52);
  const f = (n) => Number(n).toFixed(1);

  return `<g class="abnt-level-marker">
    <!-- Linha de apoio no terreno e base estendida do triângulo -->
    <line x1="${f(x - 6)}" y1="${f(y)}" x2="${f(x + 6)}" y2="${f(y)}" stroke="${color}" stroke-width="1.3"/>
    <line x1="${f(x - 10)}" y1="${f(y - 10)}" x2="${f(x + 10)}" y2="${f(y - 10)}" stroke="${color}" stroke-width="1.3"/>
    <!-- Triângulo invertido meio preenchido / meio vazado (vértice inferior exato em x, y) -->
    <polygon points="${f(x - 7)},${f(y - 10)} ${f(x)},${f(y - 10)} ${f(x)},${f(y)}" fill="${color}" stroke="${color}" stroke-width="1.2" stroke-linejoin="round"/>
    <polygon points="${f(x)},${f(y - 10)} ${f(x + 7)},${f(y - 10)} ${f(x)},${f(y)}" fill="#faf6ee" stroke="${color}" stroke-width="1.2" stroke-linejoin="round"/>
    <!-- Haste vertical e bandeirola horizontal -->
    <line x1="${f(x)}" y1="${f(y - 10)}" x2="${f(x)}" y2="${f(yFlag)}" stroke="${color}" stroke-width="1.5"/>
    <line x1="${f(x)}" y1="${f(yFlag)}" x2="${f(xEnd)}" y2="${f(yFlag)}" stroke="${color}" stroke-width="1.5"/>
    <!-- Valor principal acima e identificação discreta abaixo -->
    <text x="${f(tx)}" y="${f(yFlag - 5)}" text-anchor="middle" fill="${color}" font-size="13.5" font-weight="800">${label}</text>
    ${sublabel ? `<text x="${f(tx)}" y="${f(yFlag + 12)}" text-anchor="middle" fill="#475569" font-size="11" font-weight="700">${sublabel}</text>` : ''}
  </g>`;
}
