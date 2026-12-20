// The scooping area, shown in place of the tray while the scoops tab is open.
// A freezer tray seen from above, with one well per flavour: the child chooses which flavour
// to scoop by dragging the scooper over that well.
// 'scoop' mode: drag the scooper back and forth over a well; the scoop ball (that flavour) grows
//   with each stroke. When full, drag the scooper to the cone or cup and let go to drop it there.
//   Scooping in another well starts over with that flavour.
// 'dip' mode (popsicle): no scooper; the kitchen lets the child drag the popsicle into a well.
import { TOOLS, byCategory } from '../catalog.js';
import { getImage } from './images.js';
import { trackPointer } from './drag.js';
import { bounce, popIn, squash, wiggle } from './fx.js';
import { play } from '../audio/sfx.js';

const MIN_STROKE = 50; // design px the bowl must travel one way for a stroke to count
const COLS = 2;
const MAX_MARKS = 5;   // scoop marks kept in a well

// colour helpers (flavour colours are #rrggbb)
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
const lighter = (c, t) => mix(c, '#ffffff', t);
const darker = (c, t) => mix(c, '#4a2038', t);

export class ScoopStation {
  // rect: the tray area. cb: { onDropScoop(def, designPoint) -> true if it landed, onFlavour(def) }
  constructor(stage, layer, rect, cb) {
    this.stage = stage;
    this.layer = layer;
    this.rect = rect;
    this.cb = cb;
    this.isOpen = false;
    this.mode = null;
    this.def = null;       // the flavour on the scooper right now
    this.announced = null; // the flavour whose name was last said

    const { x, y, width, height } = rect;
    this.group = new Konva.Group({ visible: false });
    this.group.add(new Konva.Rect({ x, y, width, height, cornerRadius: 44, fill: 'rgba(255,255,255,0.5)' }));

    // The freezer tray: a metal frame seen from above, with a well for each flavour.
    const flavours = byCategory('scoops');
    const rows = Math.ceil(flavours.length / COLS);
    const pad = 8, edge = 6, frameX = x + edge, frameY = y + 18, frameW = width - edge * 2; // tight, so wells stay >= 64 px on phones
    const wellW = (frameW - pad * (COLS + 1)) / COLS;
    const wellH = Math.min(158, wellW * 1.08);
    const frameH = pad + rows * (wellH + pad);
    this.frame = { x: frameX, y: frameY, width: frameW, height: frameH };
    this.group.add(new Konva.Rect({
      ...this.frame, cornerRadius: 30, fill: '#e4ecf4', stroke: '#b9c8d8', strokeWidth: 6,
      shadowColor: '#5a2a40', shadowOpacity: 0.18, shadowBlur: 14, shadowOffsetY: 8,
    }));
    this.group.add(new Konva.Rect({
      x: frameX + 8, y: frameY + 8, width: frameW - 16, height: frameH - 16, cornerRadius: 24, stroke: '#ffffff', strokeWidth: 3, opacity: 0.8, listening: false,
    }));
    this.wells = flavours.map((def, i) => {
      const col = i % COLS, row = Math.floor(i / COLS);
      const w = this.makeWell(def, wellW, wellH);
      w.g.position({ x: frameX + pad + col * (wellW + pad) + wellW / 2, y: frameY + pad + row * (wellH + pad) + wellH / 2 });
      this.group.add(w.g);
      return w;
    });

    // Scooper: its group's origin is the grip, so the finger holds the handle and the
    // bowl (with the growing ball) stays visible above-left of the finger.
    const s = TOOLS.scooper;
    this.home = { x: x + width * 0.62, y: y + height - 66 };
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

    layer.add(this.group);
    this.progress = 0;
  }

  // One flavour well, drawn from above: the cream surface with swirls and a little picture of
  // the flavour (so a child can tell them apart even when colours are close).
  makeWell(def, w, h) {
    const c = def.color;
    const g = new Konva.Group();
    g.add(new Konva.Rect({ x: -w / 2, y: -h / 2, width: w, height: h, cornerRadius: 22, fill: darker(c, 0.3), shadowColor: '#5a2a40', shadowOpacity: 0.2, shadowBlur: 6, shadowOffsetY: 3 }));
    const cream = new Konva.Rect({
      x: -w / 2 + 5, y: -h / 2 + 5, width: w - 10, height: h - 10, cornerRadius: 18,
      fillLinearGradientStartPoint: { x: 0, y: -h / 2 }, fillLinearGradientEndPoint: { x: 0, y: h / 2 },
      fillLinearGradientColorStops: [0, lighter(c, 0.35), 0.55, c, 1, darker(c, 0.12)],
    });
    g.add(cream);
    const sw = (d, o) => new Konva.Path({ data: d, stroke: lighter(c, 0.6), strokeWidth: 7, opacity: o, lineCap: 'round', listening: false });
    g.add(sw(`M${-w * 0.34} ${-h * 0.18} Q${-w * 0.1} ${-h * 0.4} ${w * 0.18} ${-h * 0.24} T${w * 0.34} ${-h * 0.05}`, 0.55));
    g.add(sw(`M${-w * 0.3} ${h * 0.02} Q${-w * 0.05} ${-h * 0.14} ${w * 0.2} ${h * 0.0}`, 0.4));
    g.add(new Konva.Ellipse({ x: -w * 0.22, y: -h * 0.3, radiusX: w * 0.12, radiusY: h * 0.05, fill: '#fff', opacity: 0.45, rotation: -15, listening: false }));
    const icon = w * 0.5;
    g.add(new Konva.Image({ image: getImage(def.image), x: -icon / 2 + w * 0.06, y: h * 0.5 - icon * 0.78, width: icon, height: icon, listening: false }));
    const marks = new Konva.Group({ listening: false });
    g.add(marks);
    return { def, g, w, h, marks, cream };
  }

