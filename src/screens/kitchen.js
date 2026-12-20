// Main screen: make & decorate (tabs, tray, scooping station, finger-drawn sauce, sprinkle
// shaker, topping edit bubbles, trash, undo, start over) and then serve and eat it.
// The customer watches the whole time.
import { CATEGORIES, UI, TOOLS, byCategory, byId } from '../catalog.js';
import { getImage } from '../game/images.js';
import { Tray } from '../game/tray.js';
import { ScoopStation } from '../game/scoopstation.js';
import { UndoStack } from '../game/undo.js';
import { trackPointer } from '../game/drag.js';
import { wiggle, bounce, fallAway, suckInto, popIn, squash } from '../game/fx.js';
import { play } from '../audio/sfx.js';
import { say, stop as stopVoice } from '../audio/voice.js';
import { Customer } from '../game/customer.js';
import { addGear } from './gear.js';
import { view, minR, minSize, backgroundTiles } from '../layout.js';
import { savePhoto } from '../storage.js';
import { Eating, BITES } from '../game/eating.js';
import {
  IceCreamView, newCreation, isEmpty, holdsScoops, setBase, addScoop, tapScoopX, moveScoop, removeScoop,
  addLayer, addItem, moveItem, removeItem, scaleItem, rotateItem, landingPoint, randomSpot,
  resizeScoop, scoopCircle, scoopSizeIndex, SCOOP_SIZES,
  addSaucePour, topSurfaceY, saucePointCount, eraseAt, addSprinkles, isOnIceCream, makeSauceNode, makeSprinkleNode,
  MAX_SCOOPS, MAX_ITEMS, MAX_SAUCE_POINTS, MAX_SPRINKLES,
} from '../game/icecream.js';

// Layout in design space. The design is 1600 x 900; on wide phones it is wider (view.W, up to
// 2000) and the right-hand side (tray, tabs, trash) moves to the right edge. Buttons, tabs and
// tray cells grow on small screens so they stay at least 64 px for a finger.
let L = null;
function makeLayout() {
  const W = view.W, extra = W - 1600;
  const tabSize = Math.round(minSize(116));
  const cell = Math.round(minSize(146));
  const pad = 14;
  const trayW = Math.max(336, 2 * cell + 3 * pad);
  const tabsX = W - 70 - (tabSize - 116) / 2;
  let spacing = Math.max(150, tabSize + 12);
  if (spacing * 4 + tabSize > 880) spacing = (880 - tabSize) / 4;
  const ys = [0, 1, 2, 3, 4].map((i) => 450 + (i - 2) * spacing);
  const trayX = tabsX - tabSize / 2 - 24 - trayW;
  const iceX = 640 + extra * 0.5;
  return {
    ice: { x: iceX, bottom: 800, maxH: 700 },
    tray: { x: trayX, y: 40, width: trayW, height: 820, cols: 2, cell, pad },
    tabs: { x: tabsX, ys, size: tabSize },
    undo: { x: 110, y: 160, r: 68 },
    restart: { x: 110, y: 330, r: 56 },
    trash: { x: trayX - 110, y: 790, r: 70 },
    drawPad: { x: 190, y: 80, width: trayX - 20 - 190, height: 800 }, // where touches draw sauce / shake sprinkles
    bell: { x: 110, y: 500, r: 64 },
    leave: { x: 110, y: 670, r: 56 },     // back to "who is it for?"
    gear: { x: 70, y: 838, r: 44 },       // parent settings (hold 3 seconds); not grown, it is for parents
    customer: { x: 360 + extra * 0.3, bottom: 900, width: 480 },
    serveX: iceX + 20,  // where the ice cream goes when it is handed over
    serveReach: 230,    // dropping the ice cream this close to the customer serves it
  };
}
const GHOST_LIFT = 50; // dragged items float a bit above the finger so the child can see them
const TOOL_LIFT = 45;  // sauce / sprinkles come out a bit above the finger, so the finger doesn't hide them
const TOOL_CATEGORIES = ['sauce', 'sprinkles'];
// Pouring sauce
const POUR_TICK = 40;      // ms between pour steps while the bottle is held
const COUNTER_Y = 790;     // design y where sauce that misses the ice cream ends
const LAND_INSET = 16;    // local px below the top edge where the stream lands
const DRIP_SPEED = 170;    // local px per second a drip runs down
const MAX_DRIPS = 14;      // per pour

export class Kitchen {
  // opts: { customer: id of the family member, onAgain(), onPeople() }
  constructor(stage, opts = {}) {
    this.stage = stage;
    this.opts = opts;
    this.phase = 'make'; // 'make' -> 'serving' -> 'eating' -> 'done'
    L = makeLayout();
    this.bgLayer = new Konva.Layer({ listening: false });
    this.layer = new Konva.Layer();
    this.topLayer = new Konva.Layer();
    stage.add(this.bgLayer, this.layer, this.topLayer);
    this.bgLayer.add(...backgroundTiles(getImage(UI.background)));

    // The customer stands behind the counter: the counter front is drawn over their shoulders.
    this.customer = new Customer(this.layer, opts.customer || 'mom', L.customer);
    this.layer.add(...backgroundTiles(getImage(UI.background), 770, 130));

    this.state = newCreation();
    this.undo = new UndoStack();
    this.tool = null;     // the picked sauce or sprinkles while their tab is open
    this.selected = null; // uid of the topping or scoop showing edit bubbles

    this.ice = new IceCreamView(this.layer, L.ice);
    this.ice.onBaseDown = (node, evt) => {
      if (this.phase !== 'make') return;
      if (this.station && this.station.isOpen && this.station.mode === 'dip') this.dragPopsicle(evt);
      else this.dragServe(evt);
    };
    this.ice.onScoopDown = (uid, node, evt) => { if (this.phase === 'make') this.dragScoop(uid, node, evt); };
    this.ice.onItemDown = (uid, node, evt) => { if (this.phase === 'make') this.dragItem(uid, node, evt); };

    this.trash = this.makeButton(L.trash, UI.trash, () => wiggle(this.trash));
    this.undoBtn = this.makeButton(L.undo, UI.undo, () => this.doUndo());
    this.restartBtn = this.makeButton(L.restart, UI.restart, () => this.askRestart());
    this.bell = this.makeButton(L.bell, UI.bell, () => this.serve());
    this.leaveBtn = this.makeButton(L.leave, UI.people, () => this.askLeave());
    this.gear = addGear(stage, this.layer, L.gear, this.topLayer);

    // Invisible pad over the ice cream that catches drawing touches while a tool is picked.
    this.drawPad = new Konva.Rect({ ...L.drawPad, fill: 'rgba(0,0,0,0)', visible: false });
    this.drawPad.on('pointerdown', (e) => this.toolDown(e.evt));
    this.layer.add(this.drawPad);

    this.tray = new Tray(this.layer, L.tray, {
      onTap: (def) => this.trayTap(def),
      onDragStart: (def, p) => this.trayDragStart(def, p),
      onDragMove: (p) => (this.stroke ? this.toolMove(p) : this.ghostMove(p)),
      onDragEnd: (p, cancelled) => (this.stroke ? this.toolEnd(cancelled) : this.ghostEnd(p, cancelled)),
    });
    this.station = new ScoopStation(this.stage, this.layer, L.tray, {
      onBack: () => this.closeStation(),
      onDropScoop: (def, p) => this.dropScoop(def, p),
    }, (cfg, icon, onTap, parent) => this.makeButton(cfg, icon, onTap, parent));

    this.bubbles = new Konva.Group();
    this.topLayer.add(this.bubbles);
    // Touching anywhere except the selected topping or its bubbles closes the bubbles.
    stage.on('pointerdown.kitchen', (e) => {
      if (!this.selected) return;
      if (e.target.findAncestor && e.target.findAncestor((n) => n === this.bubbles)) return;
      if (e.target.id && e.target.id() === this.selected) return;
      this.deselect();
    });

    this.makeTabs();
    this.selectCategory('scoops');
    this.refresh();
  }

