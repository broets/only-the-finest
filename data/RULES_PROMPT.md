Write the rules for the games in my night-out app, Only the Finest. For each game I need two things: short instructions a group can follow at a noisy table, and ready answers for the arguments people have about the rules. The result is one file, game-rules.json, that has to match the shape below exactly.

WHO READS IT
Friends on their phones, mid-game, some with a drink. Plain words, one idea per line, no jargon without explaining it. Funny is fine in the examples, never in a ruling.

HOW TO WORK
Do 5 games at a time, starting at the top of the list. Show me each batch in plain text and wait for my yes or changes before the next one. After the list, suggest up to 10 popular games that are missing, and only write the ones I pick.

RULES
1. Look up every game. Never write a rule from memory.
2. Use the best source there is: the maker's rulebook or the sport's governing body first, then a well-known rules reference. Link the exact page.
3. Do not make up information. If sources disagree or no rule exists, say so with "basis": "agree". Never present a house rule as an official one.
4. Write everything in your own words. Don't copy rulebook text.
5. My one-line versions below were not checked against a source. If one is wrong or misleading, put a corrected line in "how" and tell me. If it's right, use null.
6. Teams are crews of 1 to 4 people. If a game needs a set number of players, say in "setup" how crews can handle it, and call that a suggestion.
7. No drinking rules or penalties. If a game can hurt someone, such as axes or darts, put the venue's usual safety rule in "safety". Otherwise use null.

THE ARGUMENTS ("calls")
Give 2 to 6 per game: the disputes that really come up, most common first. Each one has:
- claim: what the person arguing says, in their words
- ruling: the answer in one line, starting with Yes, No, or Agree first
- why: the reason, tied to the rule
- example: a short, made-up moment that shows the ruling at work, with the numbers or cards worked out correctly. Use names like Sam and Alex, never real people
- basis: "official" if the maker or governing body says it, "common" if a rules reference says it's how most people play, "agree" if there's no settled rule
- source: the link that backs it up. Only "agree" may use null

SHAPE (this game is invented, to show the format only)
{
  "version": 1,
  "updated": "2026-12-30",
  "new_games": [
    { "id": "example-toss", "name": "Example Toss", "kind": "venue", "min": 2, "kids": true, "how": "Toss rings at the peg. First to 10." }
  ],
  "rules": [
    {
      "game": "example-toss",
      "how": null,
      "setup": ["Stand 10 feet from the peg.", "Suggestion for crews: take turns throwing."],
      "steps": ["Each side throws three rings.", "Score a point for each ring on the peg.", "The side that scored throws first next."],
      "win": "First to 10 points after both sides have thrown.",
      "agree_first": ["Whether you have to win by 2."],
      "safety": null,
      "sources": ["https://example.com/rules"],
      "checked": "2026-12-30",
      "calls": [
        {
          "claim": "It bounced off the ground and still landed on. That counts!",
          "ruling": "No. A ring has to land on the peg without touching the ground.",
          "why": "The rules only score a ring that goes straight from the hand to the peg.",
          "example": "Sam has 8. One ring lands clean and one bounces on. Only the clean one counts, so Sam has 9, not 10.",
          "basis": "official",
          "source": "https://example.com/rules"
        },
        {
          "claim": "You have to win by 2.",
          "ruling": "Agree first. The rules don't say.",
          "why": "Sources differ, so settle it before the first throw.",
          "example": "It's 10 to 9. If nobody agreed on win by 2, Alex wins now.",
          "basis": "agree",
          "source": null
        }
      ]
    }
  ]
}

LIMITS
- how: 90 characters. win, and each line of setup, steps and agree_first: 140. safety: 160
- claim and ruling: 110. why: 180. example: 220
- setup: 0 to 4 lines. steps: 2 to 7. agree_first: 0 to 4
- sources: every link you used for that game, https only. Each call's source must be in it
- checked: the date you looked, as YYYY-MM-DD
- kind: venue, table or anywhere. Table games also need "needs", such as "A deck of cards"
- new_games holds only games not on my list. If there are none, use []. Leave the invented game out

MY GAMES (id: my one-line version)
- trivia: One team per crew. Best score at the end wins.
- music-bingo: Mark the song when you hear it. First full line wins.
- bingo: First full line wins.
- karaoke: One song per crew. The table votes for the best.
- darts: Take turns throwing three. Count down from 301 to exactly zero.
- pool: Solids or stripes, then sink the 8-ball last.
- shuffleboard: Slide your pucks deepest without falling off. First to 15.
- foosball: Two on two. First to 5, no spinning.
- air-hockey: First to 7.
- ping-pong: First to 11, win by 2.
- skee-ball: Nine balls each. Add up your crew's scores.
- pinball: One game each. Highest score wins.
- arcade: Pick one machine. Highest score wins.
- bowling: Ten frames. Use each crew's average so sizes don't matter.
- mini-golf: Fewest strokes wins.
- axe-throwing: Five throws each. Follow the coach, and go before any drinks.
- cornhole: In the hole is 3, on the board is 1. First to 21.
- bocce: Closest to the little ball scores. First to 12.
- kan-jam: Throw the disc, your partner knocks it in. First to exactly 21.
- ladder-toss: Wrap the rungs. First to exactly 21.
- giant-jenga: Pull one, stack it on top. Whoever tips it loses.
- euchre: Partners, five cards, call trump. First to 10.
- hearts: Dodge hearts and the queen of spades. Lowest score wins.
- rummy: Build sets and runs. First to empty their hand wins.
- uno: Match the color or number. Call it on your last card.
- left-right-center: Roll and pass chips. Last one holding any wins.
- farkle: Keep rolling for points, or bank them before you bust.
- yahtzee: Three rolls a turn. Best card wins.
- liars-dice: Bid on all the dice, or call the bluff. Last one with dice wins.
- dominoes: Match the ends. First to play every tile wins.
- connect-four: Four in a row. Send one champion per crew.
- codenames: One-word clues to find your team's words first.
- catch-phrase: Describe it, pass it, don't be holding it at the buzzer.
- telestrations: Draw, guess, pass. See how wrong it went.
- charades: Act it out, no talking. One minute a turn.
- two-truths: Tell three things. A point for everyone you fool.
- twenty-questions: Yes or no only. Name it before you run out.
- name-that-tune: One person plays a few seconds. First to name it scores.
- categories: Pick a topic, go around the table. Repeat or freeze and you're out.
- would-you-rather: Guess what each person picks. Most right wins.
- most-likely-to: On three, everyone points. Most points at you, you tell the story.

BEFORE YOU GIVE ME THE FILE
Check it with a script, not by eye: valid JSON, every game once, every length, every link and date, every new game has rules. If you can open the GitHub repo broets/only-the-finest, run data/check-rules.js from its dev branch on the file instead. Then rework the numbers in every example and fix any that don't add up.

FINISH WITH
1. game-rules.json as a file I can download.
2. Which of my one-line versions were wrong, and what you changed.
3. Games where the sources disagreed, or where you couldn't find a good one.
