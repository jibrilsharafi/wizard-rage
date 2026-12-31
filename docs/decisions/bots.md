# Bots and difficulties

### Bots play by your rules
- Decided: A bot has the same body, speed, health and spells as a person. The difficulty changes only how well it thinks: reaction, aim, dodging and choices.
- Why: not recorded
- When: first version (11ab602)

### Four difficulties on every map
- Decided: Easy, Normal, Hard and Master, the same on all maps.
- Why: not recorded. They were kept as they were when the maps became five.
- When: first version (11ab602), confirmed on 25 Dec 2026

### Master stays hard
- Decided: Master was not made easier although it had never been beaten in play.
- Why: not recorded. The Courtyard, with only 11 rivals, is the best place to try it.
- Instead of: Weaker bots on Master.
- When: 25 Dec 2026
- Note: Since 28 Dec 2026 it is much harder, see "A new brain"

### Strong builds and pure builds together
- Decided: Good bots follow the builds that won most in thousands of matches, mixed with builds of one element.
- Why: So that the rivals stay varied.
- Instead of: Only the strongest builds.
- When: first version (11ab602)

### Bots are marked, people have a flag
- Decided: Bots have a robot before the name. People have the flag of their country, guessed from the time zone and then from the language of the device.
- Why: To know whom you are playing against. The guess needs no server.
- Instead of: Asking a service for the country.
- When: 25 Dec 2026 (c898a84)
- Note: On Windows the flag shows as two letters.

### Every bot has a pet
- Decided: Bots bring pets too, all four kinds in turn.
- Why: not recorded
- When: 25 Dec 2026 (07e2f30)

### Bots do not wear the best prizes
- Decided: Bots wear every hat and beard but the crown and the gold beard.
- Why: Only the best players have them.
- When: 26 Dec 2026 (6833738), version 1.1.0
- Note: Since 1.5.0 the endless hair, the golden statue and the last of the last words are not for bots either.

### A new brain
- Decided: Bots remember, judge the fight and dodge better. They go close, because a spell from near cannot be dodged. They lead an enemy that walks straight and not one that keeps turning. They cast unless there is really a way out of the spell coming at them. They step behind a rock while their spell comes back, use each ultimate where it lands, keep away from a second enemy, and never jump on a pad that ends in lava or in the storm.
- Why: Master was hard only because of the crowd. A simple player that walks straight in and shoots beat a Master bot in 83% of the duels, and won 19% of the Master matches on the Courtyard, where 8% is a fair share.
- Instead of: More health or damage for the bots, which is not intelligence. They still have the body of a player and see what a player sees.
- When: 28 Dec 2026
- Note: With the same hands the new Master beats the old one in 98% of 1,000 rounds, Hard 83%, Normal 78%, Easy 73%. With half new and half old Masters in a match, the new ones win 78 to 95% of the matches, by map. The rounds are at the same skill value, so the old Easy had 0.2 too. That simple player now beats Master in about 26% of the duels.

### Bots remember
- Decided: A bot keeps in mind the enemy it was after, and who shot at it from a place it cannot see: from 3 s on Easy to 9.5 s on Master. It goes to the bush and shoots into it. When nobody is there it forgets. In a duel with nobody in sight it looks in one bush after the other.
- Why: Stepping into a bush was enough to be forgotten at once. The new Master beats a player who only hides in bushes in 98% of the duels.
- Instead of: Bots that know where a hidden mage is, which would be cheating.
- When: 28 Dec 2026

### Easy stays easy
- Decided: All difficulties have the new brain, but Easy got slower and more distracted (0.2 instead of 0.28).
- Why: The first match has to be won by a beginner. The new Easy is better than the old one, and still loses to the old Normal (42% of the rounds). Each difficulty beats the one before it in 85 to 92% of the rounds.
- When: 28 Dec 2026

### Bots take speed and damage first
- Decided: Among the upgrades, bots choose cooldown, then damage, then the favorites of their element.
- Why: Bots with cooldown and damage first won 60% of 300 matches and 55% of 1,800 duel rounds against the same ones with the old order.
- When: 28 Dec 2026

### Bots do not wait for the perfect shot
- Decided: A bot casts as soon as it has a good line.
- Why: Holding the spell for a surer hit never won more, and with a long wait it won only 22% of the rounds. Running from every spell, which is what the old bots did, was the other mistake.
- Instead of: Waiting for a better chance. Fighting at a distance of its own for each element, which changed nothing.
- When: 28 Dec 2026

### Bots are measured with a tool
- Decided: `node tools/bots.mjs` plays the bots of now against those of another commit, each difficulty against the next, and simple players with one habit against all of them.
- Why: To know that a change makes them better, and not only different.
- When: 28 Dec 2026

### Bots use their elements
- Decided: A bot with an empty shield, or with health that its own water can heal, stays out of reach and rests before the next fight. With water it casts a wave to heal when nobody is near, and runs away on its own stream. With earth it keeps farther away while the shield is down, and with three it goes close so that the ground erupts near the enemy. With two fires it looks for who is about to fall, with two waters for who is slow.
- Why: Bots picked elements but did not play them. The new rules win 54.5% of 2,000 Master duels against the same bot without them. In 230 matches with half and half they made no difference, because most mages fall before they have many elements.
- Instead of: Following the stream at all costs, which made them easy to hit and won less. Taking more risks with heat or with a full shield, and taking the style upgrade earlier, which won nothing.
- When: 28 Dec 2026, version 1.3.0

### Bots play for their team
- Decided: In a team match a bot counts the friends and the enemies near a fight before it goes in, and steps back only when its side is fewer. With nobody to fight it goes ahead of the closest person of its team, toward the center, and keeps a little room from its friends. Each one circles the center at a distance of its own. Both teams get the same pets.
- Why: Before, a second mage nearby always scared a bot, also a friend. Friends together now fight together, and people on a team are not left alone.
- Instead of: Gathering right around the person. One person who stood still made their team win only 33 of 120 matches. All bots at 24 m from the center: the two teams stopped on opposite sides, out of sight of each other.
- When: 30 Dec 2026, version 1.5.0
- Note: `node tools/bots.mjs teams` measures it. With bots only, each side wins about half: Sun won 675 of 1,300 matches.

### Bots bring back their friends
- Decided: The nearest standing bot of the team goes to a fallen friend, people first, when no enemy is within 5 m of it and 3 m of the fallen. In a squad it goes from anywhere, in two teams from 20 m, or 40 m for a person. It walks around walls and lava.
- Why: Without it only people would bring anybody back, and who plays with bots would just wait.
- Instead of: Keeping the squad within 7 or 11 m of each other: they brought back fewer people and won 28 of 120 matches instead of 40.
- When: 30 Dec 2026, version 1.5.0

### No neural networks
- Decided: Bots follow rules that can be read, with numbers found by letting versions of them fight each other.
- Why: Up to 120 of them think on a phone. A network would have to be trained again after every change of the balance, and it learns to win, not to be a fair rival at four levels.
- When: 28 Dec 2026

### Bots take the express
- Decided: A bot with no target, low health or the storm close behind looks for a working teleport within 12 m and takes it if the walk there is clear.
- Why: A long walk to the center leaves a bot far from the next fight. A teleport also offers an escape.
- Instead of: Making every bot abandon a good shot to queue at the nearest spiral.
- When: 31 Dec 2026, version 1.8.0
