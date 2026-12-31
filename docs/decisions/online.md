# Online play and sharing

## Online play

### Devices connect to each other
- Decided: The device that creates the game runs the match and sends 20 updates a second to the others. A free public service (PeerJS) only introduces them to each other.
- Why: The first way worked only inside the chat app where the game was born. This one works from any static page, with no server of our own.
- Instead of: A server that is always on. It is needed only for many players at once or to stop cheating.
- When: 25 Dec 2026 (71fe5e5, ba57c57)
- Note: Known limits: who hosts has no delay and could cheat, and the devices can see the network address of each other.

### No relay for closed networks
- Decided: When a network refuses direct connections, the game says so and does not work around it.
- Why: The free relay that came with the library no longer exists, and a new one means a service to manage.
- Instead of: A relay (TURN) server.
- When: 25 Dec 2026
- Status: postponed. The place to add one is ready in the code.

### Up to 16 people
- Decided: 16 people in one game, bots in the other places.
- Why: The old limit of 4 was only a careful guess that had never been tested. With 16 real connections on one computer everyone got 20 updates a second, and the host sent about 2.4 Mbit a second with 100 mages on the map.
- Instead of: 4 people, or 8 as a middle step.
- When: 26 Dec 2026 (703682c), version 1.1.0
- Note: Not yet tested between many different networks.

### You receive only what is near you
- Decided: Each guest gets only what is around their mage. Mages far away arrive in one update out of four.
- Why: It makes 16 people possible for the connection of who hosts.
- Instead of: The whole map to everyone.
- When: 26 Dec 2026 (703682c), version 1.1.0

### Public and private games
- Decided: A private game needs its code or link. A public one is in a list, and anyone can join. The host starts when they want, and bots fill the rest.
- Why: To play with anyone, not only with friends.
- Instead of: A queue that finds a match by itself. It needs a server, and enough people online at the same time.
- When: 26 Dec 2026 (703682c), version 1.1.0

### Public games use twelve fixed codes
- Decided: Twelve codes are kept for public games. Who looks for a game asks those codes one by one. The list loads and refreshes by itself.
- Why: No list on a server is needed.
- Instead of: A server with the list of games.
- When: 26 Dec 2026 (703682c), version 1.1.0
- Note: It allows twelve public games at a time.

### No match alone online
- Decided: The start button waits until somebody else has joined.
- Why: An online match with nobody else is a match against bots, and the home already has it.
- Instead of: Letting the host start alone.
- When: 26 Dec 2026 (703682c), version 1.1.0

### The host decides
- Decided: Who creates the game chooses the map or arena, the difficulty of the bots and when to start. The guests see the choice and pick only their element.
- Why: not recorded
- When: first version (11ab602), then 25 Dec 2026 (ba57c57)

### Everyone against everyone
- Decided: There are no teams, also among friends.
- Why: not recorded
- When: first version (11ab602)
- Status: still the usual match, but there are teams too, see "Two teams" and "Squads of two and four"

### Two teams
- Decided: A match can be split in two teams of the same size, Sun and Moon. Online the host decides, people choose their side in the lobby, and everybody starts on Sun. Bots fill both, and the last team with somebody standing wins. The same match can be played alone against bots.
- Why: Friends want to play together and not only against each other. Two teams are easy to read in the lobby, in the match and in the result. Starting on the same side means friends against bots with no tap at all.
- Instead of: Only online. Teams on the home were turned down at first, because the point is to play with somebody, but it is a different game also with bots, and a good place to learn it.
- When: 29 Dec 2026, version 1.5.0
- Note: When one team has more people than half of the mages of the map, the match grows until both teams have that size: 12 friends on Sun on the Courtyard play a match of 24. So everybody plays on the side they chose, and the teams stay equal.

### Squads of two and four
- Decided: A match can also be split in many teams of 2 or of 4, all on the same map. Bots fill the squads. The last squad standing wins, and each one that falls gets a place. A squad starts together, as far as it can from the others.
- Why: With two friends a side of fifty is mostly bots. In a pair or in a four everybody counts, and it is closer to a battle royale.
- Instead of: Only two teams, chosen at first because they are easier to read in the lobby and in a crowd. Teams of 3, one more choice for little difference.
- When: 30 Dec 2026, version 1.5.0
- Note: Matches are shorter than alone. With bots only, half of them end within 65 s in pairs and 56 s in fours on the Frozen Lake, against 96 s.

