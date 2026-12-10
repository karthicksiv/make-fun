# Rounds

## 2026-12-10

**Entry as submitted:** still commit `90455a0`. The commit to submit is now `9d8488a`, which holds the entry without this record folder; it replaces `bcb0930`.

**Built this round**

- A placebo in both ladders, tried last like any other candidate: the next row's 7-day growth. The rule leaves it out of the value (x3.15 with each token left out, better than the kept x3.19, but x2.44 old to new, worse than x2.41) and out of the odds (Brier 0.1948 on the folds, worse than 0.1943). The held-out pane now counts 4 of 8 tried as left out.
- A row that does not pay prints, under its verdict, the deposit it would pay from, or "no size pays"; a row that pays still prints its slice. At $1,000, 17 of the 182 rows that do not pay have such a deposit (about $1,100 to $30,000); for the other 165 no size pays.

**Checked**

- Three runs write identical bytes, from the root shim and from the folder; the seven gate rows pass; the dossier's source text is whole (65,415 of 65,536 bytes); the cover PNG is 511,262 bytes of the gate's 524,288.
- No sideways scroll on seven views at 42 widths; 29 interaction checks pass. One of them had the count of ladder rows typed in; it now expects the two placebo rows, both left out.
- The model fits in about 0.9 s with the two extra candidates (0.6 s before).
- The kit of 10 December, with a fresh transcript bundle: 14 pass, none fail on `bcb0930` and again on `9d8488a`, where 72.0% of counted lines are accounted for by the sessions.
- A blind panel of three on the cover of `bcb0930`, against the five covers then at the top of the dev board: first, first, first. All three said the costed, timed plan on the cover decided it. All three asked for a break-even deposit on the rows that read Skip, which `9d8488a` adds; two asked for larger held-out tables. `9d8488a` has not been panel-tested.

**Rules watched** (kit of 10 December)

- The competition file, the snapshot and the file that sets the judge's view are unchanged.
- `kit.json` now states the dossier's cap, 1,572,864 bytes; this entry's dossier is 1,255,573.
- An entry sent without a title is named with two generated words and a short code from its id.

**Carried over**

- The held-out tables are small on the cover.
- Whether a kept term should also have to hold its sign across refits.

## 2026-12-03

**Entry as submitted:** still commit `90455a0`. The commit to submit is now `bcb0930`, which holds the entry without this record folder; it replaces `29ad305` and `1c2a2d5`.

**Built this round**

- The farm to run next has a card of its own above the ranking: its value built up from TVL through the size curve, each kept term and the launch odds with what moves them, then its plan step by step. The table below it is the ranking alone, from rank 1.
- Type is a size larger (13px), secondary text brighter; phones keep the smaller size.
- The detail view's two per-protocol charts are gone; the evidence band draws both fits for the whole board. That made room under the source-text cap.
- The cover is 1440 by 1310.
- Every sortable header carries its arrow, green on the column in use (`bcb0930`). The farm-plan column gives way at 1320px instead of 1260px, and a phone shows the arrow on the sorted column only.

**Checked**

- Two runs write identical bytes, from the root shim and from the folder; the seven gate rows pass; the dossier's source text is whole (65,008 of 65,536 bytes); the cover PNG is 513,542 bytes of the gate's 524,288.
- No sideways scroll on seven views at 42 widths; 29 interaction checks pass.
- A blind panel of three on the cover of `1c2a2d5`, against four current leaders and an earlier benchmark: second, first, first. All three asked for the value build-up beside the plan and for larger, brighter type; two asked for the ranking to start at rank 1. This round's changes are those.
- The same panel on the cover of `29ad305`: third, first, first. Two asked for a sort arrow on every header, which `bcb0930` adds; it has not been panel-tested since.
- How firm each coefficient is across the 100 resampled refits: the size slope, and the odds' terms for age, TVL and 7-day growth, kept their sign in all 100; the value's chain-count term kept it in 74. Not yet shown on the page.

**Rules watched** (kit of 3 December)

