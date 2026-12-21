/**
 * Bloqueia globalmente o menu de contexto do botão direito (contextmenu) no TopoLab 3D,
 * preservando apenas cliques diretos em campos editáveis (input/textarea/contenteditable)
 * — exceto quando o botão direito iniciou um arraste fora de um campo.
 */
(() => {
  if (window.__topolabNoContextMenu) return;
  window.__topolabNoContextMenu = true;

  const isEditable = (el) => el instanceof Element && Boolean(el.closest('input, textarea, [contenteditable="true"]'));
  let rightDragOutside = false;

  window.addEventListener('mousedown', (e) => {
    if (e.button === 2) rightDragOutside = !isEditable(e.target);
  }, { capture: true });

  window.addEventListener('contextmenu', (e) => {
    const block = rightDragOutside || !isEditable(e.target);
    rightDragOutside = false;
    if (block) e.preventDefault();
  }, { capture: true });

  window.addEventListener('mouseup', (e) => {
    if (e.button === 2) setTimeout(() => { rightDragOutside = false; }, 50);
  }, { capture: true });
})();
