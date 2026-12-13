[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/anisakansa/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/anisakansa/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

# Danau Senja — Twilight Lake Fishing

An original fishing game for the [make.fun best fishing game bounty](https://make.fun/bounty/best-fishing-game-20261213-1200). You are an angler on a wooden dock at a mountain lake at dusk. Pick a spot, cast, watch the bobber, hook at the exact moment of the bite, and reel the fish in without snapping the line. Three days, one lake, ten species — and a tackle shop between days that shows what each day was worth.

## How to play

- **1 / 2 / 3** — pick a fishing spot: Shallows, Deep Water, or Lily Pads.
- **Click the water or press Space** — cast.
- **Wait** — the bobber wiggles on nibbles; only the hard dip is a real bite.
- **Space / click on HOOK NOW!** — hook the fish (too early or too late and it is gone).
- **Hold Space (or the mouse button) to reel, release to ease off** — keep the line tension in the green. Too much tension snaps the line; too much slack and the fish slips off.
- **P / Esc** — pause.

## What is in the lake

10 original species, each with its own spot, time of day, weight range and price per kilo:

| Species | Spot | Bites | Price/kg |
| --- | --- | --- | --- |
| Common Carp | Shallows | any time | $4 |
| Blue Tilapia | Shallows | day, dusk | $6 |
| Sunset Gourami | Lily Pads | any time | $8 |
| River Catfish | Deep Water | any time | $7 |
| Stripe Snakehead | Deep Water | dawn, day | $11 |
| Silver Pangasius | Deep Water | any time | $9 |
| Giant Lake Eel | Deep Water | night | $14 |
| Golden Arowana | Lily Pads | dusk, night | $38 |
| Rainbow Koi | Shallows | dawn | $42 |
| Lake Dragonfish | Deep Water | night | $30 |

Rarer fish fight harder and need better bait: tier 2 unlocks with Worms & Corn, tier 3 with Golden Lures. Each day the fish pull harder; days run dawn → day → dusk → night, and the sky, water and bite table follow the light.

## The shop

Between days the shop opens with the day's catch log — every fish, its weight and its value, and the day's total — plus three upgrade tracks: Rod (longer casts, stronger line), Reel (faster, steadier reeling) and Bait (rarer species). After day 3 the final tally shows the whole trip: total earned, fish caught, biggest catch and the full log.

## Verification (local, deterministic)

- Seeded RNG (`?seed=N` fixes the day; `?seed=1` is the screenshot seed) — no wall-clock or unseeded random in the submitted program; the game runs on a fixed 1/60 s step.
- Headless playtest, 5 seeds, one full day each: 5 catches/day, day value $44–$49, 0 snapped lines, 0 escapes, 0 misses.
- `main.ts` run twice with different `MAKEFUN_OUTPUT_DIR` values: byte-identical output.
- Screenshots are real renders of this code in headless Chrome (`?shot=start|cast|fight|shop&seed=1`), 1280×720, each under 256 KiB.
- No network requests: static files under `game/` only, no libraries.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

## License

MIT — see [LICENSE](LICENSE).
