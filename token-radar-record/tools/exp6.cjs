// Dev experiment: the verdict split and the top of the board at several deposit sizes.
const path = require('path'), fs = require('fs');
const dir = path.resolve(process.argv[2]);
const model = require(path.join(dir, 'model.js')), plan = require(path.join(dir, 'plan.js'));
const snap = JSON.parse(fs.readFileSync(process.argv[3], 'utf8'));
const radar = model.buildRadar(snap);
const rows = radar.board ?? radar.rows ?? radar.ranked;
console.log('keys', Object.keys(radar).join(','), 'rows', rows.length);
for (const dep of [1000, 2500, 5000, 10000, 25000]) {
  const c = { Farm: 0, Thin: 0, Skip: 0 }; const top = [];
  rows.forEach((r, i) => { const p = plan.farmPlan(r, dep, plan.DEFAULTS.share, radar.model.drift); c[p.verdict] = (c[p.verdict] ?? 0) + 1; if (i < 12) top.push(`${p.verdict[0]}${Math.round(p.net)}`); });
  console.log(dep, JSON.stringify(c), 'top12:', top.join(' '));
}
