// The state of the page and everything that can be done to it.
//
// The scene holds all settings, and the model what follows from them. A change of a setting goes through change(), which
// updates the scene and tells whoever needs to know. Dragging in the picture goes through hold(), drag() and letGo().
// Parts of the page listen with on().

import { EXAMPLES } from '../examples/index.js';
import { curveTable, objFile, pathTable, script, tubeOf } from './export.js';
import { carry } from './math/paths.js';
import { angleOfTurn, inBall, pathInBall } from './math/rotation.js';
import { distance, dot, flatten, norm, principal, sub, unit } from './math/vec.js';
import { Model } from './model.js';
import { COLOURS, FORMAT, LINES, VERSION, clone, defaultScene, entryOf, isCurve, isGiven, isSplit, readScene, usualShape } from './scene.js';
import { $, download, format, h } from './ui/dom.js';
import { icon } from './ui/icons.js';
import { drawLegends } from './ui/legend.js';
import { Viewer } from './view/viewer.js';

const RAD = Math.PI / 180;
const FORMULAS = ['height', 'x', 'y', 'z', 'u_from', 'u_to', 'v_from', 'v_to', 'cx', 'cy', 'cz', 't_from', 't_to', 'kappa', 'tau', 's_to'];

export class App {
  constructor() {
    this.listeners = new Map();
    this.scene = defaultScene();
    this.model = new Model();
    this.running = false;
    this.held = null;                       // what is being dragged: { id, ... }
    this.live = new Set();                  // functions that refresh numbers in the panels
    this.shownGraphs = new Set();
    this.tool = {};                         // the tool in use; see js/tools/index.js
    this.viewer = new Viewer($('stage'), this);
    this.on('drawn', () => this.#refresh());
  }

  on(event, listener) {
    if (!this.listeners.has(event)) this.listeners.set(event, []);
    this.listeners.get(event).push(listener);
  }

  emit(event, detail) {
    for (const listener of this.listeners.get(event) ?? []) listener(detail);
  }

  /** Call update() now and then for as long as an element is on the page. */
  follow(element, update) {
    let used = false;
    this.live.add(() => {
      if (!element.isConnected) return !used;
      used = true;
      update();
      return true;
    });
  }

  /** Numbers and graphs are for reading, so a few times per second is enough. */
  #refresh(now = performance.now(), always = false) {
    clearTimeout(this.later);
    const wait = 90 - (now - (this.refreshed ?? 0));
    if (wait > 0 && !always) {
      this.later = setTimeout(() => this.#refresh(performance.now(), true), wait);
      return;
    }
    this.refreshed = now;
    for (const refresh of this.live) if (!refresh()) this.live.delete(refresh);
    for (const graph of this.shownGraphs) {
      if (graph.element.isConnected) {
        graph.used = true;
        graph.refresh();
      } else if (graph.used) this.shownGraphs.delete(graph);
    }
    this.emit('refresh');
  }

  // ---------------------------------------------------------------- moving

  get length() { return this.viewer.ready ? this.model.length : 0; }

  setRunning(running) {
    this.running = running;
    this.gliding = null;
    this.last = this.fps = undefined;
    this.emit('running');
    this.viewer.invalidate();
  }

  run() {
    if (!(this.viewer.ready && this.model.time > 0)) return this.notice('There is no line to move along. Choose one on the Line tab.', true);
    this.notice(null);
    if (this.scene.path.position >= 1) this.goTo(0);
    this.setRunning(true);
  }

  toggle() { return this.running ? this.setRunning(false) : this.run(); }

  step() {
    this.setRunning(false);
    this.goTo(this.scene.path.position >= 1 ? 0 : Math.min(1, this.scene.path.position + 0.02));
  }

  reset() {
    this.setRunning(false);
    this.notice(null);
    this.goTo(0);
  }

  /** Move to a place on the line, from 0 to 1. */
  goTo(position) {
    this.scene.path.position = position;
    this.model.go(this.scene);
    this.viewer.refresh();
  }

  /** Called before every picture. */
  tick(now) {
    if (this.gliding) this.#glide(now);
    if (!this.running) return;
    if (this.last) this.fps = this.fps > 0 ? 0.95 * this.fps + 50 / Math.max(1, now - this.last) : 1000 / Math.max(1, now - this.last);
    const { path } = this.scene, passed = Math.min(0.1, (now - (this.last ?? now)) / 1000), next = path.position + (passed * path.speed * 0.8 * this.model.size) / this.model.time;
    this.last = now;
    if (next < 1) return this.goTo(next);
    if (path.repeat) return this.goTo(next % 1);
    this.goTo(1);
    this.setRunning(false);
    const text = this.#result();
    if (text) this.notice(text);
  }

  /** Let settings of the line change by themselves. ways: { 'path.side': [from, to], ... } */
  glide(ways, seconds = 4) {
    this.setRunning(false);
    this.gliding = { ways, seconds, begin: null };
    this.viewer.invalidate();
  }

  #glide(now) {
    const { gliding } = this, f = Math.min(1, (now - (gliding.begin ??= now)) / (1000 * gliding.seconds)), smooth = f * f * (3 - 2 * f);
    for (const [path, [from, to]] of Object.entries(gliding.ways)) {
      const [group, key] = path.split('.');
      this.scene[group][key] = f < 1 ? from + smooth * (to - from) : to;
    }
    if (f === 1) this.gliding = null;
    this.trace(true);
  }

