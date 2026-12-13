import * as THREE from 'three';

/**
 * PixelTextures — Gerador procedural de texturas pixel-art (16×16 / 24×32 / 48×20)
 * com THREE.NearestFilter para estética 2.5D (HD-2D inspirada em Dave the Diver).
 */

function makePixelTexture(w, h, drawFn, { repeat = false } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  drawFn(ctx, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.generateMipmaps = false;
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  return tex;
}

function px(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function createGrassTopTexture() {
  return makePixelTexture(16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#65b347');
    const light = [[1,2],[4,1],[9,3],[13,2],[2,7],[7,6],[12,8],[3,12],[8,11],[14,13],[6,14]];
    const dark = [[0,4],[5,5],[10,1],[14,6],[1,10],[6,9],[11,12],[15,10],[4,15],[12,15]];
    const blade = [[3,3],[11,5],[7,12],[13,11]];
    light.forEach(([x, y]) => px(ctx, x, y, 1, 1, '#7fd153'));
    dark.forEach(([x, y]) => px(ctx, x, y, 1, 1, '#4f9638'));
    blade.forEach(([x, y]) => px(ctx, x, y, 1, 2, '#92e060'));
  }, { repeat: true });
}

export function createSoilLayersTexture() {
  return makePixelTexture(16, 32, (ctx) => {
    // Camada 1: borda pixelada de grama caindo sobre o barranco
    px(ctx, 0, 0, 16, 4, '#5fa843');
    px(ctx, 0, 0, 16, 1, '#84d457');
    [0, 3, 5, 8, 11, 14].forEach((x, i) => px(ctx, x, 4, 2, i % 2 === 0 ? 2 : 1, '#4d8f36'));
    px(ctx, 0, 5, 16, 1, '#683f22');

    // Camada 2: solo orgânico marrom quente
    px(ctx, 0, 6, 16, 7, '#8d5b38');
    [[2,7],[7,8],[12,7],[4,10],[10,11],[14,9],[1,11]].forEach(([x, y]) => px(ctx, x, y, 2, 1, '#74482a'));
    [[5,7],[13,11],[8,10]].forEach(([x, y]) => px(ctx, x, y, 1, 1, '#a9744d'));

    // Camada 3: argila ocre sedimentar
    px(ctx, 0, 13, 16, 6, '#a9754c');
    px(ctx, 0, 13, 16, 1, '#c08b60');
    [[1,15],[6,16],[11,14],[14,17],[4,18]].forEach(([x, y]) => px(ctx, x, y, 2, 1, '#8e5e3a'));

    // Camada 4: rocha e pedregulho em blocos
    px(ctx, 0, 19, 16, 13, '#64748b');
    px(ctx, 0, 19, 16, 1, '#475569');
    const stones = [
      [1, 21, 5, 3, '#7b8ba1'], [8, 20, 6, 4, '#526071'],
      [0, 25, 6, 4, '#4b5868'], [7, 25, 5, 3, '#8394aa'],
      [13, 24, 3, 4, '#566578'], [2, 29, 7, 3, '#75859b'],
      [10, 29, 5, 3, '#475569'],
    ];
    stones.forEach(([x, y, w, h, c]) => {
      px(ctx, x, y, w, h, c);
      px(ctx, x, y, w, 1, '#94a3b8');
    });
  }, { repeat: true });
}

export function createFacadeTexture() {
  // 1 tile = 3 m × 3 m (um pavimento completo com moldura de laje e janela iluminada)
  return makePixelTexture(16, 16, (ctx) => {
    // Reboco/tijolo creme-quente arquitetônico
    px(ctx, 0, 0, 16, 16, '#e7d9c6');
    for (let y = 2; y < 14; y += 2) {
      const off = (y % 4 === 0) ? 0 : 2;
      for (let x = off; x < 16; x += 4) {
        px(ctx, x, y, 2, 1, '#dccab2');
      }
    }
    // Friso horizontal de laje superior e inferior
    px(ctx, 0, 0, 16, 1, '#c8b69e');
    px(ctx, 0, 15, 16, 1, '#b6a288');

    // Janela pixel-art central (moldura escura + vidro azul-celeste + luz quente interna)
    px(ctx, 4, 3, 8, 9, '#334155');
    px(ctx, 5, 4, 6, 7, '#64a6bd');
    px(ctx, 5, 4, 6, 2, '#93d5eb'); // reflexo do céu
    px(ctx, 6, 8, 4, 3, '#fde68a'); // luz interna aconchegante
    px(ctx, 7, 4, 1, 7, '#334155'); // caixilho vertical
    px(ctx, 5, 7, 6, 1, '#334155'); // caixilho horizontal
    px(ctx, 3, 12, 10, 1, '#94a3b8'); // peitoril
  }, { repeat: true });
}

export function createGroundFloorTexture() {
  return makePixelTexture(16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#94a3b8');
    px(ctx, 0, 0, 16, 2, '#64748b');
    for (let y = 3; y < 15; y += 3) {
      px(ctx, 0, y, 16, 1, '#8293a8');
    }
    // Porta/vitrine envidraçada no térreo
    px(ctx, 4, 4, 8, 12, '#1e293b');
    px(ctx, 5, 5, 6, 11, '#38bdf8');
    px(ctx, 6, 6, 2, 4, '#bae6fd');
    px(ctx, 8, 5, 1, 11, '#1e293b');
    px(ctx, 0, 15, 16, 1, '#475569');
  }, { repeat: true });
}