  // ------------------------------------------------------------ state changes

  // mutate may return a uid, used to animate the thing it just added or moved
  commit(mutate, anim) {
    if (this.pouring) this.flushPour(); // a pour still dripping is kept first
    this.undo.push(this.state);
    const uid = mutate(this.state);
    this.refresh(anim, uid);
    if (this.phase === 'make') this.customer.watch(); // now and then: "Ooh!"
    return uid;
  }

  refresh(anim, uid) {
    this.ice.render(this.state, anim, uid);
    this.undoBtn.opacity(this.undo.canUndo ? 1 : 0.45);
    if (this.category === 'bases') this.tray.show(byCategory('bases'), this.state.base);
    // Undo can swap the base under an open station: close it if it no longer fits.
    if (this.station && this.station.isOpen && (this.station.mode === 'scoop') !== holdsScoops(this.state)) {
      this.closeStation();
    }
    this.showBubbles();
  }

  doUndo() {
    if (this.pouring) this.flushPour();
    const prev = this.undo.pop();
    if (!prev) { wiggle(this.undoBtn); return; }
    play('undo');
    this.state = prev;
    this.refresh();
  }

  // ------------------------------------------------------------ tray

  trayTap(def) {
    if (!def.eraser) say('narrator', def.voice);
    if (def.category === 'scoops') { this.openStation(def); return; }
    if (TOOL_CATEGORIES.includes(def.category)) { this.pickTool(def); return; }
    this.useItem(def);
  }

  trayDragStart(def, p) {
    if (!def.eraser) say('narrator', def.voice);
    if (def.category === 'scoops') { this.openStation(def); return; }
    if (TOOL_CATEGORIES.includes(def.category)) { this.pickTool(def); this.toolStart(p); return; }
    this.ghostStart(def, p);
  }

  // Tap on a tray item (or a successful drop of one).
  useItem(def, spot) {
    if (def.category === 'bases') {
      if (def.id === this.state.base) { wiggle(this.ice.group); return true; }
      play('squish');
      this.commit((s) => setBase(s, def.id), 'base');
      return true;
    }
    if (def.category === 'scoops') {
      if (!holdsScoops(this.state)) {
        const ls = this.state.popsicle.layers;
        if (ls.length && ls[ls.length - 1] === def.id) { wiggle(this.ice.group); return true; } // already on top
        play('dunk');
        this.commit((s) => { addLayer(s, def.id); }, 'base');
        return true;
      }
      if (this.state.scoops.length >= MAX_SCOOPS) { wiggle(this.ice.group); return false; }
      const x = spot ? spot.x : tapScoopX(this.state);
      play('plop');
      this.select(this.commit((s) => addScoop(s, def.id, x), 'scoop'), true); // show its size bubbles
      return true;
    }
    if (this.state.items.length >= MAX_ITEMS) { wiggle(this.ice.group); return false; }
    const p = spot || randomSpot(this.state);
    play('pop');
    this.select(this.commit((s) => addItem(s, def.id, p.x, p.y), 'item'), true); // show its edit bubbles
    return true;
  }

  // ------------------------------------------------------------ scooping station

  openStation(def) {
    play('pop');
    this.tray.group.visible(false);
    this.station.open(def, holdsScoops(this.state) ? 'scoop' : 'dip');
    if (this.station.mode === 'dip') {
      // hint: the popsicle leans towards the tub
      const g = this.ice.group, x = L.ice.x;
      new Konva.Tween({
        node: g, duration: 0.25, x: x + 50, easing: Konva.Easings.EaseOut,
        onFinish: () => new Konva.Tween({ node: g, duration: 0.6, x, easing: Konva.Easings.ElasticEaseOut }).play(),
      }).play();
    }
  }

  closeStation() {
    if (!this.station.isOpen) return;
    this.station.close();
    this.tray.group.visible(true);
    this.layer.draw();
  }

  // A full scooper was let go at design point p. Returns true if the scoop landed.
  dropScoop(def, p) {
    if (!this.ice.isNear(this.state, p, 160)) return false;
    return this.useItem(def, this.ice.toLocal(p));
  }

  // Popsicle dipping: drag the whole popsicle into the tub and let go.
  dragPopsicle(evt) {
    const g = this.ice.group;
    let off = null;
    trackPointer(this.stage, evt, {
      onMove: (p, start, moved) => {
        if (!moved) return;
        if (!off) { off = { x: g.x() - start.x, y: g.y() - start.y }; g.moveToTop(); }
        g.position({ x: p.x + off.x, y: p.y + off.y });
      },
      onEnd: (p, start, moved, cancelled) => {
        if (!moved) { wiggle(g); return; }
        if (cancelled || !this.station.inCream(this.ice.baseCenter(this.state), 40)) {
          this.ice.goHome(this.state);
          return;
        }
        const def = this.station.def;
        new Konva.Tween({ // dunk: down into the tub and back up, then add the layer
          node: g, duration: 0.18, y: g.y() + 50, easing: Konva.Easings.EaseIn,
          onFinish: () => new Konva.Tween({
            node: g, duration: 0.2, y: g.y() - 50, easing: Konva.Easings.EaseOut,
            onFinish: () => {
              squash(this.station.tubG);
              this.useItem(def);
              this.ice.goHome(this.state);
            },
          }).play(),
        }).play();
      },
    });
  }

