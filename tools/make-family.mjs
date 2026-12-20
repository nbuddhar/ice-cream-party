// Family characters v3 (style A: soft gradients, no outline), drawn from traits in the owner's
// reference photos (no photo data is used or stored).
// Run: node make-family-v3.mjs <project-dir> <outDir>   e.g. "drafts" or "assets/characters"
// Writes <outDir>/<id>-<idle|happy|chew|love>.svg for mom, dad, sister, brother.
import fs from 'node:fs';
import path from 'node:path';
const [root, outDir = 'drafts'] = process.argv.slice(2);

const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const toHex = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
const lighter = (c, t = 0.3) => mix(c, '#ffffff', t);
const darker = (c, t = 0.25) => mix(c, '#2a0f24', t);
const INK = '#3a2230';
const hl = (d, w = 9, o = .28) => `<path d="${d}" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
const strands = (c, o, list, w = 7) => list.map((d) => `<path d="${d}" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`).join('');

// ---------------------------------------------------------------- people
const PEOPLE = {
  dad: {
    skin: '#f8dcc2', hair: '#8f9198', hairLight: '#d8dae0', hairDark: '#4d4e56', brow: '#55565e', browW: 9,
    lip: '#d07a74', eye: { rx: 18, ry: 19 }, glasses: '#2c2d33', shoulders: 172,
    hairBack: () => '', hairFront: dadHair, outfit: dadPolo, idleMouth: 'closed',
    shirt: '#34353d', collar: '#4a4b55',
  },
  mom: {
    skin: '#f9dec6', hair: '#2e2326', brow: '#3a2b2c', browW: 7, lip: '#e0707e', lashes: true,
    eye: { rx: 19, ry: 21 }, earrings: '#fff3d6', shoulders: 160,
    hairBack: momHairBack, hairFront: momHairFront, hairOver: momHairLocks, outfit: momJersey, idleMouth: 'smile',
    shirt: '#2fa860',
  },
  sister: {
    skin: '#f9dbc2', hair: '#241b1e', brow: '#2f2426', browW: 7, lip: '#ea7484', lashes: true,
    eye: { rx: 21, ry: 24 }, shoulders: 140, kid: true,
    hairBack: sisterHairBack, hairFront: sisterHairFront, outfit: sisterDress, idleMouth: 'closed',
    shirt: '#ffb3c7',
  },
  brother: {
    skin: '#fbe0c9', hair: '#2a2124', brow: '#5a4648', browW: 5, lip: '#ec8090',
    eye: { rx: 21, ry: 23 }, shoulders: 118, kid: true, baby: true, faceDy: 14, head: { rx: 122, ry: 116 },
    hairBack: () => '', hairFront: brotherHair, outfit: brotherShirt, idleMouth: 'o',
    shirt: '#f6efe2',
  },
};

// ---------------------------------------------------------------- hair
function dadHair(p, id) {
  const f = `url(#hr${id})`;
  const mass = `M96 206 C86 140 106 86 150 66 C178 52 226 50 256 64 C296 82 318 132 306 206
    C302 182 292 164 278 154 C262 160 246 150 232 156 C214 164 196 150 178 158 C160 166 140 156 124 166 C110 174 102 188 96 206 Z`;
  return `<path d="M98 178 Q112 172 116 196 L114 232 Q100 222 98 200 Z" fill="${p.hair}"/>
    <path d="M302 178 Q288 172 284 196 L286 232 Q300 222 302 200 Z" fill="${p.hair}"/>
    <path d="${mass}" fill="${f}"/>
    ${strands(p.hairLight, .75, ['M140 92 Q176 70 214 72', 'M228 80 Q262 86 284 114', 'M128 128 Q150 110 180 112'], 6)}
    ${strands(p.hairDark, .45, ['M168 126 Q200 112 236 120', 'M246 128 Q266 132 282 148'], 6)}`;
}

