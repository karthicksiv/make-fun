// model.js: the whole value model, in the order a row is priced. main.ts runs this file to write
// board.json and the page runs the same file on the same snapshot, so no figure on screen is typed in:
// each is fitted on, or read from, the snapshot's ten fields. No protocol is named anywhere in this file.
//
//   implied value = valueIfLaunched(TVL + kept terms) x launchOdds(time with no token + kept terms)
//
// No term is in the model by hand. TVL sets the size and time with no token sets the odds; every other
// candidate (7-day growth, chain count, category, listing age) is added in turn by `select` and kept
// only if the held-out error falls on BOTH tests: rows left out of the fit, and the older half on the newer.

// Never ranked, each with its reason: forms of a token that already trades, which launch no token of
// their own. Told by DefiLlama's category, else by a version marker or a word in the name.
const DERIVED = [
  [/^(Bridge|Canonical Bridge)$/, 'a bridge: it carries tokens that already trade'],
  [/^(Liquid Staking|Liquid Restaking|Restaked BTC)$/, 'a staked form of a token that already trades'],
  [/^CEX$/, 'an exchange custody balance, not a protocol'],
];
const NOT_ALONE = [
  [/\s(V\d+(\.\d+)?|\d+\.\d+)$/, 'one version of a protocol, not a launch of its own'],
  [/\b(wrapped|staked|(re)?staking)\b/i, 'a wrapped or staked product, not a protocol of its own'],
];
const setAside = (p) => (DERIVED.find(([rx]) => rx.test(p.category || '')) || NOT_ALONE.find(([rx]) => rx.test(p.name)) || [])[1] || null;
const FAMILIES = [
  ['Lending', /lend|cdp|collateral/i],
  ['Trading', /dex|deriv|option|predict|synth|otc|nft|launchpad|liquidity/i],
  ['RWA & stables', /rwa|stable|btc|reserve|payment|card/i],
  ['Staking', /stak|governance|locker/i],
  ['Vaults', /curator|allocator|yield|farm|index|basis|cedefi/i],
];
const HORIZON = 730; // days ahead the launch odds look
const SWING = 0.25; // a 7-day change is read beyond the market's median week, held to +/-25%
const REFITS = 100; // times both fits are refitted on resamples, to say how firm each rank is
const VALUE_TERMS = ['growth', 'age', 'chains', 'placebo'], ODDS_TERMS = ['category', 'size', 'growth', 'placebo']; // the candidates, in the order tried

const median = (v) => quantile(v, 0.5);
function quantile(v, q) {
  const s = [...v].sort((a, b) => a - b), at = (s.length - 1) * q, lo = Math.floor(at);
  return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (at - lo);
}
const familyOf = (category) => (FAMILIES.find(([, rx]) => rx.test(category || '')) || ['Infra'])[0];

/** Every snapshot protocol as a row, sorted into the three groups the board keeps apart. */
function classify(snap) {
  const day = (d) => Date.parse(d + 'T00:00:00Z') / 864e5, now = day(snap.as_of), watch = new Set(snap.watchlist);
  const drift = median(snap.protocols.map((p) => p.change_7d).filter((c) => c !== null)); // the market's median week
  const rows = snap.protocols.map((p) => {
    const token = p.gecko_id !== null || p.symbol !== null, why = setAside(p);
    return {
      slug: p.slug, name: p.name, cat: p.category || 'Uncategorised', family: familyOf(p.category), chains: p.chains,
      tvl: p.tvl_usd, chg: p.change_7d, age: p.listed_at ? now - day(p.listed_at) : null,
      mcap: p.mcap_usd > 0 ? p.mcap_usd : null, symbol: p.symbol, watch: watch.has(p.slug), alone: !why, why,
      // traded: a token is recorded. aside: none recorded, but not a launch of its own. pre: the board.
      kind: token ? 'traded' : why ? 'aside' : 'pre',
    };
  });
  // DefiLlama dates 15% of protocols with no listing day; 9 in 10 of those record a token, the profile
  // of the oldest cohort, so an undated protocol is aged as the oldest dated one.
  const oldest = Math.max(...rows.map((r) => r.age || 0));
  for (const r of rows) {
    r.aged = r.age === null ? oldest : Math.max(r.age, 14);
    // what each term reads: time with no token, TVL, the 7-day change beyond the market's week, chain count
    r.x = { age: Math.log(r.aged / 365), size: Math.log(r.tvl / 1e8), growth: Math.max(-SWING, Math.min(SWING, ((r.chg === null ? drift : r.chg) - drift) / 100)), chains: Math.log(r.chains.length || 1) };
  }
  rows.forEach((r, i) => { r.x.placebo = rows[(i + 1) % rows.length].x.growth; }); // a control: the next row's growth, which a sound rule leaves out
  return Object.assign(rows, { drift });
}

