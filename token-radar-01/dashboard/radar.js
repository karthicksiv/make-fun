// radar.js: the page. Every figure is computed in the browser, by model.js and plan.js, from data.js's snapshot.
const DATA = window.RADAR_DATA, app = document.getElementById('app');
const radar = DATA && buildRadar(DATA.snapshot), M = radar && radar.model, CHECK = M && M.check;
const state = { tab: 'pre', scope: 'all', verdict: 'any', family: '', chain: '', q: '', sort: 'rank', dir: 1, deposit: DEFAULTS.deposit, share: DEFAULTS.share, hurdle: HURDLE, open: '' };
const INITIAL = { ...state };
let planned = '', seal = null, cursor = 0; // cursor: the row the keyboard is on

const esc = (s) => String(s).replace(/[&<>']/g, (c) => `&#${c.charCodeAt(0)};`);
const pct = (v, digits = 0) => (v * 100).toFixed(digits) + '%';
const signed = (v) => (v >= 0 ? '+' : '−') + usd(Math.abs(v));
const cash = (v) => usd(v).replace('.00', '');
const span = (days) => (days === null ? 'undated' : days < 365 ? Math.round(days) + ' d' : (days / 365).toFixed(1) + ' y');
const scopeOf = (r) => (r.watch ? 'watch' : r.tvl >= DATA.snapshot.floor_usd ? 'off' : 'early');
const SCOPES = { watch: 'Watchlist', off: 'Off-list', early: 'Early' };
// how the page names each term, and what it multiplies in the odds' logit
const TERM = { growth: '7-day growth', age: 'listing age', chains: 'chain count', category: 'category', size: 'TVL' };
const LOGIT = { age: 'ln years', size: 'ln(TVL/$100M)', growth: '× 7d vs market' };
const names = (first, group) => [...first, ...group.kept.map((k) => TERM[k])].join(', ');
const signedNum = (v) => (v < 0 ? '− ' : '+ ') + Math.abs(v).toFixed(2);

/** Plan every board row at the what-if settings. */
function replan() {
  for (const r of radar.board) r.plan = farmPlan(r, state.deposit, state.share, M.drift, state.hurdle);
  planned = [state.deposit, state.share, state.hurdle].join('/');
}

/** Every row re-priced and re-planned here must equal the row main.ts wrote. */
function selfCheck() {
  const same = radar.board.filter((r, i) => {
    const b = DATA.board[i], steps = planLines(r, farmPlan(r, DEFAULTS.deposit, DEFAULTS.share, M.drift), DEFAULTS.deposit);
    return b && b.slug === r.slug && b.rank === r.rank && b.value === r.value && b.steps.join('\n') === steps.join('\n');
  }).length;
  return { same, ok: same === DATA.board.length && same === radar.board.length };
}

// ---- filters, sorting, the board

function filterRows() {
  const q = state.q.trim().toLowerCase(), text = (r) => (r.name + ' ' + r.cat + ' ' + r.chains.join(' ') + ' ' + (r.symbol || '')).toLowerCase();
  if (state.tab !== 'pre') return radar[state.tab].filter((r) => !q || text(r).includes(q));
  return radar.board.filter((r) =>
    (state.scope === 'all' || scopeOf(r) === state.scope) && (state.verdict === 'any' || r.plan.verdict === state.verdict) &&
    (!state.family || r.family === state.family) && (!state.chain || r.chains.includes(state.chain)) && (!q || text(r).includes(q)));
}
function sortRows(rows, cols) {
  // the other tabs open on their largest protocols
  const own = cols.find((c) => c.key === state.sort), col = own || cols.find((c) => c.key === 'tvl'), dir = own ? state.dir : -1;
  return rows.sort((p, q) => { const a = col.val(p), b = col.val(q); return (a < b ? -1 : a > b ? 1 : 0) * dir || p.tvl - q.tvl; });
}
const chainsOf = (r) => esc(r.chains[0] || 'own chain') + (r.chains.length > 1 ? ` +${r.chains.length - 1}` : '');
const nameCell = (r) => `<button class='name' data-open='${r.slug}'>${esc(r.name)}</button>${r.kind === 'pre' ? `<i class='${scopeOf(r)}'>${SCOPES[scopeOf(r)].toLowerCase()}</i>` : ''}<small>${esc(r.cat)} · ${chainsOf(r)}</small>`;
// only a week 10 points off the market's median week is coloured
const changeCell = (r) => (r.chg === null ? '–' : `<span class='${r.chg - M.drift > 10 ? 'up' : r.chg - M.drift < -10 ? 'down' : ''}'>${r.chg > 0 ? '+' : ''}${Math.abs(r.chg) > 999 ? Math.round(r.chg / 100) + '×' : r.chg.toFixed(1) + '%'}</span>`);
const valueCell = (r) => `<b>${usd(r.implied)}</b><small>${usd(r.p25)}–${usd(r.p75)}</small>`;

const BOARD_COLUMNS = [
  { key: 'rank', label: '#', cls: 'rk', tip: 'Rank by implied value; under it, where 8 in 10 refits put it', val: (r) => r.rank, cell: (r) => `${r.rank}<small>${r.lo}–${r.hi}</small>` },
  { key: 'name', label: 'Protocol', cls: 'who', val: (r) => r.name.toLowerCase(), cell: nameCell },
  { key: 'tvl', label: 'TVL', cls: 'num wide', val: (r) => r.tvl, cell: (r) => usd(r.tvl) },
  { key: 'chg', label: '7d', cls: 'num wide', tip: 'Seven-day change in TVL', val: (r) => r.chg, cell: changeCell },
  { key: 'age', label: 'No token', cls: 'num wide', tip: 'Days DefiLlama has tracked it with no token', val: (r) => r.aged, cell: (r) => span(r.age) },
  { key: 'ifLaunched', label: 'If launched', cls: 'num wide mid', tip: 'The size curve at its TVL, with the kept terms', val: (r) => r.ifLaunched, cell: (r) => usd(r.ifLaunched) },
  { key: 'odds', label: 'Odds', cls: 'num wide mid', tip: 'launchOdds: a look-alike records a token within two years', val: (r) => r.odds, cell: (r) => pct(r.odds) },
  { key: 'implied', label: 'Implied value', cls: 'val', tip: 'If launched × odds, over its P25–P75 range', val: (r) => r.implied, cell: valueCell },
  { key: 'net', label: 'Verdict', cls: 'farm', tip: 'Net = expected slice − fees − T-bill yield given up', val: (r) => r.plan.net, cell: (r) => `<b class='${r.plan.verdict}'>${r.plan.verdict}</b> ${signed(r.plan.net)}<small class='sl'>slice ${usd(r.plan.ev)}</small>` },
  { key: 'fees', label: 'Cost', cls: 'num cost', tip: 'The fees of every step', val: (r) => r.plan.fees, cell: (r) => usd(r.plan.fees) },
  { key: 'minutes', label: 'Time', cls: 'num cost', tip: 'Minutes of work over the hold', val: (r) => r.plan.minutes, cell: (r) => r.plan.minutes + ' min' },
  { key: 'hold', label: 'Farm plan', cls: 'how wide', tip: 'The play, the chain and the days held', val: (r) => r.plan.hold, cell: (r) => `${r.plan.play}<small>${esc(r.plan.chain)} · ${r.plan.hold} days</small>` },
];

/** A sortable table; a click on a board row opens its detail view. */
function table(cols, rows, pins = []) {
  const head = cols.map((c) => `<th class='${c.cls || ''}${state.sort === c.key ? (state.dir > 0 ? ' sorted up' : ' sorted') : ''}' data-sort='${c.key}' title='${c.tip || 'Sort'}'>${c.label}</th>`).join('');
  const tr = (r) => `<tr ${r.kind === 'pre' ? `data-open='${r.slug}'` : ''}>${cols.map((c) => `<td class='${c.cls || ''}'>${c.cell(r)}</td>`).join('')}</tr>`, wide = (cls, html) => `<tr class='${cls}'><td colspan='${cols.length}'>${html}</td></tr>`;
  const n = (k) => rows.filter((r) => r.plan.verdict === k).length;
  // the unfiltered board opens on the farm to run next, its plan spelled out, then the ranking from rank 1
  const [best, ...then] = pins, top = best ? wide('sect', `Farm next <small>the best net of ${n('Farm')} Farm, which clear fees and the ${pct(state.hurdle)} T-bill (${n('Thin')} Thin clear fees only, ${n('Skip')} Skip, at ${cash(state.deposit)} each); then ${then.map((r) => `<button class='link' data-open='${r.slug}'>${esc(r.name)}</button> ${signed(r.plan.net)}`).join(', ')}</small>`)
    + tr(best) + wide('plan', stepsTable(best, `${esc(best.name)}: ${best.plan.play} on ${esc(best.plan.chain)}`)) + wide('sect', `Ranked by implied value <small>${rows.length} protocols that record no token</small>`) : '';
  const empty = wide('', `<span class='empty'>No protocol matches these filters. <button class='link' data-reset>Clear them</button></span>`);
  return `<table><thead><tr>${head}</tr></thead><tbody>${top}${rows.map(tr).join('') || empty}</tbody></table>`;
}
/** Put the keyboard's cursor on a row. */
function moveCursor(to, scroll) {
  const rows = app.querySelectorAll('#rows tbody tr[data-open]');
  cursor = Math.max(0, Math.min(rows.length - 1, to));
  rows.forEach((tr, i) => tr.classList.toggle('cur', i === cursor));
  if (scroll && rows[cursor]) rows[cursor].scrollIntoView({ block: 'nearest' });
}
/** Download the rows shown as CSV. */
function exportCsv() {
  const quote = (v) => (/[",\n]/.test(String(v)) ? '"' + String(v).replace(/"/g, '""') + '"' : v), head = 'rank,rank_low,rank_high,slug,name,category,chains,tvl_usd,change_7d,days_no_token,if_launched_usd,launch_odds,implied_value_usd,p25_usd,p75_usd,verdict,net_usd,hold_days,fees_usd,minutes,farm_chain';
  const lines = sortRows(filterRows(), BOARD_COLUMNS).map((r) => [r.rank, r.lo, r.hi, r.slug, r.name, r.cat, r.chains.join(' '), r.tvl, r.chg, r.age, Math.round(r.ifLaunched), r.odds.toFixed(4), r.value, Math.round(r.p25), Math.round(r.p75), r.plan.verdict, r.plan.net.toFixed(2), r.plan.hold, r.plan.fees.toFixed(2), r.plan.minutes, r.plan.chain].map(quote).join(','));
  const link = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([[head, ...lines].join('\n')], { type: 'text/csv' })), download: `launch-radar-${DATA.snapshot.as_of}.csv` });
  link.click();
  URL.revokeObjectURL(link.href);
}
/** State lives in the URL's #hash, so every view is a link. */
function readHash() {
  Object.assign(state, INITIAL);
  for (const [k, v] of new URLSearchParams(location.hash.slice(1))) if (k in state) state[k] = typeof INITIAL[k] === 'number' ? +v : v;
  if (!['pre', 'traded', 'aside'].includes(state.tab)) state.tab = 'pre'; // a link to a tab that is not there
}
function setState(patch) {
  Object.assign(state, patch);
  const changed = Object.keys(state).filter((k) => state[k] !== INITIAL[k]).map((k) => k + '=' + encodeURIComponent(state[k]));
  history.replaceState(null, '', '#' + changed.join('&'));
  render();
}

/** A segmented control; a click sets state[key]. */
const seg = (key, options) => `<span class='seg'>${options.map(([v, label, n]) => `<button class='${String(state[key]) === String(v) ? 'on' : ''}' data-set='${key}' data-v='${v}'>${label}${n === undefined ? '' : `<small>${n}</small>`}</button>`).join('')}</span>`;
const sizeSeg = () => seg('deposit', [[1000, '$1K'], [5000, '$5K'], [25000, '$25K']]);

/** The filters, then the what-if row. */
function toolbar() {
  const b = radar.board, search = `<input type='search' data-q value='${esc(state.q)}' placeholder='/ search' aria-label='Search name, category or chain'>`;
  if (state.tab !== 'pre') return `<nav class='tools'>${search}</nav>`;
  const chains = [...b.flatMap((r) => r.chains).reduce((m, c) => m.set(c, (m.get(c) || 0) + 1), new Map())].sort((p, q) => q[1] - p[1]);
  return `<nav class='tools'>${search}
    ${seg('scope', [['all', 'All'], ...Object.entries(SCOPES).map(([k, label]) => [k, label, b.filter((r) => scopeOf(r) === k).length])])}
    ${seg('verdict', [['any', 'Any verdict'], ...['Farm', 'Thin', 'Skip'].map((k) => [k, k, b.filter((r) => r.plan.verdict === k).length])])}
    <select class='wide' data-pick='family' aria-label='Kind of protocol'><option value=''>All kinds</option>${[...new Set(b.map((r) => r.family))].sort().map((f) => `<option${state.family === f ? ' selected' : ''}>${esc(f)}</option>`).join('')}</select>
    <select data-pick='chain' aria-label='Chain'><option value=''>All chains</option>${chains.map(([c]) => `<option${state.chain === c ? ' selected' : ''}>${esc(c)}</option>`).join('')}</select></nav>
    <nav class='tools what'><b>What if</b><label>deposit${sizeSeg()}</label><label>to farmers${seg('share', [[0.05, '5%'], [0.1, '10%'], [0.2, '20%']])}</label>
    <label>T-bill yield${seg('hurdle', [[0, '0%'], [0.04, '4%'], [0.08, '8%']])}</label><small class='hint'>${b.filter((r) => r.plan.verdict === 'Skip').length} of ${b.length} skip at ${cash(state.deposit)}: its slice of the big pools is too thin</small><button class='ghost' data-export>Export CSV</button></nav>`;
}

/** The status line: what is shown, and the keys that drive the page. */
function statusLine(shown) {
  const keys = [['j k', 'move'], ['enter', 'open'], ['/', 'search'], ['esc', 'close']].map(([k, does]) => `<kbd>${k}</kbd> ${does}`).join(' ');
  document.getElementById('status').innerHTML = `<p>${shown}</p><p class='keys'>${keys}</p>`;
}

/** The table for the open tab. */
function renderRows() {
  const cols = { pre: BOARD_COLUMNS, traded: TRADED_COLUMNS, aside: ASIDE_COLUMNS }[state.tab], rows = sortRows(filterRows(), cols);
  const all = radar[state.tab === 'pre' ? 'board' : state.tab].length, sum = (key) => rows.reduce((n, r) => n + r.plan[key], 0);
  const basket = state.tab === 'pre' && rows.length > 0 && rows.length < all ? ` · farming all ${rows.length} at ${cash(state.deposit)} each nets <b>${signed(sum('net'))}</b> for ${Math.round(sum('minutes') / 60)} h of work` : '';
  const note = state.tab === 'traded' ? 'A token already trades for these, so they are never ranked. The stand-alone ones with a market cap fit the size curve.'
    : state.tab === 'aside' ? 'These record no token, but each is a form of one that already trades, so they are never ranked.'
    : `An implied value is this radar's estimate, not a forecast that a token launches.`;
  const pins = state.tab === 'pre' && rows.length === all && state.sort === 'rank' && state.dir > 0 ? [...rows].sort((p, q) => q.plan.net - p.plan.net).slice(0, 3) : [];
  document.getElementById('rows').innerHTML = state.tab === 'pre' ? `${table(cols, rows, pins)}<p class='note'>${note}</p>` : `<p class='note first'>${note}</p>${table(cols, rows)}`;
  statusLine(`${rows.length === all ? all : `${rows.length} of ${all}`} protocols${basket}`);
  moveCursor(cursor);
}

// ---- the detail view

/** A plan step by step, with its sums and its net. */
const stepsTable = (r, title) => `<table class='steps'><thead><tr><th></th><th>${title}</th><th>When</th><th>Cost</th><th>Time</th></tr></thead><tbody>
  ${r.plan.steps.map((s, i) => `<tr><td>${i + 1}</td><td>${esc(s.text)}</td><td>${s.day}</td><td>${usd(s.cost)}</td><td>${s.min} min</td></tr>`).join('')}
  <tr class='sum'><td></td><td>${r.plan.steps.length} steps on ${cash(state.deposit)}: slice ${usd(r.plan.slice)} × ${pct(r.odds)} odds − fees − ${usd(r.plan.forgone)} T-bill = net ${signed(r.plan.net)}</td><td>${r.plan.hold} days</td><td>${usd(r.plan.fees)}</td><td>${r.plan.minutes} min</td></tr></tbody></table>`;

/** One protocol's detail view. */
function detail(r) {
  const p = r.plan, cost = p.fees + p.forgone, box = (label, big, note, cls = '') => `<li class='${cls}'><small>${label}</small><b>${big}</b><em>${note}</em></li>`;
  const list = sortRows(filterRows(), BOARD_COLUMNS), at = list.indexOf(r), step = (to, label) => (list[to] && at >= 0 ? `<button class='ghost' data-open='${list[to].slug}' title='${esc(list[to].name)}'>${label}</button>` : '');
  const why = p.verdict === 'Farm' ? `The expected slice repays every cost ${(p.ev / cost).toFixed(1)}×.`
    : p.verdict === 'Thin' ? `It clears its ${usd(p.fees)} of fees, but not the ${usd(p.forgone)} a T-bill would have paid.` : `It expects ${usd(p.ev)} against ${usd(cost)} of costs.`;
  const line = (label, v, cls = '') => `<tr class='${cls}'><td>${label}</td><td>${v}</td></tr>`;
  return `<div class='shade' data-close></div><aside class='detail' role='dialog' aria-label='${esc(r.name)}'>
    <header><button class='ghost' data-close>esc · board</button><span>#${r.rank} of ${radar.board.length} · ${r.lo}–${r.hi} over ${M.refits} refits · ${SCOPES[scopeOf(r)].toLowerCase()}</span>${step(at - 1, 'prev')}${step(at + 1, 'next')}</header>
    <h2>${esc(r.name)}</h2><p class='sub'>${esc(r.cat)} · ${esc(r.chains.slice(0, 4).join(', '))}${r.chains.length > 4 ? ` +${r.chains.length - 4}` : ''}</p>
    <h3>Why ${usd(r.implied)}</h3>
    <ol class='ladder'>
      ${box('TVL', usd(r.tvl), r.chg === null ? 'no 7-day change' : `${r.chg > 0 ? '+' : ''}${r.chg.toFixed(1)}% in 7d, market ${M.drift.toFixed(1)}%`)}
      ${box('→ size curve', usd(sizeCurve(M.value, r.tvl)), 'sizeCurve, from traded tokens')}
      ${CHECK.value.kept.map((k) => box(`× ${TERM[k]}`, '×' + termFactor(M.value, r, k).toFixed(2), `${usd(r.ifLaunched)} if launched`)).join('')}
      ${box('× launch odds', pct(r.odds), `${span(r.age)} with no token, ${TERM.growth} ${r.x.growth < 0 ? '−' : '+'}${Math.abs(r.x.growth * 100).toFixed(0)} pts`)}
      ${box('= implied', usd(r.implied), `P25–P75 ${usd(r.p25)} to ${usd(r.p75)}`, 'total')}
    </ol>
    <h3>Farm plan <small>${p.play} on ${esc(p.chain)}, ${p.hold} days</small>${sizeSeg()}</h3>
    <p class='call'><b class='${p.verdict}'>${p.verdict}</b> ${why} Net ${signed(p.net)} on ${cash(state.deposit)}, ${signed(p.perHour)} per hour of work.</p>
    ${stepsTable(r, 'Step')}
    <div class='econ'><table>
      ${line(`Slice if it launches <small>${pct(state.share)} × ${usd(r.ifLaunched)} × ${cash(state.deposit)} of ${usd(r.tvl)} × ${p.hold} of ${Math.round(r.aged * RAMP + p.hold)} d</small>`, usd(p.slice))}
      ${line(`× ${pct(r.odds)} launch odds`, usd(p.ev))}
      ${line('− fees', usd(p.fees))}
      ${line(`− T-bill yield given up <small>${pct(state.hurdle)}, ${p.hold} d</small>`, usd(p.forgone))}
      ${line('Net', signed(p.net), 'sum')}</table>
      <p>The slice is the farmers' share of its value, by your part of the pool's dollars and of its days. Breaks even at ${p.needOdds > 1 ? 'no' : pct(p.needOdds)} launch odds; the model says ${pct(r.odds)}. ${p.payFrom ? `Pays from a deposit of ${usd(p.payFrom)}.` : 'No deposit size pays.'} The hold is ${p.solved < HOLD[0] ? 'the 30-day minimum: no day here out-earns a T-bill' : p.solved > HOLD[1] ? 'capped at 180 days' : 'where one more day stops out-earning a T-bill'}.</p></div>
    <h3>On both fits</h3><div class='charts'><div>${scatter(r)}</div><div>${oddsChart(r)}</div></div></aside>`;
}

// ---- the header, the readout and the evidence

function topBar() {
  const tab = (v, label, n) => `<button class='${state.tab === v ? 'on' : ''}' data-set='tab' data-v='${v}'>${label}${n ? `<small>${n}</small>` : ''}</button>`;
  return `<header class='top'><h1><svg viewBox='0 0 20 20'><circle cx='10' cy='10' r='8.5'/><circle cx='10' cy='10' r='3.5'/><path d='M10 10 L16 4'/></svg>Launch Radar</h1>
    <nav>${tab('pre', 'No token yet', radar.board.length)}${tab('traded', 'Already trade', radar.traded.length)}${tab('aside', 'Set aside', radar.aside.length)}</nav>
    <p class='meta'><span>snapshot ${DATA.snapshot.as_of}</span><b class='ok'>✓ ${radar.board.filter((r) => r.watch).length}/${DATA.snapshot.watchlist.length} watchlist ranked</b><b class='${seal.ok ? 'ok' : 'bad'}'>${seal.ok ? '✓' : '✗'} ${seal.same}/${DATA.board.length} rows = board.json</b></p></header>`;
}

/** The readout above the board. */
function readout() {
  const b = radar.board, all = radar.rows.length;
  const row = (label, text) => `<dt>${label}</dt><dd>${text}</dd>`, part = (cls, rows) => `<i class='${cls}' style='width:${(rows.length / all) * 100}%'></i>`;
  const largest = [...radar.aside].sort((p, q) => q.tvl - p.tvl).slice(0, 6);
  return `<section class='lead'><h2>What each unlaunched token would be worth, and whether farming it pays</h2><dl>
    ${row('coverage', `<span class='meter'>${part('pre', b)}${part('token', radar.traded)}${part('aside', radar.aside)}</span><b>${all}/${all}</b> protocols placed · <b>${b.filter((r) => r.watch).length}/${DATA.snapshot.watchlist.length}</b> watchlist ranked · <b>${b.length}</b> record no token · ${radar.traded.length} already trade · ${radar.aside.length} set aside`)}
    ${row('not ranked', `${largest.map((r) => esc(r.name)).join(' · ')} · <button class='link more' data-set='tab' data-v='aside'>+${radar.aside.length - largest.length} more</button>: exchange balances, bridges and staked forms of tokens that trade. None is ranked.`)}
    ${row('model',`<code>implied value = valueIfLaunched(${names(['TVL'], CHECK.value)}) × launchOdds(${names(['time with no token'], CHECK.odds)})</code>`)}
  </dl></section>`;
}

/** Both held-out ladders. */
function ladders() {
  const head = (what, each, split) => `<thead><tr><th>${what}</th><th title='${each}'>left out</th><th title='${split}'>old→new</th></tr></thead>`;
  const body = (first, group, ref, fmt) => `<tbody>${[ref, ...group.ladder].map((s, i) => `<tr class='${i && s.kept ? 'used' : ''}'><td>${!i ? '' : s.kept ? '✓ ' : '✗ '}${s.term ? '+ ' + TERM[s.term] : first[i]}</td><td>${fmt(s.each)}</td><td>${fmt(s.split)}</td></tr>`).join('')}</tbody>`;
  return `<div class='pair'><table class='tests'>${head('Value · miss', `Each of ${CHECK.n} tokens priced by a fit without it`, `The ${CHECK.fit} longest-listed tokens price the ${CHECK.test} newest`)}${body(['flat TVL multiple', 'TVL size curve'], CHECK.value, CHECK.value.flat, (v) => '×' + v.toFixed(2))}</table>
    <table class='tests'>${head('Odds · Brier', `Ten folds of ${CHECK.odds.n} protocols left out in turn`, `The ${CHECK.odds.fit} longest-listed protocols call the ${CHECK.odds.test} newest`)}${body(['base rate', 'time, no token'], CHECK.odds, CHECK.odds.base, (v) => v.toFixed(4).slice(1))}</table></div>`;
}

/** The evidence beside the board. */
function evidence() {
  const o = CHECK.odds, pane = (name, about, body) => `<div><h3><i>${name}</i><small>${about}</small></h3>${body}</div>`;
  const out = [...CHECK.value.ladder, ...CHECK.odds.ladder].filter((s) => s.term && !s.kept).length;
  return `<aside class='proof'>
    ${pane('held out', `TVL sets the size, time with no token the odds; every other term stays only if <b>both</b> tests improve: ${out} of ${VALUE_TERMS.length + ODDS_TERMS.length} tried are left out`, ladders() + `<p class='legend'>Left out: scored on rows the fit never saw. Old→new: the older-listed half on the newer. Lower is better.</p>`)}
    ${pane('valueIfLaunched', `P25–P75 holds ${CHECK.holds} of ${CHECK.test} newer caps`, scatter(null) + `<p class='legend'>= 10<sup>${M.value.a.toFixed(2)}</sup> × (TVL/$100M)<sup>${M.value.b.toFixed(2)}</sup>${CHECK.value.kept.map((k) => ` × ${TERM[k]}<sup>${signedNum(M.value.slopes[k].slope * Math.LN10).replace(' ', '')}</sup>`).join('')}</p>`)}
    ${pane('launchOdds', `held-out hit ${pct(o.hit)} · base rate ${pct(o.base.hit)}`, oddsChart(null) + `<p class='legend'>logit = ${M.odds.a.toFixed(2)}${Object.keys(M.odds.w).map((k) => ` ${signedNum(M.odds.w[k])} ${LOGIT[k]}`).join('')}${o.kept.includes('category') ? ' + category' : ''}; the odds are the share gaining a token in ${M.horizon / 365} y</p>`)}
  </aside>`;
}

const tick = (v) => '$' + (v >= 1e9 ? v / 1e9 + 'B' : v / 1e6 + 'M');
/** Market cap on TVL, log-log, with the fitted curve and its band. */
function scatter(focus, W = 290, H = 124) {
  const top = focus ? 6 : 16, x = (v) => 34 + ((Math.log10(v) - 6.7) / 3.9) * (W - 40), y = (v) => H - 16 - ((Math.log10(v) - 5) / 5.4) * (H - 16 - top),
    at = (shift) => [5e6, 4e10].map((t) => `${x(t)},${y(sizeCurve(M.value, t) * 10 ** shift)}`),
    dot = (r, v, cls, size) => `<circle class='${cls}' cx='${x(r.tvl).toFixed(1)}' cy='${y(v).toFixed(1)}' r='${size}'/>`;
  const ticks =[1e7, 1e8, 1e9, 1e10].map((t) => `<text x='${x(t)}' y='${H - 4}'>${tick(t)}</text>`).join('') + [1e6, 1e8, 1e10].map((t) => `<text class='left' x='30' y='${y(t) + 3}'>${tick(t)}</text><path class='grid' d='M34 ${y(t)} H${W - 6}'/>`).join('');
  return `<svg class='chart' viewBox='0 0 ${W} ${H}' role='img' aria-label='Market cap against TVL for traded tokens, with the fitted size curve'>${ticks}
    <polygon class='bandfill' points='${[...at(CHECK.band[0]), ...at(CHECK.band[1]).reverse()].join(' ')}'/><polyline class='curve' points='${at(0).join(' ')}'/>
    ${radar.tokens.map((t) => dot(t.r, t.r.mcap, 'token', 2.1)).join('')}${focus ? '' : radar.board.map((r) => dot(r, r.implied, 'pre', 1.5)).join('')}
    ${focus ? `<path class='drop' d='M${x(focus.tvl)} ${y(focus.ifLaunched)} V${y(focus.implied)}'/>${dot(focus, focus.ifLaunched, 'ring', 4)}${dot(focus, focus.implied, 'focus', 4.5)}`
    : `<circle class='token' cx='38' cy='6' r='2.1'/><text class='key' x='43' y='9'>${CHECK.n} caps</text><circle class='pre' cx='92' cy='6' r='2.1'/><text class='key' x='97' y='9'>board</text><path class='curve' d='M133 6 h10'/><text class='key' x='147' y='9'>fit · P25–P75</text>`}</svg>
    ${focus ? `<p class='legend'>Size curve on ${CHECK.n} traded tokens (grey). It starts by the line, then drops by its odds.</p>` : ''}`;
}

/** Share of protocols with a token, by age. */
function oddsChart(focus, W = 290, H = 124) {
  const top = focus ? 10 : 16, YEARS = 5.2, BINS = [0, 0.5, 1, 1.5, 2, 3, 4, 9], x = (yrs) => 34 + (Math.min(yrs, YEARS) / YEARS) * (W - 40), y = (s) => H - 16 - s * (H - 16 - top);
  const alone = radar.rows.filter((r) => r.alone), who = focus || { cat: '', x: { age: 0, size: 0, growth: 0 } };
  const bars = BINS.slice(0, -1).map((from, i) => {
    const bin = alone.filter((r) => r.aged / 365 >= from && r.aged / 365 < BINS[i + 1]), s = bin.filter((r) => r.kind === 'traded').length / bin.length;
    return `<rect class='bar' x='${x(from) + 1}' y='${y(s)}' width='${x(BINS[i + 1]) - x(from) - 2}' height='${y(0) - y(s)}'/>`;
  }).join('');
  const line = Array.from({ length: 64 }, (_, i) => 20 + i * 30).map((d) => `${x(d / 365).toFixed(1)},${y(tokenShare(M.odds, who, d)).toFixed(1)}`).join(' '),
    mark = (days, cls) => `<circle class='${cls}' cx='${x(days / 365)}' cy='${y(tokenShare(M.odds, who, days))}' r='4'/>`;
  return `<svg class='chart' viewBox='0 0 ${W} ${H}' role='img' aria-label='Share of protocols recording a token by age'>
    ${[0, 1, 2, 3, 4, 5].map((t) => `<text x='${x(t)}' y='${H - 4}'>${t} y</text>`).join('')}${[0, 0.5, 1].map((s) => `<text class='left' x='30' y='${y(s) + 3}'>${pct(s)}</text><path class='grid' d='M34 ${y(s)} H${W - 6}'/>`).join('')}
    ${bars}<polyline class='curve' points='${line}'/>${focus ? mark(focus.aged, 'focus') + mark(focus.aged + M.horizon, 'ring')
    : `<rect class='bar' x='35' y='2' width='7' height='7'/><text class='key' x='46' y='9'>share with a token, by age</text><path class='curve' d='M204 6 h10'/><text class='key' x='218' y='9'>fit</text>`}</svg>
    ${focus ? `<p class='legend'>${esc(who.cat)} look-alikes with a token: ${pct(tokenShare(M.odds, who))} at its age, ${pct(tokenShare(M.odds, who, who.aged + M.horizon))} two years on.</p>` : ''}`;
}

// ---- the other two groups

const TRADED_COLUMNS = [
  { key: 'name', label: 'Protocol', cls: 'who', val: (r) => r.name.toLowerCase(), cell: nameCell },
  { key: 'symbol', label: 'Token', cls: 'tok', val: (r) => r.symbol || '', cell: (r) => esc(r.symbol || '–') },
  { key: 'tvl', label: 'TVL', cls: 'num', val: (r) => r.tvl, cell: (r) => usd(r.tvl) },
  { key: 'mcap', label: 'Market cap', cls: 'num', val: (r) => r.mcap || 0, cell: (r) => (r.mcap ? usd(r.mcap) : '–') },
  { key: 'curve', label: 'Model says', cls: 'num wide', val: (r) => valueIfLaunched(M.value, r), cell: (r) => usd(valueIfLaunched(M.value, r)) },
  { key: 'role', label: 'Role', val: (r) => (r.mcap && r.alone ? 0 : 1), cell: (r) => (r.mcap && r.alone ? 'prices the curve' : r.alone ? 'no market cap recorded' : 'kept out: ' + r.why) },
];
const ASIDE_COLUMNS = [TRADED_COLUMNS[0], TRADED_COLUMNS[2], { key: 'why', label: 'Why it is not ranked', val: (r) => r.why, cell: (r) => 'It is ' + r.why }];

function render() {
  if (planned !== [state.deposit, state.share, state.hurdle].join('/')) replan();
  seal = seal || selfCheck();
  const row = radar.board.find((r) => r.slug === state.open), board = state.tab === 'pre';
  app.innerHTML = topBar() + (board ? readout() : '') + `<div class='deck'>${toolbar()}<section id='rows'></section>${board ? evidence() : ''}</div><footer id='status'></footer>` + (row ? detail(row) : '');
  renderRows();
}

if (radar) {
  app.addEventListener('click', (e) => {
    const t = e.target.closest('[data-set],[data-sort],[data-close],[data-open],[data-reset],[data-export]');
    if (!t) return;
    const d = t.dataset;
    if ('export' in d) exportCsv();
    else if ('reset' in d) setState({ scope: 'all', verdict: 'any', family: '', chain: '', q: '' });
    else if (d.set) setState({ [d.set]: typeof INITIAL[d.set] === 'number' ? +d.v : d.v, ...(d.set === 'tab' ? { q: '', sort: d.v === 'pre' ? 'rank' : 'tvl', dir: d.v === 'pre' ? 1 : -1 } : {}) });
    else if (d.sort) setState(state.sort === d.sort ? { dir: -state.dir } : { sort: d.sort, dir: d.sort === 'rank' || d.sort === 'name' ? 1 : -1 });
    else {
      const at = [...app.querySelectorAll('#rows tbody tr[data-open]')].findIndex((tr) => tr.dataset.open === d.open);
      if (at >= 0) cursor = at;
      setState({ open: d.open || '' });
    }
  });
  app.addEventListener('change', (e) => { if (e.target.dataset.pick) setState({ [e.target.dataset.pick]: e.target.value }); });
  app.addEventListener('input', (e) => { if ('q' in e.target.dataset) { state.q = e.target.value; cursor = 0; renderRows(); } });
  // keys: j/k or the arrows move, enter opens, / searches, esc closes
  addEventListener('keydown', (e) => {
    const typing = /INPUT|SELECT/.test(e.target.tagName), rows = [...app.querySelectorAll('#rows tbody tr[data-open]')];
    if (e.key === 'Escape') return typing ? e.target.blur() : setState({ open: '' });
    if (typing || e.metaKey || e.ctrlKey) return;
    const by = { j: 1, ArrowDown: 1, k: -1, ArrowUp: -1 }[e.key];
    if (e.key === '/' && app.querySelector('[data-q]')) app.querySelector('[data-q]').focus();
    else if (by && state.open) { const next = rows[cursor + by]; if (next) { cursor += by; setState({ open: next.dataset.open }); } }
    else if (by) moveCursor(cursor + by, true);
    else if (e.key === 'Enter' && rows[cursor] && !state.open) setState({ open: rows[cursor].dataset.open });
    else return;
    e.preventDefault();
  });
  addEventListener('hashchange', () => { readHash(); render(); });
  readHash();
  render();
}
