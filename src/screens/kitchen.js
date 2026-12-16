// Main "make & decorate" screen (M1): category tabs, item tray, the ice cream,
// trash, undo and start over. Customer, sauce, sprinkles and sounds come later.
import { CATEGORIES, UI, byCategory } from '../catalog.js';
import { getImage } from '../game/images.js';
import { Tray } from '../game/tray.js';
import { ScoopStation } from '../game/scoopstation.js';
import { UndoStack } from '../game/undo.js';
import { trackPointer } from '../game/drag.js';
import { wiggle, bounce, fallAway, suckInto, popIn, squash } from '../game/fx.js';
import {
  IceCreamView, newCreation, isEmpty, holdsScoops, setBase, addScoop, tapScoopX, moveScoop, removeScoop,
  addLayer, addItem, moveItem, removeItem, landingPoint, randomSpot, MAX_SCOOPS, MAX_ITEMS,
} from '../game/icecream.js';

// Layout in design space (1600 x 900)
const L = {
  ice: { x: 640, bottom: 800, maxH: 700 },
  tray: { x: 1120, y: 40, width: 336, height: 820, cols: 2, cell: 146, pad: 14 },
  tabs: { x: 1530, ys: [300, 450, 600], size: 116 },
  undo: { x: 110, y: 160, r: 68 },
  restart: { x: 110, y: 330, r: 56 },
  trash: { x: 1010, y: 790, r: 70 },
};
const GHOST_LIFT = 50; // dragged items float a bit above the finger so the child can see them

export class Kitchen {
  constructor(stage) {
    this.stage = stage;
    this.bgLayer = new Konva.Layer({ listening: false });
    this.layer = new Konva.Layer();
    this.topLayer = new Konva.Layer();
    stage.add(this.bgLayer, this.layer, this.topLayer);
    this.bgLayer.add(new Konva.Image({ image: getImage(UI.background), width: 1600, height: 900 }));

    this.state = newCreation();
    this.undo = new UndoStack();

    this.ice = new IceCreamView(this.layer, L.ice);
    this.ice.onBaseDown = (node, evt) => {
      if (this.station && this.station.isOpen && this.station.mode === 'dip') this.dragPopsicle(evt);
      else wiggle(this.ice.group);
    };
    this.ice.onScoopDown = (uid, node, evt) => this.dragScoop(uid, node, evt);
    this.ice.onItemDown = (uid, node, evt) => this.dragItem(uid, node, evt);

    this.trash = this.makeButton(L.trash, UI.trash, () => wiggle(this.trash));
    this.undoBtn = this.makeButton(L.undo, UI.undo, () => this.doUndo());
    this.makeButton(L.restart, UI.restart, () => this.askRestart());

    // Flavours open the scooping station (tap or drag); everything else is used directly.
    this.tray = new Tray(this.layer, L.tray, {
      onTap: (def) => (def.category === 'scoops' ? this.openStation(def) : this.useItem(def)),
      onDragStart: (def, p) => (def.category === 'scoops' ? this.openStation(def) : this.ghostStart(def, p)),
      onDragMove: (p) => this.ghostMove(p),
      onDragEnd: (p, cancelled) => this.ghostEnd(p, cancelled),
    });
    this.station = new ScoopStation(this.stage, this.layer, L.tray, {
      onBack: () => this.closeStation(),
      onDropScoop: (def, p) => this.dropScoop(def, p),
    }, (cfg, icon, onTap, parent) => this.makeButton(cfg, icon, onTap, parent));
    this.makeTabs();
    this.selectCategory('scoops');
    this.refresh();
  }

  // ------------------------------------------------------------ state changes

  // mutate may return a uid, used to animate the thing it just added or moved
  commit(mutate, anim) {
    this.undo.push(this.state);
    const uid = mutate(this.state);
    this.refresh(anim, uid);
  }

  refresh(anim, uid) {
    this.ice.render(this.state, anim, uid);
    this.undoBtn.opacity(this.undo.canUndo ? 1 : 0.45);
    if (this.category === 'bases') this.tray.show(byCategory('bases'), this.state.base);
    // Undo can swap the base under an open station: close it if it no longer fits.
    if (this.station && this.station.isOpen && (this.station.mode === 'scoop') !== holdsScoops(this.state)) {
      this.closeStation();
    }
  }

  // ------------------------------------------------------------ scooping station

