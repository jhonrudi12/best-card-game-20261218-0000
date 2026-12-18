// Fourfold Court screens: title, campaign map, duel table, codex, puzzles,
// help, pause, and the victory / defeat panels with their draft choices.
import { CARDS, SUITS, SUIT_IDS, RELIC_BY_ID } from './cards.js';
import { OPPONENTS, PUZZLES, BADGES, LANE_NAMES } from './campaign.js';
import { suitEmblem, cardArt, portrait, cardBack } from './art.js';
import { laneTotal, playCost, cap } from './engine.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function cardHtml(card, opts = {}) {
  const suit = SUITS[card.suit];
  const bonus = (card.bonus ?? 0) - (card.weak ?? 0);
  const cls = ['card', `rarity-${card.rarity}`, opts.size ?? '', opts.cls ?? ''].join(' ');
  const tag = opts.action ? `button type="button" data-action="${opts.action}"` : 'div';
  const close = opts.action ? 'button' : 'div';
  return `<${tag} class="${cls}" style="--suit:${suit.color};--deep:${suit.deep}"
    aria-label="${esc(card.name)}, ${suit.name}, power ${card.power}, cost ${card.cost}. ${esc(card.text)}">
    ${opts.keyHint ? `<span class="key-hint">${opts.keyHint}</span>` : ''}
    <span class="cost" title="Energy cost">${opts.cost ?? card.cost}</span>
    <span class="cname">${esc(card.name)}</span>
    <span class="csuit">${suitEmblem(card.suit, 14)} ${suit.name}<span class="rarity"> · ${card.rarity}</span></span>
    ${cardArt(card)}
    <span class="ctext">${esc(card.text)}</span>
    ${bonus ? `<span class="bonus-tag">${bonus > 0 ? '+' : ''}${bonus}</span>` : ''}
    <span class="power" title="Power">${card.power + (card.bonus ?? 0)}</span>
  </${close}>`;
}

export function topbar(save, muted, inDuel = false) {
  return `<header class="topbar">
    <span class="brand">FOURFOLD COURT</span>
    ${SUIT_IDS.map((s) => suitEmblem(s, 20)).join('')}
    <span class="spacer"></span>
    <span class="pill">Campaign <b>${save.stars.filter((x) => x > 0).length}/12</b></span>
    <span class="pill">Endless best <b>${save.bestEndless}</b></span>
    <span class="pill">Badges <b>${save.badges.length}/${BADGES.length}</b></span>
    ${inDuel ? '<button class="icon-btn" data-action="pause">Pause (P)</button>' : ''}
    <button class="icon-btn" data-action="help">How to play (H)</button>
    <button class="icon-btn" data-action="mute">${muted ? 'Sound: off (M)' : 'Sound: on (M)'}</button>
  </header>`;
}

