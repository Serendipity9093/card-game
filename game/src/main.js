// Nine Lanterns — a trick-taking card duel against the Ferryman.
// Bid exactly how many tricks you will take; exact bids burn the other
// side's light, misses burn yours. Stake ×2/×3 multiplies all round
// damage. The 9 of trump is the Ninth Lantern: win a trick with it to
// relight +3. First to put out the other's 36 light crosses the river.
'use strict';

const $ = (id) => document.getElementById(id);
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
const FAST = params.get('fast') === '1';
const AI_DELAY = FAST ? 45 : 720;
const RESOLVE_DELAY = FAST ? 70 : 1180;

let rngState = (parseInt(params.get('seed') || '0', 10) >>> 0) || (Date.now() % 2147483647);
function rng() {
  rngState = (rngState * 1664525 + 1013904223) >>> 0;
  return rngState / 4294967296;
}
function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const G = {
  phase: 'title', // title | bid | play | roundEnd | end
  difficulty: 'standard',
  hp: { you: 36, opp: 36 },
  round: 0, handSize: 5, trump: 0, trumpOffset: 0,
  hands: { you: [], opp: [] },
  bids: { you: null, opp: null },
  won: { you: 0, opp: 0 },
  stake: 1,
  leader: 'you', turn: 'you',
  trick: { you: null, opp: null },
  sel: 0, busy: false, dealAnim: false,
  lastTrick: '',
  stats: { exact: 0, tricks: 0, ninth: 0, bestStake: 1 },
};
let timers = [];
function later(fn, ms) {
  if (SHOT) return;
  timers.push(setTimeout(fn, ms));
}
function clearTimers() { timers.forEach(clearTimeout); timers = []; }

function cardName(c) {
  return `${c.rank >= 10 ? COURT_NAMES[c.rank] : c.rank} of ${SUITS[c.suit].name}`;
}
function isNinth(c) { return c.suit === G.trump && c.rank === 9; }
function sortHand(hand) {
  hand.sort((a, b) => (a.suit - b.suit) || (b.rank - a.rank));
}
function legalIndices(who) {
  const hand = G.hands[who];
  const led = who === 'you' ? G.trick.opp : G.trick.you;
  if (!led) return hand.map((_, i) => i);
  const follow = hand.map((c, i) => (c.suit === led.suit ? i : -1)).filter((i) => i >= 0);
  return follow.length ? follow : hand.map((_, i) => i);
}
function trickWinner() {
  const led = G.leader;
  const other = led === 'you' ? 'opp' : 'you';
  const a = G.trick[led], b = G.trick[other];
  if (!a || !b) return null;
  if (b.suit === G.trump && a.suit !== G.trump) return other;
  if (b.suit === a.suit && b.rank > a.rank) return other;
  return led;
}

/* ---------------- match / round flow ---------------- */
function startMatch(difficulty) {
  clearTimers();
  G.difficulty = difficulty || G.difficulty;
  G.hp = { you: 36, opp: 36 };
  G.round = 0;
  G.trumpOffset = Math.floor(rng() * 4);
  G.stats = { exact: 0, tricks: 0, ninth: 0, bestStake: 1 };
  $('titleScreen').classList.add('hidden');
  $('endOverlay').classList.add('hidden');
  $('roundOverlay').classList.add('hidden');
  Sound.unlock();
  startRound();
}

function startRound() {
  clearTimers();
  G.round += 1;
  G.handSize = Math.min(4 + G.round, 9);
  G.trump = (G.trumpOffset + G.round - 1) % 4;
  G.stake = 1;
  G.won = { you: 0, opp: 0 };
  G.bids = { you: null, opp: null };
  G.trick = { you: null, opp: null };
  G.busy = false;
  G.lastTrick = '';
  const deck = [];
  for (let s = 0; s < 4; s++) for (let r = 1; r <= 12; r++) deck.push({ suit: s, rank: r });
  shuffle(deck);
  G.hands = { you: [], opp: [] };
  for (let i = 0; i < G.handSize; i++) {
    G.hands.you.push(deck.pop());
    G.hands.opp.push(deck.pop());
  }
  sortHand(G.hands.you);
  sortHand(G.hands.opp);
  G.bids.opp = aiBid(G.hands.opp);
  G.phase = 'bid';
  G.sel = 0;
  G.dealAnim = true;
  buildBidButtons();
  setStake(1);
  $('bidPanel').classList.remove('hidden');
  $('roundOverlay').classList.add('hidden');
  banner(`Round ${G.round} — ${SUITS[G.trump].name} is trump`);
  Sound.deal();
  render();
  G.dealAnim = false;
}

