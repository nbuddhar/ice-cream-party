// Boot: create the stage, scale the design to fit the screen, load all pictures, then show the
// title screen. Flow: title -> pick a person -> kitchen (make, serve, eat) -> pick again.
// The title screen also leads to the gallery.
import { CATALOG, CATEGORIES, UI, TOOLS, CHARACTERS, EXPRESSIONS, characterImage } from './catalog.js';
import { preload } from './game/images.js';
import { view, chooseWidth } from './layout.js';
import { TitleScreen } from './screens/title.js';
import { PickScreen } from './screens/pick.js';
import { Kitchen } from './screens/kitchen.js';
import { GalleryScreen } from './screens/gallery.js';
import { unlock } from './audio/sfx.js';

// Sound may only start after a touch. iOS is happiest unlocking on touchend/pointerup,
// so try on both; unlock() is cheap once audio is running.
for (const type of ['pointerdown', 'pointerup', 'touchend']) {
  window.addEventListener(type, unlock, { passive: true });
}

// Offline play: the service worker keeps a copy of the game on the device.
if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}

const stage = new Konva.Stage({ container: 'game', width: window.innerWidth, height: window.innerHeight });

function fit() {
  const w = window.innerWidth, h = window.innerHeight;
  const k = Math.min(w / view.W, h / view.H);
  view.k = k;
  stage.size({ width: w, height: h });
  stage.scale({ x: k, y: k });
  stage.position({ x: (w - view.W * k) / 2, y: (h - view.H * k) / 2 });
}

// ---- screens
let screen = null;
let current = null; // how to rebuild the current screen: { name, arg }

function open(name, arg, make) {
  if (screen) screen.destroy();
  view.W = chooseWidth(); // each new screen uses the full width of this screen
  fit();
  current = { name, arg };
  screen = make();
  window.kitchen = screen instanceof Kitchen ? screen : undefined; // handy for testing
}

function showTitle() {
  open('title', null, () => new TitleScreen(stage, { onPlay: showPick, onGallery: showGallery }));
}
function showGallery() {
  open('gallery', null, () => new GalleryScreen(stage, { onBack: showTitle }));
}
function showPick() {
  open('pick', null, () => new PickScreen(stage, { onPick: startKitchen, onBack: showTitle }));
}
function startKitchen(customerId) {
  open('kitchen', customerId, () => new Kitchen(stage, {
    customer: customerId,
    onAgain: () => startKitchen(customerId), // same person, a new ice cream
    onPeople: showPick,                      // someone else
  }));
}
const SHOW = { title: showTitle, gallery: showGallery, pick: showPick };

// When the screen changes size (turning the device, resizing a window), simple screens are
// rebuilt for the new width; the kitchen keeps its layout so nothing being made is lost.
function onResize() {
  if (current && SHOW[current.name] && chooseWidth() !== view.W) SHOW[current.name]();
  else fit();
}
window.addEventListener('resize', onResize);
window.addEventListener('orientationchange', () => setTimeout(onResize, 250));
fit();

window.game = { showTitle, showPick, showGallery, startKitchen, view }; // handy for testing

const pictures = [
  ...CATALOG.flatMap((item) => [item.image, item.tint, item.piece, item.icon, item.liquid, item.straw, item.category === 'bases' && item.shine].filter(Boolean)),
  ...CATEGORIES.map((c) => c.icon),
  ...Object.values(UI),
  TOOLS.tub.image, TOOLS.tub.cream, TOOLS.scooper.image,
  ...CHARACTERS.flatMap((c) => EXPRESSIONS.map((e) => characterImage(c.id, e))),
];

preload(pictures)
  .then(showTitle)
  .catch((err) => console.error(err));