export function createRoofTexture() {
  return makePixelTexture(16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#475569');
    for (let y = 0; y < 16; y += 4) {
      px(ctx, 0, y, 16, 1, '#64748b');
      px(ctx, 0, y + 3, 16, 1, '#334155');
    }
  }, { repeat: true });
}

export function createSurveyorSpriteTexture() {
  return makePixelTexture(24, 32, (ctx) => {
    // Capacete amarelo de topógrafo
    px(ctx, 8, 2, 8, 3, '#facc15');
    px(ctx, 7, 5, 11, 2, '#eab308');
    px(ctx, 10, 3, 3, 1, '#fef08a');
    // Cabeça / rosto voltado para a direita (teodolito)
    px(ctx, 9, 7, 6, 5, '#f5cba7');
    px(ctx, 13, 8, 1, 1, '#0f172a'); // olho
    px(ctx, 8, 7, 2, 3, '#475569'); // cabelo nuca
    // Colete refletivo laranja + camisa
    px(ctx, 7, 12, 9, 9, '#f97316');
    px(ctx, 7, 15, 9, 1, '#fde047'); // faixa refletiva
    px(ctx, 7, 18, 9, 1, '#fde047');
    // Braço estendido para a luneta
    px(ctx, 15, 13, 5, 3, '#fb923c');
    px(ctx, 20, 13, 2, 2, '#f5cba7');
    // Calça azul-marinho
    px(ctx, 8, 21, 3, 8, '#1e3a5f');
    px(ctx, 12, 21, 3, 8, '#172e4c');
    // Botas
    px(ctx, 7, 29, 4, 3, '#451a03');
    px(ctx, 12, 29, 5, 3, '#451a03');
  });
}

export function createTreeSpriteTexture(variant = 0) {
  return makePixelTexture(24, 32, (ctx) => {
    // Tronco
    px(ctx, 10, 21, 4, 11, '#784421');
    px(ctx, 12, 21, 2, 11, '#5c3318');
    if (variant === 0) {
      // Copa arredondada ensolarada
      px(ctx, 5, 8, 14, 13, '#2f855a');
      px(ctx, 3, 11, 18, 8, '#38a169');
      px(ctx, 7, 4, 10, 6, '#48bb78');
      px(ctx, 6, 7, 6, 4, '#68d391');
      px(ctx, 13, 13, 5, 6, '#276749');
    } else {
      // Pinheiro / cipreste costeiro
      px(ctx, 10, 3, 4, 4, '#38a169');
      px(ctx, 8, 7, 8, 5, '#2f855a');
      px(ctx, 6, 12, 12, 5, '#276749');
      px(ctx, 4, 17, 16, 5, '#22543d');
      px(ctx, 9, 6, 3, 3, '#68d391');
      px(ctx, 7, 12, 4, 3, '#48bb78');
    }
  });
}

export function createBushSpriteTexture() {
  return makePixelTexture(16, 12, (ctx) => {
    px(ctx, 2, 4, 12, 7, '#38a169');
    px(ctx, 4, 2, 8, 4, '#48bb78');
    px(ctx, 1, 7, 14, 4, '#276749');
    px(ctx, 5, 3, 3, 2, '#68d391');
    px(ctx, 10, 5, 1, 1, '#fbbf24');
    px(ctx, 4, 7, 1, 1, '#fbbf24');
  });
}

export function createRockSpriteTexture() {
  return makePixelTexture(16, 12, (ctx) => {
    px(ctx, 2, 5, 12, 6, '#64748b');
    px(ctx, 4, 3, 8, 4, '#94a3b8');
    px(ctx, 1, 8, 14, 3, '#475569');
    px(ctx, 5, 4, 3, 1, '#cbd5e1');
    px(ctx, 3, 5, 3, 1, '#65b347'); // musgo
  });
}

export function createCloudSpriteTexture() {
  return makePixelTexture(48, 20, (ctx) => {
    px(ctx, 10, 7, 28, 9, '#ffffff');
    px(ctx, 16, 3, 16, 6, '#ffffff');
    px(ctx, 5, 10, 38, 6, '#f8fafc');
    px(ctx, 7, 14, 34, 3, '#dbeafe');
    px(ctx, 18, 4, 8, 2, '#ffffff');
  });
}

export function createPixelTexturePack() {
  return {
    grassTop: createGrassTopTexture(),
    soilLayers: createSoilLayersTexture(),
    facade: createFacadeTexture(),
    groundFloor: createGroundFloorTexture(),
    roof: createRoofTexture(),
    surveyor: createSurveyorSpriteTexture(),
    treeRound: createTreeSpriteTexture(0),
    treePine: createTreeSpriteTexture(1),
    bush: createBushSpriteTexture(),
    rock: createRockSpriteTexture(),
    cloud: createCloudSpriteTexture(),
  };
}
