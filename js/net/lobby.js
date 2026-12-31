// Lobby screen: create, join and leave a game.
import * as SIM from '../sim/index.js';
import { EL, MAPS, PETS, SKILL, SPLIT } from '../core/content.js';
import { country } from '../core/country.js';
import { label } from '../core/label.js';
import { myId } from '../core/people.js';
import { $, face, ic, show } from '../core/dom.js';
import { t } from '../core/lang.js';
import { customSkill, ownChosen, selectedMap, selectedSkill } from '../core/progress.js';
import { save, store } from '../core/save.js';
import { cachedCount } from '../core/capacity.js';
import { GAME } from '../core/share.js';
import { isOpen } from '../core/unlocks.js';
import { me, mode, net, setMeId, setNet, w } from '../core/state.js';
import { teamTitle } from '../core/team-result.js';
import { initChat, readChat } from './chat.js';
import { cleanTeam, packSelf } from './clean.js';
import { cleanMap, cleanName } from './codec.js';
import { readSnap } from './guest.js';
import { stillPlaying } from './host.js';
import { hostStart, joinMatch } from './match.js';
import { MAX_PEOPLE, openRoom, watchGames } from './link.js';
import { lineUp, myPeer, seen } from './room.js';
import { keepAwake } from './wake.js';
import { cleanCustom, CUSTOM_BASE } from '../sim/custom.js';
import { myArena, plan } from '../ui/custom.js';
import { duelLost, dueling, followDuel, hostWait } from '../ui/duel.js';
import { demo } from '../ui/flow.js';
import { myLook } from '../render/gear.js';
import { petPicture } from '../render/thumbs.js';
import { drawMaps, mapNow, onLocked } from '../ui/maps.js';
import { duelMode } from '../ui/modes.js';
import { countTeam } from '../ui/results.js';
import { beforeMatch } from '../ui/tutorial.js';
import { myPet } from '../ui/pets.js';
import { drawSplit, mySplit } from '../ui/split.js';
import { openWatch } from '../ui/watch.js';
import { shareButton, trio } from '../ui/widgets.js';

const lobMsg = text => ($('lobMsg').textContent = text || '');

const TROUBLE = {
  offline: t('Could not reach the service that connects players. Check your internet connection.'),
  none: t('No game with this code. Check it with your friend.'),
  full: t('This game is full.'),
  busy: t('All the public games are taken. Join one, or create a private game.'),
  blocked: t('The two devices could not connect. Turn off any VPN, or try with both on the same Wi-Fi.'),
};
/** The icon and the name of a team: two of them have a name, squads have a number. */
const teamFace = team => (net.teams === 'two' ? [['sun', t('Sun')], ['moon', t('Moon')]][team] : ['', t('Team {n}', { n: team + 1 })]);
const squadSize = () => (net.teams === 'two' ? 0 : net.teams);
let invited = false; // came from a friend's link, so joining is the only thing to do
let attempt = 0; // goes up when the player gives up waiting

/** Mages on the map the host has chosen. A guest hears it from the host, who may have drawn the arena. */
const magesHere = () => net.custom?.mages ?? ((selectedMap() === SIM.RUSH && cachedCount()) || SIM.ARENA[cleanMap(selectedMap())].mages);

/** Tells the room which map or arena the host has chosen. */
export function pickArena() {
  if (!net?.host) return;
  const arena = (net.custom = ownChosen() ? myArena() : null);
  net.teams = net.duel ? 0 : mySplit();
  net.rm.presence({ mp: arena ? CUSTOM_BASE : cleanMap(selectedMap()), drawn: arena, mages: magesHere(), teams: net.teams });
  renderLobby();
}

const newCode = () => {
  const c = 'BCDFLMNPRSTV',
    v = 'AEIOU',
    q = s => s[(Math.random() * s.length) | 0];
  return q(c) + q(v) + q(c) + q(v);
};
/* Public games use these codes, so whoever looks for one knows where to ask without any list on a server.
   Each has a letter that newCode() never uses, so a private game cannot end up here. */
export const PUBLIC = ['MAGO', 'GUFO', 'LAGO', 'MEGA', 'YOGA', 'KIWI', 'YETI', 'ZERO', 'HULA', 'JUDO', 'KOLA', 'ZETA'];

/* Who looks for an opponent opens the first of these that is free, or joins whoever is already waiting there.
   PeerJS gives a code to one device only, so two people who look at the same moment always meet. */
