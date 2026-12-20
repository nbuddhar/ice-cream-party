// The ice cream being made: its state, the shape geometry (stacking, where toppings can
// stick) and the drawing. All positions here are "local": (0,0) is the rim of the base,
// where the first scoop sits. Picture sizes and shape numbers come from catalog.js.
import { byId } from '../catalog.js';
import { getImage, getTinted } from './images.js';
import { plopIn, popIn, squash } from './fx.js';

export const MAX_SCOOPS = 10;
export const MAX_LAYERS = 4;  // popsicle flavour layers
export const MAX_ITEMS = 80;
export const SNAP_DIST = 70;  // a topping dropped this close to the edge is pulled onto the ice cream
const REST_K = 0.55;          // how deeply scoops sink into each other (smaller = more squished together)
const SCOOP_REACH = 260;      // scoops can't be placed further sideways than this from the middle
export const SCOOP_SIZES = [0.72, 1, 1.3, 1.6, 1.9]; // small .. extra big (the ＋ / − bubbles step through these)

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const rand = (lo, hi) => lo + Math.random() * (hi - lo);
let uidCounter = 0;
const newUid = () => `t${Date.now().toString(36)}${(uidCounter++).toString(36)}`;

// ---------------------------------------------------------------- state

export function newCreation() {
  return {
    base: 'cone',
    scoops: [],              // [{ uid, id, x, y, scale }] x,y = the point the scoop rests on; scale = one of SCOOP_SIZES
    popsicle: { layers: [] }, // flavour ids, bottom to top, used when the base is the stick
    // Sauce, sprinkles and toppings are stacked in the order they were put on: each has
    // z (a counter), and whatever was added or moved last is drawn on top.
    sauceStrokes: [],        // [{ id, z, points: [x, y, ...], w }] poured sauce: the pool on top and the drips (w = line width)
    sprinkles: [],           // [{ id, z, c, x, y, r }] one entry per sprinkle piece (c = colour)
    items: [],               // [{ uid, id, z, x, y, scale, rotation }]
    seq: 0,                  // last z handed out
  };
}

const nextZ = (s) => (s.seq = (s.seq || 0) + 1);

export const MAX_SAUCE_POINTS = 6000; // all strokes together; keeps older phones smooth
export const MAX_SPRINKLES = 1200;

export const holdsScoops = (s) => byId(s.base).holdsScoops !== false;
export const isEmpty = (s) =>
  s.base === 'cone' && !s.scoops.length && !s.items.length && !s.popsicle.layers.length &&
  !s.sauceStrokes.length && !s.sprinkles.length;

export const saucePointCount = (s) => s.sauceStrokes.reduce((n, st) => n + st.points.length / 2, 0);

export function addSauceStroke(s, id, points) {
  s.sauceStrokes.push({ id, z: nextZ(s), points: points.map((v) => Math.round(v)) });
}

// One pour = several lines (the pool on top and its drips), one undo step, one layer.
export function addSaucePour(s, id, lines) {
  const z = nextZ(s);
  for (const ln of lines) {
    if (ln.points.length < 2) continue;
    s.sauceStrokes.push({ id, z, w: Math.round(ln.w), points: ln.points.map((v) => Math.round(v)) });
  }
}

// The top edge of the ice cream at local x (where poured sauce lands), or null if there is
// nothing under x. Scoops count as their round part; otherwise the top of the base.
export function topSurfaceY(s, x) {
  let best = null;
  for (const sh of hitShapes(s)) {
    let y = null;
    if (sh.type === 'circle') {
      const dx = x - sh.cx;
      if (Math.abs(dx) < sh.r) y = sh.cy - Math.sqrt(sh.r * sh.r - dx * dx);
    } else if (x >= sh.x0 && x <= sh.x1) {
      y = sh.y0;
    }
    if (y !== null && (best === null || y < best)) best = y;
  }
  return best;
}

export function addSprinkles(s, pieces) {
  const room = MAX_SPRINKLES - s.sprinkles.length;
  if (room <= 0) return;
  const z = nextZ(s); // one shake = one layer
  s.sprinkles.push(...pieces.slice(0, room).map((p) => ({ ...p, z })));
}

// Is a local point on the ice cream? (sprinkles that miss are not kept)
export const isOnIceCream = (s, p) => nearestInside(s, p).d === 0;

