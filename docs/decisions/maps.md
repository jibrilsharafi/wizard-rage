# Maps, drawn arenas and unlocking

## Maps and sizes

### Five maps, from 12 to 100 mages
- Decided: Courtyard 12 mages, Frozen Lake 30, Lava Isles 50, Labyrinth 70, Wildlands 100. You choose a map by how many mages are in it.
- Why: Crowded matches are frantic and small ones are slower, and people want both. On small maps each mage has more room and a match is short.
- Instead of: Three maps with 70 mages each, as in the first version.
- When: 25 Dec 2026 (9c25f56, c911557)

### Rush Hour, up to 500 mages
- Decided: A solo win in Wildlands opens Rush Hour, map 6, just before the drawn arena. Its radius is 340 m at 500 mages and scales with the square root of the crowd. It has five sectors (see "A city and a forest"), the four difficulties and its own Rage ladder. At the device limit the crowd rule reduces area by the same factor that would have increased the population.
- Why: At Wildlands density only 112 of 500 Master bots were standing after 20 s. With 726 square meters per mage instead of 266, 254 were standing. The same seed finished with 500 distinct places and 149 trips by teleport. The storm waits 25 s and closes in 245 s so nobody has to spend the whole match walking.
- Instead of: Bringing back the fallen, which would turn a solo fight into a race for repeated kills. Packing extra Rage bots beyond the device limit would break the frame budget.
- When: 31 Dec 2026, version 1.8.0

### A crowd that fits the device
- Decided: Before the first Rush Hour match, play 900 ms of a hidden 250-mage Master fight, two ticks per picture. Spells start early so they are part of the test. Use the 80th percentile of the cost with a 23 ms budget, rounding down to groups of 25, from 50 to 500. A screen says that the device is being tested, with a bar, then shows the count for 1.6 s. Keep it for this version. Eight frames in a row over 34 ms drop pixels first. A five-second window below 30 frames per second cancels the result and caps the next measurement at three quarters of this crowd, down to 50.
- Why: A warm device needs headroom. The menu uses 50 mages. During play the camera loads nearby mages and pets and attaches nearby blocks of scenery. A 12 m grid finds nearby objects in their original order.
- Instead of: A fixed crowd for every device or removing opponents during play. A test without a word, which looked like the game was stuck.
- Note: In Chrome on the same PC, with an Intel Arc GPU, 500 mages ran at 16.7 ms a frame, 95th percentile 19.4 ms, on all three screen sizes. No phone was measured.
- Note: Simulation only on this PC, Node 24, seed 843, 500 Master bots, first 1,200 ticks at 60 Hz. With the 1.7.2 simulation and the scaled Wildlands fixture in `node tests/crowd.mjs wild` the mean was 13.05 ms and p95 was 24.21 ms. Rush Hour with `node tests/crowd.mjs` measured 3.84 ms and 6.93 ms. These are different layouts. The scaled fixture stretches Wildlands beyond its original navigation bounds. `node tests/seeded.mjs` compares intermediate and final state in 13 ordinary matches against 1.7.3.
- When: 31 Dec 2026, version 1.8.0

### A city and a forest
- Decided: Rush Hour has five equal sectors: volcano, city, snow, forest and canyon. The city has a street every 24 m and a solid building on most blocks. The forest has many more trees and bushes. The other maps do not change.
- Why: On a map this large three grounds repeated themselves. Streets give long lines of fire and corners, trees give cover.
- Instead of: Houses to walk into, which the camera from above could not show.
- When: 31 Dec 2026, version 1.8.0

### Guarded shrines
- Decided: Each sector of Rush Hour has one shrine that is hard to reach, two when the radius is 200 m or more. Behind a ring of lava with one way in it gives 40 XP, 120 health and 3 spells in a row for 15 s. In a maze of two rings, with lava on both ways round, it gives 60 XP, full health and 4 in a row for 20 s. They rest for 60 s. The spells after the first do 60% of the damage. Blue and violet crystals show how many spells in a row it gives.
- Why: Asked by the player: risk must pay, with prizes of different strength. In one match of 250 Master bots they were captured 7 times, as often as the four normal ones.
- Instead of: Only more XP, which nobody would notice in a fight. Every spell at full damage, which would be three or four mages in one.
- When: 31 Dec 2026, version 1.8.0

