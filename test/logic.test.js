const assert = require('assert');
global.PLAN = require('../plan.js');
const L = require('../logic.js');
let s = L.newState(); let t = Date.UTC(2026,11,14,8);
const DAY=864e5;
function doDay(id, fill){ const w=L.startWorkout(s,id,t); for(const [k,e] of Object.entries(w.entries)){ e.sets.forEach((st,i)=>{ const f=fill(k,i,e); st.w=f[0]; st.r=f[1]; st.done=true; }); } L.finishWorkout(s,t+3600e3); t+=DAY; return w; }
const full = (w,r)=> (k)=> [w,r];
// cycle 1
assert.equal(L.fstSets(1),5); assert.equal(L.fstSets(2),6); assert.equal(L.fstSets(3),7); assert.equal(L.fstSets(8),0); assert.equal(L.fstSets(9),5);
let w1 = doDay('D1', k=> k==='bench'?[80,8]:[20,12]);
assert.equal(w1.entries.pecdeck.sets.length,5);
['D2','D3','D4'].forEach(d=>doDay(d, ()=>[50,10]));
assert.equal(s.cycle,2);
// cycle2 bench suggestion +2.5
let sg = L.suggest(s, L.exById('bench'), s.cycle); assert.equal(sg.w, 82.5, sg.reason);
// fail once
doDay('D1', k=> k==='bench'?[82.5,4]:[20,12]); ['D2','D3','D4'].forEach(d=>doDay(d, ()=>[50,10]));
sg = L.suggest(s, L.exById('bench'), s.cycle); assert.equal(sg.w, 82.5, sg.reason);
// fail twice
doDay('D1', k=> k==='bench'?[82.5,4]:[20,12]); ['D2','D3','D4'].forEach(d=>doDay(d, ()=>[50,10]));
sg = L.suggest(s, L.exById('bench'), s.cycle); assert.equal(sg.w, 72.5, sg.reason); // floor(74.25 to 2.5)=72.5
// double progression: lat-db hit 12 (top 15?) -> same
sg = L.suggest(s, L.exById('lat-db'), s.cycle); assert.equal(sg.w, 20, sg.reason);
// hyp hit top -> +inc : D2 entries 50x10, row-machine top 10 -> +2.5
sg = L.suggest(s, L.exById('row-machine'), s.cycle); assert.equal(sg.w, 52.5, sg.reason);
// deload
s.cycle=8; s.doneInCycle=[];
const w8=L.startWorkout(s,'D1',t); assert.ok(!w8.entries.pecdeck); assert.equal(w8.entries.bench.sets.length,2); assert.equal(w8.entries.bench.target.w, 72.5); 
s.active=null;
// rest warnings
s = L.newState(); t=Date.UTC(2026,11,14,8);
doDay('D1',()=>[50,8]); doDay('D2',()=>[50,8]); doDay('D3',()=>[50,8]); doDay('D4',()=>[50,8]);
console.log(L.restWarnings(s,'D1',t-DAY+3600e3*5));
console.log(L.restWarnings(s,'D1',t));
console.log('OK');