// Rub out sauce (which='sauce') or sprinkles (which='sprinkles') near local point p, radius r.
// A touched sauce line is wiped whole. apply=false only checks whether anything would go.
export function eraseAt(s, p, r, which, apply = true) {
  let changed = false;
  if (which === 'sauce') {
    const keep = s.sauceStrokes.filter((st) => {
      const reach = r + (st.w || byId(st.id).width) / 2;
      for (let i = 0; i < st.points.length; i += 2) {
        if (Math.hypot(st.points[i] - p.x, st.points[i + 1] - p.y) < reach) return false;
      }
      return true;
    });
    changed = keep.length !== s.sauceStrokes.length;
    if (changed && apply) s.sauceStrokes = keep;
  } else {
    const keep = s.sprinkles.filter((q) => Math.hypot(q.x - p.x, q.y - p.y) >= r);
    changed = keep.length !== s.sprinkles.length;
    if (changed && apply) s.sprinkles = keep;
  }
  return changed;
}

export function scaleItem(s, uid, factor) {
  const it = s.items.find((o) => o.uid === uid);
  if (it) it.scale = clamp(Math.round(it.scale * factor * 100) / 100, 0.5, 3.6);
}

export function rotateItem(s, uid, deg) {
  const it = s.items.find((o) => o.uid === uid);
  if (it) it.rotation = (it.rotation + deg) % 360;
}

export function setBase(s, id) {
  s.base = id;
  if (holdsScoops(s)) resettleScoops(s);
  resnapItems(s);
}

// --- Scoops land where they are dropped and rest on whatever is under them:
// the rim of the cone/cup, or one or two other scoops (treated as circles).

const scoopScale = (sc) => sc.scale || 1;

function scoopGeom(sc) {
  const f = byId(sc.id), S = f.size * scoopScale(sc);
  return { S, r: f.scoopHit.r * S, lift: (f.seat.bottom - f.scoopHit.cy) * S };
}

// The resting height for a scoop at sc.x, or null if nothing is under it.
function restY(s, sc, others) {
  const g = scoopGeom(sc);
  const b = byId(s.base);
  let best = null;
  if (Math.abs(sc.x) <= (b.rimWidth * b.size) / 2 + g.S * 0.15) best = 0; // on the rim (may overhang a bit)
  for (const o of others) {
    const go = scoopGeom(o);
    const D = REST_K * (g.r + go.r);
    const dx = sc.x - o.x;
    if (Math.abs(dx) >= D) continue;
    const y = (o.y - go.lift) - Math.sqrt(D * D - dx * dx) + g.lift;
    if (best === null || y < best) best = y; // the highest support wins, like dropping from above
  }
  return best;
}

function settle(s, sc, others) {
  sc.x = clamp(sc.x, -SCOOP_REACH, SCOOP_REACH);
  for (let i = 0; i < 80; i++) {
    const y = restY(s, sc, others);
    if (y !== null) { sc.y = y; return; }
    sc.x *= 0.93; // nothing underneath: slide inwards until it finds support
  }
  sc.x = 0;
  sc.y = restY(s, sc, others) ?? 0;
}

// Let every scoop fall again (bottom ones first) after something under them changed.
export function resettleScoops(s) {
  const done = [];
  for (const sc of [...s.scoops].sort((a, b) => b.y - a.y)) {
    settle(s, sc, done);
    done.push(sc);
  }
  s.scoops = done;
}

export function addScoop(s, id, x) {
  const sc = { uid: newUid(), id, x, y: 0, scale: 1 };
  settle(s, sc, s.scoops);
  s.scoops.push(sc);
  return sc.uid;
}

// x for a tapped flavour: just above the highest scoop, or on the rim.
export function tapScoopX(s) {
  if (!s.scoops.length) return rand(-10, 10);
  const top = s.scoops.reduce((a, b) => (b.y < a.y ? b : a));
  return top.x + rand(-10, 10);
}

export function moveScoop(s, uid, x) {
  const sc = s.scoops.find((o) => o.uid === uid);
  if (!sc) return;
  s.scoops = s.scoops.filter((o) => o !== sc);
  resettleScoops(s);
  sc.x = x;
  settle(s, sc, s.scoops);
  s.scoops.push(sc);
  resnapItems(s);
}

// Make a scoop one size bigger (step +1) or smaller (step -1). Scoops on top of it move up or
// down with it, and toppings, sprinkles and sauce stay on the scoop they were on.
// Returns false if it is already the biggest / smallest.
export function resizeScoop(s, uid, step) {
  const sc = s.scoops.find((o) => o.uid === uid);
  if (!sc) return false;
  const i = SCOOP_SIZES.indexOf(scoopScale(sc));
  const next = SCOOP_SIZES[(i < 0 ? 1 : i) + step];
  if (next === undefined) return false;
  carryDecorations(s, () => {
    sc.scale = next;
    resettleScoops(s);
  });
  resnapItems(s);
  return true;
}

