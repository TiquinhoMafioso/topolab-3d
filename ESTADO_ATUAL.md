# ESTADO_ATUAL — TopoLab 3D

> Última atualização: 14/12/2026 (Último commit Git: `bef964e` — Backup antes da gamificação - Escritório e Recompensas)

## Árvore de Arquivos e Pastas
```text
Terreno interativo/
├── ESTADO_ATUAL.md
├── index.html                    (210 linhas — Hub / Menu de Fases)
├── fase1-teodolito.html          (472 linhas — Fase 01: Laboratório 2.5D + Prática de Campo em 3ª Pessoa)
├── fase2-planimetria.html        (201 linhas — Fase 02: Planimetria & Marco)
├── fase3-planialtimetria.html    (617 linhas — Fase 03: Planialtimetria 3D)
├── server.ps1                    (83 linhas)
├── styles.css                    (1257 linhas — estilos da Fase 03; pendente dividir em css/)
├── css/
│   ├── buildings.css             (380 linhas)
│   ├── company.css               (153 linhas — badge da empresa na Top Bar e modal Meu Escritório)
│   ├── fase1.css                 (257 linhas — tema escuro ardósia unificado)
│   ├── fase1Practice.css         (233 linhas — tela cheia, HUD minimalista, nivelamento 3D e ocular/LCD)
│   ├── fase2.css                 (241 linhas)
│   ├── hub.css                   (364 linhas)
│   └── notebook.css              (308 linhas — caderno espiral pautado, recibo e mini calculadora)
└── js/
    ├── company.js                (273 linhas)
    ├── companyUi.js              (284 linhas)
    ├── hub.js                    (95 linhas)
    ├── fase1/
    │   ├── biomes.js             (235 linhas)
    │   ├── buildingBuilder3d.js  (294 linhas)
    │   ├── contracts.js          (92 linhas)
    │   ├── paperAudio.js         (266 linhas)
    │   ├── pixelCharacter.js     (306 linhas)
    │   ├── pixelTextures.js      (315 linhas)
    │   ├── pocketCalc.js         (72 linhas)
    │   ├── practiceApp.js        (372 linhas)
    │   ├── practiceLeveling.js   (369 linhas)
    │   ├── practiceNotebook.js   (340 linhas)
    │   ├── practicePlayer.js     (196 linhas)
    │   ├── practiceProps.js      (230 linhas)
    │   ├── practiceScene.js      (396 linhas)
    │   ├── scene25d.js           (388 linhas)
    │   ├── scene25dProps.js      (259 linhas)
    │   ├── scopeView.js          (40 linhas)
    │   ├── theodoliteApp.js      (211 linhas)
    │   ├── tribrach3d.js         (350 linhas)
    │   └── trigOverlay.js        (250 linhas)
    ├── fase2/
    │   ├── planimetryApp.js      (274 linhas)
    │   ├── planimetryCanvas.js   (248 linhas)
    │   ├── planimetryDraw.js     (320 linhas)
    │   └── planimetryMath.js     (168 linhas)
    ├── buildingEditor.js         (385 linhas)
    ├── buildings.js              (393 linhas)
    ├── challenges.js             (181 linhas)
    ├── exporter.js               (354 linhas)
    ├── implantation.js           (311 linhas)
    ├── main.js                   (824 linhas — pendente dividir ≤ 400 linhas)
    ├── marchingSquares.js        (241 linhas)
    ├── terrain.js                (346 linhas)
    ├── view2d.js                 (912 linhas — pendente dividir ≤ 400 linhas)
    ├── view3d.js                 (951 linhas — pendente dividir ≤ 400 linhas)
    └── viewProfile.js            (649 linhas — pendente dividir ≤ 400 linhas)
```

