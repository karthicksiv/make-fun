// Dev tool: which extra terms help the launch odds on BOTH held-out tests (ten folds, and the older-listed
// half calling the newer half)? Usage: node exp3.cjs <model.js> <snapshot.json>
// Written against the model.js of commit 90455a0 (it needs that file's exports).
const path = require('node:path');
const M = require(path.resolve(process.argv[2]));
const snap = JSON.parse(require('node:fs').readFileSync(process.argv[3], 'utf8'));
const rows = M.classify(snap), alone = rows.filter((r) => r.alone);
const drift = M.median(rows.filter((r) => r.chg !== null).map((r) => r.chg));
const clip = (v, c) => Math.max(-c, Math.min(c, v));
const TERMS = {
  age: (r) => Math.log(r.aged / 365),
  chg: (r) => clip(((r.chg === null ? drift : r.chg) - drift) / 100, 0.25),
  size: (r) => Math.log(r.tvl / 1e8),
  chains: (r) => Math.log(r.chains.length || 1),
};
// logistic: intercept + named terms + a shrunk intercept per category, by coordinate Newton steps (as model.js does)
function fit(set, names, withCat = true, SHRINK = 3) {
  const m = { a: 0, w: Object.fromEntries(names.map((n) => [n, 0])), cat: {} }, groups = {};
  for (const r of set) (groups[r.cat] = groups[r.cat] || []).push(r);
  const p = (r) => prob(m, r, names);
  const newton = (rs, x, shrink, get, put) => {
    let g = -shrink * get(), h = shrink;
    for (const r of rs) { const q = p(r); g += x(r) * ((r.kind === 'traded') - q); h += x(r) ** 2 * q * (1 - q); }
    put(get() + g / (h || 1));
  };
  for (let pass = 0; pass < 60; pass++) {
    newton(set, () => 1, 0, () => m.a, (v) => { m.a = v; });
    for (const n of names) newton(set, TERMS[n], 0, () => m.w[n], (v) => { m.w[n] = v; });
    if (withCat) for (const c in groups) newton(groups[c], () => 1, SHRINK, () => m.cat[c] || 0, (v) => { m.cat[c] = v; });
  }
  return m;
}
const prob = (m, r, names) => 1 / (1 + Math.exp(-(m.a + names.reduce((s, n) => s + m.w[n] * TERMS[n](r), 0) + (m.cat[r.cat] || 0))));
function score(names, withCat) {
  const FOLDS = 10; let b = 0, h = 0;
  for (let k = 0; k < FOLDS; k++) {
    const m = fit(alone.filter((_, i) => i % FOLDS !== k), names, withCat);
    alone.forEach((r, i) => { if (i % FOLDS === k) { const q = prob(m, r, names), y = r.kind === 'traded'; b += (q - y) ** 2; h += (q > 0.5) === y; } });
  }
  const dated = alone.filter((r) => r.age !== null).sort((p, q) => q.age - p.age), half = dated.length >> 1;
  const m = fit(dated.slice(0, half), names, withCat), late = dated.slice(half);
  let b2 = 0, h2 = 0;
  for (const r of late) { const q = prob(m, r, names), y = r.kind === 'traded'; b2 += (q - y) ** 2; h2 += (q > 0.5) === y; }
  const full = fit(alone, names, withCat);
  return { fold: b / alone.length, foldHit: h / alone.length, wf: b2 / late.length, wfHit: h2 / late.length, w: full.w, n: alone.length, late: late.length };
}
const share = alone.filter((r) => r.kind === 'traded').length / alone.length;
console.log('stand-alone', alone.length, 'token share', share.toFixed(3), 'drift', drift);
const show = (label, names, withCat = true) => {
  const s = score(names, withCat);
  console.log(label.padEnd(34), 'ten-fold Brier', s.fold.toFixed(4), 'hit', (s.foldHit * 100).toFixed(1) + '%', '| old→new Brier', s.wf.toFixed(4), 'hit', (s.wfHit * 100).toFixed(1) + '%', '|', Object.entries(s.w).map(([k, v]) => `${k} ${v.toFixed(2)}`).join(' '));
};
show('base rate only', [], false);
show('age', ['age'], false);
show('age + category (the model now)', ['age']);
show('age + category + 7d change', ['age', 'chg']);
show('age + category + size', ['age', 'size']);
show('age + category + 7d + size', ['age', 'chg', 'size']);
show('age + category + 7d + size + chains', ['age', 'chg', 'size', 'chains']);
show('age + category + chains', ['age', 'chains']);
