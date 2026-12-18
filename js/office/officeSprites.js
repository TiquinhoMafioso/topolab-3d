import * as THREE from 'three';

/**
 * OfficeSprites — Gerador procedural de texturas e sprites 2D pixel-art (NearestFilter)
 * para o Hub 3D do Escritório (madeira da mesa, piso, monitores, placa personalizada,
 * plantas, colegas trabalhando e pedestres/carros passando na rua).
 */

function makePixelTex(w, h, drawFn, rx = 1, ry = 1) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (rx !== 1 || ry !== 1) {
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(rx, ry);
  }
  return tex;
}

function addOutline(ctx, w, h) {
  const img = ctx.getImageData(0, 0, w, h);
  const src = new Uint8ClampedArray(img.data);
  const d = img.data;
  const at = (x, y) => (y * w + x) * 4;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = at(x, y);
      if (src[i + 3] > 0) continue;
      if (
        (x > 0 && src[at(x - 1, y) + 3] > 0) || (x < w - 1 && src[at(x + 1, y) + 3] > 0) ||
        (y > 0 && src[at(x, y - 1) + 3] > 0) || (y < h - 1 && src[at(x, y + 1) + 3] > 0)
      ) {
        d[i] = 24; d[i + 1] = 32; d[i + 2] = 48; d[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

export function createWoodDeskTex() {
  return makePixelTex(32, 32, (ctx) => {
    ctx.fillStyle = '#9c6638'; ctx.fillRect(0, 0, 32, 32);
    for (let y = 0; y < 32; y += 8) {
      ctx.fillStyle = y % 16 === 0 ? '#a87040' : '#945f33';
      ctx.fillRect(0, y, 32, 7);
      ctx.fillStyle = '#7c4c26';
      ctx.fillRect(0, y + 7, 32, 1);
      ctx.fillStyle = '#b97f4c';
      ctx.fillRect((y * 3) % 24, y + 2, 10, 1);
      ctx.fillRect((y * 5 + 7) % 22, y + 5, 7, 1);
    }
  }, 4, 2);
}

export function createOfficeFloorTex() {
  return makePixelTex(32, 32, (ctx) => {
    ctx.fillStyle = '#cbd5e1'; ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = '#d7e0ea'; ctx.fillRect(1, 1, 14, 14); ctx.fillRect(17, 17, 14, 14);
    ctx.fillStyle = '#cfd9e5'; ctx.fillRect(17, 1, 14, 14); ctx.fillRect(1, 17, 14, 14);
    ctx.fillStyle = '#b4c2d2';
    ctx.fillRect(0, 15, 32, 1); ctx.fillRect(0, 31, 32, 1);
    ctx.fillRect(15, 0, 1, 32); ctx.fillRect(31, 0, 1, 32);
  }, 6, 5);
}

export function createPaperTex() {
  return makePixelTex(24, 32, (ctx) => {
    ctx.fillStyle = '#faf6ee'; ctx.fillRect(0, 0, 24, 32);
    ctx.fillStyle = '#2563eb'; ctx.fillRect(3, 3, 18, 3);
    ctx.fillStyle = '#94a3b8';
    for (let y = 9; y <= 17; y += 3) ctx.fillRect(3, y, 16 - (y % 4), 1);
    // Mini curva de nível desenhada na planta
    ctx.fillStyle = '#d97706';
    ctx.fillRect(5, 21, 12, 1); ctx.fillRect(4, 22, 1, 5); ctx.fillRect(17, 22, 1, 5); ctx.fillRect(5, 27, 12, 1);
    ctx.fillStyle = '#059669';
    ctx.fillRect(7, 23, 8, 1); ctx.fillRect(7, 25, 8, 1);
  });
}

export function createMonitorTex(accent = '#38bdf8') {
  return makePixelTex(32, 24, (ctx) => {
    ctx.fillStyle = '#0f172a'; ctx.fillRect(0, 0, 32, 24);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(1, 1, 30, 3);
    ctx.fillStyle = accent; ctx.fillRect(3, 7, 15, 1); ctx.fillRect(3, 10, 22, 1);
    ctx.fillStyle = '#34d399'; ctx.fillRect(5, 14, 18, 1); ctx.fillRect(7, 17, 14, 1);
    ctx.fillStyle = '#fbbf24'; ctx.fillRect(22, 6, 7, 7);
  });
}

export function createNameplateTex(officeName = 'Meu Escritório') {
  const c = document.createElement('canvas');
  c.width = 192;
  c.height = 40;
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  updateNameplateTex(tex, officeName);
  return tex;
}

export function updateNameplateTex(tex, officeName) {
  const c = tex.image;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#3b2414'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.fillStyle = '#d4a33b'; ctx.fillRect(2, 2, c.width - 4, c.height - 4);
  ctx.fillStyle = '#1e293b'; ctx.fillRect(5, 5, c.width - 10, c.height - 10);
  ctx.fillStyle = '#fef3c7';
  ctx.font = '700 13px "Inter", "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = String(officeName || 'Meu Escritório').slice(0, 22);
  ctx.fillText(label, c.width / 2, c.height / 2 + 1);
  tex.needsUpdate = true;
}

export function createPlantTex() {
  return makePixelTex(24, 32, (ctx) => {
    // Vaso terracota
    ctx.fillStyle = '#b45309'; ctx.fillRect(7, 22, 10, 8);
    ctx.fillStyle = '#d97706'; ctx.fillRect(6, 20, 12, 3);
    ctx.fillStyle = '#78350f'; ctx.fillRect(8, 23, 2, 7);
    // Folhagem pixel art
    ctx.fillStyle = '#166534'; ctx.fillRect(6, 11, 12, 9);
    ctx.fillStyle = '#22c55e'; ctx.fillRect(4, 13, 6, 5); ctx.fillRect(14, 12, 6, 5);
    ctx.fillStyle = '#15803d'; ctx.fillRect(8, 6, 8, 8);
    ctx.fillStyle = '#4ade80'; ctx.fillRect(9, 7, 4, 3); ctx.fillRect(5, 13, 3, 2);
    addOutline(ctx, 24, 32);
  });
}

export function createCoworkerFrames(shirtHex, hairHex, skinHex = '#f1c29b') {
  const build = (frame) => makePixelTex(24, 32, (ctx) => {
    const bob = frame === 1 ? 1 : 0;
    // Cabeça + cabelo (visto de 3/4 costas trabalhando no PC)
    ctx.fillStyle = hairHex; ctx.fillRect(8, 5 + bob, 8, 6);
    ctx.fillStyle = skinHex; ctx.fillRect(9, 10 + bob, 6, 3);
    // Tronco / camisa
    ctx.fillStyle = shirtHex; ctx.fillRect(6, 13 + bob, 12, 10);
    // Braços digitando (alternam entre frame 0 e 1)
    ctx.fillStyle = shirtHex;
    ctx.fillRect(4, 14 + bob + (frame === 0 ? 0 : 1), 2, 6);
    ctx.fillRect(18, 14 + bob + (frame === 1 ? 0 : 1), 2, 6);
    ctx.fillStyle = skinHex;
    ctx.fillRect(4, 20 + (frame === 0 ? 0 : 1), 2, 2);
    ctx.fillRect(18, 20 + (frame === 1 ? 0 : 1), 2, 2);
    // Encosto da cadeira de escritório
    ctx.fillStyle = '#334155'; ctx.fillRect(7, 22, 10, 7);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(11, 29, 2, 2);
    addOutline(ctx, 24, 32);
  });
  return [build(0), build(1)];
}

export function createPedestrianTex(coatHex, hairHex) {
  return makePixelTex(16, 24, (ctx) => {
    ctx.fillStyle = hairHex; ctx.fillRect(5, 2, 6, 3);
    ctx.fillStyle = '#f1c29b'; ctx.fillRect(6, 5, 5, 4);
    ctx.fillStyle = coatHex; ctx.fillRect(5, 9, 6, 7);
    ctx.fillStyle = '#1e293b'; ctx.fillRect(5, 16, 2, 6); ctx.fillRect(9, 16, 2, 6);
    addOutline(ctx, 16, 24);
  });
}

export function createCarTex(bodyHex) {
  return makePixelTex(44, 20, (ctx) => {
    // Carroceria pixel art voltada para a direita (+X)
    ctx.fillStyle = bodyHex;
    ctx.fillRect(3, 9, 38, 7);
    ctx.fillRect(10, 4, 20, 6);
    // Vidros
    ctx.fillStyle = '#bae6fd';
    ctx.fillRect(12, 5, 7, 4);
    ctx.fillRect(21, 5, 7, 4);
    // Farol e lanterna
    ctx.fillStyle = '#fef08a'; ctx.fillRect(39, 10, 2, 3);
    ctx.fillStyle = '#ef4444'; ctx.fillRect(3, 10, 2, 3);
    // Rodas
    ctx.fillStyle = '#0f172a'; ctx.fillRect(8, 14, 6, 5); ctx.fillRect(29, 14, 6, 5);
    ctx.fillStyle = '#94a3b8'; ctx.fillRect(10, 16, 2, 2); ctx.fillRect(31, 16, 2, 2);
    addOutline(ctx, 44, 20);
  });
}
