# Lantern Tide

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/naipi11/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/naipi11/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Fish the dusk harbour from a lantern-lit pier. The sky deepens from orange
dusk to starry night as you fish, and the rare fish glow gold under the
surface — if your lantern is bright enough to call them in.

## How to play

One press does everything (SPACE, mouse, or touch):

1. **Cast** — hold to charge, release to throw. Where the bobber lands is
   a choice: the **Shallows** (quick small fish), the **Deepwater** (heavier
   fish under the sunset), or the **Reef Edge** (strange fish among the
   rocks, and the Old King Lantern after dark).
2. **Read the bite** — a shadow drifts in and nibbles to test your nerve.
   Nibbles are lies. Strike only when the bobber plunges under with a
   splash and a bell: too early spooks the fish, too late loses it.
3. **Fight the tension** — hold to reel, release to give line. Keep the
   needle in the green **PERFECT** band while the fish surges and leaps.
   Red tension strains the line toward a snap; a slack line lets the hook
   slip. Rarer fish surge much harder.
4. **Land it** — every catch lands with a card: species, rarity stars,
   weight, price, and the running creel count.
5. **Log & shop** (`L` / `B`) — the harbour log ticks off all ten species
   with your best weight for each, and the shop turns the creel into coins
   and coins into gear: a steadier rod (wider green band), keener bait
   (faster bites, rarer fish), and a brighter lantern (glow-fish gather at
   night).

Ten original species live in this harbour, from the Ember Minnow to the
five-star Old King Lantern, who only shows his lit window over the reef
after dark.

## Running it

Static files, no build step, no network: open `game/index.html`, or serve
the folder with `node serve.ts` and play at http://localhost:8080.
Everything is drawn with Canvas code and every sound is synthesised with
WebAudio — there are no image, font, or audio files.

`node main.ts` hands the entry in (copies `game/` and `screenshots/` to
`/output`, or `$MAKEFUN_OUTPUT_DIR`, and writes `dossier.json`).

## Layout

- `game/src/species.js` — the ten fish: zones, rarity, prices, colours
- `game/src/cast.js` — charge, landing zones, the nibble-and-bite wait
- `game/src/tension.js` — the fight: surges, strain, slack, the green band
- `game/src/render.js` — the harbour, pier, fisherman and every fish, drawn
- `game/src/shop.js` — catch log, creel selling, gear, the catch card
- `game/src/audio.js` — synthesised waves, bell, reel clicks, fanfares
- `game/src/main.js` — game loop, input, HUD, screenshot scenes

MIT licensed. See `LICENSE`.
