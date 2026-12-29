Build the places list for my night-out app, Only the Finest. The result is one file, places.json, that drops straight into the app, so the shape below has to be exact.

AREA: Fairport, NY first, then Pittsford, Penfield, East Rochester, Victor and the city of Rochester.
SIZE: 40 places, in batches of 10. Show me each batch as a short list (name, town, games, trivia night) and wait for my yes, no or changes before the next one.

WHAT I WANT
Places a group of couples in their 40s and 50s would enjoy for one stop on a night out: bars, breweries, pubs, restaurants with a bar, arcades, bowling, live music. Favor locally owned places and places with something to play. Include some that work with kids and some that are good with zero-proof drinks.

RULES
1. Look up every place on the web. Never list one from memory.
2. Only list a place if a page shows it is open now. Put that page in "source" and today's date in "checked". If you can't confirm it, leave it out and tell me.
3. Never guess. If you can't find a fact, use null, or an empty list for games and events.
4. Only add a game if a page says the place has it. Only add an event if a page gives its day and start time.
5. For trivia and other weekly events, use the place's own website or public social page first. Link the exact page. If the newest mention is over 60 days old, leave the event out and tell me.
6. Read public pages only. Don't sign in anywhere, and don't copy post text, photos or anyone's personal details.
7. "hint" is a funny clue for guessers, up to 90 characters. It must not contain any word from the place's name, its street or its town.
8. Map positions must come from a map or listing page. If you can't get them, use null for both lat and lon.

SHAPE
{
  "version": 1,
  "area": "Fairport and Rochester, NY",
  "updated": "2026-12-29",
  "places": [
    {
      "id": "example-tavern-fairport",
      "name": "Example Tavern",
      "type": "bar",
      "address": "1 Sample St",
      "town": "Fairport",
      "state": "NY",
      "zip": "14450",
      "lat": 43.1,
      "lon": -77.44,
      "price": 2,
      "games": ["darts", "pool"],
      "events": [
        { "game": "trivia", "day": "tue", "start": "19:00", "via": "facebook", "source": "https://example.com/post", "checked": "2026-12-29" }
      ],
      "kids": true,
      "zero_proof": null,
      "patio": true,
      "hint": "Bring quarters and low expectations",
      "note": null,
      "links": { "website": "https://example.com", "instagram": null, "facebook": null },
      "source": "https://example.com",
      "checked": "2026-12-29"
    }
  ]
}

ALLOWED VALUES
- id: name and town in lowercase, joined by dashes, never repeated. Never change an id later.
- type: bar, brewery, cidery, winery, distillery, pub, restaurant, cafe, arcade, bowling, activity, music, park, other
- price: 1 to 4, or null
- day: mon, tue, wed, thu, fri, sat, sun
- start: 24-hour time, like 19:00
- via: website, instagram, facebook, phone, visit, other
- kids, zero_proof, patio: true, false or null
- dates: YYYY-MM-DD
- links: full https addresses, or null
- games, and "game" in events, only from this list:
  trivia, music-bingo, bingo, karaoke, darts, pool, shuffleboard, foosball, air-hockey, ping-pong, skee-ball, pinball, arcade, bowling, mini-golf, axe-throwing, cornhole, bocce, kan-jam, ladder-toss, giant-jenga, euchre, hearts, rummy, uno, left-right-center, farkle, yahtzee, liars-dice, dominoes, connect-four, codenames, catch-phrase, telestrations, charades, two-truths, twenty-questions, name-that-tune, categories, would-you-rather, most-likely-to
  Weekly things go in "events". Things that are always there go in "games". If a place has a game that isn't on the list, tell me instead of adding it.

BEFORE YOU GIVE ME THE FILE
Check it with a script, not by eye: valid JSON, every id different, no place listed twice, every game on the list, every day, time, date and link in the right form, lat and lon both filled or both null, a source and checked date on every place and event. If you can open the GitHub repo broets/only-the-finest, run data/check.js from its dev branch on the file instead. Fix everything it flags.

FINISH WITH
1. places.json as a file I can download.
2. A short list of anything you left out or couldn't confirm.
3. Which nights have trivia, by day.
