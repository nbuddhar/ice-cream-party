// Small animations that give every touch instant feedback.
const E = Konva.Easings;
const tween = (cfg) => new Konva.Tween(cfg).play();

export function wiggle(node) {
  if (node._wiggling) return;
  node._wiggling = true;
  const r = node.rotation();
  tween({
    node, duration: 0.1, rotation: r + 8, easing: E.EaseOut,
    onFinish() {
      tween({ node, duration: 0.5, rotation: r, easing: E.ElasticEaseOut, onFinish() { node._wiggling = false; } });
    },
  });
}

export function bounce(node, amount = 1.15) {
  if (node._bouncing) return;
  node._bouncing = true;
  // bounce back to the node's normal size, even if it is still popping in (fast taps)
  const rest = node._rest;
  const sx = rest ? rest.x : node.scaleX(), sy = rest ? rest.y : node.scaleY();
  tween({
    node, duration: 0.08, scaleX: sx * amount, scaleY: sy * amount,
    onFinish() {
      tween({ node, duration: 0.35, scaleX: sx, scaleY: sy, easing: E.ElasticEaseOut, onFinish() { node._bouncing = false; } });
    },
  });
}

export function popIn(node) {
  const sx = node.scaleX(), sy = node.scaleY();
  node._rest = { x: sx, y: sy };
  node.scale({ x: sx * 0.3, y: sy * 0.3 });
  tween({ node, duration: 0.45, scaleX: sx, scaleY: sy, easing: E.ElasticEaseOut });
}

export function plopIn(node, dy = 140) {
  const y = node.y();
  node.y(y - dy);
  tween({ node, duration: 0.5, y, easing: E.BounceEaseOut });
}

export function squash(node) {
  node.scale({ x: 1.08, y: 0.86 });
  tween({ node, duration: 0.55, scaleX: 1, scaleY: 1, easing: E.ElasticEaseOut });
}

// Hop up a little, then fall off the bottom of the screen and disappear.
export function fallAway(node) {
  node.listening(false);
  tween({
    node, duration: 0.18, y: node.y() - 50, easing: E.EaseOut,
    onFinish() {
      tween({
        node, duration: 0.7, y: node.y() + 1100,
        rotation: node.rotation() + (Math.random() < 0.5 ? -1 : 1) * 160,
        easing: E.EaseIn, onFinish() { node.destroy(); },
      });
    },
  });
}

// Shrink into a point (the trash can) and disappear.
export function suckInto(node, x, y) {
  node.listening(false);
  tween({
    node, duration: 0.3, x, y, scaleX: node.scaleX() * 0.15, scaleY: node.scaleY() * 0.15, opacity: 0.3,
    easing: E.EaseIn, onFinish() { node.destroy(); },
  });
}
