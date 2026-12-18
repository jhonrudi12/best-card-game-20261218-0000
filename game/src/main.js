// Fourfold Court boot and flow: save data, modes, turn animation, drafting,
// badges, keyboard play, and the staged states behind ?shot=1..4.
import { CARDS, CARD_BY_ID, RELICS, starterDeckIds } from './cards.js';
import { OPPONENTS, PUZZLES } from './campaign.js';
import { newDuel, puzzleDuel, playCard, playCost, resolveClash, inst, hashSeed, makeRng } from './engine.js';
import { chooseAiMove } from './ai.js';
import { sfx, setMuted } from './audio.js';
import { topbar, titleHtml, mapHtml, codexHtml, puzzlesHtml, duelHtml, endHtml, helpHtml, pauseHtml, esc } from './ui.js';

const SAVE_KEY = 'fourfold-court-save-v1';
const today = () => new Date().toISOString().slice(0, 10);
const defaultSave = () => ({
  unlocked: 0, stars: Array(12).fill(0), badges: [], puzzles: [], bestEndless: 0,
  dailyWin: '', drafted: [], relics: [], muted: false, difficulty: 2,
});
let save = defaultSave();
try { save = { ...defaultSave(), ...JSON.parse(localStorage.getItem(SAVE_KEY) || '{}') }; } catch { /* fresh court */ }
const persist = () => { try { localStorage.setItem(SAVE_KEY, JSON.stringify(save)); } catch { /* private mode */ } };
setMuted(save.muted);

const app = {
  screen: 'title', filter: 'all', state: null, selected: null, focusLane: 1,
  busy: false, justPlayed: null, showHelp: false, paused: false, showEnd: false,
  draft: null, stageIndex: 0, puzzleIndex: 0, endlessStreak: 0,
  runDeck: null, runRelics: null, floaters: [], toast: '',
};
const root = document.getElementById('app');
const status = document.getElementById('status');
const announce = (text) => { status.textContent = text; };

function render() {
  let body = '';
  if (app.screen === 'title') {
    const fan = ['ember-14', 'tide-13', 'star-14', 'thorn-13', 'ember-11'].map((id) => CARD_BY_ID[id]);
    body = titleHtml(save, save.difficulty, fan);
  } else if (app.screen === 'map') body = mapHtml(save);
  else if (app.screen === 'codex') body = codexHtml(app.filter);
  else if (app.screen === 'puzzles') body = puzzlesHtml(save);
  else if (app.screen === 'duel' && app.state) body = duelHtml(app.state, app);
  root.innerHTML = topbar(save, save.muted, app.screen === 'duel') + body
    + (app.showEnd && app.state?.result ? endHtml(app.state, app) : '')
    + (app.paused ? pauseHtml() : '')
    + (app.showHelp ? helpHtml() : '')
    + `<div class="floaters">${app.floaters.map((f) => `<div class="floater">${esc(f)}</div>`).join('')}</div>`
    + (app.toast ? `<div class="toast">${esc(app.toast)}</div>` : '');
}

function floater(text) {
  if (!text) return;
  app.floaters.push(text);
  render();
  setTimeout(() => { app.floaters.shift(); render(); }, 1550);
}
function toast(text) {
  app.toast = text; render();
  setTimeout(() => { app.toast = ''; render(); }, 3200);
}
function drainEvents() {
  const state = app.state;
  if (!state) return;
  for (const e of state.events.splice(0)) {
    if (sfx[e.kind]) sfx[e.kind]();
    if (['combo', 'trump', 'burn', 'heal', 'shield'].includes(e.kind)) floater(e.text);
  }
  announce(state.log[0] ?? '');
}
function earnBadge(id, name) {
  if (save.badges.includes(id)) return;
  save.badges.push(id); persist();
  toast(`Badge earned: ${name}`);
}

