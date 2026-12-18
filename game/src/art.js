// Nine Lanterns — all art drawn in code: the night-river canvas, suit
// emblems, pip layouts and court figures as inline SVG. No image assets.
'use strict';

const SUITS = [
  { id: 'ember', name: 'Ember', color: '#d84a1e', soft: '#f6c9a8' },
  { id: 'tide', name: 'Tide', color: '#1e6fd8', soft: '#bcd8f6' },
  { id: 'grove', name: 'Grove', color: '#2e8b3a', soft: '#c2e6c4' },
  { id: 'star', name: 'Star', color: '#b8860b', soft: '#f6e3a8' },
];
const COURT_NAMES = { 10: 'Herald', 11: 'Keeper', 12: 'Sovereign' };

function suitIcon(suit, size) {
  const c = suit.color;
  const paths = {
    ember: `<path d="M50 4 C58 22 78 32 78 56 a28 28 0 1 1 -56 0 C22 38 34 30 38 16 c4 8 8 12 12 14 C48 20 48 12 50 4 Z" fill="${c}"/><path d="M50 44 c7 8 13 12 13 21 a13 13 0 1 1 -26 0 c0-9 6-13 13-21Z" fill="#ffb84d"/>`,
    tide: `<path d="M50 4 C62 26 80 44 80 64 a30 30 0 1 1 -60 0 C20 44 38 26 50 4Z" fill="${c}"/><path d="M34 66 a16 16 0 0 0 14 16" stroke="#d9ecff" stroke-width="6" fill="none" stroke-linecap="round"/>`,
    grove: `<path d="M84 14 C50 16 22 34 18 72 c-1 8 2 12 4 14 C26 60 44 38 72 26 C46 44 30 66 26 88 l8 2 C38 66 56 44 84 30 c4-6 4-12 0-16Z" fill="${c}"/>`,
    star: `<path d="M50 4 L61 38 L97 38 L68 59 L79 94 L50 72 L21 94 L32 59 L3 38 L39 38 Z" fill="${c}"/>`,
  };
  const s = size ? ` width="${size}" height="${size}"` : '';
  return `<svg viewBox="0 0 100 100"${s} aria-hidden="true">${paths[suit.id]}</svg>`;
}

// Pip layouts on a 3x5 grid, as [x%, y%] centres.
const PIPS = {
  1: [[50, 50]],
  2: [[50, 18], [50, 82]],
  3: [[50, 16], [50, 50], [50, 84]],
  4: [[28, 18], [72, 18], [28, 82], [72, 82]],
  5: [[28, 18], [72, 18], [50, 50], [28, 82], [72, 82]],
  6: [[28, 16], [72, 16], [28, 50], [72, 50], [28, 84], [72, 84]],
  7: [[28, 14], [72, 14], [50, 32], [28, 50], [72, 50], [28, 86], [72, 86]],
  8: [[28, 14], [72, 14], [28, 38], [72, 38], [28, 62], [72, 62], [28, 86], [72, 86]],
  9: [[28, 13], [72, 13], [28, 37], [72, 37], [50, 50], [28, 63], [72, 63], [28, 87], [72, 87]],
};

function courtArt(suit, rank) {
  const c = suit.color;
  const soft = suit.soft;
  // Robed figure: head, crown/hood by rank, robe in suit colour, emblem held.
  const crown = rank === 12
    ? `<path d="M32 26 L38 10 L47 22 L55 8 L63 22 L72 10 L76 26 Z" fill="#e8b64c" stroke="#9a7414" stroke-width="2"/>`
    : rank === 11
      ? `<path d="M30 30 a24 20 0 0 1 48 0 l-6 4 a18 14 0 0 0 -36 0 Z" fill="${c}"/>`
      : `<path d="M34 28 q20 -20 40 0 l-4 6 q-16 -12 -32 0 Z" fill="#e8b64c"/>`;
  const staff = rank === 10
    ? `<rect x="82" y="34" width="4" height="86" rx="2" fill="#8a5a2a"/><path d="M86 34 l22 8 -22 10Z" fill="${c}"/>`
    : rank === 11
      ? `<rect x="80" y="30" width="5" height="90" rx="2" fill="#8a5a2a"/><circle cx="82" cy="26" r="9" fill="none" stroke="#e8b64c" stroke-width="4"/>`
      : `<rect x="80" y="36" width="5" height="84" rx="2" fill="#8a5a2a"/><circle cx="82" cy="28" r="10" fill="#ffd97a" stroke="#9a7414" stroke-width="2"/>`;
  return `<svg viewBox="0 0 108 132" aria-hidden="true">
    <rect x="4" y="4" width="100" height="124" rx="9" fill="${soft}" opacity="0.55"/>
    <rect x="4" y="4" width="100" height="124" rx="9" fill="none" stroke="${c}" stroke-width="2" opacity="0.6"/>
    ${staff}
    <path d="M54 44 L78 122 L30 122 Z" fill="${c}"/>
    <path d="M54 44 L66 122 L42 122 Z" fill="#ffffff" opacity="0.18"/>
    <path d="M38 78 q16 10 32 0 l-3 12 q-13 8 -26 0Z" fill="#2a2438" opacity="0.28"/>
    <circle cx="54" cy="34" r="15" fill="#f0c8a0"/>
    ${crown}
    <circle cx="49" cy="34" r="1.8" fill="#2a2438"/><circle cx="59" cy="34" r="1.8" fill="#2a2438"/>
    <path d="M49 42 q5 3 10 0" stroke="#2a2438" stroke-width="1.8" fill="none" stroke-linecap="round"/>
    <g transform="translate(41,58) scale(0.26)">${suitIcon(suit).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>
  </svg>`;
}

