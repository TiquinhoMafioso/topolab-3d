# ESTADO_ATUAL — TopoLab 3D

> Última atualização: 22/12/2026 (Último commit Git: `c41452b` — Backup antes de adicionar aviso do Prof. Netúlio ao abrir Passo a Passo)

## Árvore de Arquivos e Pastas
```text
Terreno interativo/
├── ESTADO_ATUAL.md
├── index.html                    (227 linhas — Menu Principal Caderneta sem navbar: bloqueio síncrono `hub-skip-cover` + Capa 3D + Carimbo + Ranking + 4 Fases)
├── altimetria-exercicios.html    (195 linhas — Fase 02 (1º acesso): Caderno Espiral de Altimetria + Farol com Cota A/hᵢ, 2 inputs, Ver em 3D, aba dupla e aviso Passo a Passo)
├── altimetria-lab.html           (115 linhas — Fase 02 (opcional): TopoLab 3D Resolução Prática em estilo caderno + croqui SVG animado nos 3 modos + registro de aba)
├── altimetria-pratica.html       (258 linhas — Fase 02: Prática 3D em Colinas com Marco RN, Serviço Completo 2 campos, Croqui 3D, comemoração Netúlio e HUD mobile MOBA)
├── altimetria-revisao.html       (185 linhas — Fase 02: Treino Rápido — Mira "E", Ré/Vante, Ocular FS/FM/FI, K=100, Taqueometria Inclinada 3D, i%, 2 Desafios + registro de aba)
├── escritorio.html               (346 linhas — Hub Escritório / Modo Carreira em manutenção)
├── fase1-exercicios.html         (190 linhas — Fase 01 (1º acesso): Caderno Espiral + Visualizador 3D inline + Micromissões + Calculadora + Bloco de Notas + aba dupla + aviso Passo a Passo)
├── fase1-pratica.html            (244 linhas — Fase 01: Prática 3D sem Top Bar fixa, Modo Croqui 3D [B], comemoração Netúlio, troca com mapa, vinheta e HUD mobile MOBA)
├── fase1-revisao.html            (181 linhas — Fase 01: Treino Rápido + Ordens de Serviço + Conversões GMS/unidades + Desafios após 10 acertos + registro de aba)
├── fase1-teodolito.html          (97 linhas — Fase 01 (opcional): TopoLab 3D em estilo caderno + croqui, passo a passo + registro de aba)
├── fase2-planimetria.html        (202 linhas — Fase 03 (visual): Planimetria & Marco; arquivo mantido sem renomear)
├── fase2-revisao.html            (174 linhas — Fase 03 (visual): Treino Rápido + Ordens de Serviço + Desafios Senos/Cossenos + Consulta 6 abas + registro de aba)
├── fase3-planialtimetria.html    (618 linhas — Fase 04 (visual): Planialtimetria 3D; arquivo mantido sem renomear)
├── pesquisa.html                 (111 linhas — Painel de Pesquisa Científica ADM: 4 blocos analíticos, 2D vs 3D, aviso ADM oculto e CSV/JSON anonimizado)
├── sql/
│   ├── add_best_streak.sql       (6 linhas — adiciona coluna `best_streak` em `profiles` para coluna MELHOR SEQ. no Ranking; rodar no SQL Editor)
│   └── exercise_attempts.sql     (53 linhas — schema Supabase + GRANT + RLS idempotente; rodar no SQL Editor do Supabase)
├── server.ps1                    (83 linhas)
├── styles.css                    (1257 linhas — estilos da Fase 03; pendente dividir em css/)
├── css/
│   ├── altimetria.css            (342 linhas — retículo K=100 FS/FM/FI, seletor Teodolito/Nível, caixa hᵢ, barra Estagiário e botão Gritar [G])
│   ├── auth.css                  (351 linhas — badge Perfil/Ranking/ADM, modal limpo Entrar/Criar Conta, toggle olho e `.input-error`)
│   ├── buildings.css             (380 linhas)
│   ├── company.css               (153 linhas — badge da empresa na Top Bar e modal Meu Escritório)
│   ├── croqui3dViewer.css        (137 linhas — botão Ver em 3D/2D compacto, `.is-3d-active` sem borda tracejada, máscara esfumada, Ver Mira e dual-input)
│   ├── exDeskTools.css           (269 linhas — TopoCalc FX retrô cinza-pedra fosco + Bloco de Notas manteiga/kraft)
│   ├── fase1.css                 (257 linhas — tema escuro ardósia compartilhado com escritorio.html)
│   ├── fase1Exercises.css        (270 linhas — tema Base de Corte #2F4D47, folha espiral pautada e botões/carimbos de caderneta)
│   ├── fase1Lab.css              (160 linhas — caderneta lateral + folha espiral pautada do TopoLab 3D Fases 01/02 com `[hidden]` defensivo)
│   ├── fase1Practice.css         (315 linhas — HUD 3D, alerta trena inclinada Dᵢ, tela cheia, nivelamento 3D e ocular/LCD)
│   ├── fase2.css                 (241 linhas)
│   ├── fieldCompletionFx.css     (158 linhas — comemoração animada do Prof. Netúlio, botões finais da caderneta e overlay de vinheta fechando)
│   ├── fieldLoadingScreen.css    (210 linhas — legado R.E.P.O., substituído por fieldTransition.css)
│   ├── fieldTransition.css       (178 linhas — moldura de folha `.field-transition-map-frame` sobre a mesa/caderno + etiquetas opacas no rodapé)
│   ├── helpModal.css             (108 linhas — layout didático espaçado em 4 blocos dos modais "Preciso de ajuda?" nas 3 revisões)
│   ├── hub.css                   (296 linhas — grade 4/2/1 simétrica sem escadinha, botão Prática em 1 linha, rodapé ADM uniforme nas 4 fases)
│   ├── hubMascot.css             (195 linhas — widget Prof. Netúlio no canto inferior direito, animações CSS por `data-mood`, `.is-poked` e FAB)
│   ├── hubNotebook.css           (320 linhas — fundo verde Base de Corte #2F4D47, caderno espiral SVG metálica e fichas das 4 Fases)
│   ├── hubRanking.css            (160 linhas — placar/pódio horizontal do Ranking no Menu Principal + modal suave de recomendação 3D)
│   ├── levelingNotebook.css      (141 linhas — modal de Nivelamento 3D estilo prancheta + Base de Corte #243A35 + cursores data-cursor)
│   ├── missionTracker.css        (204 linhas — faixa de Micromissões, transição suave e estrelinhas adesivas douradas no caderno)
│   ├── mobileHud.css             (275 linhas — HUD mobile touch estilo MOBA, canvas 100vw×100dvh, separação Desktop/Mobile, Briefing compacto e rótulos em micro-pílula)
│   ├── notebook.css              (309 linhas — caderno espiral pautado, recibo e mini calculadora)
│   ├── notebookCoverLogin.css    (241 linhas — Capa Fechada verde limpa, `hub-skip-cover` anti-flash, @keyframes 3D com 3 folhas e Carimbo Técnico)
│   ├── office.css                (144 linhas — Hub 3D 1ª pessoa da mesa, tooltips, mural e ligações)
│   ├── pauseNotebook.css         (231 linhas — Menu ESC caderneta espiral autêntica, pílula HUD minimalista, pílula de retravamento e bloco ADM)
│   ├── research.css              (371 linhas — legado dashboard acadêmico)
│   ├── researchDashboard.css     (110 linhas — relatório técnico/caderno do Painel de Pesquisa ADM)
│   ├── sketchMode3d.css          (122 linhas — etiquetas manuscritas projetadas, cartão compacto Mira K=100, subscritos e faixa HUD do Modo Croqui 3D)
│   ├── smartExercise.css         (116 linhas — checklist de variedade, selo Prioridade/Dominado, trava Boomerang e micro-banner Prof. Netúlio)
│   ├── stepsWarningModal.css     (89 linhas — modal de confirmação do Prof. Netúlio antes de abrir o Passo a Passo e bloquear pontos)
│   ├── streakFeedback.css        (159 linhas — tiers de sequência 0–4, animações pop/shake, textos flutuantes e banners de marco)
│   ├── studentSummary.css        (80 linhas — modal "Meu Desempenho" em estilo ficha de caderno)
│   ├── studyFlow.css             (95 linhas — pílulas Respiro Mental / Revisão Ativa, etiqueta tracejada `X em revisão` e cartão de equação)
│   ├── tabIntegrityGuard.css     (65 linhas — banner discreto de caderno do Prof. Netúlio e selo `Modo Treino (0 pts)` para detecção de aba dupla)
│   ├── trigReview.css            (340 linhas — Treino Rápido sem moldura no croqui, carimbo Desafio à esquerda, botões escolha rápida e Modal Ajuda)
│   └── walkie.css                (392 linhas — HUD do Walkie-Talkie de campo, destaque âmbar `.walkie-briefing`, chamada insistente e conversa)
└── js/
    ├── activeRecallQueue.js      (187 linhas)
    ├── authUi.js                 (364 linhas)
    ├── company.js                (344 linhas)
    ├── companyUi.js              (284 linhas)
    ├── croqui3dSketchProps.js    (216 linhas)
    ├── croqui3dViewer.js         (313 linhas)
    ├── fieldCompletionFx.js      (147 linhas)
    ├── fieldTransition.js        (221 linhas)
    ├── fieldTransitionAudio.js   (166 linhas)
    ├── helpModalRenderer.js      (35 linhas)
    ├── hub.js                    (327 linhas)
    ├── hubMascot.js              (238 linhas)
    ├── hubRanking.js             (150 linhas)
    ├── mentalBreatherDrills.js   (198 linhas)
    ├── missionTracker.js         (299 linhas)
    ├── mobileControls.js         (220 linhas)
    ├── mobileHudIcons.js         (48 linhas)
    ├── noContextMenu.js          (26 linhas)
    ├── notebookCoverLogin.js     (240 linhas)
    ├── phaseLocks.js             (100 linhas)
    ├── researchDashboard.js      (174 linhas)
    ├── researchTelemetry.js      (268 linhas)
    ├── smartExerciseEngine.js    (235 linhas)
    ├── smartExerciseUi.js        (85 linhas)
    ├── stepsWarningModal.js      (99 linhas)
    ├── streakFeedback.js         (188 linhas)
    ├── studentSummaryModal.js    (95 linhas)
    ├── supabaseClient.js         (394 linhas)
    ├── tabIntegrityGuard.js      (168 linhas)
    ├── topoBg.js                 (218 linhas)
    └── userStorage.js            (68 linhas)
    ├── office/
    │   ├── officeApp.js          (308 linhas)
    │   ├── officeScene.js        (391 linhas)
    │   └── officeSprites.js      (192 linhas)
    ├── fase1/
    │   ├── badNorthCharacter.js  (384 linhas)
    │   ├── biomes.js             (235 linhas)
    │   ├── buildingBuilder3d.js  (294 linhas)
    │   ├── contracts.js          (92 linhas)
    │   ├── exerciseGenerator.js  (274 linhas)
    │   ├── exercisesApp.js       (396 linhas)
    │   ├── islandBiomes.js       (215 linhas)
    │   ├── islandMeshBuilder.js  (333 linhas)
    │   ├── paperAudio.js         (392 linhas)
    │   ├── pixelCharacter.js     (306 linhas)
    │   ├── pixelTextures.js      (315 linhas)
    │   ├── pocketCalc.js         (72 linhas)
    │   ├── practiceApp.js        (396 linhas)
    │   ├── practiceLeveling.js   (379 linhas)
    │   ├── practiceNotebook.js   (400 linhas)
    │   ├── practicePauseMenu.js  (398 linhas)
    │   ├── practicePlayer.js     (226 linhas)
    │   ├── practiceProps.js      (364 linhas)
    │   ├── practiceScene.js      (383 linhas)
    │   ├── practiceTerrains.js   (319 linhas)
    │   ├── scene25d.js           (388 linhas)
    │   ├── scene25dProps.js      (259 linhas)
    │   ├── sciCalc.js            (186 linhas)
    │   ├── scopeView.js          (40 linhas)
    │   ├── sketchAnimator.js     (366 linhas)
    │   ├── sketchCameraInput.js  (71 linhas)
    │   ├── sketchDoodleActors.js (226 linhas)
    │   ├── sketchDoodles.js      (361 linhas)
    │   ├── sketchDraw.js         (341 linhas)
    │   ├── sketchHighlights.js   (226 linhas)
    │   ├── sketchMode3d.js       (381 linhas)
    │   ├── sketchModeLabels.js   (109 linhas)
    │   ├── sketchTargets.js      (206 linhas)
    │   ├── sketchWaveShader.js   (179 linhas)
    │   ├── svgSketchAnimator.js  (277 linhas)
    │   ├── theodoliteApp.js      (240 linhas)
    │   ├── tribrach3d.js         (347 linhas)
    │   ├── tribrachBackdrop.js   (202 linhas)
    │   ├── trigConversionDrills.js (178 linhas)
    │   ├── trigDrillGenerator.js (398 linhas)
    │   ├── trigOverlay.js        (250 linhas)
    │   ├── trigReviewApp.js      (384 linhas)
    │   ├── trigReviewData.js     (271 linhas)
    │   ├── walkieBriefings.js    (144 linhas)
    │   ├── walkieDialogues.js    (312 linhas)
    │   └── walkieTalkie.js       (392 linhas)
    ├── field3d/
    │   ├── fieldLoadingScreen.js (337 linhas)
    │   └── treeGenerator.js      (319 linhas)
    ├── altimetria/
    │   ├── altimetryApp.js              (398 linhas)
    │   ├── altimetryCroqui3d.js         (315 linhas)
    │   ├── altimetryDrillGenerator.js   (316 linhas)
    │   ├── altimetryExerciseGenerator.js (201 linhas)
    │   ├── altimetryExercisesApp.js     (399 linhas)
    │   ├── altimetryLabApp.js           (204 linhas)
    │   ├── altimetryLabDraw.js          (150 linhas)
    │   ├── altimetryLevelSymbolSvg.js   (35 linhas)
    │   ├── altimetryLevelingCroqui3d.js (258 linhas)
    │   ├── altimetryLighthouseExercise.js (183 linhas)
    │   ├── altimetryMiraSvg.js          (121 linhas)
    │   ├── altimetryMission.js          (303 linhas)
    │   ├── altimetryNotebook.js         (250 linhas)
    │   ├── altimetryReviewApp.js        (391 linhas)
    │   ├── altimetryReviewData.js       (189 linhas)
    │   ├── altimetryScene.js            (400 linhas)
    │   ├── altimetrySketchGeometry.js   (234 linhas)
    │   ├── altimetrySketchHighlights.js (183 linhas)
    │   ├── altimetrySketchLabels.js     (148 linhas)
    │   ├── altimetrySketchMode3d.js     (192 linhas)
    │   ├── altimetryTacheoCroqui3d.js   (228 linhas)
    │   ├── altimetryTacheoQuotaReview.js (140 linhas)
    │   ├── altimetryTape.js             (124 linhas)
    │   ├── altimetryValidation.js       (134 linhas)
    │   ├── distantLighthouse3d.js       (205 linhas)
    │   ├── gentleHillsTerrain.js        (230 linhas)
    │   ├── hillsProps.js                (198 linhas)
    │   ├── internAi.js                  (385 linhas)
    │   ├── internCharacter3d.js         (279 linhas)
    │   ├── internWaterFx.js             (155 linhas)
    │   └── miraRod3d.js                 (282 linhas)
    ├── fase2/
    │   ├── planimetryApp.js           (274 linhas)
    │   ├── planimetryCanvas.js        (248 linhas)
    │   ├── planimetryDraw.js          (320 linhas)
    │   ├── planimetryDrillGenerator.js (304 linhas)
    │   ├── planimetryLawDrills.js     (256 linhas)
    │   ├── planimetryMath.js          (168 linhas)
    │   ├── planimetryReviewApp.js     (323 linhas)
    │   └── planimetryReviewData.js    (193 linhas)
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
- `js/activeRecallQueue.js`: Motor compartilhado de Fluxo de Estudo (`createStudyFlow` + `createStudyFlowUi`) persistido por usuário via `userStorage.js`, gerenciando a Fila de Repetição Inteligente (Active Recall com `waitRounds = 2–3`, bônus de domínio sem ajuda) e o gatilho de Respiro Mental (após 2 erros seguidos, após Desafio ou a cada ~7 questões, com cooldown de 4).
- `js/missionTracker.js`: Motor compartilhado de Micromissões / Ordens de Serviço (`createMissionTracker`) persistido por usuário via `userStorage.js`, com modo `'certification'` (3 missões sequenciais somando 10 levantamentos reais de certificação com bônus de pontos e atalho para a Prática 3D) e modo `'contracts'` (ordens rotativas sem repetir a anterior), transição automática para a próxima missão (`2,2 s` ou `3 s` na Certificação 3/3, cancelada se o aluno avançar antes), fileira de estrelinhas adesivas douradas (`starsCount`, até 10 individuais e selo `★ ×N` a partir de 11+) com animação de carimbo, áudio próprio via Web Audio API e bônus de pontos integrado ao perfil.
- `js/mobileHudIcons.js`: Biblioteca enxuta de ícones SVG técnicos lineares (`stroke="currentColor"`, `viewBox="0 0 24 24"`) para o HUD mobile da Prática 3D (Interagir, Trena/Mira, Luneta, Tripé, Caderneta, Croqui 3D, Reset Câmera, Pulo, D-pad fino e aviso de girar celular).
- `js/mobileControls.js`: Controlador touch estilo MOBA para as Práticas 3D (`fase1-pratica.html` e `altimetria-pratica.html`), ativado automaticamente em telas touch ou via `?mobile=1` no desktop: joystick virtual à esquerda (`WASD`) + arraste livre de câmera multi-touch independente (`pointerId`), arco de habilidades topográficas no canto inferior direito com estados contextuais, modo Ocular com sensibilidade `20%` e D-pad de ajuste fino (`▲ ▼ ◄ ►` toque/segurar) e overlay automático exigindo orientação paisagem.
- `js/mentalBreatherDrills.js`: Gerador de questões rápidas de Respiro Mental (`generateMentalBreather`) de cabeça em álgebra básica (`isolar x`), decimais/sinais (`Ré−Vante`, `ΔX/ΔY`) e `K = 100` / metade (`Fio Médio`).
- `js/streakFeedback.js`: Sistema compartilhado de feedback visual e sonoro de Recompensa & Sequência (`createStreakFeedback`): 5 tiers visuais (`0`, `1–2`, `3–4`, `5–9`, `10+`), textos flutuantes (`+X pts`, `🔥 N seguidos!`, `Sequência perdida`), transição explícita `💔 X → 0` com `shake`, banners de marco (`3`, `5`, `10`, `15`, `20`+) e áudio escalonado próprio via Web Audio API.
- `js/stepsWarningModal.js`: Modal de confirmação do **Prof. Netúlio** (`confirmRevealSteps()`) exibido antes de revelar o Passo a Passo nos Cadernos de Exercícios das Fases 01 e 02 quando a questão ainda vale pontos; inclui checkbox *"Não mostrar este aviso novamente"* persistido por usuário (`topolab_hide_steps_warning_<userId>`), botão primário `Voltar e tentar sozinho` (além de `Esc` / clique fora) e botão secundário `Exibir Passo a Passo (0 pts)`.
- `js/supabaseClient.js`: Cliente Supabase via CDN (`@supabase/supabase-js@2`) com login/cadastro por usuário+senha (`${username}@topolab.app`), suporte ADM (`is_admin = true` sem interferir no ranking ou `student_attempts`), sincronização de `unlocked_level`, `saveProgressAndScore`, `addBonusScore` (pontos de revisão sem alterar `completed_count`/`unlocked_level`), `fetchLeaderboard`, `logResearchAttempt` e `fetchAllResearchData`.
- `js/tabIntegrityGuard.js`: Detector leve de aba dupla via `BroadcastChannel('topolab_tab_guard_v1')` (`registerLabTab` nas páginas de Revisão/Laboratório com heartbeat `3s` + `pagehide`/`beforeunload`; `initExerciseTabGuard` nos Cadernos de Exercícios com `PING_LAB`, limpeza de abas inativas `> 7s`, persistência de `questionTainted` até o próximo exercício e banner discreto `Modo Treino (0 pts)` do Prof. Netúlio).
- `js/researchDashboard.js`: Controlador do Painel de Pesquisa (`pesquisa.html`) com guarda `is_admin`, 4 KPIs da turma, filtros por aluno/cenário, 2 gráficos Chart.js (Evolução da Precisão e Principais Causas de Erro), tabela detalhada e exportação CSV UTF-8 com anonimização determinística (`Aluno_01`, `Aluno_02`...).
- `js/authUi.js`: Badge compacto da Top Bar (`👤 Entrar / Criar Perfil` ou `👤 [Nome] | 🏆 Ranking`) e modal com separação limpa entre estado Logado (card + `Sair / Trocar de conta`), aba `Entrar` (apenas Usuário e Senha com mostrar/ocultar + atalho *"Não tem conta? Criar agora"*) e aba `Criar Conta` (Nome de Exibição, Usuário com normalização em tempo real, Senha, `Reescreva a Senha` com validação de coincidência e aviso acadêmico).
- `js/company.js`: Motor global do Escritório de Topografia (`localStorage['topolab_company_v1']`), cadastro inicial (`ownerName`, `isSetupDone`, `completeSetup`), feedbacks automáticos dos clientes (`feedbacks[]`, `unread`), 5 patentes, loja de 5 itens, avaliação Ranks S/A/B, ranking regional e resumo copiável.
- `js/companyUi.js`: Badge compacto da empresa na Top Bar de `escritorio.html` e modal *Meu Escritório* com 3 abas (*Perfil & Patente*, *Loja de Equipamentos* e *Classificação*).
- `js/croqui3dSketchProps.js`: Gerador procedural de texturas de papel com hachura a lápis (`terrain`, `wall`, `shade`, `tree` e sombras diagonais hachuradas), terreno contínuo cor de papel creme (`#EFE7D6`, sem grid), 4 árvores estilizadas de escala fora do plano de visada, teodolito e os 7 alvos arquitetônicos com contornos em grafite (`#3A3A3A`).
- `js/croqui3dViewer.js`: Visualizador 3D inline (`createCroqui3dViewer`) na estética "Croqui a Lápis" da Prática 3D (`THREE.Fog` creme `#EFE7D6`, planos translúcidos coral nos triângulos trigonométricos, ângulo reto `90°` ancorado no encontro de `D`, arcos `Z₁`/`Z₂` em raios distintos com anticolisão 2D de rótulos sem spoiler e transição suave perfil ↔ perspectiva 3D).
- `js/fieldCompletionFx.js`: Comemoração animada do **Prof. Netúlio** ao aprovar o relatório nas Práticas de Campo 3D (`showFieldCompletionMascot` com humor por Rank S/A/B, balão em papel creme, estrelinhas douradas e voz sintetizada), troca de terreno sobre o mapa sem flash (`transitionToNextTerrain`) e saída com efeito de vinheta fechando em direção ao centro (`navigateWithVignette`, respeitando `prefers-reduced-motion`).
- `js/fieldTransition.js`: Transição em moldura de folha sobre a mesa/caderno usando `assets/transition/mapa-fazenda-didatica.jpeg` (`2688×1512`) entrando da direita (`750 ms`), callback opcional `onMapCovered()` para trocar o cenário 3D sem flash por baixo do mapa, caminhonete percorrendo a estrada (~`2,5 s`) e pausa de `2,05 s` no desfecho 50/50 antes do fade-out (`450 ms`).
- `js/fieldTransitionAudio.js`: Sintetizador Web Audio API dedicado à transição do mapa (`playMapUnfold`, `startEngine`/`updateEngine`/`stopEngine` com cascalho, `playMudStuck`, `playTreeCrash` + folhas, `playMascotComment` estilo *Animal Crossing* e `stopAll()` imediato ao pular/concluir).
- `js/helpModalRenderer.js`: Renderizador compartilhado (`renderHelpModalContent`) dos 4 blocos didáticos espaçados (`.help-lead`, `.help-formula-card`, `.help-steps` numerado e `.help-example-card`) para os modais *"Preciso de ajuda?"* das 3 páginas de revisão, com suporte a overrides dinâmicos.
- `js/hub.js`: Menu Principal em estilo **Caderneta de Campo** com checklist `[✓] 0/4`, trilha das **4 Fases sempre visível**, Prática 3D 100% liberada nas Fases 01 e 02 com modal amigável de recomendação (`< 3` acertos), acesso ADM discreto ao Escritório (`#hub-office-link`) e Pesquisa no topo, controle ADM de bloqueio das Fases 02/03/04 e integração com `hubRanking.js` e `hubMascot.js`.
- `js/hubMascot.js`: Sistema de frequência diária estilo Duolingo no Menu Principal estrelado pelo **Prof. Netúlio ("Nenê")** com 6 humores (`neutro`, `feliz`, `debochado`, `cobrando`, `triste`, `bravo` em `assets/mascot/`), persistência isolada por usuário (`topolab_streak_v1`), clique interativo (`.is-poked` + easter egg `debochado`), modo minimizado em FAB (`🔥 X`) e barra de teste ADM / atalho `Alt + M`.
- `js/hubRanking.js`: Widget horizontal de **Ranking da Turma ao Vivo** exibido direto no Menu Principal acima da trilha de fases (Top 3 em pódio ouro/prata/bronze + 4º/5º compactos, posição do aluno logado fora do Top 5, CTA de login para convidados, skeleton/offline e sincronização automática via `onAuthChange`).
- `js/phaseLocks.js`: Persistência em nuvem (`app_settings` no Supabase + fallback `localStorage`) e guarda de rota (`enforcePhaseAccess`) para o ADM bloquear/liberar temporariamente F2 (`altimetria`), F3 (`fase2`) e F4 (`fase3`), preservando total compatibilidade com chaves legadas.
- `js/topoBg.js`: Gerador cartográfico procedural em Canvas (`Marching Squares` + suavização Chaikin) que renderiza curvas de nível reais sem cruzamentos em verde-ardósia (mestras e intermediárias) com cotas de altitude discretas nas bordas do Menu Principal.
- `js/userStorage.js`: Namespace isolado por usuário ativo (`::${userId}` ou `::guest` via `sessionStorage['topolab_active_uid_v1']`) para pontuações, sequências, desbloqueios e progresso do Hub, evitando qualquer empilhamento entre perfis no mesmo navegador.
- `js/office/officeSprites.js`: Gerador procedural de texturas e sprites 2D pixel-art (`NearestFilter`) para a mesa de madeira, piso, monitores, placa personalizada do escritório, plantas, 3 colegas trabalhando e pedestres/carros na rua.
- `js/office/officeScene.js`: Cena Three.js HD-2D em 1ª pessoa sentado na mesa com paralaxe suave no mouse, 4 objetos clicáveis (Papelada, Telefone com tremor/LED, Pasta de Alvarás e Caixa de Entrada com badge), colegas animados e janela panorâmica para a rua viva.
- `js/office/officeApp.js`: Controlador do Hub do Escritório em `escritorio.html` (modal de cadastro inicial, mural com 3 contratos, diálogo de ligação telefônica, abertura da Loja/Ranking, cartas de feedback e alternância limpa Mesa ↔ Campo 3D).
- `js/fase1/badNorthCharacter.js`: Topógrafo 3D procedural em estilo chibi / toy-art estilizado (~1,72 m, cabeça ~44% da altura, acabamento fosco): rosto amigável, capacete com lanterna, colete refletivo em V, rádio, mochila + rolo de planta, prancheta na mão esquerda, carretel de trena na mão direita, animações de caminhada/idle/pulo e ações interativas (`write`, `tape`, `install`) + skins `default`/`skin_eng`/`skin_neon`.
- `js/fase1/biomes.js`: Dicionário dos 4 cenários temáticos 2.5D (`campus`, `lighthouse`, `canyon`, `ruins`) com paletas pixel-art, geologia, edificações alvo e sorteio aleatório (`pickRandomBiome`).
- `js/fase1/buildingBuilder3d.js`: Construtor procedural de edificações 3D modulares em relevo com suporte a `showRoofMarker: false` (platibanda flush exatamente em `y = targetH` para o Modo Prática).
- `js/fase1/contracts.js`: Gerador de ordens de serviço da Fase 01 (cliente, título, descrição, pagamento base `R$ 180..360`, reputação `50..90` e contratos VIP `1,6×` quando `vip_license` comprado).
- `js/fase1/exerciseGenerator.js`: Gerador aleatório das 6 situações zenitais da Fase 01 (Dois Triângulos no meio, Terreno Plano com `hᵢ`, Teodolito Abaixo, Teodolito Acima, Nível do Topo `Z₁ = 90°` e Nível da Base `Z₂ = 90°`), diagnóstico específico de erros e resolução passo a passo.
- `js/fase1/exercisesApp.js`: Controlador do Caderno de Exercícios (`fase1-exercicios.html`) com sequência de acertos (`streak`), recorde, pontuação (`localStorage['topolab_f1_exercises_v1']`) e atalho opcional ao TopoLab 3D liberado após a 1ª tentativa ou *"Preciso de ajuda"*.
- `js/fase1/sketchAnimator.js`: Animador artesanal em 4 etapas do croqui no caderno: borracha escolar bicolor apagando o desenho anterior com farelos (no TopoLab 3D), lápis esboçando terreno/estrutura, caneta azul traçando linhas/arcos e escrita sequencial das cotas e dados com áudio sincronizado.
- `js/fase1/sketchDoodleActors.js`: Atores em estilo croqui a lápis para as animações engraçadas dos exercícios (topógrafo de palito com pausa pro café, gato, pombo e auxiliares de relevo).
- `js/fase1/sketchDoodles.js`: Loop ambiente raro (~1 vez por minuto) sobre o croqui dos exercícios com entradas/saídas naturais pelas bordas da folha (pombo chegando voando e gato escalando a torre pela lateral para dar o bote; pessoa entrando pela borda, tropeçando na ladeira e saindo andando; criança chegando com papelão, escorregando no barranco e saindo correndo).
- `js/fase1/sketchDraw.js`: Desenhador 2D em estilo croqui feito à mão (lápis grafite + caneta azul/vermelha) sobre folha pautada em 3 camadas (`sketch`, `geometry`, `labels`), com arcos `Z₁`/`Z₂`, linhas-guia sem sobreposição e suporte a `solvedLabel`.
- `js/fase1/sketchHighlights.js`: Destaques didáticos estilo marca-texto no croqui e no Passo a Passo — preenche os triângulos retângulos (verde/âmbar), desenha os arcos dos ângulos internos (`α₁`/`α₂` ou `β₁`/`β₂`), destaca os catetos opostos com seus valores em metros e formata os passos com tags de cores sincronizadas.
- `js/fase1/sketchCameraInput.js`: Helper compartilhado (`bindSketchCameraInput`) para o voo livre do Modo Croqui 3D nas Fases 01 e 02, com suporte nativo a Pointer Lock (`e.movementX/Y` com sensibilidade configurável e `requestPointerLock` no clique do canvas quando habilitado) + arraste normal quando destravado.
- `js/fase1/sketchMode3d.js`: Controlador do **Modo Croqui 3D ("Raio-X Didático")** na Fase 01 (`[B]`): dispara a onda radial de croqui a lápis a partir dos pés do topógrafo (`sketchWaveShader.js`, `0 → 92 m` em `1,1 s` e retorno em `0,75 s`); antes da primeira visada (`hasAimed === false`) desenha apenas o traçado vertical do Zênite e o plano horizontal tracejado sem etiquetas; após mirar na ocular, projeta o raio real da **última visada da luneta** (`aimZ`, `aimHz`) sobre a fachada do prédio alvo (`aimHitY = O.y + D·tan(90° − aimZ)`), ou raio tracejado âmbar de `20 m` com aviso `⚠️ Luneta fora do prédio alvo` se apontar para longe, mantendo `H = ?` até o topo real do prédio e voo criativo com retorno animado exato.
- `js/fase1/sketchModeLabels.js`: Projeção `3D → 2D` das etiquetas manuscritas sem sobreposição (uma única etiqueta `D` na horizontal, `Δh = ?` e `H = ?` separados, `hᵢ`, `Z₁`, `α`, sempre sem spoiler do gabarito) e faixa HUD inferior com atalhos de voo e botão `[B] Voltar ao Campo`.
- `js/fase1/sketchWaveShader.js`: Shader de onda radial (`material.onBeforeCompile`) com uniforms compartilhados (`uSketchOrigin`, `uSketchRadius`, `uSketchActive`): converte toda a cena (inclusive terreno verde texturizado, falésias, árvores, casinhas, prédio alvo, água, topógrafo e estagiário — excluindo apenas as linhas didáticas e anéis no chão) por luminância em papel croqui bege (`#efe7d6`–`#d0c4ad`) com hachura diagonal orgânica de grafite, granulação de papel, anel escuro na frente de onda e revelação progressiva de arestas (`EdgesGeometry`, `24°` na cena e `32°` suave nas peças principais dos personagens).
- `js/fase1/sketchTargets.js`: 7 estruturas desenhadas a lápis em estilo croqui (Edifício, Torre Eólica, Moinho de Vento, Farol Costeiro, Torre de Castelo, Muralha Histórica e Torre de Observação).
- `js/fase1/svgSketchAnimator.js`: Animador artesanal de croquis SVG compartilhado pelas revisões das Fases 01 e 02 — borracha escolar bicolor apagando o desenho anterior com farelos + lápis amarelo traçando linhas/arcos progressivamente + escrita das cotas com áudio sincronizado.
- `js/fase1/paperAudio.js`: Sintetizador Web Audio API para sons de escrita, risco, folha, lápis esboçando, borracha, trava/rosca/batente, carimbo/recompensa, alerta de Desafio (`playChallengeStampSound`) e efeitos de rádio (incluindo voz estilo *Animal Crossing*).
- `js/fase1/pixelCharacter.js`: Gerador/carregador de spritesheet pixel art `24×32` (4×3) com `NearestFilter` e troca ao vivo de skins (`default`, `skin_eng`, `skin_neon`).
- `js/fase1/pixelTextures.js`: Gerador procedural de texturas pixel-art (`NearestFilter`) adaptado ao bioma ativo.
- `js/fase1/pocketCalc.js`: Mini calculadora científica em graus (`+ − × ÷`, `sin`, `cos`, `tan`) desbloqueada na aba Anotações do caderno via `calc_pocket`.
- `js/fase1/scene25dProps.js`: Céu em gradiente 3D real (`SkyDome`), 5 nuvens em blocos `BoxGeometry`, grama com ressalto sobre o barranco em camadas, árvores 3D em blocos (com sombra) e colinas atmosféricas por bioma.
- `js/fase1/scene25d.js`: Cena Three.js HD-2D (`FOV 30°`, sombras suaves `PCFSoftShadowMap`, `THREE.Fog` calibrado no horizonte), segunda `PerspectiveCamera` (`FOV 10°`) renderizando a visão real da luneta em `#scope-canvas`, auto-enquadramento e raycasting em `Z = 0`.
- `js/fase1/sciCalc.js`: Calculadora científica em graus (`DEG`: `sin`, `cos`, `tan`, `√`, `x²`, `π`, `Ans`, parênteses, atalhos `+ Anotar` e `Usar em H →`) + Bloco de Notas amarelo pautado persistido em `localStorage['topolab_f1_notepad_v1']`.
- `js/fase1/scopeView.js`: Helper de badges HUD translúcidos leves e sincronização do selo `ALVO NO TOPO` no visor circular da luneta 3D.
- `js/fase1/trigConversionDrills.js`: Gerador dos 4 tipos de conversão da Fase 01 (GMS → Grau Decimal `±0,01°`, Grau Decimal → GMS com input 3 campos `±1"`, Unidades `cm`/`m`/`km` `±0,001` e **Desafio Zenital em GMS → α decimal**) com croquis SVG estilo caderno.
- `js/fase1/trigDrillGenerator.js`: Gerador procedural aleatório da Fase 01 integrando geometria, trigonometria, conversões (`trigConversionDrills.js`) e os Desafios (`overlap` e `zenith_gms` liberados após 10 acertos).
- `js/fase1/trigOverlay.js`: Camada 2D sobreposta projetando `3D → 2D` no plano `Z = 0` (triângulo retângulo, arcos `α`/`Z`, grade projetada, régua métrica e badges sem colisão).
- `js/fase1/trigReviewData.js`: Folha de consulta rápida enxuta (8 abas secas, com `06 · Unidades`, `07 · Sexagesimal` e `08 · Sobrepostos` para `180°` e `90°` com conta dinâmica montada a partir dos arcos `A` e `B` do exercício atual) exibida somente dentro do modal *"Preciso de ajuda?"*.
- `js/fase1/trigReviewApp.js`: Controlador do Treino Rápido Minimalista (`fase1-revisao.html`) 100% aleatório com suporte a resposta única e GMS (`[__]° [__]' [__]"`), `TopoCalc FX` + Bloco de Notas, liberação automática de Desafios após 10 acertos (`+35`/`+15 pts`; comuns `+15`/`+5 pts`) e modal de consulta rápida.
- `js/fase1/tribrach3d.js`: Mini-cena Three.js de um tripé topográfico completo apoiado no cenário imersivo do bioma (`tribrachBackdrop.js`), 3 pernas telescópicas abertas a 22° com travas contrastadas e sapatas no chão, base nivelante verde-musgo (`#7c9a79`), 3 parafusos calantes serrilhados, níveis esférico + tubular e órbita 3D 100% livre (azimute 360°, polar 8°..85°, zoom livre + atalhos `[1]`/`[2]`).
- `js/fase1/tribrachBackdrop.js`: Cenário imersivo 360° em escala real (`u = tripodH / 1.5`, ~2,4 unidades/m) sincronizado com o bioma ativo (`chalk`, `heather`, `slate`, `frost`) para o modal de Nivelamento 3D — terreno amplo (`96·u`, plano sob o tripé), neblina de horizonte (`18·u..58·u`), 11 árvores em escala real (`5,5·u..8,5·u` a `14·u..30·u`), pedrinhas na escala das sapatas e rochas maiores ao fundo.
- `js/fase1/practiceLeveling.js`: Controlador unificado do nivelamento 3D com `randomizeInitialState()` por estação (orientação `0..2π`, pernas desiguais, parafusos `±35%`, desafio garantido impossível só nos parafusos e 100% solucionável, persistência ao cancelar na mesma estação), scroll exclusivo para zoom, arraste travado na peça até `pointerup`, atualização oculta de `hᵢ` e confirmação após `0,6 s` com todas as pernas travadas.
- `js/fase1/islandBiomes.js`: Paletas dos 4 biomas inspirados em *Bad North* (`chalk` Falésia Branca, `heather` Charneca & Pinheiros, `slate` Ardósia em Camadas, `frost` Ilha do Norte), construtor da torre/capela nórdica caiada de branco (`buildBadNorthTarget`, topo rigorosamente em `y = targetH` com contornos sutis), casinhas e barcos drakkar.
- `js/fase1/islandMeshBuilder.js`: Construtor geométrico esculpido estilo *Bad North*: paredes de falésia levemente afuniladas (base mais larga que o topo) com UV contínuo em `world-Y` (alinhando o estrato rochoso escuro entre paredões, esporões e rampas), beiral claro emoldurando o topo gramado, rampas tangenciais maciças até o chão com o mesmo piso/beiral e espuma suave na praia.
- `js/fase1/practiceTerrains.js`: Definição das ilhas (`flat`, `hills`, `mid`, `below`, `above`), delegando `hills` para `gentleHillsTerrain.js`, com subidas em degraus naturais irregulares de rocha (`0,7–0,95 m` cada), regra `validStationZone` nos cenários elevados (*Dois Platôs* e *Mirante*) restringindo o tripé ao platô superior, integração com `populateMapTrees` e função `getGroundHeight(x, z)`.
- `js/field3d/fieldLoadingScreen.js`: Tela de carregamento panorâmica estilo **R.E.P.O.** (faixa 100% largura, paralaxe em 3 camadas, caminhonete de topografia com dupla na cabine, cone de farol, freada + colisão cômica com tripé/mira voando por cima da cabine, 3 obstáculos sorteados, áudio Web Audio API e `Espaço / Clique para pular`), autoinicializada em `fase1-pratica.html` e `altimetria-pratica.html`.
- `js/field3d/treeGenerator.js`: Gerador procedural de árvores low-poly estilizadas (tronco facetado + galhos + copa generosa de 3–5 icosaedros com cache de geometrias/materiais por bioma), com suporte a `skipFront`, `maxTrees` e `preferEdges` (para bordas de `Colinas`), posicionando 2–3 árvores grandes à frente do prédio alvo nos mapas com torre e colisores leves apenas no tronco.
- `js/altimetria/miraRod3d.js`: Mira Falante 3D de `4,00 m` com textura procedural de alta nitidez (padrão clássico "E" vermelho/preto em decímetros e 1 cm, `rodGroup` + `setTilt`), Estacas A/B sinalizadas com placa da `Cota A` atualizada dinamicamente e cabeçote 3D do Nível Óptico automático com pivô horizontal móvel (`setAim`/`updateAim` em `Hz`, travado em `Z = 90°`).
- `js/altimetria/altimetryTape.js`: Trena vertical graduada 3D (`AltimetryVerticalTape`) para medir a altura real do instrumento (`hᵢ`, do solo sob o eixo do tripé até o centro óptico da luneta do Nível Óptico ou Teodolito) com extensão animada via `[T]`.
- `js/altimetria/altimetryValidation.js`: Validador e diagnosticador dedicado dos 4 tipos de missão da Fase 02 (`nivelamento`, `farol_altura`, `farol_cota` e `farol_completo` em 2 campos simultâneos), detectando `hᵢ` faltando, `FM` não subtraído, sinal de `Δh` invertido, estação fora da `RN`, `sen²(Z)` e soma/subtração invertida nos 3 regimes zenitais.
- `js/altimetria/distantLighthouse3d.js`: Farol costeiro distante no estilo *Bad North* (`createLighthouseConfig`, `getLighthouseRockSurfaceY`, `buildDistantLighthouse` e `buildRnBenchmark3D` — Marco Topográfico `RN` de concreto com placa verde flutuante `RN · Cota = XXX,XX m`) calibrado nos 3 perfis de desnível (`below`, `mid`, `above`).
- `js/altimetria/gentleHillsTerrain.js`: Gerador do mapa único **`Ilha Colinas`** (`id: 'hills'`) com 3 perfis de relevo (`below`, `mid`, `above`), 4–6+ terraços variados e Colina Mirante até `12,28 m` no modo `above` (todos os degraus rigorosamente `0,78 m`, escaláveis com 1 pulo `[Espaço]`) + Farol distante com visada 100% limpa.
- `js/altimetria/hillsProps.js`: Composição costeira de `Colinas` estilo *Bad North*: muretas baixas de pedra escura, pilares quebrados e 2 arcos de ruína nas bordas externas, 2 casinhas nórdicas caiadas de branco no Terraço Central, vegetação rasteira com pontinhos creme/amarelos agrupada nas quinas e anéis sutis de ondulação na água.
- `js/altimetria/altimetryMission.js`: Sorteador 50/50 dos **2 desafios da Fase 02 exclusivamente em `Colinas`** (`taqueometria`: 2 Triângulos + Mira Falante no Farol Distante; `nivelamento`: Nivelamento Geométrico entre Estacas A e B), com `Cota A` variada (`50–250 m`) e Briefings obrigatórios no Walkie-Talkie.
- `js/altimetria/altimetryScene.js`: Cena Three.js da Fase 02 integrando os 4 mapas, árvores procedurais, troca de equipamento no tripé (`Teodolito` vs `Nível Óptico` com `Z = 90°` travado e rotação real da alidade/luneta), Mira Falante exclusiva nas mãos do Estagiário (`[Q]`), Trena Vertical `hᵢ` (`[T]`), gancho de pausa para o Modo Croqui 3D (`[B]`) e ocular estadimétrica fisicamente calibrada (`K = 100`, zoom até `12×`).
- `js/altimetria/altimetrySketchGeometry.js`: Construtor geométrico do Modo Croqui 3D da Fase 02 (`buildAltimetryRig` + `createLighthouseSightMemory`): memória automática das visadas `Z₁` (topo) e `Z₂` (base) do Farol, triângulos retângulos com planos translúcidos (Verde `#2E7D5B` / Âmbar `#D97706`), símbolo `90°`, colchete `H = ?`, feixe verde da Mira, plano horizontal translúcido (`Z = 90°`) + barras `Ré`/`Vante`/`Δh` no Nivelamento e câmera automática de corte lateral (perfil perpendicular).
- `js/altimetria/altimetrySketchMode3d.js`: Controlador do **Modo Croqui 3D (`[B]`)** na Fase 02 reutilizando `sketchWaveShader.js` e `sketchCameraInput.js`, com abertura suave em corte lateral (`0,68 s`), voo livre completo e retorno animado exato.
- `js/altimetria/altimetrySketchLabels.js`: Projeção `3D → 2D` das etiquetas manuscritas com anticolisão 2D iterativa (sem sobreposição entre `hᵢ`, `Z₁`, `Z₂` e `Mira`), cartão compacto único `Mira (K = 100) · FS · FM · FI`, notação limpa `D<sub>H</sub> = ?` e zero spoilers.
- `js/altimetria/altimetryNotebook.js`: Caderneta espiral manuscrita da Fase 02 adaptada à missão (`FS/FM/FI/Z/D_H → H` na Taqueometria; tabela multi-lance `Ré/Vante → Cota B` no Nivelamento), campo `hᵢ` medido via `[T]` com nota didática, calculadora `DEG` e diagnóstico específico (`Vante − Ré` invertido, falta de `sen²(Z)`, falta de `K = 100` ou `Cota A`).
- `js/altimetria/altimetryExerciseGenerator.js`: Gerador procedural 100% aleatório dos 5 tipos de exercícios da Fase 02 (Leitura na Mira, Taqueometria inclinada, Nivelamento Simples, Nivelamento Composto em 2 lances e Farol Distante via `altimetryLighthouseExercise.js`) com croquis SVG, passo a passo e diagnóstico específico.
- `js/altimetria/altimetryLighthouseExercise.js`: Gerador do exercício do Farol distante na Fase 02 (`below`, `mid`, `above`) nos 2 formatos (Altura `H` em 2 Triângulos + Mira Falante e Transporte de Cota `RN → Base`), com croqui SVG 2D, pílulas azuis sem underline, passo a passo colorido sincronizado e diagnóstico específico.
- `js/altimetria/altimetryCroqui3d.js`: Visualizador 3D inline na folha de `altimetria-exercicios.html` (`createAltimetryCroqui3d`) exclusivo para exercícios do Farol, reutilizando `css/croqui3dViewer.css` (bordas esfumadas sem barra de perspectivas), com colina, faixa de mar, rochedo, Farol listrado, Mira Falante, triângulos translúcidos verde/âmbar e anticolisão 2D nas etiquetas.
- `js/altimetria/altimetryExercisesApp.js`: Controlador do Caderno de Exercícios da Fase 02 (`altimetria-exercicios.html`) com animação de lápis/borracha, ajuda inline na folha com Passo a Passo colorido sincronizado ao croqui (`altimetrySketchHighlights.js`), botão `Abrir TopoLab 3D` (enviando os dados da questão via query string para `altimetria-lab.html`), `Revisar Altimetria`, toggle `Ocultar/Mostrar Passo a Passo`, travamento `Bloqueado`, Micromissões + estrelinhas, Active Recall, Respiro Mental e `TopoCalc FX` + Bloco de Notas.
- `js/altimetria/altimetryLabDraw.js`: Desenhador SVG ao vivo para o Laboratório da Fase 02 (`altimetria-lab.html`) nos 3 modos (`drawSimpleSvg` com terreno inclinando conforme `Δh`, `drawCompoundSvg` em 2 lances via `PM`, e `drawTacheoSvg` com visada horizontal/inclinada e `Dₕ` resolvido) com paleta marca-texto Verde/Âmbar.
- `js/altimetria/altimetryLabApp.js`: Controlador do TopoLab 3D de Altimetria (`altimetria-lab.html`) com guarda `enforcePhaseAccess('altimetria')`, hidratação automática via `URLSearchParams` (`mode=simple|compound|tacheo`), atualização em tempo real no evento `input`, validação amigável (`FS > FI`, `Z` entre `1°` e `179°`) e passo a passo colorido.
- `js/altimetria/altimetrySketchHighlights.js`: Módulo de destaques didáticos estilo marca-texto da Fase 02 (`buildAltimetryStepsHtml`, `applyAltimetrySvgHighlights`, `clearAltimetrySvgHighlights`) com paleta Verde (`is-t1`) e Âmbar (`is-t2`) sincronizada entre os badges/destaques no croqui SVG e as pílulas coloridas do Passo a Passo nos 4 tipos de exercício (Leitura na Mira, Taqueometria, Nivelamento Simples e Composto de 2 lances).
- `js/altimetria/altimetryMiraSvg.js`: Gerador SVG do recorte circular ampliado da Mira Falante padrão "E" (`buildMiraReadingSvg`) com alternância preto (metros pares) / vermelho (metros ímpares), graduação de 1 cm, blocos de 5 cm, fio médio (`FM`) nítido e etiqueta lateral opcional para os Desafios.
- `js/altimetria/altimetryDrillGenerator.js`: Gerador procedural 100% aleatório da Revisão de Altimetria (`altimetria-revisao.html`) com 5 treinos rápidos (`mira_reading`, `slope_direction` em botões de escolha, `stadia_check`, `stadia_dist` `K=100`, `grade_percent`) + 2 Desafios (`challenge_mira_dh` e `challenge_grade_cota`, após 10 acertos) e `excludeType` no botão Pular.
- `js/altimetria/altimetryReviewData.js`: Folha de consulta rápida em 6 abas (`01 · Ler a Mira "E"`, `02 · Ré vs. Vante`, `03 · Checagem FM`, `04 · Distância K=100`, `05 · Declividade i%`, `06 · Desafios`) para o modal *"Preciso de ajuda?"* da Revisão de Altimetria.
- `js/altimetria/altimetryReviewApp.js`: Controlador do Treino Rápido de Altimetria (`altimetria-revisao.html`) com suporte a entrada numérica com sinal negativo (`Δh`) e botões de escolha rápida (`Sobe/Desce/Mesmo nível`), renderização instantânea nítida da ocular da Mira Falante, passo a passo dinâmico na aba `06 · Desafios`, Fila de Repetição Inteligente, Respiro Mental, Micromissões (`contracts`), Streak Feedback e pontuação `+15/+5` (comum) / `+35/+15` (Desafio).
- `js/altimetria/internCharacter3d.js`: Modelo 3D procedural do Estagiário Lucas em estilo chibi fosco (~1,60 m, capacete branco com faixa azul-clara, colete azul/laranja, mochila compacta, mão 3D bloqueadora da régua e abelhinha low-poly orbital) com animações `idle`, `walk`, `hurry`, `swim`, `look_sky`, `poke_tripod`, `leveling`, `hold_mira`, tremor leve quando molhado (`setWet`, sem mexer na Mira Falante) e susto.
- `js/altimetria/internWaterFx.js`: Pool leve de partículas procedurais de água do Estagiário (`InternWaterFX`): anéis de marolinha/esteira ao nadar, respingos em arco ao entrar/sair do mar (`spawnSplash`), gotículas caindo continuamente quando ensopado (`isWet`) com micro-anéis no chão e poça discreta sob os pés.
- `js/altimetria/internAi.js`: IA autônoma do Estagiário com travessia contínua a nado (`SWIM_SPEED = 8,4 m/s`, sem teleporte nem bloqueio na borda do rochedo) ida e volta entre `Colinas` e o Farol distante, comandos `[Q]` (*Segurar Mira*) e `[N]` (*Nivelar Equipamento*), estado ensopado (`isWet`) com secagem gradual na ilha, 3 travessuras na ocular (`sway`, `hand`, `bee`) e ação `[G] Gritar!`.
- `js/altimetria/altimetryApp.js`: Controlador principal de `altimetria-pratica.html` (guarda ADM de fase `altimetria`, Prática 3D 100% liberada, sorteio aleatório de mapa e bioma para alunos/convidados, troca manual apenas para ADM no Menu `ESC`, troca `Teodolito | Nível Óptico`, Trena Vertical `[T]` para `hᵢ`, comandos `[Q]/[N]/[G]` do Estagiário, balão projetado, retículo `FS/FM/FI`, Menu `ESC` em caderneta e Walkie-Talkie).
- `js/fase1/practicePlayer.js`: Controlador em 3ª pessoa do topógrafo 3D `BadNorthCharacter` com física de pulo (`Espaço`, gravidade, *coyote time* `0,12 s`, buffer de pulo), rotação suave no eixo Y e colisão sensível à altitude (sobe degraus pulando e bloqueia paredões/mar).
- `js/fase1/practiceNotebook.js`: Caderno espiral pautado manuscrito (`[C]`/`[Tab]`) com calculadora de bolso sempre liberada na prática independente, anotações contextuais `[F]` e diagnóstico adaptado para terreno plano e terrenos com desnível (`Z₁` + `Z₂`).
- `js/fase1/practicePauseMenu.js`: Menu de Pausa no `ESC` em estilo **caderneta espiral pautada** (`css/pauseNotebook.css`), centralizando `▶ Continuar em Campo`, `⛶ Tela Cheia`, `👤 Perfil / 🏆 Ranking`, `📓 Voltar aos Exercícios`, `← Menu Principal`, Pointer Lock opcional, Sensibilidade (`0.5×–2.0×`), resumo de controles dinâmico por fase, seção condicional `🛡️ CONTROLE ADM` (troca manual de Mapa e Bioma exclusiva para `is_admin === true`) e `bindSceneCameraInput`.
- `js/fase1/practiceProps.js`: Construtor HD-2D de tripé/teodolito 3D com hierarquia de pivôs móveis (`alidadeGroup` em `Hz` e `telescopePivot` em `Z`, com `setAim`/`updateAim` suavizados e menor arco angular), trena graduada em pixel art e indicador de posicionamento no solo (`resolveTripodPlacement` / `updatePlacementRing` verde/vermelho).
- `js/fase1/practiceScene.js`: Cena Three.js HD-2D em 3ª pessoa com suporte a relevo 3D, gancho para `sketchMode3d.js` (paralisação e renderização do Modo Croqui 3D), trena horizontal `D`, ocular até `Z = 160°` e zoom `6×`.
- `js/fase1/practiceApp.js`: Controlador independente de `fase1-pratica.html` (terreno plano `flat` com bioma sorteado aleatoriamente, troca de bioma ADM no `ESC`, Modo Croqui 3D `[B]`, pílula HUD minimalista sem Top Bar fixa, atalhos `WASD`/`E`/`T`/`R`/`F`/`B`/`C`/`Esc` e briefing obrigatório no Walkie-Talkie).
- `js/fase1/walkieBriefings.js`: Banco de chamadas obrigatórias de Briefing de Missão (`pickMissionBriefing(terrainId)`) com 3 remetentes do escritório (Chefe, Cliente e Estagiário) e orientações sob medida para cada ilha (`flat`, `mid`, `below`, `above`).
- `js/fase1/walkieDialogues.js`: Banco de diálogos bem-humorados de escritório real de topografia & arquitetura (chefe, arquiteta, clientes, estagiários, vizinhos intrometidos e família — 12 chamadas normais + 4 bravas/insistentes) com timbres vocais individuais e sorteio *shuffle bag* sem repetição.
- `js/fase1/walkieTalkie.js`: Controlador e interface do Walkie-Talkie em campo: chamada obrigatória de briefing (`triggerMissionBriefing`, atraso de 5 s, ignora modo silencioso visualmente, sem botão `[X]`, sem expiração, limite de 2 toques curtos, bloqueio de `Esc` até escolher `[1]`/`[2]`) + temporizador inteligente (`55–85 s`) reiniciado após o briefing, chamadas insistentes após `2+` ignoradas e voz estilo *Animal Crossing*.
- `js/fase1/theodoliteApp.js`: Controlador enxuto do TopoLab 3D em `fase1-teodolito.html` no estilo caderno + croqui: recebe `D`, `Z₁` e `Z₂` (ou `hᵢ`) na caderneta lateral, identifica automaticamente a situação topográfica (6 casos, incluindo `Z₁ = 90°` e `Z₂ = 90°`), renderiza o croqui ao vivo com `H` resolvido e exibe o passo a passo via `buildSolutionSteps`.
- `js/fase2/planimetryMath.js`: Transporte de coordenadas (`ΔE = D·sen(Az)`, `ΔN = D·cos(Az)`), azimute/rumo, fechamento e área por Gauss (Shoelace).
- `js/fase2/planimetryDraw.js`: Desenho técnico cartesiano (grade `E/N`, rosa dos ventos, Marco `M₀`, poligonal fechada, arcos de Azimute e projeções `ΔE`/`ΔN`).
- `js/fase2/planimetryCanvas.js`: Viewport 2D interativo da Fase 02 com pan, zoom, enquadramento, clique para lançar e arrasto de vértices com snap (`1 m`).
- `js/fase2/planimetryApp.js`: Controlador da Fase 02 (Marco `M₀`, formulário Azimute/Distância, caderneta clicável e box de fórmulas Transporte/Gauss).
- `js/fase2/planimetryDrillGenerator.js`: Gerador procedural aleatório de exercícios de Planimetria (Volta 360° e replementar, Soma de vértices `Sᵢ`/`Sₑ` e ângulo faltante, Azimute/Contra-Azimute `±180°`, Rumo ↔ Azimute nos 4 quadrantes, projeções `ΔX`/`ΔY` com sinal, transporte de coordenadas e integração ~24% dos Desafios de `planimetryLawDrills.js` quando desbloqueados).
- `js/fase2/planimetryLawDrills.js`: Gerador dos 2 Desafios exclusivos da Fase 02 (`isChallenge: true`, tolerância `±0,1 m`) com croquis SVG em planta compatíveis com `svgSketchAnimator.js`: **Lei dos Cossenos** (irradiação de `M₀` com lago/muro no trecho `A–B`) e **Lei dos Senos** (ponto inacessível `C` após margem ondulada em 2 passos `C = 180° − A − B`).
- `js/fase2/planimetryReviewData.js`: Folha de consulta rápida enxuta (6 abas secas: Volta 360°, Poligonais, Azimute/Contra, Quadrantes, Coordenadas e `06 · Senos & Cossenos`) para o modal *"Preciso de ajuda?"*.
- `js/fase2/planimetryReviewApp.js`: Controlador do Treino Rápido de Planimetria (`fase2-revisao.html`) 100% aleatório, entrada de valores negativos (`ΔX`/`ΔY`), `TopoCalc FX` + Bloco de Notas, liberação automática de Desafios após 10 acertos (persistida por usuário via `userStorage.js`) com carimbo `★ DESAFIO • +35 PTS`, pílula `⚡ Nível Difícil`, som `playChallengeStampSound()` e pontuação `+15/+5` (comum) ou `+35/+15` (Desafio) via `addBonusScore`.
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
- **Perfil & Pesquisa Supabase (`profiles` & `student_attempts`)**: `profiles { id, username, display_name, unlocked_level, completed_count, best_error_cm, avg_error_cm, score }` sincronizado bidirecionalmente com `localStorage['topolab_f1_exercises_v1']` / `topolab_unlocked_level_v1`; `student_attempts { user_id, scenario, attempt_number, target_h, submitted_h, error_m, is_approved, error_diagnosis, time_spent_sec }` gravado silenciosamente a cada entrega de relatório.
- **Escritório do Aluno (`localStorage['topolab_company_v1']`)**: `{ ownerName, name, isSetupDone, money, reputation, completedContracts, totalErrorSum, ownedItems: string[], equippedSkin, history: [], feedbacks: [{ client, service, rank, stars, errorCm, comment, unread }], hasUnreadCall }`, sincronizado ao vivo via evento `topolab:company-change`.
- **Fase 01 (`state` em `js/fase1/theodoliteApp.js` + `st` em `js/fase1/practiceApp.js`)**:
  - TopoLab 3D (Caderno + Croqui): `{ calcMode ('two_sights'|'flat'), D, Z1, Z2, hi }` → detecta automaticamente `mid_two_triangles`, `flat_rect_triangle`, `below_building`, `above_building`, `level_with_top` (`Z₁ = 90°`) ou `level_with_base` (`Z₂ = 90°`) e calcula `H` com passo a passo.
  - Prática de Campo (3ª pessoa): `{ activeMode ('lab'|'practice'), targetH (12..45 m), leveled, nearTripod, tapeMenuOpen, ocularAimInitialized }` + cena `{ mode ('walk'|'level'|'ocular'), station { x, z }, hi (1.30..1.75 m), tapeMode ('none'|'hi'|'D'), player { x, z, facingYaw } }`.
