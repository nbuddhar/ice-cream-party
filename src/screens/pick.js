// "Who is it for?" screen: the family and friends in two rows of cards. Swipe left / right
// (or use the arrow buttons) to see everyone; tap a face to start making an ice cream for them.
// The small gear in the corner opens parent settings, but only after holding it for 3 seconds.
import { UI, CHARACTERS, characterImage } from '../catalog.js';
import { getImage } from '../game/images.js';
import { trackPointer } from '../game/drag.js';
import { bounce, popIn } from '../game/fx.js';
import { play } from '../audio/sfx.js';
import { say } from '../audio/voice.js';
import { addGear } from './gear.js';
import { roundButton } from '../game/button.js';
import { view, backgroundTiles } from '../layout.js';

const CARD = { w: 330, h: 300, gapX: 50, gapY: 46, top: 160, rows: 2 };
const SIDE = 170; // room at the left and right edges for the arrow buttons

export class PickScreen {
  // opts: { onPick(characterId), onBack() }
  constructor(stage, opts) {
    this.stage = stage;
    this.opts = opts;
    this.bgLayer = new Konva.Layer({ listening: false });
    this.layer = new Konva.Layer();
    stage.add(this.bgLayer, this.layer);
    this.bgLayer.add(...backgroundTiles(getImage(UI.background)));
    this.busy = false;
    this.timer = null;
    this.cards = [];

    // The cards, column by column (two per column), on a strip that slides sideways.
    const cols = Math.ceil(CHARACTERS.length / CARD.rows);
    const pitch = CARD.w + CARD.gapX;
    this.contentW = cols * pitch - CARD.gapX;
    this.viewW = view.W - SIDE * 2;
    this.minX = Math.min(0, this.viewW - this.contentW); // how far left the strip can go
    const center = this.contentW < this.viewW ? (this.viewW - this.contentW) / 2 : 0;
    this.strip = new Konva.Group({ x: SIDE + center });
    this.stripClip = new Konva.Group({ clip: { x: 0, y: 0, width: view.W, height: 900 } });
    this.stripClip.add(this.strip);
    this.layer.add(this.stripClip);
    CHARACTERS.forEach((c, i) => {
      const col = Math.floor(i / CARD.rows), row = i % CARD.rows;
      this.addCard(c, col * pitch + CARD.w / 2, CARD.top + row * (CARD.h + CARD.gapY) + CARD.h / 2);
    });
    this.offset = 0; // 0 .. minX (negative)

    // One finger on the cards: a sideways move scrolls, a tap picks.
    this.pad = new Konva.Rect({ x: 0, y: CARD.top - 20, width: view.W, height: CARD.rows * (CARD.h + CARD.gapY) + 20, fill: 'rgba(0,0,0,0)' });
    this.layer.add(this.pad);
    this.pad.on('pointerdown', (e) => this.touch(e.evt));

    const midY = CARD.top + (CARD.rows * (CARD.h + CARD.gapY) - CARD.gapY) / 2;
    this.prevBtn = roundButton(stage, this.layer, { x: SIDE / 2 + 6, y: midY, r: 60 }, UI.prev, () => this.page(-1));
    this.nextBtn = roundButton(stage, this.layer, { x: view.W - SIDE / 2 - 6, y: midY, r: 60 }, UI.next, () => this.page(1));
    roundButton(stage, this.layer, { x: 110, y: 90, r: 62 }, UI.back, () => {
      if (this.busy) return;
      play('pop');
      if (opts.onBack) opts.onBack();
    });
    addGear(stage, this.layer, { x: view.W - 90, y: 835, r: 50 }, this.layer, {
      onOpen: () => { this.busy = true; },
      onClose: () => { this.busy = false; },
    });
    this.updateArrows();
    this.layer.draw();
  }