- Nothing that touches this entry: the competition file, the snapshot and the judge's view sizes are unchanged.

**Carried over**

- Whether a kept term should also have to hold its sign across refits; chain count would then leave the value.
- The top rows are Skip at $1,000.

## 2026-12-01

**Entry as submitted:** still commit `90455a0`. The revision is commit `1c2a2d5` on this branch, which holds the entry without this record folder and is the commit to submit; the patches it replaced are no longer kept here. The repository was created again on 1 December and the whole history pushed back.

**Built this round**

- The board opens on the farm to run next: the best net on the board as a full row, its plan open under it (six steps, each with when, cost and minutes, then the sums and the net), the next two a click away. The ranking by implied value follows from rank 1.
- A plan's verdict and net, its cost, its time and its play are four sortable columns; they were one cell.
- The evidence is a full-width band above the board: both held-out ladders first, then both fits, each with its fitted formula under it. The side rail is gone, and so are three readout lines that repeated it.
- Secondary text is brighter and a little larger.
- The cover is 1440 by 1360.
- "Clear them" on an empty result now clears the kind filter too.

**Checked**

- Two runs write identical bytes, from the root shim and from the folder; the seven gate rows pass; the dossier's source text is whole (65,366 of 65,536 bytes); the cover PNG is 511,673 bytes of the gate's 524,288.
- No sideways scroll on seven views at 42 widths from 360px to 1920px.
- 29 interaction checks pass, rewritten for the new board.
- The kit of 1 December, on a tree holding the revision without this record folder: 13 pass, none fail; 72.2% of counted lines accounted for by the sessions. With the record folder in the tree the same check fails at 6%, because a patch file's lines count as unwritten: the commit that is submitted must not hold this folder.
- Two blind panels of three, six anonymised covers at one width. The cover of 26 November with the plan block: second, second, second. The reworked cover, before the last tightening (one pinned farm, brighter text): first, first, second.

**Rules watched** (kit level 91)

- From 3 December a session whose own system prompt is almost all the entrant's redaction is rejected, and a log with instructions cut by hand is not eligible for rewards. This entry's log goes up as the harness wrote it.
- A part the kit cannot carry may be declared with `--gap`; none applies here.
- The competition file and the snapshot are unchanged.

**Carried over**

- The reworked cover has not been panel-tested since the last tightening.
- One reviewer wanted more evidence on the cover: coverage of a wider range, and errors on the coefficients.

## 2026-11-26

**Entry as submitted:** still commit `90455a0`. This round's work is not in the entry: it is `patches/2026-11-26.patch`, which applies on that commit.

**Found this round**

- The judge is sent the cover whole, up to 1440 by 1440 pixels, and has been since kit level 20. The dev tools here had kept the first kit's 1024 by 640 box, so they understated what the judge can read on the cover and overstated the source text it is sent (28,356 bytes for the submitted entry, not 30,144). `tools/judgeimg.py` and `tools/judgeview.mjs` are corrected.
- The submitted model uses a 7-day term that helps on one held-out test and hurts on the other, and says so on its cover.

**Built this round**

- The model now picks its own terms. TVL sets the size and time with no token sets the odds; every other candidate is added in turn by `select` and kept only if the held-out error falls on both tests. On this snapshot the value keeps chain count and leaves out 7-day growth and listing age; the odds keep category, TVL and 7-day growth.
- Both ladders are on the page: each candidate with its two scores, a tick if kept, a cross if not. They replace the five-row tests table.
- The best farm's plan is spelled out above the board on a wide screen: six steps, each with when, cost and minutes, then the sums and the net.
- A name with "restaking" in it is set aside as a staked product, like "staking" already was: 197 ranked, 145 set aside (was 198 and 144).
- The separate Model tab is gone; the readout and the evidence panes carry what it held. On a phone the evidence now sits under the board instead of being hidden.
- The cover is 1440 by 1130, tall enough for the plan, the whole evidence rail and fourteen rows, and under the gate's 512 KiB as a PNG.

