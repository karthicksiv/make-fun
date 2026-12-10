// Dev tool: run the model on the snapshot and print what the tests keep, the fitted figures, the timing
// and the top of the board. Usage: node exp5.cjs <model.js> <snapshot.json> [old-board.json]
const path = require('node:path'), fs = require('node:fs');
const M = require(path.resolve(process.argv[2]));
const snap = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const t0 = Date.now(), R = M.buildRadar(snap), ms = Date.now() - t0, c = R.model.check;
console.log(`buildRadar ${ms} ms | board ${R.board.length} | tokens ${c.n} | halves ${c.fit}/${c.test} | odds on ${c.odds.n}, halves ${c.odds.fit}/${c.odds.test}`);
console.log('VALUE  flat'.padEnd(22), 'x' + c.value.flat.each.toFixed(3), 'x' + c.value.flat.split.toFixed(3));
for (const s of c.value.ladder) console.log(('VALUE  ' + (s.term || 'size curve')).padEnd(22), 'x' + s.each.toFixed(3), 'x' + s.split.toFixed(3), s.kept ? 'kept' : 'not kept');
console.log('ODDS   base rate'.padEnd(22), c.odds.base.each.toFixed(4), c.odds.base.split.toFixed(4), 'hit', c.odds.base.hit.toFixed(3));
for (const s of c.odds.ladder) console.log(('ODDS   ' + (s.term || 'time with no token')).padEnd(22), s.each.toFixed(4), s.split.toFixed(4), 'hit', s.hit.toFixed(3), s.kept ? 'kept' : 'not kept');
console.log('kept value:', c.value.kept, '| kept odds:', c.odds.kept, '| miss x' + c.miss.toFixed(3), 'split x' + c.split.toFixed(3), '| band', c.band.map((e) => (10 ** e).toFixed(2)), '| holds', c.holds, 'of', c.test);
const v = R.model.value, o = R.model.odds;
console.log('value fit: a', v.a.toFixed(3), 'b', v.b.toFixed(3), Object.entries(v.slopes).map(([k, s]) => `${k} slope ${s.slope.toFixed(3)} mid ${s.mid.toFixed(3)}`).join(' '));
console.log('odds fit: a', o.a.toFixed(3), Object.entries(o.w).map(([k, w]) => `${k} ${w.toFixed(3)}`).join(' '), '| categories', Object.keys(o.cat).length, '| drift', R.model.drift);
const usd = (x) => '$' + (x >= 1e9 ? (x / 1e9).toFixed(2) + 'B' : (x / 1e6).toFixed(1) + 'M');
const old = process.argv[4] ? Object.fromEntries(JSON.parse(fs.readFileSync(process.argv[4], 'utf8')).rows.map((p) => [p.protocol ?? p.slug, p])) : {};
for (const r of R.board.slice(0, 14)) console.log(String(r.rank).padStart(3), `${r.lo}-${r.hi}`.padEnd(7), r.name.padEnd(26).slice(0, 26), usd(r.tvl).padStart(8), (r.chg === null ? '-' : r.chg.toFixed(1)).padStart(6), usd(r.ifLaunched).padStart(8), (r.odds * 100).toFixed(0).padStart(3) + '%', usd(r.implied).padStart(8), old[r.slug] ? `was #${old[r.slug].rank} ${usd(old[r.slug].implied_value_usd)}` : '');
const odds = R.board.map((r) => r.odds).sort((a, b) => a - b);
console.log('odds range', (odds[0] * 100).toFixed(0) + '%', 'to', (odds[odds.length - 1] * 100).toFixed(0) + '%', 'median', (M.median(odds) * 100).toFixed(0) + '%', '| rank-1 range', R.board[0].lo, R.board[0].hi, '| rank-50 range', R.board[49].lo, R.board[49].hi);
if (process.argv[4]) { const moved = R.board.map((r) => Math.abs(r.rank - (old[r.slug]?.rank ?? r.rank))); console.log('rank moves vs old board: median', M.median(moved), 'max', Math.max(...moved), '| top-20 overlap', R.board.slice(0, 20).filter((r) => old[r.slug]?.rank <= 20).length); }
