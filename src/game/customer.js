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

// Where smears go, one more per bite, relative to the mouth (picture units, 400 x 500 picture).
// drip: a little drop running down from the smear.
const MESS_SPOTS = [
  { dx: -46, dy: -2, r: 17 },             // left corner of the mouth
  { dx: 44, dy: 4, r: 15 },               // right corner
  { dx: 4, dy: 36, r: 20, drip: true },   // chin
  { dx: -4, dy: -42, r: 10 },             // tip of the nose
  { dx: -80, dy: -24, r: 13 },            // left cheek
  { dx: 74, dy: -14, r: 12, drip: true }, // right cheek
  { dx: -30, dy: 40, r: 11 },
  { dx: 34, dy: -30, r: 9 },
];

// darker shade of a colour, for the smear's edge (so pale flavours still show on the face)
function shade(hex, t) {
  const n = parseInt(hex.slice(1), 16);
  const c = [n >> 16, (n >> 8) & 255, n & 255].map((v) => Math.round(v * (1 - t)));
  return `rgb(${c.join(',')})`;
}

// An irregular round blob of ice cream with a shiny spot.
function smear(x, y, r, color, drip) {
  const g = new Konva.Group({ x, y, listening: false });
  const pts = [];
  const n = 9, seed = Math.random() * 10;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2, rr = r * (0.8 + 0.35 * Math.abs(Math.sin(seed + i * 1.7)));
    pts.push(Math.cos(a) * rr, Math.sin(a) * rr * 0.85);
  }
  const edge = shade(color, 0.22);
  if (drip) {
    g.add(new Konva.Path({
      data: `M${-r * 0.35} 0 C${-r * 0.35} ${r * 1.4} ${-r * 0.5} ${r * 1.9} 0 ${r * 1.95} C${r * 0.5} ${r * 1.9} ${r * 0.35} ${r * 1.4} ${r * 0.35} 0 Z`,
      fill: color, stroke: edge, strokeWidth: 2.5,
    }));
  }
  g.add(new Konva.Line({ points: pts, closed: true, tension: 0.45, fill: color, stroke: edge, strokeWidth: 2.5 }));
  g.add(new Konva.Ellipse({ x: -r * 0.3, y: -r * 0.3, radiusX: r * 0.28, radiusY: r * 0.18, fill: '#fff', opacity: 0.6, rotation: -20 }));
  return g;
}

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
    // Ice cream smears around the mouth (they grow with every bite; the napkin wipes them off)
    // (pictures are 400 x 500 units; browsers may report a different natural size for SVGs,
    // so measure from the size it is drawn at)
    this.k = h / 500;
    this.mouthAt = { x: 0, y: -(500 - (this.def.mouthY || 285)) * this.k };
    this.mess = new Konva.Group({ listening: false });
    this.group.add(this.mess);
    this.messCount = 0;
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

  // One more smear of the given colour, plus a tiny extra drop now and then.
  addMess(color) {
    const sp = MESS_SPOTS[this.messCount % MESS_SPOTS.length];
    const k = this.k, m = this.mouthAt;
    const jitter = () => (Math.random() - 0.5) * 8 * k;
    const g = smear(m.x + sp.dx * k + jitter(), m.y + sp.dy * k + jitter(), sp.r * k, color, sp.drip);
    this.mess.add(g);
    g.scale({ x: 0.2, y: 0.2 });
    new Konva.Tween({ node: g, duration: 0.25, scaleX: 1, scaleY: 1, easing: Konva.Easings.BackEaseOut }).play();
    if (Math.random() < 0.5) {
      const d = smear(m.x + (sp.dx + (Math.random() - 0.5) * 50) * k, m.y + (sp.dy + (Math.random() - 0.5) * 40) * k, 5 * k, color, false);
      this.mess.add(d);
    }
    this.messCount++;
  }

  get isMessy() { return this.mess.getChildren().length > 0; }

  // Rub the napkin at design point p (radius r): smears under it fade a bit more each rub.
  // Returns how many smears were touched.
  wipeAt(p, r) {
    const t = this.group.getTransform();
    let touched = 0;
    for (const g of [...this.mess.getChildren()]) {
      const c = t.point(g.position());
      if (Math.hypot(c.x - p.x, c.y - p.y) > r) continue;
      touched++;
      const o = g.opacity() - 0.15;
      if (o <= 0.05) g.destroy();
      else { g.opacity(o); g.scale({ x: g.scaleX() * 0.9, y: g.scaleY() * 0.9 }); }
    }
    return touched;
  }

  destroy() {
    this.alive = false;
    clearTimeout(this.faceTimer);
    this.group.destroy();
  }
}
