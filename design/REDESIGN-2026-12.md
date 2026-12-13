# Redesign of December 2026 ("night scenes")

Target look of the whole app, from six mockups Lars shared on 11 December 2026 (Inicio, Palabras, Misiones, Ligas,
Comunidad, Bienvenida + login). This file is the spec; `design/DESIGN.md` stays the source of truth for tokens, motion,
accessibility and everything not changed here, and its 🔒 rules still bind. Where this file and DESIGN.md disagree,
this file wins and DESIGN.md is updated in the PR that builds the change.

The mockups are in `design/redesign/` (`inicio`, `palabras`, `misiones`, `ligas`, `comunidad`, `bienvenida-login`). Every change ships one screen per pull request and passes
`design/SHIPPING.md`.

## Decisions (Lars, 11 December 2026)

| # | Question | Decision |
| --- | --- | --- |
| 1 | The "1450 ✦" balance and "+20" quest rewards | **No balance for now.** The header chip and the reward chips are not built. The streak stays. Reopen only with a written economy (it must not become a second currency, as keys were). |
| 2 | Tab order and bar style | **Keep Inicio in the middle** with the raised circle (§13). Only the bar's look takes the new style. |
| 3 | Chat tab in Comunidad | **Removed for now.** Comunidad is Amigos, Grupos, Partidas. No free text until a moderation plan is approved (§14 Later). |
| 4 | Login | **New look, same 6-digit email code.** Google and Apple sign-in come later as their own milestone, each needing Lars's approval as a dependency. |
| 5 | Voseo ("Aprendé", "tenés") | **Neutral Spanish (`es`)** for everyone. A regional `es-AR` override can come later (CLAUDE.md, open decisions). |
| 6 | Inicio's path | **Flat winding path as in the mockup**: round nodes with an icon, a check or a padlock, a glowing current node, a progress line. The isometric spike (`lars/iso-path-spike`) is parked, not deleted. |

## What is common to every tab

- **Scene background.** A night scene behind every tab: moon, stars, layered mountains and pines, drawn in Skia and
  painted once (nothing animates but the existing star twinkle budget, §6). Colors come from theme tokens; the pixel-art
  look is in the shapes, not in new literal colors.
