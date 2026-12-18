// 21 Lanterns — game flow, rendering and input.
// A duel against the Lantern Spirit: draw toward 21, first to 3 rounds wins.
// Glow tokens (earned by winning) buy a peek or a rewind; matching suits
// kindle bonus light; the Spirit's mood shifts how greedily it draws.

import {
  buildDeck, rawTotal, scoreOf, kindling, isBust,
  hasUnusedShield, wardCard, burstRisk, describeCard, pipCard, specialCard,
} from "./cards.js";
import * as sfx from "./audio.js";

const $ = (id) => document.getElementById(id);
const WIN_ROUNDS = 3;
const PEEK_COST = 1;
const REWIND_COST = 2;

const state = {
  deck: [],
  player: [],
  spirit: [],
  playerWins: 0,
  spiritWins: 0,
  round: 1,
  glow: 2,
  phase: "title", // title | player | spirit | round-over | match-over
  shieldSpent: { player: false, spirit: false },
  rewoundThisRound: false,
  revealed: false,
};

const MOODS = {
  serene: { face: "😌", label: "Serene", hint: "ahead and patient — it stands early.", standAt: 15 },
  curious: { face: "👻", label: "Curious", hint: "watching your hands, playing it straight.", standAt: 16 },
  bold: { face: "😤", label: "Bold", hint: "behind and hungry — it draws deep.", standAt: 18 },
};

function spiritMood() {
  if (state.spiritWins > state.playerWins) return MOODS.serene;
  if (state.spiritWins < state.playerWins) return MOODS.bold;
  return MOODS.curious;
}

function takeCard() {
  if (state.deck.length === 0) state.deck = buildDeck();
  return state.deck.pop();
}

/* ---------------- rendering ---------------- */

function lanternRow(el, lit) {
  el.innerHTML = "";
  for (let i = 0; i < WIN_ROUNDS; i += 1) {
    const span = document.createElement("span");
    span.textContent = "🏮";
    span.className = i < lit ? "lit" : "unlit";
    el.appendChild(span);
  }
}

function cardElement(card, faceDown, kindledSuit) {
  const el = document.createElement("div");
  if (faceDown) {
    el.className = "card face-down";
    el.innerHTML = `<div class="glyph">🏮</div><div class="card-name">face down</div>`;
    return el;
  }
  const classes = ["card", card.kind === "pip" ? card.suit : "special"];
  if (card.kind === "star") classes.push("star-card");
  if (kindledSuit && card.kind === "pip" && card.suit === kindledSuit) classes.push("kindled");
  el.className = classes.join(" ");
  const shownValue = card.kind === "star" ? "1/11" : card.value;
  el.innerHTML = `
    <div class="corner">${card.glyph}</div>
    <div class="glyph">${card.glyph}</div>
    <div class="value">${shownValue}</div>
    <div class="card-name">${card.label}</div>
    <div class="cost">${card.note}</div>
    <div class="corner flip">${card.glyph}</div>`;
  return el;
}

function renderHand(el, hand, hideFirst) {
  const kindle = kindling(hand);
  el.innerHTML = "";
  hand.forEach((card, index) => {
    el.appendChild(cardElement(card, hideFirst && index === 0, kindle.bonus ? kindle.suit : null));
  });
}

function totalBadge(el, hand, hidden) {
  const badge = el.closest(".total-badge");
  if (hidden) {
    el.textContent = "?";
    badge.classList.remove("bust", "perfect");
    return;
  }
  const raw = rawTotal(hand);
  const bonus = kindling(hand).bonus;
  el.textContent = bonus && raw <= 21 ? `${raw}+${bonus}` : String(raw);
  badge.classList.toggle("bust", raw > 21);
  badge.classList.toggle("perfect", scoreOf(hand) === 21);
}