### Friends bring you back
- Decided: A fallen mage can come back. A friend stands within 3 m of it for 3 s, with no enemy that near, and it stands up where it fell with 40% of its health. Each later fall of the same mage takes 2 s more. It works as long as somebody of the team is standing: when the last one falls, the whole team is out.
- Why: In a team a fall was the end of the game for you and only half of a loss for the others, so there was a long wait with nothing to hope for.
- Instead of: Coming back alone after some seconds, which gives friends nothing to do (since version 1.7.0 it is so with two teams, for the first 90 s). A mage that crawls before it dies, one more state to draw and to explain on a phone. 4 s within 2.4 m: bots brought a person back after 15 s, now after 11 s.
- When: 30 Dec 2026, version 1.5.0
- Note: Who falls in the lava lies on the nearest ground. From the second fall a mage leaves no crystals and no hearts and gives less XP, or a team could farm it. Bots bring a person back about once in three times on the Courtyard in fours, and once in seven in pairs. The other times the team falls first.

### With two teams who falls comes back alone, until the last stand
- Decided: With two teams, in the first 90 s who falls comes back alone after 5 s, with full health, near friends and away from enemies. Then the last stand begins: only a friend can bring you back, in 1 s at every fall. The time left is next to the numbers of the two teams, and a faster storm shortens it. In the last stand the storm takes who lies on the ground in it. Pairs and fours keep the 3 s and the 2 s more at each fall.
- Why: A match of 50 against 50 was decided in the first seconds. With Master bots the first team ahead by 5 mages, after 14 s, won 83% of the times, and the one ahead halfway always won. Who has more mages loses fewer, and holds the ground where the others would be brought back. Now the first lead of 5 wins 47% of the times, the lead changes 9 times in a match, and the end is still quick.
- Instead of: Friends that bring you back in 1 s and nothing else: the first lead still won 78%, because the winners stand on the bodies. A number of comebacks shared by the team: the leader still won 85% or more. Groups that come back together every 8 s, and a hidden help for who is behind: no better than the simple rule, and a hidden help is not fair. Coming back alone was turned down for squads, and still is, because there everybody has a friend near who has nothing else to do.
- When: 30 Dec 2026, version 1.7.0
- Note: Measured on 20 to 60 matches for each map. A match on the Wildlands now lasts about 128 s instead of 59, and a mage waits 5 s after a fall instead of 26. Without the rule on the storm, 3 matches of 16 on the Labyrinth never ended: friends in the storm kept each other on their feet for ever.

### Two bars show how the two teams are doing
- Decided: With two teams there are two bars at the top that grow from the middle, yours to the left. The upper one is the sum of the levels of who stands, split in fire, water and earth, where each mage gives its levels in equal parts to its elements. The lower one is their health, with the number of mages standing at its ends. The longer side is ahead, and it always fills its half.
- Why: One bar with one mark for levels times health was hard to read (Jibril). Two things with a name are clear at once, and the colors say what the others are made of.
- Instead of: The single bar of 1.7.0, blue against pink. It told the winner of the last stand a little better (91% against 89% for the levels and 90% for the health), but nobody could say what it measured. A third bar for the mages standing, which a number says as well. In pairs and fours there are no bars, because there are many teams and not two sides.
- When: 31 Dec 2026, version 1.7.3
- Note: Before the last stand no measure tells who will win, because who falls comes back.

### Friends share what they find
- Decided: Crystals, hearts and the XP of a kill also give half to the friends within 10 m, three at most. Who picks up or wins gets the same as always.
- Why: Without it friends race each other for every crystal, and who heals takes it from the others.
- Instead of: Everything split in equal parts, with which staying alone is always better.
- When: 30 Dec 2026, version 1.5.0

### No healing friends with your element
- Decided: Water does not heal friends, earth does not shield them, fire does not warm them.
- Why: Left for later. Bringing back, reactions in two and sharing already give friends enough to do together.
- When: 30 Dec 2026, version 1.5.0

### Each team starts on its half
- Decided: A line in a random direction, different in every match, cuts the map in two halves with the same number of places. The people of a team start next to each other.
- Why: The first seconds are for finding your friends, not for being shot by the mage next to you.
- When: 30 Dec 2026, version 1.5.0
- Note: Team matches were shorter, because nobody has to hunt the last mage: with bots only half of them ended within 42 s on the Courtyard and 71 s on the Wildlands, against 69 and 139 s. Since version 1.7.0 they last longer, see "With two teams who falls comes back alone, until the last stand".

