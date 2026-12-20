// The item tray: a grid of big buttons for the current category.
// Tap = use the item. Drag sideways/out = pull it out to drop on the ice cream.
// Drag up/down = scroll, but only when there are more items than fit.
import { getImage } from './images.js';
import { trackPointer } from './drag.js';
import { bounce } from './fx.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export class Tray {
  // cfg: { x, y, width, height, cols, cell, pad }
  // cb: { onTap(def), onDragStart(def, p), onDragMove(p), onDragEnd(p, cancelled) }
  constructor(layer, cfg, cb) {
    this.cfg = { cols: 2, cell: 145, pad: 14, ...cfg };
    this.cb = cb;
    const { x, y, width, height } = this.cfg;
    this.group = new Konva.Group({ x, y });
    this.group.add(new Konva.Rect({ width, height, cornerRadius: 44, fill: 'rgba(255,255,255,0.5)' }));
    const clip = new Konva.Group({ clip: { x: 0, y: 0, width, height } });
    this.content = new Konva.Group();
    clip.add(this.content);
    this.group.add(clip);
    layer.add(this.group);
    this.contentH = 0;
  }

  show(items, highlightId = null) {
    const { cols, cell, pad, width } = this.cfg;
    this.content.destroyChildren();
    this.content.y(0);
    const gap = (width - pad * 2 - cols * cell) / Math.max(1, cols - 1);
    items.forEach((def, i) => {
      const col = i % cols, row = Math.floor(i / cols);
      const g = new Konva.Group({ x: pad + col * (cell + gap) + cell / 2, y: pad + row * (cell + pad) + cell / 2 });
      const on = def.id === highlightId;
      g.add(new Konva.Rect({
        x: -cell / 2, y: -cell / 2, width: cell, height: cell, cornerRadius: 34,
        fill: on ? '#ffffff' : 'rgba(255,255,255,0.8)', stroke: on ? '#ff7fb2' : undefined, strokeWidth: on ? 9 : 0,
      }));
      const img = getImage(def.icon || def.image);
      const s = cell * 0.78, h = (s * img.height) / img.width;
      g.add(new Konva.Image({ image: img, x: -s / 2, y: -h / 2, width: s, height: h }));
      g.on('pointerdown', (e) => this.down(def, g, e.evt));
      this.content.add(g);
    });
    this.contentH = pad + Math.ceil(items.length / cols) * (cell + pad);
    // Draw now (not on the next frame) so a very quick next tap hits the new buttons.
    const layer = this.group.getLayer();
    if (layer) layer.draw();
  }

  down(def, node, evt) {
    const { height } = this.cfg;
    const canScroll = this.contentH > height;
    const startY = this.content.y();
    let mode = null;
    const ok = trackPointer(this.group.getStage(), evt, {
      onMove: (p, start, moved) => {
        if (!moved) return;
        if (!mode) {
          const dx = p.x - start.x, dy = p.y - start.y;
          mode = canScroll && Math.abs(dy) > Math.abs(dx) * 1.2 ? 'scroll' : 'drag';
          if (mode === 'drag') this.cb.onDragStart(def, p);
        }
        if (mode === 'scroll') this.content.y(clamp(startY + p.y - start.y, height - this.contentH, 0));
        else this.cb.onDragMove(p);
      },
      onEnd: (p, start, moved, cancelled) => {
        if (!moved) { if (!cancelled) this.cb.onTap(def); return; }
        if (mode === 'drag') this.cb.onDragEnd(p, cancelled);
      },
    });
    if (ok) bounce(node, 1.1);
  }
}