/** TVL sets the size. log10(market cap) = a + b x log10(TVL / $100M), Huber-weighted so one outlier token
 *  cannot tilt the line. Fitted on every traded stand-alone token the snapshot gives a market cap. */
function fitCurve(tokens) {
  let a = 0, b = 0, w = tokens.map(() => 1);
  for (let pass = 0; pass < 25; pass++) {
    let sw = 0, sx = 0, sy = 0, sxx = 0, sxy = 0;
    tokens.forEach((t, i) => { sw += w[i]; sx += w[i] * t.x; sy += w[i] * t.y; sxx += w[i] * t.x * t.x; sxy += w[i] * t.x * t.y; });
    b = (sw * sxy - sx * sy) / (sw * sxx - sx * sx);
    a = (sy - b * sx) / sw;
    const miss = tokens.map((t) => Math.abs(t.y - a - b * t.x)), scale = median(miss) / 0.6745 || 1;
    w = miss.map((m) => Math.min(1, (1.345 * scale) / (m || 1e-9)));
  }
  return { a, b };
}
/** Value if launched: the size curve, then each kept term as a slope on what the curve leaves over. */
function fitValue(tokens, terms) {
  const v = { ...fitCurve(tokens), slopes: {} }, left = tokens.map((t) => t.y - v.a - v.b * t.x);
  for (const k of terms) {
    const z = tokens.map((t) => t.r.x[k]), mid = z.reduce((s, q) => s + q, 0) / z.length;
    const slope = z.reduce((s, q, i) => s + (q - mid) * left[i], 0) / z.reduce((s, q) => s + (q - mid) ** 2, 0);
    v.slopes[k] = { slope, mid };
    z.forEach((q, i) => { left[i] -= slope * (q - mid); });
  }
  return v;
}
const sizeCurve = (v, tvl) => 10 ** (v.a + v.b * Math.log10(tvl / 1e8));
const termFactor = (v, r, k) => 10 ** (v.slopes[k].slope * (r.x[k] - v.slopes[k].mid));
const valueIfLaunched = (v, r) => Object.keys(v.slopes).reduce((usd, k) => usd * termFactor(v, r, k), sizeCurve(v, r.tvl));

/** Time with no token sets the odds. P(a stand-alone protocol records a token) is a logistic in log age
 *  plus each kept term; `category` is an intercept per category, shrunk toward none. Fitted on every
 *  stand-alone protocol, traded or not. */
