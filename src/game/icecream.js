// The ice cream being made: its state, the shape geometry (stacking, where toppings can
// stick) and the drawing. All positions here are "local": (0,0) is the rim of the base,
// where the first scoop sits. Picture sizes and shape numbers come from catalog.js.
import { byId } from '../catalog.js';
import { getImage, getTinted } from './images.js';
import { plopIn, popIn, squash } from './fx.js';

export const MAX_SCOOPS = 8;
export const MAX_ITEMS = 80;
export const SNAP_DIST = 70; // a topping dropped this close to the edge is pulled onto the ice cream

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
let uidCounter = 0;
const newUid = () => `t${Date.now().toString(36)}${(uidCounter++).toString(36)}`;

// ---------------------------------------------------------------- state

export function newCreation() {
  return {
    base: 'cone',
    flavorStack: [],                     // [{ id, dx }] bottom to top; dx = small sideways offset
    popsicle: { body: null, dip: null }, // flavour ids, used when the base is the stick
    sauceStrokes: [],                    // M2
    items: [],                           // [{ uid, id, x, y, scale, rotation }] back to front
  };
}

export const holdsScoops = (s) => byId(s.base).holdsScoops !== false;
export const isEmpty = (s) =>
  s.base === 'cone' && !s.flavorStack.length && !s.items.length && !s.popsicle.body;

export function setBase(s, id) {
  s.base = id;
  resnapItems(s);
}

export function addScoop(s, id, dx = 0) {
  s.flavorStack.push({ id, dx: clamp(dx, -30, 30) });
}

export function removeTopScoop(s) {
  s.flavorStack.pop();
  resnapItems(s);
}

// Popsicle: first flavour colours the whole popsicle, a different one adds a 2-tone dip,
// tapping the body flavour again removes the dip.
export function tintPopsicle(s, id) {
  const p = s.popsicle;
  if (!p.body) p.body = id;
  else if (id === p.body) p.dip = null;
  else p.dip = id;
}

export function addItem(s, id, x, y) {
  const def = byId(id);
  const spin = def.upright ? 4 : 14;
  s.items.push({ uid: newUid(), id, x, y, scale: 1, rotation: Math.round(rand(-spin, spin)) });
}

export function moveItem(s, uid, x, y) {
  const i = s.items.findIndex((it) => it.uid === uid);
  if (i < 0) return;
  const [it] = s.items.splice(i, 1);
  it.x = x; it.y = y;
  s.items.push(it); // moved item comes to the front
}

export function removeItem(s, uid) {
  s.items = s.items.filter((it) => it.uid !== uid);
}

// After the shape changes (new base, scoop removed) pull floating toppings back onto it.
export function resnapItems(s) {
  for (const it of s.items) {
    const r = nearestInside(s, it);
    if (r.d > 0) { it.x = r.q.x; it.y = r.q.y; }
  }
}

// ---------------------------------------------------------------- geometry

function baseBox(s) {
  const b = byId(s.base);
  return { x: -b.anchor.x * b.size, y: -b.anchor.y * b.size, size: b.size, def: b };
}

// Where each scoop is drawn. Each scoop's "bottom seat" rests on the "top seat" of the one below.
export function scoopLayout(s) {
  if (!holdsScoops(s)) return [];
  let seatY = 0;
  return s.flavorStack.map((sc) => {
    const f = byId(sc.id);
    const size = f.size;
    const y = seatY - f.seat.bottom * size;
    seatY = y + f.seat.top * size;
    return { id: sc.id, x: sc.dx - size / 2, y, size, def: f };
  });
}

// Areas where toppings can stick: the base's box plus a circle per scoop.
export function hitShapes(s) {
  const bb = baseBox(s);
  const [x0, y0, x1, y1] = bb.def.hit;
  const shapes = [{
    type: 'rect',
    x0: bb.x + x0 * bb.size, y0: bb.y + y0 * bb.size,
    x1: bb.x + x1 * bb.size, y1: bb.y + y1 * bb.size,
  }];
  for (const sc of scoopLayout(s)) {
    const h = sc.def.scoopHit;
    shapes.push({ type: 'circle', cx: sc.x + h.cx * sc.size, cy: sc.y + h.cy * sc.size, r: h.r * sc.size });
  }
  return shapes;
}

