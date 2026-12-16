// "Who is it for?" screen: six family faces. Tap one to start making an ice cream for them.
// The small gear in the corner opens parent settings, but only after holding it for 3 seconds.
import { UI, CHARACTERS, characterImage } from '../catalog.js';
import { getImage } from '../game/images.js';
import { trackPointer } from '../game/drag.js';
import { bounce, popIn } from '../game/fx.js';
import { play } from '../audio/sfx.js';
import { say } from '../audio/voice.js';
import { addGear } from './gear.js';

const CARD = { w: 330, h: 300, cols: 3, gapX: 70, gapY: 50, top: 170 };
const GEAR = { x: 1510, y: 835, r: 50 };

export class PickScreen {
  // opts.onPick(characterId)
  constructor(stage, opts) {
    this.stage = stage;
    this.opts = opts;
    this.bgLayer = new Konva.Layer({ listening: false });
    this.layer = new Konva.Layer();
    stage.add(this.bgLayer, this.layer);
    this.bgLayer.add(new Konva.Image({ image: getImage(UI.background), width: 1600, height: 900 }));
    this.busy = false;
    this.timer = null;

    const totalW = CARD.cols * CARD.w + (CARD.cols - 1) * CARD.gapX;
    const left = (1600 - totalW) / 2;
    CHARACTERS.forEach((c, i) => {
      const col = i % CARD.cols, row = Math.floor(i / CARD.cols);
      this.addCard(c, left + col * (CARD.w + CARD.gapX) + CARD.w / 2, CARD.top + row * (CARD.h + CARD.gapY) + CARD.h / 2);
    });
    addGear(stage, this.layer, GEAR, this.layer, {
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