// Mom: long dark hair, centre parting, falling past the shoulders
function momHairBack(p, id) {
  return `<path d="M90 214 C62 120 116 40 200 40 C284 40 338 120 310 214 C318 282 340 346 332 432 C300 452 262 444 244 424 L244 330 L156 330 L156 424 C138 444 100 452 68 432 C60 346 82 282 90 214 Z" fill="url(#hr${id})"/>`;
}
function momHairFront(p, id) {
  const f = `url(#hr${id})`;
  return `<path d="M200 62 C146 60 100 104 96 204 C95 232 97 252 100 266 C108 196 140 134 196 96 L200 90 L204 96 C260 134 292 196 300 266 C303 252 305 232 304 204 C300 104 254 60 200 62 Z" fill="${f}"/>
    <path d="M200 64 L200 92" stroke="${darker(p.hair, .4)}" stroke-width="4" stroke-linecap="round"/>
    ${hl('M178 74 C150 82 128 104 116 138')}${hl('M222 74 C250 82 272 104 284 138', 7, .2)}
    ${strands(lighter(p.hair, .25), .5, ['M160 100 C136 130 120 170 112 220', 'M240 100 C264 130 280 170 288 220'], 4)}`;
}
function momHairLocks(p, id) { // locks of hair in front of the shoulders
  const f = `url(#hr${id})`;
  return `<path d="M96 232 C84 300 96 362 78 428 C98 440 128 432 140 414 C128 364 128 304 122 252 Z" fill="${f}"/>
    <path d="M304 232 C316 300 304 362 322 428 C302 440 272 432 260 414 C272 364 272 304 278 252 Z" fill="${f}"/>
    ${strands(lighter(p.hair, .3), .45, ['M104 280 C100 330 104 370 96 410', 'M296 280 C300 330 296 370 304 410'], 5)}`;
}

// Sister: blunt bangs, half-up with two little bunches and white fluffy clips
function sisterHairBack(p, id) {
  return `<path d="M94 214 C70 120 120 50 200 50 C280 50 330 120 306 214 C316 262 320 304 306 336 L94 336 C80 304 84 262 94 214 Z" fill="url(#hr${id})"/>`;
}
function sisterHairFront(p, id) {
  const f = `url(#hr${id})`;
  const clip = (x, y) => `<g>${[[-10, -4], [0, -10], [10, -4], [-6, 6], [6, 6], [0, 0]].map(([dx, dy]) => `<circle cx="${x + dx}" cy="${y + dy}" r="9" fill="#fff"/>`).join('')}
    <circle cx="${x - 4}" cy="${y - 6}" r="3" fill="#e9edf5"/><circle cx="${x + 5}" cy="${y + 3}" r="3" fill="#e9edf5"/></g>`;
  const bunch = (x, rot) => `<ellipse cx="${x}" cy="58" rx="24" ry="30" fill="${f}" transform="rotate(${rot} ${x} 58)"/>`;
  return `${bunch(136, -28)}${bunch(264, 28)}
    <path d="M108 294 C96 260 92 226 96 200 C94 104 146 60 200 60 C254 60 306 104 304 200 C308 226 304 260 292 294 L278 288 C284 250 284 210 290 164
      L272 156 L250 163 L226 156 L202 163 L178 156 L154 163 L130 156 L110 164 C116 210 116 250 122 288 Z" fill="${f}"/>
    ${hl('M140 88 C164 74 198 70 228 76')}${strands(lighter(p.hair, .3), .35, ['M150 110 L146 150', 'M200 104 L200 152', 'M250 110 L254 150'], 4)}
    ${clip(150, 84)}${clip(250, 84)}`;
}

