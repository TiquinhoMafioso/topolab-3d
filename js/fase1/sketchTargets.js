/**
 * SketchTargets — Estruturas arquitetônicas e de engenharia desenhadas em estilo croqui
 * à mão livre (lápis grafite) para variar o alvo dos exercícios da Fase 01:
 * prédio, torre eólica, moinho de vento, farol, torre de castelo, muralha e torre de observação.
 */

export const TARGET_TYPES = [
  { id: 'building', name: 'Edifício', article: 'do edifício', noun: 'o edifício' },
  { id: 'wind_turbine', name: 'Torre Eólica', article: 'da torre eólica (até o cubo do rotor)', noun: 'a torre eólica' },
  { id: 'windmill', name: 'Moinho de Vento', article: 'do moinho de vento', noun: 'o moinho' },
  { id: 'lighthouse', name: 'Farol Costeiro', article: 'do farol', noun: 'o farol' },
  { id: 'castle', name: 'Torre de Castelo', article: 'da torre do castelo', noun: 'a torre' },
  { id: 'fortress_wall', name: 'Muralha Histórica', article: 'da muralha histórica', noun: 'a muralha' },
  { id: 'water_tower', name: 'Torre de Observação', article: 'da torre de observação', noun: 'a torre' },
];

export function pickRandomTarget(prevId = null) {
  const pool = prevId ? TARGET_TYPES.filter((t) => t.id !== prevId) : TARGET_TYPES;
  return pool[Math.floor(Math.random() * pool.length)];
}

/**
 * Desenha a estrutura escolhida com topo rigorosamente em `topY` e base em `baseY`.
 * Retorna `aimX` (coordenada X da face/eixo onde as linhas de visada azuis encostam).
 */