**Checked**

- Two runs write identical bytes, from the root shim and from the folder; the seven gate rows pass; the dossier's source text is whole (65,480 of 65,536 bytes).
- No sideways scroll on seven views at 42 widths from 360px to 1920px.
- 29 interaction checks pass. Six of them had the old counts typed in; they now read the counts from the page.
- The model fits in about 0.6 s (0.46 s before), after the odds fit was changed to track each row's logit and to stop when no coefficient moves.
- The kit's own check on the working tree with a fresh transcript bundle: 13 pass, none fail; 72.1% of counted lines are accounted for by the sessions (30% needed).
- A blind panel of three reviewers, shown six anonymised covers at one width, placed this cover second, second and third, before the plan was added above the board. All three named the same gap: no step-by-step plan with cost and time on the cover. That is what the plan block answers; it has not been re-tested yet.

**Rules watched** (kit of 26 November)

- From 20 November `thinking_own_work` rejects an entry whose deliverable was copied in from another entry or downloaded; reading other entries for reference stays a note. From 23 November it also rejects code that runs a program read from an environment secret.
- `thinking_committed`: a signed entry's transcripts must be the ones its signature names.
- A cloud session's `claude-code-remote` server may now be declared `builtin` in the run record.
- A placeholder word (auto, unknown, none) no longer declares a harness, model, provider or version.
- `main.ts` needs Node 22.18 or later; the grader runs 22.23.4.
- The competition file, the snapshot and the judge's view budget are unchanged.

**Carried over**

- Re-test the cover with the plan block against the same panel set.
- The top rows are all Skip at $1,000; the what-if row says why, but a reader sees a column of Skip first.

## 2026-11-19

**Entry as submitted:** commit `90455a0`. Nothing is held back: `token-radar-01/` on this branch is what make.fun holds.

**Submissions so far.** Every one won all 20 of its games against the house dashboards; the rate moves with the judge's margins.

| Received (UTC) | Commit | Rate | Fives | Fours | Threes |
| --- | --- | --- | --- | --- | --- |
| 18 Nov 08:59 | `faf0349` | 95.97% | 2 | 30 | 8 |
| 18 Nov 09:20 | `456e2e7` | 96.13% | 2 | 32 | 6 |
| 18 Nov 17:57 | `f4d7b66` | 96.36% | 2 | 35 | 3 |
| 18 Nov 20:41 | `dace430` | 96.60% | 3 | 36 | 1 |
| 19 Nov 04:30 | `1737d53` | 96.52% | 2 | 37 | 1 |
| 19 Nov 06:05 | `90455a0` | 96.21% | 2 | 33 | 5 |

The last three are one design; their spread is the judge's run-to-run noise, about three margin points in forty calls.

**Built this round**

- `rankRanges`: both fits refitted 100 times on resamples, each row given the range where 8 in 10 refits put it.
- The value range tested out of sample: built on the older half of the tokens, it holds 21 of the 35 newer (50% stated).
- The readout prints the fitted figures and names category beside time with no token in the odds.
- Header checks: watchlist ranked, rows equal to `board.json`.
- Each row shows the expected slice its net is taken from; the detail ledger spells the slice out.
- A kind-of-protocol filter.
- The what-if row says why the top of the board skips; the held-out note says what the 7-day carry's tests show.

**Checked**

- Two runs write identical bytes; the seven gate rows pass; the dossier's source text is whole (65,457 of 65,536 bytes).
- No sideways scroll on any view at 41 widths from 360px to 1920px.
- 29 interaction checks pass (keyboard, filters, sort, what-if, CSV, detail, tabs).

**Rules watched**

- From 18 November 12:00 UTC an entry may not mark its instruction files withheld.
- From 20 November 00:00 UTC an instruction file redacted whole counts as not uploaded. The bundle now carries five Apache-2.0 skill files whole, with the license, and ten with their name, description and a stated reason.
- The kit reached level 24 on 19 November; download it fresh before every bundle.
