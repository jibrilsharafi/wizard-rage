# Health, storm, levels and upgrades

## Health, healing and storm

### Health does not come back by itself
- Decided: A mage starts with 300 health and gets 5 more at each level. It heals only with hearts (80), shrines (60), kills (25), level ups (15), its own water, and the wisp.
- Why: not recorded
- When: first version (11ab602)

### Healing and shields left as they are
- Decided: Nothing was changed after comparing the healing of the wisp with the shield of earth.
- Why: In 960 Master matches the wisp was worth 0.83 of the fair share, and its healing stops at every hit. Earth with the plating upgrade was worth 0.89, on little data, because bots take only 1.3 levels of it.
- Instead of: Weaker healing or stronger plating.
- When: 26 Dec 2026
- Status: replaced by "A bigger shield" and "One stream of water"

### A bigger shield
- Decided: The shield of earth is 28 for each earth, before it was 16.
- Why: One earth gave 5% of the health, less than a third of one hit, and nobody noticed it. In matches it took only 12% of the damage.
- Instead of: 45, with which earth won 1.27 times its fair share. 24, which is hard to notice.
- When: 28 Dec 2026, version 1.3.0

### One stream of water
- Decided: A wave leaves one stream along its whole way. It is 2.8 m wide and stays 2.6 s after the wave is over. Its mage heals 10 health per second on it, and 5 more for each more water, before it was 6 for each, and walks 30% faster, before it was 18%. Enemies on it are slow. The direct hit of a wave went from 27 to 29.
- Why: The old circles were 3.4 m apart, so who walked along them went in and out of the healing. Water was also the weakest element: with the new bots it won 0.5 to 0.6 times its fair share, and fire 1.3 to 1.4. With a direct hit of 30, in 822 matches on three maps, fire won 0.95, water 1.15 and earth 0.90, so the hit was lowered to 29.
- Note: Each water after the first adds 5, so three waters heal 20 per second and not 30. With 30 pure water won 1.7 to 2.1 times its fair share.
- Instead of: Healing of 16, which is 48 per second with three waters. A trail behind the mage, which heals who has already left.
- When: 28 Dec 2026, version 1.3.0

### Water heals from every place in the spell
- Decided: A vortex leaves a pool with a radius of 2.8 m where it closes, which heals its mage like a stream, 10 per second. A deep freeze leaves ice with a radius of 1.6 m that heals twice as much. Both stay 5 s, and like a stream they make their mage faster and the enemies slow. Only the best water under a mage counts, they do not add up. Bots walk to them when they are hurt, and cast to drink also when water is not their first element.
- Why: Only a wave left water, so with water as second or third element the healing was close to nothing, while heat and shield work from every place.
- Note: In matches at Master with three elements each, who has water only later went from 0 to about 54 health per minute, and still outlives 50% of the others as before (first water 48%, no water 52%). Healing 1.8 times a stream in the pool and 3 times on ice moved the results just as little, but standing in it would feel like cheating.
- Instead of: Healing at every hit, which asks for no movement. Pools for the ultimates too.
- When: 30 Dec 2026, version 1.6.0

### The storm
- Decided: The storm waits 25 to 35 s and then closes in 130 s on the Courtyard, 160 s on the Frozen Lake and 195 s on the other maps. It hurts more as the match goes on.
- Why: not recorded. Small maps need less time to bring few mages together (deduced).
- When: first version (11ab602), times for the small maps on 25 Dec 2026 (9c25f56)

### Bushes hide you until you cast
- Decided: A bush hides a mage from who is farther than 4 m. A cast shows it until the spell is almost ready again.
- Why: not recorded
- When: first version (11ab602)

### A hidden mage is dark, not gone, for who watches
- Decided: After dying you see the mages in the bushes too, in dark colors. Every hidden mage that you can see is dark, also your own and an enemy within 4 m.
- Why: The mage you were watching vanished in every bush. Dark colors still tell that the others cannot see them.
- Instead of: Showing them to who still plays, which would make bushes useless. In a duel nothing changes, because you come back.
- When: 29 Dec 2026, version 1.4.0

### Jump pads, ice and lava
- Decided: Pads throw a mage far and nothing hits it in the air. Ice is fast and slippery. Lava burns.
- Why: not recorded
- When: first version (11ab602)

## Levels and upgrades

### Kills pay more than crystals
- Decided: A crystal is always 1 XP, and each level needs more XP than the one before. A kill is worth more when the victim has a higher level.
- Why: So that crystals fade as the match goes on while kills keep paying.
- When: first version (11ab602)

### Shrines
- Decided: Standing alone on a shrine for 3 s gives 20 XP and 60 health. Then it rests for 35 s.
- Why: not recorded
- When: first version (11ab602)
- Note: Rush Hour also has guarded ones with larger prizes, see maps.md.
- Note: In a team match (1.5.0) it is enough that no enemy is on it. The team shares the 3 s, and everyone of the team on it gets the reward.

### Every fourth choice is an element
- Decided: Each level offers three upgrades. At levels 5, 9 and 13 the choice is a new element instead, and the one at 13 gives the ultimate.
- Why: not recorded
- When: first version (11ab602)

### Upgrades lean toward your element
- Decided: The three upgrades on offer are drawn at random, and those that fit your main element come up more often. Each one has five levels.
- Why: not recorded
- When: first version (11ab602)

### A stronger cooldown upgrade
- Decided: Each level of cooldown went from 13.5% to 19%, and it also shortens the slowdown after a cast.
- Why: It felt useless when playing, and it was. In 1000 matches it was 1.8 points under the average, and 3 under it on the two easier difficulties. After the change it was 0.5 under, which is within the error.
- When: 25 Dec 2026 (d5854e1)

### Speed left as it is
- Decided: The speed upgrade did not get stronger, although it is the weakest with bots (3.6 points under the average). Bots were taught to count it when they dodge.
- Why: Bots do not know how to use speed well, a person may. The measurement says more about bots than about the upgrade.
- Instead of: A bigger bonus.
- When: 25 Dec 2026 (6bee590)

### No choice of offense or defense before the match
- Decided: The slider that made a mage lean toward offense or survival was taken away on the day it was added.
- Why: not recorded
- Instead of: The slider.
- When: 25 Dec 2026, added b95c94b and cb7b72a, removed 40f9ced

### Gold that grows with the level
- Decided: Mages wear more gold as they level up: trim at 4, crown at 7, cape and shoulders at 10, halo at 13. They look a little bigger, but they are not easier to hit.
- Why: To see at a glance who is dangerous.
- When: 25 Dec 2026 (d78a654)
