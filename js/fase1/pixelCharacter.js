import * as THREE from 'three';

/**
 * PixelCharacter — Gerador/carregador de spritesheet pixel art (24×32 px/quadro, 4×3)
 * para o personagem topógrafo em estilo HD-2D / Dave the Diver.
 *
 * Layout da grade (96×96 px):
 * - Linha 0: Frente (olhando para a câmera)
 * - Linha 1: Costas (andando para longe)
 * - Linha 2: Perfil Direito (espelhado via repeat.x negativo para Perfil Esquerdo)
 * - Colunas: 0 = Idle, 1 = Passo A, 2 = Neutro, 3 = Passo B
 */

const FRAME_W = 24;
const FRAME_H = 32;
const COLS = 4;
const ROWS = 3;

const BASE_PAL = {
  outline: '#1a2234',
  hatHi: '#fef08a',
  hat: '#facc15',
  hatShade: '#ca8a04',
  hair: '#45281a',
  skin: '#f4c59f',
  skinShade: '#dfa178',
  eye: '#182032',
  vestHi: '#fb923c',
  vest: '#f97316',
  vestShade: '#c2410c',
  stripe: '#ecfccb',
  shirt: '#334155',
  pants: '#1e293b',
  pantsHi: '#334155',
  boot: '#5c3a21',
  bootDark: '#3b2414',
  pack: '#92400e',
  packHi: '#b45309',
  paper: '#f8fafc',
  paperLine: '#94a3b8',
};

const SKIN_OVERRIDES = {
  default: {},
  skin_eng: {
    hatHi: '#ffffff', hat: '#f1f5f9', hatShade: '#cbd5e1',
    vestHi: '#60a5fa', vest: '#2563eb', vestShade: '#1d4ed8',
    stripe: '#e0f2fe', shirt: '#1e293b',
  },
  skin_neon: {
    hatHi: '#ecfccb', hat: '#bef264', hatShade: '#84cc16',
    vestHi: '#4ade80', vest: '#16a34a', vestShade: '#15803d',
    stripe: '#fef08a', shirt: '#0f172a',
  },
};

let PAL = { ...BASE_PAL };

function rect(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
}