### The whole map at the start
- Decided: Rush Hour begins with a small map of all of it: the five sectors, the shrines with their prize, where you are and where your team is. It goes away after 4 s, or as soon as you walk after 1.5 s. Map in the menu of the match opens it again.
- Why: On 340 m nobody knows where to go, and a guarded shrine is worth a trip only if you know it is there.
- Instead of: A flight of the camera over the map, which would have to load all of it and slow down a phone. A map always on the screen, which covers the fight on a phone. The other maps, small enough to learn by walking.
- When: 31 Dec 2026, version 1.8.0

### The violet express
- Decided: Each jump pad in Rush Hour has a one-way spiral 5 m beside it. Stepping on it skips 45% of the distance to the center. The little ring marks the exit. Reserve the landing during construction and check the ground, storm, lava, walls and rocks again at use.
- Why: A way across the larger map should get you into trouble faster without killing you on arrival.
- Instead of: Random exits or two-way pads that throw a mage straight back.
- When: 31 Dec 2026, version 1.8.0

### More mages, more to pick up
- Decided: The number of hearts and crystals follows the number of mages.
- Why: not recorded. Everyone keeps the same share (deduced).
- When: 25 Dec 2026 (9c25f56)

### The Labyrinth always has a second way
- Decided: No place of the Labyrinth is closed in, there is always another way round.
- Why: not recorded. Nobody can be trapped without a choice (deduced).
- When: first version (11ab602)

### A map is chosen by its picture
- Decided: The maps are in a row to swipe, each with a real picture of it. A locked one says what opens it, such as "Win on Easy".
- Why: The earlier picker was not clear and its pictures were blurry. Dashes with no explanation said nothing.
- Instead of: The earlier picker with small drawings.
- When: 25 Dec 2026 (ee6d6fb, cfd574e, 712d7f9)

### Draw your own arena
- Decided: A player can paint an arena of 9 x 9 tiles, with walls, rocks, bushes, ice, lava, pads and shrines, for 8, 12, 20 or 32 mages. It can be played alone or online.
- Why: not recorded
- When: 25 Dec 2026 (b95c94b, 88b8a6a, 0f979c1)
- Note: The four sizes are replaced by "From 2 to 120 mages on a drawn arena"

### From 2 to 120 mages on a drawn arena
- Decided: A slider sets how many mages play on a drawn arena, any number from 2 to 120. The rocks a player painted always stay, and mages start next to them.
- Why: Four fixed sizes were a limit without a reason. With 2, 32, 64, 100 and 120 mages, three matches each, every match ended, and 120 cost about 1 ms a tick on a computer. Rocks used to disappear under who starts there, and with 120 mages there would be hardly any left.
- Instead of: The buttons 8, 12, 20 and 32. More than 120, which is the limit for phones.
- Note: It now goes to 500, see "Up to 500 mages on a drawn arena".
- When: 31 Dec 2026, version 1.7.2

### Up to 500 mages on a drawn arena
- Decided: Alone, the slider goes to 500 mages: one by one at first, then in larger steps. Above 120 the device is tested first with 900 ms of that very match, hidden, and the match gets as many mages as it can hold, never fewer than 120. A slow match lowers the number for the next one.
- Why: Absurd matches are the point of the arena, and only the device knows how many mages it can hold.
- Instead of: One limit for all, which is either low for a computer or too slow for a phone.
- Note: Online the device of the host is tested, see "Rush Hour online".
- When: 31 Dec 2026, version 1.8.0

### A drawn arena can be tiny or huge
- Decided: A slider sets the size, from 3 x 3 to 23 x 23 tiles of 7 m. The drawing stays in the middle. The ground, the crystals, the hearts and the time of the storm follow the size.
- Why: Absurd matches are the point of it, such as 120 mages in a closet. The largest is as wide as Wildlands, because the rules and the messages to friends stop at about 100 m from the center.
- Instead of: Always 9 x 9 tiles.
- Note: Here, and only here, the storm switches off the jump pads it has reached. With pads everywhere nobody ever landed, and the match had no end.
- When: 31 Dec 2026, version 1.7.2

### A drawn arena is only for fun
- Decided: A match on a drawn arena gives the trophy of the arena, with 8 mages or more, and nothing else: no wins, no other trophies, no steps in the spell tree. It stays in the history, out of the numbers at the top.
- Why: It is a place for funny tests. With one bot and no walls, 100 wins would take no time.
- Instead of: Counting it like every other match, as before.
- When: 31 Dec 2026, version 1.7.2

