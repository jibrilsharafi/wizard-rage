# Duel

### One against one, best of three
- Decided: A duel is a separate mode, on its own small round map, and the first to win two rounds wins.
- Why: Two people are enough to play, so it is easy to fill.
- Instead of: A normal match with two mages. In 800 of them the winner was who collected more crystals: the higher level won 92%, and nobody completed a spell.
- When: 26 Dec 2026 (00403f0, f7e058d), version 1.2.0

### Every card once
- Decided: Before each round both choose a whole mage: shape, power, aftermath and ultimate. In each of these four places an element can be used only once in the whole duel. So the third round is made by what is left.
- Why: The strongest spell cannot be repeated. With free choices, repeating a top spell wins 76% of the duels and repeating a weak one 21%. With the cards the best way to split them wins 56% and the worst 36%.
- Instead of: Free choices at each round. Everything at the maximum, where all mages are the same and a round ends in 7 to 16 s. One more element at each round, where two earths win 74% of the first rounds. A short normal match, which ends at level 4 and is won by the higher level 88% of the time.
- When: 26 Dec 2026 (00403f0), version 1.2.0

### Secret choice, then both hands are shown
- Decided: Both choose at the same time without seeing the other. The cards already used are visible to both. There are 20 s to choose, and then the game chooses at random.
- Why: Seeing which cards the other has already used is where the strategy is. The limit keeps a round from waiting forever (deduced).
- When: 26 Dec 2026 (f7e058d), version 1.2.0
- Note: Both hands stay on screen for 3 s before the round starts. They were 5 s until version 1.6.0, too long to wait.

### Equal mages
- Decided: Both start a round at level 13 with the same mage but for the cards, and no upgrades. There are no crystals, hearts or shrines. Rocks and bushes are mirrored.
- Why: In a normal match with two mages the one who collects faster wins. Here only the cards and the way you play should count.
- When: 26 Dec 2026 (00403f0), version 1.2.0. No upgrades at the start since version 1.2.1

### 1500 health in a duel
- Decided: Each mage had 1500 health, five times the normal start.
- Why: To make a round longer. With 300 health half of the rounds ended within 8 s, with 1500 within 19.
- When: 26 Dec 2026 (00403f0), only in version 1.2.0
- Status: replaced by "Normal health and three lives"

### Normal health and three lives
- Decided: A mage has 300 health, as in a match, and three lives. Who falls comes back after 2 s with full health, on the far side of the ring. Who takes all three lives wins the round.
- Why: Shields and healing are fixed amounts, so with 1500 health they were worth a fifth, and what fire gets from a kill never happened. With lives the round lasts 50 s, more than before, and every number is the one learned in a match.
- Instead of: 1500 health. In 30,000 rounds between Master bots the best spell won 71% and the worst 22%. One life with 300 health, where half of the rounds end within 8 s.
- When: 26 Dec 2026, version 1.2.1

### An upgrade for both after every fall
- Decided: When a mage falls, both choose an upgrade out of three. The one who fell chooses while waiting to come back.
- Why: The fight grows without running away from the one who is behind. In 9,000 rounds for each rule, who fell first lost 73% of the rounds, and 43% of the rounds were decided on the last life of both.
- Instead of: An upgrade only for the one who kills, the first idea. Who fell first lost 77% and only 35% of the rounds reached the last life of both. Only for the one who falls is closer (71% and 53%), but it rewards falling. For nobody (74% and 45%), where nothing changes during a round.
- When: 26 Dec 2026, version 1.2.1

### Kills pay as in a match
- Decided: A kill in a duel gives what it gives in a match: 25 health, and 70 with a reload for who has two fires or more.
- Why: It is half of what fire is for. With one life it could never happen.
- When: 26 Dec 2026, version 1.2.1

### Damage of its own for each of the 27 spells
- Decided: Only in duels, each spell has a factor on its damage, from 0.65 to 1.85. The upgrade cards show the real number.
- Why: A spell made for crowds is weak against one mage. The blast of fire won only 31% of the rounds. It was not the shield of earth: without its regrowth earth still won 75%. The spread of the spells around an even 50% went from 13.5, 13.0 and 11.8 points (Normal, Hard and Master bots) to 5.7, 4.5 and 10.7, measured on 10,000 new rounds for each.
- Instead of: Changing the spells everywhere, which would break matches that are balanced. One factor for each of the nine cards, which only reached 10.9, 10.4 and 11.4 points.
- When: 26 Dec 2026, version 1.2.1
- Note: Master bots are still uneven. There, three fires win 29% and Quicksand 79%. A card can be used only once, so nobody repeats the best spell.
- Status: the idea stays, the numbers are replaced by "New damage for the spells of a duel"

