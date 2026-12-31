# The idea of the game

## Idea and name

### A battle royale of mages in the browser
- Decided: Many mages, one storm that closes, the last one alive wins. Seen from above, played in a browser tab.
- Why: not recorded
- When: first version (11ab602)

### No install, no account, one page
- Decided: The game is a static page. It asks for no account and keeps progress on the device.
- Why: not recorded for the first version. A static page can be hosted for free and has no server to keep running.
- When: first version (11ab602), public page on 25 Dec 2026 (92c5472)

### The name Wizard Rage
- Decided: The game changed name from Trimancer to Wizard Rage. The old saved progress still loads.
- Why: not recorded
- Instead of: Trimancer, the first name. Why it was dropped is not recorded.
- When: 25 Dec 2026 (a401fbe)

### The angry mage as icon
- Decided: The icon is an angry mage with a red hat and yellow eyes.
- Why: It says both "wizard" and "rage" at once.
- Instead of: A hat alone, the three elements (hard to read at the size of a tab), and a gothic W on a flame.
- When: 25 Dec 2026 (79ced51)

### Always night
- Decided: The colors of the game stay dark, also when the device uses a light theme.
- Why: The arena is a place at night.
- When: first version (11ab602)

### Balance numbers in one file, and a Balance lab
- Decided: Every number worth balancing is in one file. A lab page runs hundreds of bot matches and ranks elements, spells and upgrades.
- Why: To run simulations, see who wins, and balance on that. The lab gives each bot a build before the match, so spells that take long to complete are not judged only by those who survived.
- When: 25 Dec 2026 (f3f620b, 62cec93, b6aee74, 7fb9866)

### Free and open source
- Decided: The game is free, with the MIT license and its author in the home and in Settings.
- Why: not recorded
- When: 25 Dec 2026 (c14c584), version 1.0.0

### No numbers that may change in the readme
- Decided: The readme is for players and does not promise a number of mages, maps or friends.
- Why: Those numbers change with the versions, and the text would become wrong.
- When: 26 Dec 2026 (702e7da, 0a1cf22)
- Note: The rule is only for the readme: the home still says "100 mages, one storm".

### The readme is a visit to the therapist
- Decided: The readme tells the game with the joke of the films: complaints to open, one element each, then the patients, therapy in a group and the places. The pictures move and are in `docs/readme`, cut from the films or filmed with the game.
- Why: The old pictures were still or old, and a list of features is boring to read. A short film shows a fight better than words.
- Instead of: One heading for each feature, each with its paragraph.
- When: 31 Dec 2026, version 1.7.1
- Note: The part of the trailer that says how many mages there are is cut, see "No numbers that may change in the readme".

## Postponed

### Statistics and feedback
- Decided: The game collects nothing, and has no form for comments.
- Why: A static page cannot see the matches of others, so a small server would be needed. It is to be thought through first.
- Instead of: A message after each match, with map, difficulty, elements, upgrades and result, to balance on real people and not only on bots. No names or addresses would be kept.
- When: 26 Dec 2026
- Status: postponed

### How many people are playing now
- Decided: The game does not show it.
- Why: Nobody sees all the matches without a service that counts them.
- When: 25 Dec 2026
- Status: postponed, together with the statistics

### Accounts, and codes that carry progress to another device
- Decided: There are none. Progress stays in the browser where it was made.
- Why: not recorded
- When: first version (11ab602)
- Note: No source discusses codes for progress.

### Matches run by a server
- Decided: The host's device runs the match, not a server.
- Why: A server would remove the advantage of the host, the visible addresses and the end of the match when the host leaves. But it must always be on, so it is worth it only if many people play. The rules have no browser code, so they could run there.
- Instead of: A server that runs every online match.
- When: 26 Dec 2026
- Status: postponed

### A filter for names
- Decided: Names in public games are shown as they are written.
- Why: not recorded. It is a known limit.
- When: 26 Dec 2026, version 1.1.0
- Status: open