  // ------------------------------------------------------------ serve & eat

  // Everything that is only for making (hidden while the customer eats)
  uiNodes() {
    return [this.trash, this.undoBtn, this.restartBtn, this.bell, this.leaveBtn, this.gear, this.tray.group, ...this.tabs.map((x) => x.g)];
  }

  // The customer's favourite flavour is on the ice cream?
  hasFavorite() {
    const fav = this.customer.def.favorite, s = this.state;
    return s.scoops.some((sc) => sc.id === fav) || s.popsicle.layers.includes(fav);
  }

  // Drag the ice cream itself towards the customer to serve it (a tap just wiggles it).
  dragServe(evt) {
    const g = this.ice.group;
    let off = null;
    trackPointer(this.stage, evt, {
      onMove: (p, start, moved) => {
        if (!moved) return;
        if (!off) { off = { x: g.x() - start.x, y: g.y() - start.y }; g.moveToTop(); this.deselect(); }
        g.position({ x: p.x + off.x, y: p.y + off.y });
      },
      onEnd: (p, start, moved, cancelled) => {
        if (!moved) { wiggle(g); return; }
        const m = this.customer.mouth();
        if (!cancelled && Math.hypot(p.x - m.x, p.y - m.y) < L.serveReach) this.serve();
        else this.ice.goHome(this.state);
      },
    });
  }

  serve() {
    if (this.phase !== 'make') return;
    if (isEmpty(this.state)) { wiggle(this.bell); return; }
    this.phase = 'serving';
    this.closeStation();
    this.deselect();
    this.setDrawMode(false);
    if (this.toolGhost || this.stroke) this.toolEnd(true);
    if (this.pouring) this.flushPour();
    for (const n of this.uiNodes()) { n.listening(false); new Konva.Tween({ node: n, duration: 0.3, opacity: 0 }).play(); }
    play('bell');
    const target = this.ice.fitTarget();
    new Konva.Tween({
      node: this.ice.group, duration: 0.7, x: L.serveX, y: target.y, easing: Konva.Easings.EaseInOut,
      onFinish: () => {
        const fav = this.hasFavorite();
        this.customer.receive(fav);
        setTimeout(() => this.takePhoto(), 120); // after the happy face is drawn
        if (fav) { this.hearts(this.customer.mouth().x, this.customer.mouth().y - 120); play('sparkle'); }
        setTimeout(() => this.startEating(), 2000);
      },
    }).play();
  }

  // Save a photo of the customer with the ice cream to the gallery (on this device only).
  takePhoto() {
    if (this.phase === 'gone') return;
    try {
      const st = this.stage, k = st.scaleX();
      const x0 = Math.max(0, L.customer.x - 300), x1 = Math.min(view.W, L.serveX + 280);
      const r = { x: x0, y: 50, w: x1 - x0, h: 850 };
      const outW = 720; // pixels wide: plenty for a thumbnail and a full view, small to store
      const dataUrl = st.toDataURL({
        x: st.x() + r.x * k, y: st.y() + r.y * k, width: r.w * k, height: r.h * k,
        pixelRatio: outW / (r.w * k), mimeType: 'image/jpeg', quality: 0.82,
      });
      savePhoto(dataUrl, this.customer.id);
    } catch (e) { /* no photo is fine */ }
  }

  startEating() {
    if (this.phase !== 'serving') return;
    this.phase = 'eating';
    this.eating = new Eating(this.ice, this.state);
    // a big invisible pad over the ice cream: every tap on it is one bite
    const b = this.eating;
    const a = this.ice.toDesign({ x: b.left + 60, y: b.top }), z = this.ice.toDesign({ x: b.right - 60, y: b.bottom });
    this.biteBusy = false;
    this.bitePad = new Konva.Rect({
      x: a.x - 30, y: a.y - 30, width: z.x - a.x + 60, height: z.y - a.y + 60, fill: 'rgba(0,0,0,0)',
    });
    this.bitePad.on('pointerdown', () => this.takeBite());
    this.layer.add(this.bitePad);
    this.nudge = setInterval(() => bounce(this.ice.group, 1.06), 3200); // "tap me" until the first bite
    bounce(this.ice.group, 1.06);
    this.layer.draw();
    // a milkshake with nothing on top: straight to the straw
    const s = this.state;
    if (byId(s.base).straw && !s.scoops.length && !s.items.length) this.startSipping();
  }

  // Milkshake: the ice cream on top is eaten; now a straw pops in and every tap is a sip.
  startSipping() {
    if (this.phase !== 'eating' || this.sipping) return;
    const def = byId(this.state.base);
    this.sipping = { left: def.sips || 4, total: def.sips || 4 };
    this.eating.stop();
    this.ice.shake.straw = true;
    this.ice.render({ ...this.state, scoops: [], items: [], sauceStrokes: [], sprinkles: [] });
    const straw = this.ice.baseG.findOne('.straw');
    if (straw) popIn(straw);
    play('pop');
    // the tap pad now covers the glass and the straw
    const r = this.ice.baseG.getClientRect({ relativeTo: this.layer });
    this.bitePad.setAttrs({ x: r.x - 30, y: r.y - 30, width: r.width + 60, height: r.height + 60 });
    this.bitePad.moveToTop();
    clearInterval(this.nudge);
    this.nudge = setInterval(() => bounce(this.ice.group, 1.06), 3200);
    this.layer.draw();
  }

  takeSip() {
    const sp = this.sipping;
    if (sp.left <= 0) return;
    this.biteBusy = true;
    setTimeout(() => { this.biteBusy = false; }, 600);
    clearInterval(this.nudge);
    sp.left -= 1;
    this.ice.setShake(sp.left / sp.total);
    play('slurp');
    squash(this.ice.group);
    this.customer.chew(sp.left === sp.total - 1);
    if (sp.left % 2 === 0) this.customer.addMess(this.ice.shake.color); // a milkshake moustache
    if (sp.left <= 0) setTimeout(() => this.finishEating(), 900);
  }