function addCrispOutline(tileCanvas) {
  const ctx = tileCanvas.getContext('2d');
  const img = ctx.getImageData(0, 0, FRAME_W, FRAME_H);
  const src = new Uint8ClampedArray(img.data);
  const out = img.data;
  const idx = (x, y) => (y * FRAME_W + x) * 4;

  for (let y = 0; y < FRAME_H; y++) {
    for (let x = 0; x < FRAME_W; x++) {
      const i = idx(x, y);
      if (src[i + 3] > 0) continue;
      const touch =
        (x > 0 && src[idx(x - 1, y) + 3] > 0) ||
        (x < FRAME_W - 1 && src[idx(x + 1, y) + 3] > 0) ||
        (y > 0 && src[idx(x, y - 1) + 3] > 0) ||
        (y < FRAME_H - 1 && src[idx(x, y + 1) + 3] > 0);
      if (touch) {
        out[i] = 26;
        out[i + 1] = 34;
        out[i + 2] = 52;
        out[i + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

function drawFrontFrame(ctx, col) {
  const bob = col === 1 || col === 3 ? -1 : 0;
  const legL = col === 1 ? -1 : col === 3 ? 1 : 0;
  const legR = -legL;
  const armL = col === 1 ? 1 : col === 3 ? -1 : 0;
  const armR = -armL;

  // Capacete amarelo + aba
  rect(ctx, 8, 2 + bob, 8, 2, PAL.hatHi);
  rect(ctx, 7, 4 + bob, 10, 3, PAL.hat);
  rect(ctx, 6, 7 + bob, 12, 1, PAL.hatShade);

  // Rosto e olhos
  rect(ctx, 8, 8 + bob, 8, 5, PAL.skin);
  rect(ctx, 8, 12 + bob, 8, 1, PAL.skinShade);
  rect(ctx, 9, 10 + bob, 2, 2, PAL.eye);
  rect(ctx, 13, 10 + bob, 2, 2, PAL.eye);

  // Braços (mangas + mãos) + prancheta na mão direita
  rect(ctx, 5, 14 + bob + armL, 2, 6, PAL.shirt);
  rect(ctx, 5, 20 + bob + armL, 2, 2, PAL.skin);
  rect(ctx, 17, 14 + bob + armR, 2, 6, PAL.shirt);
  rect(ctx, 17, 20 + bob + armR, 2, 2, PAL.skin);
  rect(ctx, 18, 18 + bob + armR, 3, 4, PAL.packHi);
  rect(ctx, 19, 19 + bob + armR, 2, 2, PAL.paper);

  // Tronco + colete refletivo laranja com faixas claras
  rect(ctx, 7, 13 + bob, 10, 9, PAL.vest);
  rect(ctx, 8, 13 + bob, 2, 9, PAL.vestHi);
  rect(ctx, 11, 13 + bob, 2, 9, PAL.shirt); // abertura central
  rect(ctx, 7, 16 + bob, 4, 1, PAL.stripe);
  rect(ctx, 13, 16 + bob, 4, 1, PAL.stripe);
  rect(ctx, 7, 19 + bob, 10, 1, PAL.stripe);

  // Calça escura e botas
  rect(ctx, 8, 22 + bob, 8, 2, PAL.pants);
  rect(ctx, 8, 24 + legL, 3, 4, PAL.pants);
  rect(ctx, 13, 24 + legR, 3, 4, PAL.pants);
  rect(ctx, 9, 24 + legL, 1, 3, PAL.pantsHi);
  rect(ctx, 14, 24 + legR, 1, 3, PAL.pantsHi);
  rect(ctx, 7, 28 + legL, 4, 3, PAL.boot);
  rect(ctx, 13, 28 + legR, 4, 3, PAL.boot);
  rect(ctx, 7, 30 + legL, 4, 1, PAL.bootDark);
  rect(ctx, 13, 30 + legR, 4, 1, PAL.bootDark);
}

function drawBackFrame(ctx, col) {
  const bob = col === 1 || col === 3 ? -1 : 0;
  const legL = col === 1 ? -1 : col === 3 ? 1 : 0;
  const legR = -legL;
  const armL = col === 1 ? 1 : col === 3 ? -1 : 0;
  const armR = -armL;

  // Capacete visto por trás
  rect(ctx, 8, 2 + bob, 8, 2, PAL.hatHi);
  rect(ctx, 7, 4 + bob, 10, 4, PAL.hat);
  rect(ctx, 7, 7 + bob, 10, 1, PAL.hatShade);
  // Nuca / cabelo
  rect(ctx, 8, 8 + bob, 8, 3, PAL.hair);
  rect(ctx, 9, 11 + bob, 6, 2, PAL.skinShade);

  // Braços
  rect(ctx, 5, 14 + bob + armL, 2, 6, PAL.shirt);
  rect(ctx, 5, 20 + bob + armL, 2, 2, PAL.skin);
  rect(ctx, 17, 14 + bob + armR, 2, 6, PAL.shirt);
  rect(ctx, 17, 20 + bob + armR, 2, 2, PAL.skin);

  // Colete laranja nas costas + faixas refletivas
  rect(ctx, 7, 13 + bob, 10, 9, PAL.vest);
  rect(ctx, 7, 15 + bob, 10, 1, PAL.stripe);
  rect(ctx, 7, 19 + bob, 10, 1, PAL.stripe);

  // Mochila / prancheta topográfica nas costas
  rect(ctx, 9, 14 + bob, 6, 7, PAL.pack);
  rect(ctx, 10, 15 + bob, 4, 3, PAL.packHi);
  rect(ctx, 11, 15 + bob, 3, 4, PAL.paper);
  rect(ctx, 11, 17 + bob, 2, 1, PAL.paperLine);

  // Calça e botas
  rect(ctx, 8, 22 + bob, 8, 2, PAL.pants);
  rect(ctx, 8, 24 + legL, 3, 4, PAL.pants);
  rect(ctx, 13, 24 + legR, 3, 4, PAL.pants);
  rect(ctx, 8, 28 + legL, 3, 3, PAL.boot);
  rect(ctx, 13, 28 + legR, 3, 3, PAL.boot);
  rect(ctx, 8, 30 + legL, 3, 1, PAL.bootDark);
  rect(ctx, 13, 30 + legR, 3, 1, PAL.bootDark);
}

function drawRightProfileFrame(ctx, col) {
  const bob = col === 1 || col === 3 ? -1 : 0;
  const step = col === 1 ? 2 : col === 3 ? -2 : 0;

  // Mochila / prancheta nas costas (lado esquerdo do perfil direito)
  rect(ctx, 6, 14 + bob, 3, 7, PAL.pack);
  rect(ctx, 6, 15 + bob, 2, 4, PAL.packHi);
  rect(ctx, 7, 14 + bob, 2, 3, PAL.paper);

  // Capacete com aba apontada para a direita (+X)
  rect(ctx, 9, 2 + bob, 6, 2, PAL.hatHi);
  rect(ctx, 8, 4 + bob, 8, 3, PAL.hat);
  rect(ctx, 8, 7 + bob, 10, 1, PAL.hatShade);

  // Cabeça em perfil direito
  rect(ctx, 9, 8 + bob, 7, 5, PAL.skin);
  rect(ctx, 9, 8 + bob, 2, 4, PAL.hair);
  rect(ctx, 14, 10 + bob, 2, 2, PAL.eye);

  // Perna traseira (sombreada)
  rect(ctx, 10 - step, 23, 3, 5, PAL.pants);
  rect(ctx, 10 - step, 28, 4, 3, PAL.bootDark);

  // Tronco + colete laranja + faixas refletivas
  rect(ctx, 9, 13 + bob, 7, 9, PAL.vest);
  rect(ctx, 12, 13 + bob, 4, 9, PAL.vestHi);
  rect(ctx, 9, 16 + bob, 7, 1, PAL.stripe);
  rect(ctx, 9, 19 + bob, 7, 1, PAL.stripe);

  // Perna frontal
  rect(ctx, 10 + step, 22 + bob, 4, 6, PAL.pantsHi);
  rect(ctx, 10 + step, 28, 5, 3, PAL.boot);
  rect(ctx, 10 + step, 30, 5, 1, PAL.bootDark);

  // Braço frontal balançando oposto à perna frontal
  const armX = 11 - Math.round(step * 0.9);
  rect(ctx, armX, 14 + bob, 3, 6, PAL.shirt);
  rect(ctx, armX + 1, 20 + bob, 2, 2, PAL.skin);
}

function buildProceduralSheet(skinId = 'default') {
  PAL = { ...BASE_PAL, ...(SKIN_OVERRIDES[skinId] || {}) };
  const sheet = document.createElement('canvas');
  sheet.width = FRAME_W * COLS;
  sheet.height = FRAME_H * ROWS;
  const sctx = sheet.getContext('2d');
  sctx.imageSmoothingEnabled = false;

  const tile = document.createElement('canvas');
  tile.width = FRAME_W;
  tile.height = FRAME_H;
  const tctx = tile.getContext('2d');
  tctx.imageSmoothingEnabled = false;

  const drawers = [drawFrontFrame, drawBackFrame, drawRightProfileFrame];
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      tctx.clearRect(0, 0, FRAME_W, FRAME_H);
      drawers[row](tctx, col);
      addCrispOutline(tile);
      sctx.drawImage(tile, col * FRAME_W, row * FRAME_H);
    }
  }
  return sheet;
}

/**
 * Cria o controlador de textura spritesheet 4×3 com NearestFilter obrigatório
 * e tentativa silenciosa de carregar `assets/sprites/topografo.png`.
 */
export function createSurveyorSpritesheet(externalPath = 'assets/sprites/topografo.png', initialSkin = 'default') {
  let activeSkin = initialSkin;
  let usingExternal = false;
  const canvas = buildProceduralSheet(activeSkin);
  const texture = new THREE.CanvasTexture(canvas);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.SRGBColorSpace;

  let curRow = -1;
  let curCol = -1;
  let curFlip = null;

  function setFrame(row, col, flipX = false) {
    if (row === curRow && col === curCol && flipX === curFlip) return;
    curRow = row;
    curCol = col;
    curFlip = flipX;

    const uStep = 1 / COLS;
    const vStep = 1 / ROWS;
    texture.repeat.set(flipX ? -uStep : uStep, vStep);
    texture.offset.set(flipX ? (col + 1) * uStep : col * uStep, (ROWS - 1 - row) * vStep);
  }

  function setSkin(skinId = 'default') {
    if (skinId === activeSkin && !usingExternal) return;
    activeSkin = skinId;
    usingExternal = false;
    texture.image = buildProceduralSheet(activeSkin);
    texture.needsUpdate = true;
  }

  // Quadro inicial: Frente parado
  setFrame(0, 0, false);

  // Suporte opcional a spritesheet externo apenas quando no uniforme padrão
  if (externalPath && activeSkin === 'default') {
    const img = new Image();
    img.onload = () => {
      if (img.naturalWidth > 0 && img.naturalHeight > 0 && activeSkin === 'default') {
        usingExternal = true;
        texture.image = img;
        texture.magFilter = THREE.NearestFilter;
        texture.minFilter = THREE.NearestFilter;
        texture.generateMipmaps = false;
        texture.needsUpdate = true;
      }
    };
    img.onerror = () => {};
    img.src = externalPath;
  }

  return { texture, setFrame, setSkin };
}
