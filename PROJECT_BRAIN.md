# PROJECT BRAIN: only-the-finest

**What it is:** one front door to two games people play in the same room. *A night out* (Only the Finest) for friends, and *Family time* (Impostor).
**Status:** v3.3 is live on `main`. v5.5 (City lights, saved crews, clear the game, games in the night, games list, 57 real places, places admin) is on `dev`, waiting for a real-phone test and Capn's word to release.

## Lesson that leads every decision
First live night, 2026-12-27: used at the first bar, never opened again, and the night was a success. Get people together, then get out of the way. Fewer screens beat more features.

## How it fits together
- `src/` + `shared/` + `engine.js` + `qr.js` -> `node build.js https://onlythefinest-db-default-rtdb.firebaseio.com` -> `index.html`. Never edit `index.html`.
- `src/`: `page.html` (the shell), `style.css`, `sync.js` (settings, database), `helpers.js` (icons, rides, resets), `booking.js`, `sheets.js`, `art.js` (skyline, street, flour sack, `SEASON`), `screens.js`, `draw.js`, `actions.js`, `boot.js`. The parts are joined in the order listed in `page.html` and share one scope.
- `shared/feel.css` and `shared/feel.js` are how both games move: button press, screen glide, sheets that pull down, and `Feel.morph`, which changes only what is different. `build.js` copies them into `impostor/`; edit the ones in `shared/`.
- `Feel.swap` is for a new screen, `Feel.morph` for news on the same screen. `render()` in `draw.js` decides by comparing the screen's key.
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

## The look: City lights (picked 2026-12-29 from three)
- Black night, warm gold light, one bright thing per screen. Young Serif for titles, Figtree for the rest.
- Front door and welcome pages: Rochester skyline with the Times Square wings and the river bridge.
- Game screens: a street of six buildings, one per stop. Done stops stay lit with their score, tonight's is brightest, its door opens on arrival.
- The marquee sign holds whatever matters most on the screen. Impostor is always purple on the front door.
- The ROC flour sack is on the invitation. `SEASON = 'holiday'` in `src/art.js` brings back string lights, holly and the red bow.
- Canvas with all three looks: https://claude.ai/artifact/ALemVckGjjecJSMTa8FGwY

## Added in v5.1 (Capn asked, 2026-12-29)
- **Saved crews:** `shared/saved.js`, one list in this phone's storage (`otf:groups`), read and written by both games. Saving the same crews again updates them. A plain list of people from Impostor is split into two teams for a night out. A Home Screen copy and Safari keep separate lists on iPhone.
- **Clear the game:** Crews tab > This game (every phone, same crews, can be undone). Impostor: a button under the players once a round is played, and in Host controls. The front door can also forget the last night on this phone only.
- **Games in the night:** `S.game` holds the one game that is on: `{ id, name, by, host, k, room, p }`. `k: 'impostor'` opens `impostor/#night` on the starter's phone and `#r<room>` on the others, with names and the way back handed over in `impostor.night` on each phone. That game is stored apart (`impostor.nightgame`) from the family's own. Any other game is just a name. Finishing asks which crew won: 3 points in `adj/<game id>`, so two phones finishing at once still score it once. Far-away players don't see games.
- To add another built-in game: a cell in the `games` sheet, a branch in `startgame` and `gameCard`.

## Added in v5.2 (Capn asked, 2026-12-29)
- **Games:** `data/games.json`, 41 of them, built into the page. Each has a `kind` (venue, table, anywhere) and one line on how to play. Ids are permanent: places point at them.
- **Places:** `data/places.json`, read when the app opens, so a new list needs no rebuild. Since 2026-12-29 it holds Capn's 57 places around Fairport and Rochester; the button hides itself if the list is ever empty. Notes (closed days, holidays) show to the picking crew only, in the list and under their secret place. `data/PROMPT.md` is the prompt that makes the list in another chat; keep it in step with `data/check.js`.
- To add a list: put the file at `data/places.json`, run `node data/check.js`, then the tests, commit, `sh preview.sh`.
- Picking a place fills name, address and hint, and saves its id on the stop (`stops/sN/place`). Its games and tonight's trivia show only after arrival, so nothing gives the secret away. Editing the address drops the id.
- An event not checked in 60 days, or found on a listing site instead of the place's own page (`via: other`), says "call first". In a booking, events follow the date being booked. A night runs until 4 AM.
- The repo is public, so the places file is too: venues only, never anything about people.