  takeBite() {
    if (this.phase !== 'eating' || this.biteBusy) return;
    if (this.sipping) { this.takeSip(); return; }
    if (this.eating.done) return;
    this.biteBusy = true;
    setTimeout(() => { this.biteBusy = false; }, 380);
    clearInterval(this.nudge);
    this.eating.next();
    // odd bites are licked (and a slurp), even bites are bitten; then munching
    const n = this.eating.count;
    play(n % 2 === 1 ? 'lick' : 'bite');
    setTimeout(() => this.phase !== 'gone' && play('chew'), n % 2 === 1 ? 420 : 140);
    squash(this.ice.group);
    this.crumbs(this.eating.biteSpot());
    this.customer.chew(this.eating.count % 2 === 1 && !this.eating.done);
    this.customer.addMess(this.messColor(this.eating.count));
    this.layer.draw();
    if (this.eating.done) {
      if (byId(this.state.base).straw) setTimeout(() => this.startSipping(), 800); // milkshake: now the straw
      else setTimeout(() => this.finishEating(), 800);
    }
  }

  // Colour of what the customer is biting into: eating goes from the top down, and now and
  // then it is the sauce.
  messColor(n) {
    const s = this.state;
    const sauce = s.sauceStrokes.length ? byId(s.sauceStrokes[Math.floor(Math.random() * s.sauceStrokes.length)].id).color : null;
    if (sauce && Math.random() < 0.3) return sauce;
    const flavours = holdsScoops(s)
      ? [...s.scoops].sort((a, b) => a.y - b.y).map((sc) => sc.id)
      : [...s.popsicle.layers].reverse();
    if (!flavours.length) return sauce || '#e9a65c';
    const i = Math.min(flavours.length - 1, Math.floor(((n - 1) / BITES) * flavours.length));
    return byId(flavours[i]).color;
  }

  crumbs(at) {
    const colors = ['#f2c98a', '#e9a65c', '#fff0c2', ...this.state.scoops.map((s) => byId(s.id).color)];
    for (let i = 0; i < 9; i++) {
      const c = new Konva.Circle({
        x: at.x + (Math.random() - 0.5) * 120, y: at.y + (Math.random() - 0.5) * 30,
        radius: 5 + Math.random() * 6, fill: colors[Math.floor(Math.random() * colors.length)], listening: false,
      });
      this.topLayer.add(c);
      new Konva.Tween({
        node: c, duration: 0.5 + Math.random() * 0.3, y: c.y() + 90 + Math.random() * 120, x: c.x() + (Math.random() - 0.5) * 70,
        opacity: 0, easing: Konva.Easings.EaseIn, onFinish: () => c.destroy(),
      }).play();
    }
    this.topLayer.batchDraw();
    const tick = setInterval(() => this.topLayer.batchDraw(), 60);
    setTimeout(() => clearInterval(tick), 1000);
  }

  hearts(x, y) {
    for (let i = 0; i < 7; i++) {
      const h = new Konva.Path({
        data: 'M0 14 C-26 -8 -12 -28 0 -14 C12 -28 26 -8 0 14 Z', fill: i % 2 ? '#ff4f7b' : '#ff8fb8',
        x: x + (Math.random() - 0.5) * 160, y, scaleX: 0.5 + Math.random() * 0.7, scaleY: 0.5 + Math.random() * 0.7, listening: false,
      });
      h.scale({ x: h.scaleX(), y: h.scaleX() });
      this.topLayer.add(h);
      new Konva.Tween({
        node: h, duration: 1.4 + Math.random() * 0.6, y: y - 200 - Math.random() * 120, opacity: 0, easing: Konva.Easings.EaseOut,
        onFinish: () => h.destroy(),
      }).play();
    }
    const tick = setInterval(() => this.topLayer.batchDraw(), 60);
    setTimeout(() => clearInterval(tick), 2200);
  }

  finishEating() {
    if (this.phase !== 'eating') return;
    this.phase = 'done';
    this.bitePad.destroy();
    this.customer.thank();
    this.hearts(this.customer.mouth().x, this.customer.mouth().y - 120);
    play('sparkle');
    // A messy face: a napkin appears to wipe it. The "again" / "someone else" buttons come
    // once the face is clean, or after a while anyway.
    setTimeout(() => {
      if (this.phase !== 'done') return;
      if (this.customer.isMessy) {
        this.showNapkin();
        this.endTimer = setTimeout(() => this.showEndButtons(), 7000);
      } else this.showEndButtons();
    }, 1400);
  }

  showEndButtons() {
    if (this.phase !== 'done' || this.endButtons) return;
    clearTimeout(this.endTimer);
    const again = this.makeButton({ x: L.serveX + 230, y: 430, r: 90 }, UI.again, () => this.opts.onAgain && this.opts.onAgain());
    const people = this.makeButton({ x: L.serveX + 460, y: 430, r: 90 }, UI.people, () => this.opts.onPeople && this.opts.onPeople());
    this.endButtons = [again, people];
    popIn(again); popIn(people);
    this.layer.draw();
  }

  // ------------------------------------------------------------ napkin

  showNapkin() {
    const size = 170;
    const home = { x: L.serveX + 250, y: 760 };
    const n = new Konva.Image({ image: getImage(UI.napkin), width: size, height: size, offsetX: size / 2, offsetY: size / 2, ...home, rotation: -8 });
    this.napkin = n;
    this.topLayer.add(n);
    popIn(n);
    play('pop');
    this.napkinNudge = setInterval(() => bounce(n, 1.12), 2400); // "use me" until it is picked up
    const tick = () => this.topLayer.batchDraw();
    n.on('pointerdown', (e) => {
      let last = null, wiggleDir = 1;
      const ok = trackPointer(this.stage, e.evt, {
        onMove: (p) => {
          clearInterval(this.napkinNudge);
          n.position({ x: p.x, y: p.y - 20 });
          if (!last || Math.hypot(p.x - last.x, p.y - last.y) > 35) {
            last = p;
            n.rotation(-8 + (wiggleDir *= -1) * 10); // scrubbing
            if (this.customer.wipeAt(n.position(), 80)) {
              play('squish', 140);
              this.layer.batchDraw();
              if (!this.customer.isMessy) this.faceClean();
            }
          }
          tick();
        },
        onEnd: () => {
          if (this.napkin !== n) return;
          new Konva.Tween({ node: n, duration: 0.35, ...home, rotation: -8, easing: Konva.Easings.BackEaseOut, onUpdate: tick }).play();
        },
      });
      if (ok) { clearInterval(this.napkinNudge); bounce(n, 1.1); }
    });
    tick();
  }

