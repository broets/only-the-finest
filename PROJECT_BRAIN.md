# PROJECT BRAIN: only-the-finest

**What it is:** one front door to two games people play in the same room. *A night out* (Only the Finest) for friends, and *Family time* (Impostor).
**Status:** v3.3 is live on `main`. v4.0 is on `dev`.

## Lesson that leads every decision
First live night, 2026-12-27: used at the first bar, never opened again, and the night was a success. Get people together, then get out of the way. Fewer screens beat more features.

## How it fits together
- `src.html` + `engine.js` + `qr.js` -> `node build.js https://onlythefinest-db-default-rtdb.firebaseio.com` -> `index.html`
- `impostor/` is plain files. `build.js` only stamps their links so phones load fresh copies: run it before every commit. It was copied from the `impostor-game` repo; this copy is the one to edit from now on.
- `impostor/js/live.js` keeps phones on the host's round. The host writes one note to `rooms/CODE/imp`; everyone else listens.
- Data: Firebase Realtime Database, free Spark plan. Rules in `rules.json`. Never upgrade to Blaze.
- `sw.js` keeps a copy of each page for bad signal.

## Branches
- `main` is what friends open: https://broets.github.io/only-the-finest/
- `dev` is where work happens. Preview: https://broets.github.io/only-the-finest/dev/ (a copy of dev's files in `main`'s `dev/` folder, refreshed by hand).
- Release: merge `dev` into `main` and delete the `dev/` folder.

## Locked decisions
- No accounts, no app store, no cost.
- Impostor keeps its own bright look. The night out stays black and gold.
- The secret word stays hidden on other phones until the host's phone has scored the round.

## Tests
`node --test test/engine.test.js impostor/test/engine.test.js`, then with `node build.js` (no address) and `node test/mock.js` running, one at a time with a fresh mock: `test/e2e.py`, `test/bar.py`, `test/impostor.py`.