// Run change(), keeping every decoration at the same spot on the scoop it was sitting on.
function carryDecorations(s, change) {
  const circles = () => {
    const m = new Map();
    for (const sc of scoopLayout(s)) {
      const h = sc.def.scoopHit;
      m.set(sc.uid, { cx: sc.x + h.cx * sc.size, cy: sc.y + h.cy * sc.size, r: h.r * sc.size });
    }
    return m;
  };
  const before = circles();
  // which scoop is a point on? the highest one wins (it is drawn in front)
  const owner = (x, y) => {
    let best = null;
    for (const [uid, c] of before) {
      if (Math.hypot(x - c.cx, y - c.cy) <= c.r && (!best || c.cy < best.c.cy)) best = { uid, c };
    }
    return best;
  };
  const pins = [];
  const pin = (obj, kx, ky) => {
    const o = owner(obj[kx], obj[ky]);
    if (o) pins.push({ obj, kx, ky, uid: o.uid, u: (obj[kx] - o.c.cx) / o.c.r, v: (obj[ky] - o.c.cy) / o.c.r });
  };
  for (const it of s.items) pin(it, 'x', 'y');
  for (const p of s.sprinkles) pin(p, 'x', 'y');
  for (const st of s.sauceStrokes) for (let i = 0; i < st.points.length; i += 2) pin(st.points, i, i + 1);
  change();
  const after = circles();
  for (const p of pins) {
    const c = after.get(p.uid);
    if (!c) continue;
    p.obj[p.kx] = Math.round((c.cx + p.u * c.r) * 10) / 10;
    p.obj[p.ky] = Math.round((c.cy + p.v * c.r) * 10) / 10;
  }
}

// Centre and radius of one scoop's round part (local), for its edit bubbles.
export function scoopCircle(s, uid) {
  const sc = scoopLayout(s).find((o) => o.uid === uid);
  if (!sc) return null;
  const h = sc.def.scoopHit;
  return { x: sc.x + h.cx * sc.size, y: sc.y + h.cy * sc.size, r: h.r * sc.size };
}

export const scoopSizeIndex = (s, uid) => {
  const sc = s.scoops.find((o) => o.uid === uid);
  return sc ? SCOOP_SIZES.indexOf(scoopScale(sc)) : -1;
};

export function removeScoop(s, uid) {
  s.scoops = s.scoops.filter((o) => o.uid !== uid);
  resettleScoops(s);
  resnapItems(s);
}

// Popsicle: every flavour adds a new layer on top (up to MAX_LAYERS);
// when full, a new flavour replaces the top layer.
export function addLayer(s, id) {
  const L = s.popsicle.layers;
  if (L.length && L[L.length - 1] === id) return false; // same as the top layer: nothing to change
  if (L.length >= MAX_LAYERS) L[L.length - 1] = id;
  else L.push(id);
  return true;
}

export function addItem(s, id, x, y) {
  const def = byId(id);
  const spin = def.upright ? 4 : 14;
  const uid = newUid();
  s.items.push({ uid, id, z: nextZ(s), x, y, scale: 1, rotation: Math.round(rand(-spin, spin)) });
  return uid;
}