const campaignDeck = () => [...starterDeckIds(), ...save.drafted];
function startDuel(state) {
  app.state = state; app.screen = 'duel'; app.selected = null; app.focusLane = 1;
  app.busy = false; app.showEnd = false; app.draft = null; app.paused = false;
  announce(state.log[0]);
  render();
}
function startCampaign(index) {
  app.stageIndex = index;
  startDuel(newDuel({
    mode: 'campaign', opponent: OPPONENTS[index],
    playerDeckIds: campaignDeck(), relics: save.relics,
  }));
}
function startQuick() {
  const pool = OPPONENTS.filter((o) => o.ai === save.difficulty);
  const opponent = pool[Math.floor(Math.random() * pool.length)];
  startDuel(newDuel({ mode: 'quick', opponent, aiLevel: save.difficulty, playerDeckIds: campaignDeck(), relics: save.relics }));
}
function startDaily() {
  const seed = hashSeed(`fourfold-${today()}`);
  const opponent = OPPONENTS[seed % OPPONENTS.length];
  startDuel(newDuel({ mode: 'daily', opponent, aiLevel: 2, seed, playerDeckIds: campaignDeck(), relics: save.relics }));
}
function startEndless() {
  if (!app.runDeck) { app.runDeck = starterDeckIds(); app.runRelics = []; app.endlessStreak = 0; }
  const base = OPPONENTS[app.endlessStreak % OPPONENTS.length];
  const opponent = {
    ...base, life: base.life + Math.floor(app.endlessStreak / 2) * 2,
    ai: Math.min(3, 1 + Math.floor(app.endlessStreak / 3)),
    rule: `Endless ladder, streak ${app.endlessStreak}. ${base.rule}`,
  };
  startDuel(newDuel({ mode: 'endless', opponent, playerDeckIds: app.runDeck, relics: app.runRelics }));
}
function startPuzzle(index) {
  app.puzzleIndex = index;
  startDuel(puzzleDuel(PUZZLES[index]));
}

function draftOptions(rng) {
  const pool = CARDS.filter((c) => c.rarity !== 'common');
  const picks = [];
  while (picks.length < 3) {
    const c = pool[Math.floor(rng() * pool.length)];
    if (!picks.includes(c)) picks.push(c);
  }
  return picks;
}
function prepareEnd() {
  const state = app.state;
  const win = state.result === 'win';
  if (win) {
    earnBadge('first-win', 'First Crown');
    if (state.stats.bestCombo >= 3) earnBadge('combo-3', 'Triple Court');
    if (state.player.life >= state.player.maxLife) earnBadge('flawless', 'Untouched');
    if (state.mode === 'campaign') {
      const stars = state.player.life >= state.player.maxLife * 0.75 ? 3 : state.player.life >= state.player.maxLife * 0.4 ? 2 : 1;
      save.stars[app.stageIndex] = Math.max(save.stars[app.stageIndex], stars);
      save.unlocked = Math.min(11, Math.max(save.unlocked, app.stageIndex + 1));
      if (save.stars.filter((s) => s > 0).length >= 6) earnBadge('campaign-half', 'Halfway to the Throne');
      if (app.stageIndex === 11) earnBadge('sovereign', 'Fourfold Sovereign');
      const relicPool = RELICS.filter((r) => !save.relics.includes(r.id));
      if ((app.stageIndex + 1) % 3 === 0 && relicPool.length) {
        app.draft = { type: 'relic', options: relicPool.slice(0, 3) };
      } else app.draft = { type: 'card', options: draftOptions(state.rng) };
    } else if (state.mode === 'endless') {
      app.endlessStreak++;
      save.bestEndless = Math.max(save.bestEndless, app.endlessStreak);
      if (app.endlessStreak >= 5) earnBadge('endless-5', 'Endless Five');
      const relicPool = RELICS.filter((r) => !app.runRelics.includes(r.id));
      if (app.endlessStreak % 3 === 0 && relicPool.length) app.draft = { type: 'relic', options: relicPool.slice(0, 3) };
      else app.draft = { type: 'card', options: draftOptions(state.rng) };
    } else if (state.mode === 'daily') {
      save.dailyWin = today();
      earnBadge('daily', 'Daily Duelist');
    } else if (state.mode === 'puzzle') {
      if (!save.puzzles.includes(app.puzzleIndex)) save.puzzles.push(app.puzzleIndex);
      if (save.puzzles.length >= 3) earnBadge('puzzle-ace', 'Puzzle Ace');
    }
  } else if (state.mode === 'endless') {
    app.runDeck = null; app.runRelics = null;
  }
  persist();
  setTimeout(() => { app.showEnd = true; render(); }, 850);
}

