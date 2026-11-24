# Shipping checklist

A change merges only when every line that applies is true. Lint and tests enforce what they can; the rest is checked by
opening the change on the phone. Numbers marked *(DESIGN.md)* come from the design session and are filled in there.

## Works
- [ ] `npm run check` is green locally and CI is green on the pull request
- [ ] Tried on the Galaxy A22 5G (Expo Go or a development build), not only in a simulator or on web
- [ ] Works in airplane mode wherever studying is involved, and nothing is lost after closing and reopening the app

## Built from what exists
- [ ] Only theme tokens and shared components from `src/ui`; no literal colors, sizes or durations
- [ ] Any new pattern is designed in `design/DESIGN.md` in the same pull request

## Looks finished
- [ ] Type, color, spacing and radii follow the tokens *(DESIGN.md)*
- [ ] Light and dark both checked
- [ ] Spanish copy is natural, and layouts hold with longer text and with the system font size at its largest

## Feels right
- [ ] Touch (games, feedback, drag, scroll, transitions) holds 60 fps on the A22 5G; ambient and celebration animation stays
  within the budget (never below 45 fps); all of it runs on the UI thread and uses the motion tokens *(DESIGN.md §6)*
- [ ] Nothing pops in or out in one frame; leaving is quicker than arriving
- [ ] With reduce motion on, motion is replaced as DESIGN.md says
- [ ] Answer feedback is immediate and never relies on color alone

## Every state
- [ ] Empty, loading, error and offline states designed
- [ ] Long words and long translations, many items in lists
- [ ] Back button and gestures on Android behave as expected

## Accessible
- [ ] Touch targets at least 48dp
- [ ] Icon-only controls have accessibility labels; TalkBack reads the screen in a sensible order

## Honest
- [ ] Screenshots or a recording from the phone for every changed screen in the pull request
- [ ] What was not verified is listed plainly
