// Who is in the current game.
import { net } from '../core/state.js';
import { MAX_PEOPLE } from './link.js';

export const seen = () => (net ? net.rm.peers() : []);
export const myPeer = () => {
  const p = seen().find(p => p.sameTab);
  return p ? p.peer : '';
};
/** Everybody who can play the next match, this device first. Who has just come in has not said yet who they are. */
export const lineUp = () => {
  const all = seen();
  return [...all.filter(p => p.sameTab), ...all.filter(p => !p.sameTab && p.presence.r === 'c' && p.presence.self)].slice(0, MAX_PEOPLE);
};
