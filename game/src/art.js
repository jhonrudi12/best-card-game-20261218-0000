// Procedural art: suit emblems, seeded card scenes and rival portraits,
// all inline SVG in the four court colours. No images, no network.
import { SUITS } from './cards.js';

const hash = (text) => [...text].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
function seeded(seed) { let s = seed || 1; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; }; }

export function suitEmblem(suit, size = 20) {
  const c = SUITS[suit].color;
  const paths = {
    ember: `<path d="M12 2 C15 7 19 9 19 14 a7 7 0 1 1 -14 0 C5 9 9 7 12 2Z" fill="${c}"/><path d="M12 9 c2 2.4 3.4 3.8 3.4 6 a3.4 3.4 0 1 1 -6.8 0 C8.6 12.8 10 11.4 12 9Z" fill="#ffe3b3"/>`,
    tide: `<path d="M12 2 C12 2 5 10.5 5 15 a7 7 0 0 0 14 0 C19 10.5 12 2 12 2Z" fill="${c}"/><path d="M8.5 15.5 a3.6 3.6 0 0 0 3 3.6" stroke="#eaf7ff" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    thorn: `<path d="M19 4 C11 4 5 10 5 19 C14 19 20 13 20 5 C20 4.4 19.6 4 19 4Z" fill="${c}"/><path d="M6 18 C9 13 13 9 18 6" stroke="#eaffef" stroke-width="1.8" fill="none" stroke-linecap="round"/>`,
    star: `<path d="M12 2 L14.2 9.8 L22 12 L14.2 14.2 L12 22 L9.8 14.2 L2 12 L9.8 9.8Z" fill="${c}"/><circle cx="12" cy="12" r="2.2" fill="#fff3ff"/>`,
  };
  return `<svg class="emblem" width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">${paths[suit]}</svg>`;
}

// A little court scene per card: sky, emblem motif repeated by rank, ground.
export function cardArt(card) {
  const suit = SUITS[card.suit];
  const rnd = seeded(hash(card.id));
  let motif = '';
  const count = 3 + (card.rank % 5);
  for (let i = 0; i < count; i++) {
    const x = 8 + rnd() * 84; const y = 10 + rnd() * 34; const r = 3 + rnd() * (card.rarity === 'legendary' ? 9 : 6);
    if (card.suit === 'ember') motif += `<path d="M${x} ${y - r} C${x + r * 0.7} ${y} ${x + r} ${y + r * 0.4} ${x} ${y + r} C${x - r} ${y + r * 0.4} ${x - r * 0.7} ${y} ${x} ${y - r}Z" fill="${suit.color}" opacity="${0.45 + rnd() * 0.5}"/>`;
    else if (card.suit === 'tide') motif += `<path d="M${x - r * 1.6} ${y} q${r * 0.8} ${-r} ${r * 1.6} 0 q${r * 0.8} ${r} ${r * 1.6} 0" stroke="${suit.color}" stroke-width="2.4" fill="none" stroke-linecap="round" opacity="${0.5 + rnd() * 0.5}"/>`;
    else if (card.suit === 'thorn') motif += `<path d="M${x} ${y + r} C${x - r} ${y} ${x - r * 0.4} ${y - r} ${x + r * 0.8} ${y - r * 1.2} C${x + r} ${y} ${x + r * 0.6} ${y + r * 0.7} ${x} ${y + r}Z" fill="${suit.color}" opacity="${0.4 + rnd() * 0.5}"/>`;
    else motif += `<path d="M${x} ${y - r} L${x + r * 0.28} ${y - r * 0.28} L${x + r} ${y} L${x + r * 0.28} ${y + r * 0.28} L${x} ${y + r} L${x - r * 0.28} ${y + r * 0.28} L${x - r} ${y} L${x - r * 0.28} ${y - r * 0.28}Z" fill="${suit.color}" opacity="${0.5 + rnd() * 0.5}"/>`;
  }
  const moon = `<circle cx="${18 + rnd() * 64}" cy="16" r="${card.rarity === 'legendary' ? 11 : 7}" fill="${suit.soft}" opacity="0.9"/>`;
  return `<svg class="card-art" viewBox="0 0 100 62" preserveAspectRatio="none" aria-hidden="true">
    <defs><linearGradient id="g-${card.id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${suit.deep}"/><stop offset="1" stop-color="#10131f"/>
    </linearGradient></defs>
    <rect width="100" height="62" fill="url(#g-${card.id})"/>${moon}${motif}
    <path d="M0 52 Q25 42 50 50 T100 48 L100 62 L0 62Z" fill="${suit.deep}" opacity="0.85"/>
    <path d="M0 56 Q30 48 55 54 T100 53 L100 62 L0 62Z" fill="#0b0e18" opacity="0.8"/>
  </svg>`;
}

// Geometric court portraits: hood, mask-face, emblem crown, seeded by name.
export function portrait(opponent, size = 84) {
  const suit = SUITS[opponent.suit];
  const rnd = seeded(hash(opponent.name));
  const skin = ['#f2c9a0', '#d99e6a', '#a96b42', '#7c4a2d', '#e8b48c'][Math.floor(rnd() * 5)];
  const hair = ['#2b2118', '#5a3a1e', '#c9c9d4', '#8c2f1b', '#274156'][Math.floor(rnd() * 5)];
  const brow = 34 + rnd() * 4;
  return `<svg class="portrait" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="p-${hash(opponent.name) % 997}" cx="0.5" cy="0.35" r="0.9">
      <stop offset="0" stop-color="${suit.deep}"/><stop offset="1" stop-color="#0d1019"/>
    </radialGradient></defs>
    <rect width="100" height="100" rx="14" fill="url(#p-${hash(opponent.name) % 997})"/>
    <circle cx="50" cy="42" r="30" fill="none" stroke="${suit.color}" stroke-width="1.6" opacity="0.55"/>
    <path d="M14 100 C18 76 34 68 50 68 C66 68 82 76 86 100Z" fill="${suit.deep}"/>
    <path d="M14 100 C18 76 34 68 50 68 C66 68 82 76 86 100Z" fill="none" stroke="${suit.color}" stroke-width="2"/>
    <ellipse cx="50" cy="44" rx="17" ry="20" fill="${skin}"/>
    <path d="M33 42 C32 24 42 16 50 16 C58 16 68 24 67 42 C63 30 57 27 50 27 C43 27 37 30 33 42Z" fill="${hair}"/>
    <path d="M39 ${brow} q4 -2.4 8 0 M53 ${brow} q4 -2.4 8 0" stroke="#241a12" stroke-width="2" fill="none" stroke-linecap="round"/>
    <circle cx="43" cy="44" r="2.1" fill="#1c1410"/><circle cx="57" cy="44" r="2.1" fill="#1c1410"/>
    <path d="M44 56 q6 3.4 12 0" stroke="#7a4632" stroke-width="2" fill="none" stroke-linecap="round"/>
    <g transform="translate(38,2) scale(1)">${suitEmblem(opponent.suit, 24).replace('<svg ', '<svg x="0" y="0" ')}</g>
    <circle cx="50" cy="82" r="5" fill="${suit.color}"/><circle cx="50" cy="82" r="2" fill="#fff8ea"/>
  </svg>`;
}

export function cardBack(suit = 'star') {
  const c = SUITS[suit];
  return `<div class="card-back" style="--suit:${c.color};--deep:${c.deep}">
    ${suitEmblem(suit, 34)}<span>FOURFOLD</span><span>COURT</span></div>`;
}