function rankLabel(rank) { return rank <= 9 ? String(rank) : String(rank); }

function cardElement(card, trumpSuit) {
  const suit = SUITS[card.suit];
  const el = document.createElement('div');
  el.className = 'card';
  el.dataset.suit = String(card.suit);
  el.dataset.rank = String(card.rank);
  if (card.suit === trumpSuit) el.classList.add('trump');
  const isNinth = card.suit === trumpSuit && card.rank === 9;
  if (isNinth) el.classList.add('ninth');
  const corner = `<div class="corner" style="color:${suit.color}"><div class="rank">${rankLabel(card.rank)}</div>${suitIcon(suit)}</div>`;
  const cornerBr = `<div class="corner br" style="color:${suit.color}"><div class="rank">${rankLabel(card.rank)}</div>${suitIcon(suit)}</div>`;
  let centre;
  if (card.rank >= 10) {
    centre = `<div class="courtArt">${courtArt(suit, card.rank)}</div>
      <div class="courtName" style="color:${suit.color}">${COURT_NAMES[card.rank]}</div>`;
  } else if (card.rank === 1) {
    centre = `<div class="pips"><span style="position:absolute;left:50%;top:46%;transform:translate(-50%,-50%)">${suitIcon(suit, 58)}</span></div>
      <div class="suitWord" style="color:${suit.color}">${suit.name}</div>`;
  } else {
    const pips = PIPS[card.rank].map(([x, y]) =>
      `<span style="position:absolute;left:${x}%;top:${y}%;transform:translate(-50%,-50%)">${suitIcon(suit, 21)}</span>`).join('');
    centre = `<div class="pips">${pips}</div><div class="suitWord" style="color:${suit.color}">${suit.name}</div>`;
  }
  el.innerHTML = corner + centre + cornerBr
    + (card.suit === trumpSuit ? '<div class="trumpDot" title="trump"></div>' : '')
    + (isNinth ? '<div class="ninthTag">Ninth Lantern</div>' : '');
  el.title = `${card.rank >= 10 ? COURT_NAMES[card.rank] : card.rank} of ${suit.name}`
    + (card.suit === trumpSuit ? ' (trump)' : '') + (isNinth ? ' — win a trick with it to relight +3' : '');
  return el;
}

function backElement() {
  const el = document.createElement('div');
  el.className = 'card back';
  return el;
}

