// Card definitions and hand maths for 21 Lanterns.
// A card is a plain object: { kind, value, suit, glyph, label, note }.
// kind is one of "pip" (a numbered lantern), "star", "moon" or "shield".

export const SUITS = [
  { id: "ember", glyph: "🔥", label: "Ember" },
  { id: "wave", glyph: "🌊", label: "Wave" },
  { id: "leaf", glyph: "🍃", label: "Leaf" },
  { id: "spark", glyph: "✨", label: "Spark" },
];

export const SPECIALS = {
  star: { glyph: "⭐", label: "Star Lantern", note: "counts 1 or 11" },
  moon: { glyph: "🌙", label: "Moon Lantern", note: "peek next card" },
  shield: { glyph: "🛡️", label: "Shield Lantern", note: "−5 on burst" },
};

export function pipCard(value, suitIndex) {
  const suit = SUITS[suitIndex % SUITS.length];
  return {
    kind: "pip",
    value,
    suit: suit.id,
    glyph: suit.glyph,
    label: `${suit.label} Lantern`,
    note: `${value} points`,
  };
}

export function specialCard(kind) {
  const spec = SPECIALS[kind];
  return {
    kind,
    value: kind === "star" ? 11 : 0,
    suit: kind,
    glyph: spec.glyph,
    label: spec.label,
    note: spec.note,
  };
}

// 40 numbered lanterns (1–10 in each suit) plus the three kinds of special.
// The deck is generous with low cards so bold draws stay tempting.
export function buildDeck(rng = Math.random) {
  const deck = [];
  for (let value = 1; value <= 10; value += 1) {
    for (let suit = 0; suit < SUITS.length; suit += 1) {
      deck.push(pipCard(value, suit + value));
    }
  }
  for (let i = 0; i < 4; i += 1) deck.push(specialCard("star"));
  for (let i = 0; i < 3; i += 1) deck.push(specialCard("moon"));
  for (let i = 0; i < 3; i += 1) deck.push(specialCard("shield"));
  for (let i = deck.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

// Raw total with stars flexing down from 11 to 1 to stay alive.
// A spent shield sits in the hand as a −5 "ward" card, so it counts here.
export function rawTotal(hand) {
  let total = hand.reduce((sum, card) => sum + card.value, 0);
  let stars = hand.filter((card) => card.kind === "star").length;
  while (total > 21 && stars > 0) {
    total -= 10;
    stars -= 1;
  }
  return total;
}

// Kindling: matching suits in hand add bonus light to the score.
// A pair is worth +2, three or more of a suit +4. Bonus light can win a
// round but can never burst a hand — only the raw total can do that.
export function kindling(hand) {
  const counts = new Map();
  for (const card of hand) {
    if (card.kind !== "pip") continue;
    counts.set(card.suit, (counts.get(card.suit) ?? 0) + 1);
  }
  let best = { suit: null, count: 0, bonus: 0 };
  for (const [suit, count] of counts) {
    const bonus = count >= 3 ? 4 : count === 2 ? 2 : 0;
    if (bonus > best.bonus) best = { suit, count, bonus };
  }
  return best;
}

export function scoreOf(hand) {
  return rawTotal(hand) + kindling(hand).bonus;
}

export function isBust(hand) {
  return rawTotal(hand) > 21;
}

export function hasUnusedShield(hand, shieldSpent) {
  return !shieldSpent && hand.some((card) => card.kind === "shield");
}

// A spent shield leaves this ward behind so the −5 stays visible on the table.
export function wardCard() {
  return {
    kind: "ward",
    value: -5,
    suit: "shield",
    glyph: "🛡️",
    label: "Shield Ward",
    note: "burst forgiven",
  };
}

// Chance that the next card from this deck bursts the hand, as 0–100.
// Stars and 0-value specials are always safe, which the meter reflects.
export function burstRisk(hand, deck) {
  if (!deck.length || isBust(hand)) return 0;
  const dangerous = deck.filter((card) => isBust([...hand, card])).length;
  return Math.round((dangerous / deck.length) * 100);
}

export function describeCard(card) {
  if (card.kind === "star") return "⭐ Star Lantern (1 or 11)";
  if (card.kind === "moon") return "🌙 Moon Lantern (0, peek)";
  if (card.kind === "shield") return "🛡️ Shield Lantern (0, −5 on a burst)";
  return `${card.glyph} ${card.label}, ${card.value} points`;
}