function buildBidButtons() {
  const wrap = $('bidBtns');
  wrap.innerHTML = '';
  for (let n = 0; n <= G.handSize; n++) {
    const b = document.createElement('button');
    b.className = 'bidBtn';
    b.dataset.bid = String(n);
    const tag = n === 0 ? 'none' : n === G.handSize ? 'all of them' : 'tricks';
    b.innerHTML = `${n}<small>${tag}</small>`;
    b.addEventListener('click', () => playerBid(n));
    wrap.appendChild(b);
  }
}

function setStake(n) {
  G.stake = n;
  document.querySelectorAll('.stakeBtn').forEach((b) =>
    b.classList.toggle('sel', Number(b.dataset.stake) === n));
  $('stakeNote').textContent = n === 1 ? 'damage ×1, both ways'
    : n === 2 ? 'all round damage ×2' : 'all round damage ×3 — reckless!';
}

function playerBid(n) {
  if (G.phase !== 'bid' || n < 0 || n > G.handSize) return false;
  G.bids.you = n;
  G.stats.bestStake = Math.max(G.stats.bestStake, G.stake);
  $('bidPanel').classList.add('hidden');
  G.phase = 'play';
  G.leader = G.round % 2 === 1 ? 'you' : 'opp';
  G.turn = G.leader;
  Sound.bid();
  if (G.stake > 1) banner(`Stake ×${G.stake} — the river watches`);
  render();
  if (G.turn === 'opp') later(aiPlay, AI_DELAY);
  return true;
}

