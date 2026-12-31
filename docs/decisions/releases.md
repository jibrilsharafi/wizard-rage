# Versions and music

## Versions

### News after an update
- Decided: After an update the home shows what is new, until it is read or a match starts. A page left open looks for a newer version every ten minutes and offers to reload, never during a match.
- Why: not recorded. A page left open would never tell that there is a new version (deduced).
- When: 25 Dec 2026 (1b747a0), version 1.0.0
- Note: Since version 1.1.0 the notice is gold and louder, because it matters (c3ade1c).

### Every change that a player notices is a version
- Decided: 1.0.1 for a fix or for more of something that is already there, 1.1.0 for something new, 2.0.0 for a different game.
- Why: Without a new number nobody is told to reload.
- When: 25 Dec 2026 (1b747a0)
- Note: The help with aiming came out as 1.0.1 although it was new. Why is not recorded.
- Note: Since 31 Dec 2026 more of the same is a small version too, such as a larger arena or a larger map.

### Notes for players
- Decided: Each version has a title and at most six notes, each with an icon, a title and one short line.
- Why: To be clearer and more interesting to read.
- Instead of: A list of sentences, as in 1.0.0 and 1.0.1.
- When: 26 Dec 2026 (a675a6d), version 1.1.0

### New and fixed are apart
- Decided: The notes of a version are in two groups, New in gold and Fixed in green and smaller. Every note has an icon.
- Why: In one list a small fix looked as big as a new feature, and fixes alone were a plain line of text.
- When: 29 Dec 2026, version 1.4.0

### Different versions do not meet online
- Decided: Two devices with different versions of the online part do not find each other.
- Why: They would not understand each other, and the match would break (deduced).
- When: 25 Dec 2026

## Music

### Our own music, which follows the match
- Decided: The music is written for the game and made by the browser, with no audio file. It gets faster and fuller when few mages are left or the fight is close. The Mute button stops it too.
- Why: not recorded
- When: 26 Dec 2026 (6cdfd8d), version 1.1.0

### Two tunes
- Decided: One tune for the menus and one for the match, which begins with a blow at each match and at each round of a duel.
- Why: With one tune nobody noticed that the match had begun.
- Instead of: The same tune played faster.
- When: 26 Dec 2026 (bd911ce), version 1.2.0

## Decisions

### Decisions are written down by theme
- Decided: Every choice of game design is in `docs/decisions`, one short file for each theme, with an index of titles. The code says how, these files say why.
- Why: To know why something is this way, and what was already tried, without reading the whole history.
- Instead of: One file, too long to read. Comments in the code, which explain the code and not the game. OpenSpec, a process of proposals and specs that is too heavy for a game this size.
- When: 26 Dec 2026, version 1.2.1
