# card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/Serendipity9093/card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/Serendipity9093/card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Nine Lanterns** — a trick-taking card duel on a night river. The Ferryman
will carry you across if your light outlasts his: you each start with 36
light, shown as a row of lanterns, and every round you must call your shot
before a card is played.

Each round a trump suit is lit (Ember, Tide, Grove or Star — a 48-card deck,
ranks 1–9 plus Herald 10, Keeper 11, Sovereign 12) and hands grow from 5
cards to 9. Study your hand and **bid exactly how many tricks you will
take**, optionally raising the **stake** to ×2 or ×3, which multiplies all
round damage both ways. Then play the tricks: follow suit if you can, trump
beats the led suit, the trick winner leads next. Hit your bid exactly and
the Ferryman loses 4 + 2×bid light; miss by k and *you* lose 3 + 2×k — so
the hardest plays are often the tricks you must carefully lose, shedding
dangerous high cards under his winners. The **9 of trump is the Ninth
Lantern**: win a trick with it to relight +3, or spend it to steal a trick
your bid cannot afford. The Ferryman bids from his own hand evaluation and
plays to his number — ducking, shedding, and trumping in — across three
difficulties (Calm, Standard, Fierce).

Everything is drawn in code: the moonlit river, floating lanterns and ferry
on canvas; pip layouts, court figures and suit emblems as inline SVG; sound
synthesised with WebAudio (mutable). No image assets, no network requests.
Fully keyboard-playable (← → choose, Enter play, 0–9 bid, S stake, H help,
M mute) as well as mouse, with a how-to-play sheet, round summaries,
win/loss screens with match stats, a saved crossing record, and
deterministic seeded deals (`?seed=`).

## Run it

Open `game/index.html` in a desktop browser — that's the whole game.

To produce the hand-in bundle (copies `game/` and `screenshots/` out and
writes `dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Screenshots are real renders of the game's own frozen `?shot=` scenes
(`shots.json` lists them): the title screen, bidding at stake ×2 with the
Ninth Lantern in hand, mid-trick against the Keeper of Grove with legal
cards lit, and the victory crossing.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
