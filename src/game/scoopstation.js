// The scooping mini-game, shown in place of the tray after a flavour is picked.
// 'scoop' mode: drag the scooper back and forth over the tub; the scoop ball grows with each
//   stroke. When full, drag the scooper to the cone or cup and let go to drop the scoop there.
// 'dip' mode (popsicle): only the tub is shown; the kitchen lets the child drag the popsicle into it.
import { TOOLS, UI } from '../catalog.js';
import { getImage, getTinted } from './images.js';
import { trackPointer } from './drag.js';
import { bounce, popIn, squash, wiggle } from './fx.js';
import { play } from '../audio/sfx.js';

const MIN_STROKE = 50; // design px the bowl must travel one way for a stroke to count

export class ScoopStation {
  // rect: the tray area. cb: { onBack(), onDropScoop(def, designPoint) -> true if it landed }
  // makeButton(cfg, icon, onTap, parent): the kitchen's round button maker.
  constructor(stage, layer, rect, cb, makeButton) {
    this.stage = stage;
    this.layer = layer;
    this.rect = rect;
    this.cb = cb;
    this.isOpen = false;
    this.mode = null;
    this.def = null;

    const { x, y, width, height } = rect;
    this.group = new Konva.Group({ visible: false });
    this.group.add(new Konva.Rect({ x, y, width, height, cornerRadius: 44, fill: 'rgba(255,255,255,0.5)' }));

    // Tub (cream picture is tinted with the flavour colour, the tub's front is drawn over it)
    const t = TOOLS.tub;
    this.tubBox = { x: x + width / 2 - t.size / 2, y: y + height - 30 - t.size * 0.96, width: t.size, height: t.size };
    this.tubG = new Konva.Group({ x: this.tubBox.x + t.size / 2, y: this.tubBox.y + t.size / 2 });
    const local = { x: -t.size / 2, y: -t.size / 2, width: t.size, height: t.size };
    this.cream = new Konva.Image({ image: getImage(t.cream), ...local, listening: false });
    this.tubG.add(this.cream, new Konva.Image({ image: getImage(t.image), ...local, listening: false }));
    this.group.add(this.tubG);

    // Scooper: its group's origin is the grip, so the finger holds the handle and the
    // bowl (with the growing ball) stays visible above-left of the finger.
    const s = TOOLS.scooper;
    this.home = { x: x + width * 0.66, y: y + 360 };
    this.bowlRel = { x: (s.bowl.x - s.grip.x) * s.size, y: (s.bowl.y - s.grip.y) * s.size };
    this.ballW = s.ball * s.size;
    this.ballRel = { x: this.bowlRel.x, y: this.bowlRel.y - this.ballW * 0.22 };
    this.scooper = new Konva.Group({ ...this.home });
    this.scooper.add(new Konva.Image({
      image: getImage(s.image), x: -s.grip.x * s.size, y: -s.grip.y * s.size, width: s.size, height: s.size,
    }));
    this.ball = new Konva.Image({
      x: this.ballRel.x, y: this.ballRel.y, width: this.ballW, height: this.ballW,
      offsetX: this.ballW / 2, offsetY: this.ballW / 2, visible: false, listening: false,
    });
    this.scooper.add(this.ball);
    this.scooper.on('pointerdown', (e) => this.dragScooper(e.evt));
    this.group.add(this.scooper);

    makeButton({ x: x + 66, y: y + 66, r: 52 }, UI.back, () => this.cb.onBack(), this.group);
    layer.add(this.group);
    this.progress = 0;
  }

  get full() { return this.progress >= TOOLS.swipesForScoop; }

  open(def, mode) {
    this.def = def;
    this.mode = mode;
    this.isOpen = true;
    this.cream.image(getTinted(TOOLS.tub.cream, def.color, TOOLS.tub.size));
    this.ball.image(getImage(def.image));
    this.scooper.visible(mode === 'scoop');
    this.scooper.position(this.home);
    this.setProgress(0, false);
    this.group.visible(true);
    this.group.moveToTop();
    popIn(this.tubG);
    this.layer.draw();
  }

