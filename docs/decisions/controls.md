# Controls, aiming and camera

## Controls and aiming

### You cast where you walk
- Decided: A spell goes where the mage is facing, and the mage faces where it walks. There is no separate aim.
- Why: not recorded for the first version. It was kept later because it is the idea of the game.
- Instead of: Aiming with the mouse, which would remove the idea and give computers an advantage over phones. Aiming by itself at the nearest enemy with a tap, which would take the skill away.
- When: first version (11ab602), confirmed on 26 Dec 2026

### Turning takes time
- Decided: A mage needs 0.28 s for a quarter turn and 0.56 s for a half turn. Just after a cast it turns at half speed.
- Why: It gives weight to movement, and leaves the others time to dodge.
- Instead of: Turning at once.
- When: first version (11ab602), confirmed on 26 Dec 2026

### Help with aiming
- Decided: A spell that would just miss bends toward a visible enemy in range, by up to 15 degrees with keys and 6 with touch. It never helps through walls or toward a mage hidden in a bush. Ultimates and bots get no help.
- Why: Keys have only eight directions. At 8 m a direct hit on a still target was possible from 37% of the angles with fire, 50% with water and 51% with earth. A thumb can already point anywhere, so it gets less help. In 360 Master matches a player who aims went from 1.42 to 1.92 times the fair share, and one who casts without aiming from 0.23 to 0.42, so aiming still pays.
- Instead of: The same help on every device.
- When: 26 Dec 2026 (af3af45, dbe60ac, 5e6e372), version 1.0.1

### The help leaves a good lead alone
- Decided: When the spell already flies between where the enemy is and where it will be, nothing is corrected.
- Why: A player who aims ahead of a moving enemy is right, and the help must not spoil it.
- Instead of: Always bending toward where the enemy is now, which was the first proposal.
- When: 26 Dec 2026 (af3af45), version 1.0.1

### An arrow that tells the truth
- Decided: The yellow arrow shows where the spell will really fly, help included.
- Why: not recorded
- When: 26 Dec 2026 (e66580c), version 1.0.1

### Casting all the time is not punished more
- Decided: After a cast a mage walks at 60% speed for 0.35 s and is seen even in a bush. Nothing was added to this.
- Why: It already loses. In 400 Master matches, aiming before casting won 2.39 times the fair share and casting without stopping 0.27. Without the slowdown it was still only 0.35. Each aimed cast did 89 damage, the others 13.
- Instead of: A longer slowdown after each cast. Kept in reserve: the cooldown upgrade could stop shortening the slowdown, if this way of playing annoys people.
- When: 26 Dec 2026

### One hand, a tap casts
- Decided: With one hand you drag anywhere to walk and tap anywhere to cast. The mage walks on while the thumb is up. The ultimate keeps its own button.
- Why: not recorded
- Instead of: A spell that casts by itself when an enemy is in front and in reach. It was replaced the same evening.
- When: 25 Dec 2026, first form c14c584, then c344962, version 1.0.0
- Note: As an option in Settings

### Left hand, right hand and free keys
- Decided: The two sides of the screen can be swapped, and the keys for the spell and the ultimate can be changed.
- Why: not recorded
- When: sides in the first version (11ab602), keys on 25 Dec 2026 (b95c94b, c66059f)

### Upgrade cards near the thumb
- Decided: On a phone the upgrade cards are in a column next to the right thumb. On a phone on its side they are in a row under the mage. On a computer they are at the top, chosen with 1, 2 and 3.
- Why: At the top of a phone they were too far to reach while playing.
- Instead of: The same place at the top on every device.
- When: 25 Dec 2026 (5fc606d), phone on its side a45e1c5

### The key is on the card
- Decided: On a computer each upgrade or element card has its key, 1, 2 or 3, on the top edge. Touch screens and narrow windows do not show it.
- Why: The keys were named only in the tutorial and in the settings, so people reached for the mouse in the middle of a fight.
- When: 31 Dec 2026, version 1.7.1

### Menu and match facts are two buttons
- Decided: The menu is at the top right. The level at the top left opens the facts of the match.
- Why: Nobody understood that pressing the level opened the menu.
- Instead of: One button, the level, for both.
- When: 25 Dec 2026 (9aa48dd)

### No arrows to the other people
- Decided: The screen does not point to the other human players.
- Why: Everyone plays against everyone, so the arrows gave away where friends were.
- Instead of: The arrows of the first version, made for finding friends.
- When: 25 Dec 2026 (c898a84)
- Note: The owl and the duel point to an enemy, as their own rule.
- Status: in force, but not in team matches, see "Arrows to your team"

### Arrows to your team
- Decided: In a team match blue arrows with the distance point to the nearest three people of your team who are off the screen.
- Why: The old arrows gave away friends who were enemies. On the same team finding each other is the point.
- When: 29 Dec 2026, version 1.5.0

### Blue is your team, pink is the enemy
- Decided: In a team match allies have a blue health bar and a blue ring on the ground, and you see them in the bushes. The top bar counts the living of both teams, yours first. The colors are the same for both teams, seen from who plays.
- Why: In a crowd only one question matters, friend or enemy. A color for Sun and one for Moon would have to be learned, and red, blue and gold are already the elements.
- Instead of: Robes in the color of the team, which would take away the looks people have won.
- Note: Since version 1.6.0, once your team is out blue is the team of the mage you watch. Before, everyone was pink and nobody could tell who fought with whom.
- When: 29 Dec 2026, version 1.5.0

### Dark edges while you are hidden
- Decided: The edges of the screen get darker while nobody can see you.
- Why: not recorded
- When: 25 Dec 2026 (40e94b5)

### Circles that count the seconds
- Decided: Small circles under your mage show when the pet, the heat, the shield and the rescues are ready.
- Why: not recorded
- When: 25 Dec 2026 (e280827)

### The shield is part of the health bar
- Decided: The shield is a gold piece at the end of the health bar, with its number, such as "210 +48".
- Why: The old strip was full at 78, so a bigger shield looked the same.
- Instead of: A second bar, which is less clear.
- When: 26 Dec 2026 (4eb84f6), version 1.1.0

## Camera and screen

### Every screen shows the same amount of ground
- Decided: All screens show 1200 square meters, each in its own shape. Only the range upgrade widens the view.
- Why: Who sees more has an advantage. A phone on its side used to see about 2300 square meters and an upright one about 1400.
- Instead of: The same circle of 14 m for everyone with the rest dark. It was built first and replaced the same evening. Why the dark circle was dropped is not recorded.
- When: 25 Dec 2026, circle bb69bf1, same area 7e25ecc, version 1.0.0

### A closer camera
- Decided: The ground on screen went from 1600 to 1200 square meters.
- Why: Less ground also makes the owl, which points to far enemies, worth more.
- Instead of: 1600 square meters, the first value, changed the same evening.
- When: 25 Dec 2026 (ba9deb5), version 1.0.0

### The camera does not turn
- Decided: The view is from above and never rotates.
- Why: not recorded
- When: first version (11ab602)

### Phone on its side and full screen
- Decided: Every screen also works with the phone on its side. A full screen button appears only where the browser can hide its bars.
- Why: not recorded for the first part. The button is hidden elsewhere because it would do nothing.
- When: 25 Dec 2026 (a45e1c5, 3393d92), version 1.0.0

### As many pixels as the device can draw
- Decided: The game draws at the full resolution of the screen, goes down when the device is slow, and climbs back when it can.
- Why: Edges showed steps, because the resolution went down once and never came back up.
- Instead of: A fixed limit of two pixels for each point of the screen.
- When: 26 Dec 2026 (142ed6c), version 1.1.0
