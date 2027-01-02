// Builds the page around the App: top bar, tabs, status bar and what lies over the picture.

import { EXAMPLES } from '../examples/index.js';
import { App } from './app.js';
import { isCurve } from './scene.js';
import { makeTools } from './tools/index.js';
import { live } from './ui/controls.js';
import { $, format, h } from './ui/dom.js';
import { GRAPHS, graphKey, graphNote, graphsFor } from './ui/graphs.js';
import { icon } from './ui/icons.js';
import { updateLegends } from './ui/legend.js';
import { panels } from './ui/panels.js';
import { Sidebar } from './ui/sidebar.js';

function start() {
  const app = new App();
  window.geometry = app;                         // for looking around in the console, and for tests
  app.tools = makeTools(app);
  app.tool = app.tools[0];
  app.sidebar = new Sidebar(panels(app));
  topBar(app);
  statusBar(app);
  toolbar(app);
  overPicture(app);
  keys(app);
  return app;
}

function topBar(app) {
  const labelled = (id, name, label, onclick) => {
    $(id).replaceChildren(h('span', { class: 'button__icon', html: icon(name, 18) }), h('span', { class: 'button__label' }, label));
    $(id).onclick = onclick;
  };
  const group = (label, curves) => h('optgroup', { label }, ...EXAMPLES.filter((e) => (e.scene.system.kind === 'curve') === curves).map((e) => h('option', { value: e.id }, e.label)));
  $('exampleSelect').append(group('Surfaces', false), group('Curves in space', true));
  $('exampleSelect').onchange = (event) => {
    app.openExample(event.target.value);
    app.sidebar.open('guide');
  };
  app.on('scene', () => { $('exampleSelect').value = app.scene.id; });
  const run = () => labelled('runPauseBtn', app.running ? 'pause' : 'run', app.running ? 'Pause' : 'Run', () => app.toggle());
  app.on('running', run);
  run();
  labelled('stepBtn', 'step', 'Step', () => app.step());
  labelled('resetBtn', 'reset', 'Reset', () => app.reset());
  $('snapshotBtn').innerHTML = icon('snapshot', 18);
  $('snapshotBtn').onclick = () => app.savePicture();
  $('recenterViewBtn').innerHTML = icon('recenter', 18);
  $('recenterViewBtn').onclick = () => app.viewer.fit();
  $('themeToggleBtn').onclick = () => app.setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
  app.setTheme(document.documentElement.dataset.theme);
}

function statusBar(app) {
  const frames = ['Frames/s', () => (app.running && Number.isFinite(app.fps) ? app.fps.toFixed(0) : '—')], way = ['Way', ({ here, length, size }) => (length > 1e-6 * size ? `${format(here.s)} of ${format(length)}` : '—')];
  const surface = [
    ['Point <i>u</i>, <i>v</i>', ({ here }) => here.q.map((x) => format(x)).join(', ')], ['Gaussian <i>K</i>', ({ local }) => format(local.K)], ['Mean <i>H</i>', ({ local }) => format(local.H)],
    ['<i>k</i>₁, <i>k</i>₂', ({ local }) => `${format(local.k1)}, ${format(local.k2)}`], way, ['Holonomy', ({ closing }) => (closing && closing.angle !== null ? `${format((180 / Math.PI) * closing.angle, 4)}°` : '—')], frames];
  const curve = [
    ['Parameter <i>t</i>', ({ here }) => format(here.t)], ['Curvature <i>κ</i>', ({ here }) => format(here.kappa)], ['Torsion <i>τ</i>', ({ here }) => format(here.tau)],
    ['Radius 1/<i>κ</i>', ({ here }) => (here.kappa > 1e-6 ? format(1 / here.kappa) : '—')], way, ['Total turns', ({ curve: c }) => format(c.totals.curvature / (2 * Math.PI))], frames];
  let shown = null;
  const fill = () => {
    const list = isCurve(app.scene) ? curve : surface;
    if (list !== shown) $('statusbar').replaceChildren(...list.map(([name, read]) => h('div', { class: 'statusbar__item' }, h('span', { html: name }), h('strong', {}, live(app, () => (app.viewer.ready && !!app.model.curve === (list === curve) ? read(app.model) : '—'))))));
    shown = list;
  };
  app.on('scene', fill);
  fill();
}

function toolbar(app) {
  const bar = $('toolbar');
  const buttons = app.tools.map((tool) => (tool ? h('button', {
    type: 'button', class: 'toolbar__tool', title: `${tool.label} (${tool.key.toUpperCase()})`, 'aria-label': tool.label, 'aria-keyshortcuts': tool.key,
    html: icon(tool.icon, 20), onclick: () => app.useTool(tool),
  }) : h('hr', {})));
  bar.append(...buttons);
  bar.hidden = false;
  const update = () => {
    $('overlayCanvas').classList.toggle('is-aiming', app.tool !== app.tools[0] && !app.tool.moves);
    app.tools.forEach((tool, i) => {
      if (!tool) return;
      buttons[i].setAttribute('aria-pressed', String(tool === app.tool));
      buttons[i].hidden = tool.needs === 'surface' && isCurve(app.scene);
    });
    buttons[2].hidden = isCurve(app.scene);
  };
  app.on('tool', update);
  app.on('scene', update);
  update();
}

