// Shared drawing for the people pictures (style A: soft gradients, no outline).
// A person is a config object: skin, hair colours, eyes, outfit and hair functions; see
// make-family.mjs and make-princesses.mjs. character(p, name, expr) returns the SVG text.
export const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
export const toHex = (a) => '#' + a.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = hex(a), B = hex(b); return toHex(A.map((v, i) => v + (B[i] - v) * t)); };
export const lighter = (c, t = 0.3) => mix(c, '#ffffff', t);
export const darker = (c, t = 0.25) => mix(c, '#2a0f24', t);
export const INK = '#3a2230';
export const hl = (d, w = 9, o = .28) => `<path d="${d}" stroke="#fff" stroke-opacity="${o}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`;
export const strands = (c, o, list, w = 7) => list.map((d) => `<path d="${d}" stroke="${c}" stroke-opacity="${o}" stroke-width="${w}" fill="none" stroke-linecap="round"/>`).join('');

// ---------------------------------------------------------------- outfits
export const bodyPath = (w) => `M${200 - w} 500 C${200 - w} 394 ${200 - w + 84} 344 200 344 C${200 + w - 84} 344 ${200 + w} 394 ${200 + w} 500 Z`;
export function shading(p) {
  return `<path d="M${226 - p.shoulders} 446 C${246 - p.shoulders} 392 132 366 172 358" stroke="#fff" stroke-opacity=".2" stroke-width="12" fill="none" stroke-linecap="round"/>`;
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
    <ellipse cx="${x}" cy="${y + 2}" rx="${rx * (p.baby ? .84 : .74)}" ry="${ry * (p.baby ? .86 : .78)}" fill="${p.iris || '#4a3434'}"/><ellipse cx="${x}" cy="${y + 3}" rx="${rx * (p.baby ? .6 : .48)}" ry="${ry * (p.baby ? .64 : .53)}" fill="${INK}"/>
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

export function character(p, name, expr) {
  const id = `${name}${expr}`;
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
  ${p.extra ? p.extra(p, id) : ''}
  <g transform="translate(0 ${dy})">
  ${brows(expr, p)}
  ${eyes(expr, p)}
  ${glasses(p)}
  ${nose(p)}
  ${mouth(expr, p, id)}
  </g>
</svg>`;
}
