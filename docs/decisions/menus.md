# Menus, tutorial, words and languages

## Tutorial and guide

### A tutorial to play, not to read
- Decided: The tutorial is a practice field where each step waits until you have done it. It ends with a fight against one easy mage.
- Why: not recorded
- Instead of: Pages of text (b95c94b). Then steps without small games (a44d622).
- When: 25 Dec 2026 (a44d622, 1b9ff35)

### Once, before the first match
- Decided: The tutorial starts before the first match, solo or online. Skip counts as done, and Settings can play it again. Since version 1.2.2 it does not stop who comes with an invite or a code.
- Why: not recorded
- Instead of: A tutorial without a way to skip it, except for ten taps on Rage.
- When: 25 Dec 2026 (a44d622, f87a667), version 1.0.0

### The spell tree
- Decided: The guide shows the 27 spells as a tree to tap, and every spell and ultimate can be tried at once.
- Why: not recorded for the tree. The three trees are side by side because one above the other was too long and not clear.
- Instead of: One tall tree.
- When: 25 Dec 2026 (aea134b, 8522fcb)
- Note: Since version 1.6.0 the tree fills its side of the screen on a computer, because the names were too small to read.

### Fewer words, more numbers
- Decided: The guide is made of cards, with small labels for damage, healing, time and XP, and visible Try buttons. One choice of level replaces the table of upgrades.
- Why: There was too much text. The numbers were liked and stayed. It was not clear that an ultimate could be pressed.
- Instead of: Paragraphs and a large table.
- When: 26 Dec 2026 (c028b1e), version 1.1.0

## Words and jokes

### One word for each thing
- Decided: Match, duel, round, game, map, XP, health, device. Each has one meaning, and the other words for it are not used.
- Why: The same thing had several names, such as run and match, or room and game.
- Instead of: "Energy points", which became XP, "HP" and "arena" for every map.
- When: 25 Dec 2026 (e794ee5), version 1.0.0
- Note: The list is in AGENTS.md

### The same action looks the same everywhere
- Decided: The same action has the same words, icon and style on every screen. The way out is at the top right. A button says where it goes, never "Done", "Close" or "OK".
- Why: not recorded beyond being the same everywhere.
- When: 25 Dec 2026 (e794ee5), version 1.0.0
- Note: Checked by a test

### Jokes when somebody falls
- Decided: A kill, a death and a win get a short line that depends on the element. Each is a known idiom. No insults, and no jokes in buttons, errors or instructions.
- Why: not recorded for the jokes. They stay out of instructions because those must be clear at once (deduced).
- When: 25 Dec 2026 (c14c584), version 1.0.0

### Teams are chosen on the home
- Decided: Under Battle royale there is a row with Alone, Pairs, Fours and Two teams. The lobby of who hosts has the same row, and it is the same choice.
- Why: It changes the match more than the difficulty does, so it has to be seen. One choice for both places means nobody sets it twice. It works with every difficulty, with Rage and on a drawn arena too, and a line says that team wins open nothing.
- Instead of: A setting, where nobody would find it. A screen of its own before the match, one more tap every time.
- When: 30 Dec 2026, version 1.5.0
- Note: On a phone the line about the match under the title makes room for it. Names of players and choices take a second line when they are long, they are never cut.

### Say less on the home
- Decided: Lines that say what everybody can see were removed, such as "Every difficulty is open here".
- Why: They are obvious and take space.
- When: 26 Dec 2026 (c3ade1c), version 1.1.0

### The map is the largest thing on the home
- Decided: The map card takes all the height the rest leaves, up to 340 px. The elements are one low row with the picture next to the name. What each spell does is under it only on large screens. The line "or" above Play online is gone.
- Why: The maps were a thin strip, on a phone with the browser bar and on a computer, while the elements took twice the room they need (Jibril).
- Instead of: Elements that scroll too, which would hide two of the three. A height guessed for each screen size, which needed a new exception for every row added.
- When: 31 Dec 2026, version 1.7.3

## Languages

### Five languages
- Decided: English, Italian, French, German and Spanish. The game starts in the language of the device, or in English. Settings can change it.
- Why: not recorded
- When: 26 Dec 2026 (483c4ee), version 1.2.0

### What travels stays in English
- Decided: What is saved or sent to other devices is in English, and each device translates it on its screen.
- Why: not recorded. Two people in the same game can use two languages (deduced).
- When: 26 Dec 2026 (483c4ee), version 1.2.0

### Translate the meaning
- Decided: Names and jokes are adapted, not translated word by word. In German "Black Sun" is "Dunkle Sonne".
- Why: The literal German name is a Nazi symbol. A text must also be as short as the English one, or it does not fit on a phone.
- Instead of: Literal translations.
- When: 26 Dec 2026 (483c4ee), version 1.2.0

### A flag for each language, low in Settings
- Decided: Each language has its flag and its own name, near the end of Settings.
- Why: A flag is found at a glance, also by who cannot read the language the game is in. The game already starts in the language of the device, so few people need the choice.
- Instead of: Names only, near the top. The flags are drawings, because Windows has no flag emojis.
- When: 26 Dec 2026, version 1.2.1
