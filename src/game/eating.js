// Eating: each bite takes a scalloped slice off the top of the ice cream, working down to
// the rim of the cone / cup (or the stick). Done with a clip shape on the ice cream group,
// so nothing has to be redrawn or cached.
import { bounds, eatBottom } from './icecream.js';

export const BITES = 6;
const AMP = 34; // depth of the bite marks

export class Eating {
  // view: the IceCreamView; s: the creation being eaten (the state no longer changes now)
  constructor(view, s) {
    this.view = view;
    const b = bounds(s);
    this.left = b.left - 60;
    this.right = b.right + 60;
    this.bottom = eatBottom(s);
    this.top = b.top + (this.bottom - b.top) * 0.08; // the picture's top edge is mostly empty
    this.count = 0;
    this.bite = null; // no clip until the first bite
  }

  get done() { return this.count >= BITES; }

  // Local y of the edge the n-th bite leaves behind (bites go from the top downwards)
  edgeY(n) {
    if (n >= BITES) return this.bottom;
    return this.top + ((this.bottom - AMP - this.top) * n) / BITES;
  }

  // Where the latest bite is, in design space (for crumbs)
  biteSpot() {
    const x = this.bite ? (this.bite.cx) : (this.left + this.right) / 2;
    return this.view.toDesign({ x, y: this.bite ? this.bite.y : this.top });
  }

  next() {
    if (this.done) return false;
    this.count += 1;
    const last = this.count >= BITES;
    const w = this.right - this.left;
    const marks = 3;
    this.bite = {
      y: this.edgeY(this.count),
      amp: last ? 0 : AMP * (0.7 + Math.random() * 0.3),
      slope: last ? 0 : (Math.random() - 0.5) * 70,
      phase: Math.random() * 0.5,
      period: w / marks,
      cx: this.left + w * (0.3 + Math.random() * 0.4),
    };
    this.setClip();
    return true;
  }

  setClip() {
    const e = this;
    const bite = this.bite;
    this.view.group.clipFunc((ctx) => {
      if (!bite) { // nothing eaten yet: show everything
        ctx.rect(e.left - 200, e.top - 600, e.right - e.left + 400, e.bottom + 1400);
        return;
      }
      const L = e.left, R = e.right, mid = (L + R) / 2, bottomY = e.bottom + 800;
      const edge = (x) => {
        const t = ((x - L) / bite.period + bite.phase) % 1;
        return bite.y + bite.slope * ((x - mid) / (R - L)) + bite.amp * Math.sin(Math.PI * t);
      };
      ctx.moveTo(L, bottomY);
      ctx.lineTo(L, edge(L));
      for (let x = L; x <= R; x += 8) ctx.lineTo(x, edge(x));
      ctx.lineTo(R, bottomY);
      ctx.closePath();
    });
  }

  // Take the clip off again (to go back to a whole ice cream)
  stop() { this.view.group.clipFunc(null); }
}
