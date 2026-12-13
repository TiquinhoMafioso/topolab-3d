import { GRID_SIZE, WORLD_SIZE, TERRAIN_PRESETS } from './terrain.js';

/**
 * Módulo de Exportação do TopoLab 3D:
 * - Exportação de malha 3D sólida (fechada) em formato STL binário
 * - Exportação de Prancha Técnica 2D (Planta Baixa + Cortes AA' / BB' + Balanço) em PNG
 */

function triggerDownload(blob, filename) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.style.display = 'none';
  document.body.appendChild(a);
  a.click();
  setTimeout(() => {
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }, 250);
}

/**
 * Gera um arquivo STL binário da maquete sólida completa (superfície + 4 laterais + base em Z=0)
 * com escala 1 m = 1 mm (maquete de 120×120 mm pronta para impressão 3D).
 * Coordenadas STL seguem convenção CAD/impressão 3D (X: Oeste-Leste, Y: Sul-Norte, Z: Cota).
 */
export function exportTerrainSTL(terrain, filename = 'topolab-3d-terreno.stl') {
  const N = terrain.gridSize || GRID_SIZE;
  const heights = terrain.heights;
  const half = WORLD_SIZE / 2;
  const step = WORLD_SIZE / (N - 1);

  // Coordenada 3D no espaço CAD (Z para cima)
  const pt = (i, j, zVal) => [
    -half + i * step,
    half - j * step, // j=0 (Norte) -> +Y, j=N-1 (Sul) -> -Y
    zVal,
  ];

  const topTriCount = (N - 1) * (N - 1) * 2;
  const wallTriCount = 4 * (N - 1) * 2;
  const baseTriCount = 4 * (N - 1);
  const totalTriangles = topTriCount + wallTriCount + baseTriCount;

  const buffer = new ArrayBuffer(84 + totalTriangles * 50);
  const view = new DataView(buffer);

  // Cabeçalho ASCII de 80 bytes
  const headerStr = 'TopoLab 3D Binary STL - 120x120mm Solid Terrain Model';
  for (let i = 0; i < 80; i++) {
    view.setUint8(i, i < headerStr.length ? headerStr.charCodeAt(i) : 32);
  }
  view.setUint32(80, totalTriangles, true);

  let offset = 84;

  const writeTri = (a, b, c) => {
    const ux = b[0] - a[0];
    const uy = b[1] - a[1];
    const uz = b[2] - a[2];
    const vx = c[0] - a[0];
    const vy = c[1] - a[1];
    const vz = c[2] - a[2];

    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz) || 1;
    nx /= len;
    ny /= len;
    nz /= len;

    view.setFloat32(offset, nx, true); offset += 4;
    view.setFloat32(offset, ny, true); offset += 4;
    view.setFloat32(offset, nz, true); offset += 4;

    view.setFloat32(offset, a[0], true); offset += 4;
    view.setFloat32(offset, a[1], true); offset += 4;
    view.setFloat32(offset, a[2], true); offset += 4;

    view.setFloat32(offset, b[0], true); offset += 4;
    view.setFloat32(offset, b[1], true); offset += 4;
    view.setFloat32(offset, b[2], true); offset += 4;

    view.setFloat32(offset, c[0], true); offset += 4;
    view.setFloat32(offset, c[1], true); offset += 4;
    view.setFloat32(offset, c[2], true); offset += 4;

    view.setUint16(offset, 0, true); offset += 2;
  };

  // 1. Superfície topográfica (normal apontando para +Z)
  for (let j = 0; j < N - 1; j++) {
    for (let i = 0; i < N - 1; i++) {
      const p00 = pt(i, j, heights[j * N + i]);
      const p10 = pt(i + 1, j, heights[j * N + i + 1]);
      const p01 = pt(i, j + 1, heights[(j + 1) * N + i]);
      const p11 = pt(i + 1, j + 1, heights[(j + 1) * N + i + 1]);
      // CCW visto de +Z: (p00, p01, p11) e (p00, p11, p10)
      writeTri(p00, p01, p11);
      writeTri(p00, p11, p10);
    }
  }

  // 2. Paredes laterais do bloco (fechando até Z = 0)
  // Parede Norte (j = 0, normal +Y)
  for (let i = 0; i < N - 1; i++) {
    const t0 = pt(i, 0, heights[i]);
    const t1 = pt(i + 1, 0, heights[i + 1]);
    const b0 = pt(i, 0, 0);
    const b1 = pt(i + 1, 0, 0);
    writeTri(t0, t1, b1);
    writeTri(t0, b1, b0);
  }
  // Parede Sul (j = N-1, normal -Y)
  for (let i = 0; i < N - 1; i++) {
    const t0 = pt(i, N - 1, heights[(N - 1) * N + i]);
    const t1 = pt(i + 1, N - 1, heights[(N - 1) * N + i + 1]);
    const b0 = pt(i, N - 1, 0);
    const b1 = pt(i + 1, N - 1, 0);
    writeTri(t0, b0, b1);
    writeTri(t0, b1, t1);
  }
  // Parede Oeste (i = 0, normal -X)
  for (let j = 0; j < N - 1; j++) {
    const t0 = pt(0, j, heights[j * N]);
    const t1 = pt(0, j + 1, heights[(j + 1) * N]);
    const b0 = pt(0, j, 0);
    const b1 = pt(0, j + 1, 0);
    writeTri(t0, b0, b1);
    writeTri(t0, b1, t1);
  }
  // Parede Leste (i = N-1, normal +X)
  for (let j = 0; j < N - 1; j++) {
    const t0 = pt(N - 1, j, heights[j * N + (N - 1)]);
    const t1 = pt(N - 1, j + 1, heights[(j + 1) * N + (N - 1)]);
    const b0 = pt(N - 1, j, 0);
    const b1 = pt(N - 1, j + 1, 0);
    writeTri(t0, t1, b1);
    writeTri(t0, b1, b0);
  }

  // 3. Base fechada em Z = 0 (normal -Z, leque a partir do centro para manter malha estanque)
  const center = [0, 0, 0];
  for (let i = 0; i < N - 1; i++) {
    writeTri(center, pt(i + 1, 0, 0), pt(i, 0, 0));
    writeTri(center, pt(i, N - 1, 0), pt(i + 1, N - 1, 0));
  }
  for (let j = 0; j < N - 1; j++) {
    writeTri(center, pt(0, j, 0), pt(0, j + 1, 0));
    writeTri(center, pt(N - 1, j + 1, 0), pt(N - 1, j, 0));
  }

  const blob = new Blob([buffer], { type: 'model/stl' });
  triggerDownload(blob, filename);
  return { totalTriangles, bytes: buffer.byteLength };
}

