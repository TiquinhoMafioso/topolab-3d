import * as THREE from 'three';

/**
 * PixelTextures — Gerador procedural temático de texturas pixel-art (NearestFilter)
 * guiado pelo bioma ativo da Fase 01 (Campus, Farol, Cânion e Ruínas).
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

function createTerrainTop(t) {
  return makePixelTexture(16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, t.topBase);
    [[1,2],[4,1],[9,3],[13,2],[2,7],[7,6],[12,8],[3,12],[8,11],[14,13]].forEach(([x, y]) => px(ctx, x, y, 1, 1, t.topLight));
    [[0,4],[5,5],[10,1],[14,6],[1,10],[6,9],[11,12],[4,15]].forEach(([x, y]) => px(ctx, x, y, 1, 1, t.topDark));
    [[3,3],[11,5],[7,12]].forEach(([x, y]) => px(ctx, x, y, 1, 2, t.topLight));
  }, { repeat: true });
}

function createSoilLayers(t) {
  return makePixelTexture(16, 32, (ctx) => {
    // Camada superficial (grama/areia/musgo)
    px(ctx, 0, 0, 16, 4, t.lip);
    px(ctx, 0, 0, 16, 1, t.topLight);
    [0, 3, 5, 8, 11, 14].forEach((x, i) => px(ctx, x, 4, 2, i % 2 === 0 ? 2 : 1, t.topDark));
    px(ctx, 0, 5, 16, 1, t.layer1Dark);

    // Camada geológica 1
    px(ctx, 0, 6, 16, 7, t.layer1);
    [[2,7],[7,8],[12,7],[4,10],[10,11],[14,9]].forEach(([x, y]) => px(ctx, x, y, 2, 1, t.layer1Dark));

    // Camada geológica 2 (sedimentar/arenito/basalto)
    px(ctx, 0, 13, 16, 6, t.layer2);
    px(ctx, 0, 13, 16, 1, t.layer2Light);
    [[1,15],[6,16],[11,14],[14,17]].forEach(([x, y]) => px(ctx, x, y, 2, 1, t.layer1Dark));

    // Camada rochosa basal
    px(ctx, 0, 19, 16, 13, t.rock);
    px(ctx, 0, 19, 16, 1, t.rockDark);
    [
      [1, 21, 5, 3, t.rockHi], [8, 20, 6, 4, t.rockDark],
      [0, 25, 6, 4, t.rockDark], [7, 25, 5, 3, t.rockHi],
      [13, 24, 3, 4, t.rockDark], [2, 29, 7, 3, t.rockHi],
    ].forEach(([x, y, w, h, c]) => {
      px(ctx, x, y, w, h, c);
      px(ctx, x, y, w, 1, t.rockHi);
    });
  }, { repeat: true });
}

function createFacade(b) {
  return makePixelTexture(16, 16, (ctx) => {
    if (b.style === 'lighthouse') {
      // Listras horizontais clássicas de farol (branco + vermelho)
      px(ctx, 0, 0, 16, 8, b.facadeBase);
      px(ctx, 0, 8, 16, 8, b.facadeAlt);
      px(ctx, 0, 7, 16, 1, '#cbd5e1');
      px(ctx, 0, 15, 16, 1, '#991b1b');
      // Pequena escotilha/janela náutica
      px(ctx, 6, 2, 4, 4, b.windowFrame);
      px(ctx, 7, 3, 2, 2, b.windowGlow);
      return;
    }

    if (b.style === 'lookout') {
      // Estrutura rústica de vigia em madeira com contraventamento em X
      px(ctx, 0, 0, 16, 16, 'rgba(0,0,0,0)');
      px(ctx, 0, 0, 16, 16, '#4a2c16');
      px(ctx, 1, 1, 14, 14, '#7d4d28');
      // Vigas horizontais e pilares laterais
      px(ctx, 0, 0, 2, 16, b.facadeBase);
      px(ctx, 14, 0, 2, 16, b.facadeBase);
      px(ctx, 0, 0, 16, 2, b.facadeBase);
      px(ctx, 0, 14, 16, 2, b.facadeAlt);
      // Contraventamento diagonal pixelado
      for (let i = 2; i < 14; i++) {
        px(ctx, i, i, 2, 1, '#a96c3a');
        px(ctx, 14 - i, i, 2, 1, '#a96c3a');
      }
      return;
    }

    if (b.style === 'ruins') {
      // Blocos de pedra antiga com argamassa funda, musgo e fresta arqueada
      px(ctx, 0, 0, 16, 16, b.mortar);
      const blocks = [
        [0, 0, 7, 4], [8, 0, 8, 4], [0, 5, 4, 4], [5, 5, 6, 4],
        [12, 5, 4, 4], [0, 10, 7, 5], [8, 10, 8, 5],
      ];
      blocks.forEach(([x, y, w, h], i) => {
        px(ctx, x, y, w, h, i % 2 === 0 ? b.facadeBase : b.facadeAlt);
        px(ctx, x, y, w, 1, '#a3acb5');
      });
      // Fresta medieval
      px(ctx, 6, 4, 4, 8, b.windowFrame);
      px(ctx, 7, 5, 2, 6, b.windowGlass);
      // Tufos de musgo pixelado
      px(ctx, 1, 4, 3, 2, '#65a30d');
      px(ctx, 11, 9, 4, 2, '#4d7c0f');
      px(ctx, 2, 13, 3, 2, '#65a30d');
      return;
    }

    // Padrão: Observatório de tijolos (campus)
    px(ctx, 0, 0, 16, 16, b.facadeBase);
    for (let y = 1; y < 15; y += 2) {
      const off = y % 4 === 1 ? 0 : 2;
      for (let x = off; x < 16; x += 4) px(ctx, x, y, 3, 1, b.facadeAlt);
    }
    px(ctx, 0, 0, 16, 1, b.mortar);
    px(ctx, 0, 15, 16, 1, '#7c3222');
    // Janela clássica iluminada
    px(ctx, 4, 3, 8, 9, b.windowFrame);
    px(ctx, 5, 4, 6, 7, b.windowGlass);
    px(ctx, 5, 4, 6, 2, '#bae6fd');
    px(ctx, 6, 8, 4, 3, b.windowGlow);
    px(ctx, 7, 4, 1, 7, b.windowFrame);
    px(ctx, 3, 12, 10, 1, b.mortar);
  }, { repeat: true });
}

function createGroundFloor(b) {
  return makePixelTexture(16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, b.groundBase);
    px(ctx, 0, 0, 16, 2, '#334155');
    for (let y = 3; y < 15; y += 3) px(ctx, 0, y, 16, 1, 'rgba(15,23,42,0.16)');
    px(ctx, 4, 4, 8, 12, b.windowFrame);
    px(ctx, 5, 5, 6, 11, b.style === 'ruins' ? '#1e293b' : b.windowGlass);
    if (b.style !== 'ruins') px(ctx, 6, 6, 2, 4, '#e0f2fe');
    px(ctx, 8, 5, 1, 11, b.windowFrame);
  }, { repeat: true });
}

function createRoof(b) {
  return makePixelTexture(16, 16, (ctx) => {
    px(ctx, 0, 0, 16, 16, '#475569');
    for (let y = 0; y < 16; y += 4) {
      px(ctx, 0, y, 16, 1, '#64748b');
      px(ctx, 0, y + 3, 16, 1, '#334155');
    }
    if (b.style === 'ruins') {
      px(ctx, 2, 2, 4, 3, '#65a30d');
      px(ctx, 10, 10, 4, 3, '#4d7c0f');
    }
  }, { repeat: true });
}

function createFieldSurveyorSprite() {
  // Operador topógrafo de campo: boné, colete refletivo, calça cargo, bota e prancheta
  return makePixelTexture(24, 32, (ctx) => {
    // Boné de campo (aba voltada para a direita)
    px(ctx, 8, 3, 7, 3, '#1e3a5f');
    px(ctx, 10, 5, 8, 2, '#172e4c');
    px(ctx, 9, 4, 3, 1, '#3b82f6');
    // Rosto
    px(ctx, 9, 7, 6, 5, '#f5cba7');
    px(ctx, 13, 8, 1, 1, '#0f172a');
    // Camisa cáqui + colete refletivo laranja
    px(ctx, 7, 12, 9, 9, '#f97316');
    px(ctx, 7, 15, 9, 1, '#fde047');
    px(ctx, 7, 18, 9, 1, '#fde047');
    // Braço com prancheta de campo na mão
    px(ctx, 15, 13, 4, 3, '#d6b48c');
    px(ctx, 18, 12, 4, 5, '#78350f'); // prancheta madeira
    px(ctx, 19, 13, 2, 3, '#f8fafc'); // folha branca
    // Calça cargo + botas de campo
    px(ctx, 8, 21, 3, 8, '#334155');
    px(ctx, 12, 21, 3, 8, '#1e293b');
    px(ctx, 7, 29, 4, 3, '#5c2d0c');
    px(ctx, 12, 29, 5, 3, '#5c2d0c');
  });
}

function createTreeOrCactus(style, variant) {
  return makePixelTexture(24, 32, (ctx) => {
    if (style === 'cactus') {
      px(ctx, 10, 6, 4, 26, '#2f855a');
      px(ctx, 11, 7, 1, 24, '#48bb78');
      px(ctx, 5, 13, 5, 3, '#2f855a');
      px(ctx, 5, 9, 3, 6, '#38a169');
      if (variant === 0) {
        px(ctx, 14, 16, 5, 3, '#2f855a');
        px(ctx, 16, 11, 3, 7, '#38a169');
      }
      return;
    }
    const trunk = style === 'forest' ? '#5c3318' : '#784421';
    px(ctx, 10, 21, 4, 11, trunk);
    const c1 = style === 'forest' ? '#1e4d33' : '#2f855a';
    const c2 = style === 'forest' ? '#276749' : '#38a169';
    const c3 = style === 'forest' ? '#38a169' : '#68d391';
    if (variant === 0 && style !== 'pine') {
      px(ctx, 5, 8, 14, 13, c1);
      px(ctx, 3, 11, 18, 8, c2);
      px(ctx, 7, 4, 10, 6, c2);
      px(ctx, 6, 7, 6, 4, c3);
    } else {
      px(ctx, 10, 3, 4, 4, c2);
      px(ctx, 8, 7, 8, 5, c1);
      px(ctx, 6, 12, 12, 5, c1);
      px(ctx, 4, 17, 16, 5, '#1b4332');
      px(ctx, 9, 6, 3, 3, c3);
    }
  });
}

function createFgSprite(fgStyle, isRock) {
  return makePixelTexture(16, 12, (ctx) => {
    if (isRock) {
      const c1 = fgStyle === 'desert' ? '#9a3f22' : fgStyle === 'maritime' ? '#334155' : '#64748b';
      const c2 = fgStyle === 'desert' ? '#c96b36' : fgStyle === 'maritime' ? '#475569' : '#94a3b8';
      px(ctx, 2, 5, 12, 6, c1);
      px(ctx, 4, 3, 8, 4, c2);
      px(ctx, 1, 8, 14, 3, '#1e293b');
      if (fgStyle === 'mossy' || fgStyle === 'coastal') px(ctx, 4, 4, 4, 2, '#65a30d');
      return;
    }
    const b1 = fgStyle === 'desert' ? '#a16207' : '#2f855a';
    const b2 = fgStyle === 'desert' ? '#ca8a04' : '#48bb78';
    px(ctx, 2, 5, 12, 6, b1);
    px(ctx, 4, 3, 8, 4, b2);
    px(ctx, 1, 7, 14, 4, '#1e3a28');
  });
}

function createMidPropSprite(kind) {
  return makePixelTexture(28, 24, (ctx) => {
    if (kind === 'sailboat' || kind === 'boat_pier') {
      // Barco pixel-art costeiro
      px(ctx, 4, 17, 20, 4, kind === 'boat_pier' ? '#dc2626' : '#1e3a8a');
      px(ctx, 6, 20, 16, 2, '#0f172a');
      px(ctx, 13, 4, 2, 13, '#78350f');
      px(ctx, 15, 5, 8, 10, '#f8fafc');
      px(ctx, 15, 5, 4, 4, '#e2e8f0');
      if (kind === 'boat_pier') px(ctx, 7, 13, 6, 4, '#f8fafc');
      return;
    }
    if (kind === 'stone_ruins') {
      // Arco/ruína de pedra antiga
      px(ctx, 3, 6, 5, 18, '#6b7280');
      px(ctx, 20, 9, 5, 15, '#6b7280');
      px(ctx, 3, 4, 22, 4, '#9ca3af');
      px(ctx, 5, 4, 5, 2, '#65a30d');
      px(ctx, 18, 7, 5, 2, '#4d7c0f');
      return;
    }
    // Pináculo de arenito (cânion)
    px(ctx, 8, 10, 12, 14, '#b84f2c');
    px(ctx, 10, 4, 8, 8, '#d97b43');
    px(ctx, 4, 16, 20, 8, '#91391e');
  });
}

function createSkyCritter(kind) {
  if (!kind) return null;
  return makePixelTexture(20, 12, (ctx) => {
    const col = kind === 'eagle' ? '#451a03' : '#f8fafc';
    const wing = kind === 'eagle' ? '#78350f' : '#cbd5e1';
    px(ctx, 2, 5, 5, 2, col);
    px(ctx, 6, 4, 3, 2, wing);
    px(ctx, 9, 6, 3, 2, col);
    px(ctx, 12, 4, 3, 2, wing);
    px(ctx, 15, 5, 4, 2, col);
    if (kind === 'eagle') px(ctx, 9, 5, 2, 2, '#facc15');
  });
}

function createCloudTexture() {
  return makePixelTexture(48, 20, (ctx) => {
    px(ctx, 10, 7, 28, 9, '#ffffff');
    px(ctx, 16, 3, 16, 6, '#ffffff');
    px(ctx, 5, 10, 38, 6, '#f8fafc');
    px(ctx, 7, 14, 34, 3, '#dbeafe');
  });
}

export function createPixelTexturePack(biome) {
  return {
    grassTop: createTerrainTop(biome.terrain),
    soilLayers: createSoilLayers(biome.terrain),
    facade: createFacade(biome.building),
    groundFloor: createGroundFloor(biome.building),
    roof: createRoof(biome.building),
    surveyor: createFieldSurveyorSprite(),
    treeA: createTreeOrCactus(biome.props.treeStyle, 0),
    treeB: createTreeOrCactus(biome.props.treeStyle, 1),
    bush: createFgSprite(biome.props.fgStyle, false),
    rock: createFgSprite(biome.props.fgStyle, true),
    midProp: createMidPropSprite(biome.props.midProp),
    critter: createSkyCritter(biome.props.critter),
    cloud: createCloudTexture(),
  };
}
