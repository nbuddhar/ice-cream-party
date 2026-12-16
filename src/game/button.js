// A round white button with an icon, for the simple screens (title, pick, gallery).
// Grows on small screens so it is at least 64 px for a finger. Tap = finger lifted on it.
import { getImage } from './images.js';
import { trackPointer } from './drag.js';
import { bounce } from './fx.js';
import { minR } from '../layout.js';

export function roundButton(stage, layer, { x, y, r }, icon, onTap, opts = {}) {
  r = minR(r);
  const g = new Konva.Group({ x, y });
  if (!opts.bare) {
    g.add(new Konva.Circle({ radius: r, fill: '#ffffff', shadowColor: '#a0406a', shadowOpacity: 0.18, shadowBlur: 16, shadowOffsetY: 6 }));
  }
  const s = r * (opts.bare ? 2 : 1.25);
  g.add(new Konva.Image({ image: getImage(icon), x: -s / 2, y: -s / 2, width: s, height: s }));
  g.on('pointerdown', (e) => {
    const ok = trackPointer(stage, e.evt, {
      onEnd: (p, start, moved, cancelled) => {
        if (!cancelled && Math.hypot(p.x - x, p.y - y) < r * 1.4 && onTap) onTap();
      },
    });
    if (ok) bounce(g);
  });
  layer.add(g);
  return g;
}
