# Lyra design

Status: **direction not set yet.** The design session (phase 4, before the first real screen) fills in every section marked
*To decide*, with numbers. Until then only placeholder screens exist, and nothing ships that a user would see as finished.

## Principles (fixed)

- **Playful, not childish.** The audience is adults and teens 13+. Games feel rewarding and alive; screens stay calm.
- **One thing at a time.** A study screen has one task and one obvious action. No noise: anything that neither informs nor
  helps is removed.
- **Feedback you can feel.** Every answer gets immediate visual feedback, with sound and haptics where they help, and
  never only color (people with color blindness must get it too).
- **Fast on the A22 5G.** Motion is part of the design, and it holds 60 fps on the reference phone or it is cut.
- **Built from shared pieces.** Every screen uses the tokens in `src/ui/theme` and the shared components in `src/ui`. A
  pattern this file does not cover is designed here first, in the same pull request, then built.
- **Light and dark**, both designed, following the system setting.
- **Spanish UI**: copy is written for Spanish speakers (natural, tú form), and layouts survive text 30% longer than expected.

## Tokens (`src/ui/theme`)

*To decide in the design session*, each with exact values:

- Color: semantic tokens (background, surface, text, text muted, primary, correct, wrong, hint, border), light and dark
- Type: font family, scale (sizes and line heights), weights allowed
- Space: spacing scale
- Shape: radii, control heights, the 48dp minimum touch target
- Motion: durations, easing curves, what reduce-motion replaces each with
- Sound and haptics: which events get which feedback

## Components

*To decide*: buttons, answer options, progress, cards, feedback banner, session header, tab bar.

## Screens

*To decide*: onboarding, home, game session, session results, learn (word list and detail), stats, profile.