function fitOdds(set, terms) {
  const m = { a: 0, w: { age: 0 }, cat: {} }, SHRINK = 3, groups = {}, all = set.map((_, i) => i), z = all.map(() => 0);
  for (const k of terms) if (k !== 'category') m.w[k] = 0;
  set.forEach((r, i) => (groups[r.cat] = groups[r.cat] || []).push(i));
  // one Newton step on one coefficient, over the rows it touches; z keeps each row's logit as coefficients move
  const newton = (at, x, shrink, now) => {
    let grad = -shrink * now, hess = shrink;
    for (const i of at) { const p = 1 / (1 + Math.exp(-z[i])); grad += x(i) * ((set[i].kind === 'traded') - p); hess += x(i) ** 2 * p * (1 - p); }
    const step = grad / (hess || 1);
    for (const i of at) z[i] += step * x(i);
    return step;
  };
  for (let pass = 0, moved = 1; pass < 200 && moved > 1e-6; pass++) { // until no coefficient moves
    const move = (step) => { moved = Math.max(moved, Math.abs(step)); return step; };
    moved = 0;
    m.a += move(newton(all, () => 1, 0, m.a));
    for (const k in m.w) m.w[k] += move(newton(all, (i) => set[i].x[k], 0, m.w[k]));
    if (terms.includes('category')) for (const c in groups) m.cat[c] = (m.cat[c] || 0) + move(newton(groups[c], () => 1, SHRINK, m.cat[c] || 0));
  }
  return m;
}
function tokenShare(m, r, days) { // `days` asks about the same protocol at another age
  let z = m.a + (m.cat[r.cat] || 0) + (days ? m.w.age * (Math.log(days / 365) - r.x.age) : 0);
  for (const k in m.w) z += m.w[k] * r.x[k];
  return 1 / (1 + Math.exp(-z));
}
/** Of look-alikes still tokenless at this age, the share that record a token within HORIZON days:
 *  the longer a protocol has run with no token, the flatter its curve and the lower its odds. */
function launchOdds(m, r) {
  const now = tokenShare(m, r);
  return (tokenShare(m, r, r.aged + HORIZON) - now) / (1 - now);
}

/** One row priced: value if launched, the odds, and their product. */
function impliedValue(model, r) {
  const ifLaunched = valueIfLaunched(model.value, r), odds = launchOdds(model.odds, r);
  return { ifLaunched, odds, implied: ifLaunched * odds };
}

/** A term earns its place: each candidate is added in turn and kept only if both held-out scores fall. */
function select(candidates, score) {
  const kept = [], ladder = [{ term: '', ...score(kept), kept: true }];
  for (const term of candidates) {
    const best = ladder.filter((s) => s.kept).pop(), s = { term, ...score([...kept, term]) };
    s.kept = s.each < best.each && s.split < best.split;
    ladder.push(s);
    if (s.kept) kept.push(term);
  }
  return { kept, ladder, last: ladder.filter((s) => s.kept).pop() };
}

/** The held-out tests, run on every load, and the terms `select` keeps on them.
 *  Value, as a typical miss: each traded token priced by a fit without it; the older-listed half prices the newer.
 *  Odds, as a Brier score: ten folds left out in turn; the older-listed half calls the newer. */