## Added in v5.4 (Capn asked, 2026-12-29): the places admin
- Capn's rule: **do not make up information or invent facts.** A new place joins only if it matches a real business; anything unknown stays null or empty; nothing joins without his say-so.
- `match.js`: fuzzy matching, pure and tested against the whole list. `sure` needs a like name plus the same door (number, street, town) or the same spot. `close` is shown as a close match. Homes and streets are refused by map category.
- `src/scout.js`: when a typed stop is revealed, the phone that revealed it (and any admin phone in the night) first checks our list, then looks it up on Nominatim and, for misspellings, Photon. One lookup per place, spaced over a second apart, never while typing, never before arrival. `LOOKUPS = false` switches it off. Overpass is not used: its main server is for the OSM community only.
- Suggestions go to one shared room (`INBOX`). It holds only map facts, never what was typed or who typed it. It is public and writable by anyone who reads the code, so `sound()` rechecks every entry and nothing is automatic.
- `src/admin.js`, opened with `#admin`: Add or Skip, say what can be played and that it is open, then Make the new list, which writes a checked `places.json`. Decisions live on that phone. The page has no password because it can't change the app: only a commit can.
- New places carry the note "nobody has confirmed it's open" until the admin ticks it. Map data is OpenStreetMap's (ODbL), credited on the page.

## Changed in v5.5 (Capn asked, 2026-12-30): open stops are the default
- Capn: "secret locations needs to be an option and not the default. people want to know where they are going."
- Picking a place tells everyone: name, address, ride button, notes and tonight's trivia, on every phone. The switch "Keep it a secret" on the pick form, off by default, brings back the hint, the guessing and its points for that stop.
- The stop carries `open: true`. A stop or booking without it is a secret, so nothing saved before this change is given away. Don't flip that rule.
- An open stop has no guessing or stumped points; ratings, close picks, ideas and games still score. A secret can be opened up later, but not the other way round.

## Next up: rules for the games (prompt written 2026-12-30)
- Capn wants instructions plus "defense examples": ready answers for rule arguments, each with a claim, a ruling, why, a worked example and a source.
- `data/RULES_PROMPT.md` makes `game-rules.json` in another chat; `node data/check-rules.js game-rules.json` checks it. The app does not show rules yet: that gets built when the file arrives.
- The one-line `how` in `data/games.json` was written without checking sources. The prompt asks for corrections; apply them.

## Later: trivia nights that keep themselves current
Capn's idea: crews follow local places, and the list updates from their social feeds. Each event already carries `via`, `source` and `checked` for this. Instagram and Facebook block automatic reading, so the honest first steps are a weekly check of public pages with a person approving changes, then venues or crews posting updates themselves. Reading feeds directly needs a server, official access and accounts, which breaks "no accounts, no cost", so it belongs to the real app. `PLACES_URL` in `src/places.js` is the one line that moves the list to a service.

## Tests
`sh test/run.sh` runs everything on a copy: the unit tests, then `e2e`, `bar`, `impostor`, `feel`, `extras`, `places`, `admin` and `open`, each with a fresh stand-in database. `sh preview.sh` runs them itself and stops if one fails.
`test/feel.py` guards the smooth part: boxes and buttons are not replaced when news arrives, the main button clears the tab bar on a small iPhone, sheets pull down, and buttons are thumb-sized.

## Next
1. Real-phone test on the preview (Safari has never been checked).
2. Fix what that finds, then release: merge `dev` into `main` and delete `dev/`.

**Must not break**
- Late, double and offline taps (`move`, `late`, the queue in `src/sync.js`). `test/bar.py` guards this.
- Anyone out can pick a stop, even with host tools locked. This failed on the first live night.
- Old phones: respect reduced motion, 44px buttons, one clear next step per screen.

**Never checked on real phones:** Uber, Lyft, Maps and Contacts AutoFill on iPhone; address search; two real phones following each other in Impostor; anything in Safari.

**Open question:** does the front door need a new name? "Only the Finest" suits the night out, not family time.
