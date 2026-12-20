// The scooping mini-game, shown in place of the tray after a flavour is picked.
// It shows one big freezer tray of the chosen flavour, seen from above.
// 'scoop' mode: drag the scooper back and forth over any part of the tray; each stroke leaves a
//   scoop mark where it was taken, and the scoop ball grows. When full, drag the scooper to the
//   cone or cup and let go to drop the scoop there.
// 'dip' mode (popsicle): only the tray is shown; the kitchen lets the child drag the popsicle into it.
import { TOOLS, UI } from '../catalog.js';
import { getImage } from './images.js';
import { trackPointer } from './drag.js';
import { bounce, popIn, squash, wiggle } from './fx.js';
import { play } from '../audio/sfx.js';

const MIN_STROKE = 50; // design px the bowl must travel one way for a stroke to count
const MAX_MARKS = 14;  // scoop marks kept in the cream

// colour helpers (flavour colours are #rrggbb)
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const hex = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
const lighter = (c, t) => mix(c, '#ffffff', t);
const darker = (c, t) => mix(c, '#4a2038', t);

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

    // One big freezer tray seen from above (a metal frame with the flavour's cream inside).
    // The cream is redrawn in the chosen flavour every time the station opens.
    const edge = 8, ty = y + 128;
    const th = Math.max(300, Math.min(470, height - 128 - 270));
    this.tubBox = { x: x + edge, y: ty, width: width - edge * 2, height: th };
    const B = this.tubBox;
    this.tubG = new Konva.Group({ x: B.x + B.width / 2, y: B.y + B.height / 2 });
    this.trayArt = new Konva.Group({ listening: false });
    this.marks = new Konva.Group({ listening: false });
    this.tubG.add(this.trayArt, this.marks);
    this.group.add(this.tubG);

    // Scooper: its group's origin is the grip, so the finger holds the handle and the
    // bowl (with the growing ball) stays visible above-left of the finger.
    const s = TOOLS.scooper;
    this.home = { x: x + width * 0.66, y: y + height - 66 }; // below the tray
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
    this.drawTray(def);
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

  // Draw the tray for a flavour, seen from above: metal frame, cream with swirls, a flavour face.
  drawTray(def) {
    const c = def.color, B = this.tubBox, w = B.width, h = B.height;
    this.trayArt.destroyChildren();
    this.marks.destroyChildren();
    const a = this.trayArt;
    a.add(new Konva.Rect({
      x: -w / 2, y: -h / 2, width: w, height: h, cornerRadius: 34, fill: '#e4ecf4', stroke: '#b9c8d8', strokeWidth: 6,
      shadowColor: '#5a2a40', shadowOpacity: 0.2, shadowBlur: 16, shadowOffsetY: 9,
    }));
    const m = 16, cw = w - m * 2, ch = h - m * 2;
    a.add(new Konva.Rect({ x: -cw / 2 - 3, y: -ch / 2 - 3, width: cw + 6, height: ch + 6, cornerRadius: 26, fill: darker(c, 0.3) }));
    a.add(new Konva.Rect({
      x: -cw / 2, y: -ch / 2, width: cw, height: ch, cornerRadius: 22,
      fillLinearGradientStartPoint: { x: 0, y: -ch / 2 }, fillLinearGradientEndPoint: { x: 0, y: ch / 2 },
      fillLinearGradientColorStops: [0, lighter(c, 0.4), 0.5, c, 1, darker(c, 0.12)],
    }));
    const swirl = (d, o, sw) => a.add(new Konva.Path({ data: d, stroke: lighter(c, 0.65), strokeWidth: sw, opacity: o, lineCap: 'round' }));
    for (let i = 0; i < 4; i++) {
      const yy = -ch / 2 + ch * (0.16 + i * 0.22), s = i % 2 ? 1 : -1;
      swirl(`M${-cw * 0.4} ${yy} Q${-cw * 0.2} ${yy - 34 * s} 0 ${yy} T${cw * 0.4} ${yy}`, 0.45 - i * 0.05, 9);
    }
    a.add(new Konva.Ellipse({ x: -cw * 0.3, y: -ch * 0.42, radiusX: cw * 0.16, radiusY: 9, fill: '#fff', opacity: 0.5, rotation: -6 }));
    const f = Math.min(130, cw * 0.38);
    a.add(new Konva.Image({ image: getImage(def.image), x: cw / 2 - f - 6, y: ch / 2 - f * 0.9 - 4, width: f, height: f, opacity: 0.9 }));
  }

  // The scraping / dipping area of the tray (the cream), in design space.
  creamZone(margin = 0) {
    const B = this.tubBox, m = 22;
    return { x0: B.x + m - margin, y0: B.y + m - margin, x1: B.x + B.width - m + margin, y1: B.y + B.height - m + margin };
  }

  // A round dent in the cream where a scoop was taken (design point p).
  addMark(p) {
    const c = this.def.color, g = new Konva.Group({ x: p.x - this.tubG.x(), y: p.y - this.tubG.y(), listening: false });
    g.add(new Konva.Ellipse({ radiusX: 50, radiusY: 38, fill: darker(c, 0.3), opacity: 0.5 }));
    g.add(new Konva.Ellipse({ y: 4, radiusX: 44, radiusY: 31, fill: darker(c, 0.1), opacity: 0.9 }));
    g.add(new Konva.Ellipse({ x: -12, y: -10, radiusX: 22, radiusY: 8, fill: '#fff', opacity: 0.35, rotation: -12 }));
    this.marks.add(g);
    popIn(g);
    while (this.marks.getChildren().length > MAX_MARKS) this.marks.getChildren()[0].destroy();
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
    this.addMark(this.bowlPoint());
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
