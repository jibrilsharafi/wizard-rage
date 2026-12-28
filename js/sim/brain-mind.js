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
  hunt: 17, // meters it goes for an enemy
};
