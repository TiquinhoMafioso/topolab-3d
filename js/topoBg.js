/**
 * TopoBg — Fundo cartográfico procedural com curvas de nível reais (Marching Squares)
 * para o Menu Principal (`index.html`), sem cruzamentos, com hierarquia de curvas
 * mestras/intermediárias em verde-ardósia e cotas discretas nas bordas.
 */

const BG_COLOR = '#F3F2ED';
const INTER_STROKE = 'rgba(47, 77, 71, 0.11)';
const MASTER_STROKE = 'rgba(47, 77, 71, 0.22)';
const LABEL_COLOR = 'rgba(47, 77, 71, 0.34)';

// Tabela Marching Squares (bits: v0=8 TL, v1=4 TR, v2=2 BR, v3=1 BL; arestas: 0=T, 1=R, 2=B, 3=L)
const MS_TABLE = {
  1: [[3, 2]], 2: [[1, 2]], 3: [[3, 1]], 4: [[0, 1]],
  5: [[0, 3], [1, 2]], 6: [[0, 2]], 7: [[0, 3]], 8: [[0, 3]],
  9: [[0, 2]], 10: [[0, 1], [3, 2]], 11: [[0, 1]], 12: [[3, 1]],
  13: [[1, 2]], 14: [[3, 2]],
};

/** Campo determinístico de elevação z(nx, ny) com morros nas bordas e centro suave. */
function sampleElevation(nx, ny) {
  const gauss = (cx, cy, h, sx, sy) => {
    const dx = (nx - cx) / sx;
    const dy = (ny - cy) / sy;
    return h * Math.exp(-(dx * dx + dy * dy));
  };
  let z = 702;
  z += gauss(0.91, 0.14, 24.5, 0.24, 0.27); // Morro NE
  z += gauss(0.08, 0.86, 23.0, 0.25, 0.25); // Morro SW
  z += gauss(0.07, 0.16, 15.5, 0.22, 0.24); // Colina NW
  z += gauss(0.94, 0.82, 16.5, 0.21, 0.24); // Ombro SE
  z += gauss(0.50, 0.48, -6.5, 0.30, 0.26); // Vale suave central
  // Ondulação geológica orgânica de baixa frequência (seed fixa)
  z += 1.65 * Math.sin(nx * 5.4 + 0.7) * Math.cos(ny * 4.6 - 0.5);
  z += 0.95 * Math.sin((nx * 3.1 - ny * 4.2) * 1.4 + 1.1);
  return z;
}

function edgePoint(edge, i, j, dx, dy, v0, v1, v2, v3, level) {
  const lerp = (a, b) => (Math.abs(b - a) < 1e-6 ? 0.5 : (level - a) / (b - a));
  if (edge === 0) return [(i + lerp(v0, v1)) * dx, j * dy];
  if (edge === 1) return [(i + 1) * dx, (j + lerp(v1, v2)) * dy];
  if (edge === 2) return [(i + lerp(v3, v2)) * dx, (j + 1) * dy];
  return [i * dx, (j + lerp(v0, v3)) * dy];
}

function chainSegments(segments) {
  const keyOf = (p) => `${Math.round(p[0] * 2)},${Math.round(p[1] * 2)}`;
  const adj = new Map();
  segments.forEach((seg, idx) => {
    const kA = keyOf(seg[0]), kB = keyOf(seg[1]);
    if (!adj.has(kA)) adj.set(kA, []);
    if (!adj.has(kB)) adj.set(kB, []);
    adj.get(kA).push({ idx, end: 0 });
    adj.get(kB).push({ idx, end: 1 });
  });

  const used = new Uint8Array(segments.length);
  const chains = [];

  for (let s = 0; s < segments.length; s++) {
    if (used[s]) continue;
    used[s] = 1;
    const line = [segments[s][0], segments[s][1]];

    const extend = (atEnd) => {
      for (let guard = 0; guard < 1200; guard++) {
        const tip = atEnd ? line[line.length - 1] : line[0];
        const links = adj.get(keyOf(tip));
        if (!links) break;
        const next = links.find((l) => !used[l.idx]);
        if (!next) break;
        used[next.idx] = 1;
        const pt = segments[next.idx][next.end === 0 ? 1 : 0];
        if (atEnd) line.push(pt);
        else line.unshift(pt);
      }
    };
    extend(true);
    extend(false);
    chains.push(line);
  }
  return chains;
}

