// The road to the Fourfold Throne: twelve named rivals, each with a court,
// a boss rule, and a portrait seed. Plus six one-clash puzzles and badges.

export const OPPONENTS = [
  { name: 'Pippa Cinder', title: 'Apprentice of Sparks', suit: 'ember', life: 20, ai: 1, tier: 1, rule: 'A fair first duel. Learn the lanes.', mods: {} },
  { name: 'Old Man Brine', title: 'Keeper of the Low Tide', suit: 'tide', life: 21, ai: 1, tier: 1, rule: 'Starts with 3 shield.', mods: { shield: 3 } },
  { name: 'Sister Bramble', title: 'Warden of the Hedge', suit: 'thorn', life: 22, ai: 1, tier: 1, rule: 'Heals 1 life after every clash.', mods: { heal: 1 } },
  { name: 'Vesper Quill', title: 'Chartist of Dusk', suit: 'star', life: 22, ai: 2, tier: 1, rule: 'Star is always trump.', mods: { trumpLock: 'star' } },
  { name: 'Captain Ashgrove', title: 'The Burning Standard', suit: 'ember', life: 24, ai: 2, tier: 2, rule: 'You take 1 burn damage after every clash.', mods: { burn: 1 } },
  { name: 'Madame Mirror', title: 'The Ninth Reflection', suit: 'tide', life: 24, ai: 2, tier: 2, rule: 'Draws an extra card each round.', mods: { drawBonus: 1 } },
  { name: 'The Stag King', title: 'Antlers of the Old Grove', suit: 'thorn', life: 27, ai: 2, tier: 2, rule: 'Starts with 6 shield and heals 1 each clash.', mods: { shield: 6, heal: 1 } },
  { name: 'General Eclipse', title: 'Herald of the Dark Sun', suit: 'star', life: 26, ai: 3, tier: 2, rule: 'Your first card each round costs 1 more.', mods: { costTax: 1 } },
  { name: 'Forge-Mother Rana', title: 'Heart of the Mountain', suit: 'ember', life: 28, ai: 3, tier: 3, rule: 'Ember is always trump; burn 1 each clash.', mods: { trumpLock: 'ember', burn: 1 } },
  { name: 'The Drowned Choir', title: 'Voices Under Water', suit: 'tide', life: 28, ai: 3, tier: 3, rule: 'You start with one fewer card.', mods: { playerHand: -1 } },
  { name: 'Mother Worldroot', title: 'The First Garden Wakes', suit: 'thorn', life: 31, ai: 3, tier: 3, rule: 'Heals 2 after every clash.', mods: { heal: 2 } },
  { name: 'The Fourfold Sovereign', title: 'Holder of Every Crown', suit: 'star', life: 30, ai: 3, tier: 3, rule: 'Shield 4, burn 1, heals 1. Every court bows.', mods: { shield: 4, burn: 1, heal: 1 } },
];

export const PUZZLES = [
  {
    name: 'First Spark', goal: 'Deal at least 5 damage in the clash.', type: 'damage', amount: 5,
    hint: 'Trump is Ember. One lane is already yours to lose.',
    trump: 'ember', energy: 4, life: 12, oppLife: 20,
    hand: ['ember-5', 'tide-2', 'thorn-2'],
    board: [['ember-4'], [], []], oppBoard: [['tide-3'], ['thorn-3'], []],
  },
  {
    name: 'Two Crowns', goal: 'Win at least 2 lanes in the clash.', type: 'lanes', amount: 2,
    hint: 'Split your strength; a lane won by 1 still counts.',
    trump: 'tide', energy: 5, life: 12, oppLife: 20,
    hand: ['tide-4', 'ember-4', 'star-2', 'thorn-3'],
    board: [[], ['thorn-4'], []], oppBoard: [['ember-3'], ['star-4'], ['tide-3']],
  },
  {
    name: 'The Quiet Knife', goal: 'Reduce the rival to 0 life.', type: 'lethal', amount: 0,
    hint: 'Kindle burns before the clash even begins.',
    trump: 'star', energy: 6, life: 10, oppLife: 6,
    hand: ['ember-3', 'star-5', 'tide-1'],
    board: [['star-4'], [], []], oppBoard: [['thorn-2'], ['ember-2'], []],
  },
  {
    name: 'Hold the Garden', goal: 'Win at least 2 lanes and take no damage.', type: 'hold', amount: 2,
    hint: 'Ward and Bloom are not the answer here. Power is.',
    trump: 'thorn', energy: 6, life: 8, oppLife: 20,
    hand: ['thorn-6', 'thorn-4', 'ember-2', 'star-3'],
    board: [['thorn-2'], [], ['tide-4']], oppBoard: [['ember-4'], ['star-4'], ['ember-3']],
  },
  {
    name: 'Crownshift', goal: 'Deal at least 7 damage in the clash.', type: 'damage', amount: 7,
    hint: 'Change what trump means, then strike where it hurts.',
    trump: 'tide', energy: 7, life: 12, oppLife: 22,
    hand: ['star-6', 'star-5', 'ember-6', 'tide-2'],
    board: [['star-4'], [], []], oppBoard: [['tide-4'], ['thorn-4'], ['ember-3']],
  },
  {
    name: 'The Sovereign Test', goal: 'Reduce the rival to 0 life.', type: 'lethal', amount: 0,
    hint: 'Synergy, Banner, trump: stack every bonus you own.',
    trump: 'ember', energy: 8, life: 9, oppLife: 11,
    hand: ['ember-11', 'ember-8', 'ember-5', 'star-2'],
    board: [[], ['ember-4'], []], oppBoard: [['thorn-6'], ['tide-5'], ['star-4']],
  },
];

export const BADGES = [
  { id: 'first-win', name: 'First Crown', text: 'Win any duel.' },
  { id: 'campaign-half', name: 'Halfway to the Throne', text: 'Beat six campaign rivals.' },
  { id: 'sovereign', name: 'Fourfold Sovereign', text: 'Beat the final rival.' },
  { id: 'puzzle-ace', name: 'Puzzle Ace', text: 'Solve three puzzles.' },
  { id: 'endless-5', name: 'Endless Five', text: 'Win five Endless duels in a row.' },
  { id: 'combo-3', name: 'Triple Court', text: 'Play three cards of one suit in a round.' },
  { id: 'flawless', name: 'Untouched', text: 'Win a duel at full life.' },
  { id: 'daily', name: 'Daily Duelist', text: 'Win a Daily duel.' },
];

export const LANE_NAMES = ['Dawn Lane', 'Noon Lane', 'Dusk Lane'];
