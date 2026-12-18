// Fourfold Court card pool: four courts (suits), fourteen designed cards each,
// twelve abilities, ten relics. Every card is original to this game.

export const SUITS = {
  ember: { id: 'ember', name: 'Ember', court: 'Ember Court', color: '#ff7a3c', deep: '#7a2408', soft: '#ffd9c2', trait: 'Burn and bold power' },
  tide: { id: 'tide', name: 'Tide', court: 'Tide Court', color: '#38b6ff', deep: '#0a3d66', soft: '#cdefff', trait: 'Draw, peek and copy' },
  thorn: { id: 'thorn', name: 'Thorn', court: 'Thorn Court', color: '#57d977', deep: '#14532a', soft: '#d8f7df', trait: 'Heal, shield and rally' },
  star: { id: 'star', name: 'Star', court: 'Star Court', color: '#c792ff', deep: '#3d1a66', soft: '#efdcff', trait: 'Trump-shift and weaken' },
};
export const SUIT_IDS = Object.keys(SUITS);

export const ABILITIES = {
  none: { name: 'Steady', text: 'No trick. Pure court power.' },
  burn: { name: 'Kindle', text: 'Kindle: deal 2 damage to the rival.' },
  draw: { name: 'Current', text: 'Current: draw a card.' },
  shield: { name: 'Ward', text: 'Ward: gain 4 shield.' },
  heal: { name: 'Bloom', text: 'Bloom: restore 3 life.' },
  peek: { name: 'Farsight', text: "Farsight: reveal the rival's hand this round." },
  surge: { name: 'Surge', text: 'Surge: gain 1 energy this round.' },
  weaken: { name: 'Eclipse', text: 'Eclipse: rival cards in this lane lose 2 power.' },
  trump: { name: 'Crownshift', text: "Crownshift: this card's suit becomes trump." },
  empower: { name: 'Banner', text: 'Banner: your next card this round gains +3 power.' },
  copy: { name: 'Mirror', text: "Mirror: copy a random card from the rival's hand." },
  rally: { name: 'Rally', text: 'Rally: your other cards in play gain +1 power.' },
  drain: { name: 'Siphon', text: 'Siphon: deal 1 damage and restore 2 life.' },
};

// name, power, cost, ability — fourteen ranks per court, commons to legendaries.
const ROSTER = {
  ember: [
    ['Cinder Sprite', 2, 0, 'none'], ['Ash Runner', 3, 1, 'none'], ['Coal Hound', 3, 1, 'burn'],
    ['Ember Duelist', 4, 2, 'none'], ['Spark Archer', 4, 2, 'burn'], ['Furnace Knight', 5, 2, 'shield'],
    ['Magma Herald', 5, 3, 'rally'], ['Pyre Dancer', 6, 3, 'burn'], ['Obsidian Ram', 6, 3, 'none'],
    ['Flame Oracle', 6, 4, 'peek'], ['Dragon Herald', 7, 4, 'empower'], ['Inferno Warden', 8, 4, 'shield'],
    ['Phoenix Regent', 8, 5, 'heal'], ['Heart of the Mountain', 10, 5, 'burn'],
  ],
  tide: [
    ['Puddle Trickster', 2, 0, 'draw'], ['Mist Minnow', 2, 0, 'none'], ['Reef Runner', 3, 1, 'peek'],
    ['Tide Caller', 4, 2, 'draw'], ['Pearl Guard', 4, 2, 'shield'], ['Current Dancer', 5, 2, 'surge'],
    ['Mirror Eel', 4, 3, 'copy'], ['Storm Herald', 6, 3, 'none'], ['Deep Archivist', 5, 3, 'draw'],
    ['Wave Knight', 6, 3, 'rally'], ['Moonpool Seer', 6, 4, 'peek'], ['Leviathan Pup', 8, 4, 'none'],
    ['Queen of Currents', 8, 5, 'copy'], ['The Ninth Wave', 10, 5, 'draw'],
  ],
  thorn: [
    ['Seed Keeper', 2, 0, 'heal'], ['Bramble Cub', 3, 1, 'none'], ['Moss Archer', 3, 1, 'weaken'],
    ['Thorn Duelist', 4, 2, 'none'], ['Fern Medic', 3, 2, 'heal'], ['Bark Shieldbearer', 5, 2, 'shield'],
    ['Vine Whisperer', 5, 3, 'rally'], ['Rose Assassin', 6, 3, 'drain'], ['Ancient Oakheart', 7, 3, 'shield'],
    ['Spore Alchemist', 5, 4, 'draw'], ['Stag of Thorns', 7, 4, 'empower'], ['Grove Matriarch', 8, 4, 'heal'],
    ['Worldroot Avatar', 8, 5, 'rally'], ['The First Garden', 10, 5, 'shield'],
  ],
  star: [
    ['Comet Page', 2, 0, 'surge'], ['Dusk Sparrow', 3, 1, 'none'], ['Star Chartist', 3, 1, 'peek'],
    ['Void Duelist', 4, 2, 'weaken'], ['Astral Lancer', 5, 2, 'none'], ['Nebula Weaver', 4, 2, 'trump'],
    ['Eclipse Herald', 5, 3, 'weaken'], ['Orbit Knight', 6, 3, 'shield'], ['Supernova Bard', 6, 3, 'empower'],
    ['Gravity Sage', 6, 4, 'drain'], ['Constellation Wolf', 7, 4, 'none'], ['Celestial Judge', 8, 4, 'trump'],
    ['Empress of Night', 8, 5, 'copy'], ['The Last Constellation', 10, 5, 'trump'],
  ],
};