export function drawSketchedTarget(ctx, typeId, bx, topY, baseY, bw, rng, helpers) {
  const { sketchLine, sketchRect } = helpers;
  const h = Math.max(72, baseY - topY);
  const pencil = { color: '#475569', width: 2.1, jitter: 1.05, passes: 2 };
  const fine = { color: '#64748b', width: 1.5, jitter: 0.7, passes: 1 };
  const dark = { color: '#334155', width: 2.2, jitter: 0.8, passes: 1 };

  if (typeId === 'wind_turbine') {
    const cx = bx + bw * 0.48;
    const baseHalf = Math.min(18, bw * 0.19);
    const topHalf = 6;
    // Torre cônica esguia até o eixo/cubo do rotor em topY
    sketchLine(ctx, cx - baseHalf, baseY, cx - topHalf, topY + 6, rng, pencil);
    sketchLine(ctx, cx + baseHalf, baseY, cx + topHalf, topY + 6, rng, pencil);
    sketchLine(ctx, cx - baseHalf - 5, baseY, cx + baseHalf + 5, baseY, rng, dark);
    // Anéis de seção da torre
    for (let t = 0.28; t < 0.9; t += 0.28) {
      const y = baseY - h * t;
      const hw = baseHalf + (topHalf - baseHalf) * t;
      sketchLine(ctx, cx - hw, y, cx + hw, y, rng, fine);
    }
    // Nacele + cubo em y = topY
    sketchRect(ctx, cx - 10, topY - 5, 26, 11, rng, dark);
    // 3 pás da turbina a lápis leve (apenas decorativas, visada mira no cubo topY)
    const bladeLen = Math.min(54, h * 0.36);
    [(-115 * Math.PI) / 180, (5 * Math.PI) / 180, (125 * Math.PI) / 180].forEach((a) => {
      const ex = cx + Math.cos(a) * bladeLen;
      const ey = topY + Math.sin(a) * bladeLen;
      const px = -Math.sin(a) * 3.2;
      const py = Math.cos(a) * 3.2;
      sketchLine(ctx, cx, topY, ex, ey, rng, { color: '#64748b', width: 1.8, jitter: 0.6 });
      sketchLine(ctx, cx + px, topY + py, ex, ey, rng, fine);
    });
    return { aimX: cx, rightX: cx + Math.max(baseHalf, 28) };
  }

  if (typeId === 'windmill') {
    const cx = bx + bw * 0.5;
    const baseHalf = bw * 0.44;
    const topHalf = bw * 0.26;
    const capH = Math.min(26, h * 0.2);
    const bodyTop = topY + capH;
    // Corpo trapezoidal do moinho
    sketchLine(ctx, cx - baseHalf, baseY, cx - topHalf, bodyTop, rng, pencil);
    sketchLine(ctx, cx + baseHalf, baseY, cx + topHalf, bodyTop, rng, pencil);
    sketchLine(ctx, cx - baseHalf, baseY, cx + baseHalf, baseY, rng, dark);
    // Telhado cônico até topY
    sketchLine(ctx, cx - topHalf - 4, bodyTop, cx, topY, rng, dark);
    sketchLine(ctx, cx + topHalf + 4, bodyTop, cx, topY, rng, dark);
    sketchLine(ctx, cx - topHalf - 4, bodyTop, cx + topHalf + 4, bodyTop, rng, dark);
    // Porta e janelinha
    sketchRect(ctx, cx - 10, baseY - 22, 20, 22, rng, fine);
    sketchRect(ctx, cx - 7, bodyTop + (baseY - bodyTop) * 0.32, 14, 14, rng, fine);
    // 4 pás treliçadas em X
    const hubY = bodyTop + 8;
    const sail = Math.min(44, h * 0.34);
    [Math.PI / 4, (3 * Math.PI) / 4, (5 * Math.PI) / 4, (7 * Math.PI) / 4].forEach((a) => {
      const ex = cx + Math.cos(a) * sail;
      const ey = hubY + Math.sin(a) * sail;
      const nx = -Math.sin(a) * 6;
      const ny = Math.cos(a) * 6;
      sketchLine(ctx, cx, hubY, ex, ey, rng, { color: '#475569', width: 1.9, jitter: 0.6 });
      sketchLine(ctx, cx + Math.cos(a) * 10 + nx, hubY + Math.sin(a) * 10 + ny, ex + nx, ey + ny, rng, fine);
      sketchLine(ctx, ex, ey, ex + nx, ey + ny, rng, fine);
    });
    return { aimX: cx, rightX: cx + baseHalf };
  }

  if (typeId === 'lighthouse') {
    const cx = bx + bw * 0.5;
    const baseHalf = bw * 0.38;
    const topHalf = bw * 0.22;
    const lanternH = Math.min(28, h * 0.22);
    const galY = topY + lanternH;
    // Torre cônica listrada
    sketchLine(ctx, cx - baseHalf, baseY, cx - topHalf, galY, rng, pencil);
    sketchLine(ctx, cx + baseHalf, baseY, cx + topHalf, galY, rng, pencil);
    sketchLine(ctx, cx - baseHalf, baseY, cx + baseHalf, baseY, rng, dark);
    // Faixas horizontais do farol
    [0.25, 0.5, 0.75].forEach((t) => {
      const y = baseY - (baseY - galY) * t;
      const hw = baseHalf + (topHalf - baseHalf) * t;
      sketchLine(ctx, cx - hw, y, cx + hw, y, rng, fine);
    });
    // Galeria + lanterna + cúpula até topY
    sketchRect(ctx, cx - topHalf - 6, galY - 5, (topHalf + 6) * 2, 6, rng, dark);
    sketchRect(ctx, cx - topHalf * 0.75, topY + 10, topHalf * 1.5, lanternH - 15, rng, fine);
    sketchLine(ctx, cx - topHalf * 0.85, topY + 10, cx, topY, rng, dark);
    sketchLine(ctx, cx + topHalf * 0.85, topY + 10, cx, topY, rng, dark);
    sketchRect(ctx, cx - 8, baseY - 20, 16, 20, rng, fine);
    return { aimX: cx, rightX: cx + baseHalf };
  }

  if (typeId === 'castle') {
    const merlonH = 11;
    const bodyTop = topY + merlonH;
    sketchRect(ctx, bx + 4, bodyTop, bw - 8, baseY - bodyTop, rng, pencil);
    // Ameias / merlões no topo atingindo exatamente topY
    const cols = 4;
    const step = (bw - 8) / cols;
    for (let i = 0; i < cols; i++) {
      sketchRect(ctx, bx + 4 + i * step + 2, topY, step * 0.58, merlonH, rng, dark);
    }
    // Portão arqueado e seteiras (janelas estreitas)
    sketchRect(ctx, bx + bw * 0.35, baseY - 26, bw * 0.3, 26, rng, dark);
    const midY1 = bodyTop + (baseY - bodyTop) * 0.25;
    const midY2 = bodyTop + (baseY - bodyTop) * 0.55;
    [midY1, midY2].forEach((wy) => {
      sketchRect(ctx, bx + bw * 0.26, wy, 9, 17, rng, fine);
      sketchRect(ctx, bx + bw * 0.64, wy, 9, 17, rng, fine);
    });
    return { aimX: bx + 4, rightX: bx + bw - 4 };
  }

  if (typeId === 'fortress_wall') {
    const wWide = bw * 1.12;
    const merlonH = 10;
    const wallTop = topY + merlonH;
    sketchRect(ctx, bx, wallTop, wWide, baseY - wallTop, rng, pencil);
    // Ameias contínuas da muralha em y = topY
    for (let i = 0; i < 5; i++) {
      sketchRect(ctx, bx + i * (wWide / 5) + 2, topY, (wWide / 5) * 0.58, merlonH, rng, dark);
    }
    // Fiadas de blocos de pedra esboçadas a lápis
    const rows = Math.max(4, Math.floor((baseY - wallTop) / 22));
    for (let r = 1; r < rows; r++) {
      const y = wallTop + (r * (baseY - wallTop)) / rows;
      sketchLine(ctx, bx + 2, y, bx + wWide - 2, y, rng, fine);
      const off = (r % 2) * 14;
      for (let sx = bx + 18 + off; sx < bx + wWide - 10; sx += 28) {
        sketchLine(ctx, sx, y - (baseY - wallTop) / rows, sx, y, rng, fine);
      }
    }
    return { aimX: bx, rightX: bx + wWide };
  }

  if (typeId === 'water_tower') {
    const tankH = Math.min(46, h * 0.32);
    const tankTop = topY;
    const tankBot = topY + tankH;
    // Reservatório / cabine superior em y = topY
    sketchRect(ctx, bx + 4, tankTop, bw - 8, tankH, rng, pencil);
    sketchLine(ctx, bx, tankTop, bx + bw, tankTop, rng, dark);
    // Pilares + contraventamento em X até baseY
    const lx = bx + 12;
    const rx = bx + bw - 12;
    sketchLine(ctx, lx, tankBot, lx - 6, baseY, rng, dark);
    sketchLine(ctx, rx, tankBot, rx + 6, baseY, rng, dark);
    const segs = 3;
    for (let s = 0; s < segs; s++) {
      const y1 = tankBot + (s * (baseY - tankBot)) / segs;
      const y2 = tankBot + ((s + 1) * (baseY - tankBot)) / segs;
      const xl1 = lx - (s / segs) * 6;
      const xr1 = rx + (s / segs) * 6;
      const xl2 = lx - ((s + 1) / segs) * 6;
      const xr2 = rx + ((s + 1) / segs) * 6;
      sketchLine(ctx, xl1, y1, xr2, y2, rng, fine);
      sketchLine(ctx, xr1, y1, xl2, y2, rng, fine);
      sketchLine(ctx, xl2, y2, xr2, y2, rng, fine);
    }
    return { aimX: bx + 4, rightX: bx + bw - 4 };
  }

  // Padrão: Edifício Residencial (fiel ao croqui original)
  sketchRect(ctx, bx, topY, bw, h, rng, pencil);
  sketchLine(ctx, bx - 3, topY - 3, bx + bw + 3, topY - 3, rng, dark);
  const doorW = Math.min(24, bw * 0.28);
  const doorH = Math.min(28, h * 0.24);
  sketchRect(ctx, bx + (bw - doorW) / 2, baseY - doorH, doorW, doorH, rng, fine);
  const availH = h - doorH - 18;
  const rows = Math.max(2, Math.min(5, Math.floor(availH / 28)));
  const rowStep = availH / rows;
  const winW = Math.min(20, bw * 0.22);
  const winH = Math.min(18, rowStep * 0.55);
  for (let r = 0; r < rows; r++) {
    const wy = topY + 12 + r * rowStep;
    sketchRect(ctx, bx + bw * 0.16, wy, winW, winH, rng, fine);
    sketchRect(ctx, bx + bw * 0.6, wy, winW, winH, rng, fine);
  }
  return { aimX: bx, rightX: bx + bw };
}
