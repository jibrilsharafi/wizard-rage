# Elements, spells and ultimates

### Three elements, three choices, 27 spells
- Decided: Fire, water and earth. The first pick is the shape of the spell, the second its power, the third its aftermath. Order counts, so there are 3 x 3 x 3 = 27 spells.
- Why: not recorded
- When: first version (11ab602)

### Fifteen ultimates, only the mix counts
- Decided: The fourth element gives an ultimate that depends on which four elements you have, not on their order. That makes 15.
- Why: not recorded. With the order there would be 81 to invent, draw, balance and learn (deduced).
- When: first version (11ab602)

### Ultimates closer to each other
- Decided: The Typhoon does 50% more damage and drags 1.8 times as hard as a vortex. Ring of Fire and Frostfire Spiral do 50% more, Geyser Field 20%, Meteor Storm 15%. Great Deluge does 35% less, Tectonic Doom 30%, Magma Rift 25%, World Breaker 10%. The factor of a spell no longer changes the ultimate of the same mage.
- Why: They were all at 1 and never measured. Two equal mages fought a duel, one with the ultimate and one without: Great Deluge won 83% at Master, the Typhoon 53% and Ring of Fire 47%, so it was worth nothing. Now they are 80, 59 and 56%.
- Note: Great Deluge and Tectonic Doom stay the strongest in a duel also with much less damage, because they push, stun and fill the shield of earth at every hit. In a match with many mages the differences are small.
- Instead of: The same worth for all. Supernova and Geyser Field are for a crowd, where they do the most damage, and are easy to walk away from in a duel. Even less damage for Great Deluge, which already hits a crowd for half of what it did.
- When: 30 Dec 2026, version 1.6.0

### An ultimate has to be earned
- Decided: Not everybody gets an ultimate, on the first map either. It is a rule of the game.
- Why: It must feel like a reward. If everything is easy, nothing is.
- Instead of: Double XP on the Courtyard and softer bots until the first win. In simulated matches an average player went from 2% to 36% of matches with an ultimate, and from 13% to 32% of wins.
- When: 26 Dec 2026, after version 1.2.1

### The three elements are always open
- Decided: Everyone can use fire, water and earth from the first match. Unlocks never touch them.
- Why: They are the basics of the game. Everything else may be won: maps, difficulties, looks and pets.
- Instead of: Elements or spells to unlock.
- When: 26 Dec 2026, version 1.1.0

### One character for each element
- Decided: Fire explodes and burns. Water pushes, slows and hits up to three mages. Earth stuns and drills through rocks, which stop the other two.
- Why: not recorded
- When: first version (11ab602)

### Styles, a reason to stay with one element
- Decided: Every pick of an element also makes its style stronger. Fire is Rampage: hits build heat, a kill heals 70 and reloads, victims explode. Water is Flow: faster walk, healing in its own water, mist near death. Earth is Bulwark: a shield that comes back, then erupts when it breaks.
- Why: not recorded
- When: first version (11ab602)

### Reactions, a reason to mix
- Decided: Water on fire makes steam, rock on ice shatters, rock on fire makes magma. A reaction hits 60% harder for who owns both elements.
- Why: not recorded
- When: first version (11ab602)
- Status: the 60% is replaced by "Pure, two or three elements"

### Pure, two or three elements
- Decided: Pure is simple and steady, a mix plays with reactions. A reaction hits twice as hard for who owns both elements. Who owns all three also gets 15 health back at each reaction it causes, and its next spell comes 30% sooner. Pure fire goes from +50% to +60%. Eleven spells that were too weak hit 8 to 30% harder in a match.
- Why: In 698 matches where every mage started with three elements and nobody leveled up, pure spells outlived 54.2% of the others and mixes 49.5%. The best spell outlived 59% and the worst 43%. Now, in 783 matches, pure is at 51.7%, two elements at 49.3%, three at 51.2%, and the spells go from 45 to 56%. In normal matches fire, water and earth win 1.02, 0.98 and 0.99 times their fair share.
- Instead of: 27 equal spells. Some may be a little stronger, because defense, attack and speed win in different moments. A reload of 100% and 40 health, with which three elements won 2.9 times their fair share. Making the strong spells weaker.
- When: 28 Dec 2026, version 1.3.0

