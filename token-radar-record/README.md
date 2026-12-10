# Launch Radar: working record

Work in progress on the [`token-radar-01`](../token-radar-01) entry, kept here so that none of it lives on one machine only.

This folder is not part of the entry. `main.ts` never reads it, the dashboard never loads it, and it is left out of the commit that is submitted, so the entry make.fun judges is `token-radar-01/` and the root `main.ts` alone.

| Path | What it holds |
| --- | --- |
| `NOTES.md` | One dated entry per round: what was built, how it was checked, what the rules changed |
| `tools/` | The dev scripts the entry is checked with: the judge's view of the screenshots and source, the seven gate rows, overflow at every width, interaction tests |

Each round's work on the entry is a commit of its own that holds `token-radar-01/` without this folder; the top of `NOTES.md` names it. The commit after it puts this folder back.

The tools expect Node 22, Playwright with Chromium, and the bounty's kit. None of them is run by `main.ts`.
