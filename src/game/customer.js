// A family member standing at the counter: head-and-shoulders picture whose face changes
// (idle / happy / chew / love), breathes gently, giggles when tapped and talks.
import { characterById, characterImage } from '../catalog.js';
import { getImage } from './images.js';
import { bounce } from './fx.js';
import { say } from '../audio/voice.js';
import { play } from '../audio/sfx.js';

const WATCH_LINES = ['watch1', 'watch2', 'watch3'];
const EAT_LINES = ['eat1', 'eat2', 'eat3'];
const pick = (list) => list[Math.floor(Math.random() * list.length)];

export class Customer {
  // cfg: { x, bottom, width } the picture is centred on x and stands on y = bottom
  constructor(layer, id, cfg) {
    this.id = id;
    this.def = characterById(id);
    const img = getImage(characterImage(id, 'idle'));
    const h = (cfg.width * img.height) / img.width;
    this.group = new Konva.Group({ x: cfg.x, y: cfg.bottom });
    this.face = new Konva.Image({ image: img, width: cfg.width, height: h, offsetX: cfg.width / 2, offsetY: h });
    this.group.add(this.face);
    layer.add(this.group);
    this.faceTimer = null;
    this.lastWatch = 0;
    this.alive = true;
    this.breathe(true);
    this.group.on('pointerdown', () => this.giggle());
  }

  // Mouth position in design space (used to aim the ice cream and crumbs)
  mouth() {
    const f = this.face, s = this.group.scaleY();
    return { x: this.group.x(), y: this.group.y() - f.height() * 0.5 * s };
  }

  setFace(expr, ms = 0) {
    this.face.image(getImage(characterImage(this.id, expr)));
    clearTimeout(this.faceTimer);
    if (ms) this.faceTimer = setTimeout(() => this.alive && this.setFace('idle'), ms);
    this.group.getLayer() && this.group.getLayer().batchDraw();
  }

  breathe(first) {
    if (!this.alive) return;
    const grow = first || this.group.scaleY() <= 1;
    new Konva.Tween({
      node: this.group, duration: 1.3, scaleY: grow ? 1.015 : 1, scaleX: grow ? 0.995 : 1,
      easing: Konva.Easings.EaseInOut, onFinish: () => this.breathe(),
    }).play();
  }

  giggle() {
    play('pop');
    this.setFace('happy', 900);
    bounce(this.group, 1.05);
    say(this.id, pick(WATCH_LINES));
  }

  // Now and then, while the child decorates, the customer comments.
  watch(force = false) {
    const now = Date.now();
    if (!force && now - this.lastWatch < 6000) return;
    if (!force && Math.random() < 0.4) return;
    this.lastWatch = now;
    this.setFace('happy', 1200);
    bounce(this.group, 1.04);
    say(this.id, pick(WATCH_LINES));
  }

  receive(favorite) {
    this.setFace(favorite ? 'love' : 'happy', 2200);
    bounce(this.group, 1.08);
    say(this.id, favorite ? 'favorite' : 'receive');
  }

  chew(talk) {
    this.setFace('chew', 650);
    if (talk) say(this.id, pick(EAT_LINES));
  }

  thank() {
    this.setFace('love', 4000);
    bounce(this.group, 1.08);
    say(this.id, 'thanks');
  }

  destroy() {
    this.alive = false;
    clearTimeout(this.faceTimer);
    this.group.destroy();
  }
}