// Brother: a baby with spiky, tufty hair
function brotherHair(p, id) {
  const f = `url(#hr${id})`;
  return `<path d="M108 186 C102 112 148 70 200 70 C252 70 298 112 292 186 C286 166 276 156 262 150 C246 158 232 148 216 154 C200 160 186 148 170 154 C154 160 140 150 128 158 C118 164 110 174 108 186 Z" fill="${f}"/>
    <path d="M190 74 C182 52 196 36 216 38 C204 44 202 56 210 72 Z M222 76 C228 60 242 56 252 62 C240 64 234 72 234 82 Z" fill="${f}"/>
    ${hl('M150 92 Q178 78 210 78', 6, .25)}`;
}

// ---------------------------------------------------------------- outfits
const bodyPath = (w) => `M${200 - w} 500 C${200 - w} 394 ${200 - w + 84} 344 200 344 C${200 + w - 84} 344 ${200 + w} 394 ${200 + w} 500 Z`;
function shading(p) {
  return `<path d="M${226 - p.shoulders} 446 C${246 - p.shoulders} 392 132 366 172 358" stroke="#fff" stroke-opacity=".2" stroke-width="12" fill="none" stroke-linecap="round"/>`;
}
function dadPolo(p, id) {
  return `<path d="${bodyPath(p.shoulders)}" fill="url(#sh${id})"/>${shading(p)}
    <path d="M146 346 L176 394 L200 362 L224 394 L254 346 L228 340 L200 372 L172 340 Z" fill="${p.collar}"/>
    <path d="M200 372 V450" stroke="${darker(p.shirt, .4)}" stroke-width="4"/>
    <circle cx="210" cy="400" r="5.5" fill="${p.collar}"/><circle cx="210" cy="426" r="5.5" fill="${p.collar}"/>`;
}
function momJersey(p, id) {
  const w = p.shoulders;
  return `<clipPath id="bd${id}"><path d="${bodyPath(w)}"/></clipPath>
    <path d="${bodyPath(w)}" fill="url(#sh${id})"/>
    <g clip-path="url(#bd${id})" stroke="#fff" stroke-width="9" fill="none" opacity=".9">
      <path d="M${210 - w} 470 C${220 - w} 420 ${250 - w} 384 130 370"/><path d="M${226 - w} 482 C${236 - w} 432 ${262 - w} 398 140 384"/>
      <path d="M${190 + w} 470 C${180 + w} 420 ${150 + w} 384 270 370"/><path d="M${174 + w} 482 C${164 + w} 432 ${138 + w} 398 260 384"/></g>
    ${shading(p)}
    <path d="M160 344 L200 398 L240 344" fill="${darker(p.shirt, .15)}" stroke="#fff" stroke-width="6" stroke-linejoin="round"/>
    <path d="M168 346 L200 388 L232 346 Z" fill="${p.skin}"/>`;
}
function sisterDress(p, id) {
  const w = p.shoulders;
  const confetti = [[150, 420, '#ff8a3d'], [250, 430, '#5bb8ff'], [196, 466, '#b07cff'], [118, 470, '#3cc98a'], [282, 474, '#ff5d8f'], [230, 400, '#ffc93d']]
    .map(([x, y, c], i) => i % 2 ? `<path d="M${x - 12} ${y} q6 -10 12 0 t12 0" stroke="${c}" stroke-width="5" fill="none" stroke-linecap="round"/>` : `<path d="M${x} ${y - 9} l3 6 l7 1 l-5 5 l1 7 l-6 -3 l-6 3 l1 -7 l-5 -5 l7 -1 z" fill="${c}"/>`).join('');
  const sleeve = (x, flip) => `<ellipse cx="${x}" cy="398" rx="44" ry="36" fill="${lighter(p.shirt, .12)}" transform="rotate(${flip * 28} ${x} 398)"/>
    <path d="M${x - 30} 422 q10 8 20 0 q10 8 20 0 q10 8 20 0" transform="rotate(${flip * 28} ${x} 398)" stroke="${darker(p.shirt, .18)}" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return `<path d="${bodyPath(w)}" fill="url(#sh${id})"/>
    ${sleeve(200 - w + 38, -1)}${sleeve(200 + w - 38, 1)}
    ${confetti}
    <path d="M154 348 Q200 396 246 348" fill="none" stroke="${darker(p.shirt, .12)}" stroke-width="6" stroke-linecap="round"/>`;
}
function brotherShirt(p, id) {
  const w = p.shoulders;
  const star = (x, y, s, c) => `<path d="M${x} ${y - s} l${s * .3} ${s * .62} l${s * .68} ${s * .1} l-${s * .5} ${s * .48} l${s * .12} ${s * .68} l-${s * .6} -${s * .32} l-${s * .6} ${s * .32} l${s * .12} -${s * .68} l-${s * .5} -${s * .48} l${s * .68} -${s * .1} z" fill="${c}"/>`;
  return `<path d="${bodyPath(w)}" fill="url(#sh${id})"/>
    ${star(130, 440, 16, '#8f7fe0')}${star(262, 420, 14, '#5b8de8')}${star(220, 476, 12, '#b08cf0')}${star(160, 488, 10, '#5b8de8')}${star(292, 470, 11, '#8f7fe0')}
    <path d="M152 348 L180 384 L200 360 L220 384 L248 348 L226 342 L200 366 L174 342 Z" fill="#b9a691"/>
    <circle cx="200" cy="402" r="5" fill="#b9a691"/><circle cx="200" cy="428" r="5" fill="#b9a691"/>`;
}

// ---------------------------------------------------------------- face
function defs(p, id) {
  const sk = p.skin, hr = p.hair, sh = p.shirt;
  return `<defs>
    <radialGradient id="sk${id}" cx=".45" cy=".32" r=".78"><stop offset="0" stop-color="${lighter(sk, .35)}"/><stop offset=".6" stop-color="${sk}"/><stop offset="1" stop-color="${darker(sk, .1)}"/></radialGradient>
    <linearGradient id="hr${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(hr, .3)}"/><stop offset=".55" stop-color="${hr}"/><stop offset="1" stop-color="${darker(hr, .25)}"/></linearGradient>
    <linearGradient id="sh${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${lighter(sh, .2)}"/><stop offset="1" stop-color="${darker(sh, .18)}"/></linearGradient>
    <radialGradient id="ch${id}" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#ff6f95" stop-opacity="${p.kid ? .9 : .75}"/><stop offset="1" stop-color="#ff6f95" stop-opacity="0"/></radialGradient>
    <clipPath id="hd${id}"><ellipse cx="200" cy="214" rx="114" ry="112"/></clipPath>
  </defs>`;
}

function eyes(expr, p) {
  const y = 212, { rx, ry } = p.eye;
  const lash = (x, dir) => p.lashes ? `<path d="M${x + dir * (rx - 2)} ${y - ry * .5} l${dir * 9} -8 M${x + dir * rx} ${y - ry * .05} l${dir * 10} -3" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>` : '';
  if (expr === 'happy' || expr === 'chew') {
    const h = expr === 'chew' ? 10 : 22;
    const arc = (x, dir) => `<path d="M${x - 18} ${y + 5} Q${x} ${y - h} ${x + 18} ${y + 5}" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>${lash(x, dir)}`;
    return arc(152, -1) + arc(248, 1);
  }
  if (expr === 'love') {
    const heart = (x) => `<path d="M${x} ${y + 20} C${x - 34} ${y - 4} ${x - 24} ${y - 30} ${x} ${y - 12} C${x + 24} ${y - 30} ${x + 34} ${y - 4} ${x} ${y + 20} Z" fill="#ff3f73"/>
      <path d="M${x - 12} ${y - 10} q-7 7 -4 14" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".75"/>`;
    return heart(152) + heart(248);
  }
  const eye = (x, dir) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="#fff"/>
    <ellipse cx="${x}" cy="${y + 2}" rx="${rx * (p.baby ? .84 : .74)}" ry="${ry * (p.baby ? .86 : .78)}" fill="#4a3434"/><ellipse cx="${x}" cy="${y + 3}" rx="${rx * (p.baby ? .6 : .48)}" ry="${ry * (p.baby ? .64 : .53)}" fill="${INK}"/>
    <circle cx="${x - rx * .28}" cy="${y - ry * .22}" r="${rx * .28}" fill="#fff"/><circle cx="${x + rx * .3}" cy="${y + ry * .4}" r="${rx * .14}" fill="#fff" opacity=".9"/>
    <path d="M${x - rx - 2} ${y - ry * .3} Q${x} ${y - ry - 6} ${x + rx + 2} ${y - ry * .3}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round" opacity=".8"/>${lash(x, dir)}`;
  return eye(152, -1) + eye(248, 1);
}