export const DUELS = ['WAND', 'KING', 'HERO', 'GARA', 'GELO', 'YARD', 'QUIZ', 'JOLT'];

async function findDuel(going) {
  for (const c of DUELS) {
    try {
      return [c, await openRoom(c, true, 2)];
    } catch (e) {
      if (e.code !== 'taken') throw e;
    }
    if (!going()) break;
    try {
      return [c, await openRoom(c, false)];
    } catch (e) {
      if (e.code === 'offline') throw e; // the others are full, or have just closed
    }
    if (!going()) break;
  }
  throw Object.assign(Error('busy'), { code: 'busy' });
}

async function open(code, anyone, people) {
  if (code) return [code, await openRoom(code, false)];
  if (anyone) {
    for (const c of PUBLIC)
      try {
        return [c, await openRoom(c, true)];
      } catch (e) {
        if (e.code !== 'taken') throw e;
      }
    throw Object.assign(Error('busy'), { code: 'busy' });
  }
  for (let i = 0; ; i++) {
    const c = newCode();
    try {
      return [c, await openRoom(c, true, people)];
    } catch (e) {
      if (e.code !== 'taken' || i > 4) throw e;
    }
  }
}

/** What people who look for a public game see of mine. */
const card = () => ({
  name: net.nm,
  people: seen().length,
  map: net.custom ? CUSTOM_BASE : cleanMap(selectedMap()),
  custom: !!net.custom,
  skill: net.custom ? customSkill() : selectedSkill(cleanMap(selectedMap())),
  teams: net.teams,
  busy: !!net.busy,
});

/** Joins the game with this code, or creates one when there is no code. */
async function enter(joining, anyone = false, duel = false) {
  stopLooking();
  const nm = cleanName(save.nick),
    mine = ++attempt;
  lobMsg(t('Connecting...'));
  $('mkOpen').disabled = $('mkRoom').disabled = $('joinRoom').disabled = true;
  try {
    const [code, rm] = await (duel && anyone ? findDuel(() => mine === attempt) : open(joining, anyone, duel ? 2 : undefined)),
      host = rm.peers().some(p => p.sameTab && p.peer === 'host');
    if (mine !== attempt) {
      rm.leave();
      return;
    }
    setNet({
      rm,
      code,
      host,
      duel,
      custom: null,
      el: 'F',
      teams: 0, // how the match is split, the host decides
      seats: {}, // the team of each device, also from the host
      seatsFor: 0, // the choice of teams they were given for
      nm,
      hp: null,
      gid: 0,
      ack: {},
      gone: {},
      lines: [],
      look: {},
      eyes: {},
      said: {},
      saidAt: {},
      word: 0,
      busy: false,
      acc: 0,
      sq: 0,
      n: 0,
      hist: [],
      lastEv: 7999,
      lastSnap: 0,
      ping: 0,
      pend: null,
      fireT: 0,
    });
    keepAwake(true);
    if (!duel) lobMsg('');
    if (anyone && !duel) rm.card = () => net && card();
    rm.presence({ r: host ? 'h' : 'c', nm, el: 'F', cc: country(), pet: myPet(), self: packSelf(myLook()), team: -1, me: myId() });
    if (duel && host) hostWait(code, anyone);
    else pickArena();
    rm.onPeers(onPeers, () => dropNet(t('The connection to the host ended.')));
    renderLobby();
  } catch (e) {
    if (mine === attempt) lobMsg(TROUBLE[e.code] || t('Could not open the game. Try again in a moment.'));
  } finally {
    if (mine === attempt) $('mkOpen').disabled = $('mkRoom').disabled = $('joinRoom').disabled = false;
  }
}

/* ---- public games: the list keeps itself up to date while this screen is open ---- */
let stopWatching = null,
  shown = ''; // what the list shows, so that it is drawn again only when it changes

function stopLooking() {
  stopWatching?.();
  stopWatching = null;
}
function lookForGames() {
  if (duelMode()) return stopLooking();
  if (stopWatching || invited || net) return;
  drawGames([], 'looking');
  stopWatching = watchGames(PUBLIC, drawGames);
}