export function titleHtml(save, difficulty, fanCards) {
  const stars = save.stars.reduce((a, b) => a + b, 0);
  return `<div class="title-wrap">
    <section class="title-left">
      <div class="title-suits">${SUIT_IDS.map((s) => suitEmblem(s, 40)).join('')}</div>
      <h1 class="game-title">FOURFOLD<br>COURT</h1>
      <p class="game-subtitle">A card duel of Ember, Tide, Thorn and Star —<br>three lanes, one rotating trump, twelve rivals to the throne.</p>
      <div class="fan">${fanCards.map((c, i) => `<div style="transform:rotate(${(i - 2) * 9}deg) translateY(${Math.abs(i - 2) * 12}px)">${cardHtml(c, { size: 'small' })}</div>`).join('')}</div>
      <div class="title-stats">
        <span class="pill">56 court cards</span><span class="pill">12 rivals</span>
        <span class="pill">10 relics</span><span class="pill">6 puzzles</span>
        <span class="pill">Stars <b>${stars}/36</b></span>
      </div>
    </section>
    <nav class="menu" aria-label="Game modes">
      <h2>Choose your road</h2>
      <button class="btn primary" data-action="nav:map">Campaign — Road to the Throne
        <small>Twelve named rivals, boss rules, draft a card after every win. Beaten ${save.stars.filter((x) => x > 0).length}/12.</small></button>
      <button class="btn" data-action="mode:quick">Quick Duel
        <small>One duel against a rival of the chosen strength.</small></button>
      <div class="difficulty"><span>Rival:</span>
        ${['Apprentice', 'Adept', 'Master'].map((n, i) => `<button data-action="difficulty:${i + 1}" class="${difficulty === i + 1 ? 'on' : ''}">${n}</button>`).join('')}
      </div>
      <button class="btn" data-action="mode:daily">Daily Duel
        <small>Today's seeded rival and house rule.${save.dailyWin ? ' Won today — well played.' : ''}</small></button>
      <button class="btn" data-action="mode:endless">Endless Ladder
        <small>Win, draft, grow stronger. Best streak ${save.bestEndless}.</small></button>
      <button class="btn" data-action="nav:puzzles">Puzzle Court
        <small>Six one-clash puzzles. Solved ${save.puzzles.length}/6.</small></button>
      <button class="btn" data-action="nav:codex">Card Codex
        <small>Browse all 56 cards of the four courts.</small></button>
      <p class="keys-hint">Keys: 1–8 card · Q/W/E lane · Enter play · Space clash · H help · P pause · M mute</p>
    </nav>
  </div>`;
}

export function mapHtml(save) {
  return `<div class="screen">
    <h1>Road to the Fourfold Throne</h1>
    <p class="lede">Beat a rival to open the next court. Win a card for your deck after every victory; a relic every third.</p>
    <div class="map-path">
      ${OPPONENTS.map((o, i) => {
        const locked = i > save.unlocked;
        return `<button class="stage" data-action="stage:${i}" ${locked ? 'disabled' : ''}>
          <span class="num">${i + 1}</span>
          <div class="stars">${'★'.repeat(save.stars[i] ?? 0)}${'☆'.repeat(3 - (save.stars[i] ?? 0))}</div>
          ${portrait(o, 76)}
          <h3>${locked ? 'Sealed Court' : esc(o.name)}</h3>
          <div class="stitle">${locked ? 'Beat the previous rival' : esc(o.title)}</div>
          <div class="srule">${locked ? '???' : esc(o.rule)}</div>
          <div class="smeta">${suitEmblem(o.suit, 15)} ${SUITS[o.suit].court} · Life ${o.life} · ${['', 'Apprentice', 'Adept', 'Master'][o.ai]}</div>
        </button>`;
      }).join('')}
    </div>
    <div class="badges">${BADGES.map((b) => `<span class="badge ${save.badges.includes(b.id) ? 'earned' : ''}" title="${esc(b.text)}">${esc(b.name)}</span>`).join('')}</div>
    <div class="row" style="display:flex;justify-content:center;margin-top:22px">
      <button class="btn center" data-action="nav:title">Back to title</button></div>
  </div>`;
}

export function codexHtml(filter) {
  const cards = filter === 'all' ? CARDS : CARDS.filter((c) => c.suit === filter);
  return `<div class="screen">
    <h1>Card Codex</h1>
    <p class="lede">Fifty-six cards, four courts. Trump suit +2 power, lane affinity +2, same-suit synergy grows as you play.</p>
    <div class="codex-filters">
      <button data-action="filter:all" class="${filter === 'all' ? 'on' : ''}" style="--fc:var(--gold)">All courts</button>
      ${SUIT_IDS.map((s) => `<button data-action="filter:${s}" class="${filter === s ? 'on' : ''}" style="--fc:${SUITS[s].color}">${SUITS[s].court} — ${SUITS[s].trait}</button>`).join('')}
    </div>
    <div class="codex-grid">${cards.map((c) => cardHtml(c)).join('')}</div>
    <div style="display:flex;justify-content:center;margin-top:24px">
      <button class="btn center" data-action="nav:title">Back to title</button></div>
  </div>`;
}

