# Review of the en-es pack (English for Spanish speakers)

**Status: not reviewed.** The Spanish meanings and hints in `glosses.txt` were drafted by Claude. Nothing here has been
checked by Lars or a native speaker yet. Do not call the pack finished, and do not publish it, until the boxes are ticked.

How to review: edit `glosses.txt`, run `npm run build:pack`, then `npm test`. Line format:
`term[#sense] | meaning ; variant | hint`.

## How ambiguity is handled (decided, no review needed)

- One line per **sense**. `right#correct` and `right#side` are two words, each with its own card and schedule.
- Everything between `;` is **one set of equivalent answers** (synonyms and regional variants, for example
  `coche ; carro ; auto`). Any of them is accepted; the first is the one shown.
- If two lines share an English word or a Spanish meaning, **both need a hint** in Spanish. The pack validator rejects the
  pack otherwise, so a clash cannot slip in.
- The `#sense` name is part of the word's permanent id. Never rename one after the pack has shipped.

## Check: the hints read naturally in Spanish

Each of these has a hint a learner will see next to the word. Confirm the wording, and that it tells the senses apart.

- [ ] `right` (correcto / derecho)  `back` (espalda / de vuelta)  `light` (luz / ligero)  `date` (fecha / cita)
- [ ] `ring` (anillo / sonar)  `fly` (volar / mosca)  `break` (romper / descanso)  `play` (jugar / tocar)  `touch` (tocar)
- [ ] `hope` / `wait` (esperar)  `strong` / `loud` (fuerte)  `home` / `house` (casa)  `other` / `another` (otro)
- [ ] `sure` / `safe` (seguro)  `morning` / `tomorrow` (mañana)  `evening` / `afternoon` / `night` (tarde, noche)
- [ ] `look` / `watch` (mirar)

## Check: choices I made to avoid a clash

To keep two English words from sharing one Spanish word, I gave them different Spanish words. Check each is natural, and
tell me if a better Spanish word shared between them (with hints) would teach more.

- [ ] `talk` = charlar ; conversar, `speak` = hablar
- [ ] `maybe` = tal vez, `perhaps` = quizás   `also` = también, `too` = demasiado
- [ ] `show` = mostrar, `teach` = enseñar   `keep` = mantener ; conservar, `save` = guardar ; ahorrar ; salvar
- [ ] `story` = cuento ; relato, `history` = historia   `way` = manera ; modo, `road` = carretera ; camino
- [ ] `boy` = chico ; muchacho, `girl` = chica ; muchacha, `child` = niño ; niña
- [ ] `job` = empleo ; puesto, `work` = trabajar ; trabajo   `town` = pueblo, `city` = ciudad
- [ ] `leave` = irse ; marcharse (no `dejar`), `let` = dejar, `allow` = permitir   `spend` = gastar, `pass` = pasar
- [ ] `letter` = carta ; letra, `card` = tarjeta (no playing card)   `middle` = medio, `center` = centro   `rest` = descansar ; reposar

## Check: words I dropped as redundant

`large` (same as `big`), `kid` (same as `child`), `guy` (informal), `away`, `village` (same as `town` in Spanish).
- [ ] Say if you want any of them back; each would need a hint or a distinct Spanish word.

## Also open

- [ ] No example sentences yet (Tatoeba's CC0 sentences are the planned source; that needs a separate download approval).
- [ ] No audio yet (a separate decision).
- [ ] Words were picked by hand from the NGSL top ranks: content words only. Say if any common word is missing.
- [ ] Games must use the hint: show it whenever a card's term or answer is shared (the pack's `hint` field is always
      present in those cases), and accept every answer in `translations`.