const whole = (n, low, high) => (Number.isInteger(n) ? Math.min(high, Math.max(low, n)) : low);
function drawGames(games, state) {
  const now = JSON.stringify([games, state]);
  if (now === shown) return;
  shown = now;
  $('findT').className = `note ${state}`;
  $('findT').textContent =
    state === 'offline'
      ? TROUBLE.offline
      : games.length
        ? t(games.length === 1 ? '{n} public game open now' : '{n} public games open now', { n: games.length })
        : state === 'looking'
          ? t('Looking for public games...')
          : t('No public games now. New ones show up here by themselves.');
  $('games').textContent = '';
  for (const [code, c] of games) {
    const people = whole(c.people, 1, MAX_PEOPLE),
      li = document.createElement('li'),
      about = document.createElement('div'),
      name = document.createElement('b'),
      more = document.createElement('span'),
      join = document.createElement('button');
    name.textContent = cleanName(c.name);
    const map = c.map === CUSTOM_BASE && c.custom ? t('Custom arena') : MAPS[cleanMap(c.map)];
    const players = t('{n} of {max} players', { n: people, max: MAX_PEOPLE });
    more.textContent = `${[players, map, SKILL[whole(c.skill, 0, 3)], ...(SIM.cleanSplit(c.teams) ? [SPLIT[c.teams]] : [])].join(', ')}${c.busy ? `. ${t('Match running')}` : ''}`;
    join.className = 'plain';
    join.disabled = people >= MAX_PEOPLE;
    face(join, 'enter', t('Join'));
    join.setAttribute('aria-label', t('Join the game of {name}', { name: name.textContent }));
    join.onclick = () => beforeMatch('F', () => {
        show('lobby');
        enter(code);
      });
    about.append(name, more);
    li.append(about, join);
    $('games').append(li);
  }
}

/** A reload opens the invite again, which is right only while you want to be in that game. */
const forgetInvite = () => location.hash && history.replaceState(null, '', location.pathname + location.search);

export function leaveNet(lost = false) {
  if (!net) return;
  if (!lost) forgetInvite();
  const n = net;
  setNet(null);
  setMeId(0);
  keepAwake(false);
  n.rm.leave();
}

export function dropNet(msg) {
  const handled = duelLost();
  leaveNet(true);
  if (handled) return;
  demo();
  show('lobby');
  renderLobby();
  lobMsg(msg);
}

function onPeers() {
  if (!net) return;
  if (!net.host) {
    const h = seen().find(p => (net.hp ? p.peer === net.hp : p.presence.r === 'h' && !p.sameTab));
    if (h) {
      net.hp = h.peer;
      net.mp = cleanMap(h.presence.mp);
      net.teams = SIM.cleanSplit(h.presence.teams);
      net.seats = h.presence.seats || {};
      const { du } = h.presence;
      if (du && du !== net.du) followDuel((net.du = du));
      net.drawn = cleanCustom(h.presence.drawn);
      const g = h.presence.g;
      if (g && g.id && g.id !== net.gid && Array.isArray(g.ps)) {
        const i = g.ps.findIndex(q => q && q[0] === myPeer());
        if (i > 0) joinMatch(g, i);
      }
      if (net && net.gid && g && g.id === net.gid && typeof h.presence.s === 'string' && h.presence.s !== net.lastS) {
        net.lastS = h.presence.s;
        try {
          readSnap(h.presence.s);
          // A page behind others draws no frames. All the others count in teamOver(), after reading what this snapshot says
          if (document.hidden) countTeam();
        } catch (e) {
          console.warn('snapshot', e);
        }
      }
    }
  }
  if (net) readChat(chatting());
  if (net?.host && !net.duel) giveSeats(); // also while the host plays or watches
  if (!$('lobby').hidden && !dueling()) renderLobby();
}

const chatting = () => !!net && !net.duel;

/** The pets that are open, to change before the match. The same choice as on the home screen. */
function drawPets() {
  const open = Object.keys(PETS).filter(p => isOpen('pet', p));
  $('lobPet').hidden = open.length < 2;
  if (open.length < 2) return;
  $('lobPetT').textContent = t('Your pet is {pet}', { pet: PETS[myPet()][0] });
  $('lobPets').innerHTML = open
    .map(p => `<button data-pet="${p}" aria-pressed="${p === myPet()}" aria-label="${PETS[p][0]}"><img src="${petPicture(p)}" alt=""></button>`)
    .join('');
}

function setPet(pet) {
  if (!net || !isOpen('pet', pet)) return;
  save.pet = pet;
  store();
  net.rm.presence({ pet });
  drawPets();
  $('lobPets').querySelector(`[data-pet="${pet}"]`)?.focus({ preventScroll: true });
}

