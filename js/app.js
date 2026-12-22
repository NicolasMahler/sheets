import * as views from './views.js';
import { el, fit } from './dom.js';

const main = document.querySelector('main');
let current = 0;

function pick(hash) {
  const [, route = '', id = ''] = hash.split('/');
  switch (route) {
    case '': return views.home();
    case 'new': return views.create(decodeURIComponent(id));
    case 'edit': return views.edit(decodeURIComponent(id));
    case 'entry': return views.entry(decodeURIComponent(id));
    case 'history': return views.pastSheets(false);
    case 'starred': return views.pastSheets(true);
    case 'settings': return views.settings();
    default: return views.missing();
  }
}

async function show({ focus = true } = {}) {
  const turn = ++current;
  let content;
  try {
    content = await pick(location.hash);
  } catch {
    content = [
      el('h1', { tabindex: '-1' }, "Your sheets couldn't be opened"),
      el('p', {}, 'Close the app and open it again. Private browsing can also block saving.'),
    ];
  }
  if (turn !== current) return;
  main.replaceChildren(...content.flat(2).filter(Boolean));
  main.querySelectorAll('textarea').forEach(fit);
  window.scrollTo(0, 0);
  if (focus) main.querySelector('h1')?.focus({ preventScroll: true });
}

window.addEventListener('hashchange', () => show());
show({ focus: false });

navigator.serviceWorker?.register('./sw.js').catch(() => {});