function render() {
  lanternRow($("player-lanterns"), state.playerWins);
  lanternRow($("spirit-lanterns"), state.spiritWins);
  $("round-label").textContent = `Round ${state.round}`;
  $("score-label").textContent = `${state.playerWins} — ${state.spiritWins}`;
  const mood = spiritMood();
  $("spirit-face").textContent = mood.face;
  $("spirit-mood").textContent = `Mood: ${mood.label} — ${mood.hint}`;
  renderHand($("spirit-hand"), state.spirit, !state.revealed);
  renderHand($("player-hand"), state.player, false);
  totalBadge($("spirit-total"), state.spirit, !state.revealed);
  totalBadge($("player-total"), state.player, false);
  $("deck-count").textContent = state.deck.length;
  $("glow-count").textContent = state.glow;
  const kindle = kindling(state.player);
  $("kindling-label").textContent = kindle.bonus
    ? `${kindle.suit} ×${kindle.count} (+${kindle.bonus})`
    : "none";
  const risk = state.phase === "player" ? burstRisk(state.player, state.deck) : 0;
  $("risk-fill").style.width = `${risk}%`;
  $("risk-label").textContent = state.phase === "player" ? `${risk}%` : "—";
  const myTurn = state.phase === "player";
  $("draw-btn").disabled = !myTurn;
  $("stand-btn").disabled = !myTurn;
  $("peek-btn").disabled = !myTurn || state.glow < PEEK_COST;
  $("rewind-btn").disabled = !myTurn || state.glow < REWIND_COST
    || state.rewoundThisRound || state.player.length <= 2;
  $("next-btn").hidden = state.phase !== "round-over";
}

function say(text) {
  $("message").textContent = text;
}

function omen(text) {
  $("omen").textContent = text;
}

function peekAtNext(source) {
  const next = state.deck[state.deck.length - 1];
  if (!next) return;
  omen(`${source} The next card is ${describeCard(next)}.`);
}

/* ---------------- round flow ---------------- */

function startRound() {
  if (state.deck.length < 14) state.deck = buildDeck();
  state.player = [takeCard(), takeCard()];
  state.spirit = [takeCard(), takeCard()];
  state.shieldSpent = { player: false, spirit: false };
  state.rewoundThisRound = false;
  state.revealed = false;
  state.phase = "player";
  sfx.resetDrawLadder();
  omen("");
  const total = rawTotal(state.player);
  say(total === 21
    ? "21 from the deal! Stand and dare the Spirit to match it."
    : `Round ${state.round}. You hold ${scoreOf(state.player)}. Draw, peek, or stand?`);
  if (state.player.some((card) => card.kind === "moon")) peekAtNext("🌙 Your Moon glows.");
  render();
}

function startMatch() {
  state.playerWins = 0;
  state.spiritWins = 0;
  state.round = 1;
  state.glow = 2;
  state.deck = buildDeck();
  $("title-veil").hidden = true;
  $("end-veil").hidden = true;
  startRound();
}

function finishRound(winner, text) {
  state.revealed = true;
  if (winner === "player") {
    state.playerWins += 1;
    state.glow += 1;
    if (scoreOf(state.player) === 21) state.glow += 1;
    sfx.playRoundWin();
  } else if (winner === "spirit") {
    state.spiritWins += 1;
    sfx.playRoundLoss();
  }
  const matchDone = state.playerWins >= WIN_ROUNDS || state.spiritWins >= WIN_ROUNDS;
  state.phase = matchDone ? "match-over" : "round-over";
  say(text);
  render();
  if (matchDone) setTimeout(showEnd, 1100);
}

function showEnd() {
  const won = state.playerWins >= WIN_ROUNDS;
  $("end-icon").textContent = won ? "🎉🏮" : "🌑";
  $("end-title").innerHTML = won ? "You win <em>the night!</em>" : "The Spirit <em>wins…</em>";
  $("end-score").textContent = `Final score — You ${state.playerWins} : ${state.spiritWins} Lantern Spirit`;
  $("end-text").textContent = won
    ? "Every lantern in the sky is lit, and they are all yours. Beautiful nerve."
    : "Your lanterns dim one by one. The Spirit bows — and waits for your rematch.";
  lanternRow($("end-lanterns"), won ? WIN_ROUNDS : state.playerWins);
  $("end-veil").hidden = false;
  if (won) sfx.playMatchWin();
}