function tryPlay(uid, lane) {
  const state = app.state;
  if (!state || app.busy || state.result) return;
  const card = state.player.hand.find((c) => c.uid === uid);
  if (!card) return;
  if (playCost(state, 'player', card) > state.player.energy) { floater('Not enough energy'); return; }
  if (state.player.board[lane].length >= 2) { floater('That lane is full'); return; }
  app.justPlayed = uid;
  if (playCard(state, 'player', uid, lane)) {
    app.selected = null;
    drainEvents();
    render();
    if (state.result) prepareEnd();
  }
}

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function endTurn() {
  const state = app.state;
  if (!state || app.busy || state.result) return;
  app.busy = true; app.selected = null; render();
  if (!state.puzzle) {
    announce(`${state.opponent.name} is playing.`);
    for (let guard = 0; guard < 8; guard++) {
      const move = chooseAiMove(state);
      if (!move) break;
      await wait(560);
      app.justPlayed = move.card.uid;
      playCard(state, 'opp', move.card.uid, move.lane);
      drainEvents(); render();
      if (state.result) break;
    }
    await wait(620);
  }
  if (!state.result) {
    resolveClash(state);
    sfx.clash();
    floater(state.lastClash.won >= 2 ? `Clash won ${state.lastClash.won} lanes!` : `Clash: dealt ${state.lastClash.dealt}, took ${state.lastClash.taken}`);
    drainEvents(); render();
  }
  app.busy = false;
  if (state.result) prepareEnd();
  render();
}

function handleAction(action) {
  const [kind, arg] = action.split(':');
  if (kind === 'nav') {
    sfx.click();
    app.screen = arg; app.showEnd = false; app.paused = false;
    if (arg === 'title') app.state = null;
    render(); return;
  }
  if (kind === 'difficulty') { save.difficulty = Number(arg); persist(); sfx.select(); render(); return; }
  if (kind === 'mode') {
    sfx.click();
    if (arg === 'quick') startQuick();
    else if (arg === 'daily') startDaily();
    else if (arg === 'endless') { app.runDeck = null; startEndless(); }
    return;
  }
  if (kind === 'stage') { sfx.click(); startCampaign(Number(arg)); return; }
  if (kind === 'puzzle') { sfx.click(); startPuzzle(Number(arg)); return; }
  if (kind === 'filter') { app.filter = arg; sfx.select(); render(); return; }
  if (kind === 'help') { app.showHelp = true; render(); return; }
  if (kind === 'close-help') { app.showHelp = false; render(); return; }
  if (kind === 'pause') { if (app.screen === 'duel') { app.paused = true; render(); } return; }
  if (kind === 'resume') { app.paused = false; render(); return; }
  if (kind === 'mute') {
    save.muted = !save.muted; setMuted(save.muted); persist(); render(); return;
  }
  if (kind === 'card') {
    const uid = Number(arg);
    app.selected = app.selected === uid ? null : uid;
    sfx.select(); render(); return;
  }
  if (kind === 'lane') {
    app.focusLane = Number(arg);
    if (app.selected) tryPlay(app.selected, app.focusLane);
    else render();
    return;
  }
  if (kind === 'endturn') { endTurn(); return; }
  if (kind === 'draft') {
    const card = app.draft.options[Number(arg)];
    if (app.state.mode === 'campaign') save.drafted.push(card.id);
    else if (app.state.mode === 'endless') app.runDeck.push(card.id);
    app.draft = null; persist(); sfx.draft();
    toast(`${card.name} joins your deck`);
    render(); return;
  }
  if (kind === 'relic') {
    if (app.state.mode === 'campaign') save.relics.push(arg);
    else if (app.state.mode === 'endless') app.runRelics.push(arg);
    app.draft = null; persist(); sfx.draft();
    toast('Relic claimed');
    render(); return;
  }
  if (kind === 'next') {
    const state = app.state; sfx.click();
    if (state.mode === 'campaign') startCampaign(state.result === 'win' ? Math.min(11, app.stageIndex + 1) : app.stageIndex);
    else if (state.mode === 'endless') startEndless();
    else if (state.mode === 'puzzle') startPuzzle(state.result === 'win' ? (app.puzzleIndex + 1) % PUZZLES.length : app.puzzleIndex);
    else if (state.mode === 'daily') startDaily();
    else startQuick();
  }
}
root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (el && !el.disabled) handleAction(el.dataset.action);
});
root.addEventListener('dblclick', (event) => {
  const el = event.target.closest('[data-action^="card:"]');
  if (!el || !app.state) return;
  const uid = Number(el.dataset.action.split(':')[1]);
  const lanes = [0, 1, 2].filter((l) => app.state.player.board[l].length < 2);
  if (lanes.length) tryPlay(uid, lanes[0]);
});