  /** What there is to say after a loop of moves, or after the sphere has turned */
  #given() {
    const { model, scene } = this, degrees = (x) => `${format(x / RAD, 4)}°`;
    if (model.line.legs) {
      const [x, y, angle] = model.left(scene), shift = Math.hypot(x, y), same = shift < 1e-6 * model.size && Math.abs(angle) < 1e-6;
      return same ? 'Nothing is left over: this is the first frame again.' : `The moves are undone, but the frame is not back. It is shifted by ${format(x)} along e₁ and ${format(y)} along e₂, and it is turned by ${degrees(angle)}.`;
    }
    const { g } = model.state, turned = angleOfTurn(g), whole = turned < 1e-6, { crossings } = pathInBall(model.turning.motion), axis = (q) => `(${inBall(q).map((x) => format(Math.abs(x) < 1e-9 ? 0 : x / (angleOfTurn(q) || 1), 2)).join(', ')})`;
    if (model.other) return whole ? '' : `Together, this is one turn by ${degrees(turned)} around the axis ${axis(g)}. In the other order, the turn is ${degrees(angleOfTurn(model.other.motion.at(1).g))} around ${axis(model.other.motion.at(1).g)}. The two ends differ by a turn of ${degrees(model.difference)}.`;
    if (!whole) return '';
    if (!crossings) return 'Every point is back. In the ball, the way stayed inside all the time, so it can be pulled together to a point.';
    return `Every point is back. In the ball, the way went ${crossings === 1 ? 'once' : crossings === 2 ? 'twice' : `${crossings} times`} through the surface. ${crossings % 2 ? 'This is an odd number, so it cannot be pulled together to a point.' : 'This is an even number, so it can be pulled together to a point.'}`;
  }

  /** What there is to say at the end of the line */
  #result() {
    if (isGiven(this.scene)) return this.#given();
    const { model, scene } = this, c = model.closing, degrees = (x) => `${format(x / RAD, 4)}°`;
    if (!c || !(scene.transport.vector || scene.frame.show)) return '';
    if (c.reversed) return 'The line is closed, but the normal has come back upside down. This surface has only one side.';
    if (model.lift) {
      const along = model.lift.total, sum = along + c.angle, same = Math.abs(principal(sum)) < 0.5 * RAD;
      return `The frame is back in its first fibre. The vertical motion adds up to ${degrees(along)}. The horizontal motion alone would come back turned by ${degrees(c.angle)}, the holonomy. Together this is ${degrees(sum)}${same ? ', so it is the first frame again' : ''}.`;
    }
    const turned = `The vector is back, and it has turned by ${degrees(c.angle)}.`;
    if (!c.inside) return turned;
    const whole = c.inside.curvature, turns = Math.round((whole - c.angle) / (2 * Math.PI));
    return `${turned} The Gaussian curvature inside adds up to ${degrees(whole)}${turns ? `, which is the same up to ${Math.abs(turns) === 1 ? 'a full turn' : `${Math.abs(turns)} full turns`}` : ''}.`;
  }

  // --------------------------------------------------------------- settings

  /** Do something that can be refused, and show the reason if it is. Returns true on success. */
  try(action) {
    try {
      this.notice(null);
      action();
      return true;
    } catch (error) {
      this.notice(error.message, true);
      return false;
    }
  }

  /** Change one setting. The panel is drawn again if other controls depend on it. */
  change(group, key, value) {
    if (this.scene[group][key] === value) return FORMULAS.includes(key) && this.notice(null);
    const old = clone(this.scene);
    this.gliding = null;
    this.scene[group][key] = value;
    if (group === 'view') {
      if (['surface', 'fog', 'spin', 'hidden', 'labels'].includes(key)) this.viewer.invalidate();
      else if (key === 'perspective') {
        this.viewer.camera.perspective = value;
        this.viewer.invalidate();
      } else if (key === 'size') this.viewer.refresh();
      else if (key === 'graph') this.emit('graph');
      else this.viewer.repaint();
    } else if (group === 'system' || group === 'shape') {
      const other = ['kind', 'surface', 'curve'].includes(key);
      if (other) this.#useShape();
      if (!this.#make(old, FORMULAS.includes(key))) return;
      if (other || FORMULAS.includes(key)) this.viewer.fit();
      if (other) this.emit('scene');
    } else if (group === 'point' && ['u', 'v', 'angle'].includes(key)) this.trace();
    else if (group === 'path' && key === 'position') return this.goTo(value);
    else if (group === 'path' && !['speed', 'repeat'].includes(key)) {
      if (key === 'kind') this.#useLine(value);
      this.trace();
    } else if (group === 'rotation') this.trace();
    else if (group === 'frame') this.#useFrame(key);
    else this.viewer[key === 'thickness' ? 'repaint' : 'refresh']();
    if (typeof value !== 'number') this.sidebar.renderPanel();
  }

  /** The frame moves in another way. Its place on the line stays, also if it now takes another time to get there. */
  #useFrame(key) {
    const { model, scene } = this, { s } = model.here;
    model.go(scene);
    if (['kind', 'show', 'split', 'steps', 'turn'].includes(key) && this.length > 0) this.goTo(Math.min(1, model.positionOf(s)));
    if (key === 'split') {                                    // the graph belongs to it
      scene.view.graph = isSplit(scene) ? 'bundle' : 'none';
      this.emit('graph');
    }
    this.viewer.refresh();
  }

  /** Another surface or curve: its own parameters and a good first point */
  #useShape() {
    const { scene } = this, entry = entryOf(scene), kind = scene.system.kind;
    scene.shape = usualShape(scene);
    if (entry.start) [scene.point.u, scene.point.v, scene.point.angle] = entry.start;
    if (['triangle', 'shortest', 'drawn'].includes(scene.path.kind) || (scene.path.kind === 'rotation' && scene.system.surface !== 'sphere')) scene.path.kind = 'geodesic';
    scene.path.position = 0;
    if (!COLOURS[kind].includes(scene.view.colour)) scene.view.colour = 'plain';
    if (!isGiven(scene)) scene.view.graph = 'none';
    if (kind === 'curve' && this.tool !== this.tools[0]) this.useTool(this.tools[0]);
    this.setRunning(false);
  }

  /** Some lines need more points. Put them somewhere sensible. */
  #useLine(kind) {
    const { scene: { path }, scene, model } = this, { surface } = model;
    path.position = Math.min(path.position, 1);
    if (isGiven(scene)) {                                     // these are about the frame, and each has its own graph
      scene.frame.show = true;
      scene.transport.vector = scene.transport.rolled = false;
      scene.view.graph = kind === 'rotation' ? 'ball' : 'left';
      this.emit('graph');
    }
    if (!surface || !['triangle', 'shortest'].includes(kind)) return;
    const near = (angle, far) => model.around(angle, far * surface.size);
    if (kind === 'triangle' && path.corners.length !== 4) path.corners = [near(0, 0.9), near(60, 0.9)].flat();
    if (kind === 'shortest' && path.target.length !== 2) path.target = near(0, 1.1);
  }

  /** Make the shape. If that is refused, the old settings come back. typed: leave the text that was typed in its field */
  #make(old, typed = false) {
    try {
      this.model.make(this.scene);
    } catch (error) {
      if (old) this.scene = old;
      this.notice(error.message, true);
      if (!typed) this.sidebar.renderPanel();
      return false;
    }
    this.notice(null);
    this.#tell();
    this.viewer.repaint();
    return true;
  }

  /** Find the line again. quick: while something is dragged */
  trace(quick = false) {
    if (!this.viewer.ready) return;
    this.model.trace(this.scene, quick);
    this.#tell();
    this.viewer.refresh();
  }

  /** Say why there is no line, and take that back once there is one. */
  #tell() {
    const { problem } = this.model;
    if (problem) this.notice(problem, true);
    else if (this.told) this.notice(null);
    this.told = problem;
  }

  keepColours(held) {
    this.viewer.scale.held = held;
    this.viewer.repaint();
  }

  openExample(id) {
    const example = EXAMPLES.find((e) => e.id === id) ?? EXAMPLES[0];
    this.loadScene({ format: FORMAT, version: VERSION, ...example.scene, id: example.id, label: example.label }, example.look);
    const url = new URL(location.href);
    if (example.id === EXAMPLES[0].id) url.searchParams.delete('example');
    else url.searchParams.set('example', example.id);
    history.replaceState(null, '', url);
  }

  loadScene(source, look = 'slanted') {
    const scene = readScene(source), model = new Model();
    model.make(scene);                                     // throws if a formula is wrong, before anything has changed
    this.scene = scene;
    this.model = model;
    this.setRunning(false);
    this.viewer.camera.following = true;
    this.viewer.camera.perspective = scene.view.perspective;
    this.viewer.scale.held = false;
    this.viewer.scale.reset();
    this.useTool(this.tools[0]);
    this.notice(null);
    this.#tell();
    this.emit('scene');
    this.viewer.repaint();
    this.viewer.lookFrom(look);
    this.sidebar.renderPanel();
  }

  /** One of the buttons in the guide. set changes settings, run does anything else, look turns the picture, start: move along the line,
   *  glide: let settings change by themselves, see there. */
  attempt({ set = {}, run, look, start = false, glide, seconds }) {
    const old = this.scene;
    this.setRunning(false);
    const done = this.try(() => {
      const scene = clone(this.scene), groups = new Set(Object.keys(set).map((path) => path.split('.')[0]));
      if (['kind', 'surface', 'curve'].some((key) => set[`system.${key}`] !== undefined && set[`system.${key}`] !== scene.system[key])) {
        scene.shape = {};
        for (const key of ['u', 'v', 'angle']) delete scene.point[key];
      }
      for (const [path, value] of Object.entries(set)) {
        const [group, key] = path.split('.');
        scene[group][key] = value;
      }
      const again = JSON.stringify([this.scene.system, this.scene.shape]);
      this.scene = readScene(scene);
      if (JSON.stringify([this.scene.system, this.scene.shape]) !== again) {
        const { size } = this.model;
        this.model.make(this.scene);
        if (Math.abs(this.model.size / size - 1) > 0.02) this.viewer.fit();
        this.emit('scene');
      } else this.model.trace(this.scene);
      this.viewer.repaint();
      if (groups.has('view')) this.emit('graph');
    });
    if (!done) this.scene = old;
    this.#tell();
    if (look) this.viewer.lookFrom(look);
    run?.(this);
    if (done && start) this.run();
    if (done && glide) this.glide(glide, seconds);
    this.sidebar.renderPanel();
  }

  // --------------------------------------------------------------- dragging

  /** Take hold of something in the picture. handle: from the viewer */
  hold(handle) {
    this.held = { ...handle, position: this.scene.path.position };
    this.gliding = null;
    if (handle.id !== 'here') this.notice(null);
    $('overlayCanvas').classList.add('is-holding');
  }

  drag(p) {
    const { held, model, scene, viewer } = this;
    if (!held) return;
    const plane = (r, n) => { const x = viewer.onPlane(p.sx, p.sy, r, n), t = x && flatten(sub(x, r), n);  return t && norm(t) > 1e-6 * model.size ? unit(t) : null; };
    switch (held.id) {
      case 'point': case 'target': case 'corner0': case 'corner1': {
        const { q } = viewer.look(p.sx, p.sy, true);
        if (q) this.movePoint(held.id, q);
        return;
      }
      case 'here': return this.goTo(this.#along(p));
      case 'direction': {
        const t = plane(model.base.r, model.base.n);
        if (!t) return;
        scene.point.angle = +model.angle(t).toFixed(2);
        return this.trace(true);
      }
      case 'axis': case 'axis2': {
        const { r } = viewer.picture.handles.find((x) => x.id === held.id) ?? held, a = viewer.onSphere(p.sx, p.sy, norm(r), r), two = held.id === 'axis2' ? '2' : '';
        scene.rotation[`theta${two}`] = +(Math.acos(Math.max(-1, Math.min(1, a[2]))) / RAD).toFixed(1);
        scene.rotation[`phi${two}`] = +(((Math.atan2(a[1], a[0]) / RAD) + 360) % 360).toFixed(1);
        return this.trace(true);
      }
      case 'vector': {
        const { r, n } = model.here, t = plane(r, n);
        if (t) scene.transport.angle = this.#turned(scene.transport.angle, model.vector(scene), t, n);
        return viewer.refresh();
      }
      case 'frame': {
        const { here } = model, n = model.curve ? here.T : here.n, t = plane(here.r, n), group = model.curve ? 'curve' : 'frame';
        if (t) scene[group].angle = this.#turned(scene[group].angle, model.curve ? model.curveFrame(scene, 'parallel')[1] : model.frame(scene)[0], t, n);
        return viewer.refresh();
      }
      default:
    }
  }

  letGo() {
    const { held } = this;
    this.held = null;
    $('overlayCanvas').classList.remove('is-holding');
    if (held && ['point', 'target', 'corner0', 'corner1'].includes(held.id) && ['triangle', 'shortest'].includes(this.scene.path.kind)) this.trace();       // now look for the shortest lines
    this.viewer.refresh();
  }

  /** An angle in degrees after a vector has been turned from one direction to another */
  #turned(angle, from, to, n) {
    const change = Math.atan2(dot([from[1] * to[2] - from[2] * to[1], from[2] * to[0] - from[0] * to[2], from[0] * to[1] - from[1] * to[0]], n), dot(from, to)) / RAD, next = angle + change;
    return +(next - 360 * Math.round(next / 360)).toFixed(2);
  }

  /** The place on the line next to the pointer. Where the line crosses itself, stay on the same part. */
  #along(p) {
    const { model, scene, viewer } = this;
    if (model.curve) return viewer.look(p.sx, p.sy, true).s / model.length;
    const now = model.here.s;
    let best = Infinity, s = now;
    for (const q of model.path.samples) {
      const [x, y, , size] = viewer.camera.toScreen(...q.r), far = Math.hypot(p.sx - x, p.sy - y) + 0.25 * viewer.camera.scale * Math.max(0, Math.abs(q.s - now) - 0.15 * model.size);
      if (size > 0 && far < best) {
        best = far;
        s = q.s;
      }
    }
    return Math.min(1, model.positionOf(s));
  }

  /** Move the point, the second point or a corner. The direction comes along by parallel transport. */
  movePoint(id, q) {
    const { model, scene } = this, { surface } = model, at = q.map((x) => +x.toFixed(5));
    if (id === 'point') {
      const T = carry(surface, model.T, model.q, q), steps = distance(surface.place(...q), surface.place(...model.q)) > 0.3 * surface.size;
      if (scene.path.kind === 'drawn') scene.path.kind = 'geodesic';
      [scene.point.u, scene.point.v] = at;
      model.q = surface.clamp(at);
      if (!steps) scene.point.angle = +model.angle(T).toFixed(3);
    } else if (id === 'target') scene.path.target = at;
    else scene.path.corners.splice(id === 'corner0' ? 0 : 2, 2, ...at);
    this.trace(true);
  }

  // ------------------------------------------------------------------ tools

  useTool(tool) {
    this.tool.cancel?.();
    this.tool.leave?.();
    this.tool = tool;
    this.viewer.hovered = undefined;
    this.viewer.invalidate();
    this.emit('tool');
    this.#showCaption();
  }

  paint(ink, viewer) {
    if (!this.tool.paint) return;
    ink.save();
    this.tool.paint(ink, viewer);
    ink.restore();
  }

  // --------------------------------------------------------------- messages

  /** A message over the picture; null takes it away. */
  notice(text, problem = false) {
    const box = $('notice');
    box.hidden = !text;
    box.classList.toggle('is-problem', problem);
    if (text) box.replaceChildren(h('span', {}, text), h('button', { type: 'button', class: 'notice__close', 'aria-label': 'Close message', onclick: () => this.notice(null) }, '×'));
  }

  #showCaption() {
    const box = $('caption');
    box.hidden = !this.tool.help;
    if (this.tool.help) box.replaceChildren(h('strong', {}, this.tool.label), h('span', {}, this.tool.help));
  }

  // ----------------------------------------------------------------- export

  fileName(what, extension) { return `webdg-${isCurve(this.scene) ? this.scene.system.curve : this.scene.system.surface}-${what}.${extension}`; }

  /** factor: how many times more pixels than on screen */
  savePicture(factor = 1) {
    const { picture, ratio } = this.viewer.compose(factor);
    drawLegends(picture.getContext('2d'), this, picture, ratio);
    picture.toBlob((blob) => download(this.fileName('picture', 'png'), blob), 'image/png');
  }

  saveLine() {
    const { names, rows } = this.model.curve ? curveTable(this.model) : pathTable(this.model, this.scene);
    download(this.fileName('line', 'csv'), `${[names, ...rows].map((row) => row.map((x) => (typeof x === 'number' && !Number.isFinite(x) ? '' : x)).join(',')).join('\n')}\n`, 'text/csv');
  }

  saveObj() { download(this.fileName('surface', 'obj'), objFile(this.model.curve ? tubeOf(this.model, this.scene) : this.model.mesh)); }
  saveScript() { download(this.fileName('geometry', 'py'), script(this.scene), 'text/x-python'); }

  /** The main settings in one line, for a picture */
  describe() {
    const { model, scene } = this, name = entryOf(scene).label;
    if (model.curve) return `Geometry Explorer · ${name} · κ = ${format(model.here.kappa)} · τ = ${format(model.here.tau)}`;
    const { K, H } = model.local, line = scene.path.kind === 'none' ? [] : [LINES[scene.path.kind].label], c = model.closing;
    return ['Geometry Explorer', name, `K = ${format(K)}, H = ${format(H)}`, ...line, ...(c?.angle ? [`holonomy ${format(c.angle / RAD, 4)}°`] : [])].join(' · ');
  }

  setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('geometryExplorer.theme', theme); } catch { /* storage can be switched off */ }
    $('themeToggleBtn').innerHTML = icon(theme === 'dark' ? 'theme-light' : 'theme-dark', 18);
    this.viewer.readTheme();
    this.#refresh(performance.now(), true);
  }
}

