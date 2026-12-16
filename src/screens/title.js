// Title screen: a big bouncing ice cream, a big play button, the gallery button and the parent
// gear (hold 3 seconds). The first tap also switches on sound, which iPhones and iPads require.
import { UI, byId } from '../catalog.js';
import { getImage } from '../game/images.js';
import { roundButton } from '../game/button.js';
import { popIn, bounce, wiggle } from '../game/fx.js';
import { play } from '../audio/sfx.js';
import { view, backgroundTiles } from '../layout.js';
import { addGear } from './gear.js';

export class TitleScreen {
  // opts: { onPlay(), onGallery() }
  constructor(stage, opts) {
    this.stage = stage;
    this.bgLayer = new Konva.Layer({ listening: false });
    this.layer = new Konva.Layer();
    stage.add(this.bgLayer, this.layer);
    this.bgLayer.add(...backgroundTiles(getImage(UI.background)));
    const cx = view.W / 2;
    this.busy = false;

    // The "logo": a cone with three scoops and a cherry, made from the game's own pictures.
    this.logo = new Konva.Group({ x: cx - 260, y: 790 });
    const add = (id, size, x, y, extra = {}) => {
      const img = getImage(byId(id).image);
      const h = (size * img.height) / img.width;
      const n = new Konva.Image({ image: img, x: x - size / 2, y: y - h, width: size, height: h, listening: false, ...extra });
      this.logo.add(n);
      return n;
    };
    add('cone', 420, 0, 0);
    add('mint', 330, 0, -165);        // resting on the cone's rim
    add('strawberry', 330, -24, -345);
    add('vanilla', 300, 18, -510);
    add('cherry', 110, 24, -735);
    this.logo.scale({ x: 0.84, y: 0.84 });
    this.layer.add(this.logo);
    this.logo.on('pointerdown', () => { play('boing'); wiggle(this.logo); });
    popIn(this.logo);

    const go = (fn) => () => { if (this.busy) return; this.busy = true; play('pop'); setTimeout(fn, 180); };
    this.playBtn = roundButton(stage, this.layer, { x: cx + 250, y: 400, r: 170 }, UI.play, go(opts.onPlay), { bare: true });
    roundButton(stage, this.layer, { x: cx + 250, y: 720, r: 78 }, UI.gallery, go(opts.onGallery));
    addGear(stage, this.layer, { x: view.W - 90, y: 835, r: 50 }, this.layer, {
      onOpen: () => { this.busy = true; },
      onClose: () => { this.busy = false; },
    });

    // the play button bounces now and then: "tap me!"
    this.nudge = setInterval(() => {
      if (this.playBtn._bouncing) return;
      this.playBtn.scale({ x: 1, y: 1 }); // always bounce from full size (the pop-in may still be running)
      bounce(this.playBtn, 1.1);
    }, 2600);
    popIn(this.playBtn);
    this.layer.draw();
  }

  destroy() {
    clearInterval(this.nudge);
    this.bgLayer.destroy();
    this.layer.destroy();
  }
}
