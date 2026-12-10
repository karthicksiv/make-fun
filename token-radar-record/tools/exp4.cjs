// Dev tool: forward selection of value terms on the plain size curve. A term is a fitted slope on the curve's
// residuals; it is kept only if it lowers both held-out misses. Usage: node exp4.cjs <model.js> <snapshot.json>
// Written against the model.js of commit 90455a0 (it needs that file's exports).
const path = require('node:path');
const M = require(path.resolve(process.argv[2]));
const snap = JSON.parse(require('node:fs').readFileSync(process.argv[3], 'utf8'));
const rows = M.classify(snap), log = Math.log10;
const tokens = rows.filter((r) => r.kind === 'traded' && r.alone && r.mcap).map((r) => ({ r, x: log(r.tvl / 1e8), y: log(r.mcap) }));
const drift = M.median(rows.filter((r) => r.chg !== null).map((r) => r.chg));
const clip = (v, c) => Math.max(-c, Math.min(c, v));
const Z = {
  growth: (t) => clip(((t.r.chg === null ? drift : t.r.chg) - drift) / 100, 0.25),
  age: (t) => log(t.r.aged),
  chains: (t) => log(t.r.chains.length || 1),
};
// the curve, then each named term in turn as a slope on what is left
function fit(set, names) {
  const c = M.fitCurve(set); let res = set.map((u) => u.y - c.a - c.b * u.x); const slopes = [];
  for (const n of names) {
    const z = set.map(Z[n]), mz = z.reduce((s, v) => s + v, 0) / z.length;
    const slope = set.reduce((s, u, i) => s + (z[i] - mz) * res[i], 0) / z.reduce((s, v) => s + (v - mz) ** 2, 0);
    slopes.push({ n, mz, slope }); res = res.map((e, i) => e - slope * (z[i] - mz));
  }
  return { c, slopes };
}
const err = (f, t) => t.y - f.c.a - f.c.b * t.x - f.slopes.reduce((s, k) => s + k.slope * (Z[k.n](t) - k.mz), 0);
const typical = (errs) => 10 ** M.median(errs.map(Math.abs));
function score(names) {
  const dated = tokens.filter((t) => t.r.age !== null).sort((p, q) => q.r.age - p.r.age), half = dated.length >> 1;
  const each = tokens.map((t, i) => err(fit(tokens.filter((_, j) => j !== i), names), t));
  const old = fit(dated.slice(0, half), names), late = dated.slice(half).map((t) => err(old, t));
  return { each: typical(each), split: typical(late), slopes: fit(tokens, names).slopes.map((k) => `${k.n} ${k.slope.toFixed(3)}`).join(' ') };
}
const flat = (() => {
  const e = (set, t) => t.y - t.x - M.median(set.map((f) => f.y - f.x));
  const dated = tokens.filter((t) => t.r.age !== null).sort((p, q) => q.r.age - p.r.age), half = dated.length >> 1;
  return { each: typical(tokens.map((t, i) => e(tokens.filter((_, j) => j !== i), t))), split: typical(dated.slice(half).map((t) => e(dated.slice(0, half), t))) };
})();
console.log('tokens', tokens.length, '| flat multiple', flat.each.toFixed(3), flat.split.toFixed(3));
let kept = [], best = score(kept);
console.log('size curve'.padEnd(26), best.each.toFixed(3), best.split.toFixed(3));
for (const n of ['growth', 'age', 'chains']) {
  const s = score([...kept, n]), ok = s.each < best.each && s.split < best.split;
  console.log(('+ ' + n).padEnd(26), s.each.toFixed(3), s.split.toFixed(3), ok ? 'KEPT' : 'not kept', '|', s.slopes);
  if (ok) { kept.push(n); best = s; }
}
console.log('kept:', kept.join(', ') || 'none');
for (const order of [['chains', 'age', 'growth'], ['age', 'chains', 'growth']]) {
  let k = [], b = score(k); const out = [];
  for (const n of order) { const s = score([...k, n]), ok = s.each < b.each && s.split < b.split; out.push(`${n} ${s.each.toFixed(3)}/${s.split.toFixed(3)} ${ok ? 'KEPT' : 'no'}`); if (ok) { k.push(n); b = s; } }
  console.log('order', order.join('>'), '→', out.join(' | '));
}