/** The seats can come a moment after another choice of the host: then a squad with a high number is not one of two teams. */
const teamOf = peer => {
  const seat = Math.max(0, cleanTeam(net.seats[peer]));
  return squadSize() ? seat : Math.min(1, seat);
};

/** Only the host knows everybody, so it gives the places and tells them to all. Who has not chosen stays where they are. */
function giveSeats() {
  const ps = net.teams ? lineUp() : [],
    old = net.seatsFor === net.teams ? net.seats : {},
    wish = p => (cleanTeam(p.presence.team) < 0 ? cleanTeam(old[p.peer]) : cleanTeam(p.presence.team)),
    teams = SIM.seats(ps.map(wish), squadSize()),
    seats = Object.fromEntries(ps.map((p, i) => [p.peer, teams[i]]));
  net.seatsFor = net.teams;
  if (JSON.stringify(seats) === JSON.stringify(net.seats)) return;
  net.seats = seats;
  net.rm.presence({ seats });
}

/** The host chooses whether there are teams, and everybody chooses their own: one with people and room, or the first empty one. */
function drawTeams(ps, mages) {
  const { host, teams } = net,
    size = squadSize(),
    mine = teamOf(myPeer()),
    people = team => ps.filter(p => teamOf(p.peer) === team).length;
  $('teamsT').hidden = $('teamsOn').hidden = !host; // the others see it in the list of players
  drawSplit();
  $('teamT').hidden = $('teamPick').hidden = !teams;
  if (!teams) return;
  $('teamT').textContent = size ? t('Choose your team') : t('Your team is {team}', { team: teamFace(mine)[1] });
  const list = [...Array(size ? SIM.choices(ps.map(p => teamOf(p.peer)), mages / size) : 2).keys()];
  $('teamPick').classList.toggle('many', list.length > 4);
  $('teamPick').innerHTML = list
    .map(team => {
      const [icon, name] = teamFace(team),
        full = size && team !== mine && people(team) >= size;
      return `<button data-team="${team}" aria-pressed="${team === mine}" ${full ? 'disabled' : ''}>${icon && ic(icon)}${name}</button>`;
    })
    .join('');
}

function setTeam(team) {
  if (!net) return;
  net.rm.presence({ team });
  // The place is mine when the host says so, but the button answers at once
  if (!net.host) net.seats = { ...net.seats, [myPeer()]: team };
  renderLobby();
  $('teamPick').querySelector(`[data-team="${team}"]`)?.focus({ preventScroll: true });
}

let lobKey = '';
const hostBusy = () => !!seen().find(p => p.peer === net.hp)?.presence.busy;

