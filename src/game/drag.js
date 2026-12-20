// One-finger pointer tracking. Only one finger can drag at a time; extra fingers are ignored,
// so a second hand resting on the screen can't break things.
//
// trackPointer(stage, downEvent, { onMove(p, start, moved), onEnd(p, start, moved, cancelled) })
// p and start are positions in design space (1600x900). `moved` becomes true once the finger
// has travelled past a small distance, so a slightly wobbly tap still counts as a tap.

// A tap may wobble this far and still count as a tap: at least 16 design px, and at least
// 24 real screen pixels (small fingers wobble; on a small screen 16 design px is tiny).
const TAP_SLOP = 16;
const TAP_SLOP_SCREEN = 24;
let activeId = null;

export function toDesign(stage, e) {
  const r = stage.container().getBoundingClientRect();
  return {
    x: (e.clientX - r.left - stage.x()) / stage.scaleX(),
    y: (e.clientY - r.top - stage.y()) / stage.scaleY(),
  };
}

export function trackPointer(stage, downEvt, { onMove, onEnd } = {}) {
  if (!downEvt || activeId !== null) return false;
  if (downEvt.pointerType === 'mouse' && downEvt.button !== 0) return false;
  const id = downEvt.pointerId;
  activeId = id;
  const start = toDesign(stage, downEvt);
  let moved = false;
  const slop = Math.max(TAP_SLOP, TAP_SLOP_SCREEN / stage.scaleX());

  const move = (e) => {
    if (e.pointerId !== id) return;
    const p = toDesign(stage, e);
    if (!moved && Math.hypot(p.x - start.x, p.y - start.y) > slop) moved = true;
    if (onMove) onMove(p, start, moved);
  };
  const end = (e) => {
    if (e.pointerId !== id) return;
    window.removeEventListener('pointermove', move);
    window.removeEventListener('pointerup', end);
    window.removeEventListener('pointercancel', end);
    activeId = null;
    if (onEnd) onEnd(toDesign(stage, e), start, moved, e.type === 'pointercancel');
  };
  window.addEventListener('pointermove', move);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);
  return true;
}