// Distance from p to the ice cream (0 if on it) and the nearest point a little inside it.
export function nearestInside(s, p, inset = 12) {
  let best = null;
  for (const sh of hitShapes(s)) {
    let d, q;
    if (sh.type === 'rect') {
      const cx = clamp(p.x, sh.x0, sh.x1), cy = clamp(p.y, sh.y0, sh.y1);
      d = Math.hypot(p.x - cx, p.y - cy);
      q = { x: clamp(p.x, sh.x0 + inset, sh.x1 - inset), y: clamp(p.y, sh.y0 + inset, sh.y1 - inset) };
    } else {
      const dx = p.x - sh.cx, dy = p.y - sh.cy, dist = Math.hypot(dx, dy) || 1;
      d = Math.max(0, dist - sh.r);
      const rr = Math.min(dist, sh.r - inset);
      q = { x: sh.cx + (dx / dist) * rr, y: sh.cy + (dy / dist) * rr };
    }
    if (d === 0) return { d: 0, q: { x: p.x, y: p.y } };
    if (!best || d < best.d) best = { d, q };
  }
  return best;
}

// Where a dropped topping lands: on the spot, pulled in if close, or null (it falls off).
export function landingPoint(s, p, snap = SNAP_DIST) {
  const r = nearestInside(s, p);
  if (r.d === 0) return { x: p.x, y: p.y };
  return r.d <= snap ? r.q : null;
}

// A random spot for a tapped topping: on the top scoop, or on the base if there are none.
export function randomSpot(s) {
  const shapes = hitShapes(s);
  const sh = shapes[shapes.length - 1];
  if (sh.type === 'circle') {
    const a = rand(0, Math.PI * 2), r = Math.sqrt(Math.random()) * sh.r * 0.65;
    return { x: sh.cx + Math.cos(a) * r, y: sh.cy + Math.sin(a) * r };
  }
  return { x: rand(sh.x0 + 25, sh.x1 - 25), y: rand(sh.y0 + 25, sh.y1 - 25) };
}

export function bounds(s) {
  const bb = baseBox(s);
  let top = bb.y, bottom = bb.y + bb.size, left = bb.x, right = bb.x + bb.size;
  for (const sc of scoopLayout(s)) {
    top = Math.min(top, sc.y);
    left = Math.min(left, sc.x);
    right = Math.max(right, sc.x + sc.size);
  }
  for (const it of s.items) {
    const half = (byId(it.id).size * it.scale) / 2;
    top = Math.min(top, it.y - half);
  }
  return { top, bottom, left, right };
}

// ---------------------------------------------------------------- drawing

export class IceCreamView {
  // cfg: { x, bottom, maxH } in design space: centre line, where the base's bottom sits,
  // and the tallest the ice cream may be before it is shrunk to fit.
  constructor(layer, cfg) {
    this.cfg = cfg;
    this.shadow = new Konva.Ellipse({
      x: cfg.x, y: cfg.bottom - 18, radiusX: 120, radiusY: 20, fill: 'rgba(120,50,80,0.13)', listening: false,
    });
    this.group = new Konva.Group({ x: cfg.x, y: cfg.bottom - 240 });
    this.baseG = new Konva.Group();
    this.scoopG = new Konva.Group();
    this.itemG = new Konva.Group();
    this.group.add(this.baseG, this.scoopG, this.itemG);
    layer.add(this.shadow, this.group);
    this.onBaseDown = null;   // (node, evt)
    this.onScoopDown = null;  // (index, node, evt)
    this.onItemDown = null;   // (uid, node, evt)
    this.fitted = false;
    this.fitTween = null;
  }

  scale() { return this.group.scaleX(); }
  toLocal(p) { return this.group.getTransform().copy().invert().point(p); }
  toDesign(p) { return this.group.getTransform().point(p); }

  // Is a design-space point near the ice cream's outline box?
  isNear(s, designPoint, margin) {
    const p = this.toLocal(designPoint), b = bounds(s);
    const m = margin / this.scale();
    return p.x > b.left - m && p.x < b.right + m && p.y > b.top - m && p.y < b.bottom + m;
  }

