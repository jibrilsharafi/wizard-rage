# Why the game is like this

Every choice of game design, with its reason and what was turned down. The code says how the game works, these files say why.

- Before you change a rule, a number or a screen, open the file of that theme and read the entry.
- When you decide something, write it there in the same commit, then run `npm run decisions` for the index.
- When a decision is replaced, keep the old entry with `Status: replaced by "..."`. What did not work is worth as much as what did.

An entry looks like this. `Instead of`, `Status` and `Note` are only there when they are needed, and without a `Status` the decision is in force.

```md
### A short title
- Decided: What the game does.
- Why: The reason, with the numbers if it was measured. "not recorded" when nobody wrote it down.
- Instead of: What was turned down, and why.
- When: 26 Dec 2026 (commit), version 1.2.0
```

Balance numbers come from bot matches unless the text says otherwise. "1 = fair share" means that a mage wins as often as chance would give it. "(deduced)" marks a reason that no source states. "First version" is the single file that the game started from, added on 25 Dec 2026 (11ab602), and most of its reasons were never written down.

## Tried and removed

The reasons are in the entry named after each one.

- Arrows to other people: "No arrows to the other people"
- A circle of light with the rest dark: "Every screen shows the same amount of ground"
- A spell that casts by itself with one hand: "One hand, a tap casts"
- The slider between offense and survival: "No choice of offense or defense before the match"
- Crystals from rocks and trees: "No crystals from rocks and trees"
- One limit of maps and difficulties for everything: "Each map has its own ladder"
- Pets that are only a look, the ember and the fox: "Pets that do something"
- Always a pet from the start: "No pet at the start"
- A tutorial of text pages: "A tutorial to play, not to read"
- A tall spell tree: "The spell tree"
- Sharing only on WhatsApp: "Share how a match went"
- Watching in matches with bots only: "Watch any mage"
- Name and looks in the lobby: "One place for name, looks and pet"
- Starting an online match alone: "No match alone online"
- The limit of 4 people: "Up to 16 people"
- One tune for everything: "Two tunes"- 1500 health in a duel: "Normal health and three lives"
- A Duel button with a screen of its own: "One switch between battle royale and duel"

## Index

### [Bots and difficulties](bots.md)

