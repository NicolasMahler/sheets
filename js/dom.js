// el('p', { class: 'x', onclick: fn }, 'text', child). Strings are always added as text, never HTML.
export function el(tag, props = {}, ...children) {
  const node = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (key.startsWith('on')) node.addEventListener(key.slice(2), value);
    else if (value === true) node.setAttribute(key, '');
    else if (value !== false && value != null) node.setAttribute(key, value);
  }
  node.append(...children.flat().filter((c) => c != null && c !== false));
  return node;
}

const growsByItself = CSS.supports('field-sizing', 'content');

export function fit(area) {
  if (growsByItself || !area.isConnected) return;
  const { scrollX, scrollY } = window;
  area.style.height = 'auto';
  area.style.height = `${area.scrollHeight}px`;
  window.scrollTo(scrollX, scrollY);
}

window.addEventListener('resize', () => document.querySelectorAll('textarea').forEach(fit));

export function confirmBox(message, action) {
  return new Promise((resolve) => {
    const box = el('dialog', { 'aria-label': message, onclose: () => {
      box.remove();
      resolve(box.returnValue === 'yes');
    } },
    el('p', {}, message),
    el('div', { class: 'pair' },
      el('button', { type: 'button', onclick: () => box.close('no') }, 'Cancel'),
      el('button', { type: 'button', class: 'danger', onclick: () => box.close('yes') }, action)));
    document.body.append(box);
    box.showModal();
  });
}

export function day(iso) {
  const date = new Date(iso);
  const midnight = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
  const ago = Math.round((midnight(new Date()) - midnight(date)) / 864e5);
  if (ago === 0) return 'today';
  if (ago === 1) return 'yesterday';
  return date.toLocaleDateString(undefined, { dateStyle: 'medium' });
}

export const dayAndTime = (iso) =>
  new Date(iso).toLocaleString(undefined, { dateStyle: 'full', timeStyle: 'short' });
