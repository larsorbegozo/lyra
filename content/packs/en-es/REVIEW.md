# Review of the en-es pack (English for Spanish speakers)

**Status: not reviewed.** The Spanish meanings and hints in `glosses.txt` were drafted by Claude. Nothing here has been
checked by Lars or a native speaker yet. Do not call the pack finished, and do not publish it, until the boxes are ticked.

How to review: edit `glosses.txt`, run `npm run build:pack`, then `npm test`. Line format:
`term[#sense] | meaning ; variant | hint`.

## How ambiguity is handled (decided, no review needed)

- One line per **sense**. `right#correct` and `right#side` are two words, each with its own card and schedule.
- Everything between `;` is **one set of equivalent answers** (synonyms and regional variants, for example
  `coche ; carro ; auto`). Any of them is accepted; the first is the one shown.
- Where two lines share an English word or a Spanish meaning, I wrote a **hint** in Spanish for both. Hints are optional
  for the validator: a text game shows them (`findAmbiguousWords` says which words need one), an image game ignores them.
- The `#sense` name is part of the word's permanent id. Never rename one after the pack has shipped.

## Check: the hints read naturally in Spanish

Each of these has a hint that text games will show next to the word. Confirm the wording, and that it tells the senses apart.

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

- [ ] Example sentences: 383 of 389 words have one (`examples.txt`). The English is copied unchanged from Tatoeba's CC0
      export. Tatoeba has no CC0 English-Spanish pairs, so I drafted the Spanish; it is unreviewed like the glosses.
      Check the Spanish reads naturally, and that each English sentence shows the right sense of its word. Some Tatoeba
      sentences are informal or odd (internet slang, names); say which to swap.
- [ ] No example yet for: `run`, `however`, `shop`, `date.meeting`, `wide`, `trip` (no short, clean CC0 sentence fit
      the sense). Write one, or pick another from Tatoeba, and add it to `examples.txt`.
- [ ] No audio yet (a separate decision).
- [ ] Words were picked by hand from the NGSL top ranks: content words only. Say if any common word is missing.
- [ ] Games decide about hints: a text game shows the hint for words `findAmbiguousWords` lists, an image game does not;
      every game accepts every answer in `translations`.
