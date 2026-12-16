// Boot: create the stage, scale the 1600x900 design to fit the screen,
// load all pictures, then show the "who is it for?" screen. Flow: pick -> kitchen -> (serve, eat) -> pick.
import { CATALOG, CATEGORIES, UI, TOOLS, CHARACTERS, EXPRESSIONS, characterImage } from './catalog.js';
import { preload } from './game/images.js';
import { Kitchen } from './screens/kitchen.js';
import { PickScreen } from './screens/pick.js';
import { unlock } from './audio/sfx.js';

// Sound may only start after a touch. iOS is happiest unlocking on touchend/pointerup,
// so try on both; unlock() is cheap once audio is running.
for (const type of ['pointerdown', 'pointerup', 'touchend']) {
  window.addEventListener(type, unlock, { passive: true });
}

const DESIGN_W = 1600;
const DESIGN_H = 900;

const stage = new Konva.Stage({ container: 'game', width: window.innerWidth, height: window.innerHeight });

function fit() {
  const w = window.innerWidth, h = window.innerHeight;
  const k = Math.min(w / DESIGN_W, h / DESIGN_H);
  stage.size({ width: w, height: h });
  stage.scale({ x: k, y: k });
  stage.position({ x: (w - DESIGN_W * k) / 2, y: (h - DESIGN_H * k) / 2 });
}
window.addEventListener('resize', fit);
window.addEventListener('orientationchange', () => setTimeout(fit, 250));
fit();

const pictures = [
  ...CATALOG.flatMap((item) => [item.image, item.tint, item.piece, item.category === 'bases' && item.shine].filter(Boolean)),
  ...CATEGORIES.map((c) => c.icon),
  ...Object.values(UI),
  TOOLS.tub.image, TOOLS.tub.cream, TOOLS.scooper.image,
  ...CHARACTERS.flatMap((c) => EXPRESSIONS.map((e) => characterImage(c.id, e))),
];

let screen = null;

function showPick() {
  if (screen) screen.destroy();
  screen = new PickScreen(stage, { onPick: startKitchen });
}

function startKitchen(customerId) {
  if (screen) screen.destroy();
  screen = window.kitchen = new Kitchen(stage, {
    customer: customerId,
    onAgain: () => startKitchen(customerId), // same person, a new ice cream
    onPeople: showPick,                      // someone else
  });
}

window.game = { showPick, startKitchen }; // handy for testing

preload(pictures)
  .then(showPick)
  .catch((err) => console.error(err));
