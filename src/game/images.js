// Loads every picture once before the game starts, and makes colour-tinted
// copies (used for the popsicle, which takes the colour of the chosen flavour).

import { VERSION } from '../version.js';

const cache = new Map(); // src -> HTMLImageElement

export function loadImage(src) {
  if (cache.has(src)) return Promise.resolve(cache.get(src));
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => { cache.set(src, img); resolve(img); };
    img.onerror = () => reject(new Error('Could not load ' + src));
    img.src = `${src}?v=${VERSION}`; // version in the address: new art is never served from an old cache
  });
}

export const preload = (srcs) => Promise.all([...new Set(srcs)].map(loadImage));

export function getImage(src) {
  const img = cache.get(src);
  if (!img) throw new Error('Picture was not preloaded: ' + src);
  return img;
}

const tinted = new Map();

// Returns a canvas with the picture multiplied by `color` (white parts become the colour,
// shading is kept). Square pictures are assumed, like everything in the catalog.
export function getTinted(src, color, size) {
  const key = `${src}|${color}|${size}`;
  if (tinted.has(key)) return tinted.get(key);
  const img = getImage(src);
  const px = Math.ceil(size * 2); // 2x for sharp edges on retina screens
  const c = document.createElement('canvas');
  c.width = c.height = px;
  const ctx = c.getContext('2d');
  ctx.drawImage(img, 0, 0, px, px);
  ctx.globalCompositeOperation = 'multiply';
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, px, px);
  ctx.globalCompositeOperation = 'destination-in';
  ctx.drawImage(img, 0, 0, px, px);
  tinted.set(key, c);
  return c;
}
