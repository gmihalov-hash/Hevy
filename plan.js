// 5-dňový plán (22. 12. 2026): Ramená+ruky – voľno – Push – Pull – Nohy+core – Chrbát+hruď – voľno
// kind: 'bench' = váha, série a opakovania podľa tabuľky `bench` (slot = stĺpec tabuľky)
//       'hyp'   = dvojitá progresia: horný počet vo všetkých sériách → + inc, 2× pod spodným → −5 %
//       'bw'    = vlastná váha, iba opakovania
// rest = pauza v sekundách pre časovač, restTxt = pauza podľa plánu, rir = opakovania v zásobe
// warm = rozcvičkové série: kg (pevná váha) alebo pct (podiel pracovnej váhy) alebo txt (bez váhy)
//        rest = pauza po sérii, over = iba ak je pracovná váha vyššia, opt = voliteľná
// pair = cvik, s ktorým sa série striedajú
const PREP = ['Pás 3–5 min, svižná chôdza', '10–15 krúžení ramenami', '15 ťahov s gumou alebo ľahkou kladkou k tvári'];
const LIGHT = r => [{ pct: 0.5, r }]; // plán píše len „ľahká séria“, 50 % je zvolená hodnota
const HALF = r => [{ pct: 0.5, r }];

const PLAN = {
  version: 3,
  startCycle: 2, // 1. týždeň tabuľky benchu bol odcvičený pred nahratím plánu
  days: [
    {
      id: 'RR', short: 'Ramená', name: 'Ramená + ruky', restAfter: true, prep: PREP, ex: [
        { id: 'ohp', name: 'Tlak nad hlavu (multipress/stroj)', sets: 4, reps: [5, 8], rir: '1–2', rest: 180, restTxt: '3 min', kind: 'hyp', inc: 2.5,
          warm: [{ txt: 'prázdna os', r: 10 }, { pct: 0.5, r: 5 }, { pct: 0.7, r: 3 }, { pct: 0.85, r: 1 }] },
        { id: 'lat-db', name: 'Bočné rozpažky', sets: 4, reps: [12, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 1, warm: HALF(10),
          tip: 'Po výšku ramien, mierne dopredu, bez švihu.' },
        { id: 'rev-pecdeck', name: 'Reverse pec-deck', sets: 3, reps: [15, 20], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
        { id: 'incline-curl', name: 'Biceps na šikmej lavičke', sets: 3, reps: [8, 12], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 1, warm: LIGHT(10),
          tip: 'Lavička 45–60°, ruky visia za telom, lakte sa nehýbu dopredu.' },
        { id: 'skull', name: 'Francúzsky tlak EZ', sets: 3, reps: [8, 12], rir: '1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5, warm: LIGHT(10),
          tip: 'Spúšťaj za hlavu, nie k čelu, lakte mierne za kolmicou.' },
        { id: 'curl-cable', name: 'Biceps na kladke', sets: 2, reps: [12, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
        { id: 'tri-bar', name: 'Sťahovanie kladky rovnou tyčou', sets: 2, reps: [12, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
      ],
    },
    {
      id: 'PUSH', short: 'Push', name: 'Push', prep: PREP, ex: [
        { id: 'bench', name: 'Rovný bench', slot: 'push', sets: 4, reps: [5, 5], rir: '1–2', rest: 210, restTxt: '3–4 min', kind: 'bench', inc: 2.5,
          warm: [{ kg: 20, r: 10, rest: 60 }, { kg: 60, r: 5, rest: 60 }, { kg: 80, r: 3, rest: 60 }, { kg: 100, r: 1, rest: 60 }, { kg: 107.5, r: 1, rest: 60, over: 112.5 }],
          warmLastRest: 180 },
        { id: 'incline-bb', name: 'Šikmý bench 30°, os', sets: 3, reps: [8, 10], rir: '1–2', rest: 150, restTxt: '2–3 min', kind: 'hyp', inc: 2.5, start: 80,
          warm: [{ pct: 0.6, r: 5 }], tip: 'Tyč na hornú časť hrudníka, pár centimetrov pod kľúčne kosti.' },
        { id: 'lat-db', name: 'Bočné rozpažky', sets: 4, reps: [12, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 1, warm: HALF(10),
          tip: 'Po výšku ramien, mierne dopredu, bez švihu.' },
        { id: 'pecdeck', name: 'Pec-deck', sets: 3, reps: [10, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
        { id: 'tri-oh', name: 'Extenzia nad hlavou na kladke', sets: 4, reps: [10, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5, warm: HALF('10–12') },
        { id: 'tri-rope', name: 'Sťahovanie kladky lanom', sets: 2, reps: [10, 12], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
      ],
    },
    {
      id: 'PULL', short: 'Pull', name: 'Pull', prep: PREP, ex: [
        { id: 'pulldown', name: 'Sťahovanie kladky nadhmatom (~1,5× šírka ramien)', sets: 4, reps: [6, 8], rir: '1–2', rest: 150, restTxt: '2–3 min', kind: 'hyp', inc: 2.5,
          warm: [{ pct: 0.5, r: 10 }, { pct: 0.75, r: 5 }], tip: 'Ťahaj lakťom, hore nechaj lopatku úplne sa natiahnuť.' },
        { id: 'row-machine', name: 'Veslovanie na stroji s oporou hrude (úzky/neutrálny úchop)', sets: 4, reps: [8, 10], rir: '1–2', rest: 150, restTxt: '2–3 min', kind: 'hyp', inc: 2.5,
          warm: LIGHT(8), tip: 'Ťahaj lakťom, vpredu nechaj lopatku úplne sa natiahnuť.' },
        { id: 'straight-arm', name: 'Straight-arm pulldown s lanom', sets: 3, reps: [12, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
        { id: 'rev-pecdeck', name: 'Reverse pec-deck', sets: 3, reps: [15, 20], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
        { id: 'scott', name: 'Scottov stroj', sets: 3, reps: [8, 12], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5, warm: LIGHT(10) },
        { id: 'hammer', name: 'Kladivkový biceps s jednoručkami', sets: 2, reps: [10, 12], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 1 },
      ],
    },
    {
      id: 'N', short: 'Nohy', name: 'Nohy + core', prep: PREP.slice(0, 1), ex: [
        { id: 'hack', name: 'Hacken drep', sets: 4, reps: [5, 8], rir: '1–2', rest: 180, restTxt: '3 min', kind: 'hyp', inc: 5,
          warm: [{ txt: 'prázdny stroj', r: 10 }, { pct: 0.5, r: 6 }, { pct: 0.7, r: 4 }, { pct: 0.85, r: 2 }] },
        { id: 'rdl', name: 'RDL', sets: 3, reps: [6, 10], rir: '2', rest: 180, restTxt: '3 min', kind: 'hyp', inc: 2.5,
          warm: [{ pct: 0.5, r: 6 }, { pct: 0.5, r: 6, opt: true }] },
        { id: 'legpress', name: 'Legpress', sets: 2, reps: [10, 12], rir: '1–2', rest: 120, restTxt: '2 min', kind: 'hyp', inc: 5 },
        { id: 'legext', name: 'Predkopávanie', sets: 3, reps: [10, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5, warm: LIGHT(12) },
        { id: 'legcurl', name: 'Zakopávanie', sets: 3, reps: [10, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5, warm: LIGHT(12) },
        { id: 'calf', name: 'Lýtka v stoji', sets: 4, reps: [10, 15], rir: '0–1', rest: 60, restTxt: '45–60 s', kind: 'hyp', inc: 5, pair: 'lat-db' },
        { id: 'lat-db', name: 'Bočné rozpažky', sets: 3, reps: [12, 20], rir: '0–1', rest: 60, restTxt: '45–60 s', kind: 'hyp', inc: 1, pair: 'calf', warm: HALF(10),
          tip: 'Po výšku ramien, mierne dopredu, bez švihu.' },
        { id: 'leg-raise', name: 'Zdvihy nôh vo vise', sets: 3, reps: [10, 15], rir: '1', rest: 90, restTxt: '90 s', kind: 'bw', inc: 0 },
      ],
    },
    {
      id: 'CH', short: 'Chrbát', name: 'Chrbát + hruď', restAfter: true, prep: PREP, ex: [
        { id: 'bench', name: 'Rovný bench', slot: 'ch', sets: 3, reps: [6, 6], rir: '2–3', rest: 180, restTxt: '3 min', kind: 'bench', inc: 2.5,
          warm: [{ kg: 20, r: 10, rest: 60 }, { kg: 60, r: 5, rest: 60 }, { kg: 80, r: 3, rest: 60 }], warmLastRest: 150 },
        { id: 'tbar', name: 'T-bar row s oporou hrude', sets: 4, reps: [6, 8], rir: '1–2', rest: 150, restTxt: '2–3 min', kind: 'hyp', inc: 2.5,
          warm: [{ pct: 0.5, r: 8 }, { pct: 0.75, r: 4 }] },
        { id: 'incline-db', name: 'Šikmý tlak jednoručky 30°', sets: 3, reps: [8, 12], rir: '1–2', rest: 120, restTxt: '2 min', kind: 'hyp', inc: 2, warm: LIGHT(8) },
        { id: 'pulldown-close', name: 'Sťahovanie kladky úzko', sets: 3, reps: [8, 12], rir: '1', rest: 120, restTxt: '2 min', kind: 'hyp', inc: 2.5, warm: LIGHT(10) },
        { id: 'cable-fly', name: 'Rozpažky na kladke zdola nahor', sets: 2, reps: [12, 15], rir: '0–1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
        { id: 'cable-crunch', name: 'Crunche na kladke v kľaku', sets: 3, reps: [10, 15], rir: '1', rest: 90, restTxt: '90 s', kind: 'hyp', inc: 2.5 },
      ],
    },
  ],
  // Rovný bench na 8 týždňov, vychádza z 1RM 140 kg: w = kg, s = série, r = opakovania
  bench: [
    { push: { w: 110, s: 4, r: 5 }, ch: { w: 95, s: 3, r: 6 } },
    { push: { w: 110, s: 4, r: 5 }, ch: { w: 97.5, s: 3, r: 6 } },
    { push: { w: 112.5, s: 4, r: 5 }, ch: { w: 100, s: 3, r: 6 } },
    { push: { w: 115, s: 4, r: 4 }, ch: { w: 100, s: 3, r: 7 } },
    { push: { w: 95, s: 2, r: 5 }, ch: { w: 80, s: 2, r: 6 }, light: true },
    { push: { w: 115, s: 4, r: 5 }, ch: { w: 100, s: 3, r: 8 } },
    { push: { w: 117.5, s: 4, r: 4 }, ch: { w: 102.5, s: 3, r: 6 } },
    { push: { w: 120, s: 1, r: null }, ch: { w: 90, s: 2, r: 6 }, test: true },
  ],
  benchJump: { slot: 'push', from: 2, w: 115 }, // 4 × 5 v 2. týždni s 2 v zásobe → v 3. týždni rovno 115 kg
  failFactor: 0.95, // −5 % po 2 neúspechoch po sebe
  cardioMin: '15–20',
  // Názvy z predchádzajúcich verzií plánu (kvôli histórii)
  legacyDays: { D1: 'Push', D2: 'Pull', D3: 'Nohy + core', D4: 'Horná časť', T1: 'Hruď + chrbát A', T2: 'Hruď + chrbát B' },
  legacyEx: { 'flat-db': 'Rovný tlak jednoručky', 'lat-cable': 'Bočné rozpažky na kladke' },
};

if (typeof module !== 'undefined') module.exports = PLAN;
