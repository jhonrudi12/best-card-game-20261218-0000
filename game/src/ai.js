// Rival brains. Apprentices blunder, Adepts play the best lane greedily, and
// Masters simulate the clash: lethal, lane margins, shield timing, trump value.
import { canPlay, laneTotal, playCard, playCost } from './engine.js';

function abilityValue(state, card, lane) {
  const opp = state.opp; const you = state.player;
  switch (card.ability) {
    case 'burn': return you.life <= 2 ? 30 : 4;
    case 'heal': return opp.life < opp.maxLife - 4 ? 3.5 : 0.5;
    case 'shield': return opp.life < 10 ? 3.5 : 2;
    case 'draw': return opp.hand.length < 4 ? 3 : 1.5;
    case 'copy': return 3;
    case 'surge': return 2.5;
    case 'empower': return opp.hand.length > 1 ? 2.5 : 0;
    case 'rally': return opp.board.flat().length * 1.2;
    case 'weaken': return you.board[lane].length ? 3 : 0;
    case 'trump': return opp.hand.filter((c) => c.suit === card.suit).length * 1.5;
    case 'drain': return 3;
    case 'peek': return 1;
    default: return 0;
  }
}

// Score one placement by how the whole table would clash afterwards.
export function scorePlacement(state, card, lane) {
  const before = [0, 1, 2].map((l) => laneTotal(state, 'opp', l) - laneTotal(state, 'player', l));
  let power = card.power + (card.suit === state.trump ? 2 : 0) + (card.suit === state.laneSuits[lane] ? 2 : 0);
  const sameSuit = state.opp.playedSuits[card.suit] ?? 0;
  if (sameSuit) power += sameSuit * 2;
  power += state.opp.empower;
  const after = before.slice();
  after[lane] += power;
  let score = abilityValue(state, card, lane) - playCost(state, 'opp', card) * 0.7;
  for (let l = 0; l < 3; l++) {
    const swing = (after[l] > 0 ? Math.min(8, after[l]) + 3 : after[l] < 0 ? Math.max(-8, after[l]) : 0)
      - (before[l] > 0 ? Math.min(8, before[l]) + 3 : before[l] < 0 ? Math.max(-8, before[l]) : 0);
    score += swing * 1.6;
  }
  if (after.reduce((a, m) => a + (m > 0 ? Math.min(8, m) : 0), 0) >= state.player.life + state.player.shield) score += 40;
  return score;
}

export function chooseAiMove(state) {
  const moves = [];
  for (const card of state.opp.hand) {
    for (let lane = 0; lane < 3; lane++) {
      if (canPlay(state, 'opp', card, lane)) moves.push({ card, lane, score: scorePlacement(state, card, lane) });
    }
  }
  if (!moves.length) return null;
  moves.sort((a, b) => b.score - a.score);
  const level = state.aiLevel;
  if (level <= 1) {
    // Apprentice: often plays something cheerful instead of something right.
    if (state.rng() < 0.45) return moves[Math.floor(state.rng() * moves.length)];
    return moves[Math.min(moves.length - 1, Math.floor(state.rng() * 3))];
  }
  if (level === 2) return moves[0].score > -2 ? moves[0] : null;
  // Master: only spends when the table truly improves, saves burn for lethal.
  return moves[0].score > 0.5 ? moves[0] : null;
}

// Play the rival's whole turn, returning the moves so the UI can animate them.
export function aiTakeTurn(state, onMove) {
  const played = [];
  for (let guard = 0; guard < 8; guard++) {
    const move = chooseAiMove(state);
    if (!move) break;
    if (!playCard(state, 'opp', move.card.uid, move.lane)) break;
    played.push(move);
    if (onMove) onMove(move);
    if (state.result) break;
  }
  return played;
}
