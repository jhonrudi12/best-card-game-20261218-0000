// Fourfold Court rules engine: decks, energy, three lanes, rotating trump,
// suit synergy, twelve abilities, boss modifiers, relics and the clash.
import { CARD_BY_ID, SUIT_IDS, starterDeckIds, rivalDeckIds } from './cards.js';
import { LANE_NAMES } from './campaign.js';

export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; };
}
export const hashSeed = (text) => [...text].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);

let uidCounter = 1;
export const inst = (id) => ({ ...CARD_BY_ID[id], uid: uidCounter++, bonus: 0, weak: 0 });

function shuffled(ids, rng) {
  const deck = ids.map(inst);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

export function newDuel(opts) {
  const rng = makeRng(opts.seed ?? Math.floor(Math.random() * 1e9));
  const mods = opts.opponent?.mods ?? {};
  const relics = opts.relics ?? [];
  const has = (id) => relics.includes(id);
  const playerDeck = shuffled(opts.playerDeckIds ?? starterDeckIds(), rng);
  const oppDeck = shuffled(rivalDeckIds(opts.opponent.suit, opts.opponent.tier ?? 1), rng);
  const state = {
    mode: opts.mode, opponent: opts.opponent, aiLevel: opts.aiLevel ?? opts.opponent.ai ?? 2,
    rng, relics, mods, puzzle: opts.puzzle ?? null,
    round: 1, phase: 'play', result: null, endReason: '',
    trump: mods.trumpLock ?? SUIT_IDS[Math.floor(rng() * 4)],
    laneSuits: [SUIT_IDS[Math.floor(rng() * 4)], SUIT_IDS[Math.floor(rng() * 4)], SUIT_IDS[Math.floor(rng() * 4)]],
    player: {
      life: 26 + (has('ember-heart') ? 4 : 0), maxLife: 26 + (has('ember-heart') ? 4 : 0),
      shield: has('thorn-charm') ? 5 : 0, energy: 3, maxEnergy: 3,
      hand: [], deck: playerDeck, discard: [], board: [[], [], []],
      playedSuits: {}, empower: 0, phoenixUsed: false,
    },
    opp: {
      life: opts.opponent.life ?? 24, maxLife: opts.opponent.life ?? 24,
      shield: mods.shield ?? 0, energy: 2, maxEnergy: 2,
      hand: [], deck: oppDeck, discard: [], board: [[], [], []],
      playedSuits: {}, empower: 0, phoenixUsed: false,
    },
    score: 0, peek: has('tide-lens'), log: [], events: [],
    stats: { damage: 0, taken: 0, lanesWon: 0, cardsPlayed: 0, bestCombo: 0, clashes: 0 },
    lastClash: null, selected: null, focusLane: 1,
  };
  drawCards(state, 'player', 6 + (mods.playerHand ?? 0) + (has('deep-pouch') ? 1 : 0), true);
  drawCards(state, 'opp', 6, true);
  log(state, `${opts.opponent.name} accepts your challenge. Trump is ${cap(state.trump)}.`);
  if (opts.opponent.rule) log(state, `House rule: ${opts.opponent.rule}`);
  return state;
}

export const cap = (s) => s[0].toUpperCase() + s.slice(1);
export function log(state, text) {
  state.log.unshift(text);
  state.log = state.log.slice(0, 9);
}
const emit = (state, kind, text) => state.events.push({ kind, text });

export function drawCards(state, side, n, silent = false) {
  const p = state[side];
  for (let i = 0; i < n; i++) {
    if (p.hand.length >= 8) { if (!silent) log(state, `${side === 'player' ? 'Your' : 'Rival'} hand is full.`); return; }
    if (!p.deck.length) {
      if (p.discard.length) { p.deck = shuffled(p.discard.map((c) => c.id), state.rng); p.discard = []; }
      else { hurt(state, side, 1, 'fatigue'); continue; }
    }
    p.hand.push(p.deck.pop());
  }
}

export function hurt(state, side, amount, why = '') {
  const p = state[side];
  let left = amount;
  const blocked = Math.min(p.shield, left);
  p.shield -= blocked; left -= blocked;
  p.life -= left;
  if (side === 'opp') { state.stats.damage += left; state.score += left * 10; }
  else state.stats.taken += left;
  if (p.life <= 0 && side === 'player' && state.relics.includes('phoenix-feather') && !p.phoenixUsed) {
    p.phoenixUsed = true; p.life = 1;
    log(state, 'The Phoenix Feather flares — you survive at 1 life!');
    emit(state, 'heal', 'Phoenix!');
  }
  return { blocked, dealt: left, why };
}

export function cardPower(state, side, card, lane) {
  let power = card.power + card.bonus - card.weak;
  if (card.suit === state.trump) power += 2 + (side === 'player' && state.relics.includes('star-sigil') ? 1 : 0);
  if (card.suit === state.laneSuits[lane]) power += 2;
  return Math.max(0, power);
}
export const laneTotal = (state, side, lane) =>
  state[side].board[lane].reduce((sum, c) => sum + cardPower(state, side, c, lane), 0);

export function playCost(state, side, card) {
  let cost = card.cost;
  const played = Object.values(state[side].playedSuits).reduce((a, b) => a + b, 0);
  if (side === 'player' && played === 0) {
    if (state.relics.includes('frugal-crown')) cost -= 1;
    if (state.mods.costTax) cost += state.mods.costTax;
  }
  return Math.max(0, cost);
}
export const canPlay = (state, side, card, lane) =>
  state.phase === 'play' && state[side].board[lane].length < 2 && playCost(state, side, card) <= state[side].energy;

export function playCard(state, side, uid, lane) {
  const p = state[side];
  const foe = side === 'player' ? 'opp' : 'player';
  const idx = p.hand.findIndex((c) => c.uid === uid);
  if (idx < 0 || !canPlay(state, side, p.hand[idx], lane)) return false;
  const [card] = p.hand.splice(idx, 1);
  p.energy -= playCost(state, side, card);
  const sameSuit = p.playedSuits[card.suit] ?? 0;
  if (sameSuit >= 1) {
    card.bonus += sameSuit * 2 + (side === 'player' && state.relics.includes('combo-drum') ? 1 : 0);
    if (side === 'player') {
      state.stats.bestCombo = Math.max(state.stats.bestCombo, sameSuit + 1);
      state.score += 15 * sameSuit;
      log(state, `Suit synergy! ${card.name} gains +${card.bonus} power.`);
      emit(state, 'combo', `Synergy x${sameSuit + 1}`);
    }
  }
  if (p.empower) { card.bonus += p.empower; p.empower = 0; }
  p.playedSuits[card.suit] = sameSuit + 1;
  p.board[lane].push(card);
  if (side === 'player') state.stats.cardsPlayed++;
  const who = side === 'player' ? 'You play' : `${state.opponent.name.split(' ')[0]} plays`;
  log(state, `${who} ${card.name} (${card.power} ${cap(card.suit)}, cost ${card.cost}) in the ${LANE_NAMES[lane]}.`);
  emit(state, 'play', card.name);
  resolveAbility(state, side, foe, card, lane);
  checkEnd(state);
  return true;
}

function resolveAbility(state, side, foe, card, lane) {
  const p = state[side];
  const name = side === 'player' ? 'You' : state.opponent.name.split(' ')[0];
  switch (card.ability) {
    case 'burn': { const r = hurt(state, foe, 2); log(state, `Kindle burns for ${r.dealt}${r.blocked ? ` (${r.blocked} shielded)` : ''}.`); emit(state, 'burn', '-2'); break; }
    case 'draw': drawCards(state, side, 1); log(state, `${name} draw${side === 'player' ? '' : 's'} a card.`); break;
    case 'shield': p.shield += 4; log(state, `${name} gain${side === 'player' ? '' : 's'} 4 shield.`); emit(state, 'shield', '+4 shield'); break;
    case 'heal': p.life = Math.min(p.maxLife, p.life + 3); log(state, `${name} restore${side === 'player' ? '' : 's'} 3 life.`); emit(state, 'heal', '+3'); break;
    case 'peek': if (side === 'player') { state.peek = true; log(state, "Farsight reveals the rival's hand."); } else drawCards(state, side, 1); break;
    case 'surge': p.energy += 1; log(state, `${name} surge${side === 'player' ? '' : 's'} to ${p.energy} energy.`); break;
    case 'weaken': state[foe].board[lane].forEach((c) => { c.weak += 2; }); log(state, `Eclipse dims the rival ${LANE_NAMES[lane]} by 2.`); break;
    case 'trump': if (!state.mods.trumpLock) { state.trump = card.suit; log(state, `Crownshift! Trump is now ${cap(card.suit)}.`); emit(state, 'trump', `Trump: ${cap(card.suit)}`); } break;
    case 'empower': p.empower = 3; log(state, `${name} raise${side === 'player' ? '' : 's'} a banner: next card +3.`); break;
    case 'copy': {
      const foeHand = state[foe].hand;
      if (foeHand.length && p.hand.length < 8) {
        const copied = foeHand[Math.floor(state.rng() * foeHand.length)];
        p.hand.push(inst(copied.id));
        log(state, `Mirror copies ${copied.name} into ${side === 'player' ? 'your' : 'the rival'} hand.`);
      }
      break;
    }
    case 'rally': {
      let n = 0;
      p.board.flat().forEach((c) => { if (c.uid !== card.uid) { c.bonus += 1; n++; } });
      if (n) log(state, `Rally strengthens ${n} allied card${n > 1 ? 's' : ''} by +1.`);
      break;
    }
    case 'drain': hurt(state, foe, 1); p.life = Math.min(p.maxLife, p.life + 2); log(state, 'Siphon drains 1 life across the table.'); break;
    default: break;
  }
}

// The clash: each lane compares totals; the margin wounds the loser.
export function resolveClash(state) {
  const lanes = [0, 1, 2].map((lane) => {
    const mine = laneTotal(state, 'player', lane);
    const theirs = laneTotal(state, 'opp', lane);
    return { lane, mine, theirs, winner: mine > theirs ? 'player' : theirs > mine ? 'opp' : 'tie' };
  });
  let dealt = 0; let taken = 0; let won = 0;
  for (const l of lanes) {
    if (l.winner === 'player') {
      won++;
      const dmg = Math.min(6, Math.ceil((l.mine - l.theirs) / 2) + 1) + (state.relics.includes('war-banner') ? 1 : 0);
      dealt += hurt(state, 'opp', dmg).dealt;
      state.score += 40;
    } else if (l.winner === 'opp') {
      taken += hurt(state, 'player', Math.min(6, Math.ceil((l.theirs - l.mine) / 2) + 1)).dealt;
    }
  }
  state.stats.lanesWon += won;
  state.stats.clashes++;
  state.lastClash = { lanes, dealt, taken, won };
  log(state, `Clash! You win ${won} lane${won === 1 ? '' : 's'}, deal ${dealt}, take ${taken}.`);
  emit(state, 'clash', `-${dealt} / -${taken}`);
  if (state.mods.burn) { hurt(state, 'player', state.mods.burn); log(state, `House burn scorches you for ${state.mods.burn}.`); }
  if (state.mods.heal) state.opp.life = Math.min(state.opp.maxLife, state.opp.life + state.mods.heal);
  for (const side of ['player', 'opp']) {
    state[side].discard.push(...state[side].board.flat());
    state[side].board = [[], [], []];
    state[side].playedSuits = {};
    state[side].empower = 0;
  }
  if (state.puzzle) { finishPuzzle(state); return state.lastClash; }
  if (!checkEnd(state)) nextRound(state);
  return state.lastClash;
}

function nextRound(state) {
  state.round++;
  if (state.round > 10) { checkEnd(state, true); return; }
  if (!state.mods.trumpLock) {
    const idx = SUIT_IDS.indexOf(state.trump);
    state.trump = SUIT_IDS[(idx + 1) % 4];
  }
  state.laneSuits = state.laneSuits.map((s) => SUIT_IDS[(SUIT_IDS.indexOf(s) + 1) % 4]);
  state.player.maxEnergy = Math.min(8, 2 + state.round);
  state.player.energy = state.player.maxEnergy;
  state.opp.maxEnergy = Math.max(2, state.player.maxEnergy - (state.aiLevel <= 1 ? 2 : 1));
  state.opp.energy = state.opp.maxEnergy;
  drawCards(state, 'player', 2 + (state.relics.includes('scholar-tome') && state.round % 2 === 0 ? 1 : 0));
  drawCards(state, 'opp', 2 + (state.mods.drawBonus ?? 0));
  if (!state.relics.includes('tide-lens')) state.peek = false;
  log(state, `Round ${state.round}. Trump turns to ${cap(state.trump)}. Energy ${state.player.maxEnergy}.`);
}

export function checkEnd(state, byRounds = false) {
  if (state.result) return true;
  const p = state.player.life; const o = state.opp.life;
  if (o <= 0 || p <= 0 || byRounds) {
    const win = o <= 0 ? true : p <= 0 ? false : p !== o ? p > o : state.score >= 200;
    state.result = win ? 'win' : 'loss';
    state.phase = 'over';
    state.endReason = byRounds
      ? `Ten rounds are spent. Life ${Math.max(0, p)} to ${Math.max(0, o)} decides the court.`
      : win ? `${state.opponent.name} bows to your court.` : 'Your court falls silent.';
    if (win) state.score += 250 + Math.max(0, p) * 10;
    log(state, win ? 'Victory!' : 'Defeat.');
    emit(state, win ? 'win' : 'loss', win ? 'Victory' : 'Defeat');
    return true;
  }
  return false;
}

function finishPuzzle(state) {
  const pz = state.puzzle;
  const c = state.lastClash;
  const ok =
    pz.type === 'lethal' ? state.opp.life <= 0 :
    pz.type === 'damage' ? c.dealt >= pz.amount :
    pz.type === 'lanes' ? c.won >= pz.amount :
    pz.type === 'hold' ? c.won >= pz.amount && c.taken === 0 : false;
  state.result = ok ? 'win' : 'loss';
  state.phase = 'over';
  state.endReason = ok ? `Puzzle solved: ${pz.goal}` : `Not quite — ${pz.goal} ${pz.hint}`;
  if (ok) state.score += 300;
  emit(state, ok ? 'win' : 'loss', ok ? 'Solved' : 'Failed');
}

export function puzzleDuel(puzzle, seed = 7) {
  const state = newDuel({
    mode: 'puzzle', seed,
    opponent: { name: 'The Puzzle Keeper', title: puzzle.name, suit: 'star', life: puzzle.oppLife, ai: 1, tier: 1, rule: puzzle.goal, mods: {} },
  });
  state.puzzle = puzzle;
  state.trump = puzzle.trump;
  state.laneSuits = ['ember', 'tide', 'thorn'];
  state.player.life = puzzle.life; state.player.maxLife = Math.max(24, puzzle.life);
  state.player.energy = puzzle.energy; state.player.maxEnergy = puzzle.energy;
  state.player.hand = puzzle.hand.map(inst);
  state.player.board = puzzle.board.map((lane) => lane.map(inst));
  state.opp.board = puzzle.oppBoard.map((lane) => lane.map(inst));
  state.opp.hand = [inst('star-2'), inst('tide-3')];
  state.log = [`${puzzle.name}: ${puzzle.goal}`, puzzle.hint];
  return state;
}
