// "Who is it for?" screen: six family faces. Tap one to start making an ice cream for them.
// The small gear in the corner opens parent settings, but only after holding it for 3 seconds.
import { UI, CHARACTERS, characterImage } from '../catalog.js';
import { getImage } from '../game/images.js';
import { trackPointer } from '../game/drag.js';
import { bounce, popIn } from '../game/fx.js';
import { play } from '../audio/sfx.js';
import { say } from '../audio/voice.js';
import { addGear } from './gear.js';
import { roundButton } from '../game/button.js';
import { view, backgroundTiles } from '../layout.js';

const CARD = { w: 330, h: 300, cols: 3, gapX: 70, gapY: 50, top: 170 };

export class PickScreen {
  // opts: { onPick(characterId), onBack() }
  constructor(stage, opts) {
    this.stage = stage;
    this.opts = opts;
    this.bgLayer = new Konva.Layer({ listening: false });
    this.layer = new Konva.Layer();
    stage.add(this.bgLayer, this.layer);
    this.bgLayer.add(...backgroundTiles(getImage(UI.background)));
    this.busy = false;
    this.timer = null;

    const totalW = CARD.cols * CARD.w + (CARD.cols - 1) * CARD.gapX;
    const left = (view.W - totalW) / 2;
    CHARACTERS.forEach((c, i) => {
      const col = i % CARD.cols, row = Math.floor(i / CARD.cols);
      this.addCard(c, left + col * (CARD.w + CARD.gapX) + CARD.w / 2, CARD.top + row * (CARD.h + CARD.gapY) + CARD.h / 2);
    });
    roundButton(stage, this.layer, { x: 110, y: 110, r: 68 }, UI.back, () => {
      if (this.busy) return;
      play('pop');
      if (opts.onBack) opts.onBack();
    });
    addGear(stage, this.layer, { x: view.W - 90, y: 835, r: 50 }, this.layer, {
      onOpen: () => { this.busy = true; },
      onClose: () => { this.busy = false; },
    });
    this.layer.draw();
  }

  addCard(c, x, y) {
    const g = new Konva.Group({ x, y });
    g.add(new Konva.Rect({
      x: -CARD.w / 2, y: -CARD.h / 2, width: CARD.w, height: CARD.h, cornerRadius: 56, fill: '#ffffff',
      shadowColor: '#a0406a', shadowOpacity: 0.2, shadowBlur: 22, shadowOffsetY: 10,
    }));
    const img = getImage(characterImage(c.id, 'idle'));
    const w = 250, h = (w * img.height) / img.width;
    const face = new Konva.Image({ image: img, x: -w / 2, y: CARD.h / 2 - h - 22, width: w, height: h, listening: false });
    // keep the shoulders inside the rounded card
    g.add(face);
    g.on('pointerdown', (e) => {
      if (this.busy) return;
      trackPointer(this.stage, e.evt, {
        onEnd: (p, start, moved, cancelled) => {
          if (cancelled || moved || this.busy) return;
          this.busy = true;
          play('pop');
          bounce(g, 1.12);
          face.image(getImage(characterImage(c.id, 'happy')));
          this.layer.batchDraw();
          say(c.id, 'hello');
          setTimeout(() => this.opts.onPick(c.id), 1100);
        },
      });
    });
    this.layer.add(g);
    popIn(g);
  }

  destroy() {
    clearTimeout(this.timer);
    this.bgLayer.destroy();
    this.layer.destroy();
  }
}
