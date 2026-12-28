export const $ = id => document.getElementById(id);
export const el = (tag, text, props = {}) => Object.assign(document.createElement(tag), { textContent: text }, props);

/** The desktop app can write files; the browser version is read-only. */
export const desktop = globalThis.location?.protocol === 'aim:';

/** Ask the desktop side to do something. Rejects with a message fit to show the player. */
export async function call(action, body = {}) {
  const r = await fetch('/do/' + action, { method: 'POST', body: JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(text);
  return text;
}

/** Names containing every word of the query, names that start with it first. */
export function find(query, names) {
  const q = query.trim().toLowerCase(), words = q.split(/\s+/);
  const hits = names.filter(n => { const l = n.toLowerCase(); return words.every(w => l.includes(w)); });
  const starts = n => n.toLowerCase().startsWith(q);
  return [...hits.filter(starts), ...hits.filter(n => !starts(n))];
}

/** A delete button that asks once more before acting. */
export function twoStep(button, act) {
  const label = button.textContent;
  let timer;
  const reset = () => { clearTimeout(timer); timer = 0; button.textContent = label; };
  reset();
  button.onclick = () => {
    if (timer) { reset(); return act(); }
    button.textContent = 'Press again to delete';
    timer = setTimeout(reset, 3000);
  };
}