/**
 * Compõe e baixa uma Prancha Técnica 2D em PNG contendo:
 * - Cabeçalho técnico
 * - Planta Baixa Topográfica 2D
 * - Corte Longitudinal A-A' e Corte Transversal B-B'
 * - Carimbo de Métricas de Terraplenagem (Balanço de Terra)
 */
export function exportSheetPNG(
  { terrain, view2d, viewAA, viewBB, state, stats, challengeResult, buildings = [] },
  filename = 'topolab-3d-prancha.png'
) {
  // Garante renderização atualizada (incluindo edificações, apoios e platôs)
  if (view2d) view2d.render();
  if (viewAA) viewAA.render();
  if (viewBB) viewBB.render();

  const W = 1920;
  const H = 1200;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  // Fundo da prancha
  ctx.fillStyle = '#f5f7fa';
  ctx.fillRect(0, 0, W, H);

  // Margem técnica externa
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(28, 28, W - 56, H - 56);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(28, 28, W - 56, H - 56);

  // Cabeçalho da prancha
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 26px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText('TopoLab 3D — Prancha Topográfica & Terraplenagem', 56, 52);

  const presetLabel = TERRAIN_PRESETS[terrain.presetId]?.label || terrain.presetId;
  const nowStr = new Date().toLocaleDateString('pt-BR');
  ctx.fillStyle = '#64748b';
  ctx.font = '500 15px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(
    `Terreno: ${presetLabel}  ·  Área: 120 × 120 m  ·  Curvas: ${state.contourInterval} m / ${state.contourInterval * 5} m  ·  Data: ${nowStr}`,
    56,
    86
  );

  ctx.strokeStyle = '#e2e8f0';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(56, 118);
  ctx.lineTo(W - 56, 118);
  ctx.stroke();

  // Helper para desenhar canvas mantendo proporção (contain) dentro de um card
  const drawCardWithCanvas = (title, subtitle, srcCanvas, x, y, w, h) => {
    ctx.save();
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#dde3ec';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.font = '700 16px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(title, x + 18, y + 14);

    ctx.fillStyle = '#64748b';
    ctx.font = '500 12.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(subtitle, x + 18, y + 36);

    const bodyX = x + 12;
    const bodyY = y + 60;
    const bodyW = w - 24;
    const bodyH = h - 72;

    if (srcCanvas && srcCanvas.width > 0 && srcCanvas.height > 0) {
      const scale = Math.min(bodyW / srcCanvas.width, bodyH / srcCanvas.height);
      const dw = srcCanvas.width * scale;
      const dh = srcCanvas.height * scale;
      const dx = bodyX + (bodyW - dw) / 2;
      const dy = bodyY + (bodyH - dh) / 2;
      ctx.drawImage(srcCanvas, dx, dy, dw, dh);
    }
    ctx.restore();
  };

  // Planta Baixa à esquerda
  drawCardWithCanvas(
    '1 | PLANTA BAIXA TOPOGRÁFICA',
    'Curvas de nível e isolinhas de elevação (Marching Squares)',
    view2d.canvas,
    56,
    138,
    880,
    860
  );

  // Corte A-A' à direita superior
  const yAA = (state.posAA * WORLD_SIZE).toFixed(1);
  drawCardWithCanvas(
    `2 | CORTE LONGITUDINAL A-A' (Oeste-Leste · Y = ${yAA} m)`,
    'Perfil do terreno natural (tracejado) vs. terreno editado (sólido)',
    viewAA.canvas,
    956,
    138,
    908,
    420
  );

  // Corte B-B' à direita inferior
  const xBB = (state.posBB * WORLD_SIZE).toFixed(1);
  drawCardWithCanvas(
    `3 | CORTE TRANSVERSAL B-B' (Sul-Norte · X = ${xBB} m)`,
    'Perfil transversal e interferências de corte (-) e aterro (+)',
    viewBB.canvas,
    956,
    578,
    908,
    420
  );

  // Carimbo inferior de Métricas de Terraplenagem
  const stampY = 1018;
  const stampH = 128;
  ctx.fillStyle = '#f8fafc';
  ctx.strokeStyle = '#dde3ec';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.roundRect(56, stampY, W - 112, stampH, 10);
  ctx.fill();
  ctx.stroke();

  const cut = Math.round(stats.cutVol);
  const fill = Math.round(stats.fillVol);
  const net = Math.round(stats.netVol);
  const netLabel =
    stats.totalVol < 1
      ? 'Terreno Natural'
      : Math.abs(net) <= 25
        ? 'Equilíbrio Ideal'
        : net > 0
          ? 'Excesso de Terra'
          : 'Déficit de Terra';

  const metrics = [
    { label: 'VOLUME DE CORTE', value: `${cut.toLocaleString('pt-BR')} m³`, color: '#dc2626' },
    { label: 'VOLUME DE ATERRO', value: `${fill.toLocaleString('pt-BR')} m³`, color: '#2563eb' },
    { label: 'BALANÇO LÍQUIDO', value: `${net > 0 ? '+' : ''}${net.toLocaleString('pt-BR')} m³ (${netLabel})`, color: '#0f172a' },
    { label: 'COTAS (MÍN / MÁX)', value: `${stats.minH.toFixed(1)} m  /  ${stats.maxH.toFixed(1)} m`, color: '#334155' },
  ];

  const colW = (W - 152) / metrics.length;
  metrics.forEach((m, idx) => {
    const mx = 80 + idx * colW;
    ctx.fillStyle = '#64748b';
    ctx.font = '700 11.5px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'top';
    ctx.fillText(m.label, mx, stampY + 24);

    ctx.fillStyle = m.color;
    ctx.font = '700 22px "Inter", "Segoe UI", system-ui, sans-serif';
    ctx.fillText(m.value, mx, stampY + 46);
  });

  // Nota de modo/desafio + edificações no rodapé do carimbo
  const baseNote =
    challengeResult && challengeResult.mode !== 'free'
      ? `${challengeResult.title} — ${challengeResult.passed ? 'CONCLUÍDO' : 'EM ANDAMENTO'}: ${challengeResult.summary}`
      : 'Modo Prática Livre — Gerado pelo Laboratório Didático TopoLab 3D';
  const bldNote =
    buildings.length > 0
      ? `  ·  Edificações (${buildings.length}): ${buildings.map((b) => `${b.name} (N.P. +${b.z.toFixed(1)}m)`).join(', ')}`
      : '';
  ctx.fillStyle = '#475569';
  ctx.font = '500 13px "Inter", "Segoe UI", system-ui, sans-serif';
  ctx.fillText(baseNote + bldNote, 80, stampY + 92);

  canvas.toBlob((blob) => {
    if (blob) {
      triggerDownload(blob, filename);
    }
  }, 'image/png');

  return { width: W, height: H };
}
