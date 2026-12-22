// Čistá logika bez DOM: cykly, tabuľka benchu, rozcvička, návrhy váh, pravidlá voľna.
const Logic = (() => {
  const P = (typeof PLAN !== 'undefined') ? PLAN : require('./plan.js');
  const ORDER = P.days.map(d => d.id);

  const newState = () => ({ v: 1, planVersion: P.version, cycle: P.startCycle || 1, doneInCycle: [], workouts: [], active: null });
  const benchWeek = c => P.bench[c - 1] || null; // cyklus = týždeň tabuľky

  const day = id => P.days.find(d => d.id === id)
    || { id, name: (P.legacyDays && P.legacyDays[id]) || id, ex: [], legacy: true };
  // Ten istý cvik môže mať v rôznych dňoch iné série a opakovania
  const exIn = (dayId, id) => day(dayId).ex.find(x => x.id === id) || null;
  const exById = id => {
    for (const d of P.days) { const e = d.ex.find(x => x.id === id); if (e) return e; }
    return P.legacyEx && P.legacyEx[id] ? { id, name: P.legacyEx[id], legacy: true } : null;
  };

  const nextDay = s => ORDER.find(id => !s.doneInCycle.includes(id)) || ORDER[0];

  const floorTo = (x, step) => step > 0 ? Math.round(Math.floor(x / step + 1e-9) * step * 100) / 100 : x;
  const fmt = n => (n == null || isNaN(n)) ? '' : String(Math.round(n * 100) / 100).replace('.', ',');

  // Odcvičené série záznamu: iba označené ako hotové s opakovaniami > 0
  const doneSets = entry => (entry && entry.sets || []).filter(st => st.done && Number(st.r) > 0);
  const topWeight = entry => {
    const ds = doneSets(entry); if (!ds.length) return null;
    return Math.max(...ds.map(st => Number(st.w) || 0));
  };

  // História cviku: najnovšie prvé, iba ukončené tréningy, kde bol cvik odcvičený
  const history = (s, exId) => s.workouts
    .filter(w => w.end && w.entries[exId] && doneSets(w.entries[exId]).length)
    .sort((a, b) => b.start - a.start)
    .map(w => ({ w, entry: w.entries[exId], deload: !!w.deload, top: topWeight(w.entries[exId]) }));

  // Záznamy cviku z toho istého dňa podľa súčasného plánu
  const slotHistory = (s, exId, dayId) => history(s, exId).filter(h => h.w.planV === P.version && h.w.day === dayId);

  // Splnené: všetky plánované série najťažšou váhou a v každej aspoň `minReps`
  const hit = (h, minReps) => {
    const ds = doneSets(h.entry), need = (h.entry.target && h.entry.target.sets) || 1;
    return ds.length >= need && ds.every(st => Number(st.r) >= minReps && (Number(st.w) || 0) >= h.top);
  };
  // Počet neúspechov po sebe na tej istej váhe
  const failStreak = (hist, failed) => {
    let n = 0;
    for (const h of hist) { if (h.top !== hist[0].top || !failed(h)) break; n++; }
    return n;
  };
  const cut5 = (w, inc) => Math.max(0, Math.min(floorTo(w * P.failFactor, inc), w - inc));

  function suggestBench(s, ex, cycle, dayId) {
    const wk = benchWeek(cycle);
    if (!wk) return { sets: ex.sets, w: null, repsTxt: String(ex.reps[0]), minReps: ex.reps[0], reason: '8-týždňová tabuľka sa skončila. Treba nastaviť nový blok.' };
    const row = wk[ex.slot];
    const out = { sets: row.s, w: row.w, repsTxt: row.r ? String(row.r) : 'max', minReps: row.r || 1, reason: `Tabuľka benchu, ${cycle}. týždeň` };
    if (wk.light) { out.reason = `${cycle}. týždeň: odľahčenie`; return out; }
    if (wk.test) { out.reason = row.r ? `${cycle}. týždeň: ľahko pred koncom bloku` : 'Test: maximum opakovaní. Iba s istením alebo s bezpečnostnými tyčami.'; return out; }
    const hist = slotHistory(s, ex.id, dayId).filter(h => { const b = benchWeek(h.w.cycle); return b && !b.light && !b.test; });
    const last = hist[0];
    if (!last) return out;
    const failed = h => !hit(h, h.entry.target.minReps);
    const J = P.benchJump;
    if (failed(last)) {
      const twice = failStreak(hist, failed) >= 2;
      const w = twice ? cut5(last.top, ex.inc) : last.top;
      if (w < row.w) { out.w = w; out.reason = twice ? '2× po sebe nesplnené → −5 %' : `Minule nesplnené → zopakuj ${fmt(w)} kg`; }
    } else if (J && ex.slot === J.slot && last.w.cycle === J.from && cycle === J.from + 1 && last.entry.reserve2 && last.top >= P.bench[J.from - 1][J.slot].w) {
      out.w = J.w; out.reason = `Minule ostali 2 v zásobe → rovno ${fmt(J.w)} kg`;
    } else if (last.top < benchWeek(last.w.cycle)[ex.slot].w && last.top + ex.inc < row.w) {
      out.w = last.top + ex.inc; out.reason = `Splnené po znížení → +${fmt(ex.inc)} kg, postupne späť k tabuľke`;
    }
    return out;
  }

  // Návrh pre dnešný tréning
  function suggest(s, ex, cycle, dayId) {
    if (ex.kind === 'bench') return suggestBench(s, ex, cycle, dayId);
    const out = { sets: ex.sets, w: null, repsTxt: `${ex.reps[0]}–${ex.reps[1]}`, minReps: ex.reps[0], reason: '' };
    if (ex.kind === 'bw') return out;
    const hist = slotHistory(s, ex.id, dayId), last = hist[0];
    if (!last) {
      const any = history(s, ex.id).find(h => !h.deload && h.top);
      if (ex.start) { out.w = ex.start; out.reason = 'Východisková váha z plánu'; }
      else if (any) { out.w = any.top; out.reason = `Naposledy ${fmt(any.top)} kg v inom tréningu, uprav podľa pocitu`; }
      else out.reason = `Prvý raz: zvoľ váhu na ${ex.reps[0]} opakovaní, v zásobe ${ex.rir}`;
      return out;
    }
    const low = h => doneSets(h.entry).some(st => Number(st.r) < ex.reps[0]);
    if (hit(last, ex.reps[1])) {
      out.w = last.top + ex.inc; out.reason = `Minule všade ${ex.reps[1]} → +${fmt(ex.inc)} kg`;
    } else if (failStreak(hist, low) >= 2) {
      out.w = cut5(last.top, ex.inc); out.reason = `2× po sebe pod ${ex.reps[0]} opak. → −5 %`;
    } else {
      out.w = last.top;
      out.reason = low(last) ? `Minule pod ${ex.reps[0]} opak. → zopakuj` : `Rovnaká váha, pridaj opakovania do ${ex.reps[1]}`;
    }
    return out;
  }

  // Rozcvičkové série pre danú pracovnú váhu (w môže chýbať)
  function warmups(ex, w) {
    const work = Number(w) || 0;
    return (ex.warm || []).map((x, i) => ({ ...x, i })).filter(x => {
      if (x.over != null) return work > x.over;
      return x.kg == null || !work || x.kg < work; // pevná váha musí byť pod pracovnou
    }).map(x => {
      let txt = x.txt;
      if (x.kg != null) txt = `${fmt(x.kg)} kg`;
      else if (x.pct != null) {
        const pct = `${Math.round(x.pct * 100)} %`;
        txt = work ? `${fmt(Math.round(work * x.pct / ex.inc) * ex.inc)} kg (${pct})` : `${pct} pracovnej váhy`;
      }
      return { i: x.i, txt, r: x.r, opt: !!x.opt, rest: x.rest || 0 };
    });
  }

  // Posledný záznam cviku na zobrazenie "minule"
  const lastText = (s, exId, dayId) => {
    const h = (dayId && slotHistory(s, exId, dayId)[0]) || history(s, exId)[0];
    if (!h) return '';
    return doneSets(h.entry).map(st => (Number(st.w) ? `${fmt(Number(st.w))}×` : '') + st.r).join(' · ');
  };

  // Odhad 1RM (Epley) – iba pre série do 12 opakovaní
  const e1rm = (w, r) => (r > 0 && r <= 12 && w > 0) ? w * (1 + r / 30) : 0;
  const bestE1rm = (s, exId) => {
    let best = 0;
    for (const h of history(s, exId)) for (const st of doneSets(h.entry)) best = Math.max(best, e1rm(Number(st.w), Number(st.r)));
    return best;
  };

  // Kalendárny rozdiel dní (lokálny čas)
  const dayKey = t => { const d = new Date(t); return Math.floor(new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime() / 864e5); };
  const daysBetween = (a, b) => dayKey(b) - dayKey(a);

  // Upozornenia podľa pravidiel voľných dní
  function restWarnings(s, dayId, now = Date.now()) {
    const done = s.workouts.filter(w => w.end).sort((a, b) => b.start - a.start);
    const warn = [];
    if (!done.length) return warn;
    const last = done[0];
    const dLast = daysBetween(last.start, now);
    if (dLast === 0) warn.push('Dnes už máš odcvičený tréning.');
    if (dLast === 1 && day(last.day).restAfter) warn.push(`Po tréningu ${day(last.day).name} má byť deň voľna.`);
    if (exIn(dayId, 'lat-db')) {
      const ll = done.find(w => w.entries['lat-db'] && doneSets(w.entries['lat-db']).length);
      if (ll && daysBetween(ll.start, now) === 1) warn.push('Bočné rozpažky si mal včera. Medzi nimi má byť aspoň deň pauzy.');
    }
    return warn;
  }

  function startWorkout(s, dayId, now = Date.now()) {
    const d = day(dayId);
    const cycle = s.cycle;
    const w = {
      id: 'w' + now.toString(36), planV: P.version, day: dayId, cycle, start: now, end: null, cardio: false, prep: {}, entries: {},
    };
    for (const ex of d.ex) {
      const sg = suggest(s, ex, cycle, dayId);
      w.entries[ex.id] = {
        exId: ex.id, note: '', target: sg, warm: {}, work: sg.w != null ? sg.w : '',
        sets: Array.from({ length: sg.sets }, () => ({ w: sg.w != null ? sg.w : '', r: '', done: false })),
      };
    }
    s.active = w;
    return w;
  }

  function finishWorkout(s, now = Date.now()) {
    const w = s.active; if (!w) return null;
    w.end = now;
    s.workouts.push(w);
    s.active = null;
    if (w.cycle === s.cycle && !s.doneInCycle.includes(w.day)) s.doneInCycle.push(w.day);
    if (ORDER.every(id => s.doneInCycle.includes(id))) { s.cycle += 1; s.doneInCycle = []; }
    return w;
  }

  // Prechod na nový plán: história ostáva, rozpracovaný tréning s hotovými sériami sa uloží
  function migrate(s) {
    if (s.planVersion === P.version) return null;
    const res = { had: !!s.workouts.length || !!s.active, saved: false };
    if (s.active) {
      if (Object.values(s.active.entries).some(e => doneSets(e).length)) { s.active.end = Date.now(); s.workouts.push(s.active); res.saved = true; }
      s.active = null;
    }
    s.cycle = P.startCycle || 1; s.doneInCycle = []; s.planVersion = P.version;
    return res;
  }

  const volume = w => Object.values(w.entries).reduce((a, e) =>
    a + doneSets(e).reduce((b, st) => b + (Number(st.w) || 0) * Number(st.r), 0), 0);

  return {
    P, ORDER, newState, benchWeek, day, exIn, exById, nextDay, suggest, warmups, history, migrate,
    lastText, bestE1rm, e1rm, restWarnings, startWorkout, finishWorkout, doneSets, volume, fmt, floorTo, daysBetween,
  };
})();

if (typeof module !== 'undefined') module.exports = Logic;
