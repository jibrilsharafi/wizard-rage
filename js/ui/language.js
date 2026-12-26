// The choice of the language in Settings.
import { $ } from '../core/dom.js';
import { lang, LANGUAGES } from '../core/lang.js';
import { save, store } from '../core/save.js';

/* Drawn here, because Windows has no flags among its emojis. All on a field of 60 by 40. */
const upright = (a, b, c) => `<path fill="${a}" d="M0 0h20v40H0z"/><path fill="${b}" d="M20 0h20v40H20z"/><path fill="${c}" d="M40 0h20v40H40z"/>`,
  FLAG = {
    en: '<path fill="#012169" d="M0 0h60v40H0z"/><path stroke="#fff" stroke-width="8" d="M0 0l60 40M60 0L0 40"/><path stroke="#c8102e" stroke-width="3" d="M0 0l60 40M60 0L0 40"/><path stroke="#fff" stroke-width="13" d="M30 0v40M0 20h60"/><path stroke="#c8102e" stroke-width="8" d="M30 0v40M0 20h60"/>',
    it: upright('#008c45', '#f4f5f0', '#cd212a'),
    fr: upright('#000091', '#fff', '#e1000f'),
    de: '<path d="M0 0h60v14H0z"/><path fill="#d00" d="M0 13h60v14H0z"/><path fill="#ffce00" d="M0 27h60v13H0z"/>',
    es: '<path fill="#aa151b" d="M0 0h60v40H0z"/><path fill="#f1bf00" d="M0 10h60v20H0z"/>',
  };

export function initLanguage() {
  $('languages').innerHTML = Object.entries(LANGUAGES)
    .map(
      ([id, name]) =>
        `<button data-lang="${id}" lang="${id}" aria-pressed="${id === lang}"><svg viewBox="0 0 60 40" aria-hidden="true">${FLAG[id]}</svg><span>${name}</span></button>`,
    )
    .join('');
  $('languages').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    save.lang = b.dataset.lang;
    store();
    location.reload(); // texts are read once, when the page loads
  };
}