function brows(expr, p) {
  const up = expr === 'happy' || expr === 'love' ? -7 : 0;
  const y = (p.kid ? 166 : 172) + up;
  return `<g fill="none" stroke="${p.brow}" stroke-width="${p.browW}" stroke-linecap="round"><path d="M128 ${y + 6} Q150 ${y - 6} 176 ${y + 2}"/><path d="M224 ${y + 2} Q250 ${y - 6} 272 ${y + 6}"/></g>`;
}

function glasses(p) {
  if (!p.glasses) return '';
  const c = p.glasses;
  return `<g fill="#fff" fill-opacity=".12" stroke="${c}" stroke-width="6"><rect x="110" y="188" width="84" height="48" rx="15"/><rect x="206" y="188" width="84" height="48" rx="15"/></g>
    <path d="M194 206 Q200 200 206 206" stroke="${c}" stroke-width="6" fill="none"/>
    <path d="M110 202 L96 196 M290 202 L304 196" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
    <path d="M122 198 q8 -6 20 -6" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/>
    <path d="M218 198 q8 -6 20 -6" stroke="#fff" stroke-width="5" stroke-linecap="round" fill="none" opacity=".7"/>`;
}

function nose(p) {
  const s = p.baby ? .6 : p.kid ? .75 : 1;
  return `<g transform="translate(200 246) scale(${s}) translate(-200 -246)"><path d="M188 250 Q200 262 212 250" fill="none" stroke="${darker(p.skin, .35)}" stroke-width="6" stroke-linecap="round" opacity=".65"/>
    <ellipse cx="200" cy="243" rx="13" ry="9" fill="${darker(p.skin, .12)}" opacity=".35"/><ellipse cx="196" cy="238" rx="5" ry="3.5" fill="#fff" opacity=".45"/></g>`;
}

