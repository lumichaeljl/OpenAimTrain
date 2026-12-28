// The dialog for making and changing playlists. Files stay in KovaaK's playlist format.
import { $, el, call, find, twoStep } from './common.js';

const deleteLabel = $('p-delete').textContent;

/** playlist: the one to edit, or null for a new one. done(name) runs after a save, or done() after a delete. */
export function editPlaylist({ playlist, names, has, done }) {
  const box = $('playlist-editor'), mine = playlist?.url.startsWith('/library/');
  // Entries whose file is missing stay in the list, so saving never drops them.
  const items = (playlist?.all ?? []).map(s => ({ ...s }));
  let dirty = false;
  const error = m => { $('p-error').textContent = m; };

  const button = (text, label, onclick, props) => el('button', text, { type: 'button', ariaLabel: label, title: label, onclick, ...props });
  function drawItems() {
    const plays = items.reduce((n, s) => n + s.plays, 0);
    $('p-count').textContent = items.length ? `In this playlist: ${items.length}, ${plays} ${plays === 1 ? 'run' : 'runs'}` : 'In this playlist';
    $('p-items').replaceChildren(...items.map((s, i) => {
      const li = el('li'), n = el('input', '', { type: 'number', min: 1, max: 99, value: s.plays, title: 'Runs', ariaLabel: `Runs of ${s.name}` });
      n.onchange = () => { s.plays = Math.min(99, Math.max(1, Math.round(+n.value) || 1)); dirty = true; drawItems(); };
      const move = by => () => { items.splice(i + by, 0, ...items.splice(i, 1)); dirty = true; drawItems(); $('p-items').children[i + by].querySelectorAll('button')[by < 0 ? 0 : 1].focus(); };
      li.append(el('span', s.name + (has(s.name) ? '' : ' (file missing)'), { title: s.name }), n,
        button('↑', `Move ${s.name} up`, move(-1), { disabled: !i }), button('↓', `Move ${s.name} down`, move(1), { disabled: i === items.length - 1 }),
        button('×', `Remove ${s.name}`, () => { items.splice(i, 1); dirty = true; drawItems(); }));
      return li;
    }), ...(items.length ? [] : [el('p', 'Pick scenarios on the left to add them here.', { className: 'note' })]));
  }
  function drawFound() {
    const q = $('p-search').value, found = q.trim() ? find(q, names) : names;
    $('p-found').replaceChildren(...found.slice(0, 100).map(name => {
      const li = el('li');
      li.append(button(name, `Add ${name}`, () => { items.push({ name, plays: 1 }); dirty = true; error(''); drawItems(); $('p-items').lastElementChild.scrollIntoView({ block: 'nearest' }); }));
      return li;
    }), ...(found.length > 100 ? [el('p', `${(found.length - 100).toLocaleString('en')} more. Search to narrow the list.`, { className: 'note' })] : found.length ? [] : [el('p', 'Nothing found. Try fewer words.', { className: 'note' })]));
  }

  const close = () => { box.close(); };
  $('p-title').textContent = playlist ? 'Edit playlist' : 'New playlist';
  $('p-name').value = playlist ? playlist.name + (mine ? '' : ' copy') : ''; // playlists that ship with the app are copied, not changed
  $('p-search').value = '';
  $('p-search').oninput = drawFound;
  $('p-name').oninput = () => { dirty = true; error(''); };
  $('p-delete').hidden = !mine;
  $('p-delete').textContent = deleteLabel;
  twoStep($('p-delete'), () => call('trash', { url: playlist.url }).then(() => { close(); done(); }, e => error(e.message)));
  $('p-cancel').onclick = close;
  $('p-save').onclick = async () => {
    const name = $('p-name').value.trim();
    if (!items.length) return error('Add at least one scenario.');
    const file = {
      playlistId: 0, authorSteamId: '', authorName: '', ...playlist?.raw, playlistName: name,
      scenarioList: items.map(s => ({ ...s.raw, scenario_name: s.name, play_Count: s.plays })),
    };
    try { await call('save', { kind: 'Playlists', name, text: JSON.stringify(file, null, 2), replaces: mine ? playlist.url : null }); }
    catch (e) { return error(e.message); }
    close();
    done(name);
  };
  box.querySelector('form').onsubmit = e => e.preventDefault(); // Enter in a text box must not close the dialog
  box.oncancel = e => { if (dirty) { e.preventDefault(); error('You have changes. Press Save or Cancel.'); } };
  error('');
  drawItems();
  drawFound();
  box.showModal();
  $('p-name').focus();
}
