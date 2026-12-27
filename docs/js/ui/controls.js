// Controls bound to one setting of the scene, such as path.length.

import { LIMITS } from '../scene.js';
import { format, h } from './dom.js';

let counter = 0;

/** Each control reads app.scene[group][key] and reports changes to app.change(group, key, value). */
export function controls(app) {
  const read = (group, key) => app.scene[group][key];

  /** A slider with a number field. The slider covers the usual range; the field accepts everything that is allowed.
   *  log: the slider goes by factors, not by differences. */
  function slider(group, key, label, { min, max, step, hint, onRelease = false, log = false, limits = LIMITS[group]?.[key] ?? [min, max] }) {
    const [least, most] = limits, id = `control-${++counter}`;
    const clean = (value) => Math.min(most, Math.max(least, value));
    const range = h('input', { type: 'range', id, ...(log ? { min: String(Math.log10(min)), max: String(Math.log10(max)), step: '0.05' } : { min: String(min), max: String(max), step: String(step) }) });
    const field = h('input', { type: 'number', min: String(least), max: String(most), step: 'any', 'aria-label': label.replace(/<[^>]*>/g, '') });
    const display = (value) => {
      range.value = String(log ? Math.log10(value) : value);
      const number = +Number(value).toPrecision(6);
      field.value = number && Math.abs(number) < 1e-3 ? number.toExponential() : String(number);        // the field is narrow
    };
    const apply = (value, last = true) => {
      if (!Number.isFinite(value)) return display(read(group, key));
      value = clean(value);
      display(value);
      if (last || !onRelease) app.change(group, key, value);
    };
    const chosen = () => (log ? Number((10 ** Number(range.value)).toPrecision(2)) : Number(range.value));
    range.addEventListener('input', () => apply(chosen(), false));
    if (onRelease) range.addEventListener('change', () => apply(chosen()));
    field.addEventListener('change', () => apply(field.value === '' ? NaN : Number(field.value)));
    display(read(group, key));
    // The same setting can change with the mouse or while something moves.
    let shown = read(group, key);
    app.follow(range, () => {
      const value = read(group, key);
      if (value === shown || document.activeElement === field) return;
      shown = value;
      display(value);
    });
    return h('div', { class: 'control' },
      h('label', { class: 'control__label', for: id }, h('span', { html: label })),
      h('div', { class: 'control__pair' }, range, field),
      hint && h('p', { class: 'help-text', html: hint }));
  }

  /** options: [[value, text, group], ...]; the groups are optional. */
  function select(group, key, label, options) {
    const id = `control-${++counter}`;
    const element = h('select', { id, onchange: () => app.change(group, key, element.value) },
      ...[...new Set(options.map(([, , name]) => name))].flatMap((name) => {
        const list = options.filter((o) => o[2] === name).map(([value, text]) => h('option', { value }, text));
        return name ? [h('optgroup', { label: name }, ...list)] : list;
      }));
    element.value = read(group, key);
    return h('div', { class: 'control' }, h('label', { class: 'control__label', for: id }, label), element);
  }

  function checkbox(group, key, label) {
    const input = h('input', { type: 'checkbox', onchange: () => app.change(group, key, input.checked) });
    input.checked = read(group, key);
    return h('label', { class: 'checkbox' }, input, h('span', { html: label }));
  }

  /** Two or three choices side by side. */
  function choice(group, key, label, options) {
    return h('div', { class: 'control' },
      h('div', { class: 'control__label' }, label),
      h('div', { class: 'segmented', role: 'group', 'aria-label': label },
        ...options.map(([value, text]) => h('button', {
          type: 'button', class: 'segmented__option', 'aria-pressed': String(read(group, key) === value),
          onclick: () => app.change(group, key, value),
        }, text))));
  }

  /** Formulas in text fields: [[key, label], ...], or [from, to, label] for a range */
  function formulas(group, rows) {
    const field = (key, name) => {
      const input = h('input', { type: 'text', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', maxlength: '500', 'aria-label': name, onchange: () => app.change(group, key, input.value) });
      input.value = read(group, key);
      return input;
    };
    return h('div', { class: 'field-row' }, ...rows.flatMap((row) => (row.length === 3
      ? [h('label', {}, row[2]), h('div', { class: 'from-to' }, field(row[0], `${row[2]} from`), 'to', field(row[1], `${row[2]} to`))]
      : [h('label', {}, row[1]), field(row[0], row[1])])));
  }

  function section(title, ...children) {
    return h('section', { class: 'panel-section' }, title && h('h2', {}, title), h('div', { class: 'control-list' }, ...children.flat()));
  }

  return { slider, select, checkbox, choice, formulas, section };
}

/** Text that is refreshed while something moves. compute() returns a string. */
export function live(app, compute, properties = {}) {
  const element = h('span', properties);
  const write = () => {
    const text = compute();
    if (element.textContent !== text) element.textContent = text;
  };
  write();
  app.live.add(() => {
    // Not on the page, so nothing is computed: the scene may have changed from a surface to a curve. If its panel is gone, stop listening
    if (!element.isConnected) return !element.used;
    element.used = true;
    write();
    return true;
  });
  return element;
}

/** A list of names and values, refreshed in the same way. */
export function metrics(app, rows) {
  return h('dl', { class: 'metrics' }, ...rows.flatMap(([name, compute]) =>
    [h('dt', { html: name }), h('dd', {}, live(app, () => {
      const value = compute();
      return typeof value === 'number' ? format(Math.abs(value) < 1e-10 ? 0 : value) : value;
    }))]));
}
