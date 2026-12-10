// Dev experiment: does a plan's payFrom deposit in fact net above zero when re-planned at that size?
const path = require('path'), fs = require('fs');
const dir = path.resolve(process.argv[2]);
const model = require(path.join(dir, 'model.js')), plan = require(path.join(dir, 'plan.js'));
const radar = model.buildRadar(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
const D = plan.DEFAULTS; let n = 0, ok = 0, ok2 = 0, none = { Skip: 0, Thin: 0, Farm: 0 }, has = { Skip: 0, Thin: 0, Farm: 0 }; const bad = [], sizes = [];
radar.board.forEach((r, i) => {
  const p = plan.farmPlan(r, D.deposit, D.share, radar.model.drift);
  if (p.payFrom === null) { none[p.verdict]++; return; } has[p.verdict]++;
  if (p.verdict === 'Farm') return;
  n++; sizes.push(p.payFrom);
  const at = plan.farmPlan(r, p.payFrom * 1.02, D.share, radar.model.drift), at2 = plan.farmPlan(r, p.payFrom * 1.5, D.share, radar.model.drift);
  if (at.net > 0) ok++; else bad.push(`${i + 1} ${r.name} ${p.verdict} payFrom ${Math.round(p.payFrom)} net@ ${at.net.toFixed(2)} net@1.5x ${at2.net.toFixed(2)} tvl ${Math.round(r.tvl / 1e6)}M`);
  if (at2.net > 0) ok2++;
});
console.log('no payFrom', JSON.stringify(none), 'has', JSON.stringify(has));
console.log(`not-farm rows with payFrom: ${n}; net>0 at 1.02x: ${ok}; at 1.5x: ${ok2}`);
sizes.sort((a, b) => a - b); console.log('payFrom quantiles', [0, .25, .5, .75, 1].map((q) => Math.round(sizes[Math.min(sizes.length - 1, Math.floor(q * sizes.length))])).join(' '));
console.log(bad.slice(0, 12).join('\n'));
console.log('top 12:', radar.board.slice(0, 12).map((r) => { const p = plan.farmPlan(r, D.deposit, D.share, radar.model.drift); return p.payFrom ? Math.round(p.payFrom) : 'none'; }).join(' '));