- [Bots play by your rules](bots.md#bots-play-by-your-rules)
- [Four difficulties on every map](bots.md#four-difficulties-on-every-map)
- [Master stays hard](bots.md#master-stays-hard)
- [Strong builds and pure builds together](bots.md#strong-builds-and-pure-builds-together)
- [Bots are marked, people have a flag](bots.md#bots-are-marked-people-have-a-flag)
- [Every bot has a pet](bots.md#every-bot-has-a-pet)
- [Bots do not wear the best prizes](bots.md#bots-do-not-wear-the-best-prizes)
- [A new brain](bots.md#a-new-brain)
- [Bots remember](bots.md#bots-remember)
- [Easy stays easy](bots.md#easy-stays-easy)
- [Bots take speed and damage first](bots.md#bots-take-speed-and-damage-first)
- [Bots do not wait for the perfect shot](bots.md#bots-do-not-wait-for-the-perfect-shot)
- [Bots are measured with a tool](bots.md#bots-are-measured-with-a-tool)
- [Bots use their elements](bots.md#bots-use-their-elements)
- [Bots play for their team](bots.md#bots-play-for-their-team)
- [Bots bring back their friends](bots.md#bots-bring-back-their-friends)
- [No neural networks](bots.md#no-neural-networks)
- [Bots take the express](bots.md#bots-take-the-express)

### [Controls, aiming and camera](controls.md)

- [You cast where you walk](controls.md#you-cast-where-you-walk)
- [Turning takes time](controls.md#turning-takes-time)
- [Help with aiming](controls.md#help-with-aiming)
- [The help leaves a good lead alone](controls.md#the-help-leaves-a-good-lead-alone)
- [An arrow that tells the truth](controls.md#an-arrow-that-tells-the-truth)
- [Casting all the time is not punished more](controls.md#casting-all-the-time-is-not-punished-more)
- [One hand, a tap casts](controls.md#one-hand-a-tap-casts)
- [Left hand, right hand and free keys](controls.md#left-hand-right-hand-and-free-keys)
- [Upgrade cards near the thumb](controls.md#upgrade-cards-near-the-thumb)
- [The key is on the card](controls.md#the-key-is-on-the-card)
- [Menu and match facts are two buttons](controls.md#menu-and-match-facts-are-two-buttons)
- [No arrows to the other people](controls.md#no-arrows-to-the-other-people)
- [Arrows to your team](controls.md#arrows-to-your-team)
- [Blue is your team, pink is the enemy](controls.md#blue-is-your-team-pink-is-the-enemy)
- [Dark edges while you are hidden](controls.md#dark-edges-while-you-are-hidden)
- [Circles that count the seconds](controls.md#circles-that-count-the-seconds)
- [The shield is part of the health bar](controls.md#the-shield-is-part-of-the-health-bar)
- [Every screen shows the same amount of ground](controls.md#every-screen-shows-the-same-amount-of-ground)
- [A closer camera](controls.md#a-closer-camera)
- [The camera does not turn](controls.md#the-camera-does-not-turn)
- [Phone on its side and full screen](controls.md#phone-on-its-side-and-full-screen)
- [As many pixels as the device can draw](controls.md#as-many-pixels-as-the-device-can-draw)

### [Duel](duel.md)

- [One against one, best of three](duel.md#one-against-one-best-of-three)
- [Every card once](duel.md#every-card-once)
- [Secret choice, then both hands are shown](duel.md#secret-choice-then-both-hands-are-shown)
- [Equal mages](duel.md#equal-mages)
- [1500 health in a duel](duel.md#1500-health-in-a-duel)
- [Normal health and three lives](duel.md#normal-health-and-three-lives)
- [An upgrade for both after every fall](duel.md#an-upgrade-for-both-after-every-fall)
- [Kills pay as in a match](duel.md#kills-pay-as-in-a-match)
- [Damage of its own for each of the 27 spells](duel.md#damage-of-its-own-for-each-of-the-27-spells)
- [New damage for the spells of a duel](duel.md#new-damage-for-the-spells-of-a-duel)
- [Duel damage after the stream and the shield](duel.md#duel-damage-after-the-stream-and-the-shield)
- [One damage for each spell, in duels too](duel.md#one-damage-for-each-spell-in-duels-too)
- [Every round ends](duel.md#every-round-ends)
- [The first ultimate after 8 seconds](duel.md#the-first-ultimate-after-8-seconds)
- [An arrow to the rival](duel.md#an-arrow-to-the-rival)
- [Duels do not give trophies](duel.md#duels-do-not-give-trophies)
- [A bot, a friend or anyone](duel.md#a-bot-a-friend-or-anyone)
- [Who disappears loses](duel.md#who-disappears-loses)
- [One switch between battle royale and duel](duel.md#one-switch-between-battle-royale-and-duel)
- [Daily is the third choice of the switch](duel.md#daily-is-the-third-choice-of-the-switch)

### [The idea of the game](idea.md)

- [A battle royale of mages in the browser](idea.md#a-battle-royale-of-mages-in-the-browser)
- [No install, no account, one page](idea.md#no-install-no-account-one-page)
- [The name Wizard Rage](idea.md#the-name-wizard-rage)
- [The angry mage as icon](idea.md#the-angry-mage-as-icon)
- [Always night](idea.md#always-night)
- [Balance numbers in one file, and a Balance lab](idea.md#balance-numbers-in-one-file-and-a-balance-lab)
- [Free and open source](idea.md#free-and-open-source)
- [No numbers that may change in the readme](idea.md#no-numbers-that-may-change-in-the-readme)
- [The readme is a visit to the therapist](idea.md#the-readme-is-a-visit-to-the-therapist)
- [Statistics and feedback](idea.md#statistics-and-feedback)
- [How many people are playing now](idea.md#how-many-people-are-playing-now)
- [Accounts, and codes that carry progress to another device](idea.md#accounts-and-codes-that-carry-progress-to-another-device)
- [Matches run by a server](idea.md#matches-run-by-a-server)
- [A filter for names](idea.md#a-filter-for-names)

### [Maps, drawn arenas and unlocking](maps.md)

- [Five maps, from 12 to 100 mages](maps.md#five-maps-from-12-to-100-mages)
- [Rush Hour, up to 500 mages](maps.md#rush-hour-up-to-500-mages)
- [A crowd that fits the device](maps.md#a-crowd-that-fits-the-device)
- [A city and a forest](maps.md#a-city-and-a-forest)
- [Guarded shrines](maps.md#guarded-shrines)
- [The whole map at the start](maps.md#the-whole-map-at-the-start)
- [The violet express](maps.md#the-violet-express)
- [More mages, more to pick up](maps.md#more-mages-more-to-pick-up)
- [The Labyrinth always has a second way](maps.md#the-labyrinth-always-has-a-second-way)
- [A map is chosen by its picture](maps.md#a-map-is-chosen-by-its-picture)
- [Draw your own arena](maps.md#draw-your-own-arena)
- [From 2 to 120 mages on a drawn arena](maps.md#from-2-to-120-mages-on-a-drawn-arena)
- [Up to 500 mages on a drawn arena](maps.md#up-to-500-mages-on-a-drawn-arena)
- [A drawn arena can be tiny or huge](maps.md#a-drawn-arena-can-be-tiny-or-huge)
- [A drawn arena is only for fun](maps.md#a-drawn-arena-is-only-for-fun)
- [One name for every drawn arena](maps.md#one-name-for-every-drawn-arena)
- [Rules of a drawn arena](maps.md#rules-of-a-drawn-arena)
- [A brush works in the middle too](maps.md#a-brush-works-in-the-middle-too)
- [A round plan for a round arena](maps.md#a-round-plan-for-a-round-arena)
- [Your arena is the last card](maps.md#your-arena-is-the-last-card)
- [Each map has its own ladder](maps.md#each-map-has-its-own-ladder)
- [Rage, a ladder without end after Master](maps.md#rage-a-ladder-without-end-after-master)
- [Old wins count](maps.md#old-wins-count)
- [The arena editor opens with a Master win](maps.md#the-arena-editor-opens-with-a-master-win)
- [Ten taps on Rage](maps.md#ten-taps-on-rage)
- [A hint, not an explanation](maps.md#a-hint-not-an-explanation)
- [A button that deletes everything](maps.md#a-button-that-deletes-everything)

### [Menus, tutorial, words and languages](menus.md)

- [A tutorial to play, not to read](menus.md#a-tutorial-to-play-not-to-read)
- [Once, before the first match](menus.md#once-before-the-first-match)
- [The spell tree](menus.md#the-spell-tree)
- [Fewer words, more numbers](menus.md#fewer-words-more-numbers)
- [One word for each thing](menus.md#one-word-for-each-thing)
- [The same action looks the same everywhere](menus.md#the-same-action-looks-the-same-everywhere)
- [Jokes when somebody falls](menus.md#jokes-when-somebody-falls)
- [Teams are chosen on the home](menus.md#teams-are-chosen-on-the-home)
- [Say less on the home](menus.md#say-less-on-the-home)
- [The map is the largest thing on the home](menus.md#the-map-is-the-largest-thing-on-the-home)
- [Five languages](menus.md#five-languages)
- [What travels stays in English](menus.md#what-travels-stays-in-english)
- [Translate the meaning](menus.md#translate-the-meaning)
- [A flag for each language, low in Settings](menus.md#a-flag-for-each-language-low-in-settings)

### [Online play and sharing](online.md)

- [Devices connect to each other](online.md#devices-connect-to-each-other)
- [No relay for closed networks](online.md#no-relay-for-closed-networks)
- [Up to 16 people](online.md#up-to-16-people)
- [You receive only what is near you](online.md#you-receive-only-what-is-near-you)
- [Public and private games](online.md#public-and-private-games)
- [Public games use twelve fixed codes](online.md#public-games-use-twelve-fixed-codes)
- [No match alone online](online.md#no-match-alone-online)
- [The host decides](online.md#the-host-decides)
- [Everyone against everyone](online.md#everyone-against-everyone)
- [Two teams](online.md#two-teams)
- [Squads of two and four](online.md#squads-of-two-and-four)
- [Friends bring you back](online.md#friends-bring-you-back)
- [With two teams who falls comes back alone, until the last stand](online.md#with-two-teams-who-falls-comes-back-alone-until-the-last-stand)
- [Two bars show how the two teams are doing](online.md#two-bars-show-how-the-two-teams-are-doing)
- [Friends share what they find](online.md#friends-share-what-they-find)
- [No healing friends with your element](online.md#no-healing-friends-with-your-element)
- [Each team starts on its half](online.md#each-team-starts-on-its-half)
- [Your spells never touch your team](online.md#your-spells-never-touch-your-team)
- [A fallen mage waits for the team](online.md#a-fallen-mage-waits-for-the-team)
- [Choose spells while waiting to come back](online.md#choose-spells-while-waiting-to-come-back)
- [Team matches have their own count](online.md#team-matches-have-their-own-count)
- [Solo and online are two separate paths](online.md#solo-and-online-are-two-separate-paths)
- ["Online", not "Friends"](online.md#online-not-friends)
- [Nobody cuts a match short](online.md#nobody-cuts-a-match-short)
- [A bot takes the place of who leaves](online.md#a-bot-takes-the-place-of-who-leaves)
- [Late guests wait](online.md#late-guests-wait)
- [Watch any mage](online.md#watch-any-mage)
- [People first when you watch](online.md#people-first-when-you-watch)
- [A list of whom to watch](online.md#a-list-of-whom-to-watch)
- [Numbers and moves of who you watch](online.md#numbers-and-moves-of-who-you-watch)
- [The score stays above the fight](online.md#the-score-stays-above-the-fight)
- [Who died can cheer](online.md#who-died-can-cheer)
- [You see how many watch you](online.md#you-see-how-many-watch-you)
- [One button while a match is running](online.md#one-button-while-a-match-is-running)
- [Six emojis, no chat](online.md#six-emojis-no-chat)
- [A chat in private lobbies](online.md#a-chat-in-private-lobbies)
- [A chat in every lobby](online.md#a-chat-in-every-lobby)
- [The host checks what guests send](online.md#the-host-checks-what-guests-send)
- [Drawn arenas online](online.md#drawn-arenas-online)
- [The arena can be redrawn from the lobby](online.md#the-arena-can-be-redrawn-from-the-lobby)
- [Share how a match went](online.md#share-how-a-match-went)
- [Sharing follows how it went](online.md#sharing-follows-how-it-went)
- [An invite is a link](online.md#an-invite-is-a-link)
- [An invite goes straight into the game](online.md#an-invite-goes-straight-into-the-game)
- [An invite from another site opens the public page](online.md#an-invite-from-another-site-opens-the-public-page)
- [No list of friends](online.md#no-list-of-friends)
- [You see who you met, and how it went](online.md#you-see-who-you-met-and-how-it-went)
- [A picture for the link](online.md#a-picture-for-the-link)
- [The link sells the idea, not the numbers](online.md#the-link-sells-the-idea-not-the-numbers)
- [Ideas and bugs go to GitHub](online.md#ideas-and-bugs-go-to-github)
- [Rush Hour online](online.md#rush-hour-online)

### [Trophies, history, looks and pets](progress.md)

- [Forty trophies and a platinum](progress.md#forty-trophies-and-a-platinum)
- [Common goals and strange ones](progress.md#common-goals-and-strange-ones)
- [Trophies open looks and pets, nothing else](progress.md#trophies-open-looks-and-pets-nothing-else)
- [Goals taken from measured matches](progress.md#goals-taken-from-measured-matches)
- [Everything can be won alone](progress.md#everything-can-be-won-alone)
- [Who played before keeps what they wear](progress.md#who-played-before-keeps-what-they-wear)
- [Match history, short and then long](progress.md#match-history-short-and-then-long)
- [Difficulty at a glance in the history](progress.md#difficulty-at-a-glance-in-the-history)
- [The history has a page of its own](progress.md#the-history-has-a-page-of-its-own)
- [Kills with two teams have their own trophy](progress.md#kills-with-two-teams-have-their-own-trophy)
- [One way out at the end of a match](progress.md#one-way-out-at-the-end-of-a-match)
- [Play again at the end of a match](progress.md#play-again-at-the-end-of-a-match)
- [A ranking of everybody at the end](progress.md#a-ranking-of-everybody-at-the-end)
- [Longer life without equipment](progress.md#longer-life-without-equipment)
- [A medal for every spell](progress.md#a-medal-for-every-spell)
- [Three trophies for the long run](progress.md#three-trophies-for-the-long-run)
- [Trophies for teams, duels and the days](progress.md#trophies-for-teams-duels-and-the-days)
- [A ring that closes on the home screen](progress.md#a-ring-that-closes-on-the-home-screen)
- [One challenge a day, the same for everybody](progress.md#one-challenge-a-day-the-same-for-everybody)
- [The week gets harder](progress.md#the-week-gets-harder)
- [Only the first try counts](progress.md#only-the-first-try-counts)
- [Everything is open in the daily challenge](progress.md#everything-is-open-in-the-daily-challenge)
- [One place for name, looks and pet](progress.md#one-place-for-name-looks-and-pet)
- [The pet can change in the lobby](progress.md#the-pet-can-change-in-the-lobby)
- [The pet is under the first element](progress.md#the-pet-is-under-the-first-element)
- [A real wardrobe](progress.md#a-real-wardrobe)
- [Man or woman](progress.md#man-or-woman)
- [The long beard is tied to the side](progress.md#the-long-beard-is-tied-to-the-side)
- [Colors from a list](progress.md#colors-from-a-list)
- [Try on what is locked](progress.md#try-on-what-is-locked)
- [What you leave behind](progress.md#what-you-leave-behind)
- [Pets that do something](progress.md#pets-that-do-something)
- [How strong a pet is](progress.md#how-strong-a-pet-is)
- [No pet at the start](progress.md#no-pet-at-the-start)
- [No pet effect in duels](progress.md#no-pet-effect-in-duels)
- [Exact numbers for pets](progress.md#exact-numbers-for-pets)
- [Two fares for Rush Hour](progress.md#two-fares-for-rush-hour)

### [Versions and music](releases.md)

- [News after an update](releases.md#news-after-an-update)
- [Every change that a player notices is a version](releases.md#every-change-that-a-player-notices-is-a-version)
- [Notes for players](releases.md#notes-for-players)
- [New and fixed are apart](releases.md#new-and-fixed-are-apart)
- [Different versions do not meet online](releases.md#different-versions-do-not-meet-online)
- [Our own music, which follows the match](releases.md#our-own-music-which-follows-the-match)
- [Two tunes](releases.md#two-tunes)
- [Decisions are written down by theme](releases.md#decisions-are-written-down-by-theme)

### [Elements, spells and ultimates](spells.md)

- [Three elements, three choices, 27 spells](spells.md#three-elements-three-choices-27-spells)
- [Fifteen ultimates, only the mix counts](spells.md#fifteen-ultimates-only-the-mix-counts)
- [Ultimates closer to each other](spells.md#ultimates-closer-to-each-other)
- [An ultimate has to be earned](spells.md#an-ultimate-has-to-be-earned)
- [The three elements are always open](spells.md#the-three-elements-are-always-open)
- [One character for each element](spells.md#one-character-for-each-element)
- [Styles, a reason to stay with one element](spells.md#styles-a-reason-to-stay-with-one-element)
- [Reactions, a reason to mix](spells.md#reactions-a-reason-to-mix)
- [Pure, two or three elements](spells.md#pure-two-or-three-elements)
- [A reaction made by two friends](spells.md#a-reaction-made-by-two-friends)
- [The fourth element is worth it](spells.md#the-fourth-element-is-worth-it)
- [Ice stays long enough to shatter](spells.md#ice-stays-long-enough-to-shatter)
- [Three equal elements hit harder](spells.md#three-equal-elements-hit-harder)
- [Elements left as they are](spells.md#elements-left-as-they-are)
- [Walls stop spells, rocks stop two elements](spells.md#walls-stop-spells-rocks-stop-two-elements)
- [No crystals from rocks and trees](spells.md#no-crystals-from-rocks-and-trees)
- [A long wait for the ultimate, a short one in practice](spells.md#a-long-wait-for-the-ultimate-a-short-one-in-practice)
- [A picture for each ultimate](spells.md#a-picture-for-each-ultimate)

### [Health, storm, levels and upgrades](survival.md)

- [Health does not come back by itself](survival.md#health-does-not-come-back-by-itself)
- [Healing and shields left as they are](survival.md#healing-and-shields-left-as-they-are)
- [A bigger shield](survival.md#a-bigger-shield)
- [One stream of water](survival.md#one-stream-of-water)
- [Water heals from every place in the spell](survival.md#water-heals-from-every-place-in-the-spell)
- [The storm](survival.md#the-storm)
- [Bushes hide you until you cast](survival.md#bushes-hide-you-until-you-cast)
- [A hidden mage is dark, not gone, for who watches](survival.md#a-hidden-mage-is-dark-not-gone-for-who-watches)
- [Jump pads, ice and lava](survival.md#jump-pads-ice-and-lava)
- [Kills pay more than crystals](survival.md#kills-pay-more-than-crystals)
- [Shrines](survival.md#shrines)
- [Every fourth choice is an element](survival.md#every-fourth-choice-is-an-element)
- [Upgrades lean toward your element](survival.md#upgrades-lean-toward-your-element)
- [A stronger cooldown upgrade](survival.md#a-stronger-cooldown-upgrade)
- [Speed left as it is](survival.md#speed-left-as-it-is)
- [No choice of offense or defense before the match](survival.md#no-choice-of-offense-or-defense-before-the-match)
- [Gold that grows with the level](survival.md#gold-that-grows-with-the-level)