/* ---------------- night river background ---------------- */
function drawBackground(canvas, seed) {
  const g = canvas.getContext('2d');
  const W = 1280, H = 720;
  let s = (seed >>> 0) || 12345;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };

  const sky = g.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0a1430');
  sky.addColorStop(0.45, '#12244d');
  sky.addColorStop(0.72, '#1a3464');
  sky.addColorStop(1, '#0a1a38');
  g.fillStyle = sky;
  g.fillRect(0, 0, W, H);

  // stars
  for (let i = 0; i < 190; i++) {
    const x = rnd() * W, y = rnd() * 430, r = rnd() * 1.5 + 0.4;
    g.globalAlpha = 0.25 + rnd() * 0.75;
    g.fillStyle = '#eaf0ff';
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }
  g.globalAlpha = 1;

  // moon + halo
  const mx = 1092, my = 104;
  const halo = g.createRadialGradient(mx, my, 10, mx, my, 150);
  halo.addColorStop(0, 'rgba(255,240,200,0.5)');
  halo.addColorStop(1, 'rgba(255,240,200,0)');
  g.fillStyle = halo;
  g.fillRect(mx - 160, my - 160, 320, 320);
  g.fillStyle = '#f7ecc8';
  g.beginPath(); g.arc(mx, my, 42, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(210,190,150,0.5)';
  [[-14, -8, 8], [12, 14, 6], [16, -16, 5], [-4, 20, 4]].forEach(([dx, dy, r]) => {
    g.beginPath(); g.arc(mx + dx, my + dy, r, 0, Math.PI * 2); g.fill();
  });

  // far mountains
  g.fillStyle = '#16294f';
  g.beginPath();
  g.moveTo(0, 470);
  const peaks = [70, 150, 240, 330, 430, 540, 650, 760, 870, 980, 1080, 1190, 1280];
  peaks.forEach((x, i) => g.lineTo(x, 470 - 60 - rnd() * 130 - (i % 3) * 26));
  g.lineTo(W, 470); g.closePath(); g.fill();
  // near shore hills
  g.fillStyle = '#0d1d3d';
  g.beginPath();
  g.moveTo(0, 520);
  for (let x = 0; x <= W; x += 80) g.lineTo(x, 505 - rnd() * 46);
  g.lineTo(W, 540); g.lineTo(0, 540); g.closePath(); g.fill();
  // pine silhouettes
  g.fillStyle = '#081426';
  for (let i = 0; i < 46; i++) {
    const x = rnd() * W, y = 500 + rnd() * 34, h = 22 + rnd() * 30;
    g.beginPath();
    g.moveTo(x, y - h); g.lineTo(x - h * 0.26, y); g.lineTo(x + h * 0.26, y);
    g.closePath(); g.fill();
  }

  // river
  const river = g.createLinearGradient(0, 520, 0, H);
  river.addColorStop(0, '#14305e');
  river.addColorStop(1, '#081630');
  g.fillStyle = river;
  g.fillRect(0, 524, W, H - 524);
  // moon glitter path
  for (let i = 0; i < 90; i++) {
    const y = 532 + rnd() * 180;
    const spread = 26 + (y - 524) * 0.55;
    const x = mx + (rnd() - 0.5) * 2 * spread;
    g.globalAlpha = 0.12 + rnd() * 0.4;
    g.fillStyle = '#ffe9b8';
    g.fillRect(x, y, 8 + rnd() * 26, 2);
  }
  g.globalAlpha = 1;
  // gentle wave lines
  g.strokeStyle = 'rgba(140,180,240,0.16)';
  g.lineWidth = 1.6;
  for (let i = 0; i < 26; i++) {
    const y = 540 + rnd() * 168, x = rnd() * W, len = 40 + rnd() * 110;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + len / 2, y - 4, x + len, y);
    g.stroke();
  }

  // floating lanterns on the water + a few rising in the sky
  function lantern(x, y, r, glow) {
    const haloG = g.createRadialGradient(x, y, 1, x, y, r * 4.2);
    haloG.addColorStop(0, `rgba(255,190,90,${glow})`);
    haloG.addColorStop(1, 'rgba(255,190,90,0)');
    g.fillStyle = haloG;
    g.fillRect(x - r * 4.2, y - r * 4.2, r * 8.4, r * 8.4);
    const body = g.createRadialGradient(x, y - r * 0.2, 1, x, y, r * 1.25);
    body.addColorStop(0, '#fff3c4');
    body.addColorStop(0.6, '#ffb84d');
    body.addColorStop(1, '#c96a1e');
    g.fillStyle = body;
    g.beginPath();
    g.ellipse(x, y, r * 0.82, r, 0, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = 'rgba(140,80,20,0.55)';
    g.lineWidth = 1;
    for (const f of [-0.45, 0, 0.45]) {
      g.beginPath();
      g.ellipse(x, y, Math.abs(r * 0.82 * (1 - Math.abs(f))), r, 0, 0, Math.PI * 2);
      g.stroke();
    }
  }
  for (let i = 0; i < 17; i++) {
    const x = 40 + rnd() * (W - 80), y = 548 + rnd() * 150, r = 5 + rnd() * 8;
    lantern(x, y, r, 0.4);
    g.globalAlpha = 0.35;
    g.fillStyle = '#ffb84d';
    g.fillRect(x - r * 0.5, y + r + 3, r, 2.4);
    g.globalAlpha = 1;
  }
  for (let i = 0; i < 9; i++) {
    lantern(60 + rnd() * (W - 120), 60 + rnd() * 300, 4 + rnd() * 6, 0.32);
  }

  // ferry silhouette, left shore
  g.fillStyle = '#050d1e';
  g.beginPath();
  g.moveTo(96, 566); g.lineTo(268, 566); g.lineTo(240, 590); g.lineTo(122, 590);
  g.closePath(); g.fill();
  g.fillRect(176, 496, 5, 72); // mast
  g.beginPath(); // sail
  g.moveTo(181, 500); g.quadraticCurveTo(226, 530, 184, 562); g.closePath();
  g.fillStyle = 'rgba(232,220,192,0.85)'; g.fill();
  lantern(150, 540, 7, 0.55); // ferry lantern
  lantern(214, 548, 5.5, 0.5);

  // vignette
  const vig = g.createRadialGradient(W / 2, H / 2, 340, W / 2, H / 2, 820);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.5)');
  g.fillStyle = vig;
  g.fillRect(0, 0, W, H);
}