### Your spells never touch your team
- Decided: No damage, push, freeze or fire on allies, and spells fly through them. Exploding crystals spare them too.
- Why: In a crowd of a hundred mages a spell always touches somebody. With damage on allies the best thing to do would be to stay away from the team.
- When: 29 Dec 2026, version 1.5.0

### A fallen mage waits for the team
- Decided: Who falls in a team match goes to watch the team, and gets the result when the team is out or when the match ends: a fallen mage of the winning team has won. Going back to the lobby is fine, starting another match or leaving counts as lost. Leaving while standing counts nothing, as in the other matches, and so does a host that disappears. While the team fights a fallen mage does not see the enemies hidden in bushes. When it is out it may watch everybody.
- Why: The result belongs to the team, so it is not known when you fall. Watching the other team, or seeing who hides, would tell a friend where to look.
- When: 29 Dec 2026, version 1.5.0

### Choose spells while waiting to come back
- Decided: A fallen player can use earned upgrades and elements while waiting for a friend or a countdown. While watching, the cards take the place of the other mage's stats. Once out, the player can only watch.
- Why: A player can plan the next spell before getting back into the fight.
- Instead of: Saving every choice for the first moments back. Bots still choose on return because drawing their offers earlier would change the random choices of the other mages.
- When: 31 Dec 2026, version 1.7.3

### Team matches have their own count
- Decided: Won and lost team matches are counted apart, as duels are. They give no wins, no medals for spells and open nothing on the maps. They do count as finished matches, and kills, damage and level count as always.
- Why: One side of two wins half of the times, one mage of a hundred does not. With the same count, trophies such as 100 wins would lose their value.
- When: 29 Dec 2026, version 1.5.0
- Note: Since version 1.7.0 kills, damage and level of a match with two teams do not count either, see "Kills with two teams have their own trophy".

### Solo and online are two separate paths
- Decided: On the home the first element starts a solo match. Online the element is chosen after joining, and each step says what to do.
- Why: "Choose your first element to start" was above both, so it seemed needed before playing online too.
- Instead of: One choice of element for both.
- When: 25 Dec 2026 (2b569c3, b41b32d)

### "Online", not "Friends"
- Decided: The mode for playing with other people is called "Play online".
- Why: not recorded
- Instead of: "Friends".
- When: 25 Dec 2026 (6f2fd46)
- Note: It also fits the public games that came later.

### Nobody cuts a match short
- Decided: While a guest is still playing, the host cannot start another match or close the game. The host sees who is missing, and can watch. A guest who disconnects counts as finished after 3 s.
- Why: Who loses early must not end the match of who is still in it.
- Instead of: A host free to start again at any time.
- When: 26 Dec 2026 (a5efe52), version 1.2.0
- Note: Closing the page of the host still ends the match for everyone.

### A bot takes the place of who leaves
- Decided: When a guest leaves, a bot plays their mage. The guest can come back to it. A message tells everybody in the match, both times.
- Why: Without the message a friend who suddenly plays in another way looks like a mistake of the game.
- When: first version (11ab602), then 25 Dec 2026 (ba57c57). The message: 30 Dec 2026, version 1.5.0
- Note: The name keeps its flag, so everybody still knows whose mage it is. Nothing is said for a mage who is already out, and a duel has its own screen for it.

### Late guests wait
- Decided: Who joins while a match is running waits for the next one.
- Why: not recorded
- When: first version (11ab602)

### Watch any mage
- Decided: After death, online, you watch the mages still alive and change from one to another, starting from who beat you. Against bots only there is no Watch button.
- Why: Watching one fixed mage was not enough. For the matches with bots only, the reason is not recorded.
- Instead of: A camera free to move over the map.
- When: 25 Dec 2026 (a45e1c5), 26 Dec 2026 (e966c54), version 1.1.0
- Status: the starting mage is replaced by "People first when you watch", the rest is in force
- Note: There is no free camera.

### People first when you watch
- Decided: Watch opens on a person who is still alive. It stays on who beat you when that is a person, and goes to a bot only when no person is left.
- Why: Friends want to see friends, and it often opened on the bot that beat you.
- Instead of: Always starting from who beat you.
- When: 29 Dec 2026, version 1.4.0

