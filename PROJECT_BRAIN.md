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

## Next: v5, modern look and smooth feel
Goal: it should feel like an app someone paid for, and still be put away early. No new features until this is done.

**Known rough spots**
- Every change redraws the whole screen (`innerHTML` in `render()`, in both games). That is why screens jump and nothing animates between steps. Update only what changed, then add transitions.
- `src.html` is one large file. Split it into parts (styles, screens, sync, sheets) that `build.js` still joins into one page.
- The two games share no buttons, type or spacing. Give them one set of parts with two themes: black and gold, and Impostor's bright colours.
- Artwork is flat hand-drawn SVG. Give it depth, light and a little motion. Keep the Flower City / Flour City sack, and make the Christmas parts a season that can be switched off.
- Host tools and the start page are long lists. Cut before restyling.

**Order**
1. Agree the look on two screens (front door, one game screen) before touching the rest.
2. Fix redrawing, then transitions: stop reveal, score reveal, card flip.
3. Artwork and icons. 4. Rename the front door if Capn wants one. 5. Real-phone test, then release.

**Must not break**
- Late, double and offline taps (`move`, `late`, the queue in `src.html`). `test/bar.py` guards this.
- Anyone out can pick a stop, even with host tools locked. This failed on the first live night.
- Old phones: respect reduced motion, 44px buttons, one clear next step per screen.

**Never checked on real phones:** Uber, Lyft, Maps and Contacts AutoFill on iPhone; address search; two real phones following each other in Impostor; anything in Safari.

**Open question:** does the front door need a new name? "Only the Finest" suits the night out, not family time.