  get full() { return this.progress >= TOOLS.swipesForScoop; }

  open(mode) {
    this.isOpen = true;
    this.group.visible(true);
    this.group.moveToTop();
    this.setMode(mode);
    popIn(this.group);
    this.layer.draw();
  }

  // 'scoop' (scooper shown) or 'dip' (popsicle: only the wells)
  setMode(mode) {
    this.mode = mode;
    this.def = null;
    this.ball.visible(false);
    this.scooper.visible(mode === 'scoop');
    this.scooper.position(this.home);
    this.setProgress(0, false);
    this.layer.batchDraw();
  }

  close() {
    this.isOpen = false;
    this.group.visible(false);
    this.layer.draw();
  }

  // The well under a design point (or null). margin makes the well bigger for the test.
  wellAt(p, margin = 0) {
    for (const wl of this.wells) {
      const c = wl.g.position();
      if (Math.abs(p.x - c.x) < wl.w / 2 + margin && Math.abs(p.y - c.y) < wl.h / 2 + margin) return wl;
    }
    return null;
  }

  overTray(p, margin = 0) {
    const f = this.frame;
    return p.x > f.x - margin && p.x < f.x + f.width + margin && p.y > f.y - margin && p.y < f.y + f.height + margin;
  }

  setProgress(n, animate = true) {
    this.progress = n;
    const k = 0.35 + 0.65 * Math.min(1, n / TOOLS.swipesForScoop);
    this.ball.visible(n > 0 && !!this.def);
    if (animate) new Konva.Tween({ node: this.ball, duration: 0.3, scaleX: k, scaleY: k, easing: Konva.Easings.BackEaseOut }).play();
    else this.ball.scale({ x: k, y: k });
  }

  // Start scooping a flavour (only while the scooper is empty or holds another flavour part-full).
  pickFlavour(def) {
    if (this.full || this.def === def) return;
    this.def = def;
    this.ball.image(getImage(def.image));
    this.setProgress(0, false);
    if (this.announced !== def) { this.announced = def; if (this.cb.onFlavour) this.cb.onFlavour(def); }
  }

  stroke(travel, well) {
    if (this.full || travel < MIN_STROKE || !well) return;
    this.setProgress(this.progress + 1);
    squash(well.g);
    this.addMark(well);
    play('scrape');
    if (this.full) { this.sparkle(); bounce(this.scooper, 1.12); play('sparkle'); }
  }

  // A curved scoop mark in the cream (a few are kept)
  addMark(well) {
    const { w, h } = well, c = well.def.color;
    const x0 = -w * 0.3 + Math.random() * w * 0.1, y0 = -h * 0.25 + Math.random() * h * 0.5;
    const m = new Konva.Path({
      data: `M${x0} ${y0} Q${x0 + w * 0.25} ${y0 - h * 0.2} ${x0 + w * 0.5} ${y0 + h * 0.02}`,
      stroke: darker(c, 0.28), strokeWidth: 9, opacity: 0.45, lineCap: 'round', listening: false,
    });
    well.marks.add(m);
    while (well.marks.getChildren().length > MAX_MARKS) well.marks.getChildren()[0].destroy();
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

  // Back to an empty scooper (after dropping a scoop, or when the base changed)
  empty() {
    this.def = null;
    this.setProgress(0, false);
  }

  dragScooper(evt) {
    let off = null, lastX = null, dir = 0, travel = 0, cur = null;
    trackPointer(this.stage, evt, {
      onMove: (p, start, moved) => {
        if (!moved) return;
        if (!off) {
          off = { x: this.scooper.x() - start.x, y: this.scooper.y() - start.y };
          this.group.moveToTop(); // above the ice cream, so a full scoop can be carried over it
        }
        this.scooper.position({ x: p.x + off.x, y: p.y + off.y });
        if (this.full) return;
        // Count strokes: one stroke = the bowl moving one way across a well far enough.
        const b = this.bowlPoint();
        const well = this.wellAt(b, 6);
        if (well) {
          if (well !== cur) { // moved into another well: start over with that flavour
            this.stroke(travel, cur);
            cur = well; lastX = null; dir = 0; travel = 0;
            this.pickFlavour(well.def);
          }
          if (lastX !== null) {
            const dx = b.x - lastX, sg = Math.sign(dx);
            if (sg && sg === dir) travel += Math.abs(dx);
            else if (Math.abs(dx) > 1) { this.stroke(travel, well); dir = sg; travel = Math.abs(dx); }
          }
          lastX = b.x;
        } else {
          this.stroke(travel, cur);
          cur = null; lastX = null; dir = 0; travel = 0;
        }
      },
      onEnd: (p, start, moved, cancelled) => {
        if (!moved) { wiggle(this.scooper); return; }
        if (!this.full) this.stroke(travel, cur);
        else if (!cancelled && !this.overTray(this.bowlPoint(), 20)) {
          if (this.cb.onDropScoop(this.def, this.ballPoint())) this.empty();
        }
        this.goHome();
      },
    });
  }
}