// Returns true when a shield ward just saved this hand from bursting.
function shieldSave(hand, who) {
  if (!isBust(hand) || !hasUnusedShield(hand, state.shieldSpent[who])) return false;
  state.shieldSpent[who] = true;
  hand.push(wardCard());
  sfx.playShieldSave();
  return true;
}

function settle() {
  const mine = scoreOf(state.player);
  const theirs = scoreOf(state.spirit);
  if (isBust(state.spirit)) {
    finishRound("player", `The Spirit bursts at ${rawTotal(state.spirit)}! Your ${mine} takes the round. +1 ✦ glow.`);
  } else if (mine > theirs) {
    finishRound("player", `You ${mine}, Spirit ${theirs} — closer to the light. Round yours! +1 ✦ glow.`);
  } else if (theirs > mine) {
    finishRound("spirit", `You ${mine}, Spirit ${theirs} — the Spirit takes this round.`);
  } else {
    finishRound("draw", `Both on ${mine}. The lanterns sway, nobody scores.`);
  }
}

function spiritTurn() {
  state.phase = "spirit";
  state.revealed = true;
  say("You stand. The Spirit flips its hidden card and counts…");
  render();
  const step = () => {
    const mood = spiritMood();
    const raw = rawTotal(state.spirit);
    const bluffStand = mood === MOODS.curious && raw === 15 && Math.random() < 0.3;
    if (raw < mood.standAt && !bluffStand) {
      const card = takeCard();
      state.spirit.push(card);
      sfx.playDraw();
      if (shieldSave(state.spirit, "spirit")) {
        say("The Spirit bursts — but its Shield cuts 5 and saves it!");
      } else {
        say(`The Spirit draws ${describeCard(card)} and sits on ${scoreOf(state.spirit)}.`);
      }
      render();
      setTimeout(step, 720);
    } else {
      settle();
    }
  };
  setTimeout(step, 760);
}

/* ---------------- player actions ---------------- */

function playerDraw() {
  if (state.phase !== "player") return;
  const card = takeCard();
  state.player.push(card);
  omen("");
  if (card.kind === "pip") sfx.playDraw(); else sfx.playSpecial();
  if (card.kind === "moon") peekAtNext("🌙 The Moon shows you the future.");
  if (shieldSave(state.player, "player")) {
    say(`Burst! But your Shield cuts 5 — you are back on ${scoreOf(state.player)}. Draw again, or stand?`);
    render();
    return;
  }
  if (isBust(state.player)) {
    sfx.playBust();
    finishRound("spirit", `Burst at ${rawTotal(state.player)}! Your lanterns pop, and the Spirit takes the round.`);
    return;
  }
  const score = scoreOf(state.player);
  if (score === 21) say("Exactly 21 — a perfect ring of light. Stand now.");
  else if (score > 21) say(`Kindling carries you to ${score} without bursting. Stand and make the Spirit chase it.`);
  else say(`You drew ${describeCard(card)}. You are on ${score}. Feeling brave?`);
  render();
}

function playerStand() {
  if (state.phase !== "player") return;
  sfx.playStand();
  omen("");
  spiritTurn();
}

function playerPeek() {
  if (state.phase !== "player" || state.glow < PEEK_COST) return;
  state.glow -= PEEK_COST;
  sfx.playSpecial();
  peekAtNext("✦ You spend a glow to peek.");
  render();
}

function playerRewind() {
  if (state.phase !== "player" || state.glow < REWIND_COST
    || state.rewoundThisRound || state.player.length <= 2) return;
  state.glow -= REWIND_COST;
  state.rewoundThisRound = true;
  const removed = state.player.pop();
  sfx.playShieldSave();
  say(`↩ Rewound: ${describeCard(removed)} floats back into the night. You are on ${scoreOf(state.player)}.`);
  render();
}