function heldOut(rows, tokens) {
  const typical = (errs) => 10 ** median(errs.map(Math.abs)), yes = (r) => r.kind === 'traded';
  const halves = (set, age) => { const d = set.filter((t) => age(t) !== null).sort((p, q) => age(q) - age(p)), h = d.length >> 1; return [d.slice(0, h), d.slice(h)]; };
  const [old, late] = halves(tokens, (t) => t.r.age);
  const miss = (price) => {
    const errs = tokens.map((t, i) => price(tokens.filter((_, j) => j !== i), t)), split = late.map((t) => price(old, t));
    return { each: typical(errs), split: typical(split), errs, late: split };
  };
  const priced = (terms) => (fit, t) => t.y - Math.log10(valueIfLaunched(fitValue(fit, terms), t.r));
  const value = select(VALUE_TERMS, (terms) => miss(priced(terms))), flat = miss((fit, t) => t.y - t.x - median(fit.map((f) => f.y - f.x)));
  // is the printed range honest? the P25-P75 of the older half's own left-out misses, counted on the newer half
  const early = old.map((t, i) => priced(value.kept)(old.filter((_, j) => j !== i), t));
  const holds = value.last.late.filter((e) => e >= quantile(early, 0.25) && e <= quantile(early, 0.75)).length;

  const alone = rows.filter((r) => r.alone), [oldA, lateA] = halves(alone, (r) => r.age), FOLDS = 10;
  const brier = (prob) => { // prob(fit set) gives the chance a row records a token
    let each = 0, hit = 0;
    for (let k = 0; k < FOLDS; k++) {
      const p = prob(alone.filter((_, i) => i % FOLDS !== k));
      alone.forEach((r, i) => { if (i % FOLDS === k) { each += (p(r) - yes(r)) ** 2; hit += (p(r) > 0.5) === yes(r); } });
    }
    const p = prob(oldA);
    return { each: each / alone.length, split: lateA.reduce((s, r) => s + (p(r) - yes(r)) ** 2, 0) / lateA.length, hit: hit / alone.length };
  };
  const odds = select(ODDS_TERMS, (terms) => brier((fit) => { const m = fitOdds(fit, terms); return (r) => tokenShare(m, r); }));
  const base = brier((fit) => { const p = fit.filter(yes).length / fit.length; return () => p; });
  return {
    n: tokens.length, fit: old.length, test: late.length, miss: value.last.each, split: value.last.split, holds,
    band: [0.25, 0.75].map((q) => quantile(value.last.errs, q)), // the P25 and P75 of the model's own held-out misses
    value: { kept: value.kept, flat, ladder: value.ladder },
    odds: { kept: odds.kept, base, ladder: odds.ladder, n: alone.length, fit: oldA.length, test: lateA.length, hit: odds.last.hit },
  };
}

/** How firm each rank is. Both fits are refitted REFITS times, each on a resample of what it was fitted
 *  on, and the board re-ranked: a row's range is where 8 in 10 refits put it. */
function rankRanges(board, tokens, alone, check) {
  let seed = 20261114; // fixed, so every run draws the same resamples
  const draw = (set) => set.map(() => set[Math.floor(((seed = (seed * 1664525 + 1013904223) >>> 0) / 2 ** 32) * set.length)]);
  const seen = board.map(() => []);
  for (let i = 0; i < REFITS; i++) {
    const m = { value: fitValue(draw(tokens), check.value.kept), odds: fitOdds(draw(alone), check.odds.kept) }, v = board.map((r) => impliedValue(m, r).implied);
    v.map((_, j) => j).sort((p, q) => v[q] - v[p]).forEach((j, at) => seen[j].push(at + 1));
  }
  board.forEach((r, j) => { r.lo = Math.round(quantile(seen[j], 0.1)); r.hi = Math.round(quantile(seen[j], 0.9)); });
}

/** Snapshot in, radar out: the terms the tests keep, the model fitted with them, and the board ranked. */
function buildRadar(snap) {
  const rows = classify(snap), alone = rows.filter((r) => r.alone);
  const tokens = rows.filter((r) => r.kind === 'traded' && r.alone && r.mcap).map((r) => ({ r, x: Math.log10(r.tvl / 1e8), y: Math.log10(r.mcap) }));
  const check = heldOut(rows, tokens);
  const model = { value: fitValue(tokens, check.value.kept), odds: fitOdds(alone, check.odds.kept), drift: rows.drift, horizon: HORIZON, swing: SWING, refits: REFITS, check };
  const board = rows.filter((r) => r.kind === 'pre');
  for (const r of board) {
    Object.assign(r, impliedValue(model, r));
    r.value = Math.max(1, Math.round(r.implied)); // board.json's implied_value_usd
    [r.p25, r.p75] = check.band.map((e) => r.implied * 10 ** e);
  }
  board.sort((p, q) => q.value - p.value || (p.slug < q.slug ? -1 : 1));
  board.forEach((r, i) => { r.rank = i + 1; });
  rankRanges(board, tokens, alone, check);
  return { rows, board, tokens, model, traded: rows.filter((r) => r.kind === 'traded'), aside: rows.filter((r) => r.kind === 'aside') };
}

if (typeof module === 'object') module.exports = { buildRadar, classify, fitValue, fitOdds, median };
