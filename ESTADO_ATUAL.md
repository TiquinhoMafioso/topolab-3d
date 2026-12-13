# ESTADO_ATUAL — TopoLab 3D

> Última atualização: 13/12/2026 (Commit base Git: `d61b6e7`)

## Árvore de Arquivos e Pastas
```text
Terreno interativo/
├── ESTADO_ATUAL.md
├── index.html
├── server.ps1
├── styles.css              (pendente modularizar em css/)
├── css/
│   └── buildings.css       (356 linhas)
└── js/
    ├── buildingEditor.js   (385 linhas)
    ├── buildings.js        (396 linhas)
    ├── challenges.js       (181 linhas)
    ├── exporter.js         (345 linhas)
    ├── main.js             (pendente dividir ≤ 400 linhas)
    ├── marchingSquares.js  (241 linhas)
    ├── terrain.js          (346 linhas)
    ├── view2d.js           (pendente dividir ≤ 400 linhas)
    ├── view3d.js           (pendente dividir ≤ 400 linhas)
    └── viewProfile.js      (pendente dividir ≤ 400 linhas)
```

## Módulos em `js/`
- `js/terrain.js`: Modelo altimétrico 60×60, presets de relevo, escultura (Escavar/Aterrar/Aplainar), perfis A-A'/B-B', cálculo de volumes e rampa hipsométrica.
- `js/marchingSquares.js`: Extração de isolinhas (curvas mestras encadeadas e intermediárias) sobre a matriz de altitudes.
- `js/challenges.js`: Regras e avaliação em tempo real dos desafios didáticos (Platô de Edificação e Acesso em Rampa).
- `js/exporter.js`: Geração e download de malha 3D sólida em `.stl` binário e prancha técnica 2D em `.png`.
- `js/buildings.js`: Biblioteca `BuildingLibrary` e geometria de edificações (área/perímetro, rotação local→mundo `[0..120] m`, cota do terreno sob projeção e interseção exata com os cortes `A-A'` e `B-B'`).
- `js/buildingEditor.js`: Modal "Estúdio de Volumetria" com prancheta 2D em Canvas (`40×40 m`, snap `1 m`), retângulo rápido, métricas ao vivo e parâmetros de pavimentos/cor.
- `js/view3d.js`: Visualizador Three.js com projeção dinâmica (tintura + curvas), planos de corte, grade, sobreposição de desafios e extrusão 3D das edificações (`ExtrudeGeometry` + `EdgesGeometry`).
- `js/view2d.js`: Planta baixa topográfica 2D com curvas de nível, setas de corte, legenda ao vivo, projeção das edificações (`N.P.`) e arrasto direto para reposicionar volumes.
- `js/viewProfile.js`: Cortes topográficos `A-A'` e `B-B'` com terreno natural tracejado, editado sólido, hachuras de Corte/Aterro e secções transversais dos edifícios com lajes por pavimento.
- `js/main.js`: Orquestração do estado global, Top Bar, barra lateral (blocos 1–5), balanço de terra, desafios, edificações e sincronização dos 4 painéis.

## Estruturas de Dados Compartilhadas
- **Matriz de altitudes (`TerrainModel`)**: `Float32Array(60 * 60)` linearizada em `idx = j * 60 + i` (`i/u`: Oeste→Leste, `j/v`: Norte→Sul; `originalHeights` vs. `heights`).
- **Escala do terreno**: `GRID_SIZE = 60`, `WORLD_SIZE = 120 m` (célula `~2,03 m`), cotas em `[0, 42] m`.
- **Estado global (`state` em `js/main.js`)**: `{ tool, brushRadius, brushIntensity, posAA, posBB, contourInterval, mode, rampSlopeLimit }`.
  - `A-A'`: Oeste→Leste em `Y = posAA * 120 m`.
  - `B-B'`: Sul→Norte (`v: 1 → 0`) em `X = posBB * 120 m` (cruzamento `A-A'` em `1 - posAA`).
- **Edificação (`BuildingLibrary.items[]`)**: `{ id, name, polygon: [{x,y}], area, perimeter, floors (1..6), floorHeight (3.0m), color, x (0..120), y (0..120), rotation (0..360°), z (cota de soleira), transparent3d }`.
- **Secção de edifício no corte (`getSectionBuildingSlices`)**: `{ id, name, color, selected, t0, t1, zBase, zTop, floors, floorHeight }`.
- **Curvas (`extractContours`)**: `Array<{ level, isMaster, segments, polylines }>` em `[0, 1]`, compartilhada entre `View2D` e textura 3D de `View3D`.

## O que já está funcionando
- Repositório Git inicializado com ponto de restauro (`d61b6e7`) e correção do corte visual no topo da barra lateral esquerda.
- Interface técnica clara (`#f5f7fa`), Top Bar com modos/desafios/modal de guia, balanço de terra (`m³`) + Dica Didática e exportação `.stl` / `.png`.
- Projeção de tintura hipsométrica e curvas de nível na malha 3D, setas de visada + legenda ao vivo na Planta 2D e hachuras diagonais de Corte/Aterro nos cortes `A-A'` e `B-B'`.
- **Volumes de Edificações (Passo 1)**: Estúdio de Volumetria (`40×40 m`, snap `1 m`, polígono livre ou retângulo rápido), secção `5. EDIFICAÇÕES` com lista e controles de implantação (X/Y, arrasto na Planta 2D, rotação 0–360°, Cota de Soleira Z com atalhos Cota Média/Máxima/Mínima, Transparência no 3D) e sincronização ao vivo no 3D, na Planta 2D e nos Cortes `A-A'` e `B-B'` com lajes internas.

## Pendências / Pontos de Atenção
- **Modularização dos arquivos legados (Regra 1)**: futuramente mover `styles.css` para `css/` e dividir `view3d.js`, `view2d.js`, `viewProfile.js` e `main.js` abaixo de 400 linhas (sugerir commit Git antes).
- **Validação visual automatizada**: `chrome_devtools` MCP indisponível neste ambiente (`npx` fora do `PATH`); testar manualmente em `http://localhost:8081/`.
