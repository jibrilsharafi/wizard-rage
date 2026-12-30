// The numbers of the bots' brain, found by letting thousands of versions of it fight each other (tools/bots.mjs).
export const MIND = {
  // Meters to fight at, for each first element: when my spell is coming up, and when only the other one is ready
  near: { F: 2.5, W: 2.5, E: 2.5 },
  far: { F: 6, W: 7, E: 6 },
  lead: 0.25, // how much of the enemy's walk is counted when aiming, and how much more when it walks straight
  trust: 0.7,
  strafe: 0.75,
  push: 1.1, // pull toward the right distance
  shot: 5, // fear of a shot on its way
  blast: 1.3, // of a blast about to happen
  line: 0.4, // of standing in front of a loaded mage
  cover: 0.4, // for a rock between me and a spell it stops
  dare: 4, // danger it takes on to cast, over the safest way to walk
  shy: 0.6, // how much the other enemies around push it away
  brave: 1.2, // strength against the enemy's to attack
  flee: 0.2, // share of health to run at
  green: 6, // meters to fight at before level 3
  water: 0.2, // pull toward its own stream, stronger when it is hurt
  // The style of each element, see brain-element.js. In meters: how much nearer a target seems when a kill would heal me,
  // when it is slow, when its shield is down. Then how much closer or farther I fight for my own shield
  finish: 5,
  slowed: 2,
  bare: 3,
  erupt: 1.5,
  wait: 6,
  drink: 0.85, // share of health under which it casts a wave to heal
  sip: 1.2, // pull toward a pool or the ice it left, when it is hurt
  escape: 1, // 1 when it runs away on its own stream
  rest: 0.08, // share of health it could get back by itself, from which it stays out of fights
  hunt: 17, // meters it goes for an enemy
  // In a team, see brain-team.js. In meters: how near a friend counts in a fight, how near is too near, and how far a team
  // of one spreads, which grows with the root of how many they are. Then how far ahead it goes, from its people to the center
  side: 12,
  elbow: 6,
  room: 6,
  front: 0.5,
  rescue: 20, // meters a bot goes to bring back a bot of its team, twice as far for a person. In a squad it always goes
  safe: 5, // meters from the nearest enemy, and from the friend to the nearest enemy, to try it
  free: 3,
};
