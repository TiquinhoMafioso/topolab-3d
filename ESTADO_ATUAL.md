# ESTADO_ATUAL — TopoLab 3D

> Última atualização: 13/12/2026 (Último commit Git: `ada069d` — Backup antes do redesign visual da Fase 01)

## Árvore de Arquivos e Pastas
```text
Terreno interativo/
├── ESTADO_ATUAL.md
├── index.html                    (210 linhas — Hub / Menu de Fases)
├── fase1-teodolito.html          (210 linhas — Fase 01: Trigonometria & Teodolito)
├── fase2-planimetria.html        (201 linhas — Fase 02: Planimetria & Marco)
├── fase3-planialtimetria.html    (617 linhas — Fase 03: Planialtimetria 3D)
├── server.ps1                    (83 linhas)
├── styles.css                    (1257 linhas — estilos da Fase 03; pendente dividir em css/)
├── css/
│   ├── buildings.css             (380 linhas)
│   ├── fase1.css                 (370 linhas)
│   ├── fase2.css                 (241 linhas)
│   └── hub.css                   (364 linhas)
└── js/
    ├── hub.js                    (92 linhas)
    ├── fase1/
    │   ├── theodoliteApp.js      (191 linhas)
    │   ├── theodoliteCanvas.js   (239 linhas)
    │   ├── theodoliteDraw.js     (392 linhas)
    │   └── theodoliteOverlay.js  (359 linhas)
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
- `js/hub.js`: Persistência de progresso das 3 fases no `localStorage` (`recordPhaseVisit`) e hidratação do Menu Inicial.
- `js/fase1/theodoliteApp.js`: Controlador da Fase 01 (sliders, trava exata de mira no topo sem erro de arredondamento, switches e Laboratório de Fórmulas).
- `js/fase1/theodoliteCanvas.js`: Viewport 1:1 com auto-enquadramento dinâmico suave (~70% da cena), grade adaptativa e arrasto direto de `D`, `H` e `α`.
- `js/fase1/theodoliteDraw.js`: Ambientação arquitetônica da Fase 01 (céu diurno, solo com grama e subsolo hachurado, prédio com térreo/janelas/platibanda, teodolito detalhado e silhueta humana).
- `js/fase1/theodoliteOverlay.js`: Triângulo retângulo com rótulos externos sem colisão (`L`, `Δh`, `hᵢ`, `D`, `α`, `Z`) e Visor Circular da Luneta ao vivo com fios estadimétricos.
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
- **Fase 01 (`state` em `js/fase1/theodoliteApp.js`)**: `{ D (5..80 m), H (4..60 m), hi (1.0..2.0 m), alphaDeg (0..82°), lockToRoof, showZenith, showTrig, showGrid }`.
- **Fase 02 (`state` em `js/fase2/planimetryApp.js`)**: `{ marco: { E, N }, points: [{ E, N }], selectedLegIdx, showAzimuths, showProjections, closePolygon, snapGrid }`.
  - Levantamento (`buildTraverseSurvey`): `{ vertices: [{ label, E, N, isMarco }], legs: [{ label, az, bearing, distance, dE, dN, isClosing }], isClosed, perimeter, gauss: { areaM2, areaHa, sumEN, sumNE, diff } }`.
- **Fase 03 (`TerrainModel` & `BuildingLibrary`)**: `Float32Array(60 * 60)` (`120 × 120 m`, `[0, 42] m`), cortes `A-A'` (Oeste→Leste) e `B-B'` (Sul→Norte, `v: 1 → 0`), edificações com `supportMode`, `plateauMargin`, `slopeRatio` e `hasPlateau`.

## O que já está funcionando
- **Trilha completa das 3 Fases no Hub (`index.html`)**: todas as 3 fases ativas, barra `Fases exploradas: X/3` e selo `Última visitada` via `localStorage`.
- **Fase 01 (`fase1-teodolito.html`)**: Teodolito 1:1 com auto-zoom suave, céu diurno, subsolo hachurado, silhueta humana (`1,72 m`), Visão da Luneta ao vivo (retículo estadimétrico + `ALVO NO TOPO`), rótulos sem colisão e Laboratório de Fórmulas com precisão exata (`Δh + hᵢ = H`).
- **Fase 02 (`fase2-planimetria.html`)**: Prancheta Cartesiana `E × N` (pan, zoom, clique para lançar, arrasto com snap `1 m`), Marco `M₀` editável, lançamento por Azimute/Distância, lote exemplo de 4 vértices, arcos de Azimute, projeções `ΔE`/`ΔN`, caderneta clicável e Fórmula de Gauss (Shoelace) ao vivo.
- **Fase 03 (`fase3-planialtimetria.html`)**: Planialtimetria 3D/2D completa com curvas, cortes hachurados, balanço de terra, edificações com apoios (`Livre`/`Embasamento`/`Pilotis`), platô automático e exportação `.stl`/`.png`.

## Pendências / Pontos de Atenção
- **Modularização dos arquivos legados da Fase 03 (Regra 1)**: futuramente mover `styles.css` para `css/` e dividir `main.js`, `view2d.js`, `view3d.js` e `viewProfile.js` abaixo de 400 linhas.
- **Validação visual automatizada**: `chrome_devtools` MCP indisponível neste ambiente (`npx` fora do `PATH`); testar manualmente em `http://localhost:8081/`.
