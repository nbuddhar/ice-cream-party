// Princess-inspired characters, in the same style as the family (see char-art.mjs).
// They are original drawings that only borrow the well-known look of each story's heroine
// (hair colour and style, dress colours); no names or film art are used.
// Run: node tools/make-princesses.mjs <project-dir> <outDir>   e.g. "drafts/princesses" or "assets/characters"
import fs from 'node:fs';
import path from 'node:path';
import { lighter, darker, hl, strands, bodyPath, character } from './char-art.mjs';
const [root, outDir = 'drafts/princesses'] = process.argv.slice(2);

// ---------------------------------------------------------------- shared pieces
// Off-the-shoulder top: bare shoulders, then the dress from a sweetheart neckline down.
function offShoulder(p, id, { dress, trim, sleeves = 'puff', deco = '' }) {
  const w = p.shoulders;
  const neck = `M${200 - w + 6} 430 C${200 - w + 40} 404 150 402 176 418 Q200 434 224 418 C250 402 ${200 + w - 40} 404 ${200 + w - 6} 430 L${200 + w} 500 L${200 - w} 500 Z`;
  const puff = (x, flip) => sleeves === 'puff'
    ? `<ellipse cx="${x}" cy="436" rx="46" ry="34" fill="${lighter(dress, .1)}" transform="rotate(${flip * 22} ${x} 436)"/>
       <path d="M${x - 34} 448 q12 8 22 0 q12 8 22 0 q12 8 22 0" transform="rotate(${flip * 22} ${x} 436)" stroke="${darker(dress, .15)}" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : sleeves === 'sheer'
      ? `<path d="M${x - 40} 500 C${x - 40} 440 ${x - 20} 400 ${x + flip * 10} 392 C${x + 30} 400 ${x + 40} 440 ${x + 40} 500 Z" fill="${lighter(dress, .55)}" opacity=".45"/>`
      : '';
  return `<path d="${bodyPath(w)}" fill="${p.skin}"/>
    <path d="M${226 - w} 446 C${246 - w} 410 132 386 168 380" stroke="#fff" stroke-opacity=".25" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="${neck}" fill="url(#sh${id})"/>
    ${puff(200 - w + 30, -1)}${puff(200 + w - 30, 1)}
    <path d="M${200 - w + 8} 431 C${200 - w + 40} 406 150 404 176 420 Q200 436 224 420 C250 404 ${200 + w - 40} 406 ${200 + w - 8} 431" fill="none" stroke="${trim}" stroke-width="7" stroke-linecap="round"/>
    ${deco}`;
}
const sparkle = (x, y, s, c = '#fff') => `<path d="M${x} ${y - s} Q${x + s * .18} ${y - s * .18} ${x + s} ${y} Q${x + s * .18} ${y + s * .18} ${x} ${y + s} Q${x - s * .18} ${y + s * .18} ${x - s} ${y} Q${x - s * .18} ${y - s * .18} ${x} ${y - s} Z" fill="${c}"/>`;
const snowflake = (x, y, s, c) => `<g stroke="${c}" stroke-width="${s * .22}" stroke-linecap="round">${[0, 60, 120].map((a) => `<path d="M${x} ${y - s} V${y + s}" transform="rotate(${a} ${x} ${y})"/>`).join('')}</g>`;

// ---------------------------------------------------------------- 1. ice queen (platinum side braid, icy blue)
function iceBack(p, id) {
  return `<path d="M100 214 C76 130 120 54 200 52 C280 54 324 130 300 214 C306 250 304 280 294 300 L106 300 C96 280 94 250 100 214 Z" fill="url(#hr${id})"/>`;
}
function iceFront(p, id) {
  const f = `url(#hr${id})`;
  // swept-up crown of hair with a side-swept fringe, and the braid over her shoulder
  const braid = [0, 1, 2, 3, 4, 5, 6].map((i) => {
    const x = 302 + i * 3, y = 292 + i * 30, r = 32 - i * 2.2;
    return `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * .78}" fill="${f}" transform="rotate(${-28 + (i % 2) * 14} ${x} ${y})"/>
      <path d="M${x - r * .7} ${y - 6} Q${x} ${y + 8} ${x + r * .7} ${y - 6}" stroke="${darker(p.hair, .35)}" stroke-width="4" fill="none" opacity=".55"/>
      ${hl(`M${x - r * .4} ${y - r * .4} q${r * .3} -${r * .2} ${r * .6} 0`, 4, .6)}`;
  }).join('');
  // hair swept from the right temple, behind the ear, gathering into the top of the braid
  const gather = `<path d="M286 120 C318 150 330 206 324 250 C320 280 312 296 300 306 C288 300 280 288 282 272 C292 240 294 196 278 150 Z" fill="${f}"/>
    ${strands(darker(p.hair, .2), .35, ['M296 150 C312 190 314 236 302 276'], 4)}`;
  return `${gather}${braid}
    <path d="M96 218 C80 120 132 30 214 34 C292 38 330 110 308 200 C302 172 292 152 278 140 C262 132 246 128 232 130 C200 120 168 124 146 136 C124 150 108 178 96 218 Z" fill="${f}"/>
    <path d="M286 146 C250 110 180 108 136 150 C120 166 112 190 110 214 C126 178 156 150 196 142 C230 136 262 140 286 146 Z" fill="${f}"/>
    <path d="M128 124 C162 70 246 62 292 112 C252 92 186 92 146 122 Z" fill="${lighter(p.hair, .4)}" opacity=".7"/>
    ${hl('M146 82 C182 62 236 62 270 84', 9, .45)}
    ${strands(darker(p.hair, .2), .35, ['M130 160 C150 120 196 106 236 114', 'M250 120 C272 130 290 150 298 176'], 4)}`;
}
function iceDress(p, id) {
  const deco = `${snowflake(150, 470, 12, '#ffffff')}${snowflake(262, 456, 9, '#e8f8ff')}${sparkle(206, 482, 8)}${sparkle(118, 492, 6)}${sparkle(290, 488, 7)}
    <path d="M182 440 L200 470 L218 440" stroke="${lighter(p.shirt, .5)}" stroke-width="4" fill="none" opacity=".8"/>`;
  return offShoulder(p, id, { dress: p.shirt, trim: lighter(p.shirt, .45), sleeves: 'sheer', deco });
}

// ---------------------------------------------------------------- 2. ocean voyager (big curly dark hair, flower, red top)
function oceanBack(p, id) {
  const f = `url(#hr${id})`;
  const curls = [[78, 250, 46], [70, 320, 44], [80, 390, 46], [96, 452, 44], [322, 250, 46], [330, 320, 44], [320, 390, 46], [304, 452, 44], [140, 470, 36], [260, 470, 36]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('');
  return `<path d="M84 220 C60 110 120 36 200 36 C280 36 340 110 316 220 L340 460 L60 460 Z" fill="${f}"/>${curls}
    ${strands(lighter(p.hair, .3), .4, ['M70 260 q-14 30 0 60 q14 30 0 60', 'M330 260 q14 30 0 60 q-14 30 0 60', 'M90 400 q-10 24 6 46', 'M310 400 q10 24 -6 46'], 5)}`;
}
function oceanFront(p, id) {
  const f = `url(#hr${id})`;
  return `<path d="M96 230 C86 116 140 56 206 56 C270 58 316 112 306 226 C300 190 290 160 272 140 C250 120 214 104 178 102 C150 112 128 132 114 160 C104 182 98 206 96 230 Z" fill="${f}"/>
    <path d="M178 102 C160 120 150 150 152 176 C138 150 140 122 158 104 Z" fill="${f}"/>
    ${hl('M150 76 C182 60 230 62 262 80', 8, .3)}
    ${strands(lighter(p.hair, .3), .35, ['M130 140 C140 116 162 100 186 96', 'M228 100 C258 110 282 134 294 166'], 4)}`;
}
function oceanFlower(p) {
  const petal = (a) => `<ellipse cx="300" cy="140" rx="11" ry="20" fill="#fff" transform="rotate(${a} 300 158) translate(0 -2)"/>`;
  return `<g>${[0, 72, 144, 216, 288].map(petal).join('')}<circle cx="300" cy="158" r="8" fill="#ffd34d"/><circle cx="300" cy="158" r="4" fill="#ff9a3d"/>
    ${[0, 72, 144, 216, 288].map((a) => `<path d="M300 150 L300 138" stroke="#ffb6cf" stroke-width="5" stroke-linecap="round" transform="rotate(${a} 300 158)"/>`).join('')}</g>`;
}
function oceanTop(p, id) {
  const w = p.shoulders;
  const zig = (y) => `<path d="M${200 - w + 20} ${y} ${Array.from({ length: 12 }, (_, i) => `l${(w * 2 - 40) / 12 / 2} ${i % 2 ? 0 : -10} l${(w * 2 - 40) / 12 / 2} ${i % 2 ? -10 : 10}`).join(' ')}" stroke="#fff3e0" stroke-width="4" fill="none" opacity=".85"/>`;
  return `<path d="${bodyPath(w)}" fill="${p.skin}"/>
    <path d="M${200 - w + 34} 500 C${200 - w + 40} 450 ${200 - w + 60} 424 150 418 Q200 440 250 418 C${200 + w - 60} 424 ${200 + w - 40} 450 ${200 + w - 34} 500 Z" fill="url(#sh${id})"/>
    ${zig(458)}${zig(482)}
    <path d="M150 418 C150 400 140 380 136 362 M250 418 C250 400 260 380 264 362" stroke="${darker(p.shirt, .1)}" stroke-width="12" stroke-linecap="round" fill="none"/>
    <path d="M166 360 Q200 400 234 360" stroke="#5a3a28" stroke-width="4" fill="none"/>
    <path d="M200 392 l-14 16 l14 18 l14 -18 z" fill="#39c2c9"/><path d="M196 400 l-6 8 l6 8" stroke="#fff" stroke-width="3" fill="none" opacity=".7"/>`;
}

// ---------------------------------------------------------------- 3. book lover (brown half-up hair, gold bow, yellow gown)
function bookBack(p, id) {
  return `<path d="M94 214 C70 120 120 46 200 46 C280 46 330 120 306 214 C318 270 330 330 316 392 C290 404 262 398 250 380 L250 320 L150 320 L150 380 C138 398 110 404 84 392 C70 330 82 270 94 214 Z" fill="url(#hr${id})"/>`;
}
function bookFront(p, id) {
  const f = `url(#hr${id})`;
  return `<path d="M98 230 C90 120 142 58 204 58 C266 60 312 116 304 230 C298 186 284 152 262 132 C236 112 196 106 164 118 C136 130 116 158 106 192 C102 206 99 218 98 230 Z" fill="${f}"/>
    <path d="M168 116 C150 132 146 156 154 176 C160 158 172 142 188 132 Z" fill="${f}"/>
    <path d="M190 116 C176 136 186 156 172 182 C168 190 176 194 182 186 C196 164 188 142 202 120 Z" fill="${f}"/>
    ${hl('M148 80 C180 64 228 64 262 84', 8, .3)}
    ${strands(lighter(p.hair, .28), .4, ['M124 160 C134 130 156 110 182 104', 'M232 108 C260 118 282 140 294 172'], 4)}`;
}
function bookBow() { // the bow tying her hair back peeks out on both sides
  return `<path d="M88 132 C60 112 54 150 72 164 C82 172 96 158 100 148 Z" fill="#ffc93d"/><path d="M312 132 C340 112 346 150 328 164 C318 172 304 158 300 148 Z" fill="#ffc93d"/>
    <path d="M74 140 q8 6 16 4 M326 140 q-8 6 -16 4" stroke="#e0a21a" stroke-width="3" fill="none" stroke-linecap="round"/>`;
}
function bookGown(p, id) {
  const deco = `${sparkle(150, 470, 9, '#fff8d6')}${sparkle(256, 462, 7, '#fff8d6')}${sparkle(204, 490, 6, '#fff8d6')}
    <path d="M150 480 Q200 452 250 480" stroke="${darker(p.shirt, .12)}" stroke-width="5" fill="none" opacity=".5"/>`;
  return offShoulder(p, id, { dress: p.shirt, trim: '#ffe9a6', sleeves: 'puff', deco });
}

// ---------------------------------------------------------------- shared hair shapes
// Long hair behind the head, down past the shoulders (len = how far down; wide = extra width).
function longBack(p, id, len = 432, wide = 0, gap = true) {
  const L = 90 - wide, R = 310 + wide;
  return `<path d="M${L} 214 C${L - 28} 120 116 40 200 40 C284 40 ${R + 28} 120 ${R} 214 C${R + 8} 282 ${R + 30} ${len - 86} ${R + 22} ${len} C${R - 10} ${len + 20} ${R - 48} ${len + 12} ${gap ? `244 ${len - 8} L244 330 L156 330 L156 ${len - 8} C${L + 66} ${len + 12} ${L + 10} ${len + 20}` : `${R - 60} ${len + 14} L${L + 60} ${len + 14} C${L + 40} ${len + 14} ${L + 10} ${len + 20}`} ${L - 22} ${len} C${L - 30} ${len - 86} ${L - 8} 282 ${L} 214 Z" fill="url(#hr${id})"/>`;
}
// Locks of long hair falling in front of the shoulders.
function frontLocks(p, id, len = 428) {
  const f = `url(#hr${id})`;
  return `<path d="M96 232 C84 300 96 ${len - 66} 78 ${len} C98 ${len + 12} 128 ${len + 4} 140 ${len - 14} C128 ${len - 64} 128 304 122 252 Z" fill="${f}"/>
    <path d="M304 232 C316 300 304 ${len - 66} 322 ${len} C302 ${len + 12} 272 ${len + 4} 260 ${len - 14} C272 ${len - 64} 272 304 278 252 Z" fill="${f}"/>
    ${strands(lighter(p.hair, .3), .45, [`M104 280 C100 330 104 370 96 ${len - 18}`, `M296 280 C300 330 296 370 304 ${len - 18}`], 5)}`;
}
// Centre parting framing the face.
function centrePart(p, id) {
  const f = `url(#hr${id})`;
  return `<path d="M200 62 C146 60 100 104 96 204 C95 232 97 252 100 266 C108 196 140 134 196 96 L200 90 L204 96 C260 134 292 196 300 266 C303 252 305 232 304 204 C300 104 254 60 200 62 Z" fill="${f}"/>
    <path d="M200 64 L200 92" stroke="${darker(p.hair, .4)}" stroke-width="4" stroke-linecap="round"/>
    ${hl('M178 74 C150 82 128 104 116 138')}${hl('M222 74 C250 82 272 104 284 138', 7, .2)}`;
}
// Side-swept fringe (from the ocean voyager), optionally mirrored.
function sweptFront(p, id) { return oceanFront(p, id); }
// A short cap of hair behind the head (for hair worn up).
function capBack(p, id) {
  return `<path d="M100 214 C76 130 120 54 200 52 C280 54 324 130 300 214 C304 240 300 262 290 276 L110 276 C100 262 96 240 100 214 Z" fill="url(#hr${id})"/>`;
}
// A bun on top of the head.
const bun = (id, x = 200, y = 56, r = 46) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#hr${id})"/>${hl(`M${x - r * .5} ${y - r * .5} q${r * .4} -${r * .3} ${r * .8} -${r * .05}`, 6, .3)}`;
// A braid of stacked ovals from (x, y) going down.
function braid(p, id, x, y, n, dx = 0, r0 = 30) {
  return Array.from({ length: n }, (_, i) => {
    const cx = x + i * dx, cy = y + i * 32, r = r0 - i * 1.8;
    return `<ellipse cx="${cx}" cy="${cy}" rx="${r}" ry="${r * .78}" fill="url(#hr${id})" transform="rotate(${-20 + (i % 2) * 40} ${cx} ${cy})"/>
      <path d="M${cx - r * .7} ${cy - 6} Q${cx} ${cy + 8} ${cx + r * .7} ${cy - 6}" stroke="${darker(p.hair, .35)}" stroke-width="4" fill="none" opacity=".5"/>`;
  }).join('');
}
// Big curly hair (curls all round).
function curlyBack(p, id, extra = 0) {
  const f = `url(#hr${id})`;
  const ring = [];
  for (let i = 0; i < 16; i++) {
    const a = Math.PI * (0.95 + i * 1.1 / 15), r = 128 + extra;
    ring.push([200 + Math.cos(a) * r * 1.08, 236 + Math.sin(a) * r * 1.12, 40 + (i % 3) * 5]);
  }
  ring.push(...ring.map(([x, y, r]) => [400 - x, y, r]));
  ring.push([86, 400, 48], [314, 400, 48], [100, 462, 44], [300, 462, 44]);
  return `<path d="M78 230 C60 104 124 40 200 40 C276 40 340 104 322 230 L340 470 L60 470 Z" fill="${f}"/>
    ${ring.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('')}
    ${strands(lighter(p.hair, .35), .45, ['M62 250 q-16 30 0 60 q16 30 0 60', 'M338 250 q16 30 0 60 q-16 30 0 60', 'M120 60 q24 -16 50 -8', 'M240 52 q26 -4 46 14'], 6)}`;
}
const tiara = (c = '#ffd34d', gem = '#ff6f9f') => `<path d="M156 112 L166 84 L182 102 L200 72 L218 102 L234 84 L244 112 Q200 100 156 112 Z" fill="${c}"/>
  <circle cx="200" cy="90" r="7" fill="${gem}"/><circle cx="166" cy="92" r="4" fill="#fff"/><circle cx="234" cy="92" r="4" fill="#fff"/>`;
const flowerAt = (x, y, s, petal, mid = '#ffd34d') => `<g>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="${x}" cy="${y - s * .9}" rx="${s * .55}" ry="${s}" fill="${petal}" transform="rotate(${a} ${x} ${y})"/>`).join('')}<circle cx="${x}" cy="${y}" r="${s * .45}" fill="${mid}"/></g>`;
// Plain dress body with a round neckline.
function plainTop(p, id, deco = '') {
  return `<path d="${bodyPath(p.shoulders)}" fill="url(#sh${id})"/>
    <path d="M${226 - p.shoulders} 446 C${246 - p.shoulders} 392 132 366 172 358" stroke="#fff" stroke-opacity=".2" stroke-width="12" fill="none" stroke-linecap="round"/>${deco}`;
}
const puffSleeve = (x, flip, c, stripe) => `<ellipse cx="${x}" cy="400" rx="46" ry="38" fill="${c}" transform="rotate(${flip * 26} ${x} 400)"/>
  ${stripe ? `<path d="M${x - 14} 372 Q${x - 6} 400 ${x - 12} 428 M${x + 12} 372 Q${x + 18} 400 ${x + 10} 428" transform="rotate(${flip * 26} ${x} 400)" stroke="${stripe}" stroke-width="9" fill="none" stroke-linecap="round"/>` : ''}`;

// ---------------------------------------------------------------- 4. snow sister (two auburn braids, freckles, cape)
const sisterBraids = (p, id) => `${braid(p, id, 106, 262, 6, -2, 26)}${braid(p, id, 294, 262, 6, 2, 26)}`;
const freckles = () => `<g fill="#c98a5e" opacity=".55">${[[120, 246], [134, 256], [114, 262], [280, 246], [266, 256], [286, 262]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5"/>`).join('')}</g>`;
function capeOutfit(p, id) {
  const w = p.shoulders;
  const dots = [[160, 430, '#ff7fa8'], [200, 446, '#ffd34d'], [240, 430, '#7fd0ff'], [180, 470, '#ffd34d'], [222, 470, '#ff7fa8']]
    .map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}"/><circle cx="${x}" cy="${y}" r="3" fill="#fff"/>`).join('');
  return `<path d="${bodyPath(w)}" fill="#c2367d"/>
    <path d="M${200 - w + 60} 500 C${200 - w + 70} 430 150 380 170 360 L230 360 C250 380 ${200 + w - 70} 430 ${200 + w - 60} 500 Z" fill="url(#sh${id})"/>
    ${dots}<path d="M150 362 Q200 344 250 362" stroke="#ffd34d" stroke-width="6" fill="none" stroke-linecap="round"/>
    <circle cx="150" cy="368" r="9" fill="#ffd34d"/><circle cx="250" cy="368" r="9" fill="#ffd34d"/>`;
}

// ---------------------------------------------------------------- 5. brave warrior (black bun, red wrap top)
function warriorFront(p, id) {
  const f = `url(#hr${id})`;
  return `${bun(id, 200, 50, 44)}<path d="M168 40 Q200 26 232 40" stroke="#e8433f" stroke-width="10" fill="none" stroke-linecap="round"/>
    ${flowerAt(240, 46, 14, '#ff8fb5')}
    <path d="M200 70 C146 68 102 110 98 204 C98 224 100 240 104 252 C112 190 146 136 200 104 C254 136 288 190 296 252 C300 240 302 224 302 204 C298 110 254 68 200 70 Z" fill="${f}"/>
    ${hl('M176 80 C150 88 128 110 118 140', 7, .25)}`;
}
function wrapTop(p, id) {
  const w = p.shoulders;
  return `<path d="${bodyPath(w)}" fill="url(#sh${id})"/>
    <path d="M152 346 L246 470" stroke="#f6efe2" stroke-width="20" stroke-linecap="round"/><path d="M152 346 L246 470" stroke="#3fae8a" stroke-width="7" stroke-linecap="round"/>
    <path d="M248 346 L190 420" stroke="#f6efe2" stroke-width="20" stroke-linecap="round"/><path d="M248 346 L190 420" stroke="#3fae8a" stroke-width="7" stroke-linecap="round"/>
    <rect x="${200 - w}" y="470" width="${w * 2}" height="30" fill="#3b5fc4"/>`;
}

// ---------------------------------------------------------------- 6. sleeping beauty (long golden waves, tiara, pink gown)
const goldenWaves = (p, id) => `${longBack(p, id, 444, 8)}${strands(lighter(p.hair, .35), .6, ['M82 260 q-12 30 4 60 q14 30 0 60', 'M318 260 q12 30 -4 60 q-14 30 0 60'], 6)}`;
const roseGown = (p, id) => offShoulder(p, id, { dress: p.shirt, trim: lighter(p.shirt, .45), sleeves: 'none', deco: `${sparkle(150, 472, 8)}${sparkle(254, 466, 7)}${sparkle(204, 490, 6)}` });

// ---------------------------------------------------------------- 7. midnight ball (blonde updo, black headband, pale blue gown)
function updoFront(p, id) {
  const f = `url(#hr${id})`;
  return `${bun(id, 200, 54, 40)}
    <path d="M98 220 C88 124 136 62 204 62 C268 64 312 118 304 220 C298 180 284 150 262 132 C236 120 200 116 170 122 C140 132 116 160 106 194 C102 204 100 212 98 220 Z" fill="${f}"/>
    <path d="M110 150 C150 78 250 78 292 150" stroke="#2c2a33" stroke-width="12" fill="none" stroke-linecap="round"/>
    ${hl('M146 96 C180 80 226 80 258 98', 7, .35)}`;
}
const choker = (c, gem) => () => `<rect x="168" y="314" width="64" height="12" rx="6" fill="${c}"/>${gem ? `<circle cx="200" cy="326" r="7" fill="${gem}"/>` : ''}`;
const ballGown = (p, id) => offShoulder(p, id, { dress: p.shirt, trim: '#ffffff', sleeves: 'puff', deco: `${sparkle(150, 474, 9)}${sparkle(256, 466, 8)}${sparkle(204, 490, 6)}${sparkle(120, 448, 5)}` });

// ---------------------------------------------------------------- 8. fairest (black bob, red bow, blue bodice)
function bobBack(p, id) {
  return `<path d="M88 214 C64 120 116 44 200 44 C284 44 336 120 312 214 C318 250 316 280 300 300 C280 312 256 306 248 290 L152 290 C144 306 120 312 100 300 C84 280 82 250 88 214 Z" fill="url(#hr${id})"/>`;
}
function bobFront(p, id) {
  const f = `url(#hr${id})`;
  return `<path d="M100 250 C88 140 132 66 200 64 C268 66 312 140 300 250 C296 210 286 176 268 152 C244 130 220 122 200 140 C180 122 156 130 132 152 C114 176 104 210 100 250 Z" fill="${f}"/>
    <path d="M110 140 C150 90 250 90 290 140" stroke="#e8433f" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M264 108 C292 80 318 96 304 120 C296 132 280 128 270 118 Z M264 108 C250 76 222 84 232 110 C238 124 254 120 264 112 Z" fill="#e8433f"/><circle cx="264" cy="112" r="9" fill="#c22d2d"/>
    ${hl('M150 86 C180 72 222 72 252 86', 7, .3)}`;
}
function bodiceCollar(p, id) {
  const w = p.shoulders;
  return `<path d="M128 340 C112 300 120 270 150 262 L170 330 Z M272 340 C288 300 280 270 250 262 L230 330 Z" fill="#ffffff"/>
    <path d="${bodyPath(w)}" fill="url(#sh${id})"/>
    ${puffSleeve(200 - w + 34, -1, '#4f7ce0', '#e8433f')}${puffSleeve(200 + w - 34, 1, '#4f7ce0', '#e8433f')}
    <path d="M168 352 L200 440 L232 352" fill="#ffd34d" opacity=".0"/>`;
}

// ---------------------------------------------------------------- 9. little mermaid (big red hair, purple shells)
function mermaidFront(p, id) {
  const f = `url(#hr${id})`;
  return `<path d="M96 236 C84 116 140 50 206 52 C272 54 318 112 306 230 C300 188 290 158 270 138 C248 118 214 110 184 116 C204 92 168 70 140 96 C116 120 100 170 96 236 Z" fill="${f}"/>
    <path d="M140 96 C150 60 196 50 214 76 C190 70 170 80 160 104 Z" fill="${lighter(p.hair, .2)}"/>
    ${hl('M156 74 C186 58 232 60 264 82', 8, .3)}`;
}
function shellTop(p, id) {
  const w = p.shoulders;
  const shell = (x) => `<path d="M${x - 40} 470 Q${x} 404 ${x + 40} 470 Q${x} 486 ${x - 40} 470 Z" fill="url(#sh${id})"/>
    <path d="M${x} 466 L${x} 428 M${x - 20} 468 L${x - 12} 436 M${x + 20} 468 L${x + 12} 436" stroke="${darker(p.shirt, .2)}" stroke-width="4" stroke-linecap="round"/>`;
  return `<path d="${bodyPath(w)}" fill="${p.skin}"/>
    <path d="M${226 - w} 446 C${246 - w} 410 132 386 168 380" stroke="#fff" stroke-opacity=".25" stroke-width="12" fill="none" stroke-linecap="round"/>
    <path d="M118 474 Q200 486 282 474" stroke="${p.shirt}" stroke-width="7" fill="none"/>${shell(156)}${shell(244)}`;
}

// ---------------------------------------------------------------- 10. highland archer (huge orange curls, teal dress)
const archerBack = (p, id) => curlyBack(p, id, 8);
function archerFront(p, id) {
  const f = `url(#hr${id})`;
  const curls = [[118, 140, 30], [150, 108, 32], [192, 96, 34], [236, 104, 32], [272, 132, 30], [102, 182, 24], [298, 178, 24]]
    .map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`).join('');
  return `${curls}${strands(lighter(p.hair, .35), .5, ['M140 104 q12 -12 26 -4', 'M196 88 q14 -8 26 2', 'M250 102 q12 2 20 16'], 5)}`;
}
const archerDress = (p, id) => plainTop(p, id, `<path d="M156 350 Q200 384 244 350" stroke="#e7c35a" stroke-width="8" fill="none" stroke-linecap="round"/>
  <path d="M${200 - p.shoulders + 30} 460 L${200 + p.shoulders - 30} 460" stroke="#e7c35a" stroke-width="5" opacity=".7"/>`);

// ---------------------------------------------------------------- 11. bayou dreamer (updo, lily crown, green gown)
function lilyFront(p, id) {
  const f = `url(#hr${id})`;
  return `${bun(id, 200, 52, 44)}
    <path d="M98 220 C88 124 136 62 204 62 C268 64 312 118 304 220 C298 176 280 144 252 128 C220 112 172 118 146 140 C124 158 108 186 98 220 Z" fill="${f}"/>
    <path d="M146 140 C176 112 230 108 262 126 C226 126 190 134 160 156 Z" fill="${lighter(p.hair, .2)}"/>
    ${[[150, 98], [200, 78], [250, 98]].map(([x, y]) => flowerAt(x, y, 12, '#e8f7d6', '#f2c94c')).join('')}
    <path d="M130 116 Q200 80 270 116" stroke="#7cc25a" stroke-width="6" fill="none" stroke-linecap="round"/>`;
}
function petalGown(p, id) {
  const leaves = [150, 186, 222, 258].map((x, i) => `<path d="M${x - 20} ${424 - (i % 2) * 4} Q${x} ${396} ${x + 20} ${424 - (i % 2) * 4} Q${x} ${436} ${x - 20} ${424 - (i % 2) * 4} Z" fill="${lighter(p.shirt, .25)}"/>`).join('');
  return offShoulder(p, id, { dress: p.shirt, trim: lighter(p.shirt, .4), sleeves: 'none', deco: `${leaves}${sparkle(160, 476, 7)}${sparkle(246, 470, 7)}` });
}

// ---------------------------------------------------------------- 12. tower girl (very long blonde hair with flowers, lilac dress)
function towerBack(p, id) {
  const flowers = [[86, 300], [320, 330], [96, 400], [306, 430], [70, 460], [330, 476]].map(([x, y], i) => flowerAt(x, y, 9, ['#ff8fb5', '#b79be6', '#ffffff'][i % 3])).join('');
  return `${longBack(p, id, 500, 20, false)}${flowers}`;
}
function towerTop(p, id) {
  const w = p.shoulders;
  return `<path d="${bodyPath(w)}" fill="url(#sh${id})"/>
    <path d="M170 360 L170 500 L230 500 L230 360 Z" fill="#f5a6c8"/>
    <path d="M176 380 L224 410 M224 380 L176 410 M176 420 L224 450 M224 420 L176 450 M176 460 L224 490 M224 460 L176 490" stroke="#fff4f8" stroke-width="4" stroke-linecap="round"/>
    ${puffSleeve(200 - w + 34, -1, '#f5a6c8', '#c98ae0')}${puffSleeve(200 + w - 34, 1, '#f5a6c8', '#c98ae0')}`;
}

// ---------------------------------------------------------------- 13. wind runner (long straight black hair, tan dress, beads)
function windTop(p, id) {
  const w = p.shoulders;
  const zig = Array.from({ length: 10 }, (_, i) => `l12 ${i % 2 ? -14 : 14}`).join(' ');
  return `<path d="${bodyPath(w)}" fill="${p.skin}"/>
    <path d="M${200 - w + 20} 500 C${200 - w + 30} 450 150 410 160 400 L270 340 C${200 + w - 10} 380 ${200 + w} 430 ${200 + w} 500 Z" fill="url(#sh${id})"/>
    <path d="M160 404 ${zig}" stroke="#8a5a32" stroke-width="5" fill="none" stroke-linejoin="round"/>`;
}
const beads = () => `<path d="M168 324 Q200 344 232 324" stroke="#6b4a2e" stroke-width="3" fill="none"/>
  ${[172, 186, 200, 214, 228].map((x, i) => `<circle cx="${x}" cy="${330 + (i === 2 ? 6 : i % 2 ? 4 : 0)}" r="6" fill="${i === 2 ? '#2fb8c0' : '#f6efe2'}"/>`).join('')}`;

const PEOPLE = {
  icequeen: {
    skin: '#fbe3d2', hair: '#ecd9a8', brow: '#c4a573', browW: 6, lip: '#e66f86', lashes: true, iris: '#3f7fc4',
    eye: { rx: 20, ry: 23 }, shoulders: 150,
    hairBack: iceBack, hairFront: iceFront, outfit: iceDress, idleMouth: 'closed', shirt: '#8fd3f4',
  },
  ocean: {
    skin: '#c98d62', hair: '#2a1b16', brow: '#2a1b16', browW: 8, lip: '#b85a5a', lashes: true, iris: '#4a2e22',
    eye: { rx: 20, ry: 23 }, shoulders: 150, kid: true,
    hairBack: oceanBack, hairFront: oceanFront, extra: oceanFlower, outfit: oceanTop, idleMouth: 'smile', shirt: '#e8503f',
  },
  booklover: {
    skin: '#fbe0cc', hair: '#7a4a2c', brow: '#5e3820', browW: 7, lip: '#e0707e', lashes: true, iris: '#6b4a2e',
    eye: { rx: 19, ry: 22 }, shoulders: 150, earrings: '#ffd34d',
    hairBack: bookBack, hairFront: bookFront, extra: bookBow, outfit: bookGown, idleMouth: 'closed', shirt: '#ffd35c',
  },
  snowsister: {
    skin: '#fbe3d2', hair: '#b4532e', brow: '#8a3c22', browW: 7, lip: '#e66f86', lashes: true, iris: '#3f7fc4',
    eye: { rx: 20, ry: 23 }, shoulders: 150,
    hairBack: capBack, hairFront: centrePart, hairOver: sisterBraids, extra: freckles, outfit: capeOutfit, idleMouth: 'smile', shirt: '#2c3e78',
  },
  warrior: {
    skin: '#f6d9bd', hair: '#1f1a22', brow: '#1f1a22', browW: 7, lip: '#d9505e', lashes: true, iris: '#3a2620',
    eye: { rx: 19, ry: 19 }, shoulders: 150,
    hairBack: capBack, hairFront: warriorFront, outfit: wrapTop, idleMouth: 'closed', shirt: '#e0524a',
  },
  sleepy: {
    skin: '#fce3d4', hair: '#f2c75c', brow: '#c9963c', browW: 6, lip: '#e66f86', lashes: true, iris: '#7a5ac8',
    eye: { rx: 19, ry: 22 }, shoulders: 150,
    hairBack: goldenWaves, hairFront: centrePart, hairOver: (p, id) => frontLocks(p, id, 440), extra: () => tiara(), outfit: roseGown, idleMouth: 'closed', shirt: '#ff9ec4',
  },
  midnight: {
    skin: '#fce3d4', hair: '#f4d27c', brow: '#c9a04c', browW: 6, lip: '#e66f86', lashes: true, iris: '#3f7fc4',
    eye: { rx: 19, ry: 22 }, shoulders: 150, earrings: '#ffffff',
    hairBack: capBack, hairFront: updoFront, hairOver: choker('#2c2a33'), outfit: ballGown, idleMouth: 'smile', shirt: '#a9d8f5',
  },
  fairest: {
    skin: '#fdeee6', hair: '#1c1820', brow: '#1c1820', browW: 7, lip: '#e23a52', lashes: true, iris: '#4a3434',
    eye: { rx: 20, ry: 22 }, shoulders: 150, kid: true,
    hairBack: bobBack, hairFront: bobFront, outfit: bodiceCollar, idleMouth: 'smile', shirt: '#2f55c4',
  },
  mermaid: {
    skin: '#fce3d4', hair: '#e8402f', brow: '#b8301f', browW: 6, lip: '#e66f86', lashes: true, iris: '#3f9ad0',
    eye: { rx: 21, ry: 24 }, shoulders: 150, kid: true,
    hairBack: (p, id) => longBack(p, id, 470, 16), hairFront: mermaidFront, hairOver: (p, id) => frontLocks(p, id, 470), outfit: shellTop, idleMouth: 'smile', shirt: '#9b6fe0',
  },
  archer: {
    skin: '#fce3d4', hair: '#e8562a', brow: '#b8401f', browW: 7, lip: '#e66f86', lashes: true, iris: '#3f7fc4',
    eye: { rx: 20, ry: 23 }, shoulders: 145, kid: true,
    hairBack: archerBack, hairFront: archerFront, extra: freckles, outfit: archerDress, idleMouth: 'smile', shirt: '#2d6e66',
  },
  bayou: {
    skin: '#8d5a3b', hair: '#1c1416', brow: '#1c1416', browW: 7, lip: '#b8505a', lashes: true, iris: '#3a2620',
    eye: { rx: 20, ry: 22 }, shoulders: 150, earrings: '#f2c94c',
    hairBack: capBack, hairFront: lilyFront, outfit: petalGown, idleMouth: 'smile', shirt: '#7cc25a',
  },
  tower: {
    skin: '#fce3d4', hair: '#f6d36a', brow: '#c9a04c', browW: 6, lip: '#ef7a8e', lashes: true, iris: '#3fae6a',
    eye: { rx: 22, ry: 25 }, shoulders: 145, kid: true,
    hairBack: towerBack, hairFront: sweptFront, outfit: towerTop, idleMouth: 'smile', shirt: '#b79be6',
  },
  wind: {
    skin: '#b97a4e', hair: '#17121a', brow: '#17121a', browW: 8, lip: '#a84a4a', lashes: true, iris: '#3a2620',
    eye: { rx: 19, ry: 21 }, shoulders: 150,
    hairBack: (p, id) => longBack(p, id, 480, 6), hairFront: centrePart, hairOver: (p, id) => `${frontLocks(p, id, 470)}${beads()}`, outfit: windTop, idleMouth: 'closed', shirt: '#c69a62',
  },
};

for (const name of Object.keys(PEOPLE)) for (const e of ['idle', 'happy', 'chew', 'love']) {
  const f = path.join(root, outDir, `${name}-${e}.svg`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, character(PEOPLE[name], name, e));
}
console.log('done');