## Módulos em `js/`
- `js/company.js`: Motor global do Escritório de Topografia (`localStorage['topolab_company_v1']`), 5 patentes por reputação, catálogo de 5 itens (`calc_pocket`, `ocular_8x`, `vip_license`, `skin_eng`, `skin_neon`), cálculo de recompensa (Ranks S/A/B + penalidade por tentativas), ranking regional e resumo copiável.
- `js/companyUi.js`: Badge compacto da empresa na Top Bar (`index.html` e `fase1-teodolito.html`) e modal *Meu Escritório* com 3 abas (*Perfil & Patente*, *Loja de Equipamentos* e *Classificação*).
- `js/hub.js`: Persistência de progresso das 3 fases no `localStorage` (`recordPhaseVisit`), hidratação do Menu Inicial e montagem do badge do escritório.
- `js/fase1/biomes.js`: Dicionário dos 4 cenários temáticos 2.5D (`campus`, `lighthouse`, `canyon`, `ruins`) com paletas pixel-art, geologia, edificações alvo e sorteio aleatório (`pickRandomBiome`).
- `js/fase1/buildingBuilder3d.js`: Construtor procedural de edificações 3D modulares em relevo com suporte a `showRoofMarker: false` (platibanda flush exatamente em `y = targetH` para o Modo Prática).
- `js/fase1/contracts.js`: Gerador de ordens de serviço da Fase 01 (cliente, título, descrição, pagamento base `R$ 180..360`, reputação `50..90` e contratos VIP `1,6×` quando `vip_license` comprado).
- `js/fase1/paperAudio.js`: Sintetizador Web Audio API para sons de escrita, risco, folha, trava de perna, clique da rosca, batente e carimbo/recompensa (`playRewardSound`).
- `js/fase1/pixelCharacter.js`: Gerador/carregador de spritesheet pixel art `24×32` (4×3) com `NearestFilter` e troca ao vivo de skins (`default`, `skin_eng`, `skin_neon`).
- `js/fase1/pixelTextures.js`: Gerador procedural de texturas pixel-art (`NearestFilter`) adaptado ao bioma ativo.
- `js/fase1/pocketCalc.js`: Mini calculadora científica em graus (`+ − × ÷`, `sin`, `cos`, `tan`) desbloqueada na aba Anotações do caderno via `calc_pocket`.
- `js/fase1/scene25dProps.js`: Céu em gradiente 3D real (`SkyDome`), 5 nuvens em blocos `BoxGeometry`, grama com ressalto sobre o barranco em camadas, árvores 3D em blocos (com sombra) e colinas atmosféricas por bioma.
- `js/fase1/scene25d.js`: Cena Three.js HD-2D (`FOV 30°`, sombras suaves `PCFSoftShadowMap`, `THREE.Fog` calibrado no horizonte), segunda `PerspectiveCamera` (`FOV 10°`) renderizando a visão real da luneta em `#scope-canvas`, auto-enquadramento e raycasting em `Z = 0`.
- `js/fase1/scopeView.js`: Helper de badges HUD translúcidos leves e sincronização do selo `ALVO NO TOPO` no visor circular da luneta 3D.
- `js/fase1/trigOverlay.js`: Camada 2D sobreposta projetando `3D → 2D` no plano `Z = 0` (triângulo retângulo, arcos `α`/`Z`, grade projetada, régua métrica e badges sem colisão).
- `js/fase1/tribrach3d.js`: Mini-cena Three.js de um tripé topográfico completo apoiado em disco de solo com sombra, 3 pernas telescópicas abertas a 22° com travas contrastadas e sapatas no chão, base nivelante verde-musgo (`#7c9a79`), 3 parafusos calantes serrilhados, níveis esférico + tubular e órbita 3D 100% livre (azimute 360°, polar 8°..85°, zoom livre + atalhos `[1]`/`[2]`).
- `js/fase1/practiceLeveling.js`: Controlador unificado do nivelamento 3D com `randomizeInitialState()` por estação (orientação `0..2π`, pernas desiguais, parafusos `±35%`, desafio garantido impossível só nos parafusos e 100% solucionável, persistência ao cancelar na mesma estação), scroll exclusivo para zoom, arraste travado na peça até `pointerup`, atualização oculta de `hᵢ` e confirmação após `0,6 s` com todas as pernas travadas.
- `js/fase1/practicePlayer.js`: Personagem topógrafo 2D em pixel art (`PlaneGeometry(1.35, 1.80)`, `alphaTest: 0.5`, `castShadow: true`) com billboarding cilíndrico no eixo Y, seleção direcional relativa à câmera, bobbing/respiração e colisão no pátio.
- `js/fase1/practiceNotebook.js`: Caderno espiral pautado manuscrito (`[C]`/`[Tab]`) com abas *Orientações* e *Anotações*, registro contextual cronológico via `[F]` (com som de escrita, clique para riscar/desfazer), rascunho pautado e diagnóstico baseado nas últimas medições ativas (`± 0,35 m`).
- `js/fase1/practiceProps.js`: Construtor HD-2D do pátio de campo (piso pixelado, grama `NearestFilter`, árvores e arbustos em sprites pixel art billboard, banco, tripé/teodolito 3D e trena graduada em pixel art — sem marcadores artificiais no solo).
- `js/fase1/practiceScene.js`: Cena Three.js HD-2D em 3ª pessoa com câmera orbital suave, billboarding dos sprites orgânicos, instalação/recolhimento livre do tripé, trena física acompanhando o jogador e Visão da Ocular (`Hz`, `Z`, `Zoom 1×–5×`).
- `js/fase1/practiceApp.js`: Controlador das abas da Fase 01 (`Modo Laboratório` ↔ `Modo Prática de Campo`), prompts contextuais minimalistas, atalhos (`WASD`, `E`, `T`, `R`, `C`, `Esc`), nivelamento, trena, ocular e caderneta manual.
- `js/fase1/theodoliteApp.js`: Controlador da Fase 01 integrando seletor de cenários/sorteio, sidebar, Laboratório de Fórmulas exato (`Δh + hᵢ = H`), `Scene25D`, `TrigOverlay` e inicialização do Modo Prática de Campo.
- `js/fase2/planimetryMath.js`: Transporte de coordenadas (`ΔE = D·sen(Az)`, `ΔN = D·cos(Az)`), azimute/rumo, fechamento e área por Gauss (Shoelace).
- `js/fase2/planimetryDraw.js`: Desenho técnico cartesiano (grade `E/N`, rosa dos ventos, Marco `M₀`, poligonal fechada, arcos de Azimute e projeções `ΔE`/`ΔN`).
- `js/fase2/planimetryCanvas.js`: Viewport 2D interativo da Fase 02 com pan, zoom, enquadramento, clique para lançar e arrasto de vértices com snap (`1 m`).
- `js/fase2/planimetryApp.js`: Controlador da Fase 02 (Marco `M₀`, formulário Azimute/Distância, caderneta clicável e box de fórmulas Transporte/Gauss).
- `js/terrain.js`: Modelo altimétrico 60×60 da Fase 03, presets, escultura, perfis `A-A'`/`B-B'`, volumes e rampa hipsométrica.
- `js/marchingSquares.js`: Extração de isolinhas (curvas mestras encadeadas e intermediárias) sobre a matriz de altitudes.
- `js/challenges.js`: Regras e avaliação em tempo real dos desafios didáticos da Fase 03 (Platô e Rampa).
- `js/exporter.js`: Exportação de malha 3D sólida `.stl` binário e prancha técnica 2D `.png` (com edificações e apoios).
- `js/buildings.js`: Biblioteca `BuildingLibrary` e geometria de edificações (área/perímetro, rotação, cota sob projeção e cortes).
- `js/buildingEditor.js`: Modal "Estúdio de Volumetria" com prancheta 2D (`40×40 m`, snap `1 m`) e pavimentos/cor.
- `js/implantation.js`: Modos de apoio (`free`, `plinth`, `pilotis`), geração de platô nivelado com talude e folga perimetral.
- `js/view3d.js`: Visualizador Three.js da Fase 03 com projeção dinâmica (tintura + curvas), planos de corte e edificações 3D com apoios.
- `js/view2d.js`: Planta baixa 2D da Fase 03 com curvas, setas de corte, legenda ao vivo, edificações arrastáveis e folga do platô.
- `js/viewProfile.js`: Cortes `A-A'` e `B-B'` com hachuras de Corte/Aterro, secções das edificações com lajes, embasamento e pilotis.
- `js/main.js`: Orquestração central da Fase 03 (Top Bar, sidebar em 5 blocos, balanço de terra, edificações e 4 painéis).

