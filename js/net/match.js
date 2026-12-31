// Starts an online match on the host and on the guests.
import * as SIM from '../sim/index.js';
import { cleanCountry, country } from '../core/country.js';
import { show } from '../core/dom.js';
import { myId } from '../core/people.js';
import { customSkill, selectedMap, selectedSkill } from '../core/progress.js';
import { floats, fresh, net, setMeId, setMode, setPickAsk, setWait, setWorld, w } from '../core/state.js';
import { cleanElement, cleanId, cleanSelf, cleanTeam, packSelf } from './clean.js';
import { cleanMap, cleanName } from './codec.js';
import { cleanCustom, CUSTOM_BASE } from '../sim/custom.js';
import { cleanPet } from '../sim/pets.js';
import { played } from '../ui/news.js';
import { myPet } from '../ui/pets.js';
import { stillPlaying } from './host.js';
import { MAX_PEOPLE } from './link.js';
import { lineUp, myPeer, seen } from './room.js';
import { myLook } from '../render/gear.js';
import { buildWorld } from '../render/world.js';
import { measure, testing } from '../render/probe.js';
import { showWhole } from '../ui/overview.js';
import { hud } from '../ui/hud.js';
import { drop } from '../ui/input.js';
import { setShown } from '../ui/picks.js';
import { countTeam } from '../ui/results.js';
import { controlsTip } from '../ui/tutorial.js';

/* A person in the start message: [device, name, element or hand, country, pet, look, team, number] */
function begin(g, ps, id) {
  countTeam(true); // the match before this one, if it was still going on
  setMode('match');
  setMeId(id);
  setWait(0);
  fresh();
  const custom = cleanCustom(g.custom);
  const skill = Number.isInteger(g.skill) && g.skill >= 0 && g.skill <= 3 ? g.skill : 1;
  const seed = g.sd | 0,
    pets = ps.map(p => p[4]),
    teams = SIM.teamsOf(SIM.cleanSplit(g.teams), ps.map(p => cleanTeam(p[6])));
  setWorld(
    g.duel
      ? SIM.createDuel({ seed, hands: ps.map(p => p[2]), humans: 2, pets })
      : SIM.create({ seed, humans: ps.map(p => p[2]), map: cleanMap(g.mp), mages: cleanMap(g.mp) === SIM.RUSH ? g.mages | 0 : undefined, skill, custom, pets, ...teams }),
  );
  w.gid = g.id;
  ps.forEach((p, i) => {
    w.mages[i].name = cleanName(p[1]);
    w.mages[i].human = true;
    w.mages[i].country = cleanCountry(p[3]);
    w.mages[i].look = cleanSelf(p[5]);
    w.mages[i].who = cleanId(p[7]);
  });
  net.rocks = [...w.rocks];
  floats.length = 0;
  setPickAsk(null);
  setShown('');
  drop();
  buildWorld();
  show('hud');
  hud(true);
  showWhole();
}

/** A crowd starts after a test of this device, which runs the match for everybody. */
export async function hostStart() {
  if (testing || lineUp().length < 2 || stillPlaying().length) return; // nobody to play with yet, or somebody has not finished
  const { rm, custom } = net,
    crowd = custom ? custom.mages > SIM.MOST_MAGES : cleanMap(selectedMap()) === SIM.RUSH,
    mages = crowd ? await measure(null, custom) : undefined;
  if (net?.rm === rm) startNow(custom && { ...custom, mages: mages ?? custom.mages }, mages);
}

function startNow(custom, mages) {
  const [own, ...cl] = lineUp(),
    seat = p => cleanTeam(net.seats?.[p.peer]);
  if (!cl.length) return; // they left during the test
  const sd = (Math.random() * 1e6) | 0,
    ps = [
      [own.peer, net.nm, net.el, country(), myPet(), packSelf(myLook()), seat(own), myId()],
      ...cl.map(p => [p.peer, p.presence, seat(p)]).map(([peer, q, team]) => [
        peer, cleanName(q.nm), cleanElement(q.el), cleanCountry(q.cc), cleanPet(q.pet), packSelf(cleanSelf(q.self)), team, cleanId(q.me),
      ]),
    ];
  fresher(ps);
  const g = {
    id: net.gid, sd, ps, mages, skill: custom ? customSkill() : selectedSkill(cleanMap(selectedMap())),
    mp: custom ? CUSTOM_BASE : cleanMap(selectedMap()), custom, teams: net.teams,
  };
  begin(g, ps, 0);
  net.rm.presence({ g, s: null });
  controlsTip();
  played();
}

/** One round of a duel: the hands take the place of the first element. */
export function hostDuel(hands) {
  const p = seen().find(p => !p.sameTab && p.presence.r === 'c');
  if (!p) return;
  const ps = [
    [myPeer(), net.nm, hands[0], country(), myPet(), packSelf(myLook()), -1, myId()],
    [p.peer, cleanName(p.presence.nm), hands[1], cleanCountry(p.presence.cc), cleanPet(p.presence.pet), packSelf(cleanSelf(p.presence.self)), -1, cleanId(p.presence.me)],
  ];
  fresher(ps);
  const g = { id: net.gid, sd: (Math.random() * 1e6) | 0, ps, duel: true };
  begin(g, ps, 0);
  net.rm.presence({ g, s: null });
  played();
}

/** Forgets the match before this one. */
const fresher = ps =>
  Object.assign(net, {
    gid: 1 + ((Math.random() * 8e8) | 0),
    ids: ps.map(p => p[0]),
    ack: {},
    gone: {},
    lines: [],
    look: {},
    eyes: {},
    said: {},
    saidAt: {},
  });

export function joinMatch(g, i) {
  const ps = g.ps
    .slice(0, MAX_PEOPLE)
    .map(q => [q[0], cleanName(q[1]), g.duel ? (SIM.legalHand(q[2], []) ? q[2] : 'FWEF') : cleanElement(q[2]), q[3], cleanPet(q[4]), q[5], cleanTeam(q[6]), q[7]]);
  if (g.duel && ps.length !== 2) return;
  Object.assign(net, {
    gid: g.id,
    n: 0,
    hist: [],
    lastEv: 7999,
    lastSq: -1,
    word: 0,
    lastS: '',
    pend: null,
    lastSnap: performance.now(),
  });
  begin(g, ps, i);
  w.puppet = true;
  w.gems = [];
  w.hearts = [];
  for (const m of w.mages) {
    m.tx = m.x;
    m.tz = m.z;
  }
  if (!g.duel) controlsTip();
  played();
}
