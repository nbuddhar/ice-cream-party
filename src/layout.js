// Screen layout. Everything is designed at 1600 x 900 and scaled to fit the screen.
// Phones are wider than 16:9, so on them the design area gets wider (up to 2000) instead of
// leaving empty bars at the sides; screens spread out to use it. Tablets (4:3) keep 1600 and get
// thin bars at the top and bottom.
export const view = { W: 1600, H: 900, k: 1 };

export const MIN_TOUCH_PX = 64; // smallest finger target on the real screen (CLAUDE.md rule)

export function chooseWidth(w = window.innerWidth, h = window.innerHeight) {
  if (!(w > h)) return 1600; // portrait: the "turn your phone" picture is showing anyway
  return Math.round(Math.min(2000, Math.max(1600, (900 * w) / h)));
}

// Grow a design-space radius so the button is at least MIN_TOUCH_PX across on this screen.
export const minR = (r) => Math.max(r, MIN_TOUCH_PX / 2 / view.k);
export const minSize = (s) => Math.max(s, MIN_TOUCH_PX / view.k);

// The 1600-wide background picture, repeated to fill a wider design area.
// y/h pick a horizontal band of it (for the counter front that is drawn over the customer).
export function backgroundTiles(image, y = 0, h = 900) {
  const tiles = [];
  for (let x = 0; x < view.W; x += 1600) {
    const w = Math.min(1600, view.W - x);
    tiles.push(new Konva.Image({ image, x, y, width: w, height: h, crop: { x: 0, y, width: w, height: h }, listening: false }));
  }
  return tiles;
}