### A list of whom to watch
- Decided: Watch has a list of the mages you may watch, in one section for each team, or people and bots in a match without teams. People come first, then the teams by number. Each row has the name, the level and the health. The arrows follow the same order. It is always at the right on a computer, and on a phone the name at the bottom opens it. A label by the name says "Your team" or the number of the team.
- Why: With up to a hundred mages, going one by one with two arrows never got you to the one you wanted, and nothing said whose side they were on.
- Instead of: Sorting by health or distance, with rows that move under the finger. Showing the enemies too while your team fights, which would tell a friend where to look, see "A fallen mage waits for the team".
- When: 30 Dec 2026, version 1.6.0

### Numbers and moves of who you watch
- Decided: While you watch you see the spell, the ultimate, kills, damage, health and upgrades of that mage, their last four moves, and the numbers of their hits. The same spell again only counts up.
- Why: Watching only a mage that runs around was dull.
- When: 29 Dec 2026, version 1.4.0

### The score stays above the fight
- Decided: Watch shows the time, storm and living mages. Pairs and fours see their squad and the teams left. Two teams see both sides, their strength, kills and the last stand. Blue follows the mage you watch. From the lobby or after elimination the names are Sun and Moon or squad numbers.
- Why: Seeing one mage's health did not tell how a match of fifty against fifty was going. The name below now identifies who you follow. On short screens cheers sit beside the controls so the return message stays visible.
- Instead of: Repeating counts beside the name, exposing enemy names while your team fights, or sending more data. Guests wait for a full ranking to count kills and omit totals if a packed count hits its limit.
- When: 31 Dec 2026, version 1.7.3

### Who died can cheer
- Decided: While you watch you can send the same six emojis, at most one every second and a half. They rise beside the mage you watch with your name, and everyone who sees that mage sees them.
- Why: Who dies early stays in the fun, and who plays feels the audience.
- Note: On a mage hidden in a bush, only who can see the mage sees the emojis, or they would give the place away.
- When: 29 Dec 2026, version 1.4.0

### You see how many watch you
- Decided: An eye with a number at the top tells how many people who died are watching you. It counts only who has the Watch screen open.
- Why: An audience makes the last fights matter more.
- When: 29 Dec 2026, version 1.4.0

### One button while a match is running
- Decided: While somebody is still in the match, the lobby shows only Watch, in gold. The button to start comes back when they finish.
- Why: A gray "Match running" button stuck to Watch looked broken, and the line above already says it.
- When: 29 Dec 2026, version 1.4.0

### Six emojis, no chat
- Decided: Online you can send one of six emojis, at most one every second and a half.
- Why: They are simple and need nobody to check them. Written messages between strangers would need moderation.
- Instead of: A written chat.
- When: 26 Dec 2026 (e966c54), version 1.1.0
- Status: in lobbies replaced by "A chat in every lobby", in force during a match

### A chat in private lobbies
- Decided: Who is in a private game can write in the lobby, 80 letters at a time. Nothing is saved, and who comes later sees only the last message of each person.
- Why: Friends want to agree on the map or make fun of each other between two matches.
- Instead of: A chat in public games too, because messages between strangers would need moderation. A chat during the match, where nobody has free hands.
- When: 29 Dec 2026, version 1.4.0
- Status: replaced by "A chat in every lobby"

### A chat in every lobby
- Decided: The chat is in the lobby of public games too, with the same 80 letters. Nobody checks what is written.
- Why: Asked by the player. Who waits with strangers also wants to agree on the map or on the start.
- Instead of: Moderation, which needs a server and somebody to do it.
- When: 31 Dec 2026, version 1.8.0

### The host checks what guests send
- Decided: Every message of a guest is checked, and each guest has a secret key for their place.
- Why: A broken message could freeze the match of everyone, and a guest could take the place of another.
- When: 26 Dec 2026 (58ccf30), version 1.2.0

### Drawn arenas online
- Decided: The host can bring an arena they drew, with a difficulty of its own for the bots.
- Why: not recorded
- When: 25 Dec 2026 (0f979c1)

### The arena can be redrawn from the lobby
- Decided: The host opens the editor from the card of the arena, as on the home screen. Back to lobby shows the new drawing to everybody, and the game stays open meanwhile.
- Why: Asked by the player. Friends decide together what the arena should be, and going home closed the game.
- Instead of: Sending every tile while it is drawn. Letting guests draw too, which needs a rule for who wins.
- When: 31 Dec 2026, version 1.8.0

## Sharing

### Share how a match went
- Decided: After a match one button opens the share menu of the device with a short text: place, kills, elements, spell and the link to the game. Where there is no such menu, the text is copied.
- Why: not recorded. The device can offer every app, not only one (deduced).
- Instead of: A button only for WhatsApp, the first form, replaced the same evening.
- When: 25 Dec 2026 (c20accc, then b303c72)