export function renderLobby() {
  const on = !!net && !net.duel, // a duel has a screen of its own
    duel = duelMode();
  $('lobOut').hidden = on;
  $('lobIn').hidden = !on;
  if (on) face($('lobBack'), 'leave', t('Leave game'));
  else face($('lobBack'), 'house', t('Home'));
  if (!on) {
    $('lobBack').disabled = false;
    $('findBox').hidden = $('friendT').hidden = $('mkRoom').hidden = $('lobOut').firstElementChild.hidden = invited;
    $('findT').hidden = $('games').hidden = duel;
    face($('mkOpen'), duel ? 'friends' : 'plus', t(duel ? 'Find an opponent' : 'Create public game'));
    face($('mkRoom'), 'plus', t(duel ? 'Create private duel' : 'Create private game'));
    $('lobHow').hidden = !invited;
    if (!$('lobby').hidden) lookForGames();
    $('joinRoom').classList.toggle('main', invited);
    $('codeL').textContent = t(invited ? 'Game code' : 'Or join with their code');
    lobKey = '';
    return;
  }
  const ps = seen().filter(p => p.sameTab || p.presence.r),
    h = net.host || !!net.hp,
    busy = mode === 'match' && !w.over,
    seated = (net.host && giveSeats(), net.seats),
    playing = net.host ? stillPlaying() : [],
    ready = net.host ? lineUp().length : ps.length; // who has just come in can play a moment later
  const k = JSON.stringify([
    ps.map(p => [p.peer, p.presence.nm, p.presence.el, p.presence.r, p.presence.cc]),
    seated,
    ready,
    busy && me()?.place,
    net.el,
    net.teams,
    h,
    busy,
    playing.map(m => m.id),
    hostBusy(),
    mapNow(),
    !!net.custom,
    net.drawn,
    net.host ? magesHere() : seen().find(p => p.peer === net.hp)?.presence.mages,
    onLocked('lobby'),
    ownChosen(),
  ]);
  if (k === lobKey) return;
  lobKey = k;
  drawMaps();
  drawPets();
  readChat(chatting());
  const drawn = !net.host && net.drawn; // the arena of the host
  $('lobbyArena').hidden = !drawn;
  if (drawn) $('lobbyArena').innerHTML = t('Custom arena') + plan(drawn.grid);
  $('lobIn').querySelector('.carousel').hidden = drawn;
  $('codeCap').textContent = t(PUBLIC.includes(net.code) ? 'Public game, anyone can join' : 'Game code');
  $('bigCode').textContent = net.code;
  const ul = $('who'),
    open = PUBLIC.includes(net.code),
    alone = ready < 2,
    sides = ps.map(p => teamOf(p.peer)),
    size = squadSize(),
    // What the host has chosen, and more when one team has many people
    asked = net.host ? magesHere() : seen().find(p => p.peer === net.hp)?.presence.mages,
    map = Number.isInteger(asked) ? Math.min(asked, SIM.MOST_CUSTOM) : 0,
    mages = map && net.teams ? SIM.teamMages(map, sides, size) : map,
    bots = n => t(n === 1 ? '+{n} bot' : '+{n} bots', { n });
  drawTeams(ps, mages);
  const words = t(open ? 'Write to the others' : 'Write to your friends');
  $('chatT').placeholder = words;
  $('chatT').setAttribute('aria-label', words);
  ul.textContent = '';
  const person = p => {
    const li = document.createElement('li'),
      e = 'FWE'.includes(p.presence.el) && p.presence.el ? p.presence.el : 'F',
      b = document.createElement('span');
    b.innerHTML = ic(e);
    const name = document.createElement('span');
    name.textContent =
        label({ human: true, country: p.presence.cc, name: cleanName(p.sameTab ? net.nm : p.presence.nm) }) +
          (p.sameTab ? ` (${t('you')})` : '') +
          (p.presence.r === 'h' ? `, ${t('host')}` : '');
    li.append(
      b,
      name,
    );
    ul.append(li);
  };
  // Of the squads only those with people
  if (net.teams)
    for (const team of size ? [...new Set(sides)].sort((a, b) => a - b) : [0, 1]) {
      const [icon, name] = teamFace(team),
        mine = ps.filter((_, i) => sides[i] === team),
        more = (size || mages / 2) - mine.length;
      ul.insertAdjacentHTML('beforeend', `<li class="team ${icon}">${icon && ic(icon)}<b>${name}</b>${more > 0 ? `<span>${bots(more)}</span>` : ''}</li>`);
      mine.forEach(person);
    }
  else ps.forEach(person);
  $('whoT').textContent = t('Players, {n} of {max}', { n: ps.length, max: MAX_PEOPLE });
  $('elT').textContent = t('Your first element is {element}', { element: EL[net.el] });
  $('arenaT').textContent = t(net.host ? 'Map and difficulty' : 'Map, chosen by the host');
  for (const b of $('elTrio').children) b.setAttribute('aria-pressed', b.dataset.e === net.el);
  $('goNet').hidden = !net.host || !!playing.length;
  if (alone) {
    const li = document.createElement('li');
    li.className = 'coming';
    li.innerHTML = `<span>${ic('friends')}</span><span>${t(open ? 'Waiting for players' : 'Waiting for friends')}<i>.</i><i>.</i><i>.</i></span>`;
    ul.append(li);
  }
  const others = size ? mages / size - new Set(sides).size : 0,
    crowd = net.teams ? (others > 0 ? t(others === 1 ? '+{n} team of bots' : '+{n} teams of bots', { n: others }) : '') : mages > ps.length ? bots(mages - ps.length) : '';
  if (crowd) {
    const li = document.createElement('li');
    li.className = 'bots';
    li.innerHTML = `<span>\u{1F916}</span><span>${crowd}</span>`;
    ul.append(li);
  }
  if (alone) face($('goNet'), 'friends', t(open ? 'Waiting for players' : 'Waiting for friends'));
  else face($('goNet'), 'start', t(busy ? 'Start new match' : 'Start match'));
  $('lobBack').disabled = !!playing.length;
  $('lobEye').hidden = !busy;
  $('lobEye').className = $('goNet').hidden ? 'big' : 'plain wide'; // the main action while nothing can start
  $('goNet').disabled = alone || !!playing.length || (net.host && (onLocked('lobby') || (ownChosen() && !net.custom)));
  const waiting = busy && w.teams && !me().place; // you fell, and the team has not finished
  $('lobWait').textContent = net.host
    ? playing.length
      ? playing.length > 1
        ? t('{n} players are still in the match. You can start again when they finish.', { n: playing.length })
        : t('{name} is still in the match. You can start again when it ends for them.', { name: playing[0].name })
    : waiting
      ? t('Your team fights on. If you start again or leave now, it counts as lost.')
    : alone
      ? open
        ? t('You can start when at least one player joins. Keep this page open so others can find you.')
        : t('You can start when a friend joins. They open your link, or tap Play online and type {code}.', { code: net.code })
      : t('Start when you want, bots take the other places. Keep this page open, it runs the match.')
    : waiting
      ? t('Your team fights on. If you leave now, it counts as lost.')
    : h
      ? t(hostBusy() ? 'A match is running. You play in the next one.' : 'You are in. The host starts the match.')
      : t('Looking for the game...');
  if (mode === 'match' && w.teams && me().place) {
    const result = document.createElement('b');
    result.textContent = teamTitle(w, me());
    $('lobWait').prepend(result);
  }
}