function overPicture(app) {
  // Colours and their meaning. The last change always gets there.
  let last = 0, later = 0, known = '';
  const legends = () => {
    clearTimeout(later);
    last = performance.now();
    updateLegends(app);
  };
  app.on('coloured', () => {
    const { view, point, path, rotation, frame, transport, curve, system } = app.scene, key = [Object.values(system), Object.values(point).filter((x) => typeof x !== 'number'), frame.show, frame.kind, frame.split, path.kind, path.moves, rotation.kind, rotation.field, transport.vector, transport.space, transport.rolled, Object.values(curve), view.colour, view.map, view.background, app.viewer.dark].join('|');
    clearTimeout(later);
    if (key !== known || performance.now() - last > 200) legends();
    else later = setTimeout(legends, 200);
    known = key;
  });

  const zoom = () => { $('zoomLabel').textContent = `${Math.round((100 * app.viewer.camera.scale) / app.viewer.camera.fitted)}%`; };
  app.on('view', zoom);
  zoom();

  // One graph can lie on the picture.
  let card = null, name = null;
  const showGraph = () => {
    const wanted = graphsFor(app.scene).find(([key]) => key === app.scene.view.graph)?.[0] ?? null, box = $('graphCard');
    if (wanted === name) return;
    name = wanted;
    const spec = GRAPHS[name];
    box.hidden = !spec;
    box.replaceChildren();
    card = null;
    if (!spec) return app.viewer.cover(null);
    const graph = spec.make();
    box.append(h('div', { class: 'graph-card__head' }, h('strong', {}, spec.label),
      h('button', { type: 'button', class: 'notice__close', 'aria-label': 'Close graph', onclick: () => app.change('view', 'graph', 'none') }, '×')), graph.element, ...[graphKey(spec), graphNote(spec)].filter(Boolean));
    card = { refresh: () => spec.fill(graph, app) };
    card.refresh();
    app.viewer.cover(box);
  };
  app.on('graph', showGraph);
  app.on('scene', showGraph);
  app.on('refresh', () => {
    showGraph();                                              // a graph can lose its line
    card?.refresh();
  });

  // What is under the pointer
  app.on('hover', (p) => {
    const box = $('hoverCard'), { viewer, model } = app, busy = !p || !viewer.ready || $('overlayCanvas').classList.contains('is-dragging') || app.running;
    const handle = busy ? null : viewer.picture?.handles.find((x) => x.id === viewer.hovered), under = busy || handle ? null : viewer.look(p.sx, p.sy);
    const show = !!(handle || under?.q || (under && under.s !== null));
    box.hidden = !show;
    if (!show) return;
    const rows = (list) => list.map(([label, value]) => h('div', {}, `${label} `, h('strong', {}, format(value))));
    if (handle) box.replaceChildren(h('div', { class: 'hover-card__title' }, handle.what));
    else if (model.curve) {
      const c = model.curve.at(under.s);
      box.replaceChildren(h('div', { class: 'hover-card__title' }, `t = ${format(c.t)}`), ...rows([['curvature', c.kappa], ['torsion', c.tau]]));
    } else {
      const c = model.surface.at(...under.q);
      box.replaceChildren(h('div', { class: 'hover-card__title' }, `u = ${format(under.q[0])}, v = ${format(under.q[1])}`), ...rows([['Gaussian curvature', c.K], ['mean curvature', c.H], ['principal', c.k1], ['and', c.k2]]));
    }
    const { width, height } = viewer.camera;
    box.style.left = `${p.sx + 18 + box.offsetWidth > width ? p.sx - 14 - box.offsetWidth : p.sx + 18}px`;
    box.style.top = `${Math.min(height - box.offsetHeight - 8, p.sy + 18)}px`;
  });
}

function keys(app) {
  addEventListener('keydown', (event) => {
    if (event.target.closest('input, select, textarea') || event.metaKey || event.ctrlKey || event.altKey) return;
    const actions = {
      ' ': () => app.toggle(),
      '.': () => app.step(),
      0: () => app.viewer.fit(),
      '+': () => app.viewer.zoom(1.2),
      '=': () => app.viewer.zoom(1.2),
      '-': () => app.viewer.zoom(1 / 1.2),
      l: () => app.viewer.lookAt(),
      // One thing at a time: an open drawer, then the tool
      Escape: () => app.sidebar.closeDrawer() || app.useTool(app.tools[0]),
    };
    const tool = app.tools.find((t) => t?.key === event.key.toLowerCase() && !(t.needs === 'surface' && isCurve(app.scene)));
    const action = actions[event.key] ?? (tool && (() => app.useTool(tool)));
    if (!action || (event.key === ' ' && event.target.closest('button'))) return;
    event.preventDefault();
    action();
    app.viewer.invalidate();
  });
}

try {
  const app = start();
  app.openExample(new URL(location.href).searchParams.get('example'));
} catch (error) {
  console.error(error);
  const box = $('notice');
  box.hidden = false;
  box.classList.add('is-problem');
  box.textContent = `The page could not start. ${error.message}`;
}
