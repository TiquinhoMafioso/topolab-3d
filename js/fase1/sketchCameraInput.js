import * as THREE from 'three';

/**
 * SketchCameraInput — Controlador compartilhado de câmera livre (voo) do Modo Croqui 3D
 * (Fase 01 e Fase 02) com suporte nativo a Pointer Lock (Travar Mouse) e arraste normal.
 */

export function bindSketchCameraInput({
  dom,
  camera,
  isActive,
  getAngles,
  setAngles,
  getPrefs,
  requestPointerLock,
}) {
  let drag = null;

  dom.addEventListener('pointerdown', (e) => {
    if (!isActive() || (e.button !== 0 && e.button !== 2)) return;
    e.stopImmediatePropagation();
    const prefs = getPrefs?.() || {};
    if (prefs.pointerLock && document.pointerLockElement !== dom && e.button === 0) {
      if (typeof requestPointerLock === 'function') requestPointerLock();
      else dom.requestPointerLock?.();
      return;
    }
    if (document.pointerLockElement === dom) return;
    const { yaw, pitch } = getAngles();
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
    dom.setPointerCapture(e.pointerId);
  }, true);

  dom.addEventListener('pointermove', (e) => {
    if (!isActive() || !drag || document.pointerLockElement === dom) return;
    e.stopImmediatePropagation();
    const sens = getPrefs?.()?.sensitivity || 1.0;
    const yaw = drag.yaw - (e.clientX - drag.x) * 0.005 * sens;
    const pitch = Math.max(-1.35, Math.min(1.35, drag.pitch - (e.clientY - drag.y) * 0.0045 * sens));
    setAngles(yaw, pitch);
  }, true);

  document.addEventListener('mousemove', (e) => {
    if (!isActive() || document.pointerLockElement !== dom) return;
    const sens = getPrefs?.()?.sensitivity || 1.0;
    const { yaw, pitch } = getAngles();
    const nextYaw = yaw - (e.movementX || 0) * 0.0045 * sens;
    const nextPitch = Math.max(-1.35, Math.min(1.35, pitch - (e.movementY || 0) * 0.004 * sens));
    setAngles(nextYaw, nextPitch);
  });

  const stopDrag = (e) => {
    if (!drag) return;
    drag = null;
    if (e && dom.hasPointerCapture(e.pointerId)) dom.releasePointerCapture(e.pointerId);
  };
  dom.addEventListener('pointerup', stopDrag, true);
  dom.addEventListener('pointercancel', stopDrag, true);

  dom.addEventListener('wheel', (e) => {
    if (!isActive()) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    camera.position.addScaledVector(fwd, e.deltaY < 0 ? 2.4 : -2.4);
    camera.position.y = Math.max(1.2, Math.min(68, camera.position.y));
  }, { capture: true, passive: false });

  return {
    clearDrag: () => { drag = null; },
  };
}