  close() {
    this.isOpen = false;
    this.group.visible(false);
    this.layer.draw();
  }

  // The scraping / dipping area of the tub, in design space.
  creamZone(margin = 0) {
    const [a, b, c, d] = TOOLS.tub.creamArea, B = this.tubBox;
    return {
      x0: B.x + a * B.width - margin, y0: B.y + b * B.height - margin,
      x1: B.x + c * B.width + margin, y1: B.y + d * B.height + margin,
    };
  }

  inCream(p, margin = 0) {
    const z = this.creamZone(margin);
    return p.x > z.x0 && p.x < z.x1 && p.y > z.y0 && p.y < z.y1;
  }

  setProgress(n, animate = true) {
    this.progress = n;
    const k = 0.35 + 0.65 * Math.min(1, n / TOOLS.swipesForScoop);
    this.ball.visible(n > 0);
    if (animate) new Konva.Tween({ node: this.ball, duration: 0.3, scaleX: k, scaleY: k, easing: Konva.Easings.BackEaseOut }).play();
    else this.ball.scale({ x: k, y: k });
  }

  stroke(travel) {
    if (this.full || travel < MIN_STROKE) return;
    this.setProgress(this.progress + 1);
    squash(this.tubG);
    play('scrape');
    if (this.full) { this.sparkle(); bounce(this.scooper, 1.12); play('sparkle'); }
  }

  sparkle() {
    const c = { x: this.scooper.x() + this.ballRel.x, y: this.scooper.y() + this.ballRel.y };
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const dot = new Konva.Circle({
        x: c.x, y: c.y, radius: 9 + (i % 3) * 3, fill: i % 2 ? '#fff6a8' : '#ffffff', listening: false,
      });
      this.group.add(dot);
      new Konva.Tween({
        node: dot, duration: 0.6, x: c.x + Math.cos(a) * 120, y: c.y + Math.sin(a) * 120, opacity: 0,
        easing: Konva.Easings.EaseOut, onFinish: () => dot.destroy(),
      }).play();
    }
  }

  bowlPoint() { return { x: this.scooper.x() + this.bowlRel.x, y: this.scooper.y() + this.bowlRel.y }; }
  ballPoint() { return { x: this.scooper.x() + this.ballRel.x, y: this.scooper.y() + this.ballRel.y }; }

  goHome() {
    new Konva.Tween({ node: this.scooper, duration: 0.35, ...this.home, easing: Konva.Easings.BackEaseOut }).play();
  }

  dragScooper(evt) {
    let off = null, lastX = null, dir = 0, travel = 0;
    trackPointer(this.stage, evt, {
      onMove: (p, start, moved) => {
        if (!moved) return;
        if (!off) {
          off = { x: this.scooper.x() - start.x, y: this.scooper.y() - start.y };
          this.group.moveToTop(); // above the ice cream, so a full scoop can be carried over it
        }
        this.scooper.position({ x: p.x + off.x, y: p.y + off.y });
        if (this.full) return;
        // Count strokes: one stroke = the bowl moving one way across the cream far enough.
        const b = this.bowlPoint();
        if (this.inCream(b, 12)) {
          if (lastX !== null) {
            const dx = b.x - lastX, sg = Math.sign(dx);
            if (sg && sg === dir) travel += Math.abs(dx);
            else if (Math.abs(dx) > 1) { this.stroke(travel); dir = sg; travel = Math.abs(dx); }
          }
          lastX = b.x;
        } else {
          this.stroke(travel);
          lastX = null; dir = 0; travel = 0;
        }
      },
      onEnd: (p, start, moved, cancelled) => {
        if (!moved) { wiggle(this.scooper); return; }
        if (!this.full) this.stroke(travel);
        else if (!cancelled && !this.inCream(this.bowlPoint(), 40)) {
          if (this.cb.onDropScoop(this.def, this.ballPoint())) this.setProgress(0, false);
        }
        this.goHome();
      },
    });
  }
}