function playCard(who, idx) {
  if (G.phase !== 'play' || G.turn !== who || G.busy) return false;
  const hand = G.hands[who];
  if (idx < 0 || idx >= hand.length) return false;
  if (!legalIndices(who).includes(idx)) {
    if (who === 'you') {
      const led = G.trick.opp;
      toast(`You must follow ${SUITS[led.suit].name} — you still hold it.`);
      Sound.illegal();
      const el = $('youHand').children[idx];
      if (el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
    }
    return false;
  }
  const [card] = hand.splice(idx, 1);
  G.trick[who] = card;
  Sound.flip();
  if (who === 'you') G.sel = Math.max(0, Math.min(G.sel, G.hands.you.length - 1));
  render();
  const other = who === 'you' ? 'opp' : 'you';
  if (!G.trick[other]) {
    G.turn = other;
    render();
    if (other === 'opp') later(aiPlay, AI_DELAY);
  } else {
    G.busy = true;
    render();
    later(resolveTrick, RESOLVE_DELAY);
  }
  return true;
}

function resolveTrick() {
  const winner = trickWinner();
  const winCard = G.trick[winner];
  G.won[winner] += 1;
  if (winner === 'you') G.stats.tricks += 1;
  let note = '';
  if (isNinth(winCard)) {
    const before = G.hp[winner];
    G.hp[winner] = Math.min(36, G.hp[winner] + 3);
    if (winner === 'you') G.stats.ninth += 1;
    note = ` The Ninth Lantern relights ${winner === 'you' ? 'you' : 'him'} +${G.hp[winner] - before}.`;
    Sound.lantern();
    floater(winner, `+${G.hp[winner] - before} light`, '#7ee2a0');
  }
  G.lastTrick = `${winner === 'you' ? 'You took' : 'Ferryman took'} the trick with ${cardName(winCard)}.${note}`;
  if (winner === 'you') Sound.trickWin(); else Sound.trickLose();
  $(winner === 'you' ? 'slotYou' : 'slotOpp').classList.add('winner');
  render(true);
  later(() => {
    G.trick = { you: null, opp: null };
    G.busy = false;
    $('slotYou').classList.remove('winner');
    $('slotOpp').classList.remove('winner');
    if (G.hands.you.length === 0 && G.hands.opp.length === 0) {
      endRound();
      return;
    }
    G.leader = winner;
    G.turn = winner;
    render();
    if (winner === 'opp') later(aiPlay, AI_DELAY);
  }, FAST ? 60 : 620);
}

function roundDamage(bid, won) {
  // Returns damage dealt TO the opponent of the bidder (negative = self).
  if (won === bid) return 4 + 2 * bid;
  return -(3 + 2 * Math.abs(won - bid));
}

function endRound() {
  G.phase = 'roundEnd';
  const youDmg = roundDamage(G.bids.you, G.won.you) * G.stake;
  const oppDmg = roundDamage(G.bids.opp, G.won.opp) * G.stake;
  if (youDmg > 0) { G.hp.opp -= youDmg; G.stats.exact += 1; } else G.hp.you += youDmg;
  if (oppDmg > 0) G.hp.you -= oppDmg; else G.hp.opp += oppDmg;
  const youExact = G.won.you === G.bids.you;
  const oppExact = G.won.opp === G.bids.opp;
  if (youExact && !oppExact) Sound.roundGood();
  else if (!youExact && oppExact) Sound.roundBad();
  if (youDmg !== 0) floater(youDmg > 0 ? 'opp' : 'you', `${youDmg > 0 ? '−' : ''}${youDmg} light`, youDmg > 0 ? '#ff9a8a' : '#ff9a8a');
  if (oppDmg !== 0) floater(oppDmg > 0 ? 'you' : 'opp', `${oppDmg > 0 ? '−' : ''}${oppDmg} light`, '#ff9a8a');
  Sound.damage();
  render();

  const over = G.hp.you <= 0 || G.hp.opp <= 0;
  const lines = [
    `You bid <b>${G.bids.you}</b>, took <b>${G.won.you}</b> — ` + (youExact
      ? `<span class="good">exact! Ferryman loses ${youDmg} light.</span>`
      : `<span class="bad">missed by ${Math.abs(G.won.you - G.bids.you)}. You lose ${-youDmg} light.</span>`),
    `Ferryman bid <b>${G.bids.opp}</b>, took <b>${G.won.opp}</b> — ` + (oppExact
      ? `<span class="bad">exact. You lose ${oppDmg} light.</span>`
      : `<span class="good">missed by ${Math.abs(G.won.opp - G.bids.opp)}. He loses ${-oppDmg} light.</span>`),
    G.stake > 1 ? `<span class="gold">Stake ×${G.stake} applied to all damage.</span>` : '',
    `Light remaining — you <b>${Math.max(0, G.hp.you)}</b> · Ferryman <b>${Math.max(0, G.hp.opp)}</b>`,
  ].filter(Boolean);
  later(() => {
    if (over) {
      endMatch(G.hp.opp <= 0 && G.hp.you > G.hp.opp);
    } else {
      $('roundTitle').textContent = `Round ${G.round} — ${youExact ? 'called it' : 'the river collects'}`;
      $('roundLines').innerHTML = lines.map((l) => `<div>${l}</div>`).join('');
      $('roundNext').textContent = `Round ${G.round + 1} — ${Math.min(5 + G.round, 9)} cards`;
      $('roundOverlay').classList.remove('hidden');
    }
  }, FAST ? 80 : 1100);
}

function endMatch(wonMatch) {
  G.phase = 'end';
  G.hp.you = Math.max(0, G.hp.you);
  G.hp.opp = Math.max(0, G.hp.opp);
  if (wonMatch) Sound.win(); else Sound.lose();
  let bestNote = '';
  try {
    const raw = localStorage.getItem('nine-lanterns-best');
    const best = raw ? JSON.parse(raw) : { wins: 0, fastest: null };
    if (wonMatch) {
      best.wins += 1;
      if (!best.fastest || G.round < best.fastest) best.fastest = G.round;
      bestNote = `Crossings: ${best.wins} · fastest ${best.fastest} rounds`;
    }
    localStorage.setItem('nine-lanterns-best', JSON.stringify(best));
  } catch (e) { /* private mode */ }
  $('endTitle').textContent = wonMatch ? 'You crossed the river' : 'Your light went out';
  $('endText').textContent = wonMatch
    ? 'The Ferryman bows from the stern as the far shore rises out of the dark. Nine lanterns, still burning.'
    : 'The boat turns back into the mist. The Ferryman poles on without you — but the lanterns can always be relit.';
  const lamps = $('endArt');
  lamps.innerHTML = '';
  for (let i = 0; i < 9; i++) {
    const d = document.createElement('div');
    d.className = 'lamp' + (wonMatch ? '' : ' out');
    d.style.transform = `translateY(${Math.abs(i - 4) * 5}px)`;
    lamps.appendChild(d);
  }
  $('endStats').innerHTML = [
    [G.round, 'rounds'],
    [`${G.stats.exact}/${G.round}`, 'exact bids'],
    [G.stats.tricks, 'tricks taken'],
    [G.stats.ninth, 'Ninth Lanterns'],
    [`×${G.stats.bestStake}`, 'boldest stake'],
  ].map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('')
    + (bestNote ? `<div class="stat"><b>★</b><span>${bestNote}</span></div>` : '');
  $('endOverlay').classList.remove('hidden');
  render();
}

/* ---------------- the Ferryman (AI) ---------------- */
function handStrength(hand) {
  let est = 0;
  const bySuit = [0, 0, 0, 0];
  hand.forEach((c) => { bySuit[c.suit] += 1; });
  for (const c of hand) {
    if (c.suit === G.trump) {
      est += c.rank >= 11 ? 0.95 : c.rank === 10 ? 0.85 : c.rank === 9 ? 0.8
        : c.rank === 8 ? 0.65 : c.rank === 7 ? 0.5 : c.rank === 6 ? 0.38
        : c.rank === 5 ? 0.28 : 0.16;
    } else {
      est += c.rank === 12 ? 0.88 : c.rank === 11 ? 0.6 : c.rank === 10 ? 0.42
        : c.rank === 9 ? 0.28 : c.rank === 8 ? 0.16 : 0.05;
    }
  }
  // Short suits can be trumped when holding spare trump.
  const trumps = bySuit[G.trump];
  if (trumps >= 2) {
    for (let s = 0; s < 4; s++) {
      if (s === G.trump) continue;
      if (bySuit[s] === 0) est += 0.45;
      else if (bySuit[s] === 1) est += 0.22;
    }
  }
  return est;
}

function aiBid(hand) {
  const noiseAmp = G.difficulty === 'calm' ? 1.3 : G.difficulty === 'fierce' ? 0.25 : 0.65;
  const est = handStrength(hand) + (rng() * 2 - 1) * noiseAmp;
  return Math.max(0, Math.min(hand.length, Math.round(est)));
}

function aiChoose() {
  const hand = G.hands.opp;
  const legal = legalIndices('opp');
  if (G.difficulty === 'calm' && rng() < 0.22) {
    return legal[Math.floor(rng() * legal.length)];
  }
  const need = G.bids.opp - G.won.opp; // tricks still wanted
  const tricksLeft = Math.max(G.hands.you.length, G.hands.opp.length);
  const wantWin = need > 0 && (need >= tricksLeft - 1 || rng() < 0.82);
  const led = G.trick.you;
  const byRank = (idxs) => idxs.slice().sort((a, b) => hand[a].rank - hand[b].rank);
  const nonTrump = legal.filter((i) => hand[i].suit !== G.trump);
  const trumps = legal.filter((i) => hand[i].suit === G.trump);
  const keepNinth = (idxs) => {
    const filtered = idxs.filter((i) => !isNinth(hand[i]));
    return filtered.length ? filtered : idxs;
  };

  if (!led) {
    // Leading.
    if (wantWin) {
      const masters = legal.filter((i) => hand[i].suit !== G.trump && hand[i].rank >= 11);
      if (masters.length) return byRank(masters)[masters.length - 1];
      if (trumps.length && (need >= tricksLeft - 1 || hand.length <= 3)) {
        return byRank(keepNinth(trumps))[0];
      }
      const side = nonTrump.length ? nonTrump : legal;
      const highs = side.filter((i) => hand[i].rank >= 8);
      return byRank(highs.length ? highs : side)[0];
    }
    // Duck: shed the lowest side card, keep trump and the Ninth Lantern.
    const side = keepNinth(nonTrump.length ? nonTrump : legal);
    return byRank(side)[0];
  }

  // Following.
  const beats = (i) => {
    const c = hand[i];
    if (c.suit === G.trump && led.suit !== G.trump) return true;
    return c.suit === led.suit && c.rank > led.rank;
  };
  const winners = legal.filter(beats);
  const losers = legal.filter((i) => !beats(i));
  if (wantWin && winners.length) {
    // Cheapest winner; prefer following suit over spending trump.
    const suitWinners = winners.filter((i) => hand[i].suit === led.suit);
    return byRank(keepNinth(suitWinners.length ? suitWinners : winners))[0];
  }
  if (losers.length) {
    // Shed the most dangerous loser (high side cards are future accidents),
    // but never throw trump away cheaply.
    const sideLosers = losers.filter((i) => hand[i].suit !== G.trump);
    const pool = keepNinth(sideLosers.length ? sideLosers : losers);
    return byRank(pool)[pool.length - 1];
  }
  // Forced to win: do it as cheaply as possible.
  return byRank(keepNinth(winners))[0];
}

function aiPlay() {
  if (G.phase !== 'play' || G.turn !== 'opp' || G.busy) return;
  playCard('opp', aiChoose());
}

/* ---------------- rendering ---------------- */
function lamps(el, hp) {
  el.innerHTML = '';
  const lit = Math.max(0, Math.min(12, Math.ceil(hp / 3)));
  for (let i = 0; i < 12; i++) {
    const d = document.createElement('div');
    d.className = 'lamp' + (i < lit ? '' : ' out');
    el.appendChild(d);
  }
}

function statusLine() {
  if (G.phase === 'bid') return 'Study your hand, then bid.';
  if (G.phase !== 'play') return '';
  const need = G.bids.you - G.won.you;
  const left = Math.max(G.hands.you.length, G.hands.opp.length);
  if (need > left) return 'Your bid is out of reach — limit the damage.';
  if (need === left && need > 0) return 'You must take every remaining trick!';
  if (need > 0) return `You need ${need} more trick${need === 1 ? '' : 's'} of ${left}.`;
  if (need === 0) return 'Exactly on bid — now lose every trick left!';
  return `Over bid by ${-need} — the river is already owed.`;
}

function render(keepSlots) {
  $('stage').classList.toggle('titleMode', G.phase === 'title');
  // bars
  $('oppHp').textContent = Math.max(0, G.hp.opp);
  $('youHp').textContent = Math.max(0, G.hp.you);
  lamps($('oppLanterns'), G.hp.opp);
  lamps($('youLanterns'), G.hp.you);
  $('oppBid').textContent = G.phase === 'bid' || G.bids.opp === null ? '?' : G.bids.opp;
  $('youBid').textContent = G.bids.you === null ? '–' : G.bids.you;
  $('oppWon').textContent = G.won.opp;
  $('youWon').textContent = G.won.you;
  for (const [box, who] of [[$('youBidBox'), 'you'], [$('oppBidBox'), 'opp']]) {
    box.classList.toggle('exact', G.phase === 'play' && G.bids[who] !== null && G.won[who] === G.bids[who]);
    box.classList.toggle('over', G.phase === 'play' && G.bids[who] !== null && G.won[who] > G.bids[who]);
  }
  $('oppSub').textContent = G.phase === 'bid' ? 'he has already chosen his number…'
    : G.phase === 'play' ? `bid ${G.bids.opp} · ${G.won.opp} taken`
    : 'waiting on the far shore';
  $('youSub').textContent = statusLine() || 'cross before your light goes out';

  // trump / deck
  $('trumpIcon').innerHTML = suitIcon(SUITS[G.trump], 52);
  $('trumpName').textContent = SUITS[G.trump].name;
  $('trumpName').style.color = SUITS[G.trump].soft;
  $('roundLabel').textContent = `Round ${Math.max(1, G.round)} · ${G.handSize} cards`;
  $('stakeLabel').textContent = `stake ×${G.stake}`;
  $('deckCount').textContent = String(Math.max(0, 48 - 2 * G.handSize));
  $('lastTrick').textContent = G.lastTrick;

  // opponent hand (backs)
  const oppHand = $('oppHand');
  oppHand.innerHTML = '';
  G.hands.opp.forEach((_, i) => {
    const el = backElement();
    const mid = (G.hands.opp.length - 1) / 2;
    el.style.transform = `rotate(${(i - mid) * 2.4}deg) translateY(${Math.abs(i - mid) * 3}px)`;
    if (G.dealAnim) { el.classList.add('deal'); el.style.animationDelay = `${i * 55}ms`; }
    oppHand.appendChild(el);
  });

  // player hand (faces)
  const youHand = $('youHand');
  youHand.innerHTML = '';
  const legal = G.phase === 'play' && G.turn === 'you' && !G.busy ? legalIndices('you') : null;
  G.hands.you.forEach((card, i) => {
    const el = cardElement(card, G.trump);
    const mid = (G.hands.you.length - 1) / 2;
    el.style.transform = `rotate(${(i - mid) * 2.1}deg) translateY(${Math.abs(i - mid) * 4}px)`;
    if (G.dealAnim) { el.classList.add('deal'); el.style.animationDelay = `${i * 55}ms`; }
    if (legal) el.classList.add(legal.includes(i) ? 'legal' : 'illegal');
    if (i === G.sel && G.phase === 'play' && G.turn === 'you') el.classList.add('sel');
    el.addEventListener('click', () => { G.sel = i; playCard('you', i); });
    el.addEventListener('mouseenter', () => { G.sel = i; });
    youHand.appendChild(el);
  });

  // trick slots
  if (!keepSlots) {
    for (const [slotId, who] of [['slotOpp', 'opp'], ['slotYou', 'you']]) {
      const slot = $(slotId);
      slot.querySelectorAll('.card').forEach((c) => c.remove());
      if (G.trick[who]) slot.appendChild(cardElement(G.trick[who], G.trump));
    }
  }

  // centre message
  const msg = $('trickMsg');
  if (G.phase === 'bid') {
    msg.innerHTML = `${SUITS[G.trump].name} is trump.<span class="small">The 9 of ${SUITS[G.trump].name} is the Ninth Lantern — win a trick with it to relight +3.</span>`;
  } else if (G.phase === 'play') {
    if (G.busy) {
      const w = trickWinner();
      msg.innerHTML = w === 'you' ? 'Your trick.' : 'His trick.';
    } else if (G.turn === 'you') {
      msg.innerHTML = G.trick.opp
        ? `Ferryman led ${cardName(G.trick.opp)}.<span class="small">${legalIndices('you').length < G.hands.you.length ? `Follow ${SUITS[G.trick.opp.suit].name} if you can.` : 'No ' + SUITS[G.trick.opp.suit].name + ' — trump it or throw away.'}</span>`
        : `Your lead.<span class="small">${statusLine()}</span>`;
    } else {
      msg.innerHTML = G.trick.you
        ? `You led ${cardName(G.trick.you)}.<span class="small">The Ferryman considers…</span>`
        : 'The Ferryman leads…';
    }
  } else {
    msg.innerHTML = '';
  }
}

let bannerTimer = null;
function banner(text) {
  const el = $('banner');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(bannerTimer);
  bannerTimer = setTimeout(() => el.classList.remove('show'), FAST ? 300 : 1700);
}
let toastTimer = null;
function toast(text) {
  const el = $('toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.classList.remove('show'), 2100);
}
function floater(who, text, color) {
  if (SHOT) return;
  const el = document.createElement('div');
  el.className = 'floater';
  el.textContent = text;
  el.style.color = color;
  el.style.left = who === 'opp' ? '880px' : '880px';
  el.style.top = who === 'opp' ? '86px' : '596px';
  $('floaters').appendChild(el);
  setTimeout(() => el.remove(), 1600);
}

/* ---------------- input ---------------- */
document.querySelectorAll('.diffBtn').forEach((b) => {
  b.addEventListener('click', () => {
    G.difficulty = b.dataset.diff;
    document.querySelectorAll('.diffBtn').forEach((x) => x.classList.toggle('sel', x === b));
    Sound.stake();
  });
});
document.querySelectorAll('.stakeBtn').forEach((b) => {
  b.addEventListener('click', () => { setStake(Number(b.dataset.stake)); Sound.stake(); render(); });
});
$('startBtn').addEventListener('click', () => startMatch(G.difficulty));
$('againBtn').addEventListener('click', () => startMatch(G.difficulty));
$('roundNext').addEventListener('click', () => { if (G.phase === 'roundEnd') startRound(); });
function toTitle() {
  clearTimers();
  G.phase = 'title';
  $('titleScreen').classList.remove('hidden');
  $('endOverlay').classList.add('hidden');
  $('roundOverlay').classList.add('hidden');
  $('bidPanel').classList.add('hidden');
  showBest();
  render();
}
$('quitBtn').addEventListener('click', toTitle);
$('endTitleBtn').addEventListener('click', toTitle);
function toggleHelp(force) {
  const el = $('helpOverlay');
  const show = force !== undefined ? force : el.classList.contains('hidden');
  el.classList.toggle('hidden', !show);
}
$('helpBtn').addEventListener('click', () => toggleHelp());
$('titleHelpBtn').addEventListener('click', () => toggleHelp(true));
$('helpClose').addEventListener('click', () => toggleHelp(false));
function refreshMute() { $('muteBtn').textContent = Sound.muted ? '♪ Muted' : '♪ Sound'; }
$('muteBtn').addEventListener('click', () => { Sound.toggle(); refreshMute(); });

document.addEventListener('keydown', (e) => {
  const k = e.key;
  if (k === 'm' || k === 'M') { Sound.toggle(); refreshMute(); return; }
  if (k === 'h' || k === 'H') { toggleHelp(); return; }
  if (k === 'Escape') { toggleHelp(false); return; }
  if (!$('helpOverlay').classList.contains('hidden')) return;
  if (G.phase === 'title' && (k === 'Enter' || k === ' ')) { startMatch(G.difficulty); return; }
  if (G.phase === 'bid') {
    if (/^[0-9]$/.test(k)) { playerBid(Number(k)); return; }
    if (k === 's' || k === 'S') { setStake(G.stake % 3 + 1); Sound.stake(); render(); return; }
  }
  if (G.phase === 'play' && G.turn === 'you' && !G.busy) {
    if (k === 'ArrowLeft' || k === 'a') {
      G.sel = Math.max(0, G.sel - 1); render(); e.preventDefault();
    } else if (k === 'ArrowRight' || k === 'd') {
      G.sel = Math.min(G.hands.you.length - 1, G.sel + 1); render(); e.preventDefault();
    } else if (k === 'Enter' || k === ' ') {
      playCard('you', G.sel); e.preventDefault();
    }
  }
  if (G.phase === 'roundEnd' && k === 'Enter' && !$('roundOverlay').classList.contains('hidden')) {
    startRound();
  }
  if (G.phase === 'end' && k === 'Enter') startMatch(G.difficulty);
});

function showBest() {
  try {
    const raw = localStorage.getItem('nine-lanterns-best');
    if (raw) {
      const best = JSON.parse(raw);
      if (best.wins) $('bestLine').textContent =
        `★ ${best.wins} crossing${best.wins === 1 ? '' : 's'} · fastest ${best.fastest} rounds`;
    }
  } catch (e) { /* private mode */ }
}

/* ---------------- frozen screenshot scenes ---------------- */
function setupShot(name) {
  $('titleScreen').classList.add('hidden');
  const C = (suit, rank) => ({ suit, rank });
  if (name === 'bid') {
    Object.assign(G, {
      phase: 'bid', round: 3, handSize: 7, trump: 0, stake: 2,
      hp: { you: 27, opp: 21 }, won: { you: 0, opp: 0 },
      bids: { you: null, opp: 3 }, lastTrick: '',
    });
    G.hands.you = [C(0, 12), C(0, 9), C(1, 11), C(1, 7), C(2, 10), C(2, 4), C(3, 8)];
    G.hands.opp = [C(0, 11), C(1, 12), C(1, 5), C(2, 9), C(2, 6), C(3, 10), C(3, 3)];
    buildBidButtons();
    setStake(2);
    $('bidPanel').classList.remove('hidden');
  } else if (name === 'trick') {
    Object.assign(G, {
      phase: 'play', round: 4, handSize: 8, trump: 1, stake: 2,
      hp: { you: 24, opp: 17 }, won: { you: 2, opp: 1 },
      bids: { you: 3, opp: 2 }, leader: 'opp', turn: 'you', sel: 0,
      lastTrick: 'You took the trick with Sovereign of Ember.',
    });
    G.hands.you = [C(2, 12), C(2, 5), C(1, 9), C(0, 12), C(3, 6)];
    G.hands.opp = [C(0, 10), C(1, 12), C(2, 8), C(3, 11), C(3, 2)];
    G.trick = { you: null, opp: C(2, 11) };
  } else if (name === 'victory' || name === 'defeat') {
    const win = name === 'victory';
    Object.assign(G, {
      phase: 'end', round: 6, handSize: 9, trump: 3, stake: 2,
      hp: win ? { you: 14, opp: 0 } : { you: 0, opp: 19 },
      won: { you: 4, opp: 5 }, bids: { you: 4, opp: 5 },
      stats: { exact: 4, tricks: 21, ninth: 2, bestStake: 3 },
      lastTrick: '',
    });
    G.hands = { you: [], opp: [] };
    G.trick = { you: null, opp: null };
    // Render the end sheet without touching saved records.
    $('endTitle').textContent = win ? 'You crossed the river' : 'Your light went out';
    $('endText').textContent = win
      ? 'The Ferryman bows from the stern as the far shore rises out of the dark. Nine lanterns, still burning.'
      : 'The boat turns back into the mist. The Ferryman poles on without you — but the lanterns can always be relit.';
    const lampsEl = $('endArt');
    lampsEl.innerHTML = '';
    for (let i = 0; i < 9; i++) {
      const d = document.createElement('div');
      d.className = 'lamp' + (win ? '' : ' out');
      d.style.transform = `translateY(${Math.abs(i - 4) * 5}px)`;
      lampsEl.appendChild(d);
    }
    $('endStats').innerHTML = [
      [6, 'rounds'], ['4/6', 'exact bids'], [21, 'tricks taken'],
      [2, 'Ninth Lanterns'], ['×3', 'boldest stake'],
    ].map(([v, l]) => `<div class="stat"><b>${v}</b><span>${l}</span></div>`).join('');
    $('endOverlay').classList.remove('hidden');
  } else { // title
    $('titleScreen').classList.remove('hidden');
    G.hands = { you: [], opp: [] };
  }
  render();
}

/* ---------------- boot ---------------- */
function fitStage() {
  const scale = Math.min(window.innerWidth / 1280, window.innerHeight / 720);
  $('stage').style.transform = `scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

drawBackground($('bg'), parseInt(params.get('seed') || '20261218', 10));
const titleLamps = document.querySelector('.titleLanterns');
for (let i = 0; i < 9; i++) {
  const d = document.createElement('div');
  d.className = 'lamp';
  d.style.animationDelay = `${i * 0.28}s`;
  d.style.transform = `translateY(${Math.abs(i - 4) * 6}px)`;
  titleLamps.appendChild(d);
}
refreshMute();
showBest();
if (SHOT) setupShot(SHOT);
else render();

// Test / playtest surface.
window.__lanterns = {
  G, SUITS, startMatch, startRound, playerBid, playCard, setStake,
  legalIndices, trickWinner, roundDamage, aiBid, handStrength, cardName,
  snapshot() {
    return {
      phase: G.phase, round: G.round, handSize: G.handSize, trump: G.trump,
      hp: { ...G.hp }, bids: { ...G.bids }, won: { ...G.won }, stake: G.stake,
      turn: G.turn, leader: G.leader, busy: G.busy,
      youHand: G.hands.you.map(cardName), oppCount: G.hands.opp.length,
      trick: {
        you: G.trick.you ? cardName(G.trick.you) : null,
        opp: G.trick.opp ? cardName(G.trick.opp) : null,
      },
    };
  },
};
