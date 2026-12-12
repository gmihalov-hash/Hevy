// 4-dňový FST-7 plán: Push – Pull – Nohy – Horná časť
// kind: 'strength' = silový cvik s pevným navyšovaním za cyklus
//       'hyp'      = dvojitá progresia
//       'fst'      = FST-7 finišer (nábeh 5/6/7 sérií, v deloade sa vynecháva)
//       'bw'       = vlastná váha, iba opakovania (max)
// rest = pauza v sekundách, inc = krok váhy v kg

const PLAN = {
  days: [
    {
      id: 'D1', name: 'Push', ex: [
        { id: 'bench', name: 'Rovný bench', sets: 4, reps: [5, 8], rest: 150, kind: 'strength', inc: 2.5 },
        { id: 'lat-db', name: 'Bočné rozpažky jednoručky', sets: 4, reps: [12, 15], rest: 75, kind: 'hyp', inc: 1 },
        { id: 'pecdeck', name: 'Pec-deck', sets: 7, reps: [10, 12], rest: 40, kind: 'fst', inc: 2.5 },
        { id: 'tri-rope', name: 'Sťahovanie kladky lanom (triceps)', sets: 3, reps: [8, 10], rest: 75, kind: 'hyp', inc: 2.5 },
        { id: 'tri-oh', name: 'Extenzia nad hlavou na kladke', sets: 3, reps: [10, 12], rest: 75, kind: 'hyp', inc: 2.5 },
      ],
    },
    {
      id: 'D2', name: 'Pull', ex: [
        { id: 'pulldown', name: 'Sťahovanie nadhmatom (~1,5× šírka ramien)', sets: 4, reps: [5, 8], rest: 150, kind: 'strength', inc: 2.5 },
        { id: 'row-machine', name: 'Veslovanie na stroji s oporou hrude (úzko/neutrálne)', sets: 3, reps: [8, 10], rest: 120, kind: 'hyp', inc: 2.5 },
        { id: 'straight-arm', name: 'Straight-arm pulldown (lano)', sets: 7, reps: [10, 12], rest: 40, kind: 'fst', inc: 2.5 },
        { id: 'rev-pecdeck', name: 'Reverse pec-deck', sets: 3, reps: [15, 20], rest: 60, kind: 'hyp', inc: 2.5 },
        { id: 'scott', name: 'Scottov stroj', sets: 3, reps: [8, 10], rest: 75, kind: 'hyp', inc: 2.5 },
        { id: 'hammer', name: 'Kladivkový biceps jednoručky', sets: 3, reps: [10, 12], rest: 75, kind: 'hyp', inc: 1 },
      ],
    },
    {
      id: 'D3', name: 'Nohy + core', ex: [
        { id: 'hack', name: 'Hacken drep', sets: 4, reps: [5, 8], rest: 150, kind: 'strength', inc: 5 },
        { id: 'rdl', name: 'RDL', sets: 3, reps: [8, 10], rest: 150, kind: 'hyp', inc: 2.5 },
        { id: 'legpress', name: 'Legpress', sets: 3, reps: [10, 12], rest: 120, kind: 'hyp', inc: 5 },
        { id: 'legcurl', name: 'Zakopávanie', sets: 3, reps: [10, 12], rest: 75, kind: 'hyp', inc: 2.5 },
        { id: 'legext', name: 'Predkopávanie', sets: 7, reps: [10, 12], rest: 40, kind: 'fst', inc: 2.5 },
        { id: 'calf', name: 'Lýtka v stoji', sets: 4, reps: [12, 15], rest: 60, kind: 'hyp', inc: 5 },
        { id: 'leg-raise', name: 'Zdvihy nôh vo vise', sets: 3, reps: [0, 0], rest: 60, kind: 'bw', inc: 0 },
      ],
    },
    {
      id: 'D4', name: 'Horná časť', ex: [
        { id: 'ohp', name: 'Tlak nad hlavu – multipress', sets: 4, reps: [5, 8], rest: 150, kind: 'strength', inc: 2.5 },
        { id: 'incline-db', name: 'Šikmý tlak jednoručky 30°', sets: 4, reps: [8, 10], rest: 120, kind: 'hyp', inc: 2 },
        { id: 'tbar', name: 'T-bar row s oporou hrude', sets: 4, reps: [8, 10], rest: 120, kind: 'hyp', inc: 2.5 },
        { id: 'pulldown-close', name: 'Sťahovanie úzko', sets: 3, reps: [8, 10], rest: 120, kind: 'hyp', inc: 2.5 },
        { id: 'cable-fly', name: 'Rozpažky na kladke zdola nahor', sets: 3, reps: [12, 15], rest: 75, kind: 'hyp', inc: 2.5 },
        { id: 'lat-cable', name: 'Bočné rozpažky na kladke', sets: 7, reps: [12, 15], rest: 40, kind: 'fst', inc: 1.25 },
        { id: 'skull', name: 'Francúzsky tlak EZ', sets: 3, reps: [8, 10], rest: 90, kind: 'hyp', inc: 2.5 },
        { id: 'incline-curl', name: 'Biceps na šikmej lavičke', sets: 3, reps: [10, 12], rest: 75, kind: 'hyp', inc: 1 },
        { id: 'cable-crunch', name: 'Crunche na kladke v kľaku', sets: 3, reps: [12, 15], rest: 60, kind: 'hyp', inc: 2.5 },
      ],
    },
  ],
  blockLength: 8,       // 8. cyklus = deload
  deloadFactor: 0.9,    // −10 % váhy v deloade
  failFactor: 0.9,      // −10 % po 2 neúspechoch po sebe
  cardioMin: '15–20',
};

if (typeof module !== 'undefined') module.exports = PLAN;