### A reaction made by two friends
- Decided: When one friend sets fire or freezes and the other brings the second element, the reaction hits 60% harder and pays both: 15 health and a next spell 30% sooner. It says "+60%" where it happens. Who owns both elements still hits twice as hard, also with a friend.
- Why: A reaction only looks at the enemy, so two friends could already make one, but nobody noticed. Now it is worth choosing different elements.
- Instead of: Twice as hard for friends too: then nobody in a team would need two elements.
- When: 30 Dec 2026, version 1.5.0

### The fourth element is worth it
- Decided: Left as it is.
- Why: In 290 matches where half the mages started with four elements and half with three, at the same level, those with four won 4 times as often. Without the ultimate they still won about twice as often, because the fourth element also makes its style stronger. A new element and one already owned are worth the same.
- When: 28 Dec 2026, version 1.3.0

### Ice stays long enough to shatter
- Decided: An enemy frozen by a third water stands still for 0.6 s as before, but the ice on it stays 2.5 s and any earth shatters it. The short stun of a stone no longer protects from the cold.
- Why: Shatter never happened: 0 times in 60 bot matches, against 389 steams and 750 magmas. Stone made the enemy immune to the freeze of the same spell, and the ice was gone in 0.6 s, long before the next stone at 1.85 s. Now about four in ten frozen enemies of a mage with earth first and water third are shattered.
- Instead of: A longer stun, which is no fun for who is hit. Shattering every slow enemy, which would happen at each cast.
- When: 28 Dec 2026, version 1.3.0

### Three equal elements hit harder
- Decided: A spell of one element only does more damage: fire +50%, water +15%, earth +5%.
- Why: It has no reactions of its own, so it gives up something that every mix has. The three numbers differ because the three pure spells were not equally strong: in 1000 matches pure fire was 6.1 points under the average, pure earth 1.9 and pure water 3.1 above (deduced).
- When: 25 Dec 2026 (754d98f)

### Elements left as they are
- Decided: No change to the strength of the elements after the first large measurement.
- Why: Over 1000 matches on all maps and difficulties water was 2.9 points above the average, earth 0.7 and fire 2.2 below. Small changes of damage, tried over 500 matches, moved almost nothing, and the game felt balanced to play.
- Instead of: Small corrections of damage.
- When: 25 Dec 2026
- Note: Since 1.6.0 Magma Sink does 20% less, see "One damage for each spell, in duels too".

### Walls stop spells, rocks stop two elements
- Decided: Walls stop every spell, but blasts reach behind them. Rocks and trees stop fire and water, and earth drills through. Orange crystals explode and hurt everyone, also who hit them.
- Why: not recorded
- When: first version (11ab602)

### No crystals from rocks and trees
- Decided: Breaking a rock or a tree gives nothing.
- Why: not recorded
- Instead of: One or more crystals for each, as in the first version.
- When: 25 Dec 2026 (f4c0fd4), version 1.0.0

### A long wait for the ultimate, a short one in practice
- Decided: The ultimate comes back after 16 s in a match and after 4 s in practice.
- Why: In practice people want to look at it again, and nobody wants to wait. The reason for 16 s is not recorded.
- When: 16 s in the first version (11ab602), 4 s on 25 Dec 2026 (7580793)

### A picture for each ultimate
- Decided: Every ultimate has its own picture. The dot is your mage: in the middle the effect goes all around, at the bottom it goes ahead.
- Why: not recorded. The picture says where the effect goes before the cast (deduced).
- When: 25 Dec 2026 (cab44bb), version 1.0.0
