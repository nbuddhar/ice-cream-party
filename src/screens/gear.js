// The parent gear: hold it for 3 seconds to open parent settings (a simple gate a 4-year-old
// is unlikely to pass). A ring fills while holding. Used on the pick screen and in the kitchen.
import { UI } from '../catalog.js';
import { getImage } from '../game/images.js';
import { trackPointer } from '../game/drag.js';
import { openSettings } from './settings.js';

const HOLD_SECONDS = 3;

// pos: { x, y, r } in design space.  layer: where the gear lives.  overlayLayer: where the
// settings panel opens (above everything else).  hooks: { onOpen, onClose }
export function addGear(stage, layer, pos, overlayLayer, hooks = {}) {
  const { x, y, r } = pos;
  const g = new Konva.Group({ x, y });
  g.add(new Konva.Circle({
    radius: r, fill: '#ffffff', stroke: '#e3d3de', strokeWidth: 3,
    shadowColor: '#a0406a', shadowOpacity: 0.2, shadowBlur: 12, shadowOffsetY: 4,
  }));
  const s = r * 1.15;
  g.add(new Konva.Image({ image: getImage(UI.gear), x: -s / 2, y: -s / 2, width: s, height: s, listening: false }));
  const ring = new Konva.Arc({
    innerRadius: r + 3, outerRadius: r + 12, angle: 0, rotation: -90, fill: '#ff6fa5', listening: false,
  });
  g.add(ring);

  g.on('pointerdown', (e) => {
    let holding = true;
    const stop = () => { holding = false; ring.angle(0); layer.batchDraw(); };
    if (!trackPointer(stage, e.evt, { onEnd: stop })) return;
    const t0 = performance.now();
    const step = () => {
      if (!holding) return;
      const k = Math.min(1, (performance.now() - t0) / (HOLD_SECONDS * 1000));
      ring.angle(360 * k);
      layer.batchDraw();
      if (k < 1) { requestAnimationFrame(step); return; }
      holding = false;
      ring.angle(0);
      if (hooks.onOpen) hooks.onOpen();
      openSettings(stage, overlayLayer, hooks.onClose);
    };
    requestAnimationFrame(step);
  });
  layer.add(g);
  return g;
}
