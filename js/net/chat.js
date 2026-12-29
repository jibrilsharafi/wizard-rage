// The chat of a private lobby, where people know each other. A public game has none, see docs/decisions/online.md.
import { $ } from '../core/dom.js';
import { net } from '../core/state.js';
import { cleanChat } from './clean.js';
import { cleanName } from './codec.js';
import { seen } from './room.js';

const KEPT = 30;
let of = null, // the game these messages belong to
  heard = {}, // the number of the last message from each person
  sentAt = 0;

function add(name, text) {
  const list = $('chatL'),
    li = document.createElement('li'),
    who = document.createElement('b');
  who.textContent = name;
  li.append(who, ` ${text}`);
  list.append(li);
  while (list.children.length > KEPT) list.firstChild.remove();
  list.scrollTop = list.scrollHeight;
}

/** Shows what came in. Each person keeps their last message among their values, with a number that grows. */
export function readChat(allowed) {
  if (of !== net?.rm) {
    of = net?.rm;
    heard = {};
    $('chatL').textContent = '';
    $('chatT').value = '';
  }
  $('chat').hidden = !allowed;
  if (!allowed) return;
  for (const { peer, presence, sameTab } of seen()) {
    const [n, text] = cleanChat(presence.chat) || [];
    if (!text || heard[peer] === n) continue;
    heard[peer] = n;
    add(cleanName(sameTab ? net.nm : presence.nm), text);
  }
}

export function initChat(allowed) {
  $('chatF').onsubmit = e => {
    e.preventDefault();
    const now = Date.now(),
      message = cleanChat([Math.floor(now / 100) % 1e9, $('chatT').value]);
    if (!message || !allowed() || now - sentAt < 500) return;
    sentAt = now;
    net.rm.presence({ chat: message });
    $('chatT').value = '';
    readChat(true);
  };
}
