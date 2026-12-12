const assert = require('assert');
global.PLAN = require('../plan.js');
const L = require('../logic.js');
const DAY = 864e5;
let s = L.newState(); let t = Date.UTC(2026, 11, 14, 8);
function doDay(id, fill, step = DAY) {
  const w = L.startWorkout(s, id, t);
  for (const [k, e] of Object.entries(w.entries)) e.sets.forEach((st, i) => { const f = fill(k, i, e); st.w = f[0]; st.r = f[1]; st.done = true; });
  L.finishWorkout(s, t + 3600e3); t += step; return w;
}
assert.deepEqual(L.ORDER, ['T1', 'N', 'RR', 'T2']);
assert.equal(L.fstSets(1), 5); assert.equal(L.fstSets(2), 6); assert.equal(L.fstSets(3), 7); assert.equal(L.fstSets(8), 0);
// cyklus 1: FST ruky = biceps (nepárny)
const w1 = doDay('T1', k => k === 'bench' ? [80, 8] : [20, 12]);
assert.equal(w1.entries.pecdeck.sets.length, 5);
assert.equal(w1.entries['rev-pecdeck'].sets.length, 3);
doDay('N', () => [100, 8]);
const rr1 = doDay('RR', () => [30, 10], 2 * DAY);
assert.ok(rr1.entries['curl-cable'] && !rr1.entries['tri-oh'], 'cyklus 1: biceps FST');
doDay('T2', k => k === 'incline-bb' ? [70, 8] : [20, 10], 2 * DAY);
assert.equal(s.cycle, 2);
const rr2 = L.startWorkout(s, 'RR', t); assert.ok(!rr2.entries['curl-cable'] && rr2.entries['tri-oh'] && rr2.entries['tri-oh'].sets.length === 6, 'cyklus 2: triceps FST 6 sérií'); s.active = null;
assert.equal(L.suggest(s, L.exById('bench'), 2).w, 82.5);
assert.equal(L.suggest(s, L.exById('incline-bb'), 2).w, 72.5);
assert.equal(L.suggest(s, L.exById('hack'), 2).w, 105);
// pravidlá voľna: T2 včera -> T1 dnes varovanie
s = L.newState(); t = Date.UTC(2026, 11, 14, 8);
doDay('T1', () => [50, 8]);
let wr = L.restWarnings(s, 'RR', t); // RR deň po T1
assert.ok(wr.some(x => x.includes('tlačný')), 'RR po T1 má varovať: ' + wr);
wr = L.restWarnings(s, 'N', t); assert.ok(!wr.some(x => x.includes('tlačný')));
// legacy day names
assert.equal(L.day('D1').name, 'Push'); assert.ok(L.day('D1').legacy);
assert.equal(L.exById('hammer').name, 'Kladivkový biceps jednoručky');
console.log('OK');