### One name for every drawn arena
- Decided: It is called "Custom arena" everywhere, on its card, in its editor and for friends.
- Why: There is only one, so a name of its own said nothing.
- Instead of: A name chosen by the player. "My arena" on the card and another name elsewhere, which was one too many.
- When: 31 Dec 2026, version 1.7.2

### Rules of a drawn arena
- Status: replaced by "A brush works in the middle too"
- Decided: The center is always a shrine, walls side by side join, and an arena that closes somebody in cannot be played.
- Why: not recorded. Everyone must be able to reach everyone else (deduced).
- When: 25 Dec 2026 (0667b01, 88b8a6a)

### A brush works in the middle too
- Decided: The middle starts as a shrine, including after Clear or Surprise me. Every brush works there. A jump pad there points north. Walls still join and must leave a way out. The storm closes completely and switches off the last pad.
- Why: The player decides what belongs in the middle. Even when the last safe spot is a pad or ice, the match must end.
- Instead of: A permanent shrine, or putting one back on every load. Only old drawings used blank grass to mean a shrine.
- When: 31 Dec 2026, version 1.7.3

### A round plan for a round arena
- Decided: Show the real grass border in the editor and both previews. Only tiles with all four corners on the ground can be painted or played. A mage without a clear start among the tiles starts on the grass.
- Why: The corners of a square drawing could put walls and rocks beyond the edge. Players need to see where they can walk.
- Instead of: Enlarging the world beyond the reach of online coordinates, or keeping partial tiles that cannot hold a whole brush.
- When: 31 Dec 2026, version 1.7.3

### Your arena is the last card
- Decided: The arena you drew is in the same row as the maps, at the end.
- Why: not recorded
- When: 25 Dec 2026 (76369c0)

## Unlocking

### Each map has its own ladder
- Decided: A win on a map opens the next larger map. Beating a difficulty opens the next one on that map only.
- Why: not recorded
- Instead of: One limit for all maps and one for all difficulties, replaced the same evening.
- When: 25 Dec 2026, first form b95c94b, then d6d2a6e

### Rage, a ladder without end after Master
- Decided: A win on Master opens Rage 1 on that map, and each level opens the next. The bots are those of Master, and each of the first ten levels adds a rule that is the same for everybody and stays: faster storm, half the hearts, more exploding rocks, more damage, more lava, more mages, fallen mages explode, a storm that hurts more, faster ultimates, less health. After level 10 one of the rules grows at each level, without end.
- Why: Master was the end of the game. New rules change how you play, and need no equipment. The order goes from what you notice least to what changes the match most. With 3 matches of the new Master bots for each map and level (0, 5, 10, 25 and 45) every match ended, and Wildlands went from 139 s to 97 s at level 25 and 75 s at level 45. The storm killed 1% of the bots at most.
- Instead of: Bots that cheat with more health or damage, against "Bots play by your rules". A single ladder for all maps, against "Each map has its own ladder".
- When: 28 Dec 2026, version 1.3.0
- Note: Never more than 120 mages, or phones cannot keep up.

### Old wins count
- Decided: Wins from before the ladders, still in the match history, open what they would have opened.
- Why: not recorded. Nobody should lose what was already won (deduced).
- When: 25 Dec 2026 (d6d2a6e)

### The arena editor opens with a Master win
- Decided: Drawing arenas opens after one win on Master, on any map.
- Why: not recorded
- When: 25 Dec 2026 (b95c94b)

### Ten taps on Rage
- Decided: Ten quick taps on the word Rage open every map, difficulty, look and pet. They never give a trophy. Ten more go back to what was really won.
- Why: not recorded
- When: 25 Dec 2026 (b95c94b), way back on 26 Dec 2026 (6ad862b), version 1.2.0

### A hint, not an explanation
- Decided: The word Rage shrinks and shakes a little more at each tap. Nothing says what it does.
- Why: To let people suspect that the word can be pressed, without telling them. A line about skipping the tutorial was removed, because the tutorial can be skipped anyway.
- Instead of: A written message.
- When: 26 Dec 2026 (c3ade1c), version 1.1.0

### A button that deletes everything
- Decided: Settings has a button that deletes everything saved on the device, after asking.
- Why: not recorded
- When: 25 Dec 2026 (03d048e)
