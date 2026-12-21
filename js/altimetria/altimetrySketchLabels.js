import * as THREE from 'three';

/**
 * AltimetrySketchLabels — Projeção 3D -> 2D das etiquetas manuscritas e faixa HUD
 * do Modo Croqui 3D na Fase 02 (Altimetria & Mira Falante), reutilizando `css/sketchMode3d.css`
 * e sempre sem revelar o gabarito das leituras/cotas.
 */

const fmtNum = (v, dec = 2) => Number(v).toFixed(dec).replace('.', ',');

const TAG_DEFS = [
  { key: 'hi',        cls: 'is-amber' },
  { key: 'Z',         cls: 'is-blue' },
  { key: 'alpha',     cls: 'is-green' },
  { key: 'FS',        cls: 'is-blue' },
  { key: 'FM',        cls: 'is-red' },
  { key: 'FI',        cls: 'is-amber' },
  { key: 'DH',        cls: 'is-red' },
  { key: 'dh',        cls: 'is-red' },
  { key: 'cotaB',     cls: 'is-total' },
  { key: 'offTarget', cls: 'is-warn' },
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
    <span class="sk3d-hud-keys">WASD Voar · Espaço/Shift Subir/Descer · Arrastar Girar · Scroll Zoom</span>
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

  function update({ anchors, camera, width, height, equipment = 'theodolite', aim = {}, measuredHi = null, opacity = 1 }) {
    if (!anchors || !camera || opacity <= 0.05) {
      layer.style.opacity = '0';
      return;
    }
    layer.style.opacity = String(Math.min(1, opacity));

    const hasAimed = Boolean(aim.hasAimed) && Number.isFinite(aim.z);
    if (hudKeys) {
      hudKeys.textContent = hasAimed
        ? 'WASD Voar · Espaço/Shift Subir/Descer · Arrastar Girar · Scroll Zoom'
        : 'Abra a ocular [E] para traçar a visada · WASD Voar · Arrastar Girar';
    }
    if (!hasAimed) {
      Object.values(tags).forEach((el) => { el.hidden = true; });
      return;
    }

    const isLevel = equipment === 'level';
    const alphaVal = 90 - aim.z;
    const hasHi = Number.isFinite(measuredHi);

    const texts = {
      hi:        hasHi ? `hᵢ = ${fmtNum(measuredHi, 2)} m` : 'hᵢ = ?',
      Z:         isLevel ? 'Z = 90° (Plano Horizontal)' : `Z = ${fmtNum(aim.z, 2)}°`,
      alpha:     `α = ${alphaVal < 0 ? '−' : ''}${fmtNum(Math.abs(alphaVal), 2)}°`,
      FS:        'FS',
      FM:        isLevel ? 'FM (Ré/Vante)' : 'FM',
      FI:        'FI',
      DH:        'D_H = ?',
      dh:        'Δh = ?',
      cotaB:     'Cota B = ?',
      offTarget: '⚠️ Visada fora da mira/alvo',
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