## Estruturas de Dados Compartilhadas
- **Progresso do Hub (`localStorage['topolab_progress_v1']`)**: `{ visited: string[], lastVisited: 'fase1'|'fase2'|'fase3'|null }`.
- **Escritório do Aluno (`localStorage['topolab_company_v1']`)**: `{ name, money, reputation, completedContracts, totalErrorSum, ownedItems: string[], equippedSkin ('default'|'skin_eng'|'skin_neon'), history: [] }`, sincronizado ao vivo via evento `topolab:company-change`.
- **Fase 01 (`state` em `js/fase1/theodoliteApp.js` + `st` em `js/fase1/practiceApp.js`)**:
  - Laboratório: `{ D (5..80 m), H (4..60 m), hi (1.0..2.0 m), alphaDeg (0..82°), lockToRoof, showZenith, showTrig, showGrid, biomeMode, activeBiome }`.
  - Prática de Campo (3ª pessoa): `{ activeMode ('lab'|'practice'), targetH (12..45 m), leveled, nearTripod, tapeMenuOpen, ocularAimInitialized }` + cena `{ mode ('walk'|'level'|'ocular'), station { x, z }, hi (1.30..1.75 m), tapeMode ('none'|'hi'|'D'), player { x, z, facingYaw } }`.
- **Fase 02 (`state` em `js/fase2/planimetryApp.js`)**: `{ marco: { E, N }, points: [{ E, N }], selectedLegIdx, showAzimuths, showProjections, closePolygon, snapGrid }`.
  - Levantamento (`buildTraverseSurvey`): `{ vertices: [{ label, E, N, isMarco }], legs: [{ label, az, bearing, distance, dE, dN, isClosing }], isClosed, perimeter, gauss: { areaM2, areaHa, sumEN, sumNE, diff } }`.