  // All smears are gone: a happy customer, and the napkin flies away.
  faceClean() {
    const n = this.napkin;
    this.napkin = null;
    clearInterval(this.napkinNudge);
    play('sparkle');
    this.customer.setFace('love', 1800);
    bounce(this.customer.group, 1.06);
    this.hearts(this.customer.mouth().x, this.customer.mouth().y - 120);
    if (n) {
      new Konva.Tween({
        node: n, duration: 0.6, y: -200, rotation: 40, opacity: 0, easing: Konva.Easings.EaseIn,
        onUpdate: () => this.topLayer.batchDraw(), onFinish: () => n.destroy(),
      }).play();
    }
    setTimeout(() => this.showEndButtons(), 700);
  }

  destroy() {
    this.phase = 'gone';
    clearInterval(this.nudge);
    clearInterval(this.napkinNudge);
    clearTimeout(this.endTimer);
    if (this.stroke && this.stroke.timer) clearInterval(this.stroke.timer);
    if (this.pouring) clearInterval(this.pouring.timer);
    stopVoice();
    this.stage.off('.kitchen');
    this.customer.destroy();
    this.bgLayer.destroy();
    this.layer.destroy();
    this.topLayer.destroy();
  }

  // ------------------------------------------------------------ sauce & sprinkles (draw mode)

  pickTool(def) {
    play('tap');
    this.tool = def;
    this.tray.show(byCategory(def.category), def.id);
  }

  setDrawMode(on) {
    this.drawPad.visible(on);
    if (on) { this.drawPad.moveToTop(); this.deselect(); }
    this.layer.draw();
  }

  toolDown(evt) {
    if (!this.tool) return;
    const ok = trackPointer(this.stage, evt, {
      onMove: (p) => this.toolMove(p),
      onEnd: (p, start, moved, cancelled) => this.toolEnd(cancelled),
    });
    if (!ok) return; // a second finger must not start a second bottle
    const r = this.stage.container().getBoundingClientRect();
    this.toolStart({
      x: (evt.clientX - r.left - this.stage.x()) / this.stage.scaleX(),
      y: (evt.clientY - r.top - this.stage.y()) / this.stage.scaleY(),
    });
  }

  // The bottle or shaker shown under the finger, upside down, pouring.
  makeToolGhost(def) {
    if (def.eraser) {
      return new Konva.Image({ image: getImage(def.image), width: 150, height: 150, offsetX: 75, offsetY: 75, listening: false });
    }
    const sauce = def.category === 'sauce';
    const cfg = sauce ? TOOLS.bottle : TOOLS.shaker, spot = sauce ? cfg.tip : cfg.holes;
    return new Konva.Image({
      image: getImage(def.image), width: cfg.size, height: cfg.size,
      offsetX: spot.x * cfg.size, offsetY: spot.y * cfg.size, rotation: sauce ? 180 : 160, listening: false,
    });
  }

  toolStart(p) {
    const def = this.tool;
    if (!def || this.stroke) return;
    const q = { x: p.x, y: p.y - TOOL_LIFT };
    if (this.toolGhost) this.toolGhost.destroy();
    this.toolGhost = this.makeToolGhost(def);
    this.toolGhost.position(q);
    this.topLayer.add(this.toolGhost);
    this.topLayer.batchDraw();
    if (def.eraser) {
      this.stroke = { def, changed: false };
      this.eraseHere(q);
      return;
    }
    if (def.category === 'sauce') {
      this.pourStart(def, q);
      return;
    } else {
      this.stroke = { def, pieces: [], last: q, node: null };
      this.stroke.node = makeSprinkleNode(this.stroke.pieces);
      this.ice.decoG.add(this.stroke.node);
      this.shake(q, 14);
    }
    this.layer.batchDraw();
  }

  toolMove(p) {
    const st = this.stroke;
    if (!st) return;
    const q = { x: p.x, y: p.y - TOOL_LIFT };
    this.toolGhost.position(q);
    this.topLayer.batchDraw();
    if (st.def.eraser) { this.eraseHere(q); return; }
    if (st.def.category === 'sauce') {
      st.tip = q; // the pour timer moves the bottle and the stream
      return;
    } else {
      if (Math.hypot(q.x - st.last.x, q.y - st.last.y) < 22) return;
      st.last = q;
      this.shake(q, 5);
    }
    this.layer.batchDraw();
  }

  // ------------------------------------------------------------ pouring sauce
  // Hold the bottle over the ice cream: a stream falls from its tip onto the top of the
  // ice cream, where a pool of sauce builds up. Pouring in one spot makes it run over and drip
  // down the sides. Letting go lets the drips finish running, then it is kept (one undo step).

  pourStart(def, q) {
    if (this.pouring) this.flushPour();
    const st = this.stroke = {
      def, tip: q, pool: null, poolNode: null, drips: [], buckets: new Map(), pending: 0, wob: 0,
      full: saucePointCount(this.state) >= MAX_SAUCE_POINTS,
    };
    st.stream = new Konva.Line({ points: [q.x, q.y, q.x, q.y], stroke: def.color, strokeWidth: 13, lineCap: 'round', tension: 0.4, listening: false });
    st.splash = new Konva.Ellipse({ radiusX: 16, radiusY: 7, fill: def.color, listening: false, visible: false });
    this.topLayer.add(st.stream, st.splash);
    this.toolGhost.moveToTop();
    if (st.full) { wiggle(this.toolGhost); st.stream.visible(false); return; }
    play('squish');
    st.timer = setInterval(() => this.pourTick(), POUR_TICK);
    this.pourTick();
  }

  pourTick() {
    const st = this.stroke;
    if (!st || !st.timer) return;
    const tip = { ...st.tip };
    const l = this.ice.toLocal(tip);
    const sy = topSurfaceY(this.state, l.x);
    let land;
    if (sy === null) {
      land = { x: tip.x, y: Math.max(tip.y + 40, COUNTER_Y) }; // misses: falls past the ice cream
    } else {
      land = this.ice.toDesign({ x: l.x, y: sy + LAND_INSET });
      if (tip.y > land.y - 60) tip.y = land.y - 60; // the bottle always stays above the ice cream
    }
    this.toolGhost.position(tip);
    this.toolGhost.rotation(180 + Math.sin(st.wob * 0.7) * 4); // a little squeeze-wobble
    st.wob++;
    const midX = (tip.x + land.x) / 2 + Math.sin(st.wob * 0.9) * 3;
    st.stream.points([tip.x, tip.y + 4, midX, (tip.y + land.y) / 2, land.x, land.y]);
    st.stream.strokeWidth(11 + Math.sin(st.wob * 1.3) * 2);
    st.splash.setAttrs({ x: land.x, y: land.y, visible: sy !== null, radiusX: 15 + Math.sin(st.wob) * 3 });
    if (sy !== null && !st.full) this.pourAt(st, l.x, sy);
    this.growDrips(st, POUR_TICK / 1000);
    play('squish', 300);
    this.topLayer.batchDraw();
    this.layer.batchDraw();
  }

