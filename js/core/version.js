// The version of the game and what changed in each one, newest first. package.json has the same number.
// notes are what is new, [icon, title, what it means for you]. fixes are what works again, [icon, sentence].
// From 1.1.0 on they are translated, the older ones stay in English.
import { t } from './lang.js';

export const CHANGES = [
  {
    version: '1.7.4',
    title: t('This meeting could have been a spell.'),
    notes: [
      ['mage', t('Rush Hour'), t('Beat Wildlands to face up to 499 mages, alone or online.')],
      ['house', t('Urban planning'), t('Rush Hour has a city, a forest and violet spirals that skip the traffic. A map shows it all at the start.')],
      ['gem', t('Worth the detour'), t('Shrines behind lava or in a maze let you cast 3 or 4 spells in a row.')],
      ['pencil', t('No fire marshal'), t('Your arena holds up to 500 mages, and you can redraw it from the online lobby.')],
      ['send', t('Talk to strangers'), t('Public games have a chat too. Be nice, they have wands.')],
      ['cup', t('Employee benefits'), t('Two new trophies come with robes so bright you can see them from work.')],
    ],
  },
  {
    version: '1.7.3',
    title: t('Dead, but keeping score.'),
    notes: [
      ['eye', t('Who’s still standing?'), t('While you watch, the score and clock stay at the top.')],
      ['swords', t('Weigh the crowd'), t('With two teams, two bars compare levels by element and health.')],
    ],
    fixes: [
      ['rise', t('You can choose upgrades while you wait to come back.')],
      ['pencil', t('You can paint or erase the center of your arena.')],
      ['cup', t('The ranking no longer changes once the match is over.')],
      ['house', t('The maps on the home screen are large on every screen.')],
    ],
  },
  {
    version: '1.7.2',
    title: t('The more, the deadlier.'),
    notes: [
      ['mage', t('You pick the crowd'), t('Your arena now holds from 2 to 120 mages. Yes, all in the same yard.')],
      ['atlas', t('From closet to kingdom'), t('Your arena can be tiny, or as wide as Wildlands. Painting all of it is your problem.')],
      ['dice', t('Just for laughs'), t('Matches on your arena no longer count for wins and trophies, except the one for the arena.')],
    ],
    fixes: [['pencil', t('The rocks you paint in your arena are now all there.')]],
  },
  {
    version: '1.7.1',
    fixes: [['rise', t('On a computer, each upgrade card shows the key that takes it.')]],
  },
  {
    version: '1.7.0',
    title: t('Death is now a short break.'),
    notes: [
      ['glass', t('Two teams, anybody\'s match'), t('Who falls is back in five seconds. After a minute and a half the last stand decides it all.')],
      ['swords', t('Tug of war'), t('With two teams a bar shows who is stronger right now, by level and health.')],
      ['friends', t('You again?'), t('History remembers everybody you meet online, also under a new name, and your score against them.')],
      ['past', t('The past moved out'), t('Your matches have left the trophies. They have a page of their own, next to the cup.')],
      ['rise', t('Who did what?'), t('After a match the ranking shows every mage, from kills to friends brought back.')],
      ['cup', t('Two new trophies'), t('One for coming from behind, one for twenty kills in two teams. Both open new last words.')],
    ],
  },
  {
    version: '1.6.0',
    title: t('The best seats are for the dead.'),
    notes: [
      ['eye', t('Pick whom to watch'), t('A list by team, people first, with everyone\'s health. No more flipping through a hundred mages.')],
      ['friends', t('Friend or not, at a glance'), t('While you watch, a label names the team. Once yours is out, blue is the team you follow.')],
      ['cup', t('Fourteen new trophies'), t('They open robes, hats and last words, and close the ring at the top left.')],
      ['cloud', t('The Typhoon has woken up'), t('It drags and hurts more, weak ultimates too. Every spell now hits the same in duels and matches.')],
      ['bow', t('Your pet, one tap away'), t('Change it on the home screen, right under your first element.')],
      ['W', t('Water that heals, always'), t('As second element it leaves a healing pool, as third a small patch of healing ice. Step in.')],
    ],
  },
  {
    version: '1.5.0',
    title: t('Now you have someone to blame.'),
    notes: [
      ['friends', t('Pairs, fours or two teams'), t('Against bots or online. Friends together, or friends no more.')],
      ['hp', t('Get up, we are not done'), t('Stand by a fallen friend for three seconds and they are back. You may regret it.')],
      ['gem', t('What is mine is half yours'), t('Friends share what they find, and a reaction made by two of you hits 60% harder.')],
      ['mage', t('Wizards and witches'), t('Be a man or a woman, with hair to win and to wear.')],
      ['skull', t('Leave in style'), t('Choose what stays where you fall: smoke, a gravestone, a garden gnome.')],
      ['pencil', t('Last words'), t('Everyone near you reads them. Trophies open the better ones.')],
    ],
  },
  {
    version: '1.4.0',
    title: t('Dead, but not quiet.'),
    notes: [
      ['eye', t('Watch your friends up close'), t('People come first, with their spell, numbers and last moves.')],
      ['friends', t('Cheer or mock from the grave'), t('Send emojis to the mage you watch. An eye tells them how many are watching.')],
      ['send', t('A livelier lobby'), t('Change your pet there and, in private games, chat while you wait.')],
      ['share', t('Share your shame'), t('The share button knows if it was a triumph, a near miss or a disgrace.')],
    ],
    fixes: [
      ['W', t('Mages in a bush no longer vanish while you watch: they turn dark.')],
      ['start', t('The lobby shows one clear button while a match is running.')],
    ],
  },
  {
    version: '1.3.2',
    fixes: [['share', t('Invite links also work when the game runs inside another site.')]],
  },
  {
    version: '1.3.1',
    fixes: [['swords', t('In a duel, only the cards you chose light up.')]],
  },
  {
    version: '1.3.0',
    title: t('This one never ends.'),
    notes: [
      ['day', t('A daily challenge'), t('The same match or duel for everyone. Only your first try counts, so no pressure.')],
      ['eye', t('Smarter bots'), t('They remember where you hid, know which fights they can win, and take cover.')],
      ['rate', t('Mixes pay off'), t('With all three elements, each reaction heals you and reloads your spell.')],
      ['rise', t('Rage, after Master'), t('Beat Master on a map to open its ladder. Each level adds a rule, without end.')],
      ['cup', t('A medal for every spell'), t('Win with all 27: bronze for any win, silver on Hard, gold on Master.')],
      ['W', t('Stronger water and earth'), t('Waves leave one long stream that heals you more. Earth shields are much bigger.')],
    ],
  },
  {
    version: '1.2.2',
    title: t('Bring a friend in one tap.'),
    notes: [['share', t('Invites go straight in'), t('Share the link, and who opens it is in your game or duel. No code, no waiting.')]],
  },
  {
    version: '1.2.1',
    title: t('Three lives, zero excuses.'),
    notes: [
      ['swords', t('Duels with three lives'), t('Normal health, and you come back after a fall. Three kills win a round.')],
      ['rise', t('An upgrade after every fall'), t('For both of you, so the fight keeps growing.')],
      ['dmg', t('Fairer spells in duels'), t('The weak ones hit harder there, the strong ones less.')],
      ['start', t('Battle royale or duel'), t('One switch, against bots on the home and against people in Play online.')],
    ],
  },
  {
    version: '1.2.0',
    title: t('This duel is for two.'),
    notes: [
      ['swords', t('Duel'), t('One on one, best of three. Every card works once, so do not spend the best ones first.')],
      ['friends', t('Find an opponent'), t('A friend, a stranger or a bot. Losing to the bot stays between you and the bot.')],
      ['pages', t('Five languages'), t('English, Italian, French, German and Spanish. Change it in Settings.')],
      ['snd', t('Two tunes'), t('A calm one for the menus, one with teeth for the match.')],
      ['lock', t('Nobody cuts your match short'), t('The host starts again only when everyone has finished.')],
      ['guard', t('Safer online play'), t('A broken message can no longer freeze a game, and nobody can take your place.')],
    ],
  },
  {
    version: '1.1.0',
    title: t('Bring your friends. Or strangers.'),
    notes: [
      ['friends', t('Play with anyone'), t('Open a public game or join one, up to 16 people. Say hi with an emoji.')],
      ['cup', t('40 trophies'), t('For winning, for losing, and for blowing yourself up.')],
      ['mage', t('A new wardrobe'), t('Trophies open pets, robes, beards and hats. One hat is a traffic cone.')],
      ['snd', t('Our own music'), t('It heats up when the match does.')],
      ['guard', t('Your shield, in numbers'), t('It is the gold part of your health bar.')],
      ['eye', t('A sharper picture'), t('Clean edges on every screen, and a guide with less to read and more to try.')],
    ],
  },
  {
    version: '1.0.1',
    notes: [
      ['dmg', 'Aiming is easier: a spell that would just miss an enemy bends toward them.'],
      ['range', 'The yellow arrow shows where your spell will fly.'],
    ],
  },
  {
    version: '1.0.0',
    notes: [
      ['grow', 'Play with the phone on its side, and in full screen.'],
      ['cog', 'Play with one hand: drag to walk, tap to cast. Turn it on in Settings.'],
      ['eye', 'Everyone sees the same amount of ground, on any screen.'],
      ['mage', 'Every ultimate has its own icon, and you can choose your beard.'],
      ['skip', 'You can skip the tutorial.'],
      ['gem', 'Broken rocks and trees give no XP.'],
    ],
  },
];
export const VERSION = CHANGES[0].version;

/** True when version a came after version b. */
export function isNewer(a, b) {
  if (![a, b].every(v => /^\d+\.\d+\.\d+$/.test(v))) return false;
  const [x, y] = [a, b].map(v => v.split('.').map(Number)),
    i = x.findIndex((n, k) => n !== y[k]);
  return i >= 0 && x[i] > y[i];
}