### New damage for the spells of a duel
- Decided: The 27 factors now go from 0.73 to 1.17. On average they are 14% lower than before.
- Why: The old ones were tuned on bots that kept away. With the smarter bots, which go close, spells that start with fire won 79% of the rounds at Master and 60% on Normal. After eight corrections on 3,000 rounds for each of three skills, the three elements win 44 to 53% on Normal and 42 to 56% on Hard. Lower damage gives back a little of the time that better fighters take away from a round.
- Instead of: A number for each skill of the bots, which no person could learn.
- When: 28 Dec 2026
- Note: At Master fire still wins 68% and water 36%, because a Master dodges the slower spells. Rounds between Master bots last about 29 s instead of 50.
- Status: the idea stays, the numbers are replaced by "Duel damage after the stream and the shield"

### Duel damage after the stream and the shield
- Decided: The 27 factors now go from 0.6 to 1.31. Spells that start with water went down, those that start with fire went up.
- Why: With the stream, the bigger shield, ice that can be shattered and stronger reactions, water won 63 to 68% of the rounds on Normal and Hard. Now, in 5,000 rounds for each skill, fire, water and earth win 44, 53 and 53% on Normal, 43, 55 and 52% on Hard, 62, 41 and 46% at Master.
- When: 28 Dec 2026, version 1.3.0
- Note: Rounds between Master bots last about 38 s, because they rest to get their shield back.
- Status: replaced by "One damage for each spell, in duels too"

### One damage for each spell, in duels too
- Decided: A spell does the same damage in a duel and in a match. The 27 factors only for duels are gone. Everywhere, Magma Sink does 20% less, four spells that start with fire 10 to 14% more and six that start with water 5 to 12% less.
- Why: A match often ends one against one, so a spell held back only in duels makes no sense to who plays. It is easier to understand, also when the duels are less even. Magma Sink was too strong in both: in 1,119 matches it won about 1.8 times its fair share, and in duels it won 68% of the rounds on Normal and 78% at Master.
- Note: Magma Sink does the most to a single rival, 304 for each cast against 124 to 265 of the others. Its rock hits, the vortex holds the rival in the fire, and both reactions with fire go off, steam and magma. With 20% less it wins 56% of the duel rounds on Normal and 70% at Master.
- Note: With Magma Sink alone corrected, water won 61% of the duel rounds on average, more than the 60% that a test allows. After the other small corrections fire, water and earth win 42, 60 and 48% on Normal, 40, 63 and 47% on Hard, 57, 50 and 43% at Master. With the factors only for duels it was 46, 52 and 52%, 44, 55 and 51%, 61, 41 and 49%. In matches the three elements outlive as many mages as before, within one point.
- Instead of: The 27 factors measured again after the healing pools, 0.55 to 1.35, which brought the spells to 1.4 points from even. Magma Sink had 55% of its damage in a duel and all of it in a match.
- When: 30 Dec 2026, version 1.6.0

### Every round ends
- Decided: The storm waits 30 s and closes the ring completely at 90 s. When both lose their last life together, the round is played again with the same cards.
- Why: So that no round can go on forever. In a match the storm never closes completely.
- When: 26 Dec 2026 (00403f0), version 1.2.0

### The first ultimate after 8 seconds
- Decided: The ultimate is not ready at the start of a round.
- Why: not recorded. Otherwise both would open with it (deduced).
- When: 26 Dec 2026 (00403f0), version 1.2.0

### An arrow to the rival
- Decided: In a duel both see where the other is.
- Why: not recorded
- When: 26 Dec 2026 (f7e058d), version 1.2.0

### Duels do not give trophies
- Decided: A duel is in the match history, as one line, but it opens no maps and gives no trophies.
- Why: With two players every loss is a second place and every win has very few kills, so some trophies would come for free.
- When: 26 Dec 2026 (f7e058d), version 1.2.0
- Status: replaced by "Trophies for teams, duels and the days" for the trophies, a duel still opens no maps

### A bot, a friend or anyone
- Decided: A duel can be against a bot, on all four difficulties from the start, against a friend with a code, or against anyone who is looking for one. Eight fixed codes are kept for this.
- Why: To meet without a server, as in the public games.
- When: 26 Dec 2026 (f7e058d), version 1.2.0

### Who disappears loses
- Decided: When the other player is gone for 8 s, the one who stays wins the duel.
- Why: not recorded
- When: 26 Dec 2026 (f7e058d), version 1.2.0

### One switch between battle royale and duel
- Decided: The home has a switch between "Battle royale" and "Duel", always against bots. "Play online" has the same switch, always against people. The Duel button and its middle screen are gone.
- Why: The Duel button mixed two questions, what to play and against whom.
- Instead of: Moving Duel inside Play online, which would hide the duel against a bot.
- When: 26 Dec 2026, version 1.2.1

### Daily is the third choice of the switch
- Decided: The switch on the home has "Battle royale", "Duel" and "Daily". A dot shows that today's challenge is still to play. Its card has the map, the rules, the week and the days in a row.
- Why: It is a third answer to the same question, what to play.
- Instead of: A button of its own on the home, which has no room left on a small phone.
- When: 28 Dec 2026, version 1.3.0
