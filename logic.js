// Čistá logika bez DOM: cykly, nábeh FST-7, deload, návrhy váh, pravidlá voľna.
const Logic = (() => {
  const P = (typeof PLAN !== 'undefined') ? PLAN : require('./plan.js');
  const ORDER = P.days.map(d => d.id);

  const newState = () => ({ v: 1, planVersion: P.version, cycle: 1, doneInCycle: [], workouts: [], active: null });

  const blockCycle = c => ((c - 1) % P.blockLength) + 1;
  const isDeload = c => blockCycle(c) === P.blockLength;
  const fstSets = c => {
    if (isDeload(c)) return 0;
    const b = blockCycle(c);
    return b === 1 ? 5 : b === 2 ? 6 : 7;
  };

  const day = id => P.days.find(d => d.id === id)
    || { id, name: (P.legacyDays && P.legacyDays[id]) || id, ex: [], legacy: true };
  const exById = id => {
    for (const d of P.days) { const e = d.ex.find(x => x.id === id); if (e) return e; }
    if (P.legacyEx && P.legacyEx[id]) return { id, name: P.legacyEx[id], sets: 3, reps: [8, 12], rest: 90, kind: 'hyp', inc: 2.5, legacy: true };
    return null;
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

  const altSkip = (ex, cycle) => (ex.alt === 'odd' && cycle % 2 === 0) || (ex.alt === 'even' && cycle % 2 === 1);
  const plannedSets = (ex, cycle) => {
    if (altSkip(ex, cycle)) return 0;
    if (ex.kind === 'fst') return fstSets(cycle);
    if (isDeload(cycle)) return Math.ceil(ex.sets / 2);
    return ex.sets;
  };

  // Splnený cieľ: všetky plánované série a v každej aspoň `minReps`
  const hit = (h, minReps) => {
    const ds = doneSets(h.entry);
    const need = h.w.deload ? 1 : plannedSets(exById(h.entry.exId) || {}, h.w.cycle);
    return ds.length >= Math.max(1, need) && ds.every(st => Number(st.r) >= minReps);
  };

  // Návrh pre dnešný tréning
  function suggest(s, ex, cycle) {
    const sets = plannedSets(ex, cycle);
    const repsTxt = ex.kind === 'bw' ? 'max' : `${ex.reps[0]}–${ex.reps[1]}`;
    const out = { sets, w: null, repsTxt, note: '', reason: '' };
    if (ex.kind === 'bw') return out;

    const hist = history(s, ex.id);
    const normal = hist.filter(h => !h.deload);
    const last = normal[0];

    if (isDeload(cycle)) {
      const base = last ? last.top : null;
      out.w = base != null ? floorTo(base * P.deloadFactor, ex.inc) : null;
      out.reason = base != null ? `Deload: ${fmt(base)} kg − 10 %, polovica sérií` : 'Deload: ľahko, polovica sérií';
      return out;
    }
    if (!last || last.top == null) {
      out.reason = ex.kind === 'strength'
        ? 'Prvý raz: váha na 8 opakovaní s 2 v zálohe'
        : 'Prvý raz: zvoľ váhu na spodnú hranicu rozsahu';
      return out;
    }

    if (ex.kind === 'strength') {
      if (hit(last, ex.reps[0])) {
        out.w = last.top + ex.inc;
        out.reason = `Minule ${fmt(last.top)} kg splnené → +${fmt(ex.inc)} kg`;
      } else {
        // počet neúspechov po sebe na tej istej váhe
        let streak = 0;
        for (const h of normal) {
          if (h.top !== last.top) break;
          if (hit(h, ex.reps[0])) break;
          streak++;
        }
        if (streak >= 2) {
          out.w = floorTo(last.top * P.failFactor, ex.inc);
          out.reason = `2× po sebe pod ${ex.reps[0]} opak. → −10 %`;
        } else {
          out.w = last.top;
          out.reason = `Minule pod ${ex.reps[0]} opak. → zopakuj ${fmt(last.top)} kg`;
        }
      }
      return out;
    }

    // dvojitá progresia (hyp + fst)
    if (hit(last, ex.reps[1])) {
      out.w = last.top + ex.inc;
      out.reason = `Minule horná hranica ${ex.reps[1]} → +${fmt(ex.inc)} kg`;
    } else {
      out.w = last.top;
      out.reason = `Rovnaká váha, pridaj opakovania do ${ex.reps[1]}`;
    }
    return out;
  }

  // Posledný záznam cviku na zobrazenie "minule"
  const lastText = (s, exId) => {
    const h = history(s, exId)[0];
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
    if (done[1] && dLast === 1 && daysBetween(done[1].start, last.start) === 1) {
      warn.push('Bol by to 3. tréning po sebe – pravidlo je najviac 2.');
    }
    const press = P.pressDays || [];
    if (press.includes(dayId)) {
      const lp = done.find(w => press.includes(w.day));
      if (lp && daysBetween(lp.start, now) < 2) {
        warn.push(`Posledný tlačný deň (${lp.day}) bol ${daysBetween(lp.start, now) === 0 ? 'dnes' : 'včera'}. Medzi T1, RR a T2 má byť aspoň 1 voľný deň.`);
      }
    }
    return warn;
  }

  function startWorkout(s, dayId, now = Date.now()) {
    const d = day(dayId);
    const cycle = s.cycle;
    const w = {
      id: 'w' + now.toString(36), day: dayId, cycle, blockCycle: blockCycle(cycle),
      deload: isDeload(cycle), start: now, end: null, cardio: false, entries: {},
    };
    for (const ex of d.ex) {
      const sg = suggest(s, ex, cycle);
      if (sg.sets === 0) continue; // FST-7 v deloade vynechaný
      w.entries[ex.id] = {
        exId: ex.id, note: '', target: sg,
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

  const volume = w => Object.values(w.entries).reduce((a, e) =>
    a + doneSets(e).reduce((b, st) => b + (Number(st.w) || 0) * Number(st.r), 0), 0);

  return {
    P, ORDER, newState, plannedSets, blockCycle, isDeload, fstSets, day, exById, nextDay, suggest, history,
    lastText, bestE1rm, e1rm, restWarnings, startWorkout, finishWorkout, doneSets, volume, fmt, floorTo, daysBetween,
  };
})();

if (typeof module !== 'undefined') module.exports = Logic;