function openSmile(p, id, w, bottom, tongue = true) {
  const d = `M${200 - w} 272 Q200 ${bottom} ${200 + w} 272 Q200 286 ${200 - w} 272 Z`;
  return `<clipPath id="mo${id}"><path d="${d}"/></clipPath>
    <path d="${d}" fill="#5a1f33"/>
    <g clip-path="url(#mo${id})"><rect x="${200 - w}" y="266" width="${w * 2}" height="${p.baby ? 0 : 20}" fill="#fff"/>${tongue ? `<ellipse cx="200" cy="${bottom - 10}" rx="${w * 0.6}" ry="22" fill="#ff7f9e"/>` : ''}</g>
    <path d="M${200 - w} 272 Q200 ${bottom} ${200 + w} 272" fill="none" stroke="${p.lip}" stroke-width="7" stroke-linecap="round"/>
    <path d="M${200 - w - 4} 268 l-8 -6 M${200 + w + 4} 268 l8 -6" stroke="${darker(p.skin, .35)}" stroke-width="5" stroke-linecap="round" opacity=".55"/>`;
}

function mouth(expr, p, id) {
  if (expr === 'happy') return p.baby ? openSmile(p, id, 34, 314) : openSmile(p, id, p.kid ? 44 : 50, p.kid ? 326 : 334);
  if (expr === 'love') return openSmile(p, id, p.baby ? 30 : 40, p.baby ? 306 : 318);
  if (expr === 'chew') return `<path d="M172 280 Q186 294 200 282 Q214 270 228 282" fill="none" stroke="${p.lip}" stroke-width="11" stroke-linecap="round"/>`;
  if (p.idleMouth === 'smile') return openSmile(p, id, 38, 306, false);
  if (p.idleMouth === 'o') return `<ellipse cx="200" cy="282" rx="13" ry="11" fill="#5a1f33"/><ellipse cx="200" cy="287" rx="8" ry="5" fill="#ff7f9e"/>
    <ellipse cx="200" cy="282" rx="13" ry="11" fill="none" stroke="${p.lip}" stroke-width="5"/>`;
  return `<path d="M166 272 Q200 304 234 272" fill="none" stroke="${p.lip}" stroke-width="8" stroke-linecap="round"/>
    <path d="M160 268 l-8 -5 M240 268 l8 -5" stroke="${darker(p.skin, .35)}" stroke-width="5" stroke-linecap="round" opacity=".5"/>`;
}