### Sharing follows how it went
- Decided: The button and the text change with the result: triumph for a win, near miss for second and third, disgrace for the last quarter, which asks "Can you do worse?". A duel is a triumph or a disgrace.
- Why: A bad result is more fun to share when the game laughs about it too.
- When: 29 Dec 2026, version 1.4.0

### An invite is a link
- Decided: The host shares a link that opens the game with the code already written, and only the button to join.
- Why: not recorded
- When: 25 Dec 2026 (ba57c57)
- Status: replaced by "An invite goes straight into the game"

### An invite goes straight into the game
- Decided: Who opens an invite is in the game at once, private, public or duel. No button to join and no tutorial first. A code typed by hand does the same. Who is new reads the controls for 8 s when the fight starts, and gets the tutorial before the next match.
- Why: A friend is waiting. With the tutorial in between, the host saw nobody arrive.
- Instead of: The button to join, then the whole tutorial. Joining while the page is behind others, where the host would start with nobody there, so it waits until the page is looked at.
- When: 26 Dec 2026, version 1.2.2

### An invite from another site opens the public page
- Decided: When the game is shown inside another site, such as itch.io, the invite link opens the page on GitHub. The two meet with the same code.
- Why: The page inside itch.io has an address that changes at every upload, and a friend would see it without the rest of the site.
- Instead of: A separate version of the game for each site, one more thing to keep equal.
- When: 29 Dec 2026

### No list of friends
- Decided: There are no friends to add, only links to share.
- Why: Without a server a friend can be seen only while they have the game open, nobody can be told that you are waiting, and the list goes away with the data of the browser. A link in a chat does it better.
- When: 26 Dec 2026

### You see who you met, and how it went
- Decided: Each device makes a random number for itself the first time it goes online, and sends it to who plays with it. The device keeps the last 100 people by that number: name, day of the last match, duels, matches and matches in the same team. In a duel the point goes to the winner, in a match to who lasts longer, or to the team that wins. A match where the other person left counts nothing. It is in the tab People of the History, and the end of a duel says how all the duels between you two went.
- Why: Friends play many times and want to know who wins. The name changes and two people can have the same, a number does not.
- Instead of: The name alone. An account, which needs a server. Inviting somebody from the list: without a server nobody can be told, see "No list of friends".
- When: 30 Dec 2026, version 1.7.0
- Note: Reset game, another browser or another device is a new person. The number proves nothing: a changed program could send the one of somebody else, and only spoil the list on your device. It says nothing about who you are, but who plays with you can recognize you under a new name. There are no trophies for it, because they are won alone.

### A picture for the link
- Decided: A link to the game shows a picture and two lines in chats and on social networks. The picture is `img/share.jpg`, published next to the page.
- Why: A bare link looks like nothing, and this is how most people meet the game.
- When: 28 Dec 2026, version 1.3.0

### The link sells the idea, not the numbers
- Decided: The picture, the title and the readme say "A battle royale for wizards with issues" and "Cheaper than anger management".
- Why: The number of mages and of spells can grow, and then every picture and text would be old.
- Instead of: "A 100-mage battle royale in your browser. 27 spells. No install, no account", which sounds like an ad.
- When: 29 Dec 2026, version 1.3.2

### Ideas and bugs go to GitHub
- Decided: Settings has a button to report a bug or share an idea, which opens the issues of the project.
- Why: The link was only in the readme, which players never see.
- Instead of: A form of our own, which needs a server.
- When: 28 Dec 2026, version 1.3.0

### Rush Hour online
- Decided: Rush Hour and drawn arenas with up to 500 mages are also played online, alone or in pairs and fours. The device of the host is tested and decides how many mages there are, and says it in the start message. The daily challenge and the balance lab keep the other five maps.
- Why: Asked by the player. The host does nearly all the work, a guest only draws what is near. Daily challenges must stay the same for every date.
- Instead of: Two teams, where the fallen come back and 500 mages would never end. The lowest number among all the devices, because one old phone would empty the map for everybody.
- Note: A message has the nearest 70 mages in full, five times a second who is alive and where 100 of the others are, so everybody far away comes round in a second. The final ranking comes by the hundred too. Coordinates use three letters instead of two. The address of games changed, so versions before 1.8.0 do not meet the new ones.
- When: 31 Dec 2026, version 1.8.0
