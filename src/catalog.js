// The single list of every item in the game. One entry = one picture file.
// To change the art later, replace the image file; no game code changes needed.
//
// Fields:
//   id        unique name (also used for voice clips: assets/voice/<voice>.mp3)
//   category  'bases' | 'scoops' | 'toppings'  (sauce and sprinkles arrive in M2)
//   image     path to the picture
//   size      width in design pixels (1600x900 space) when placed on the ice cream
//   voice     voice line id (narrator says the item name)
//   color     (scoops only) main colour, also used to tint the popsicle stick
//
// Shape data (fractions of the picture's width/height, 0..1). If you swap a
// picture for one with a different shape, adjust these numbers to match:
//   anchor    (bases) the middle of the rim, where scoops sit
//   rimWidth  (bases) how wide the rim is; scoops dropped over it rest on it
//   hit       (bases) [left, top, right, bottom] box where toppings can stick
//   holdsScoops (bases) false = scoops can't go on it (the popsicle)
//   tint/shine  (popsicle) white body picture that gets the flavour colour,
//               and a highlight drawn on top of it
//   bodyTop/bodyBottom (popsicle) the part that is split into flavour layers
//   seat      (scoops) bottom = the point it rests on
//   scoopHit  (scoops) circle used for resting on other scoops and for toppings {cx, cy, r}
//   upright   (toppings) keep it standing straight (candle, flag)

const SCOOP_SHAPE = { seat: { bottom: 0.66 }, scoopHit: { cx: 0.5, cy: 0.42, r: 0.38 } };

export const CATEGORIES = [
  { id: 'bases',    icon: 'assets/ui/cat-base.svg' },
  { id: 'scoops',   icon: 'assets/ui/cat-flavor.svg' },
  { id: 'toppings', icon: 'assets/ui/cat-toppings.svg' },
];

export const UI = {
  undo: 'assets/ui/undo.svg',
  trash: 'assets/ui/trash.svg',
  restart: 'assets/ui/restart.svg',
  yes: 'assets/ui/yes.svg',
  no: 'assets/ui/no.svg',
  background: 'assets/ui/kitchen-bg.svg',
  back: 'assets/ui/back.svg',
};

// Tools for the scooping mini-game. Fractions are of the picture's width/height.
export const TOOLS = {
  tub: {
    image: 'assets/ui/tub.svg',
    cream: 'assets/ui/tub-cream.svg', // white, gets the flavour colour
    size: 320,
    creamArea: [0.18, 0.22, 0.82, 0.52], // where scraping counts (and where a popsicle is dipped)
  },
  scooper: {
    image: 'assets/ui/scooper.svg',
    size: 250,
    bowl: { x: 0.29, y: 0.29 },  // middle of the metal bowl (where the scoop ball sits)
    grip: { x: 0.74, y: 0.74 },  // where the finger holds the handle
    ball: 0.62,                  // full scoop ball width, as a fraction of the scooper size
  },
  swipesForScoop: 3,             // back-and-forth strokes needed to fill the scooper
};

export const CATALOG = [
  // ---- bases ----
  { id: 'cone',  category: 'bases', image: 'assets/bases/cone.svg',  size: 360, voice: 'cone',
    anchor: { x: 0.5, y: 0.35 }, rimWidth: 0.53, hit: [0.27, 0.34, 0.73, 0.72] },
  { id: 'cup',   category: 'bases', image: 'assets/bases/cup.svg',   size: 360, voice: 'cup',
    anchor: { x: 0.5, y: 0.38 }, rimWidth: 0.73, hit: [0.16, 0.36, 0.84, 0.92] },
  { id: 'stick', category: 'bases', image: 'assets/bases/stick.svg', size: 360, voice: 'popsicle',
    anchor: { x: 0.5, y: 0.68 }, hit: [0.25, 0.12, 0.75, 0.66], holdsScoops: false,
    tint: 'assets/bases/stick-body.svg', shine: 'assets/bases/stick-shine.svg',
    bodyTop: 0.1, bodyBottom: 0.68 },

  // ---- scoops ----
  { id: 'vanilla',    category: 'scoops', image: 'assets/scoops/vanilla.svg',    size: 300, voice: 'vanilla',    color: '#fff0c2', ...SCOOP_SHAPE },
  { id: 'chocolate',  category: 'scoops', image: 'assets/scoops/chocolate.svg',  size: 300, voice: 'chocolate',  color: '#a8683f', ...SCOOP_SHAPE },
  { id: 'strawberry', category: 'scoops', image: 'assets/scoops/strawberry.svg', size: 300, voice: 'strawberry', color: '#ff9ec7', ...SCOOP_SHAPE },
  { id: 'mint',       category: 'scoops', image: 'assets/scoops/mint.svg',       size: 300, voice: 'mint',       color: '#9ef0cf', ...SCOOP_SHAPE },
  { id: 'blueberry',  category: 'scoops', image: 'assets/scoops/blueberry.svg',  size: 300, voice: 'blueberry',  color: '#9db7ff', ...SCOOP_SHAPE },
  { id: 'mango',      category: 'scoops', image: 'assets/scoops/mango.svg',      size: 300, voice: 'mango',      color: '#ffc94d', ...SCOOP_SHAPE },

  // ---- toppings ----
  { id: 'cherry',           category: 'toppings', image: 'assets/toppings/cherry.svg',           size: 90,  voice: 'cherry' },
  { id: 'strawberry-slice', category: 'toppings', image: 'assets/toppings/strawberry-slice.svg', size: 100, voice: 'strawberry' },
  { id: 'wafer',            category: 'toppings', image: 'assets/toppings/wafer.svg',            size: 150, voice: 'wafer' },
  { id: 'cookie',           category: 'toppings', image: 'assets/toppings/cookie.svg',           size: 110, voice: 'cookie' },
  { id: 'gummy-bear',       category: 'toppings', image: 'assets/toppings/gummy-bear.svg',       size: 100, voice: 'gummy_bear' },
  { id: 'marshmallow',      category: 'toppings', image: 'assets/toppings/marshmallow.svg',      size: 90,  voice: 'marshmallow' },
  { id: 'choc-chips',       category: 'toppings', image: 'assets/toppings/choc-chips.svg',       size: 90,  voice: 'chocolate_chips' },
  { id: 'candle',           category: 'toppings', image: 'assets/toppings/candle.svg',           size: 130, voice: 'candle', upright: true },
  { id: 'flag',             category: 'toppings', image: 'assets/toppings/flag.svg',             size: 130, voice: 'flag', upright: true },
  { id: 'heart-candy',      category: 'toppings', image: 'assets/toppings/heart-candy.svg',      size: 80,  voice: 'heart' },
];

export const byCategory = (cat) => CATALOG.filter((i) => i.category === cat);
export const byId = (id) => CATALOG.find((i) => i.id === id);