export function puzzlesHtml(save) {
  return `<div class="screen">
    <h1>The Puzzle Court</h1>
    <p class="lede">One hand, one clash, one exact answer. The rival does not play back.</p>
    <div class="puzzle-grid">
      ${PUZZLES.map((p, i) => `<button class="puzzle-card" data-action="puzzle:${i}">
        <h3>${i + 1}. ${esc(p.name)}</h3>
        <p><b>Goal:</b> ${esc(p.goal)}</p>
        <p>${esc(p.hint)}</p>
        <p>Trump ${cap(p.trump)} · Energy ${p.energy} · Your life ${p.life} · Rival life ${p.oppLife}</p>
        ${save.puzzles.includes(i) ? '<p class="solved">Solved ★</p>' : ''}
      </button>`).join('')}
    </div>
    <div style="display:flex;justify-content:center;margin-top:24px">
      <button class="btn center" data-action="nav:title">Back to title</button></div>
  </div>`;
}

function fighterRow(state, side) {
  const p = state[side];
  const isPlayer = side === 'player';
  const who = isPlayer
    ? { name: 'You, the Challenger', title: `${cap(state.mode)} duel · Round ${state.round} of 10`, suit: state.trump }
    : state.opponent;
  const lifePct = Math.max(0, Math.min(100, (p.life / p.maxLife) * 100));
  const shieldPct = Math.max(0, Math.min(100 - lifePct, (p.shield / p.maxLife) * 100));
  const pips = Array.from({ length: p.maxEnergy }, (_, i) => `<span class="pip ${i < p.energy ? 'on' : ''}"></span>`).join('');
  const hand = isPlayer ? '' : `<div class="opp-hand" aria-label="Rival hand, ${p.hand.length} cards">
      ${state.peek
        ? p.hand.map((c) => cardHtml(c, { size: 'mini' })).join('')
        : p.hand.map(() => cardBack(state.opponent.suit)).join('')}
    </div>`;
  return `<section class="fighter">
    <div class="who">${portrait(who, 64)}
      <div><h2>${esc(who.name)}</h2><div class="title-line">${esc(who.title)}</div>
      <div class="title-line">${suitEmblem(who.suit, 14)} ${SUITS[who.suit].court}</div></div>
    </div>
    <div class="life-wrap">
      <div class="life-bar"><div class="life-fill ${isPlayer ? 'mine' : ''}" style="width:${lifePct}%"></div>
      <div class="shield-fill" style="width:${shieldPct}%"></div></div>
      <div class="life-text">Life <b>${Math.max(0, p.life)}</b>/${p.maxLife}${p.shield ? ` · Shield <b>${p.shield}</b>` : ''}</div>
    </div>
    <div class="energy" title="Energy">Energy ${pips} <b>${p.energy}/${p.maxEnergy}</b></div>
    <div class="deck-pile">${cardBack(who.suit)}Deck ${p.deck.length} · Discard ${p.discard.length}</div>
    ${hand}
  </section>`;
}