- **Fase 02 (`state` em `js/fase2/planimetryApp.js`)**: `{ marco: { E, N }, points: [{ E, N }], selectedLegIdx, showAzimuths, showProjections, closePolygon, snapGrid }`.
  - Levantamento (`buildTraverseSurvey`): `{ vertices: [{ label, E, N, isMarco }], legs: [{ label, az, bearing, distance, dE, dN, isClosing }], isClosed, perimeter, gauss: { areaM2, areaHa, sumEN, sumNE, diff } }`.
- **Fase 03 (`TerrainModel` & `BuildingLibrary`)**: `Float32Array(60 * 60)` (`120 × 120 m`, `[0, 42] m`), cortes `A-A'` (Oeste→Leste) e `B-B'` (Sul→Norte, `v: 1 → 0`), edificações com `supportMode`, `plateauMargin`, `slopeRatio` e `hasPlateau`.

## O que já está funcionando
- **Menu Principal (`index.html`)**: Placar/Pódio **Ranking da Turma ao vivo** acima da trilha, Portal **TopoLab 3D (Laboratório Didático)** com trilha responsiva de **4 fases ativas** (`0/4`: F01 Trigonometria & Teodolito, F02 Altimetria & Mira Falante, F03 Planimetria & Marco, F04 Planialtimetria 3D), **Prática de Campo 3D 100% liberada** nas Fases 01 e 02 desde o primeiro acesso (com aviso amigável de recomendação se `< 3` acertos), bloqueios ADM independentes e **Escritório de Topografia (Modo Carreira)** em manutenção.
- **Fase 02 — Caderno de Exercícios (`altimetria-exercicios.html`) + Prática de Campo 3D (`altimetria-pratica.html`)**: Caderno Espiral de Altimetria (4 tipos aleatórios + Micromissões + Active Recall + Respiro Mental) e **Prática de Campo 3D 100% liberada** com tela de carregamento R.E.P.O., HUD limpo sem Top Bar fixa (pílula `☰ [ESC]` + Menu `ESC` em caderneta espiral com controles ADM), modal de Nivelamento 3D em estilo Prancheta/Base de Corte, **4 mapas sorteados aleatoriamente** (*Colinas* no estilo Bad North de baixa altitude sem rampas, *Dois Platôs*, *Acrópole* e *Mirante*), Mira Falante 3D de 4 m exclusiva nas mãos do Estagiário (`[Q]`), Trena Vertical `[T]` para medir `hᵢ`, Teodolito (`K = 100`, `FS/FM/FI`, zoom `12×`), Nível Óptico (`Z = 90°`) e Estagiário 3D com travessuras mais raras (`16–24 s` / `25–40 s` / `[G] Gritar!` `28–38 s`).
- **Prática de Campo 3D — Fase 01 Terreno Plano (`fase1-pratica.html`)**: Terreno plano (`flat`) com bioma sorteado aleatoriamente, tela de carregamento panorâmica R.E.P.O., HUD limpo sem Top Bar fixa (pílula `☰ [ESC]` + Menu `ESC` em caderneta espiral com troca de bioma ADM), modal de Nivelamento 3D em Prancheta/Base de Corte, **Modo Croqui 3D (`[B]`)** com transição gradual para papel/grafite, triângulo 3D sem spoiler e voo criativo, árvores low-poly procedurais, Walkie-Talkie com Briefing obrigatório e teodolito 3D detalhado.
- **Fase 01 — Caderno de Exercícios (1º Acesso: `fase1-exercicios.html`) + TopoLab 3D (Resolução Opcional: `fase1-teodolito.html`)**: Ao entrar na Fase 01 pelo Hub, o aluno abre uma folha de caderno espiral pautado com croqui desenhado à mão e exercícios 100% aleatórios (4 situações zenitais + 7 estruturas variadas e botão *Pular*), correção no canto inferior direito com diagnóstico, pontuação e sequência de acertos (`🔥 Streak`). O atalho opcional **TopoLab 3D** (`fase1-teodolito.html`) agora segue a mesma estética limpa de folha de caderno espiral + croqui, exibindo apenas uma **caderneta lateral** para digitar `D`, `Z₁` e `Z₂` (ou `hᵢ`), detectando a situação automaticamente e apresentando o croqui resolvido + passo a passo matemático.
- **Fase 02 (`fase2-planimetria.html`)**: Prancheta Cartesiana `E × N` (pan, zoom, clique para lançar, arrasto com snap `1 m`), Marco `M₀` editável, lançamento por Azimute/Distância, lote exemplo de 4 vértices, arcos de Azimute, projeções `ΔE`/`ΔN`, caderneta clicável e Fórmula de Gauss (Shoelace) ao vivo.
- **Fase 03 (`fase3-planialtimetria.html`)**: Planialtimetria 3D/2D completa com curvas, cortes hachurados, balanço de terra, edificações com apoios (`Livre`/`Embasamento`/`Pilotis`), platô automático e exportação `.stl`/`.png`.

## Pendências / Pontos de Atenção
- **Modularização dos arquivos legados da Fase 03 (Regra 1)**: futuramente mover `styles.css` para `css/` e dividir `main.js`, `view2d.js`, `view3d.js` e `viewProfile.js` abaixo de 400 linhas.
- **Validação visual automatizada**: `chrome_devtools` MCP indisponível neste ambiente (`npx` fora do `PATH`); testar manualmente em `http://localhost:8081/`.