const RARITY = (i) => (i < 5 ? 'common' : i < 9 ? 'rare' : i < 12 ? 'epic' : 'legendary');

export const CARDS = [];
for (const suit of SUIT_IDS) {
  ROSTER[suit].forEach(([name, power, cost, ability], i) => {
    CARDS.push({
      id: `${suit}-${i + 1}`, name, suit, power, cost, ability,
      rarity: RARITY(i), rank: i + 1, text: ABILITIES[ability].text,
    });
  });
}
export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

export const RELICS = [
  { id: 'ember-heart', name: 'Ember Heart', suit: 'ember', text: 'Begin every duel with +4 life.' },
  { id: 'tide-lens', name: 'Tide Lens', suit: 'tide', text: "The rival's hand is always revealed." },
  { id: 'thorn-charm', name: 'Thorn Charm', suit: 'thorn', text: 'Begin every duel with 5 shield.' },
  { id: 'star-sigil', name: 'Star Sigil', suit: 'star', text: 'Your trump cards gain +1 extra power.' },
  { id: 'deep-pouch', name: 'Deep Pouch', suit: 'tide', text: 'Draw one extra card at the start.' },
  { id: 'war-banner', name: 'War Banner', suit: 'ember', text: 'Winning a lane deals +1 extra damage.' },
  { id: 'frugal-crown', name: 'Frugal Crown', suit: 'star', text: 'Your first card each round costs 1 less.' },
  { id: 'phoenix-feather', name: 'Phoenix Feather', suit: 'ember', text: 'Once per duel, survive lethal damage at 1 life.' },
  { id: 'combo-drum', name: 'Combo Drum', suit: 'thorn', text: 'Suit synergy grants +1 extra power.' },
  { id: 'scholar-tome', name: 'Scholar Tome', suit: 'star', text: 'Draw an extra card every second round.' },
];
export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));

// The player's starting court deck: a balanced thirty, drafted cards join it.
export function starterDeckIds() {
  const ids = [];
  for (const suit of SUIT_IDS) {
    ids.push(`${suit}-1`, `${suit}-2`, `${suit}-3`, `${suit}-4`, `${suit}-5`, `${suit}-6`, `${suit}-8`);
  }
  ids.push('ember-11', 'tide-11');
  return ids; // 30 cards
}

// A rival deck leans into its home court, splashing the two neighbours.
export function rivalDeckIds(homeSuit, tier = 1) {
  const idx = SUIT_IDS.indexOf(homeSuit);
  const left = SUIT_IDS[(idx + 3) % 4];
  const right = SUIT_IDS[(idx + 1) % 4];
  const ids = [];
  const top = Math.min(14, 8 + tier * 2);
  for (let r = 1; r <= top; r++) ids.push(`${homeSuit}-${r}`);
  for (let r = 1; r <= 8; r++) ids.push(`${left}-${r}`, `${right}-${r}`);
  if (tier >= 2) ids.push(`${homeSuit}-13`, `${left}-10`, `${right}-10`);
  if (tier >= 3) ids.push(`${homeSuit}-14`, `${homeSuit}-12`);
  return ids.slice(0, 32);
}
