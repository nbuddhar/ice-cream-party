// The single list of every item in the game. One entry = one picture file.
// To change the art later, replace the image file; no game code changes needed.
//
// Fields:
//   id        unique name (also used for voice clips: assets/voice/<voice>.mp3)
//   category  'bases' | 'scoops' | 'sauce' | 'sprinkles' | 'toppings'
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
//   liquid/straw (milkshake) white drink picture that gets the bottom scoop's colour, and the
//               straw that appears once the ice cream on top is eaten. liquidTop/liquidBottom =
//               the drink's top and bottom (it goes down from the top with each sip); sips = how many
//   icon      picture shown in the tray instead of image (optional)
//   seat      (scoops) bottom = the point it rests on
//   scoopHit  (scoops) circle used for resting on other scoops and for toppings {cx, cy, r}
//   upright   (toppings) keep it standing straight (candle, flag)

const SCOOP_SHAPE = { seat: { bottom: 0.66 }, scoopHit: { cx: 0.5, cy: 0.42, r: 0.38 } };

export const CATEGORIES = [
  { id: 'bases',    icon: 'assets/ui/cat-base.svg' },
  { id: 'scoops',   icon: 'assets/ui/cat-flavor.svg' },
  { id: 'sauce',    icon: 'assets/ui/cat-sauce.svg' },
  { id: 'sprinkles', icon: 'assets/ui/cat-sprinkles.svg' },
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
  plus: 'assets/ui/plus.svg',
  minus: 'assets/ui/minus.svg',
  rotate: 'assets/ui/rotate.svg',
  bell: 'assets/ui/bell.svg',
  again: 'assets/ui/again.svg',
  people: 'assets/ui/people.svg',
  gear: 'assets/ui/gear.svg',
  play: 'assets/ui/play.svg',
  napkin: 'assets/ui/napkin.svg',
  next: 'assets/ui/next.svg',
  prev: 'assets/ui/prev.svg',
  gallery: 'assets/ui/gallery.svg',
};

