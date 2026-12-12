# Denník FST-7

Osobná PWA na zapisovanie 4-dňového FST-7 plánu (D1 Push, D2 Pull, D3 Nohy + core, D4 Horná časť).

- Zápis sérií (kg × opakovania), časovač pauzy so zvukom
- Cykly D1–D4 namiesto kalendárnych týždňov, upozornenia na pravidlá voľných dní
- Nábeh FST-7 5/6/7 sérií, 8. cyklus deload (bez FST-7, polovica sérií, −10 %)
- Návrh váhy: silové cviky +2,5 kg za cyklus (hacken +5 kg), pod 5 opak. zopakovať, 2× po sebe −10 %; ostatné dvojitá progresia
- História, odhad 1RM, export/import zálohy (JSON)
- Dáta iba v telefóne (localStorage), funguje offline

Plán sa upravuje v `plan.js`. Testy logiky: `node test/logic.test.js`.