  // Sauce lands at local (x, sy) on top of the ice cream.
  pourAt(st, x, sy) {
    const def = st.def, w = def.width * 1.5, y = sy + LAND_INSET + w * 0.15;
    if (!st.pool) {
      st.pool = { w, points: [x, y] };
      st.poolNode = makeSauceNode(def.id, st.pool.points, w);
      this.ice.decoG.add(st.poolNode);
      st.pending += 1;
    } else {
      const p = st.pool.points, n = p.length;
      if (Math.hypot(x - p[n - 2], y - p[n - 1]) >= 6) {
        p.push(x, y);
        st.poolNode.children.forEach((line) => line.points(p));
        st.pending += 1;
      }
    }
    // pouring on one spot fills it up until it runs over and drips
    const key = Math.round(x / 22);
    const amount = (st.buckets.get(key) || 0) + 1;
    st.buckets.set(key, amount);
    if ((amount === 4 || amount % 12 === 0) && st.drips.length < MAX_DRIPS) {
      // runs over at a spot next to where it lands, not on top of another drip
      for (let tries = 0; tries < 6; tries++) {
        const dx = x + (Math.random() - 0.5) * 70;
        if (topSurfaceY(this.state, dx) === null) continue;
        if (st.drips.some((d) => Math.abs(d.x - dx) < 18)) continue;
        this.addDrip(st, dx, topSurfaceY(this.state, dx) + LAND_INSET);
        break;
      }
    }
    if (saucePointCount(this.state) + st.pending >= MAX_SAUCE_POINTS) {
      st.full = true;
      wiggle(this.toolGhost);
    }
  }

  addDrip(st, x, sy) {
    const def = st.def, w = def.width * (0.5 + Math.random() * 0.2);
    const d = { x, y0: sy + w * 0.6, len: 50 + Math.random() * 120, cur: 4, w, seed: Math.random() * 6 };
    d.line = makeSauceNode(def.id, this.dripPoints(d), w);
    d.drop = makeSauceNode(def.id, [x, d.y0 + d.cur], w * 1.45);
    this.ice.decoG.add(d.line, d.drop);
    st.drips.push(d);
    st.pending += Math.ceil(d.len / 10) + 1;
  }

  dripPoints(d) {
    const pts = [];
    for (let y = 0; y <= d.cur; y += 10) pts.push(d.x + Math.sin(d.seed + y * 0.05) * 2.5, d.y0 + y);
    pts.push(d.x + Math.sin(d.seed + d.cur * 0.05) * 2.5, d.y0 + d.cur);
    return pts;
  }

  // Drips run down a bit further; returns true while any is still running.
  growDrips(st, dt) {
    let running = false;
    for (const d of st.drips) {
      if (d.cur >= d.len) continue;
      d.cur = Math.min(d.len, d.cur + DRIP_SPEED * dt);
      running = running || d.cur < d.len;
      const pts = this.dripPoints(d);
      d.line.children.forEach((line) => line.points(pts));
      const ex = pts[pts.length - 2], ey = pts[pts.length - 1];
      d.drop.children.forEach((line) => line.points([ex, ey, ex + 0.5, ey + 0.5]));
    }
    return running;
  }

  // Finger lifted: the stream stops, drips finish running, then the pour is kept.
  pourEnd(st, fast) {
    clearInterval(st.timer);
    st.timer = null;
    st.stream.destroy();
    st.splash.destroy();
    this.topLayer.batchDraw();
    if (!st.pool) { this.refresh(); return; } // nothing landed on the ice cream
    this.pouring = st;
    if (fast) { this.flushPour(); return; }
    const started = Date.now();
    st.timer = setInterval(() => {
      const running = this.growDrips(st, POUR_TICK / 1000);
      this.layer.batchDraw();
      if (!running || Date.now() - started > 900) this.flushPour();
    }, POUR_TICK);
  }

  // Keep a finished (or still dripping) pour now.
  flushPour() {
    const st = this.pouring;
    if (!st) return;
    this.pouring = null;
    clearInterval(st.timer);
    st.timer = null;
    for (const d of st.drips) d.cur = d.len;
    const lines = [st.pool];
    for (const d of st.drips) {
      const pts = this.dripPoints(d);
      lines.push({ w: d.w, points: pts }, { w: d.w * 1.45, points: pts.slice(-2) });
    }
    this.commit((s) => addSaucePour(s, st.def.id, lines));
  }

  // Scatter sprinkle pieces around design point q (only pieces that land on the ice cream are kept).
  shake(q, count) {
    const st = this.stroke, def = st.def;
    const k = this.ice.scale(), c = this.ice.toLocal(q), spread = 42 / k;
    for (let i = 0; i < count; i++) {
      if (this.state.sprinkles.length + st.pieces.length >= MAX_SPRINKLES) break;
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * spread;
      const piece = {
        id: def.id, c: def.colors[Math.floor(Math.random() * def.colors.length)],
        x: Math.round(c.x + Math.cos(a) * r), y: Math.round(c.y + Math.sin(a) * r), r: Math.round(Math.random() * 180),
      };
      if (isOnIceCream(this.state, piece)) st.pieces.push(piece);
    }
    play('rattle', 110);
    bounce(this.toolGhost, 1.08);
  }

  // Rub out whatever is under the eraser (one undo step for the whole rub).
  eraseHere(q) {
    const st = this.stroke, l = this.ice.toLocal(q), r = 48 / this.ice.scale();
    if (!eraseAt(this.state, l, r, st.def.category, false)) return;
    if (!st.changed) { this.undo.push(this.state); st.changed = true; }
    eraseAt(this.state, l, r, st.def.category);
    play('whoosh', 140);
    this.ice.render(this.state);
  }

  toolEnd(cancelled) {
    const st = this.stroke;
    this.stroke = null;
    if (this.toolGhost) { this.toolGhost.destroy(); this.toolGhost = null; }
    this.topLayer.draw(); // make sure the bottle really disappears
    if (!st) return;
    if (st.def.category === 'sauce') { this.pourEnd(st, cancelled); return; } // poured sauce is always kept
    if (cancelled || st.def.eraser) { this.refresh(); return; }
    if (st.pieces.length) {
      this.commit((s) => addSprinkles(s, st.pieces));
    } else {
      this.refresh();
    }
  }

  // ------------------------------------------------------------ topping edit bubbles

  // quiet: no sound (used right after placing something, which already made a sound)
  select(uid, quiet = false) {
    if (!uid || this.phase !== 'make') return;
    if (!quiet) play('pop');
    this.selected = uid;
    this.showBubbles();
  }

