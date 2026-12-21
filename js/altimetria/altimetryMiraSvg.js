/**
 * AltimetryMiraSvg — Gerador SVG do recorte ampliado da Mira Falante (padrão clássico "E")
 * dentro de uma lente circular de ocular topográfica, com graduação fiel em decímetros,
 * barras de 1 cm e retículo nítido sobre `readingM` (opcionalmente com fios FS/FI).
 */

const PX_PER_CM = 11.5; // 1 dm = 115 px, 1 cm = 11.5 px -> leitura nítida até 5 mm

export function buildMiraReadingSvg({ readingM = 1.43, showStadia = false, stadiaHalfM = 0.06, sideNote = null } = {}) {
  const cx = sideNote ? 215 : 270;
  const cy = 132;
  const R = 112;
  const staffW = 104;
  const staffX = cx - staffW * 0.5;
  const clipId = `mira-lens-${Math.floor(Math.random() * 99999)}`;

  // Converte altura na mira (m) para coordenada Y na tela (cresce para cima)
  const yOfM = (m) => cy - (m - readingM) * 100 * PX_PER_CM;

  const minDm = Math.max(0, Math.floor((readingM - 0.14) * 10));
  const maxDm = Math.ceil((readingM + 0.14) * 10);

  let marks = '';
  for (let dm = minDm; dm <= maxDm; dm++) {
    const baseM = dm / 10;
    const meterInt = Math.floor(dm / 10);
    // Alterna cor por metro inteiro: metros pares preto (#1e293b), ímpares vermelho (#dc2626)
    const color = meterInt % 2 === 1 ? '#dc2626' : '#1e293b';
    const y0 = yOfM(baseM);
    const yTop = yOfM(baseM + 0.10);

    // Linha divisória fina na base de cada decímetro
    marks += `<line x1="${staffX}" y1="${y0.toFixed(1)}" x2="${staffX + staffW}" y2="${y0.toFixed(1)}" stroke="${color}" stroke-width="1" opacity="0.35"/>`;

    // Padrão clássico "E": 0..5 cm (E voltado p/ direita na metade direita), 5..10 cm (E invertido/blocos 1 cm)
    const barX = staffX + 48;
    const barW = 50;
    const spineW = 11;

    // Bloco inferior 0..5 cm: barra vertical à esquerda + 3 dentes de 1 cm (0-1, 2-3, 4-5 cm)
    const y5 = yOfM(baseM + 0.05);
    marks += `<rect x="${barX}" y="${y5.toFixed(1)}" width="${spineW}" height="${(y0 - y5).toFixed(1)}" fill="${color}"/>`;
    for (const cm of [0, 2, 4]) {
      const yB = yOfM(baseM + cm / 100);
      const yT = yOfM(baseM + (cm + 1) / 100);
      marks += `<rect x="${barX}" y="${yT.toFixed(1)}" width="${barW}" height="${(yB - yT).toFixed(1)}" fill="${color}"/>`;
    }

    // Bloco superior 5..10 cm: coluna à direita + 2 dentes internos (6-7, 8-9 cm) para contraste claro de 5 cm
    const y10 = yTop;
    marks += `<rect x="${barX + barW - spineW}" y="${y10.toFixed(1)}" width="${spineW}" height="${(y5 - y10).toFixed(1)}" fill="${color}"/>`;
    for (const cm of [6, 8]) {
      const yB = yOfM(baseM + cm / 100);
      const yT = yOfM(baseM + (cm + 1) / 100);
      marks += `<rect x="${barX}" y="${yT.toFixed(1)}" width="${barW}" height="${(yB - yT).toFixed(1)}" fill="${color}"/>`;
    }

    // Traços finos de 1 cm na margem externa direita para contagem precisa
    for (let cm = 1; cm < 10; cm++) {
      const yt = yOfM(baseM + cm / 100);
      const len = cm === 5 ? 9 : 5;
      marks += `<line x1="${staffX + staffW - len}" y1="${yt.toFixed(1)}" x2="${staffX + staffW}" y2="${yt.toFixed(1)}" stroke="${color}" stroke-width="${cm === 5 ? 1.5 : 0.9}" opacity="0.7"/>`;
    }

    // Número grande do decímetro (ex.: 14 = 1,40 m) na faixa esquerda da régua
    const labelStr = String(dm).padStart(2, '0');
    marks += `<text x="${staffX + 24}" y="${(y0 - 12).toFixed(1)}" text-anchor="middle" fill="${color}" font-family="'Inter',sans-serif" font-size="25" font-weight="800">${labelStr}</text>`;
    // Pontinho indicador de metro (ex.: 1 ponto = 1 m, 2 pontos = 2 m) acima do número
    for (let p = 0; p < Math.min(3, meterInt); p++) {
      const px = staffX + 24 + (p - (Math.min(3, meterInt) - 1) / 2) * 8;
      marks += `<circle cx="${px.toFixed(1)}" cy="${(y0 - 40).toFixed(1)}" r="2.4" fill="${color}"/>`;
    }
  }

  let stadiaLines = '';
  if (showStadia) {
    const yFs = yOfM(readingM + stadiaHalfM);
    const yFi = yOfM(readingM - stadiaHalfM);
    stadiaLines = `
      <line x1="${cx - 32}" y1="${yFs.toFixed(1)}" x2="${cx + 32}" y2="${yFs.toFixed(1)}" stroke="#1d4ed8" stroke-width="1.6"/>
      <text x="${cx + 38}" y="${(yFs + 4).toFixed(1)}" fill="#1d4ed8" font-family="'Inter',sans-serif" font-size="11" font-weight="800">FS</text>
      <line x1="${cx - 32}" y1="${yFi.toFixed(1)}" x2="${cx + 32}" y2="${yFi.toFixed(1)}" stroke="#b45309" stroke-width="1.6"/>
      <text x="${cx + 38}" y="${(yFi + 4).toFixed(1)}" fill="#b45309" font-family="'Inter',sans-serif" font-size="11" font-weight="800">FI</text>
    `;
  }

  const sideBlock = sideNote
    ? `<g transform="translate(352, 74)">
        <rect x="0" y="0" width="166" height="116" rx="10" fill="rgba(255,253,247,0.94)" stroke="#6d28d9" stroke-width="1.6" stroke-dasharray="5 3"/>
        <text x="83" y="28" text-anchor="middle" fill="#6d28d9" font-family="'Inter',sans-serif" font-size="12" font-weight="800">${sideNote.kicker}</text>
        <text x="83" y="60" text-anchor="middle" fill="#1e293b" font-family="'Patrick Hand',cursive" font-size="23" font-weight="700">${sideNote.line1}</text>
        <text x="83" y="92" text-anchor="middle" fill="#dc2626" font-family="'Patrick Hand',cursive" font-size="22" font-weight="700">${sideNote.line2}</text>
      </g>`
    : `<g transform="translate(402, 92)">
        <text x="0" y="0" fill="#475569" font-family="'Inter',sans-serif" font-size="11.5" font-weight="700">1 bloco = 1 cm</text>
        <text x="0" y="20" fill="#475569" font-family="'Inter',sans-serif" font-size="11.5" font-weight="700">1 "E" = 5 cm</text>
        <text x="0" y="42" fill="#dc2626" font-family="'Patrick Hand',cursive" font-size="18" font-weight="700">FM = ? m</text>
      </g>`;

  return `<svg viewBox="0 0 540 265" aria-label="Recorte ampliado da ocular sobre a Mira Falante padrão E">
    <defs>
      <clipPath id="${clipId}"><circle cx="${cx}" cy="${cy}" r="${R}"/></clipPath>
    </defs>
    <!-- Fundo suave de campo dentro da ocular -->
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="#e6efe9"/>
    <g clip-path="url(#${clipId})">
      <!-- Corpo branco da mira falante -->
      <rect x="${staffX}" y="0" width="${staffW}" height="265" fill="#fffdf9" stroke="#334155" stroke-width="2"/>
      ${marks}
      <!-- Retículo óptico nítido centrado exatamente em readingM -->
      <line x1="${cx}" y1="${cy - R}" x2="${cx}" y2="${cy + R}" stroke="#0f172a" stroke-width="1.2" opacity="0.82"/>
      <line x1="${cx - R}" y1="${cy}" x2="${cx + R}" y2="${cy}" stroke="#0f172a" stroke-width="1.9"/>
      <text x="${cx + 62}" y="${cy - 6}" fill="#dc2626" font-family="'Inter',sans-serif" font-size="12" font-weight="800">FM</text>
      ${stadiaLines}
    </g>
    <!-- Aro metálico da ocular -->
    <circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#1e293b" stroke-width="5.5"/>
    <circle cx="${cx}" cy="${cy}" r="${R + 4}" fill="none" stroke="#64748b" stroke-width="1.4" stroke-dasharray="6 4"/>
    ${sideBlock}
  </svg>`;
}
