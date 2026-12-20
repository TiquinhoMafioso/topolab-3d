import * as THREE from 'three';

/**
 * SketchModeLabels — Projeção 3D -> 2D das etiquetas manuscritas e faixa HUD
 * do Modo Croqui 3D ("Raio-X Didático") na Fase 01, sempre sem revelar o gabarito.
 */

const fmtNum = (v, dec = 2) => Number(v).toFixed(dec).replace('.', ',');

// Uma única etiqueta de D (na linha horizontal) e posições separadas para Δh e H
const TAG_DEFS = [
  { key: 'D_horiz', cls: 'is-red' },
  { key: 'hi',      cls: 'is-amber' },
  { key: 'Z1',      cls: 'is-blue' },
  { key: 'alpha',   cls: 'is-green' },
  { key: 'dh',        cls: 'is-red' },
  { key: 'H',         cls: 'is-total' },
  { key: 'offTarget', cls: 'is-warn' },
];

export function createSketchModeLabels({ container, onRequestExit }) {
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
    <span class="sk3d-hud-keys">WASD Voar · Espaço/Shift Subir/Descer · Arrastar Girar · Scroll Zoom</span>
    <button type="button" class="sk3d-exit-btn" id="btn-sk3d-exit"><kbd>B</kbd> Voltar ao Campo</button>
  `;
  const hudKeys = hud.querySelector('.sk3d-hud-keys');
  hud.querySelector('#btn-sk3d-exit').addEventListener('click', () => onRequestExit?.());

  container.appendChild(layer);
  container.appendChild(hud);

  const proj = new THREE.Vector3();

  function setVisible(visible) {
    layer.hidden = !visible;
    hud.hidden = !visible;
    if (!visible) Object.values(tags).forEach((el) => { el.hidden = true; });
  }

  function update({ anchors, camera, width, height, measured = {}, aim = {}, opacity = 1 }) {
    if (!anchors || !camera || opacity <= 0.05) {
      layer.style.opacity = '0';
      return;
    }
    layer.style.opacity = String(Math.min(1, opacity));

    const hasD = Number.isFinite(measured.D);
    const hasHi = Number.isFinite(measured.hi);
    const hasZ1 = Boolean(aim.hasAimed) && Number.isFinite(aim.z);
    if (hudKeys) {
      hudKeys.textContent = hasZ1
        ? 'WASD Voar · Espaço/Shift Subir/Descer · Arrastar Girar · Scroll Zoom'
        : 'Abra a ocular [E] para traçar o triângulo da visada · WASD Voar · Arrastar Girar';
    }
    if (!hasZ1) {
      Object.values(tags).forEach((el) => { el.hidden = true; });
      return;
    }
    const alphaVal = 90 - aim.z;

    const texts = {
      D_horiz:   hasD ? `D = ${fmtNum(measured.D, 2)} m` : 'D = ?',
      hi:        hasHi ? `hᵢ = ${fmtNum(measured.hi, 2)} m` : 'hᵢ = ?',
      Z1:        hasZ1 ? `Z₁ = ${fmtNum(aim.z, 2)}°` : 'Z₁ = ?',
      alpha:     hasZ1 ? `α = ${alphaVal < 0 ? '−' : ''}${fmtNum(Math.abs(alphaVal), 2)}°` : 'α = 90° − Z₁',
      dh:        'Δh = ?',
      H:         'H = ?',
      offTarget: '⚠️ Luneta fora do prédio alvo',
    };

    for (const def of TAG_DEFS) {
      const el = tags[def.key];
      const worldPt = anchors[def.key];
      if (!worldPt) { el.hidden = true; continue; }

      proj.copy(worldPt).project(camera);
      if (proj.z > 1 || proj.z < -1) { el.hidden = true; continue; }
      const sx = (proj.x * 0.5 + 0.5) * width;
      const sy = (-proj.y * 0.5 + 0.5) * height;
      if (sx < -40 || sx > width + 40 || sy < -30 || sy > height + 30) {
        el.hidden = true;
        continue;
      }
      el.hidden = false;
      el.textContent = texts[def.key];
      el.style.left = `${sx.toFixed(1)}px`;
      el.style.top = `${sy.toFixed(1)}px`;
    }
  }

  return { setVisible, update };
}