export function duelHtml(state, ui) {
  const selected = state.player.hand.find((c) => c.uid === ui.selected);
  const lanes = [0, 1, 2].map((lane) => {
    const mine = laneTotal(state, 'player', lane);
    const theirs = laneTotal(state, 'opp', lane);
    const playable = selected && state.player.board[lane].length < 2 && playCost(state, 'player', selected) <= state.player.energy && !ui.busy;
    const affinity = state.laneSuits[lane];
    const side = (who) => `<div class="lane-side">
      ${state[who].board[lane].map((c) => cardHtml(c, { size: 'mini', cls: ui.justPlayed === c.uid ? 'played-in' : '' })).join('')}
      ${Array.from({ length: 2 - state[who].board[lane].length }, () => '<div class="empty-slot">+</div>').join('')}
    </div>`;
    return `<section class="lane ${ui.focusLane === lane ? 'focused' : ''} ${playable ? 'playable' : ''}"
        data-action="lane:${lane}" aria-label="${LANE_NAMES[lane]}, your power ${mine}, rival power ${theirs}">
      <div class="lane-head"><span>${LANE_NAMES[lane]} · ${'QWE'[lane]}</span>
        <span class="affinity">${suitEmblem(affinity, 15)} ${SUITS[affinity].name} +2</span></div>
      ${side('opp')}
      <div class="lane-vs"><span class="tot ${theirs > mine ? 'winning' : theirs < mine ? 'losing' : ''}">${theirs}</span>
        <span class="vs">clash</span>
        <span class="tot ${mine > theirs ? 'winning' : mine < theirs ? 'losing' : ''}">${mine}</span></div>
      ${side('player')}
    </section>`;
  }).join('');
  const trump = SUITS[state.trump];
  const relics = state.relics.length
    ? `<div class="score-box">Relics: ${state.relics.map((id) => `<b title="${esc(RELIC_BY_ID[id].text)}">${esc(RELIC_BY_ID[id].name)}</b>`).join(' · ')}</div>` : '';
  return `<div class="table">
    ${fighterRow(state, 'opp')}
    <div class="lanes">${lanes}
      <aside class="side-panel">
        <div class="trump-box" style="--suit:${trump.color}">
          <div class="tlabel">Trump suit · Round ${state.round}/10</div>
          <div class="tname">${suitEmblem(state.trump, 30)} ${trump.name}</div>
          <div class="tnote">${trump.name} cards +2 power${state.mods.trumpLock ? ' · locked by house rule' : ' · turns each round'}</div>
        </div>
        <div class="score-box">Score <b>${state.score}</b> · Lanes won <b>${state.stats.lanesWon}</b><br>
          Damage dealt <b>${state.stats.damage}</b> · Taken <b>${state.stats.taken}</b></div>
        ${relics}
        <div class="log-box" aria-label="Duel log">${state.log.map((l) => `<div>${esc(l)}</div>`).join('')}</div>
      </aside>
    </div>
    <div>
      ${fighterRow(state, 'player')}
      <div class="hand-row">
        <div class="hand" aria-label="Your hand">
          ${state.player.hand.map((c, i) => cardHtml(c, {
            action: `card:${c.uid}`, keyHint: String(i + 1), cost: playCost(state, 'player', c),
            cls: `${ui.selected === c.uid ? 'selected' : ''} ${playCost(state, 'player', c) > state.player.energy ? 'unaffordable' : ''}`,
          })).join('') || '<p class="lede">Your hand is empty — end the turn.</p>'}
        </div>
        <button class="btn primary end-turn" data-action="endturn" ${ui.busy || state.result ? 'disabled' : ''}>
          ${state.puzzle ? 'Resolve the Clash' : 'End Turn — Clash!'}
          <small>${selected ? `${esc(selected.name)} selected: click a glowing lane (Q/W/E + Enter)` : 'Pick a card, then a lane. Space ends the turn.'}</small>
        </button>
      </div>
    </div>
  </div>`;
}