  addCard(c, x, y) {
    const g = new Konva.Group({ x, y, listening: false });
    g.add(new Konva.Rect({
      x: -CARD.w / 2, y: -CARD.h / 2, width: CARD.w, height: CARD.h, cornerRadius: 56, fill: '#ffffff',
      shadowColor: '#a0406a', shadowOpacity: 0.2, shadowBlur: 22, shadowOffsetY: 10,
    }));
    const img = getImage(characterImage(c.id, 'idle'));
    const w = 250, h = (w * img.height) / img.width;
    // Long hair and big curls are kept inside the card's sides and rounded bottom; heads may
    // stick out a little at the top.
    const L = -CARD.w / 2, R = CARD.w / 2, B = CARD.h / 2, T = -CARD.h / 2 - 80, rr = 56;
    const inner = new Konva.Group({
      clipFunc: (ctx) => {
        ctx.moveTo(L, T); ctx.lineTo(R, T); ctx.lineTo(R, B - rr); ctx.quadraticCurveTo(R, B, R - rr, B);
        ctx.lineTo(L + rr, B); ctx.quadraticCurveTo(L, B, L, B - rr); ctx.closePath();
      },
    });
    const face = new Konva.Image({ image: img, x: -w / 2, y: CARD.h / 2 - h + 2, width: w, height: h });
    inner.add(face);
    g.add(inner);
    this.strip.add(g);
    this.cards.push({ c, g, face });
    popIn(g);
  }

  // The card under a design point, or null.
  cardAt(p) {
    const x = p.x - this.strip.x();
    return this.cards.find(({ g }) => Math.abs(x - g.x()) < CARD.w / 2 && Math.abs(p.y - g.y()) < CARD.h / 2) || null;
  }

  touch(evt) {
    if (this.busy) return;
    let x0 = null, startOffset = 0, last = null, v = 0;
    const ok = trackPointer(this.stage, evt, {
      onMove: (p, start, moved) => {
        if (!moved) return;
        if (x0 === null) { x0 = start.x; startOffset = this.offset; this.stopGlide(); last = { x: p.x, t: performance.now() }; }
        let o = startOffset + (p.x - x0);
        if (o > 0) o *= 0.35; // stretchy at the ends
        if (o < this.minX) o = this.minX + (o - this.minX) * 0.35;
        this.setOffset(o);
        const now = performance.now();
        if (now > last.t) v = (p.x - last.x) / (now - last.t);
        last = { x: p.x, t: now };
      },
      onEnd: (p, start, moved, cancelled) => {
        if (cancelled) { this.glideTo(this.offset); return; }
        if (!moved) { const card = this.cardAt(start); if (card) this.pick(card); return; }
        this.glideTo(this.offset + v * 260); // keep sliding a little, like a real swipe
      },
    });
    if (ok) this.stopGlide();
  }

  setOffset(o) {
    this.offset = o;
    const center = this.contentW < this.viewW ? (this.viewW - this.contentW) / 2 : 0;
    this.strip.x(SIDE + center + o);
    this.updateArrows();
    this.layer.batchDraw();
  }

  stopGlide() { if (this.glide) { this.glide.destroy(); this.glide = null; } }

  glideTo(o) {
    o = Math.max(this.minX, Math.min(0, o));
    this.stopGlide();
    const from = this.offset, t0 = performance.now(), dur = 380;
    const anim = new Konva.Animation(() => {
      const f = Math.min(1, (performance.now() - t0) / dur), e = 1 - Math.pow(1 - f, 3);
      this.setOffset(from + (o - from) * e);
      if (f >= 1) anim.stop();
    }, this.layer);
    this.glide = { destroy: () => anim.stop() };
    anim.start();
  }

  // Arrow buttons: slide by most of a screen.
  page(dir) {
    if (this.busy) return;
    const target = Math.max(this.minX, Math.min(0, this.offset - dir * (this.viewW - CARD.w / 2)));
    if (Math.abs(target - this.offset) < 1) { play('boing'); return; }
    play('whoosh');
    this.glideTo(target);
  }

  updateArrows() {
    if (!this.prevBtn) return;
    const canPrev = this.offset < -1, canNext = this.offset > this.minX + 1;
    this.prevBtn.opacity(canPrev ? 1 : 0.35);
    this.nextBtn.opacity(canNext ? 1 : 0.35);
    this.prevBtn.visible(this.minX < 0);
    this.nextBtn.visible(this.minX < 0);
  }

  pick({ c, g, face }) {
    if (this.busy) return;
    this.busy = true;
    play('pop');
    bounce(g, 1.12);
    face.image(getImage(characterImage(c.id, 'happy')));
    this.layer.batchDraw();
    say(c.id, 'hello');
    this.timer = setTimeout(() => this.opts.onPick(c.id), 1100);
  }

  destroy() {
    clearTimeout(this.timer);
    this.stopGlide();
    this.bgLayer.destroy();
    this.layer.destroy();
  }
}
