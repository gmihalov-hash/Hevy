# Tréningový denník

Osobná PWA na zapisovanie 5-dňového plánu: Ramená + ruky, Push, Pull, Nohy + core, Chrbát + hruď.

- Rozcvička pred tréningom a rozcvičkové série pri cvikoch, váhy sa rátajú z pracovnej váhy. Do progresie a objemu sa nepočítajú
- Rovný bench podľa 8-týždňovej tabuľky (cyklus = týždeň), nesplnené sa opakuje, 2× po sebe −5 %
- Ostatné cviky: dvojitá progresia, 2× po sebe pod spodným počtom −5 %, sleduje sa zvlášť pre každý deň
- Časovač pauzy so zvukom, história, odhad 1RM, export a import zálohy (JSON)
- Dáta iba v telefóne (localStorage), funguje offline

Plán sa upravuje v `plan.js` (pri zmene zvýš `version` a `VERSION` v `sw.js`). Testy: `node test/logic.test.js`.