  render(s, anim = null) {
    this.baseG.destroyChildren();
    this.scoopG.destroyChildren();
    this.itemG.destroyChildren();

    // Base
    const bb = baseBox(s), b = bb.def;
    const box = { x: bb.x, y: bb.y, width: bb.size, height: bb.size };
    const baseNode = new Konva.Image({ image: getImage(b.image), ...box });
    baseNode.on('pointerdown', (e) => this.onBaseDown && this.onBaseDown(baseNode, e.evt));
    this.baseG.add(baseNode);
    if (b.tint) {
      const bodyColor = s.popsicle.body ? byId(s.popsicle.body).color : '#ffffff';
      this.baseG.add(new Konva.Image({ image: getTinted(b.tint, bodyColor, bb.size), ...box, listening: false }));
      if (s.popsicle.dip) {
        const dipY = bb.y + b.dipLine * bb.size;
        const x0 = bb.x, x1 = bb.x + bb.size;
        const dip = new Konva.Group({
          listening: false,
          clipFunc(ctx) { // wavy edge, like chocolate dip
            ctx.moveTo(x0, bb.y);
            ctx.lineTo(x1, bb.y);
            const steps = 24;
            for (let i = steps; i >= 0; i--) {
              const x = x0 + ((x1 - x0) * i) / steps;
              ctx.lineTo(x, dipY + Math.sin(i * 1.3) * 10 + (i % 2) * 4);
            }
            ctx.closePath();
          },
        });
        dip.add(new Konva.Image({ image: getTinted(b.tint, byId(s.popsicle.dip).color, bb.size), ...box }));
        this.baseG.add(dip);
      }
      if (b.shine) this.baseG.add(new Konva.Image({ image: getImage(b.shine), ...box, listening: false }));
    }

    // Scoops
    scoopLayout(s).forEach((sc, i) => {
      const n = new Konva.Image({ image: getImage(sc.def.image), x: sc.x, y: sc.y, width: sc.size, height: sc.size });
      n.on('pointerdown', (e) => this.onScoopDown && this.onScoopDown(i, n, e.evt));
      this.scoopG.add(n);
    });

    // Toppings
    for (const it of s.items) {
      const def = byId(it.id), img = getImage(def.image);
      const w = def.size * it.scale, h = (w * img.height) / img.width;
      const n = new Konva.Image({
        image: img, x: it.x, y: it.y, width: w, height: h, offsetX: w / 2, offsetY: h / 2, rotation: it.rotation,
      });
      n.on('pointerdown', (e) => this.onItemDown && this.onItemDown(it.uid, n, e.evt));
      this.itemG.add(n);
    }

    if (anim === 'scoop' && this.scoopG.children.length) plopIn(this.scoopG.children[this.scoopG.children.length - 1]);
    if (anim === 'item' && this.itemG.children.length) popIn(this.itemG.children[this.itemG.children.length - 1]);
    if (anim === 'base') squash(this.baseG);

    this.fit(s);
    // Draw now (not on the next frame) so a very quick next tap hits the new shapes.
    this.group.getLayer().draw();
  }

  // Shrink the whole ice cream when it gets too tall, keeping the base on the counter.
  fit(s) {
    const b = bounds(s);
    const k = Math.min(1, this.cfg.maxH / (b.bottom - b.top));
    const y = this.cfg.bottom - b.bottom * k;
    if (this.fitTween) { this.fitTween.destroy(); this.fitTween = null; }
    if (!this.fitted) {
      this.group.setAttrs({ scaleX: k, scaleY: k, y });
      this.fitted = true;
    } else if (Math.abs(k - this.group.scaleX()) > 0.001 || Math.abs(y - this.group.y()) > 0.5) {
      this.fitTween = new Konva.Tween({
        node: this.group, duration: 0.35, scaleX: k, scaleY: k, y, easing: Konva.Easings.EaseInOut,
      });
      this.fitTween.play();
    }
    this.shadow.radiusX(((b.right - b.left) / 2) * k * 0.6);
  }
}
