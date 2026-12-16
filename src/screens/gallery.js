// Gallery: photos taken just before each ice cream was served (kept on this device only).
// Thumbnails in a grid that scrolls up and down; tap one to see it big, tap again to close.
import { UI } from '../catalog.js';
import { getImage } from '../game/images.js';
import { roundButton } from '../game/button.js';
import { trackPointer } from '../game/drag.js';
import { popIn, wiggle } from '../game/fx.js';
import { play } from '../audio/sfx.js';
import { view, backgroundTiles } from '../layout.js';
import { listPhotos } from '../storage.js';

const GRID = { top: 60, bottom: 880, thumbW: 330, gap: 36 };
const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

function loadDataUrl(src) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

export class GalleryScreen {
  // opts: { onBack() }
  constructor(stage, opts) {
    this.stage = stage;
    this.bgLayer = new Konva.Layer({ listening: false });
    this.layer = new Konva.Layer();
    this.topLayer = new Konva.Layer();
    stage.add(this.bgLayer, this.layer, this.topLayer);
    this.bgLayer.add(...backgroundTiles(getImage(UI.background)));
    this.alive = true;

    // the grid sits right of the back button
    const left = 230, right = view.W - 60;
    this.cols = Math.max(2, Math.floor((right - left + GRID.gap) / (GRID.thumbW + GRID.gap)));
    this.gridX = left + (right - left - (this.cols * GRID.thumbW + (this.cols - 1) * GRID.gap)) / 2;
    const clip = new Konva.Group({ clip: { x: 0, y: GRID.top - 20, width: view.W, height: GRID.bottom - GRID.top + 40 } });
    this.content = new Konva.Group();
    clip.add(this.content);
    this.layer.add(clip);
    this.contentH = 0;

    // swipe anywhere to scroll
    this.scrollPad = new Konva.Rect({ x: left - 20, y: 0, width: view.W, height: 900, fill: 'rgba(0,0,0,0)' });
    this.layer.add(this.scrollPad);
    this.scrollPad.moveToBottom(); // under the photos: catches swipes on empty space
    this.scrollPad.on('pointerdown', (e) => this.dragScroll(e.evt, null));

    roundButton(stage, this.layer, { x: 110, y: 110, r: 68 }, UI.back, () => { play('pop'); opts.onBack(); });
    this.layer.draw();
    this.load();
  }

  async load() {
    const photos = await listPhotos();
    if (!this.alive) return;
    if (!photos.length) {
      // nothing yet: a big empty picture frame that wiggles when tapped
      const s = 320, cx = view.W / 2 + 60;
      const icon = new Konva.Image({ image: getImage(UI.gallery), x: cx - s / 2, y: 450 - s / 2, width: s, height: s, opacity: 0.55 });
      icon.on('pointerdown', () => { play('boing'); wiggle(icon); });
      this.layer.add(icon);
      popIn(icon);
      this.layer.draw();
      return;
    }
    const w = GRID.thumbW;
    let h = w * 0.95;
    for (let i = 0; i < photos.length; i++) {
      const img = await loadDataUrl(photos[i].dataUrl);
      if (!this.alive) return;
      if (!img) continue;
      h = (w * img.height) / img.width;
      const col = i % this.cols, row = Math.floor(i / this.cols);
      const x = this.gridX + col * (w + GRID.gap), y = GRID.top + row * (h + GRID.gap);
      const g = new Konva.Group({ x: x + w / 2, y: y + h / 2 });
      g.add(new Konva.Rect({
        x: -w / 2 - 10, y: -h / 2 - 10, width: w + 20, height: h + 20, cornerRadius: 26, fill: '#fff',
        shadowColor: '#a0406a', shadowOpacity: 0.2, shadowBlur: 14, shadowOffsetY: 6,
      }));
      g.add(new Konva.Image({ image: img, x: -w / 2, y: -h / 2, width: w, height: h, cornerRadius: 18 }));
      g.on('pointerdown', (e) => this.dragScroll(e.evt, () => this.showBig(img)));
      this.content.add(g);
      this.contentH = y + h + GRID.gap - GRID.top;
      if (i < 12) popIn(g);
      this.layer.batchDraw();
    }
  }

  // A finger on the grid: scrolls if it moves up/down, otherwise counts as a tap.
  dragScroll(evt, onTap) {
    const visible = GRID.bottom - GRID.top;
    const startY = this.content.y();
    trackPointer(this.stage, evt, {
      onMove: (p, start, moved) => {
        if (!moved || this.contentH <= visible) return;
        this.content.y(clamp(startY + p.y - start.y, visible - this.contentH, 0));
        this.layer.batchDraw();
      },
      onEnd: (p, start, moved, cancelled) => { if (!moved && !cancelled && onTap) onTap(); },
    });
  }

  showBig(img) {
    play('pop');
    const g = new Konva.Group();
    g.add(new Konva.Rect({ width: view.W, height: 900, fill: 'rgba(90,40,70,0.6)' }));
    const maxW = view.W - 200, maxH = 780;
    const k = Math.min(maxW / img.width, maxH / img.height);
    const w = img.width * k, h = img.height * k;
    const frame = new Konva.Group({ x: view.W / 2, y: 450 });
    frame.add(new Konva.Rect({ x: -w / 2 - 16, y: -h / 2 - 16, width: w + 32, height: h + 32, cornerRadius: 34, fill: '#fff' }));
    frame.add(new Konva.Image({ image: img, x: -w / 2, y: -h / 2, width: w, height: h, cornerRadius: 22 }));
    g.add(frame);
    g.on('pointerdown', (e) => {
      trackPointer(this.stage, e.evt, { onEnd: (p, s, moved, cancelled) => { if (!cancelled) { g.destroy(); this.topLayer.draw(); } } });
    });
    this.topLayer.add(g);
    popIn(frame);
    this.topLayer.draw();
  }

  destroy() {
    this.alive = false;
    this.bgLayer.destroy();
    this.layer.destroy();
    this.topLayer.destroy();
  }
}