function character(name, expr) {
  const p = PEOPLE[name], id = `${name}${expr}`;
  const cheek = (expr === 'chew' ? 28 : 22) + (p.kid ? 4 : 0);
  const neckH = p.baby ? 56 : p.kid ? 70 : 78;
  const hrx = p.head ? p.head.rx : 114, hry = p.head ? p.head.ry : 112, earX = 200 - hrx + 4;
  const dy = p.faceDy || 0;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 500">
  ${defs(p, id)}
  ${p.hairBack(p, id)}
  ${p.outfit(p, id)}
  <rect x="${p.kid ? 170 : 164}" y="286" width="${p.kid ? 60 : 72}" height="${neckH}" rx="26" fill="${p.skin}"/>
  <ellipse cx="200" cy="330" rx="${p.kid ? 28 : 34}" ry="20" fill="#000" opacity=".13"/>
  ${p.hairOver ? p.hairOver(p, id) : ''}
  <ellipse cx="${earX}" cy="${232 + dy}" rx="22" ry="${p.baby ? 26 : 30}" fill="${p.skin}"/><ellipse cx="${earX}" cy="${234 + dy}" rx="10" ry="14" fill="${darker(p.skin, .14)}" opacity=".5"/>
  <ellipse cx="${400 - earX}" cy="${232 + dy}" rx="22" ry="${p.baby ? 26 : 30}" fill="${p.skin}"/><ellipse cx="${400 - earX}" cy="${234 + dy}" rx="10" ry="14" fill="${darker(p.skin, .14)}" opacity=".5"/>
  ${p.earrings ? `<circle cx="90" cy="262" r="7" fill="${p.earrings}"/><circle cx="88" cy="260" r="2.5" fill="#fff"/><circle cx="310" cy="262" r="7" fill="${p.earrings}"/><circle cx="308" cy="260" r="2.5" fill="#fff"/>` : ''}
  <ellipse cx="200" cy="214" rx="${hrx}" ry="${hry}" fill="url(#sk${id})"/>
  <circle cx="${p.baby ? 118 : 124}" cy="${258 + dy}" r="${cheek + (p.baby ? 6 : 0)}" fill="url(#ch${id})"/><circle cx="${p.baby ? 282 : 276}" cy="${258 + dy}" r="${cheek + (p.baby ? 6 : 0)}" fill="url(#ch${id})"/>
  ${p.hairFront(p, id)}
  <g transform="translate(0 ${dy})">
  ${brows(expr, p)}
  ${eyes(expr, p)}
  ${glasses(p)}
  ${nose(p)}
  ${mouth(expr, p, id)}
  </g>
</svg>`;
}

for (const name of Object.keys(PEOPLE)) for (const e of ['idle', 'happy', 'chew', 'love']) {
  const f = path.join(root, outDir, `${name}-${e}.svg`);
  fs.mkdirSync(path.dirname(f), { recursive: true });
  fs.writeFileSync(f, character(name, e));
}
console.log('done');