export function setEl(e) {
  if (!net) return;
  net.el = e;
  net.rm.presence({ el: e });
  renderLobby();
}

const doJoin = () => {
  const c = $('code').value.trim().toUpperCase();
  if (!/^[A-Z]{4}$/.test(c)) {
    lobMsg(t('The code has four letters.'));
    return;
  }
  enter(c); // a friend is waiting, so the tutorial comes before the next match
};

/** Goes straight into the game when the page comes from an invite link. If that fails, Join tries again. */
export function openInvite() {
  const m = /^#join=([a-z]{4})$/i.exec(location.hash);
  if (!m || net) return;
  if (mode !== 'demo') demo();
  invited = true;
  show('lobby');
  renderLobby();
  $('code').value = m[1].toUpperCase();
  // A page opened behind the others joins when somebody looks at it, or the host would start with nobody there
  if (document.hidden) document.addEventListener('visibilitychange', () => !net && doJoin(), { once: true });
  else doJoin();
}

function openLobby() {
  invited = false;
  show('lobby');
  renderLobby();
  lobMsg('');
}

/** In a frame of another site, such as itch.io, this page has no address to give, so a friend gets the public one. */
const framed = self !== top;
const inviteLink = () => `${framed ? GAME : location.origin + location.pathname}#join=${net.code}`;
/** What the share menu sends to a friend. */
export const invitation = () => ({
  title: 'Wizard Rage',
  text: t(net.duel ? 'I challenge you to a duel in Wizard Rage' : 'Play Wizard Rage with me'),
  url: inviteLink(),
});
/** The player gave up waiting for the connection. */
export function stopEntering() {
  attempt++;
  stopLooking();
  $('mkOpen').disabled = $('mkRoom').disabled = $('joinRoom').disabled = false;
  lobMsg('');
}

export function initLobby() {
  $('toLobby').onclick = openLobby;
  const create = anyone => () => beforeMatch('F', () => {
      show('lobby');
      enter('', anyone, duelMode());
    });
  $('mkOpen').onclick = create(true);
  $('mkRoom').onclick = create(false);
  // Without a clipboard the link is there to copy by hand
  shareButton($('invite'), t('Share invite link'), invitation, () => lobMsg(inviteLink()));
  // A link only helps when friends can open this page too
  $('invite').hidden = !framed && (!location.protocol.startsWith('http') || ['localhost', '127.0.0.1'].includes(location.hostname));
  addEventListener('hashchange', openInvite);
  $('joinRoom').onclick = doJoin;
  $('code').addEventListener('keydown', e => {
    if (e.key === 'Enter') doJoin();
  });
  $('lobBack').onclick = () => {
    stopEntering();
    forgetInvite();
    countTeam(true);
    demo();
  };
  $('goNet').onclick = hostStart;
  $('lobEye').onclick = () => openWatch('lobby');
  trio('elTrio', 0, setEl);
  $('teamPick').onclick = e => {
    const b = e.target.closest('button');
    if (b) setTeam(+b.dataset.team);
  };
  $('lobPets').onclick = e => {
    const b = e.target.closest('button');
    if (b) setPet(b.dataset.pet);
  };
  initChat(chatting);
}

// Imported values are read-only, so other modules write through these
export const setLobKey = v => (lobKey = v);