  deselect() {
    if (!this.selected) return;
    this.selected = null;
    this.bubbles.destroyChildren();
    this.topLayer.draw();
  }

  // Edit bubbles around the selected topping (＋ − ↻ 🗑) or scoop (＋ − 🗑).
  showBubbles() {
    this.bubbles.destroyChildren();
    const uid = this.selected;
    const it = uid && this.state.items.find((o) => o.uid === uid);
    const sc = uid && !it && holdsScoops(this.state) && scoopCircle(this.state, uid);
    if (!it && !sc) { this.selected = null; this.topLayer.draw(); return; }
    const k = this.ice.fitTarget().k;
    let c, rad, spots;
    if (it) {
      const node = this.ice.decoG.findOne('#' + it.uid);
      c = this.ice.toDesignAt({ x: it.x, y: it.y });
      rad = (node ? Math.max(node.width(), node.height()) / 2 : 50) * k + 16;
      spots = [
        { a: -45, icon: UI.plus, act: () => { play('pop'); this.commit((s) => scaleItem(s, it.uid, 1.2)); } },
        { a: -135, icon: UI.minus, act: () => { play('pop'); this.commit((s) => scaleItem(s, it.uid, 1 / 1.2)); } },
        { a: 45, icon: UI.rotate, act: () => { play('tap'); this.commit((s) => rotateItem(s, it.uid, 30)); } },
        { a: 135, icon: UI.trash, act: () => { play('whoosh'); this.selected = null; this.commit((s) => removeItem(s, it.uid)); } },
      ];
    } else {
      c = this.ice.toDesignAt({ x: sc.x, y: sc.y });
      rad = sc.r * k + 16;
      const size = scoopSizeIndex(this.state, uid);
      const step = (dir) => {
        if (!resizeScoop(JSON.parse(JSON.stringify(this.state)), uid, dir)) { wiggle(this.ice.group); play('boing'); return; }
        play(dir > 0 ? 'plop' : 'pop');
        this.commit((s) => { resizeScoop(s, uid, dir); });
      };
      spots = [
        { a: -45, icon: UI.plus, act: () => step(1), dim: size >= SCOOP_SIZES.length - 1 },
        { a: -135, icon: UI.minus, act: () => step(-1), dim: size <= 0 },
        { a: 135, icon: UI.trash, act: () => { play('whoosh'); this.selected = null; this.commit((s) => removeScoop(s, uid)); } },
      ];
    }
    this.bubbles.add(new Konva.Circle({
      x: c.x, y: c.y, radius: rad, stroke: '#ffffff', strokeWidth: 7, dash: [16, 12], listening: false,
      shadowColor: '#a0406a', shadowOpacity: 0.3, shadowBlur: 8,
    }));
    const br = minR(50);
    const R = rad + br + 14;
    for (const sp of spots) {
      const rad2 = (sp.a * Math.PI) / 180;
      const x = Math.min(view.W - br, Math.max(br, c.x + Math.cos(rad2) * R));
      const y = Math.min(900 - br, Math.max(br, c.y + Math.sin(rad2) * R));
      const b = this.makeButton({ x, y, r: br }, sp.icon, sp.act, this.bubbles);
      if (sp.dim) b.opacity(0.45); // already the biggest / smallest
      popIn(b);
    }
    this.topLayer.draw();
  }

  // ------------------------------------------------------------ dragging from the tray

  ghostStart(def, p) {
    const img = getImage(def.image);
    const k = this.ice.scale();
    const w = def.category === 'toppings' ? def.size * k : def.category === 'scoops' ? def.size * k * 0.9 : 220;
    const h = (w * img.height) / img.width;
    this.ghostDef = def;
    this.ghost = new Konva.Image({
      image: img, width: w, height: h, offsetX: w / 2, offsetY: h / 2, x: p.x, y: p.y - GHOST_LIFT,
      listening: false, shadowColor: '#5a2a40', shadowOpacity: 0.2, shadowBlur: 14, shadowOffsetY: 12,
    });
    this.topLayer.add(this.ghost);
    popIn(this.ghost);
  }

  ghostMove(p) {
    if (this.ghost) this.ghost.position({ x: p.x, y: p.y - GHOST_LIFT });
  }

  ghostEnd(p, cancelled) {
    const g = this.ghost, def = this.ghostDef;
    this.ghost = null;
    if (!g) return;
    const dp = g.position();
    let ok = false;
    if (!cancelled) {
      if (def.category === 'toppings') {
        const spot = landingPoint(this.state, this.ice.toLocal(dp));
        ok = !!spot && this.useItem(def, spot);
      } else if (this.ice.isNear(this.state, dp, 120)) {
        ok = this.useItem(def, null);
      }
    }
    if (ok) g.destroy();
    else { play('boing'); fallAway(g); }
  }

  // ------------------------------------------------------------ dragging placed things

  // Lift a node out of the ice cream onto the top layer (so it survives a re-render).
  detach(node) {
    const k = this.ice.scale();
    const dp = this.ice.toDesign(node.position());
    node.moveTo(this.topLayer);
    node.setAttrs({ x: dp.x, y: dp.y, scaleX: node.scaleX() * k, scaleY: node.scaleY() * k });
    return node;
  }

  dragItem(uid, node, evt) {
    let grab = null;
    trackPointer(this.stage, evt, {
      onMove: (p, start, moved) => {
        if (!moved) return;
        if (!grab) {
          this.bubbles.destroyChildren(); // hidden while dragging, back after
          node.moveToTop();
          const l = this.ice.toLocal(start);
          grab = { dx: node.x() - l.x, dy: node.y() - l.y };
        }
        const l = this.ice.toLocal(p);
        node.position({ x: l.x + grab.dx, y: l.y + grab.dy });
        this.setTrashHot(this.overTrash(p));
      },
      onEnd: (p, start, moved, cancelled) => {
        this.setTrashHot(false);
        if (!moved) { wiggle(node); if (this.selected !== uid) this.select(uid); return; }
        if (cancelled) { this.refresh(); return; }
        if (this.overTrash(p)) {
          play('whoosh');
          suckInto(this.detach(node), L.trash.x, L.trash.y);
          this.commit((s) => removeItem(s, uid));
          bounce(this.trash);
          return;
        }
        const spot = landingPoint(this.state, node.position());
        if (spot) {
          play('tap');
          this.commit((s) => moveItem(s, uid, spot.x, spot.y));
          this.select(uid, true);
        } else {
          play('boing');
          fallAway(this.detach(node));
          this.commit((s) => removeItem(s, uid));
        }
      },
    });
  }

