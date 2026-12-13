# Revisión de las palabras (en-es)

Hoja: `revision-palabras.csv` (en esta carpeta). Se abre con Numbers, Google Sheets o Excel.
Sacada de `pack.json` en el commit `59165fe` (3 dic 2026): con ese commit puedo ver qué cambiaste.
Las filas van en el orden en que se enseñan: grupo, parte y palabra.

## Cómo rellenarla

- **Corrige directamente en la celda** lo que esté mal: traducción, pista, ejemplo en inglés o en español.
- En **Estado** pon `OK` si la revisaste y está bien, `CAMBIADO` si tocaste algo y `DUDA` si no lo tienes claro.
  Una fila vacía cuenta como no revisada.
- En **Comentario** explica lo que no quepa en una celda, por ejemplo "esta palabra sobra" o "debería estar en otro grupo".
- **No toques la columna ID.** Es la identidad permanente de la palabra, porque el progreso guardado se refiere a ella.

## Qué significa cada columna

- **Inglés**: la palabra que se enseña. Si es la palabra equivocada, no la cambies aquí: dilo en Comentario.
  Cambiarla es crear una palabra nueva, y tiene que estar en la lista NGSL.
- **Forma que se muestra**: cómo aparece en el juego (por ejemplo "to say"). Si está vacía, se muestra la palabra tal cual.
- **Traducción**: la primera variante es la que se muestra. Las demás, separadas por ` ; `, también se aceptan
  como correctas al escribir (`coche ; carro ; auto`). Puedes añadir, quitar o reordenar variantes.
- **Pista**: aclara qué sentido de la palabra es (`right` correcto / `right` lado). Empieza con mayúscula y va sin punto final.
- **Ejemplo en inglés**: es frase de Tatoeba o escrita para Lyra. Tiene que usar la palabra tal cual se enseña
  ("bring", no "brought") y ser fácil para un principiante. Si la cambias, hay que regrabar su audio. De eso me encargo yo.
- **Ejemplo en español**: la traducción. Escribe el pronombre (yo, tú, él...) siempre que el inglés lo tenga.
- **Orden de la frase**: para el juego «Ordena la frase». Pon `ÚNICO` si la frase en inglés solo se puede ordenar
  de una manera ("I need more sleep."), y `LIBRE` si admite más de una ("Please stand here." / "Stand here, please.").
  Solo se usan las `ÚNICO`; una celda vacía cuenta como no revisada y la frase no se usa. Solo importan las frases
  de 3 a 8 palabras: en las demás puedes dejarla vacía.
  **Ya viene rellenada con mi propuesta** (426 `ÚNICO`, 170 `LIBRE`): yo juzgué cada frase y, en la duda, puse `LIBRE`
  (una frase que no se usa no hace daño; una mal marcada `ÚNICO` sí, porque el juego daría por mala una frase
  correcta). Corrige las que no te cuadren. Marqué `LIBRE` las que admiten mover un adverbio o un complemento de
  tiempo ("Today I am busy"), poner una cláusula delante ("Because it's locked, I can't open it"), el "please" al
  principio o al final, o dar la vuelta a "A is B".

## Cuando me la devuelvas

Pásame el archivo (o déjalo en esta carpeta) y dime "aplica la revisión de palabras".
Yo lo comparo con el original, llevo los cambios a `glosses.txt` y `examples.txt` (y el orden de las frases a `word-order.txt`), reconstruyo el pack, regenero
los audios que cambien para que los escuches, y abro un PR con la lista de cambios.

Ninguno de estos dos archivos está en git. No hagas `git clean` mientras esté a medias.