export function moveItem(s, uid, x, y) {
  const i = s.items.findIndex((it) => it.uid === uid);
  if (i < 0) return;
  const [it] = s.items.splice(i, 1);
  it.x = x; it.y = y;
  it.z = nextZ(s);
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

// Picture boxes for the scoops, lowest first (so higher scoops' drips overlap lower ones).
export function scoopLayout(s) {
  if (!holdsScoops(s)) return [];
  return [...s.scoops].sort((a, b) => b.y - a.y).map((sc) => {
    const f = byId(sc.id);
    const size = f.size * scoopScale(sc);
    return { uid: sc.uid, id: sc.id, x: sc.x - size / 2, y: sc.y - f.seat.bottom * size, size, def: f };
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

// A random spot for a tapped topping: on the highest scoop, or on the base if there are none.
export function randomSpot(s) {
  const shapes = hitShapes(s);
  const sh = shapes.reduce((a, b) => (b.type === 'circle' && (a.type !== 'circle' || b.cy < a.cy) ? b : a));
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

// The line (local y) down to which the ice cream can be eaten: the rim of a cone or cup,
// or the bottom of the popsicle's body. Below it the cone / cup / stick stays.
export function eatBottom(s) {
  const bb = baseBox(s);
  return bb.def.bodyBottom ? bb.y + bb.def.bodyBottom * bb.size : 28; // a bit below the rim: scoops hang over it
}

// ---------------------------------------------------------------- drawing

// A sauce line: a thick rounded line with a lighter shiny streak along it.
export function makeSauceNode(id, points, width) {
  const def = byId(id), w = width || def.width;
  const pts = points.length === 2 ? [...points, points[0] + 0.5, points[1] + 0.5] : points; // a dot
  const g = new Konva.Group({ listening: false, globalCompositeOperation: 'source-atop' });
  const common = { points: pts, lineCap: 'round', lineJoin: 'round', tension: 0.35, listening: false };
  g.add(new Konva.Line({ ...common, stroke: def.color, strokeWidth: w }));
  g.add(new Konva.Line({ ...common, stroke: def.shine, strokeWidth: w * 0.25, opacity: 0.8, x: -w * 0.15, y: -w * 0.2 }));
  return g;
}

// Sauce and sprinkle nodes use 'source-atop': they paint only where something is already
// drawn (base, scoops, toppings under them), so they never smear onto the background.

// Sprinkle pieces drawn by one shape (much faster than one node per piece).
export function makeSprinkleNode(pieces) {
  const g = new Konva.Group({ listening: false, globalCompositeOperation: 'source-atop' });
  g.add(new Konva.Shape({
    listening: false,
    sceneFunc(ctx) {
      for (const p of pieces) {
        const def = byId(p.id), w = def.pieceSize;
        const img = getTinted(def.piece, p.c, w);
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate((p.r * Math.PI) / 180);
        ctx.drawImage(img, -w / 2, -w / 2, w, w);
        ctx.restore();
      }
    },
  }));
  return g;
}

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
    this.decoG = new Konva.Group(); // sauce, sprinkles and toppings, in the order they were put on
    this.group.add(this.baseG, this.scoopG, this.decoG);
    layer.add(this.shadow, this.group);
    this.onBaseDown = null;   // (node, evt)
    this.onScoopDown = null;  // (uid, node, evt)
    this.onItemDown = null;   // (uid, node, evt)
    this.fitted = false;
    this.fitTween = null;
    this.shake = { level: 1, straw: false }; // milkshake: how full it is, straw shown
  }

  // Milkshake: show the straw, and let the drink go down to level (0..1) smoothly.
  setShake(level, straw = true) {
    this.shake.straw = straw;
    const from = this.shake.level, t0 = performance.now(), dur = 450;
    const layer = this.group.getLayer();
    const step = (now) => {
      const f = Math.min(1, (now - t0) / dur);
      this.shake.level = from + (level - from) * f;
      layer.batchDraw();
      if (f < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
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

  // anim: 'scoop' (with the scoop's uid), 'item' (the newest topping) or 'base'
  render(s, anim = null, uid = null) {
    this.baseG.destroyChildren();
    this.scoopG.destroyChildren();
    this.decoG.destroyChildren();

    // Base
    const bb = baseBox(s), b = bb.def;
    const box = { x: bb.x, y: bb.y, width: bb.size, height: bb.size };
    if (b.liquid) {
      // Milkshake: the drink (in the bottom scoop's colour) and the straw are drawn inside the glass.
      const low = [...s.scoops].sort((p, q) => q.y - p.y)[0];
      const color = low ? byId(low.id).color : (this.shake.color || '#fff0c2');
      this.shake.color = color;
      const top = bb.y + b.liquidTop * bb.size, bottom = bb.y + b.liquidBottom * bb.size, sh = this.shake;
      const g = new Konva.Group({
        listening: false,
        clipFunc(ctx) { const y = top + (bottom - top) * (1 - sh.level); ctx.rect(bb.x, y, bb.size, bottom - y + 40); },
      });
      g.add(new Konva.Image({ image: getTinted(b.liquid, color, bb.size), ...box, listening: false }));
      this.baseG.add(g);
      if (sh.straw) this.baseG.add(new Konva.Image({ name: 'straw', image: getImage(b.straw), x: bb.x - bb.size * 0.12, y: bb.y - bb.size * 0.3, width: bb.size, height: bb.size, listening: false }));
    }
    const baseNode = new Konva.Image({ image: getImage(b.image), ...box });
    baseNode.on('pointerdown', (e) => this.onBaseDown && this.onBaseDown(baseNode, e.evt));
    this.baseG.add(baseNode);
    if (b.tint) {
      // Popsicle: the bottom layer fills the whole body; each next layer covers everything
      // above its wavy lower edge, so the body ends up split into equal bands.
      const layers = s.popsicle.layers.length ? s.popsicle.layers : [null];
      const top = bb.y + b.bodyTop * bb.size, bottom = bb.y + b.bodyBottom * bb.size;
      const band = (bottom - top) / layers.length;
      const x0 = bb.x, x1 = bb.x + bb.size;
      layers.forEach((id, i) => {
        const color = id ? byId(id).color : '#ffffff';
        const img = new Konva.Image({ image: getTinted(b.tint, color, bb.size), ...box, listening: false });
        if (i === 0) { this.baseG.add(img); return; }
        const edgeY = bottom - band * i;
        const g = new Konva.Group({
          listening: false,
          clipFunc(ctx) { // wavy lower edge
            ctx.moveTo(x0, bb.y);
            ctx.lineTo(x1, bb.y);
            const steps = 24;
            for (let k = steps; k >= 0; k--) {
              ctx.lineTo(x0 + ((x1 - x0) * k) / steps, edgeY + Math.sin(k * 1.3 + i * 2) * 9 + (k % 2) * 3);
            }
            ctx.closePath();
          },
        });
        g.add(img);
        this.baseG.add(g);
      });
      if (b.shine) this.baseG.add(new Konva.Image({ image: getImage(b.shine), ...box, listening: false }));
    }

    // Scoops
    for (const sc of scoopLayout(s)) {
      const n = new Konva.Image({ id: sc.uid, image: getImage(sc.def.image), x: sc.x, y: sc.y, width: sc.size, height: sc.size });
      n.on('pointerdown', (e) => this.onScoopDown && this.onScoopDown(sc.uid, n, e.evt));
      this.scoopG.add(n);
    }

    // Sauce, sprinkles and toppings, oldest first. Next-door sprinkle shakes share one node.
    const deco = [
      ...s.sauceStrokes.map((st) => ({ z: st.z || 0, sauce: st })),
      ...s.items.map((it) => ({ z: it.z || 0, item: it })),
    ];
    const shakes = new Map();
    for (const p of s.sprinkles) {
      const z = p.z || 0;
      if (!shakes.has(z)) shakes.set(z, []);
      shakes.get(z).push(p);
    }
    for (const [z, pieces] of shakes) deco.push({ z, pieces });
    deco.sort((a, b) => a.z - b.z);
    let run = null;
    for (const d of deco) {
      if (d.pieces) {
        if (!run) { run = []; this.decoG.add(makeSprinkleNode(run)); }
        run.push(...d.pieces);
        continue;
      }
      run = null;
      if (d.sauce) { this.decoG.add(makeSauceNode(d.sauce.id, d.sauce.points, d.sauce.w)); continue; }
      const it = d.item;
      const def = byId(it.id), img = getImage(def.image);
      const w = def.size * it.scale, h = (w * img.height) / img.width;
      const n = new Konva.Image({
        id: it.uid, image: img, x: it.x, y: it.y, width: w, height: h, offsetX: w / 2, offsetY: h / 2, rotation: it.rotation,
      });
      n.on('pointerdown', (e) => this.onItemDown && this.onItemDown(it.uid, n, e.evt));
      this.decoG.add(n);
    }

    const plopped = anim === 'scoop' && uid && this.scoopG.findOne('#' + uid);
    if (plopped) plopIn(plopped, 90);
    const newest = anim === 'item' && s.items.length && this.decoG.findOne('#' + s.items[s.items.length - 1].uid);
    if (newest) popIn(newest);
    if (anim === 'base') squash(this.baseG);

    this.fit(s);
    // Draw now (not on the next frame) so a very quick next tap hits the new shapes.
    this.group.getLayer().draw();
  }

  // Size and position the ice cream is settling to (it may still be animating there).
  fitTarget() { return this.target || { k: this.group.scaleX(), y: this.group.y() }; }

  // Where a local point will be on screen once the ice cream has settled.
  toDesignAt(p) {
    const t = this.fitTarget();
    return { x: this.cfg.x + p.x * t.k, y: t.y + p.y * t.k };
  }

  // Middle of the base's topping area (for the popsicle: the middle of its body), in design space.
  baseCenter(s) {
    const r = hitShapes(s)[0];
    return this.toDesign({ x: (r.x0 + r.x1) / 2, y: (r.y0 + r.y1) / 2 });
  }

  // Slide back to the usual spot after being dragged (popsicle dipping).
  goHome(s) {
    new Konva.Tween({ node: this.group, duration: 0.4, x: this.cfg.x, easing: Konva.Easings.BackEaseOut }).play();
    this.fit(s);
  }

  // Shrink the whole ice cream when it gets too tall, keeping the base on the counter.
  fit(s) {
    const b = bounds(s);
    const k = Math.min(1, this.cfg.maxH / (b.bottom - b.top));
    const y = this.cfg.bottom - b.bottom * k;
    this.target = { k, y };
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
