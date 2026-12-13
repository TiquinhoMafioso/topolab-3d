# ESTADO_ATUAL — TopoLab 3D

> Última atualização: 13/12/2026

## Árvore de Arquivos e Pastas
```text
Terreno interativo/
├── ESTADO_ATUAL.md
├── index.html          (429 linhas)
├── server.ps1          (83 linhas)
├── styles.css          (1222 linhas — pendente modularizar em css/)
└── js/
    ├── challenges.js   (181 linhas)
    ├── exporter.js     (345 linhas)
    ├── main.js         (504 linhas — pendente dividir ≤ 400 linhas)
    ├── marchingSquares.js (241 linhas)
    ├── terrain.js      (346 linhas)
    ├── view2d.js       (737 linhas — pendente dividir ≤ 400 linhas)
    ├── view3d.js       (804 linhas — pendente dividir ≤ 400 linhas)
    └── viewProfile.js  (507 linhas — pendente dividir ≤ 400 linhas)
```

## Módulos em `js/`
- `js/terrain.js`: Modelo altimétrico 60×60, presets de relevo, escultura (Escavar/Aterrar/Aplainar), perfis A-A'/B-B', cálculo de volumes e rampa hipsométrica.
- `js/marchingSquares.js`: Extração de isolinhas (curvas mestras encadeadas e intermediárias) sobre a matriz de altitudes.
- `js/challenges.js`: Regras e avaliação em tempo real dos desafios didáticos (Platô de Edificação e Acesso em Rampa).
- `js/exporter.js`: Geração e download de malha 3D sólida em `.stl` binário e prancha técnica 2D em `.png`.
- `js/view3d.js`: Visualizador Three.js com projeção dinâmica (tintura hipsométrica + curvas), planos de corte, grade e sobreposição dos desafios.
- `js/view2d.js`: Planta baixa topográfica 2D em Canvas com curvas de nível, setas de corte, legenda ao vivo, escala e escultura direta.
- `js/viewProfile.js`: Cortes topográficos A-A' e B-B' com terreno natural tracejado, editado sólido, hachuras de Corte/Aterro e leitura interativa.
- `js/main.js`: Orquestração do estado global, Top Bar, barra lateral, balanço de terra, dica didática e sincronização dos 4 painéis.

## Estruturas de Dados Compartilhadas
- **Matriz de altitudes (`TerrainModel`)**: `Float32Array(60 * 60)` linearizada em `idx = j * 60 + i`, onde `i` (`u ∈ [0,1]`) é Oeste→Leste e `j` (`v ∈ [0,1]`) é Norte→Sul (`originalHeights` vs. `heights`).
- **Escala do terreno**: `GRID_SIZE = 60`, `WORLD_SIZE = 120 m` (120×120 m, célula de `~2,03 m`), cotas em `[0, 42] m`.
- **Estado global (`state` em `js/main.js`)**: `{ tool, brushRadius, brushIntensity, posAA, posBB, contourInterval, mode, rampSlopeLimit }`.
  - `posAA ∈ [0,1]`: posição Norte→Sul do corte longitudinal `A-A'` (Oeste→Leste).
  - `posBB ∈ [0,1]`: posição Oeste→Leste do corte transversal `B-B'` (Sul→Norte, `v: 1 → 0`; cruzamento `A-A'` em `1 - posAA`).
- **Estatísticas (`terrain.getStats()`)**: `{ minH, maxH, maxU, maxV, minU, minV, cutVol, fillVol, netVol, totalVol }` (volumes em `m³`, `netVol = cutVol - fillVol`).
- **Curvas (`extractContours`)**: `Array<{ level, isMaster, segments, polylines }>` em coordenadas normalizadas `[0, 1]`, compartilhada entre `View2D` e textura 3D de `View3D`.

## O que já está funcionando
- Interface técnica clara (`#f5f7fa`), Top Bar com modos/desafios/modal de guia e barra lateral em 4 blocos numerados.
- Escultura sincronizada em tempo real (3D e 2D), balanço de terra (`m³`) com barra proporcional e Dica Didática dinâmica.
- Projeção de tintura hipsométrica e curvas de nível na superfície 3D + controles discretos no Painel 1.
- Planta 2D com setas arquitetônicas de visada (`A-A'`, `B-B'`), legenda ao vivo e sobreposição de desafios.
- Cortes `A-A'` (Oeste-Leste) e `B-B'` (Sul-Norte) com hachuras diagonais vermelha (`CORTE (-)`) e azul (`ATERRO (+)`) e extremos de escavação/aterro.
- Exportação `.stl` binário (bloco estanque) e prancha 2D `.png`.

## Pendências / Pontos de Atenção
- **Modularização (Regra 1)**: mover `styles.css` para `css/` (dividido por responsabilidade) e quebrar `view3d.js`, `view2d.js`, `viewProfile.js` e `main.js` para ficarem abaixo de 400 linhas.
- **Git (Regra 3)**: pasta ainda não está inicializada como repositório Git (`git init` + commit inicial recomendados antes da modularização).
- **Validação visual automatizada**: `chrome_devtools` MCP indisponível neste ambiente (`npx` fora do `PATH`); validação no navegador depende de inspeção manual em `http://localhost:8081/`.