  // Any scoop can be picked up: drop it on the ice cream to move it, on the trash to remove it,
  // or far away to drop it off. Scoops that were resting on it settle down.
  dragScoop(uid, node, evt) {
    let grab = null;
    trackPointer(this.stage, evt, {
      onMove: (p, start, moved) => {
        if (!moved) return;
        if (!grab) {
          this.bubbles.destroyChildren(); // hidden while dragging, back after
          node.moveToTop();
          const l = this.ice.toLocal(start);
          grab = { dx: node.x() - l.x, dy: node.y() - l.y };
        }
        const l = this.ice.toLocal(p);
        node.position({ x: l.x + grab.dx, y: l.y + grab.dy });
        this.setTrashHot(this.overTrash(p));
      },
      onEnd: (p, start, moved, cancelled) => {
        this.setTrashHot(false);
        if (!moved) { wiggle(node); if (this.selected !== uid) this.select(uid); return; }
        if (cancelled) { this.refresh(); return; }
        // scoop pictures are placed by their top-left corner; work with the centre instead
        const half = node.width() / 2;
        node.setAttrs({ offsetX: half, offsetY: half, x: node.x() + half, y: node.y() + half });
        if (this.overTrash(p)) {
          play('whoosh');
          suckInto(this.detach(node), L.trash.x, L.trash.y);
          this.commit((s) => removeScoop(s, uid));
          bounce(this.trash);
        } else if (this.ice.isNear(this.state, this.ice.toDesign(node.position()), 120)) {
          const x = node.x();
          play('plop');
          this.commit((s) => { moveScoop(s, uid, x); return uid; }, 'scoop');
          this.select(uid, true);
        } else {
          play('boing');
          fallAway(this.detach(node));
          this.commit((s) => removeScoop(s, uid));
        }
      },
    });
  }

  overTrash(p) {
    return Math.hypot(p.x - L.trash.x, p.y - L.trash.y) < L.trash.r + 45;
  }

  setTrashHot(hot) {
    if (this.trashHot === hot) return;
    this.trashHot = hot;
    new Konva.Tween({ node: this.trash, duration: 0.15, scaleX: hot ? 1.3 : 1, scaleY: hot ? 1.3 : 1 }).play();
  }

  // ------------------------------------------------------------ buttons, tabs, start over

  makeButton({ x, y, r }, icon, onTap, layer = this.layer) {
    r = minR(r); // at least 64 px on the real screen
    const g = new Konva.Group({ x, y });
    g.add(new Konva.Circle({
      radius: r, fill: '#ffffff', shadowColor: '#a0406a', shadowOpacity: 0.18, shadowBlur: 16, shadowOffsetY: 6,
    }));
    const s = r * 1.25;
    g.add(new Konva.Image({ image: getImage(icon), x: -s / 2, y: -s / 2, width: s, height: s }));
    g.on('pointerdown', (e) => {
      const ok = trackPointer(this.stage, e.evt, {
        onEnd: (p, start, moved, cancelled) => {
          if (!cancelled && Math.hypot(p.x - x, p.y - y) < r * 1.4 && onTap) onTap();
        },
      });
      if (ok) bounce(g);
    });
    layer.add(g);
    return g;
  }

  makeTabs() {
    const { x, ys, size } = L.tabs;
    this.tabs = CATEGORIES.map((cat, i) => {
      const g = new Konva.Group({ x, y: ys[i] });
      const bg = new Konva.Rect({
        x: -size / 2, y: -size / 2, width: size, height: size, cornerRadius: 36,
        shadowColor: '#a0406a', shadowBlur: 12, shadowOffsetY: 5,
      });
      const s = size * 0.72;
      g.add(bg, new Konva.Image({ image: getImage(cat.icon), x: -s / 2, y: -s / 2, width: s, height: s }));
      g.on('pointerdown', (e) => {
        const ok = trackPointer(this.stage, e.evt, {
          onEnd: (p, start, moved, cancelled) => { if (!cancelled) { play('tap'); this.selectCategory(cat.id); } },
        });
        if (ok) bounce(g);
      });
      this.layer.add(g);
      return { id: cat.id, bg, g };
    });
  }

  selectCategory(id) {
    if (this.stroke || this.toolGhost) this.toolEnd(true); // leaving mid-stroke: drop the bottle
    if (this.station) this.closeStation();
    this.category = id;
    for (const t of this.tabs) {
      const on = t.id === id;
      t.bg.setAttrs({ fill: on ? '#ffffff' : 'rgba(255,255,255,0.5)', shadowOpacity: on ? 0.25 : 0 });
    }
    const items = byCategory(id);
    // Sauce and sprinkles tabs turn on draw mode, with the first one already picked.
    this.tool = TOOL_CATEGORIES.includes(id) ? items[0] : null;
    this.setDrawMode(!!this.tool);
    this.tray.show(items, id === 'bases' ? this.state.base : this.tool ? this.tool.id : null);
  }

  askRestart() {
    if (isEmpty(this.state)) { wiggle(this.ice.group); return; }
    this.askConfirm(UI.restart, () => {
      play('whoosh');
      this.commit((s2) => Object.assign(s2, newCreation()), 'base');
    });
  }

  // The little "someone else?" button: leave at once if nothing is made, otherwise ask first.
  askLeave() {
    if (this.phase !== 'make') return;
    const leave = () => this.opts.onPeople && this.opts.onPeople();
    if (isEmpty(this.state)) { leave(); return; }
    this.askConfirm(UI.people, leave);
  }

  // Big picture with a green tick and a red cross. Tapping outside counts as "no".
  askConfirm(iconPath, onYes) {
    this.deselect();
    const overlay = new Konva.Group();
    const close = () => { overlay.destroy(); this.topLayer.draw(); };
    const dim = new Konva.Rect({ width: view.W, height: 900, fill: 'rgba(90,40,70,0.45)' });
    dim.on('pointerdown', close);
    const s = 200;
    const cx = view.W / 2;
    const icon = new Konva.Image({ image: getImage(iconPath), x: cx - s / 2, y: 330 - s / 2, width: s, height: s, listening: false });
    overlay.add(dim, icon);
    this.topLayer.add(overlay);
    this.makeButton({ x: cx - 180, y: 610, r: 110 }, UI.yes, () => { close(); onYes(); }, overlay);
    this.makeButton({ x: cx + 180, y: 610, r: 110 }, UI.no, close, overlay);
    popIn(icon);
    this.topLayer.draw();
  }
}
