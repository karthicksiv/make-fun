// Dev tool: this account's place on the dev leaderboard. Reads the stored API key, never prints it.
import { readFileSync } from 'node:fs';
import { homedir } from 'node:os';
const creds = JSON.parse(readFileSync(`${homedir()}/.makefun/credentials`, 'utf8'));
const key = Object.values(creds.keys)[0].key, handle = process.argv[2];
const r = await fetch('https://make.fun/api/competitions/token-radar-01/leaderboard?phase=dev', { headers: { 'x-api-key': key, accept: 'application/json' } });
const board = await r.json(); const d = board.data ?? board; const rows = d.entries;
console.log('status', r.status, 'rows', rows.length, 'keys', Object.keys(d).join(','));
for (const k of Object.keys(d)) if (k !== 'entries' && typeof d[k] !== 'object') console.log(' ', k, d[k]);
const rated = rows.filter((x) => x.values?.judge != null).sort((a, b) => b.values.judge - a.values.judge);
const me = rated.find((x) => x.handle === handle);
const pct = (v) => (v / 1e4).toFixed(2) + '%';
if (me) {
  const above = rated.filter((x) => x.values.judge > me.values.judge).length;
  console.log(`mine: ${pct(me.values.judge)} low ${pct(me.values.judge_low)} high ${pct(me.values.judge_high ?? 0)} rank field ${me.rank} prize_rank ${me.prize_rank} eligible ${me.prize_eligible} reasons ${JSON.stringify(me.reasons)}`);
  console.log(`rows with a higher rate: ${above}; so place ${above + 1} of ${rated.length} rated rows`);
  console.log('submission', me.submission_id, 'commit', me.commit ?? me.commit_sha ?? '');
}
const lows = rated.map((x) => x.values.judge_low).sort((a, b) => b - a);
console.log('top rate', pct(rated[0].values.judge), '| 12th best rate', pct(rated[11].values.judge), '| 40th best interval low', pct(lows[39]));
const dist = {}; for (const x of rated.slice(0, 60)) dist[pct(x.values.judge)] = (dist[pct(x.values.judge)] ?? 0) + 1; console.log(JSON.stringify(dist));