// The family and friends. favorite = scoop flavour that makes them extra happy.
// gender / pitch / rate shape the placeholder text-to-speech voice (real recordings replace it later):
// the best voice of that gender found on the device is used, tuned by pitch and rate.
// mouthY: where the mouth is in the character pictures (400 x 500 viewBox); default 285.
// Used to put ice cream smears around the mouth while eating.
export const CHARACTERS = [
  { id: 'mom',     favorite: 'strawberry', gender: 'f', voiceNo: 0, pitch: 1.08, rate: 0.98 },
  { id: 'dad',     favorite: 'chocolate',  gender: 'm', voiceNo: 0, pitch: 0.9,  rate: 0.96 },
  { id: 'brother', favorite: 'mango',      gender: 'm', voiceNo: 1, pitch: 1.3,  rate: 1.08, mouthY: 299 },
  { id: 'sister',  favorite: 'blueberry',  gender: 'f', voiceNo: 1, pitch: 1.4,  rate: 1.06 },
  { id: 'grandma', favorite: 'vanilla',    gender: 'f', voiceNo: 2, pitch: 0.95, rate: 0.86 },
  { id: 'grandpa', favorite: 'mint',       gender: 'm', voiceNo: 2, pitch: 0.8,  rate: 0.84 },
  // Princess-inspired friends (original drawings, made by tools/make-princesses.mjs)
  { id: 'icequeen',   favorite: 'blueberry',  gender: 'f', voiceNo: 0, pitch: 1.05, rate: 0.95 },
  { id: 'snowsister', favorite: 'chocolate',  gender: 'f', voiceNo: 1, pitch: 1.25, rate: 1.08 },
  { id: 'ocean',      favorite: 'mango',      gender: 'f', voiceNo: 2, pitch: 1.2,  rate: 1.04 },
  { id: 'warrior',    favorite: 'mint',       gender: 'f', voiceNo: 0, pitch: 1.1,  rate: 1.0 },
  { id: 'sleepy',     favorite: 'strawberry', gender: 'f', voiceNo: 1, pitch: 1.15, rate: 0.92 },
  { id: 'midnight',   favorite: 'blueberry',  gender: 'f', voiceNo: 2, pitch: 1.12, rate: 0.96 },
  { id: 'fairest',    favorite: 'strawberry', gender: 'f', voiceNo: 0, pitch: 1.35, rate: 1.0 },
  { id: 'mermaid',    favorite: 'mint',       gender: 'f', voiceNo: 1, pitch: 1.3,  rate: 1.08 },
  { id: 'booklover',  favorite: 'vanilla',    gender: 'f', voiceNo: 2, pitch: 1.1,  rate: 0.98 },
  { id: 'archer',     favorite: 'chocolate',  gender: 'f', voiceNo: 0, pitch: 1.2,  rate: 1.1 },
  { id: 'bayou',      favorite: 'mango',      gender: 'f', voiceNo: 1, pitch: 1.05, rate: 0.98 },
  { id: 'tower',      favorite: 'strawberry', gender: 'f', voiceNo: 2, pitch: 1.3,  rate: 1.1 },
  { id: 'wind',       favorite: 'blueberry',  gender: 'f', voiceNo: 0, pitch: 1.0,  rate: 0.94 },
];
export const EXPRESSIONS = ['idle', 'happy', 'chew', 'love'];
export const characterImage = (id, expr = 'idle') => `assets/characters/${id}-${expr}.svg`;
export const characterById = (id) => CHARACTERS.find((c) => c.id === id);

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
  // While drawing sauce / shaking sprinkles, the bottle or shaker follows the finger,
  // turned upside down. tip/holes = where the sauce or sprinkles come out (in the upright picture).
  bottle: { size: 170, tip: { x: 0.5, y: 0.06 } },
  shaker: { size: 170, holes: { x: 0.5, y: 0.2 } },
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
  { id: 'waffle', category: 'bases', image: 'assets/bases/waffle.svg', size: 400, voice: 'waffle',
    anchor: { x: 0.5, y: 0.6 }, rimWidth: 0.66, hit: [0.15, 0.44, 0.85, 0.86] },
  { id: 'shake', category: 'bases', image: 'assets/bases/shake-glass.svg', size: 380, voice: 'milkshake',
    icon: 'assets/bases/shake-icon.svg', anchor: { x: 0.5, y: 0.36 }, rimWidth: 0.56, hit: [0.25, 0.36, 0.75, 0.92],
    liquid: 'assets/bases/shake-liquid.svg', straw: 'assets/bases/straw.svg', liquidTop: 0.35, liquidBottom: 0.91, sips: 4 },

  // ---- scoops ----
  { id: 'vanilla',    category: 'scoops', image: 'assets/scoops/vanilla.svg',    size: 300, voice: 'vanilla',    color: '#fff0c2', ...SCOOP_SHAPE },
  { id: 'chocolate',  category: 'scoops', image: 'assets/scoops/chocolate.svg',  size: 300, voice: 'chocolate',  color: '#a8683f', ...SCOOP_SHAPE },
  { id: 'strawberry', category: 'scoops', image: 'assets/scoops/strawberry.svg', size: 300, voice: 'strawberry', color: '#ff9ec7', ...SCOOP_SHAPE },
  { id: 'mint',       category: 'scoops', image: 'assets/scoops/mint.svg',       size: 300, voice: 'mint',       color: '#9ef0cf', ...SCOOP_SHAPE },
  { id: 'blueberry',  category: 'scoops', image: 'assets/scoops/blueberry.svg',  size: 300, voice: 'blueberry',  color: '#9db7ff', ...SCOOP_SHAPE },
  { id: 'mango',      category: 'scoops', image: 'assets/scoops/mango.svg',      size: 300, voice: 'mango',      color: '#ffc94d', ...SCOOP_SHAPE },

  // ---- sauce (drawn with a finger; only shows on top of the ice cream) ----
  //   color = sauce colour, shine = lighter streak on top, width = line thickness
  { id: 'choc-sauce',       category: 'sauce', image: 'assets/sauces/chocolate.svg',  voice: 'chocolate_sauce',  color: '#5a2f17', shine: '#9c6440', width: 30 },
  { id: 'strawberry-sauce', category: 'sauce', image: 'assets/sauces/strawberry.svg', voice: 'strawberry_sauce', color: '#f0386a', shine: '#ff8fae', width: 30 },
  { id: 'caramel-sauce',    category: 'sauce', image: 'assets/sauces/caramel.svg',    voice: 'caramel',          color: '#d98b2b', shine: '#f7c27a', width: 30 },


  { id: 'erase-sauce',      category: 'sauce',     image: 'assets/tools/eraser.svg', eraser: true, voice: 'eraser' },

  // ---- sprinkles (shaken on; pieces are white pictures tinted with these colours) ----
  { id: 'rainbow-sprinkles', category: 'sprinkles', image: 'assets/sprinkles/rainbow.svg', voice: 'sprinkles',
    piece: 'assets/sprinkles/piece-rod.svg', pieceSize: 28, colors: ['#ff5a6e', '#ffb21c', '#ffe14d', '#5fd17a', '#5aa9ff', '#b07cff'] },
  { id: 'choc-sprinkles',    category: 'sprinkles', image: 'assets/sprinkles/chocolate.svg', voice: 'chocolate_sprinkles',
    piece: 'assets/sprinkles/piece-rod.svg', pieceSize: 28, colors: ['#6e3d1e', '#8a5230', '#4e2a12', '#a5693c'] },
  { id: 'star-sprinkles',    category: 'sprinkles', image: 'assets/sprinkles/stars.svg', voice: 'stars',
    piece: 'assets/sprinkles/piece-star.svg', pieceSize: 30, colors: ['#ffd84d', '#ff7fb2', '#ffffff', '#8fd3ff'] },

  { id: 'erase-sprinkles',  category: 'sprinkles', image: 'assets/tools/eraser.svg', eraser: true, voice: 'eraser' },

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
