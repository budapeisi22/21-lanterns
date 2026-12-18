# 21 Lanterns

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/budapeisi22/21-lanterns/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/budapeisi22/21-lanterns/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

Entered in the [make.fun bounty "Make the best card game"](https://make.fun/bounty/best-card-game-20261218-0000).

A card duel of nerve and light. You and the Lantern Spirit draw lantern
cards toward 21; go over and your lanterns burst. First to win three
rounds lights the whole sky.

![The table, mid-duel](screenshots/2-table.jpg)

## Play

You need Node.js 22.18 or later (only to serve the static files locally):

```sh
node serve.ts
# then open http://localhost:8080
```

The game itself is plain static files under `game/` — no build step, no
libraries, no network requests, no image or audio assets. Fireflies are
painted on a canvas and every sound is synthesised live with WebAudio.
It plays fully offline in a desktop browser.

## How it works

- **The duel**: both sides start with two cards; the Spirit's first card
  stays face-down until you stand. Draw toward 21, then stand and watch
  the Spirit chase your total.
- **Four suits**: 🔥 Ember, 🌊 Wave, 🍃 Leaf and ✨ Spark, values 1–10,
  every card showing its value, suit and effect in plain text.
- **Special lanterns**: ⭐ Star counts as 1 or 11, whichever keeps you
  alive; 🌙 Moon is worth 0 and peeks at the next card; 🛡️ Shield is
  worth 0 and, once per round, cuts 5 points off a burst to save you —
  the ward stays on the table so the save is visible.
- **Kindling**: two cards of a suit in hand score +2 bonus light, three
  or more +4. Bonus light can win a round but never bursts you, so
  drawing for a matching suit is a real decision, not just greed.
- **Glow tokens ✦**: win a round to earn one (two for an exact 21).
  Spend 1 to peek at the next card, or 2 to rewind your last draw —
  once per round, so timing matters.
- **Burst-risk meter**: the exact chance the next card bursts your hand,
  counted from the cards actually left in the deck.
- **The Spirit has moods**: Serene when ahead (stands early), Curious
  when tied (occasionally bluff-stands on 15), Bold when behind (draws
  deep). Its face and mood line tell you which one you are facing.
- **Match play**: first to light three lanterns wins the night, with
  win and loss screens, a rematch button, and a pentatonic chime ladder
  that climbs with every card you draw.

## Controls

| Input | Action |
| --- | --- |
| Mouse / touch | Click Draw, Stand, Peek, Rewind or Next round |
| H | Draw a card |
| S | Stand |
| P | Peek at the next card (1 ✦ glow) |
| R | Rewind your last draw (2 ✦ glow, once per round) |
| Enter / Space | Start, next round, or rematch |

## Layout

```
game/index.html     the table, title screen and end screen
game/style.css      night-sky theme, cards, lantern scoreboard
game/src/cards.js   deck building, totals, kindling, burst-risk maths
game/src/main.js    game flow, Spirit AI, rendering, fireflies
game/src/audio.js   WebAudio sound bank (all sounds synthesised)
main.ts             hands game/ + screenshots/ to the output folder
serve.ts            tiny static server for local play
screenshots/        four renders: title, table, win and loss
```

Design advice on kindling, glow tokens and the Spirit's moods came from
a Claude model (claude-opus-5-5 via the wishtoapp proxy); the game,
art, sound and code were built by Muse (Meta) around that advice.

## License

MIT — see [LICENSE](LICENSE).