function nextRound() {
  if (state.phase !== "round-over") return;
  state.round += 1;
  startRound();
}

/* ---------------- fireflies ---------------- */

function startFireflies() {
  const canvas = $("fireflies");
  const ctx = canvas.getContext("2d");
  let width = 0;
  let height = 0;
  const flies = Array.from({ length: 70 }, () => ({
    x: Math.random(), y: Math.random(),
    r: 0.8 + Math.random() * 1.9,
    drift: 0.00012 + Math.random() * 0.0003,
    phase: Math.random() * Math.PI * 2,
  }));
  const resize = () => {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  };
  resize();
  window.addEventListener("resize", resize);
  const frame = (time) => {
    ctx.clearRect(0, 0, width, height);
    for (const fly of flies) {
      fly.y -= fly.drift;
      if (fly.y < -0.02) { fly.y = 1.02; fly.x = Math.random(); }
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(time / 900 + fly.phase));
      const x = (fly.x + Math.sin(time / 2400 + fly.phase) * 0.008) * width;
      ctx.beginPath();
      ctx.arc(x, fly.y * height, fly.r, 0, Math.PI * 2);
      ctx.fillStyle = `rgba(255, 214, 120, ${0.75 * twinkle})`;
      ctx.shadowColor = "rgba(255, 190, 80, 0.9)";
      ctx.shadowBlur = 9;
      ctx.fill();
    }
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}

/* ---------------- wiring & screenshot staging ---------------- */

$("draw-btn").addEventListener("click", playerDraw);
$("stand-btn").addEventListener("click", playerStand);
$("peek-btn").addEventListener("click", playerPeek);
$("rewind-btn").addEventListener("click", playerRewind);
$("next-btn").addEventListener("click", nextRound);
$("start-btn").addEventListener("click", startMatch);
$("restart-btn").addEventListener("click", startMatch);
$("mute").addEventListener("click", () => {
  const nowMuted = sfx.setMuted(!sfx.isMuted());
  $("mute").textContent = nowMuted ? "🔇 Muted" : "🔊 Sound";
});

document.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (!$("title-veil").hidden || !$("end-veil").hidden) {
    if (key === "enter" || key === " ") startMatch();
    return;
  }
  if (key === "h") playerDraw();
  else if (key === "s") playerStand();
  else if (key === "p") playerPeek();
  else if (key === "r") playerRewind();
  else if (key === "enter") nextRound();
});

// Deterministic staged states for screenshots: ?shot=title|table|win|loss
function stageShot(name) {
  state.deck = buildDeck(() => 0.42);
  state.player = [pipCard(9, 0), pipCard(9, 4), specialCard("star"), specialCard("moon")];
  state.spirit = [pipCard(8, 1), pipCard(7, 2)];
  state.playerWins = 2;
  state.spiritWins = 1;
  state.round = 4;
  state.glow = 3;
  state.phase = "player";
  state.revealed = false;
  if (name === "title") {
    state.phase = "title";
    render();
    return;
  }
  $("title-veil").hidden = true;
  if (name === "table") {
    say("A pair of Embers kindles +2 and the Star flexes to 1: exactly 21. Stand and dare the Spirit to match it.");
    omen("🌙 The Moon shows you the future. The next card is 🔥 Ember Lantern, 4 points.");
    render();
  } else if (name === "win" || name === "loss") {
    state.revealed = true;
    state.phase = "match-over";
    if (name === "win") { state.playerWins = 3; state.spiritWins = 1; }
    else { state.playerWins = 1; state.spiritWins = 3; }
    say(name === "win" ? "You 21, Spirit 15 — the last lantern lights!" : "The Spirit's third lantern flares. The night is theirs.");
    render();
    showEnd();
  }
}

startFireflies();
const shot = new URLSearchParams(location.search).get("shot");
if (shot) {
  stageShot(shot);
} else {
  state.deck = buildDeck();
  state.player = [takeCard(), takeCard()];
  state.spirit = [takeCard(), takeCard()];
  render();
}