document.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'm') { handleAction('mute'); return; }
  if (key === 'h') { app.showHelp = !app.showHelp; render(); return; }
  if (key === 'escape') { app.showHelp = false; app.paused = false; app.selected = null; render(); return; }
  if (app.screen !== 'duel' || !app.state || app.showHelp) return;
  if (key === 'p') { app.paused = !app.paused; render(); return; }
  if (app.paused || app.busy || app.state.result) return;
  if (/^[1-8]$/.test(key)) {
    const card = app.state.player.hand[Number(key) - 1];
    if (card) { app.selected = card.uid; sfx.select(); render(); }
  } else if (key === 'q' || key === 'w' || key === 'e') {
    app.focusLane = 'qwe'.indexOf(key); render();
  } else if (key === 'arrowleft' || key === 'arrowright') {
    app.focusLane = (app.focusLane + (key === 'arrowright' ? 1 : 2)) % 3; render();
  } else if (key === 'enter' && app.selected) tryPlay(app.selected, app.focusLane);
  else if (key === ' ') { event.preventDefault(); endTurn(); }
});

// ---- staged screenshot states: real duels arranged mid-story ----
function stageShot(n) {
  if (n === 2) { app.screen = 'title'; render(); return; }
  if (n === 1) {
    app.stageIndex = 4;
    const state = newDuel({ mode: 'campaign', opponent: OPPONENTS[4], seed: 42, playerDeckIds: campaignDeck(), relics: ['combo-drum'] });
    state.round = 4; state.trump = 'star'; state.laneSuits = ['ember', 'tide', 'thorn'];
    state.player.life = 18; state.player.shield = 4; state.player.energy = 4; state.player.maxEnergy = 6;
    state.opp.life = 15; state.opp.shield = 2; state.opp.energy = 2; state.opp.maxEnergy = 6;
    state.player.board = [[inst('star-5')], [inst('tide-10'), inst('tide-6')], [inst('thorn-9')]];
    state.player.board[1][1].bonus = 2;
    state.opp.board = [[inst('ember-8'), inst('ember-5')], [inst('ember-6')], [inst('star-8')]];
    state.player.hand = ['ember-11', 'star-9', 'tide-11', 'thorn-7', 'ember-3', 'star-6'].map(inst);
    state.opp.hand = ['ember-12', 'tide-6', 'thorn-4', 'star-3'].map(inst);
    state.peek = true; state.score = 640;
    state.stats = { damage: 11, taken: 8, lanesWon: 5, cardsPlayed: 9, bestCombo: 2, clashes: 3 };
    state.log = [
      'Suit synergy! Current Dancer gains +2 power.',
      'You play Wave Knight (6 Tide, cost 3) in the Noon Lane.',
      'Captain plays Pyre Dancer (6 Ember, cost 3) in the Dawn Lane.',
      'Clash! You win 2 lanes, deal 6, take 3.',
      'Round 4. Trump turns to Star. Energy 6.',
    ];
    startDuel(state);
    app.selected = state.player.hand[0].uid;
    app.focusLane = 0;
    render(); return;
  }
  if (n === 3 || n === 4) {
    const win = n === 3;
    app.stageIndex = win ? 4 : 11;
    const state = newDuel({ mode: 'campaign', opponent: OPPONENTS[app.stageIndex], seed: 99, playerDeckIds: campaignDeck(), relics: save.relics });
    state.round = win ? 7 : 9;
    state.player.life = win ? 19 : 0;
    state.opp.life = win ? 0 : 9;
    state.score = win ? 1480 : 720;
    state.stats = { damage: win ? 26 : 17, taken: win ? 7 : 24, lanesWon: win ? 12 : 6, cardsPlayed: win ? 19 : 22, bestCombo: 3, clashes: win ? 7 : 9 };
    state.result = win ? 'win' : 'loss';
    state.phase = 'over';
    state.endReason = win
      ? 'Captain Ashgrove lowers the Burning Standard. The Ember Court bows.'
      : 'The Fourfold Sovereign keeps every crown — this time. Draft, learn, return.';
    state.player.hand = ['star-9', 'tide-4'].map(inst);
    state.player.board = [[inst('star-12')], [inst('ember-13')], []];
    state.opp.board = [[inst('ember-8')], [], [inst('star-8')]];
    startDuel(state);
    if (win) app.draft = { type: 'card', options: ['star-13', 'ember-14', 'tide-12'].map((id) => CARD_BY_ID[id]) };
    app.showEnd = true;
    render();
  }
}

const params = new URLSearchParams(location.search);
const shot = Number(params.get('shot') ?? 0);
if (shot >= 1 && shot <= 4) stageShot(shot);
else render();

window.__court = { app, save, handleAction, endTurn, tryPlay, startCampaign, startPuzzle, startQuick };