  openStation(def) {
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

  doUndo() {
    const prev = this.undo.pop();
    if (!prev) { wiggle(this.undoBtn); return; }
    this.state = prev;
    this.refresh();
  }

  // Tap on a tray item (or a successful drop of one).
  useItem(def, spot) {
    if (def.category === 'bases') {
      if (def.id === this.state.base) { wiggle(this.ice.group); return true; }
      this.commit((s) => setBase(s, def.id), 'base');
      return true;
    }
    if (def.category === 'scoops') {
      if (!holdsScoops(this.state)) {
        const L = this.state.popsicle.layers;
        if (L.length && L[L.length - 1] === def.id) { wiggle(this.ice.group); return true; } // already on top
        this.commit((s) => { addLayer(s, def.id); }, 'base');
        return true;
      }
      if (this.state.scoops.length >= MAX_SCOOPS) { wiggle(this.ice.group); return false; }
      const x = spot ? spot.x : tapScoopX(this.state);
      this.commit((s) => addScoop(s, def.id, x), 'scoop');
      return true;
    }
    if (this.state.items.length >= MAX_ITEMS) { wiggle(this.ice.group); return false; }
    const p = spot || randomSpot(this.state);
    this.commit((s) => addItem(s, def.id, p.x, p.y), 'item');
    return true;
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
      } else if (this.ice.isNear(this.state, dp, def.category === 'scoops' ? 160 : 120)) {
        ok = this.useItem(def, def.category === 'scoops' ? this.ice.toLocal(dp) : null);
      }
    }
    if (ok) g.destroy();
    else fallAway(g);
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
        if (!moved) { wiggle(node); return; }
        if (cancelled) { this.refresh(); return; }
        if (this.overTrash(p)) {
          suckInto(this.detach(node), L.trash.x, L.trash.y);
          this.commit((s) => removeItem(s, uid));
          bounce(this.trash);
          return;
        }
        const spot = landingPoint(this.state, node.position());
        if (spot) {
          this.commit((s) => moveItem(s, uid, spot.x, spot.y));
        } else {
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
        if (!moved) { wiggle(node); return; }
        if (cancelled) { this.refresh(); return; }
        // scoop pictures are placed by their top-left corner; work with the centre instead
        const half = node.width() / 2;
        node.setAttrs({ offsetX: half, offsetY: half, x: node.x() + half, y: node.y() + half });
        if (this.overTrash(p)) {
          suckInto(this.detach(node), L.trash.x, L.trash.y);
          this.commit((s) => removeScoop(s, uid));
          bounce(this.trash);
        } else if (this.ice.isNear(this.state, this.ice.toDesign(node.position()), 120)) {
          const x = node.x();
          this.commit((s) => { moveScoop(s, uid, x); return uid; }, 'scoop');
        } else {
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
          onEnd: (p, start, moved, cancelled) => { if (!cancelled) this.selectCategory(cat.id); },
        });
        if (ok) bounce(g);
      });
      this.layer.add(g);
      return { id: cat.id, bg };
    });
  }

  selectCategory(id) {
    if (this.station) this.closeStation();
    this.category = id;
    for (const t of this.tabs) {
      const on = t.id === id;
      t.bg.setAttrs({ fill: on ? '#ffffff' : 'rgba(255,255,255,0.5)', shadowOpacity: on ? 0.25 : 0 });
    }
    this.tray.show(byCategory(id), id === 'bases' ? this.state.base : null);
  }

  askRestart() {
    if (isEmpty(this.state)) { wiggle(this.ice.group); return; }
    const overlay = new Konva.Group();
    const close = () => { overlay.destroy(); this.topLayer.draw(); };
    const dim = new Konva.Rect({ width: 1600, height: 900, fill: 'rgba(90,40,70,0.45)' });
    dim.on('pointerdown', close); // tapping outside = "no"
    const s = 200;
    const icon = new Konva.Image({ image: getImage(UI.restart), x: 800 - s / 2, y: 330 - s / 2, width: s, height: s, listening: false });
    overlay.add(dim, icon);
    this.topLayer.add(overlay);
    this.makeButton({ x: 620, y: 610, r: 110 }, UI.yes, () => {
      close();
      this.commit((s2) => Object.assign(s2, newCreation()), 'base');
    }, overlay);
    this.makeButton({ x: 980, y: 610, r: 110 }, UI.no, close, overlay);
    popIn(icon);
    this.topLayer.draw();
  }
}