export function endHtml(state, app) {
  const win = state.result === 'win';
  const stars = win && state.mode === 'campaign'
    ? (state.player.life >= state.player.maxLife * 0.75 ? 3 : state.player.life >= state.player.maxLife * 0.4 ? 2 : 1) : 0;
  let draft = '';
  if (win && app.draft) {
    if (app.draft.type === 'card') {
      draft = `<h2 style="color:var(--gold-bright)">Draft one card into your deck</h2>
        <div class="draft-row">${app.draft.options.map((c, i) => cardHtml(c, { action: `draft:${i}` })).join('')}</div>`;
    } else {
      draft = `<h2 style="color:var(--gold-bright)">Choose a relic</h2>
        <div class="draft-row">${app.draft.options.map((r) => `<button class="relic-choice" style="--suit:${SUITS[r.suit].color}" data-action="relic:${r.id}">
          ${suitEmblem(r.suit, 44)}<h3>${esc(r.name)}</h3><p>${esc(r.text)}</p></button>`).join('')}</div>`;
    }
  }
  const nextLabel = state.mode === 'campaign' ? 'Next rival' : state.mode === 'endless' ? 'Next ladder duel' : 'Play again';
  return `<div class="overlay"><section class="panel" role="dialog" aria-label="${win ? 'Victory' : 'Defeat'}">
    <h1 class="${win ? 'win' : 'loss'}">${win ? 'VICTORY' : 'DEFEAT'}</h1>
    ${stars ? `<div class="stars-big">${'★'.repeat(stars)}${'☆'.repeat(3 - stars)}</div>` : ''}
    <p class="end-sub">${esc(state.endReason)}</p>
    <div class="end-flex">
      ${portrait(state.opponent, 128)}
      <div class="end-stats">
        <span>Final life</span><b>${Math.max(0, state.player.life)} — ${Math.max(0, state.opp.life)}</b>
        <span>Score</span><b>${state.score}</b>
        <span>Rounds</span><b>${state.round}</b>
        <span>Lanes won</span><b>${state.stats.lanesWon}</b>
        <span>Damage dealt / taken</span><b>${state.stats.damage} / ${state.stats.taken}</b>
        <span>Cards played</span><b>${state.stats.cardsPlayed}</b>
        <span>Best suit combo</span><b>x${Math.max(1, state.stats.bestCombo)}</b>
        ${state.mode === 'endless' ? `<span>Ladder streak</span><b>${app.endlessStreak}</b>` : ''}
      </div>
    </div>
    ${draft}
    <div class="row">
      ${win && app.draft ? '<span class="pill">Pick your reward above to continue</span>' : `
      ${state.mode !== 'puzzle' ? `<button class="btn primary center" data-action="next">${win ? nextLabel : 'Rematch'}</button>` : ''}
      ${state.mode === 'puzzle' ? `<button class="btn primary center" data-action="next">${win ? 'Next puzzle' : 'Retry puzzle'}</button>
      <button class="btn center" data-action="nav:puzzles">All puzzles</button>` : ''}
      ${state.mode === 'campaign' ? '<button class="btn center" data-action="nav:map">Campaign map</button>' : ''}
      <button class="btn center" data-action="nav:title">Title screen</button>`}
    </div>
  </section></div>`;
}

export function helpHtml() {
  return `<div class="overlay"><section class="panel" role="dialog" aria-label="How to play">
    <h1 style="color:var(--gold-bright);font-size:40px">How to Play</h1>
    <p class="end-sub">Outscore the rival across three lanes. First to 0 life falls; after ten rounds, higher life wins.</p>
    <div class="help-grid">
      <div><b>Your turn.</b> You have energy (gold pips). Click a card in your hand, then a glowing lane — or keys 1–8, Q/W/E, Enter. Each lane holds two of your cards.</div>
      <div><b>The clash.</b> End Turn: the rival plays, then every lane compares total power. The margin wounds the loser (shield absorbs first).</div>
      <div><b>Trump.</b> The trump suit gains +2 power and turns each round. Crownshift cards change it mid-round.</div>
      <div><b>Lane affinity.</b> Each lane favours a suit for +2 power, shown at its head. Affinities rotate too.</div>
      <div><b>Synergy.</b> Your second card of a suit in a round gains +2, the third +4. Build a court, not a pile.</div>
      <div><b>Abilities.</b> Kindle burns, Current draws, Ward shields, Bloom heals, Farsight reveals, Mirror copies, Eclipse weakens, Banner empowers, Rally lifts allies.</div>
      <div><b>Campaign.</b> Twelve rivals with boss rules. Draft a card after each win, a relic every third; your deck and relics persist.</div>
      <div><b>Keys.</b> 1–8 card · Q/W/E lane · Enter play · Space end turn · H help · P pause · M mute · Esc close.</div>
    </div>
    <div class="row"><button class="btn primary center" data-action="close-help">Back to the court</button></div>
  </section></div>`;
}

export function pauseHtml() {
  return `<div class="overlay"><section class="panel" role="dialog" aria-label="Paused" style="max-width:520px">
    <h1 style="color:var(--gold-bright);font-size:42px">Paused</h1>
    <p class="end-sub">The court holds its breath.</p>
    <div class="row">
      <button class="btn primary center" data-action="resume">Resume duel</button>
      <button class="btn center" data-action="help">How to play</button>
      <button class="btn center" data-action="nav:title">Abandon to title</button>
    </div>
  </section></div>`;
}
