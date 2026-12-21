import * as THREE from 'three';

/**
 * AltimetrySketchLabels — Projeção 3D -> 2D das etiquetas manuscritas com anticolisão 2D,
 * cartão compacto agrupado para a Mira (K = 100), notação limpa (`D<sub>H</sub>`) e zero spoilers.
 */

const fmtNum = (v, dec = 2) => Number(v).toFixed(dec).replace('.', ',');

const TAG_DEFS = [
  { key: 'rn',        cls: 'is-green' },
  { key: 'hi',        cls: 'is-amber' },
  { key: 'Z',         cls: 'is-blue' },
  { key: 'Z1',        cls: 'is-green' },
  { key: 'Z2',        cls: 'is-amber' },
  { key: 'miraCard',  cls: 'sk3d-mira-card' },
  { key: 'DH',        cls: 'is-green' },
  { key: 'cotaFarol', cls: 'is-total' },
  { key: 'H',         cls: 'is-total' },
  { key: 're',        cls: 'is-green' },
  { key: 'vante',     cls: 'is-amber' },
  { key: 'dh',        cls: 'is-red' },
  { key: 'cotaB',     cls: 'is-total' },
];

export function createAltimetrySketchLabels({ container, onRequestExit }) {
  const layer = document.createElement('div');
  layer.className = 'sk3d-labels-layer';
  layer.hidden = true;

  const tags = {};
  for (const def of TAG_DEFS) {
    const el = document.createElement('div');
    el.className = `sk3d-tag ${def.cls}`;
    el.hidden = true;
    layer.appendChild(el);
    tags[def.key] = el;
  }

  const hud = document.createElement('div');
  hud.className = 'sk3d-hud-bar';
  hud.hidden = true;
  hud.innerHTML = `
    <span class="sk3d-hud-title">✏️ MODO CROQUI 3D</span>
    <span class="sk3d-hud-keys">WASD Voar · Espaço/Shift Subir/Descer · Mouse Girar · Scroll Zoom</span>
    <button type="button" class="sk3d-exit-btn" id="btn-alt-sk3d-exit"><kbd>B</kbd> Voltar ao Campo</button>
  `;
  const hudKeys = hud.querySelector('.sk3d-hud-keys');
  hud.querySelector('#btn-alt-sk3d-exit').addEventListener('click', () => onRequestExit?.());

  container.appendChild(layer);
  container.appendChild(hud);

  const proj = new THREE.Vector3();

  function setVisible(visible) {
    layer.hidden = !visible;
    hud.hidden = !visible;
    if (!visible) Object.values(tags).forEach((el) => { el.hidden = true; });
  }

  function separateOverlaps(placed) {
    for (let iter = 0; iter < 3; iter++) {
      for (let i = 0; i < placed.length; i++) {
        for (let j = i + 1; j < placed.length; j++) {
          const a = placed[i], b = placed[j];
          const ox = (a.w + b.w) * 0.5 + 8 - Math.abs(a.x - b.x);
          const oy = (a.h + b.h) * 0.5 + 6 - Math.abs(a.y - b.y);
          if (ox > 0 && oy > 0) {
            if (oy <= ox) {
              const push = oy * 0.52;
              if (a.y <= b.y) { a.y -= push; b.y += push; }
              else { a.y += push; b.y -= push; }
            } else {
              const push = ox * 0.52;
              if (a.x <= b.x) { a.x -= push; b.x += push; }
              else { a.x += push; b.x -= push; }
            }
          }
        }
      }
    }
  }

  function update({ anchors, camera, width, height, equipment = 'theodolite', aim = {}, sightMem = {}, measuredHi = null, rn = null, opacity = 1 }) {
    if (!anchors || !camera || opacity <= 0.05) { layer.style.opacity = '0'; return; }
    layer.style.opacity = String(Math.min(1, opacity));

    const hasAimed = Boolean(aim.hasAimed) && Number.isFinite(aim.z);
    if (hudKeys) {
      hudKeys.textContent = hasAimed
        ? 'WASD Voar · Espaço/Shift Subir/Descer · Mouse Girar · Scroll Zoom'
        : 'Abra a ocular [E] para traçar a visada · WASD Voar · Mouse Girar';
    }
    if (!hasAimed) {
      Object.values(tags).forEach((el) => { el.hidden = true; });
      return;
    }

    const isLevel = equipment === 'level';
    const hasHi = Number.isFinite(measuredHi);
    const z1Val = sightMem.z1 ?? (aim.z < 90 ? aim.z : null);
    const z2Val = sightMem.z2 ?? (aim.z >= 90 ? aim.z : null);

    const htmlMap = {
      rn:        rn ? `RN · Cota = ${fmtNum(rn.cota, 2)} m` : '',
      hi:        hasHi ? `h<sub>i</sub> = ${fmtNum(measuredHi, 2)} m` : 'h<sub>i</sub> = ?',
      Z:         isLevel ? 'Z = 90° (Plano Horizontal)' : `Z = ${fmtNum(aim.z, 2)}°`,
      Z1:        z1Val !== null ? `Z<sub>1</sub> = ${fmtNum(z1Val, 2)}°` : '',
      Z2:        z2Val !== null ? `Z<sub>2</sub> = ${fmtNum(z2Val, 2)}°` : '',
      miraCard:  '<span class="sk3d-mc-title">Mira (K = 100)</span><span class="sk3d-mc-wires">FS · FM · FI</span>',
      DH:        'D<sub>H</sub> = ?',
      cotaFarol: 'Cota = ?',
      H:         'H = ?',
      re:        'Ré (Estaca A)',
      vante:     'Vante (Estaca B)',
      dh:        'Δh = ?',
      cotaB:     'Cota B = ?',
    };

    const placed = [];
    for (const def of TAG_DEFS) {
      const el = tags[def.key];
      const worldPt = anchors[def.key];
      const content = htmlMap[def.key];
      if (!worldPt || !content) { el.hidden = true; continue; }

      proj.copy(worldPt).project(camera);
      if (proj.z > 1 || proj.z < -1) { el.hidden = true; continue; }
      const sx = (proj.x * 0.5 + 0.5) * width;
      const sy = (-proj.y * 0.5 + 0.5) * height;
      if (sx < -50 || sx > width + 50 || sy < -35 || sy > height + 35) { el.hidden = true; continue; }

      el.hidden = false;
      el.innerHTML = content;
      const w = el.offsetWidth || 78, h = el.offsetHeight || 26;
      placed.push({ el, x: sx, y: sy, w, h });
    }

    separateOverlaps(placed);
    for (const p of placed) {
      p.el.style.left = `${Math.max(40, Math.min(width - 40, p.x)).toFixed(1)}px`;
      p.el.style.top = `${Math.max(26, Math.min(height - 62, p.y)).toFixed(1)}px`;
    }
  }

  return { setVisible, update };
}
