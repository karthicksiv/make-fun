// Dev experiment: print both held-out ladders of a model file.
const path = require('path'), fs = require('fs');
const model = require(path.resolve(process.argv[2]));
const t0 = Date.now(), radar = model.buildRadar(JSON.parse(fs.readFileSync(process.argv[3], 'utf8')));
const c = radar.model.check ?? radar.check ?? radar.model.heldOut;
console.log('ms', Date.now() - t0, 'model keys', Object.keys(radar.model).join(','));
const show = (name, l, f) => { console.log(name); for (const s of l) console.log('  ', (s.term || '(base)').padEnd(10), f(s.each), f(s.split), s.kept ? 'kept' : 'no'); };
show('value', c.value.ladder, (v) => 'x' + v.toFixed(3)); show('odds', c.odds.ladder, (v) => v.toFixed(4));
console.log('top3', radar.board.slice(0, 3).map((r) => r.name + ' ' + Math.round(r.value ?? r.implied ?? 0)).join(' | '));
