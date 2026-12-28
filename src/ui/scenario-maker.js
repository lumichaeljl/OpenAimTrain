// The panel for making scenarios, with the result playing live beside it.
import { $, el, call, twoStep } from './common.js';
import { LIMITS, SHAPES, fromForm, tidy } from '../game/build.js';

const form = $('maker').querySelector('form'), f = form.elements;
const deleteLabel = $('m-delete').textContent;
const HELP = {
  Click: 'One shot per click. Your score is the number of targets destroyed.',
  Track: 'One target that can\'t be destroyed. Hold fire and stay on it.',
  Switch: 'Hold fire until a target breaks, then move to the next.',
};
f.shape.append(...Object.keys(SHAPES).map(s => el('option', s)));
for (const [k, [min, max, step]] of Object.entries(LIMITS)) Object.assign(f[k], { min, max, step });

const read = () => ({ ...Object.fromEntries(new FormData(form)), bounce: f.bounce.checked, accuracy: f.accuracy.checked });
export const makerResult = text => { $('m-note').textContent = text; };

/**
 * form: settings of the scenario being edited, or null for a new one; url: its file. preview(text) shows a scenario, tryOut() plays it.
 * done(name) runs after a save, done(null) after a delete, done() on cancel.
 */
export function openMaker({ form: start, url, preview, tryOut, done }) {
  const values = tidy(start ?? {});
  for (const [k, v] of Object.entries(values)) if (typeof v === 'boolean') f[k].checked = v; else f[k].value = v;
  $('m-title').textContent = start ? 'Edit scenario' : 'New scenario';
  makerResult('');

  function update() {
    const v = tidy(read());
    for (const [k, [, , , , unit]] of Object.entries(LIMITS))
      f[k].parentElement.querySelector('output').textContent = k === 'magazine' ? (v.magazine ? `${v.magazine * (v.kind === 'Click' ? 1 : 10)} shots` : 'Unlimited') : `${+f[k].value}${unit && ' ' + unit}`;
    for (const l of form.querySelectorAll('[data-for]')) l.hidden = !l.dataset.for.includes(v.kind);
    for (const l of form.querySelectorAll('[data-moving]')) l.hidden = !v.speed;
    $('m-kind').textContent = HELP[v.kind];
  }
  let queued = 0;
  form.oninput = e => {
    // The two turn times push each other along, so shortest never passes longest.
    if (e.target === f.turnMin && +f.turnMax.value < +f.turnMin.value) f.turnMax.value = f.turnMin.value;
    if (e.target === f.turnMax && +f.turnMin.value > +f.turnMax.value) f.turnMin.value = f.turnMax.value;
    update();
    if (e.target.matches('[type=text], textarea, :not([type])')) return makerResult('');
    clearTimeout(queued);
    queued = setTimeout(() => preview(fromForm(read())), 60);
  };
  form.onsubmit = async e => {
    e.preventDefault();
    const name = f.name.value.trim();
    try { await call('save', { kind: 'Scenarios', name, text: fromForm(read()), replaces: url ?? null }); }
    catch (err) { makerResult(err.message); if (!name) f.name.focus(); return; }
    done(name);
  };
  $('m-try').onclick = () => { clearTimeout(queued); preview(fromForm(read())); tryOut(); };
  $('m-cancel').onclick = () => { clearTimeout(queued); done(); };
  $('m-delete').hidden = !url;
  $('m-delete').textContent = deleteLabel;
  twoStep($('m-delete'), () => call('trash', { url }).then(() => done(null), e => makerResult(e.message)));

  update();
  preview(fromForm(read()));
}
