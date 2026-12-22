const assert = require('assert');
const P = global.PLAN = require('../plan.js');
const L = require('../logic.js');
const DAY = 864e5;
let s, t;
const reset = () => { s = L.newState(); t = new Date(2026, 11, 22, 18).getTime(); };
// fill(id, entry) → [kg, opak.]; bez neho sa splní cieľ
function doDay(id, fill = () => null, cycle) {
  if (cycle) s.cycle = cycle;
  const w = L.startWorkout(s, id, t);
  for (const [k, e] of Object.entries(w.entries)) {
    const f = fill(k, e) || [e.target.w || 20, e.target.minReps];
    e.sets.forEach(st => { st.w = f[0]; st.r = f[1]; st.done = true; });
  }
  L.finishWorkout(s, t + 3600e3); t += DAY; return w;
}
const sg = (d, x, c = s.cycle) => L.suggest(s, L.exIn(d, x), c, d);
const warm = (d, x, w) => L.warmups(L.exIn(d, x), w).map(v => `${v.txt}×${v.r}`);

// štruktúra
assert.deepEqual(L.ORDER, ['RR', 'PUSH', 'PULL', 'N', 'CH']);
assert.deepEqual(P.days.map(d => d.ex.reduce((a, e) => a + (e.kind === 'bench' ? 0 : e.sets), 0)), [21, 16, 19, 25, 15]);
for (const d of P.days) assert.equal(new Set(d.ex.map(e => e.id)).size, d.ex.length);

// tabuľka benchu a cykly
reset(); assert.equal(s.cycle, 2);
for (const d of L.ORDER) doDay(d);
assert.equal(s.cycle, 3); assert.equal(s.doneInCycle.length, 0);
assert.equal(sg('PUSH', 'bench').w, 112.5); assert.equal(sg('CH', 'bench').w, 100);
for (const c of [3, 4, 5, 6, 7]) for (const d of L.ORDER) {
  if (d === 'PUSH' || d === 'CH') { const r = P.bench[c - 1][d === 'PUSH' ? 'push' : 'ch'], g = sg(d, 'bench'); assert.deepEqual([g.w, g.sets, g.repsTxt], [r.w, r.s, String(r.r)]); }
  doDay(d);
}
assert.deepEqual([sg('PUSH', 'bench').w, sg('PUSH', 'bench').sets, sg('PUSH', 'bench').repsTxt], [120, 1, 'max']);
assert.equal(sg('PUSH', 'bench', 9).w, null);

// 2 v zásobe → 115; nesplnené → opakovať → −5 % → návrat po 2,5
reset(); doDay('PUSH').entries.bench.reserve2 = true; assert.equal(sg('PUSH', 'bench', 3).w, 115);
reset(); const miss = k => k === 'bench' ? [110, 4] : null;
doDay('PUSH', miss, 2); assert.equal(sg('PUSH', 'bench', 3).w, 110); assert.equal(sg('CH', 'bench', 3).w, 100);
doDay('PUSH', miss, 3); assert.equal(sg('PUSH', 'bench', 4).w, 102.5);
assert.equal(sg('PUSH', 'bench', 5).w, 95);
doDay('PUSH', null || undefined, 4); assert.equal(sg('PUSH', 'bench', 6).w, 105);

// dvojitá progresia, každý deň zvlášť
reset(); assert.equal(sg('PUSH', 'incline-bb').w, 80);
doDay('PUSH', k => k === 'incline-bb' ? [80, 10] : k === 'lat-db' ? [12, 15] : null);
assert.equal(sg('PUSH', 'incline-bb').w, 82.5); assert.equal(sg('PUSH', 'lat-db').w, 13); assert.equal(sg('N', 'lat-db').w, 12);
doDay('N', k => k === 'lat-db' ? [10, 15] : k === 'hack' ? [100, 4] : null);
assert.equal(sg('N', 'lat-db').w, 10); assert.equal(sg('PUSH', 'lat-db').w, 13); assert.equal(sg('N', 'hack').w, 100);
doDay('N', k => k === 'hack' ? [100, 4] : null); assert.equal(sg('N', 'hack').w, 95);

// rozcvička
assert.deepEqual(warm('PUSH', 'bench', 110), ['20 kg×10', '60 kg×5', '80 kg×3', '100 kg×1']);
assert.equal(warm('PUSH', 'bench', 112.5).length, 4);
assert.equal(warm('PUSH', 'bench', 115)[4], '107,5 kg×1');
assert.deepEqual(warm('PUSH', 'bench', 95), ['20 kg×10', '60 kg×5', '80 kg×3']);
assert.deepEqual(warm('CH', 'bench', 80), ['20 kg×10', '60 kg×5']);
assert.deepEqual(warm('N', 'hack', 100), ['prázdny stroj×10', '50 kg (50 %)×6', '70 kg (70 %)×4', '85 kg (85 %)×2']);
assert.equal(warm('PULL', 'pulldown', '')[0], '50 % pracovnej váhy×10');
reset(); const vw = L.startWorkout(s, 'PUSH', t); vw.entries.bench.warm[0] = true; assert.equal(L.volume(vw), 0);

// voľno
reset(); doDay('RR'); let wr = L.restWarnings(s, 'PUSH', t);
assert.ok(wr.some(x => x.includes('voľna')) && wr.some(x => x.includes('rozpažky')));
assert.equal(L.restWarnings(s, 'PUSH', t + DAY).length, 0);
reset(); doDay('PUSH'); assert.equal(L.restWarnings(s, 'PULL', t).length, 0); doDay('PULL'); assert.equal(L.restWarnings(s, 'N', t).length, 0);

// migrácia zo starého plánu
const old = {
  v: 1, planVersion: 2, cycle: 5, doneInCycle: ['T1'], workouts: [{ id: 'a', day: 'T1', cycle: 1, deload: false, start: 1, end: 2, entries: { bench: { exId: 'bench', target: {}, sets: [{ w: 130, r: 5, done: true }] }, pecdeck: { exId: 'pecdeck', target: {}, sets: [{ w: 60, r: 12, done: true }] } } }],
  active: { id: 'b', day: 'N', cycle: 5, start: 3, end: null, entries: { hack: { exId: 'hack', sets: [{ w: 120, r: 6, done: true }] } } },
};
assert.deepEqual(L.migrate(old), { had: true, saved: true }); s = old;
assert.equal(s.workouts.length, 2); assert.equal(s.cycle, 2); assert.equal(s.active, null);
assert.equal(sg('PUSH', 'bench').w, 110); assert.equal(sg('PUSH', 'pecdeck').w, 60); assert.equal(sg('N', 'hack').w, 120);
assert.equal(L.migrate(s), null);
assert.equal(L.day('T1').name, 'Hruď + chrbát A'); assert.equal(L.exById('lat-cable').name, 'Bočné rozpažky na kladke');
console.log('OK');
