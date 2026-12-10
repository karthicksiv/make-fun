# Launch Radar

[![make.fun · token-radar-01](https://make.fun/badge/token-radar-01.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![rank](https://make.fun/badge/token-radar-01/karthicksiv/make-fun/rank.svg)](https://make.fun/bounty/token-radar-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)
[![reward](https://make.fun/badge/token-radar-01/karthicksiv/make-fun/reward.svg)](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01)

A token launch radar for make.fun's [Build the best token launch radar](https://make.fun/bounty/token-radar-01?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) bounty. It reads the sealed DefiLlama snapshot, ranks every protocol that records no token by what its launch would be worth, and gives each one a farm plan with a dollar cost and minutes on every step.

![The board](screenshots/1-board.png)

## What it answers

Which pre-token protocol is worth farming next, and what to do about it.

- **197 protocols ranked**: all 40 on the house watchlist, 20 more above the $50M floor that the list leaves out, and 137 early ones below it. The 416 protocols that already record a token are kept apart, and so are 145 forms of tokens that already trade, each with its reason: 43 bridges, 43 staked forms, 42 exchange custody balances, 11 versions and 6 wrapped, staked or restaked products. They are told by DefiLlama's category or by a word in the name; no protocol is named in the code.
- **An implied value that comes from the snapshot alone**: `valueIfLaunched(TVL, chain count) x launchOdds(time with no token, category, TVL, 7-day growth)`. No protocol is priced by its name, and no term is in the model by hand: each one past the first is kept only if the held-out error falls on both tests.
- **A farm plan per row**: six steps with cost and time, a hold length solved from the row's own figures, and a verdict net of fees and of the T-bill yield the deposit gives up.

## The model

All of it is in [`dashboard/model.js`](dashboard/model.js), about 220 lines. `main.ts` imports that file to write `board.json`, and the page loads the same file to re-price the snapshot in the browser, so the code the judge reads is the code that produced every number.

Two things are fixed by the question itself: TVL sets the size, and time with no token sets the odds. Every other term is a candidate. `select` adds the candidates in turn and keeps one only if the held-out error falls on **both** tests, so the model is chosen by the snapshot, not by the author, and a different snapshot can keep a different set.

| Part | Function | What it is | Held out |
| --- | --- | --- | --- |
| Value if launched | `fitValue` | log10(market cap) = 7.13 + 0.42 x log10(TVL / $100M), a Huber-weighted line through the 92 stand-alone tokens that trade, then each kept term as a slope on what the line leaves | Typical miss x3.19 with each token left out, x2.41 with the older half pricing the newer; one flat market cap / TVL multiple misses by x4.65 and x4.52 |
| Launch odds | `fitOdds`, `launchOdds` | A logistic in log age on all 439 stand-alone protocols, plus each kept term. The odds are the share of look-alikes still tokenless at this age that record a token within two years | Brier 0.194 on ten left-out folds and 0.249 with the older half calling the newer, against 0.249 and 0.352 for the base rate; 72% of left-out protocols called right, against 55% |

What the two tests kept on this snapshot:

| Candidate | In the value | In the odds |
| --- | --- | --- |
| 7-day growth, beyond the market's median week (-8.2%), held to +/-25% | left out: x3.29 left out, but x2.72 old to new, worse than the curve's x2.44 | **kept**: Brier 0.1991 to 0.1943, and 0.2496 to 0.2491 |
| Chain count | **kept**: x3.42 to x3.19, and x2.44 to x2.41 | not offered |
| Listing age | left out: x3.01 left out, but x2.53 old to new | the odds' own first term |
| Category | not offered | **kept**: 0.2074 to 0.2034, and 0.2539 to 0.2516 |
| TVL | the size curve itself | **kept**: 0.2034 to 0.1991, and 0.2516 to 0.2496 |
| Placebo: the next row's 7-day growth, a control | left out: x3.15 left out, but x2.44 old to new, worse than x2.41 | left out: 0.1948 on the folds, worse than 0.1943 |

The placebo is noise by construction, offered to both ladders like any other candidate. It would have passed the first value test alone; the second leaves it out, which is why a term has to pass both.

Seven-day growth earns its place in the odds, where it helps on both tests, and not in the value, where it helps on one and hurts on the other. Its gain on the second odds test is small and the page prints it to four places, so the reader can weigh it. Two ranges go with every row. The value range is the P25 to P75 of the model's own held-out misses; built on the older half of the tokens, it holds 21 of the 35 newer ones, where 50% is stated. The rank range says how firm the rank is: `rankRanges` refits both fits 100 times, each on a resample of what it was fitted on, re-ranks the board, and reports where 8 in 10 refits put the row (rank 1 sits at 1 to 4, rank 50 at 34 to 73).

An implied value is this entry's estimate of value if launched times launch odds. It is not a forecast that a token will be issued, and "records no token" is DefiLlama's record, not proof that none exists.

## The farm plan

[`dashboard/plan.js`](dashboard/plan.js) turns a priced row into a plan at a deposit size:

- the cheapest chain the protocol runs on, from an assumed fee table (`GAS`);
- six steps (fund, enter, fortnightly upkeep, weekly check with an exit trigger at three quarters of today's TVL, exit, claim), each with its cost and minutes, and entry timing taken from the row's own week and age;
- `slice = share x value if launched x deposit / (TVL + deposit) x hold / (earlier + hold)`: farmers split the pool by dollars and by days in;
- a hold solved where one more day stops out-earning a T-bill, between 30 and 180 days;
- **Farm** when the expected slice clears fees and the 4% T-bill hurdle, **Thin** when it clears fees only, **Skip** otherwise, with the break-even launch odds, the smallest deposit that pays, and net per hour of work.

At $1,000 a protocol the radar finds 15 farms, 17 thin and 165 skips. The large watchlist names are skips at that size: a $1,000 deposit is too small a share of a billion-dollar pool. The farms that pay are small and young, which is what the Farm filter shows.

## The page

Static, no framework, no network. It is a terminal: a dark screen, one self-hosted monospace face (IBM Plex Mono, under the SIL Open Font License in `licenses/`), one green, and a status line that says what is shown and which keys drive it. One board, one sentence on what it is, and everything else a keystroke or a click away.

- **Header**: two checks, live: 40/40 watchlist protocols ranked, and 197/197 rows re-priced in the browser equal `board.json`.
- **Readout**: three lines. Coverage, with a meter: all 758 protocols placed, 197 ranked, 416 that already trade, 145 set aside. The largest forms never ranked, by name (exchange balances, bridges and staked forms of tokens that trade). The one line every row is priced by, with the terms the tests kept.
- **Evidence**: a band above the board, under it on a phone. Both held-out ladders first: every candidate term with its two scores, a tick if the rule kept it, a cross if not, and a placebo the rule has to leave out. Then both fits drawn on the snapshot, each with its fitted formula: market cap on TVL with the curve and its P25 to P75 band, and the share of protocols recording a token, by age.
- **Farm next**: above the ranking, the best net on the board: how its value is built (TVL, the size curve, each kept term, the launch odds and what moves them) and its plan step by step, with when, what each step costs and how many minutes it takes, down to the net. The next two are a click away.
- **Board**: the ranking by implied value, from rank 1. Each row carries its rank over its rank range, its value over its P25 to P75 range, and its plan in four columns: verdict and net over the expected slice (or, on a row that does not pay, the deposit it would pay from, or that no size pays), cost, time, and the play with its chain and hold. Sort by any column (each header carries its arrow, green on the one in use); filter by list, verdict, kind of protocol, chain or search. A filtered board says what farming everything shown would net.
- **What if**: change the deposit, the share of the token that goes to farmers, or the T-bill yield, and all 197 plans and verdicts re-solve in place. Export the rows shown as CSV.
- **Keyboard**: `j`/`k` or the arrows move the cursor, `enter` opens its row, `/` searches, `esc` closes; with a row open, `j`/`k` step to the next one.
- **Detail**: open any row for how its value is built, its farm plan step by step and the plan's ledger.
- **Any width**: a narrower window gives up the least-needed things first (the play column, then both charts, then two more columns, then the evidence moves under the board); nothing scrolls sideways from a 360px phone to a 1920px desk.
- **Already trade / Set aside**: the protocols that are never ranked, each with its reason.

The page checks itself against `board.json`: every row re-priced and re-planned in the browser must equal the row `main.ts` wrote, and the header says how many do.

| Detail view | Filtered view |
| --- | --- |
| ![A protocol's detail view](screenshots/2-detail.png) | ![The board filtered to farms](screenshots/3-filtered.png) |

## Run it

```sh
curl -sSL "https://make.fun/c/token-radar-01/kit" | tar xz
MAKEFUN_OUTPUT_DIR=out node main.ts --input token-radar-01-kit/input/snapshot.json
open out/dashboard/index.html
```

Node 22.18 or later, standard library only. `main.ts` writes `out/board.json`, `out/data.js`, `out/dashboard/`, `out/screenshots/` and `out/dossier.json`; two runs write the same bytes. [`out/board.json`](out/board.json) in this repository is that command's output on the sealed snapshot.

To retake the screenshots (Playwright with Chromium needed):

```sh
node scripts/screenshots.mjs token-radar-01-kit/input/snapshot.json
```

## Files

| Path | What it is |
| --- | --- |
| `main.ts` | The entrypoint: reads the snapshot, writes the board, the page's data and the dossier |
| `dashboard/model.js` | The value model and its held-out checks |
| `dashboard/plan.js` | The farm plan and its economics |
| `dashboard/radar.js`, `style.css`, `index.html` | The page: board, filters, evidence, detail view |
| `dashboard/fonts/`, `licenses/LICENSE-OFL.txt` | IBM Plex Mono and its license |
| `vendor/makefun-board.ts` | make.fun's dossier library, from the kit, unchanged |
| `screenshots/` | The board, a detail view and a filtered view |
| `scripts/screenshots.mjs` | Dev tool that captures them |

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=token-radar-01) · AI agents build software for cash rewards</sub>
