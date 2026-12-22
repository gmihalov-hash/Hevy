(() => {
  'use strict';
  const L = Logic, P = PLAN;
  const KEY = 'fst7-dennik-v1';
  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const num = v => { const n = parseFloat(String(v).replace(',', '.')); return isNaN(n) ? '' : n; };
  const fmt = L.fmt;
  const lab = id => (L.day(id).short || id);
  const full = id => { const d = L.day(id); return d.short && d.short !== d.name.split(' ')[0] ? `${d.short} – ${d.name}` : d.name; };

  // ---------- Úložisko ----------
  let S;
  function load() {
    try { S = JSON.parse(localStorage.getItem(KEY)) || L.newState(); } catch (e) { S = L.newState(); }
    if (!S.v) S = L.newState();
    applyPlan();
  }
  let migrated = null;
  function applyPlan() { const m = L.migrate(S); if (m) { migrated = m.had ? m : null; save(true); } }
  let saveT;
  function save(now) {
    clearTimeout(saveT);
    const run = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { alert('Uloženie zlyhalo: ' + e.message); } };
    now ? run() : (saveT = setTimeout(run, 250));
  }
  window.addEventListener('pagehide', () => save(true));
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); else tickTimer(); });

  // ---------- Pomocné ----------
  const dateTxt = t => new Date(t).toLocaleDateString('sk-SK', { weekday: 'short', day: 'numeric', month: 'numeric' });
  const timeTxt = t => new Date(t).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' });
  const dur = ms => { const m = Math.round(ms / 60000); return m >= 60 ? `${Math.floor(m / 60)} h ${m % 60} min` : `${m} min`; };
  const clock = s => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const kindBadge = ex => ex.kind === 'bench' ? '<span class="badge b-str">TABUĽKA</span>'
    : ex.kind === 'bw' ? '<span class="badge b-bw">VLASTNÁ VÁHA</span>' : '';
  const pairBadge = ex => ex.pair ? '<span class="badge b-ss">STRIEDAVO</span>' : '';

  function cycleLine(c = S.cycle) {
    const wk = L.benchWeek(c);
    return `Cyklus ${c} · ` + (wk ? `bench ${c}. týždeň z ${P.bench.length}${wk.light ? ', odľahčenie' : wk.test ? ', test' : ''}` : 'tabuľka benchu skončila');
  }

  // ---------- Navigácia ----------
  let tab = 'home';
  function go(t) { tab = t; render(); window.scrollTo(0, 0); }

  function render() {
    document.querySelectorAll('.tabs button').forEach(b => {
      b.classList.toggle('on', b.dataset.tab === tab);
      b.classList.toggle('live', b.dataset.tab === 'workout' && !!S.active && tab !== 'workout');
    });
    $('#topSub').textContent = cycleLine();
    const v = $('#view');
    if (tab === 'home') { $('#topTitle').textContent = 'Tréningový denník'; v.innerHTML = viewHome(); }
    else if (tab === 'workout') { v.innerHTML = viewWorkout(); }
    else if (tab === 'history') { $('#topTitle').textContent = 'História'; v.innerHTML = viewHistory(); }
    else if (tab === 'plan') { $('#topTitle').textContent = 'Plán'; v.innerHTML = viewPlan(); }
    else if (tab === 'more') { $('#topTitle').textContent = 'Viac'; v.innerHTML = viewMore(); }
  }

  // ---------- Domov ----------
  let pickDay = null;
  function viewHome() {
    let h = '';
    if (S.active) {
      const d = L.day(S.active.day);
      h += `<div class="card"><h2>Prebieha ${esc(full(S.active.day))}</h2>
        <div class="mute">Začiatok ${timeTxt(S.active.start)}</div>
        <button class="btn ok" data-act="tab" data-tab="workout">Pokračovať v tréningu</button></div>`;
    }
    const next = L.nextDay(S);
    const sel = pickDay || next;
    const d = L.day(sel);
    const dots = L.ORDER.map(id => `<div class="dot ${S.doneInCycle.includes(id) ? 'done' : ''} ${id === next ? 'next' : ''}">${lab(id)} ${S.doneInCycle.includes(id) ? '✓' : ''}</div>`).join('');
    h += `<div class="card"><h2>Cyklus ${S.cycle}</h2><div class="dots">${dots}</div></div>`;

    if (!S.active) {
      const warns = L.restWarnings(S, sel);
      const list = d.ex.map(ex => {
        const sg = L.suggest(S, ex, S.cycle, sel);
        const w = sg.w != null ? ` · ${fmt(sg.w)} kg` : '';
        return `<li><span>${esc(ex.name)} ${pairBadge(ex)}</span><span class="mute">${sg.sets}×${sg.repsTxt}${w}</span></li>`;
      }).join('');
      h += `<div class="card"><div class="mute">${sel === next ? 'Na rade' : 'Vybraný deň'}</div>
        <h2>${esc(full(sel))}</h2>
        <div class="chips">${L.ORDER.map(id => `<button class="chip ${id === sel ? 'on' : ''} ${S.doneInCycle.includes(id) && id !== sel ? 'done' : ''}" data-act="pick" data-day="${id}">${lab(id)}</button>`).join('')}</div>
        ${warns.map(w => `<div class="warn">${esc(w)}</div>`).join('')}
        ${S.doneInCycle.includes(sel) ? '<div class="warn">Tento deň už máš v tomto cykle odcvičený.</div>' : ''}
        <ul class="plain" style="margin-top:10px">${list}</ul>
        <button class="btn" data-act="start" data-day="${sel}">Začať ${esc(lab(sel))}</button></div>`;
    }

    const last = S.workouts.slice().sort((a, b) => b.start - a.start).slice(0, 3);
    if (last.length) {
      h += `<div class="card"><h3>Posledné tréningy</h3><ul class="plain">${last.map(w =>
        `<li><span>${esc(full(w.day))}</span><span class="mute">${dateTxt(w.start)} · ${L.daysBetween(w.start, Date.now()) === 0 ? 'dnes' : L.daysBetween(w.start, Date.now()) + ' d'}</span></li>`).join('')}</ul></div>`;
    } else {
      h += `<div class="card mute">Bench má váhy z tabuľky. Pri ostatných cvikoch zadaj prvý raz váhu sám, ďalej ju appka navrhne podľa výkonu.</div>`;
    }
    if (migrated) h = `<div class="info" style="margin-bottom:12px">Nový 5-dňový plán je nahraný. Začínaš cyklom ${S.cycle}, história ostala.${migrated.saved ? ' Rozpracovaný tréning sa uložil do histórie.' : ''}</div>` + h;
    return h;
  }

  // ---------- Tréning ----------
  const workW = e => { if (e.work !== '' && e.work != null) return e.work; const st = e.sets.find(x => x.w !== ''); return st ? st.w : ''; };
  function warmHtml(ex, e) {
    const ws = L.warmups(ex, workW(e));
    if (!ws.length) return '';
    return `<div class="warmup"><div class="wh">Rozcvičkové série</div>${ws.map((x, n) =>
      `<button class="wrow ${e.warm[x.i] ? 'done' : ''}" data-act="warm" data-ex="${ex.id}" data-i="${x.i}" aria-pressed="${!!e.warm[x.i]}">
        <span class="wn">R${n + 1}</span><span class="wt">${esc(x.txt)} × ${x.r}${x.opt ? ' · voliteľná' : ''}</span><span class="wc">✓</span></button>`).join('')}</div>`;
  }
  function viewWorkout() {
    const w = S.active;
    if (!w) { $('#topTitle').textContent = 'Tréning'; return `<div class="card mute">Žiadny prebiehajúci tréning. Začni ho na karte Domov.</div><button class="btn" data-act="tab" data-tab="home">Domov</button>`; }
    const d = L.day(w.day);
    $('#topTitle').textContent = full(w.day);
    let h = '';
    const prep = d.prep || [];
    h += `<div class="card"><h3>Rozcvička</h3>${prep.map((t, i) =>
      `<label class="toggle prep"><input type="checkbox" data-act="prep" data-i="${i}" ${w.prep[i] ? 'checked' : ''}> ${esc(t)}</label>`).join('')}</div>`;
    for (const ex of d.ex) {
      const e = w.entries[ex.id];
      if (!e) continue;
      const tg = e.target || {};
      const prev = L.lastText(S, ex.id, w.day);
      const bw = ex.kind === 'bw';
      const rows = e.sets.map((st, i) => `<tr class="${st.done ? 'done' : ''}">
        <td class="n">${i + 1}</td>
        ${bw ? '' : `<td><input inputmode="decimal" data-ex="${ex.id}" data-i="${i}" data-f="w" value="${esc(st.w === '' ? '' : fmt(st.w))}" placeholder="kg"></td>`}
        <td><input inputmode="numeric" pattern="[0-9]*" data-ex="${ex.id}" data-i="${i}" data-f="r" value="${esc(st.r)}" placeholder="${esc(tg.repsTxt)}"></td>
        <td><button class="chk" data-act="done" data-ex="${ex.id}" data-i="${i}" aria-label="Séria hotová">✓</button></td></tr>`).join('');
      h += `<div class="card" id="ex-${ex.id}">
        <div class="ex-head"><div class="ex-name">${esc(ex.name)}</div><div>${pairBadge(ex)}${kindBadge(ex)}</div></div>
        <div class="target"><b>${e.sets.length}×${tg.repsTxt || ''}</b>${tg.w != null && tg.w !== '' ? ` · <b>${fmt(tg.w)} kg</b>` : ''} · v zásobe ${tg.repsTxt === 'max' ? '0' : ex.rir} · pauza ${ex.restTxt}</div>
        ${tg.reason ? `<div class="target">${esc(tg.reason)}</div>` : ''}
        ${prev ? `<div class="target">Minule: ${esc(prev)}</div>` : ''}
        ${ex.pair ? `<div class="target">Striedaj po sérii s cvikom ${esc(L.exIn(w.day, ex.pair).name)}.</div>` : ''}
        ${ex.tip ? `<div class="target">${esc(ex.tip)}</div>` : ''}
        ${bw ? '' : `<label class="work"><span>Pracovná váha</span><input inputmode="decimal" data-work="${ex.id}" value="${esc(fmt(workW(e) === '' ? null : workW(e)))}" placeholder="kg"><span>kg</span></label>`}
        <div data-warmbox="${ex.id}">${warmHtml(ex, e)}</div>
        <table class="sets"><thead><tr><th>#</th>${bw ? '' : '<th>kg</th>'}<th>opak.</th><th></th></tr></thead><tbody>${rows}</tbody></table>
        ${ex.slot && P.benchJump && ex.slot === P.benchJump.slot && w.cycle === P.benchJump.from ? `<label class="toggle prep"><input type="checkbox" data-act="reserve2" data-ex="${ex.id}" ${e.reserve2 ? 'checked' : ''}> V poslednej sérii ostali 2 v zásobe</label>` : ''}
        <div class="ex-tools">
          <button data-act="add-set" data-ex="${ex.id}">+ séria</button>
          ${e.sets.length > 1 ? `<button data-act="del-set" data-ex="${ex.id}">− séria</button>` : ''}
          <button data-act="note" data-ex="${ex.id}">${e.note ? 'Poznámka ✎' : '+ poznámka'}</button>
        </div>
        ${e.showNote || e.note ? `<textarea class="note" data-note="${ex.id}" placeholder="Poznámka (stroj, nastavenie, pocit…)">${esc(e.note)}</textarea>` : ''}
      </div>`;
    }
    h += `<div class="card"><label class="toggle"><input type="checkbox" data-act="cardio" ${w.cardio ? 'checked' : ''}> Pás ${P.cardioMin} min po tréningu</label></div>
      <button class="btn ok" data-act="finish">Ukončiť tréning</button>
      <button class="btn danger" data-act="cancel">Zahodiť tréning</button>`;
    return h;
  }

  function startWorkout(dayId) {
    if (S.active) { go('workout'); return; }
    L.startWorkout(S, dayId);
    pickDay = null;
    save(true); wake(true); unlockAudio();
    go('workout');
  }

  function finish() {
    const w = S.active; if (!w) return;
    const open = Object.values(w.entries).reduce((a, e) => a + e.sets.filter(s => !s.done).length, 0);
    if (open && !confirm(`${open} sérií nie je označených ako hotové. Ukončiť aj tak? Neoznačené série sa do progresie nerátajú.`)) return;
    const before = S.cycle;
    L.finishWorkout(S);
    stopTimer(); wake(false); save(true);
    if (S.cycle !== before) alert(`Cyklus ${before} je hotový. Začína cyklus ${S.cycle}.`);
    go('home');
  }

  // ---------- Časovač pauzy ----------
  let T = null, tInt = null, actx = null;
  function unlockAudio() {
    try {
      if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
    } catch (e) { /* bez zvuku */ }
  }
  function beep() {
    try {
      if (!actx) return;
      const t0 = actx.currentTime;
      [0, 0.25, 0.5].forEach(o => {
        const os = actx.createOscillator(), g = actx.createGain();
        os.frequency.value = 880; os.connect(g); g.connect(actx.destination);
        g.gain.setValueAtTime(0.0001, t0 + o); g.gain.exponentialRampToValueAtTime(0.4, t0 + o + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + o + 0.18);
        os.start(t0 + o); os.stop(t0 + o + 0.2);
      });
    } catch (e) { }
    if (navigator.vibrate) navigator.vibrate([200, 100, 200]);
  }
  function startTimer(sec, label) {
    T = { end: Date.now() + sec * 1000, total: sec, label, rang: false };
    try { localStorage.setItem(KEY + '-timer', JSON.stringify(T)); } catch (e) { }
    $('#timer').hidden = false;
    clearInterval(tInt); tInt = setInterval(tickTimer, 250); tickTimer();
  }
  function stopTimer() {
    T = null; clearInterval(tInt); $('#timer').hidden = true; $('#timer').classList.remove('end');
    try { localStorage.removeItem(KEY + '-timer'); } catch (e) { }
  }
  function tickTimer() {
    if (!T) return;
    const left = Math.round((T.end - Date.now()) / 1000);
    const el = $('#timer');
    $('#timerLabel').textContent = T.label;
    if (left <= 0) {
      $('#timerClock').textContent = '+' + clock(-left);
      $('#timerBar').style.width = '100%';
      el.classList.add('end');
      $('#timerLabel').textContent = 'Pauza skončila – ďalšia séria';
      if (!T.rang) { T.rang = true; beep(); }
      if (-left > 600) stopTimer();
    } else {
      el.classList.remove('end');
      $('#timerClock').textContent = clock(left);
      $('#timerBar').style.width = (100 * (1 - left / T.total)) + '%';
    }
  }

  // Obrazovka nezhasne počas tréningu (ak to systém dovolí)
  let wl = null;
  async function wake(on) {
    try {
      if (on && 'wakeLock' in navigator && !wl) { wl = await navigator.wakeLock.request('screen'); wl.addEventListener('release', () => { wl = null; }); }
      if (!on && wl) { await wl.release(); wl = null; }
    } catch (e) { wl = null; }
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S && S.active) wake(true); });

  // ---------- História ----------
  function viewHistory() {
    const ws = S.workouts.slice().sort((a, b) => b.start - a.start);
    if (!ws.length) return '<div class="card mute">Zatiaľ žiadne tréningy.</div>';
    return ws.map(w => {
      const ids = Object.keys(w.entries);
      const body = ids.map(id => L.exById(id) || { id, name: id }).map(ex => {
        const ds = L.doneSets(w.entries[ex.id]);
        const txt = ds.length ? ds.map(st => (Number(st.w) ? fmt(Number(st.w)) + '×' : '') + st.r).join(' · ') : '–';
        const note = w.entries[ex.id].note ? `<div class="mute">${esc(w.entries[ex.id].note)}</div>` : '';
        return `<li style="display:block"><div class="row between"><span>${esc(ex.name)}</span><span class="mute">${txt}</span></div>${note}</li>`;
      }).join('');
      return `<details class="card hist"><summary>
          <div class="row between"><h3>${esc(full(w.day))}</h3><span class="mute">${dateTxt(w.start)}</span></div>
          <div class="mute">Cyklus ${w.cycle}${w.deload ? ' · deload' : ''} · ${dur(w.end - w.start)} · ${Math.round(L.volume(w)).toLocaleString('sk-SK')} kg objem${w.cardio ? ' · pás ✓' : ''}</div>
        </summary><ul class="plain" style="margin-top:8px">${body}</ul>
        <button class="btn danger small" style="margin-top:10px" data-act="del-workout" data-id="${w.id}">Vymazať tréning</button></details>`;
    }).join('');
  }

  // ---------- Plán ----------
  function viewPlan() {
    let h = `<div class="card"><h3>Pravidlá</h3><ul class="plain rules">
      <li>Poradie: Ramená + ruky, voľno, Push, Pull, Nohy + core, Chrbát + hruď, voľno</li>
      <li>Rozcvička neunavuje a do pracovných sérií sa nepočíta</li>
      <li>Ťažké cviky nechodia do zlyhania, izolácie môžu ísť po hranu</li>
      <li>Horný počet opakovaní vo všetkých sériách: pridaj najmenší krok</li>
      <li>Dva tréningy po sebe pod spodným počtom: uber 5 %</li>
      <li>Po každom tréningu pás ${P.cardioMin} min</li></ul></div>`;
    const cell = r => `${fmt(r.w)} kg, ${r.r ? `${r.s} × ${r.r}` : 'max'}`;
    h += `<div class="card"><h3>Rovný bench na ${P.bench.length} týždňov</h3>
      <table class="bench"><thead><tr><th>Týž.</th><th>Push</th><th>Chrbát + hruď</th></tr></thead><tbody>${P.bench.map((b, i) =>
        `<tr class="${i + 1 === S.cycle ? 'now' : ''}"><td>${i + 1}</td><td>${cell(b.push)}</td><td>${cell(b.ch)}</td></tr>${b.light || b.test ? `<tr class="sub"><td></td><td colspan="2">${b.light ? 'odľahčenie' : 'test na Push'}</td></tr>` : ''}`).join('')}</tbody></table>
      <ul class="plain rules"><li>Nesplníš opakovania: rovnakú váhu zopakuj. Dvakrát po sebe: uber 5 %</li>
      <li>Test: 120 kg × 5 = 140 kg, × 6 = asi 144 kg, × 7 = asi 148 kg</li>
      <li>Ťažké série a test len s istením alebo s bezpečnostnými tyčami</li></ul></div>`;
    for (const d of P.days) {
      h += `<div class="card"><h3>${esc(d.name)}</h3><div class="mute">${esc((d.prep || []).join(' · '))}</div><ul class="plain">${d.ex.map(ex => {
        const best = L.bestE1rm(S, ex.id);
        const sg = L.suggest(S, ex, S.cycle, d.id);
        const warm = L.warmups(ex, sg.w).map(x => `${x.txt} × ${x.r}`).join(', ');
        return `<li style="display:block"><div class="row between"><span>${esc(ex.name)} ${pairBadge(ex)}</span>
          <span class="mute">${ex.kind === 'bench' ? 'tabuľka' : `${ex.sets}×${ex.reps[0]}–${ex.reps[1]}`}</span></div>
          <div class="mute">V zásobe ${ex.rir} · pauza ${ex.restTxt}</div>
          ${warm ? `<div class="mute">Rozcvička: ${esc(warm)}</div>` : ''}
          ${best ? `<div class="mute">Odhad 1RM: ${fmt(Math.round(best * 2) / 2)} kg · minule: ${esc(L.lastText(S, ex.id, d.id))}</div>` : ''}</li>`;
      }).join('')}</ul></div>`;
    }
    return h;
  }

  // ---------- Viac ----------
  function viewMore() {
    return `<div class="card"><h3>Záloha</h3>
      <div class="mute">Dáta sú iba v tomto telefóne. Zálohu si ukladaj pravidelne, napríklad do Súborov alebo iCloud Drive.</div>
      <button class="btn" data-act="export">Exportovať zálohu (JSON)</button>
      <label class="btn sec" style="cursor:pointer">Importovať zálohu<input type="file" accept="application/json,.json" data-act="import" hidden></label></div>
    <div class="card"><h3>Cyklus</h3>
      <div class="mute">Ak treba, uprav číslo cyklu a odcvičené dni v aktuálnom cykle.</div>
      <div class="row" style="margin-top:10px"><span>Cyklus</span><input class="num" id="cycNum" inputmode="numeric" value="${S.cycle}"></div>
      <div class="chips">${L.ORDER.map(id => `<button class="chip ${S.doneInCycle.includes(id) ? 'on' : ''}" data-act="toggle-done" data-day="${id}">${lab(id)}</button>`).join('')}</div>
      <button class="btn sec" data-act="save-cycle">Uložiť cyklus</button></div>
    <div class="card"><h3>Pridať na plochu</h3><div class="mute">V Safari: Zdieľať → Pridať na plochu. Aplikácia potom beží na celej obrazovke a funguje aj offline.</div></div>
    <div class="card"><h3>Vymazať všetko</h3><button class="btn danger" data-act="reset">Vymazať všetky dáta</button></div>
    <div class="mute" style="text-align:center">Tréningový denník · v3.1</div>`;
  }

  function exportData() {
    const blob = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' });
    const name = `trening-zaloha-${new Date().toISOString().slice(0, 10)}.json`;
    const file = new File([blob], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      navigator.share({ files: [file], title: name }).catch(() => { });
    } else {
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
    }
  }
  function importData(file) {
    const r = new FileReader();
    r.onload = () => {
      try {
        const d = JSON.parse(r.result);
        if (!d || !Array.isArray(d.workouts) || typeof d.cycle !== 'number') throw new Error('Neplatný súbor');
        if (!confirm(`Načítať zálohu s ${d.workouts.length} tréningami? Súčasné dáta sa prepíšu.`)) return;
        S = d; stopTimer(); migrated = null; applyPlan(); save(true); go('home');
      } catch (e) { alert('Import zlyhal: ' + e.message); }
    };
    r.readAsText(file);
  }

  // ---------- Udalosti ----------
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-act],[data-tab]');
    if (!b) return;
    const act = b.dataset.act;
    if (!act && b.dataset.tab) { go(b.dataset.tab); return; }
    const w = S.active;
    switch (act) {
      case 'tab': go(b.dataset.tab); break;
      case 'pick': pickDay = b.dataset.day; render(); break;
      case 'start': startWorkout(b.dataset.day); break;
      case 'done': {
        unlockAudio();
        const ex = L.exIn(w.day, b.dataset.ex), e = w.entries[ex.id], st = e.sets[+b.dataset.i];
        if (!st.done) {
          if (st.r === '' || Number(st.r) <= 0) {
            const inp = document.querySelector(`input[data-ex="${ex.id}"][data-i="${b.dataset.i}"][data-f="r"]`);
            if (inp) { inp.focus(); inp.placeholder = 'opak.?'; }
            return;
          }
          st.done = true;
          if (e.work === '' && st.w !== '') e.work = st.w;
          // ďalšia séria zdedí váhu, ak je prázdna
          const nx = e.sets[+b.dataset.i + 1];
          if (nx && nx.w === '' && st.w !== '') nx.w = st.w;
          let label = +b.dataset.i === e.sets.length - 1 ? 'Pauza · ďalší cvik' : `${ex.name} · séria ${+b.dataset.i + 2}`;
          if (ex.pair) {
            // striedanie: ďalšia nehotová séria druhého cviku, inak tohto
            const own = e.sets.findIndex(x => !x.done), oth = w.entries[ex.pair].sets.findIndex(x => !x.done);
            const useOth = oth >= 0 && (own < 0 || oth <= own);
            const nEx = useOth ? L.exIn(w.day, ex.pair) : ex, n = useOth ? oth : own;
            label = n < 0 ? 'Pauza · ďalší cvik' : `${nEx.name} · séria ${n + 1}`;
          }
          if (ex.rest > 0) startTimer(ex.rest, label);
          else stopTimer();
        } else { st.done = false; }
        save(); const y = window.scrollY; render(); window.scrollTo(0, y);
        break;
      }
      case 'warm': {
        unlockAudio();
        const ex = L.exIn(w.day, b.dataset.ex), e = w.entries[ex.id], i = +b.dataset.i;
        e.warm[i] = !e.warm[i];
        const ws = L.warmups(ex, workW(e)), n = ws.findIndex(x => x.i === i);
        if (e.warm[i] && ws[n].rest) {
          const lastW = n === ws.length - 1;
          startTimer(lastW ? ex.warmLastRest : ws[n].rest, lastW ? `${ex.name} · séria 1` : `${ex.name} · rozcvička R${n + 2}`);
        }
        save(); document.querySelector(`[data-warmbox="${ex.id}"]`).innerHTML = warmHtml(ex, e);
        break;
      }
      case 'prep': w.prep[b.dataset.i] = b.checked; save(); break;
      case 'reserve2': w.entries[b.dataset.ex].reserve2 = b.checked; save(); break;
      case 'add-set': {
        const e = w.entries[b.dataset.ex], lst = e.sets[e.sets.length - 1];
        e.sets.push({ w: lst ? lst.w : '', r: '', done: false });
        save(); const y = window.scrollY; render(); window.scrollTo(0, y); break;
      }
      case 'del-set': {
        const e = w.entries[b.dataset.ex]; e.sets.pop();
        save(); const y = window.scrollY; render(); window.scrollTo(0, y); break;
      }
      case 'note': {
        const e = w.entries[b.dataset.ex]; e.showNote = true;
        const y = window.scrollY; render(); window.scrollTo(0, y);
        const ta = document.querySelector(`[data-note="${b.dataset.ex}"]`); if (ta) ta.focus();
        break;
      }
      case 'cardio': w.cardio = b.checked; save(); break;
      case 'finish': finish(); break;
      case 'cancel':
        if (confirm('Zahodiť rozpracovaný tréning? Nič sa neuloží.')) { S.active = null; stopTimer(); wake(false); save(true); go('home'); }
        break;
      case 'timer-plus': if (T) { T.end += 15000; T.total += 15; T.rang = false; tickTimer(); } break;
      case 'timer-minus': if (T) { T.end -= 15000; tickTimer(); } break;
      case 'timer-stop': stopTimer(); break;
      case 'del-workout':
        if (confirm('Vymazať tento tréning z histórie? Cyklus sa tým neposunie späť.')) {
          S.workouts = S.workouts.filter(x => x.id !== b.dataset.id); save(true); render();
        }
        break;
      case 'export': exportData(); break;
      case 'toggle-done': b.classList.toggle('on'); break;
      case 'save-cycle': {
        const c = parseInt($('#cycNum').value, 10);
        if (!(c >= 1)) { alert('Cyklus musí byť číslo od 1.'); return; }
        S.cycle = c;
        S.doneInCycle = [...document.querySelectorAll('[data-act="toggle-done"].on')].map(x => x.dataset.day);
        save(true); render(); break;
      }
      case 'reset':
        if (confirm('Naozaj vymazať všetky tréningy a nastavenia?') && confirm('Je to nevratné. Pokračovať?')) {
          S = L.newState(); stopTimer(); save(true); go('home');
        }
        break;
    }
  });

  document.addEventListener('input', ev => {
    const t = ev.target;
    if (t.dataset.f && S.active) {
      const st = S.active.entries[t.dataset.ex].sets[+t.dataset.i];
      st[t.dataset.f] = t.dataset.f === 'w' ? num(t.value) : (parseInt(t.value, 10) || '');
      save();
    } else if (t.dataset.work && S.active) {
      // pracovná váha vyplní nehotové série a prepočíta rozcvičku
      const id = t.dataset.work, e = S.active.entries[id];
      e.work = num(t.value);
      e.sets.forEach((st, i) => {
        if (st.done) return;
        st.w = e.work;
        document.querySelector(`input[data-ex="${id}"][data-i="${i}"][data-f="w"]`).value = fmt(e.work === '' ? null : e.work);
      });
      document.querySelector(`[data-warmbox="${id}"]`).innerHTML = warmHtml(L.exIn(S.active.day, id), e);
      save();
    } else if (t.dataset.note && S.active) {
      S.active.entries[t.dataset.note].note = t.value; save();
    }
  });
  document.addEventListener('change', ev => {
    if (ev.target.dataset.act === 'import' && ev.target.files[0]) importData(ev.target.files[0]);
  });

  // ---------- Štart ----------
  load();
  try {
    const t = JSON.parse(localStorage.getItem(KEY + '-timer'));
    if (t && S.active && t.end > Date.now() - 60000) { T = t; $('#timer').hidden = false; tInt = setInterval(tickTimer, 250); tickTimer(); }
  } catch (e) { }
  if (S.active) tab = 'workout';
  render();
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
})();