- **Fase 03 (`TerrainModel` & `BuildingLibrary`)**: `Float32Array(60 * 60)` (`120 × 120 m`, `[0, 42] m`), cortes `A-A'` (Oeste→Leste) e `B-B'` (Sul→Norte, `v: 1 → 0`), edificações com `supportMode`, `plateauMargin`, `slopeRatio` e `hasPlateau`.

## O que já está funcionando
- **Trilha completa das 3 Fases no Hub (`index.html`)**: todas as 3 fases ativas, barra `Fases exploradas: X/3` e selo `Última visitada` via `localStorage`.
- **Gamificação — Escritório de Topografia (`index.html` e `fase1-teodolito.html`)**: Badge na Top Bar com Patente, ⭐ Reputação e `R$` Saldo; modal *Meu Escritório* (Perfil editável + histórico, Loja com 5 itens funcionais e Ranking Regional de 7 escritórios + botão *Copiar Resumo da Empresa*); ordens de serviço (incluindo VIP `1,6×`), recibo estilo carimbo no caderno com trava anti-farm, calculadora científica `🧮 Calc`, ocular `8×` e skins pixel art equipáveis ao vivo.
- **Fase 01 (`fase1-teodolito.html`)**:
  - **Modo Laboratório**: Cena 2.5D HD-2D com céu em gradiente 3D, nuvens e árvores em blocos projetando sombra, prédio 3D modular em relevo, 4 biomas aleatórios/temáticos, **VISTA DA LUNETA 🔭 com segunda `PerspectiveCamera` 3D real (FOV 10°)** sob retículo SVG, tema escuro ardósia unificado e Laboratório de Fórmulas exato (`Δh + hᵢ = H`).
  - **Modo Prática de Campo (HD-2D em 3ª Pessoa)**: Personagem topógrafo em **sprite 2D pixel art (`24×32`, spritesheet 4×3 com billboarding cilíndrico)** andando sobre pátio pixelado com árvores e arbustos HD-2D (`NearestFilter`), instalação (`[E]`) e recolhimento (`[R]`) livres do tripé com `hᵢ` aleatório oculto (`1.35..1.62 m`), **Nivelamento 3D em 2 etapas** (*Pernas do Tripé com travas → Parafusos Calantes com zoom e câmera de inspeção `[Espaço]`*), trena física interativa (`[T]`), Visão da Ocular com retículo + LCD (`Z` decimal/DMS e `Hz`) e **Caderno Espiral Manuscrito** (`[C]`/`[Tab]`, `[F]` para anotar com som de escrita, risco de medições antigas e entrega com diagnóstico `± 0,35 m`).
- **Fase 02 (`fase2-planimetria.html`)**: Prancheta Cartesiana `E × N` (pan, zoom, clique para lançar, arrasto com snap `1 m`), Marco `M₀` editável, lançamento por Azimute/Distância, lote exemplo de 4 vértices, arcos de Azimute, projeções `ΔE`/`ΔN`, caderneta clicável e Fórmula de Gauss (Shoelace) ao vivo.
- **Fase 03 (`fase3-planialtimetria.html`)**: Planialtimetria 3D/2D completa com curvas, cortes hachurados, balanço de terra, edificações com apoios (`Livre`/`Embasamento`/`Pilotis`), platô automático e exportação `.stl`/`.png`.

## Pendências / Pontos de Atenção
- **Modularização dos arquivos legados da Fase 03 (Regra 1)**: futuramente mover `styles.css` para `css/` e dividir `main.js`, `view2d.js`, `view3d.js` e `viewProfile.js` abaixo de 400 linhas.
- **Validação visual automatizada**: `chrome_devtools` MCP indisponível neste ambiente (`npx` fora do `PATH`); testar manualmente em `http://localhost:8081/`.
