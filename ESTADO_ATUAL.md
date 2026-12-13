# ESTADO_ATUAL — TopoLab 3D

> Última atualização: 13/12/2026 (Último commit Git: `51066fc` — Backup antes do Hub de Fases)

## Árvore de Arquivos e Pastas
```text
Terreno interativo/
├── ESTADO_ATUAL.md
├── index.html                  (208 linhas — Hub / Menu de Fases)
├── fase1-teodolito.html        (210 linhas — Fase 01: Trigonometria & Teodolito)
├── fase3-planialtimetria.html  (617 linhas — Fase 03: Planialtimetria 3D)
├── server.ps1                  (83 linhas)
├── styles.css                  (1257 linhas — estilos da Fase 03; pendente dividir em css/)
├── css/
│   ├── buildings.css           (380 linhas)
│   ├── fase1.css               (370 linhas)
│   └── hub.css                 (364 linhas)
└── js/
    ├── hub.js                  (92 linhas)
    ├── fase1/
    │   ├── theodoliteApp.js    (198 linhas)
    │   ├── theodoliteCanvas.js (156 linhas)
    │   └── theodoliteDraw.js   (332 linhas)
    ├── buildingEditor.js       (385 linhas)
    ├── buildings.js            (393 linhas)
    ├── challenges.js           (181 linhas)
    ├── exporter.js             (354 linhas)
    ├── implantation.js         (311 linhas)
    ├── main.js                 (824 linhas — pendente dividir ≤ 400 linhas)
    ├── marchingSquares.js      (241 linhas)
    ├── terrain.js              (346 linhas)
    ├── view2d.js               (912 linhas — pendente dividir ≤ 400 linhas)
    ├── view3d.js               (951 linhas — pendente dividir ≤ 400 linhas)
    └── viewProfile.js          (649 linhas — pendente dividir ≤ 400 linhas)
```

## Módulos em `js/`
- `js/hub.js`: Persistência de progresso das fases no `localStorage` (`recordPhaseVisit`) e hidratação da barra/selos do Menu Inicial.
- `js/fase1/theodoliteApp.js`: Controlador da Fase 01 (sliders, trava de mira no topo, switches visuais e Laboratório de Fórmulas ao vivo).
- `js/fase1/theodoliteCanvas.js`: Viewport 1:1 em escala métrica e manipulação direta (arrasto do tripé `D`, topo do prédio `H` e mira `α`).
- `js/fase1/theodoliteDraw.js`: Funções de desenho técnico da Fase 01 (grade métrica, solo/régua, prédio, triângulo retângulo, ângulos `α`/`Z` e teodolito).
- `js/terrain.js`: Modelo altimétrico 60×60, presets de relevo, escultura (Escavar/Aterrar/Aplainar), perfis A-A'/B-B', cálculo de volumes e rampa hipsométrica.
- `js/marchingSquares.js`: Extração de isolinhas (curvas mestras encadeadas e intermediárias) sobre a matriz de altitudes.
- `js/challenges.js`: Regras e avaliação em tempo real dos desafios didáticos da Fase 03 (Platô de Edificação e Acesso em Rampa).
- `js/exporter.js`: Geração e download de malha 3D sólida em `.stl` binário e prancha técnica 2D em `.png` (com edificações e apoios).
- `js/buildings.js`: Biblioteca `BuildingLibrary` e geometria de edificações (área/perímetro, rotação local→mundo `[0..120] m`, cota sob projeção e interseção nos cortes).
- `js/buildingEditor.js`: Modal "Estúdio de Volumetria" com prancheta 2D em Canvas (`40×40 m`, snap `1 m`) e parâmetros de pavimentos/cor.
- `js/implantation.js`: Modos de apoio (`free`, `plinth`, `pilotis`), geração automática de platô nivelado com talude (`1:1`, `1:1.5`, `1:2`) e polígono de folga.
- `js/view3d.js`: Visualizador Three.js da Fase 03 com projeção dinâmica (tintura + curvas), planos de corte, grade e edificações 3D com apoios.
- `js/view2d.js`: Planta baixa topográfica 2D da Fase 03 com curvas de nível, setas de visada, legenda ao vivo, edificações arrastáveis e folga do platô.
- `js/viewProfile.js`: Cortes topográficos `A-A'` e `B-B'` com hachuras de Corte/Aterro, secções das edificações com lajes, embasamento e pilotis.
- `js/main.js`: Orquestração da Fase 03 (Top Bar, sidebar em 5 blocos, balanço de terra, edificações, platôs e sincronização dos 4 painéis).

## Estruturas de Dados Compartilhadas
- **Progresso do Hub (`localStorage['topolab_progress_v1']`)**: `{ visited: string[], lastVisited: 'fase1'|'fase2'|'fase3'|null }`.
- **Estado da Fase 01 (`state` em `js/fase1/theodoliteApp.js`)**: `{ D (5..80 m), H (4..60 m), hi (1.0..2.0 m), alphaDeg (0..82°), lockToRoof, showZenith, showTrig, showGrid }`.
- **Matriz de altitudes da Fase 03 (`TerrainModel`)**: `Float32Array(60 * 60)` (`idx = j * 60 + i`, `120 × 120 m`, cotas em `[0, 42] m`).
- **Cortes da Fase 03 (`state` em `js/main.js`)**: `A-A'` Oeste→Leste em `Y = posAA * 120 m`; `B-B'` Sul→Norte (`v: 1 → 0`) em `X = posBB * 120 m`.
- **Edificação (`BuildingLibrary.items[]`)**: `{ id, name, polygon, area, perimeter, floors, floorHeight, color, x, y, rotation, z, transparent3d, supportMode, plateauMargin, slopeRatio, hasPlateau }`.

## O que já está funcionando
- **Menu Inicial Gamificado (`index.html`)**: trilha horizontal responsiva das 3 Fases, fundo com curvas de nível SVG, progresso `Fases exploradas: X/3` e selo `Última visitada` via `localStorage`.
- **Fase 01 (`fase1-teodolito.html`)**: cena Canvas 2D em escala métrica 1:1 com arrasto direto de `D`, `H` e `α`, trava de mira no topo, ângulo zenital `Z = 90° - α`, destaque Sen/Cos/Tan, grade métrica e Laboratório de Fórmulas ao vivo.
- **Fase 03 (`fase3-planialtimetria.html`)**: laboratório 3D/2D completo preservado intacto com botão `← Menu de Fases` na Top Bar, escultura, curvas, cortes hachurados, balanço de terra, edificações com apoios (`Livre`/`Embasamento`/`Pilotis`), platô automático e exportação `.stl`/`.png`.

## Pendências / Pontos de Atenção
- **Fase 02 (`Planimetria & Marco`)**: marcada como *Em construção* no Hub; pronta para ser implementada como próxima etapa.
- **Modularização dos arquivos legados da Fase 03 (Regra 1)**: futuramente mover `styles.css` para `css/` e dividir `main.js`, `view2d.js`, `view3d.js` e `viewProfile.js` abaixo de 400 linhas.
- **Validação visual automatizada**: `chrome_devtools` MCP indisponível neste ambiente (`npx` fora do `PATH`); testar manualmente em `http://localhost:8081/`.