- **Header** on all five tabs, same height and position: avatar (opens Perfil) with the learner's name and a chevron
  (what it opens is not decided; the mockup does not say, and today's language menu is §14), the streak chip, and a settings gear (opens Ajustes). No balance chip (decision 1).
  Today the header differs per tab; this makes it one component.
  Built in step 1 (`src/features/navigation/tab-header.tsx`): the language switch takes the balance chip's place and the
  gear waits for an Ajustes screen of its own (settings live inside Perfil today). The five tabs are night screens in
  both schemes (decided 11 December 2026), so the scene and the header sit at the pager's level and stay still while
  the screens slide.
- **Lyra on every tab.** A pose per tab on a grassy ledge at the top, with a speech bubble in Lyra's voice (§8) on
  Inicio, Palabras and Misiones; Ligas and Comunidad show her next to a banner / resting, with the tab title and a
  one-line subtitle instead of a bubble. Poses come from the pose-segment art (`tooling/mascot`). The bubble is a
  string through i18n and is never the only way to read the screen's purpose.
- **Cards** are rounded, 1dp bordered, `surfaceRaised`-style panels floating over the scene, with a lighter paper card
  for lists that need contrast (Misiones). Shapes, radii and spacing stay on theme tokens.
- **Tab screens keep no horizontal gestures** (§13 🔒), so the swipe between tabs still works.
- The 🔒 performance budget (§6) applies: the scene and Lyra must hold 60 fps while the pager moves.

## Screen by screen

### Inicio (the path)
- Header, then Lyra with a bubble ("Continúa tu ruta de aprendizaje" in neutral Spanish) and the lantern prop.
- A panel with the level and its progress ("A1 · Principiante", "7 / 10 lecciones") and a winding path inside it.
- Nodes: current (glowing ring, pulse), done (check badge), not reached yet (padlock). Each is one lesson; the node's icon
  is its topic's. Tapping the current node starts its session; the padlock is only a look, tapping still opens the node
  (13 December 2026).
- 13 December 2026: the art is pixel-art PNGs, not Skia shapes, and the details are in DESIGN.md §14 (Pixel-art Inicio),
  which wins over this section.
- What a "lesson" is and how nodes unlock comes from `docs/path-without-keys.md` (steps of up to 6 new words, a step is
  done when its words are taught, review nodes every two parts). This file only changes how it is drawn.
- Practice (Lars, 12 December 2026; not in the mockup): **Repaso** and **Contrarreloj** are two compact tiles docked
  above the main button, and the level panel also shows today's goal. The old Home screen and its `/panel` route are
  gone, so DESIGN.md §14 (Inicio) describes it.
- Open: the mockup's "A1" level label needs a source (CEFR level per pack part). Until the data exists, the panel shows
  the group name instead.

### Palabras
- Header, Lyra reading with the bubble "Explora todas las palabras", a title row with a total ("320 palabras").
- Below, one **row per topic**: colored icon tile, name, word count, percent learned with a thin bar, chevron.
  This replaces the path drawn in #183 as the main list of the tab; the part-by-part view stays one level in, inside
  the group screen. Percent is derived from word states, never stored (CLAUDE.md, data rules).
- Rows are virtualized and at least 48dp tall; the count and percent must not clip with long names or large fonts.

### Misiones
- Header, Lyra with the bubble "Misiones de hoy".
- A two-way switch **Diarias / Semanales** (a button switch, not a sideways pager, so the tab swipe stays free).
- "Progreso diario 2 / 3" with a bar, a paper card listing quests (icon, title, progress bar, done check), and a
  **Logros** row opening the achievements screen.
- Reward chips are not shown (decision 1). Completion is the reward; the check turns green.

### Ligas and Comunidad
Both stay **"Pronto"** (§13) until the server phase. The mockups become the design target and the blurred sketch,
so the sketch in `src/features/soon/sketches.ts` should be redrawn to match them (league badge + ranking; Amigos,
Grupos and Partidas, no Chat).
- 🔒 Scores shown to others are computed on the server from synced events (§14 Later).
- Names and faces in the mockup are placeholders; avatars of other people wait for the profile moderation plan.

### Bienvenida and login
- **Bienvenida:** a paper-colored sky with the Lyra wordmark, one line of neutral Spanish ("Aprende vocabulario,
  practica todos los días y alcanza tus metas."), **Crear cuenta** (primary) and **Iniciar sesión** (outline), Lyra asleep
  by the lantern at the bottom. The guest-first rule from §14 Onboarding is unchanged: the app is usable without an
  account, so this screen must not be a wall.
- **Login:** Lyra with the "¡Volvamos a aprender!" title, the email field, the same code step as today, the
  "Iniciar sesión" button, and the line "¿No tienes cuenta? Regístrate". No password field, no "o continuar con" row
  until Google and Apple are approved (decision 4).

## Art needed (blocks the visuals, not the logic)

- Lyra poses: reading (Palabras), lying with a bubble (Misiones), sitting with a banner (Ligas), resting (Comunidad),
  sitting with the lantern (Inicio), asleep (Bienvenida), and the login sitting pose.
- Scene layers: moon, cloud bands, two mountain layers, pines, grass ledge, lantern, books, banner, observatory.
- Topic icons for Palabras (one per topic) and the quest icons.
- Every asset records source and license in `content/LICENSES.md` or the pack metadata (CLAUDE.md, Content).

## Build order (one pull request each)

1. Scene background and the shared header (no behavior change).
2. Tab bar restyle (order unchanged).
3. Palabras topic list.
4. Misiones redesign.
5. Bienvenida and login look.
6. Inicio path (flat), once `docs/path-without-keys.md` is settled.
7. Pronto sketches for Ligas and Comunidad.
8. Later, own milestones: Google and Apple sign-in, Ligas, Comunidad, any economy.

## Not verified yet

Nothing here is built. Each step must be tried on the Galaxy A22 5G, in light and dark, with the largest system font
and with long text, before it merges.
