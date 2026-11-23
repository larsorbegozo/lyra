# Review of the en-es pack (English for Spanish speakers)

**Status: not reviewed.** The Spanish meanings in `glosses.txt` were drafted by Claude. Nothing here has been checked by
Lars or a native speaker yet. Do not call the pack finished, and do not publish it, until the boxes below are ticked.

How to review: edit `glosses.txt` (format `word | meaning ; meaning`, first meaning = most common), run
`npm run build:pack`, then `npm test`.

## Check first: words where one Spanish word cannot cover the English one

Each of these has several senses; confirm the meanings listed and their order.

- [ ] `right` (correcto ; derecho)  `back` (atrás ; espalda ; de vuelta)  `mean` (significar ; querer decir)
- [ ] `light` (luz ; ligero)  `kind` (tipo ; amable)  `second` (segundo)  `rest` (descansar ; descanso)
- [ ] `date` (fecha ; cita)  `season` (estación ; temporada)  `ring` (anillo ; sonar)  `rock` (roca ; piedra)
- [ ] `fly` (volar ; mosca)  `bank` (banco)  `park` (parque)  `plant` (planta)  `pick` (elegir ; recoger)
- [ ] `even` (incluso)  `still` (todavía)  `quite` (bastante)  `sorry` (perdón ; lo siento)

## Check next: the same Spanish word for two English words

A game that goes Spanish to English cannot tell these apart, so decide how each should be handled (keep, or change one).

- [ ] `mañana`: `morning` and `tomorrow`
- [ ] `casa`: `home` and `house`   `grande`: `big` and `large`   `tipo`: `kind` and `type`
- [ ] `niño`: `child`, `boy` and `kid`   `chico`: `boy`, `kid` and `guy`   `tarde`: `evening` and `afternoon`
- [ ] `centro`: `middle` and `center`   `pueblo`: `town` and `village`   `historia`: `story` and `history`
- [ ] `trabajo`: `work` and `job`   `hablar`: `talk` and `speak`   `mirar`: `look` and `watch`   `solo`, `lejos`, `también`

## Check last: regional choices

The pack uses plain `es` for everyone (CLAUDE.md, open decisions). Where regions differ, several meanings are listed:

- [ ] `car` (coche ; carro ; auto)  `computer` (computadora ; ordenador)  `drive` (conducir ; manejar)
- [ ] `guy` (tipo ; chico)  `kid` (niño ; chico)  `husband` (esposo ; marido)

## Also open

- [ ] No example sentences yet (Tatoeba's CC0 sentences are the planned source; that needs a separate download approval).
- [ ] No audio yet (a separate decision).
- [ ] Words were picked by hand from the NGSL top ranks: content words only. Say if any common word is missing.
