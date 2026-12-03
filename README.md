# Grand Prix Puncak Neon

[![make.fun](https://make.fun/badge/best-racing-game-20261202-2000.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![rank](https://make.fun/badge/best-racing-game-20261202-2000/jawaddevisser-coder/makefun-racing-game-02-v2/rank.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)
[![reward](https://make.fun/badge/best-racing-game-20261202-2000/jawaddevisser-coder/makefun-racing-game-02-v2/reward.svg)](https://make.fun/bounty/best-racing-game-20261202-2000)

A night race on a mountain circuit, built for the
[best-racing-game-20261202-2000](https://make.fun/bounty/best-racing-game-20261202-2000)
bounty on make.fun. No library, no network — plain canvas 2D and the standard
library only.

## The race

The circuit is a mountain switchback you can recognise from one screenshot: a
climb to a bridge over a ravine, two hairpins across the north ridge, and a
tunnel down the west side back to the start. It is night, so the road is
edged in neon, the cars glow, and every car throws a headlight cone ahead of
it.

Five cars, five silhouettes, five ways of driving:

- **KOMET F1** — the slim open-wheeler, fastest on the straights.
- **BAYANG COUPE** — the low wedge, quickest out of a corner.
- **BISON TRUK** — the boxy pickup, heavy and unshaken.
- **PETIR GT** — the winged GT, glued to the asphalt.
- **ANGIN RALLY** — the tall hatch, the drift king.

The camera follows your car close, so speed is something you see: streaks at
the screen edges when you are flat out, smoke and skid marks when you drift,
a shake when you touch another car. Drifting fills the boost meter; a full
meter buys a burst on the next straight. The hairpins reward braking early —
arrive too hot and the mountain eats your lap.

## How to play

| Key | Does |
| --- | --- |
| ↑ / W | Throttle |
| ↓ / S | Brake / reverse |
| ← → / A D | Steer |
| Space | Drift (fills boost) |
| Shift | Boost (when the meter is full) |
| R | Back on the road |
| 1–5 / ← → | Pick a car on the title screen |
| Enter | Start the race |

3 laps, 5 drivers. The rivals rubber-band, so the field stays close to the
flag.

## Play it

```sh
node serve.ts
# open http://localhost:8080
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and
writes `dossier.json` with the vendored make.fun library.