function smoothChain(pts) {
  if (pts.length < 3) return pts;
  const out = [pts[0]];
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1];
    out.push([x0 * 0.75 + x1 * 0.25, y0 * 0.75 + y1 * 0.25]);
    out.push([x0 * 0.25 + x1 * 0.75, y0 * 0.25 + y1 * 0.75]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

function renderContours(canvas) {
  const W = window.innerWidth;
  const H = window.innerHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);

  canvas.width = Math.round(W * dpr);
  canvas.height = Math.round(H * dpr);
  canvas.style.width = `${W}px`;
  canvas.style.height = `${H}px`;

  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.fillStyle = BG_COLOR;
  ctx.fillRect(0, 0, W, H);

  const cols = Math.max(64, Math.min(112, Math.round(W / 14)));
  const rows = Math.max(44, Math.min(76, Math.round(H / 14)));
  const dx = W / cols;
  const dy = H / rows;

  const grid = new Float32Array((cols + 1) * (rows + 1));
  for (let j = 0; j <= rows; j++) {
    const ny = j / rows;
    for (let i = 0; i <= cols; i++) {
      grid[j * (cols + 1) + i] = sampleElevation(i / cols, ny);
    }
  }

  // 16 níveis equidistantes (intervalo 1,25 m; mestras múltiplas de 5 m: 700, 705, 710, 715, 720, 725)
  const baseLevel = 697.5;
  const step = 1.25;
  const totalLevels = 24;
  const labelsToDraw = [];
  const usedLabelSpots = [];

  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  for (let k = 0; k < totalLevels; k++) {
    const level = baseLevel + k * step;
    const isMaster = Math.abs(level % 5) < 0.01;
    const segments = [];

    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < cols; i++) {
        const idx = j * (cols + 1) + i;
        const v0 = grid[idx];
        const v1 = grid[idx + 1];
        const v2 = grid[idx + cols + 2];
        const v3 = grid[idx + cols + 1];
        const mask = (v0 >= level ? 8 : 0) | (v1 >= level ? 4 : 0) | (v2 >= level ? 2 : 0) | (v3 >= level ? 1 : 0);
        const pairs = MS_TABLE[mask];
        if (!pairs) continue;
        for (const [eA, eB] of pairs) {
          segments.push([
            edgePoint(eA, i, j, dx, dy, v0, v1, v2, v3, level),
            edgePoint(eB, i, j, dx, dy, v0, v1, v2, v3, level),
          ]);
        }
      }
    }
    if (segments.length === 0) continue;

    const chains = chainSegments(segments);
    ctx.strokeStyle = isMaster ? MASTER_STROKE : INTER_STROKE;
    ctx.lineWidth = isMaster ? 1.6 : 1;
    ctx.beginPath();

    for (const raw of chains) {
      const pts = smoothChain(raw);
      ctx.moveTo(pts[0][0], pts[0][1]);
      for (let p = 1; p < pts.length; p++) ctx.lineTo(pts[p][0], pts[p][1]);

      // Seleciona ponto discreto nas bordas/cantos para cota de elevação em curvas mestras
      if (isMaster && pts.length > 22) {
        const mid = Math.floor(pts.length * 0.45);
        const [lx, ly] = pts[mid];
        const nx = lx / W, ny = ly / H;
        const inMarginZone = nx < 0.19 || nx > 0.81 || ny < 0.13 || ny > 0.88;
        const farEnough = usedLabelSpots.every(([ux, uy]) => Math.hypot(lx - ux, ly - uy) > 105);
        if (inMarginZone && farEnough && lx > 28 && lx < W - 28 && ly > 24 && ly < H - 24) {
          const [px, py] = pts[Math.max(0, mid - 3)];
          const [qx, qy] = pts[Math.min(pts.length - 1, mid + 3)];
          let ang = Math.atan2(qy - py, qx - px);
          if (ang > Math.PI / 2) ang -= Math.PI;
          if (ang < -Math.PI / 2) ang += Math.PI;
          usedLabelSpots.push([lx, ly]);
          labelsToDraw.push({ x: lx, y: ly, ang, text: String(Math.round(level)) });
        }
      }
    }
    ctx.stroke();
  }

  // Cotas de elevação discretas com recorte da cor do papel atrás do número
  ctx.font = '600 10px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const lbl of labelsToDraw) {
    ctx.save();
    ctx.translate(lbl.x, lbl.y);
    ctx.rotate(lbl.ang);
    const tw = ctx.measureText(lbl.text).width + 8;
    ctx.fillStyle = BG_COLOR;
    ctx.fillRect(-tw / 2, -6, tw, 12);
    ctx.fillStyle = LABEL_COLOR;
    ctx.fillText(lbl.text, 0, 0.5);
    ctx.restore();
  }
}

export function initTopoBackground(canvasId = 'hub-topo-bg') {
  const canvas = document.getElementById(canvasId);
  if (!canvas) return;
  renderContours(canvas);
  let timer = null;
  window.addEventListener('resize', () => {
    clearTimeout(timer);
    timer = setTimeout(() => renderContours(canvas), 160);
  });
}
