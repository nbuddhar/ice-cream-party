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
};

export const CATALOG = [
  // ---- bases ----
  { id: 'cone',  category: 'bases', image: 'assets/bases/cone.svg',  size: 360, voice: 'cone' },
  { id: 'cup',   category: 'bases', image: 'assets/bases/cup.svg',   size: 360, voice: 'cup' },
  { id: 'stick', category: 'bases', image: 'assets/bases/stick.svg', size: 360, voice: 'popsicle' },

  // ---- scoops ----
  { id: 'vanilla',    category: 'scoops', image: 'assets/scoops/vanilla.svg',    size: 300, voice: 'vanilla',    color: '#fff0c2' },
  { id: 'chocolate',  category: 'scoops', image: 'assets/scoops/chocolate.svg',  size: 300, voice: 'chocolate',  color: '#a8683f' },
  { id: 'strawberry', category: 'scoops', image: 'assets/scoops/strawberry.svg', size: 300, voice: 'strawberry', color: '#ff9ec7' },
  { id: 'mint',       category: 'scoops', image: 'assets/scoops/mint.svg',       size: 300, voice: 'mint',       color: '#9ef0cf' },
  { id: 'blueberry',  category: 'scoops', image: 'assets/scoops/blueberry.svg',  size: 300, voice: 'blueberry',  color: '#9db7ff' },
  { id: 'mango',      category: 'scoops', image: 'assets/scoops/mango.svg',      size: 300, voice: 'mango',      color: '#ffc94d' },

  // ---- toppings ----
  { id: 'cherry',           category: 'toppings', image: 'assets/toppings/cherry.svg',           size: 90,  voice: 'cherry' },
  { id: 'strawberry-slice', category: 'toppings', image: 'assets/toppings/strawberry-slice.svg', size: 100, voice: 'strawberry' },
  { id: 'wafer',            category: 'toppings', image: 'assets/toppings/wafer.svg',            size: 150, voice: 'wafer' },
  { id: 'cookie',           category: 'toppings', image: 'assets/toppings/cookie.svg',           size: 110, voice: 'cookie' },
  { id: 'gummy-bear',       category: 'toppings', image: 'assets/toppings/gummy-bear.svg',       size: 100, voice: 'gummy_bear' },
  { id: 'marshmallow',      category: 'toppings', image: 'assets/toppings/marshmallow.svg',      size: 90,  voice: 'marshmallow' },
  { id: 'choc-chips',       category: 'toppings', image: 'assets/toppings/choc-chips.svg',       size: 90,  voice: 'chocolate_chips' },
  { id: 'candle',           category: 'toppings', image: 'assets/toppings/candle.svg',           size: 130, voice: 'candle' },
  { id: 'flag',             category: 'toppings', image: 'assets/toppings/flag.svg',             size: 130, voice: 'flag' },
  { id: 'heart-candy',      category: 'toppings', image: 'assets/toppings/heart-candy.svg',      size: 80,  voice: 'heart' },
];

export const byCategory = (cat) => CATALOG.filter((i) => i.category === cat);
export const byId = (id) => CATALOG.find((i) => i.id === id);
