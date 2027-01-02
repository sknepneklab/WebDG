// What is shown, as arrows, lines, planes, balls and words. The viewer draws it.
//
// The colours have a meaning: blue is the basis of the coordinates (or the frame of Frenet and Serret on a curve), green
// is the frame, orange is what is carried along, and dark is the line itself and the normal.

import { axesOf } from '../math/rotation.js';
import { add, along, cross, distance, dot, mix, norm, scale, turn, unit } from '../math/vec.js';
import { Curve } from '../math/curve.js';
import { Surface, onPlane } from '../math/surface.js';
import { Model } from '../model.js';
import { isCurve } from '../scene.js';
import { fade } from './colour.js';
import { Solid, Strokes, arc } from './shapes.js';

const { abs, atan, cos, max, min, sin, sqrt } = Math, RAD = Math.PI / 180;

/** The lengths of arrows and the like, in the units of the surface */
const arrowLength = (model, view) => 0.34 * model.size * view.size;

export class Picture {
  constructor(model, scene, theme) {
    Object.assign(this, { model, scene, theme, solid: new Solid(), glass: new Solid(), lines: new Strokes(), balls: [], words: [], handles: [] });
    this.unit = arrowLength(model, scene.view);
    this.thick = 0.028 * this.unit;
    if (isCurve(scene)) this.#curve();
    else this.#surface();
  }

  /** An arrow with its name at the tip: [letter, index] */
  #arrow(from, vector, colour, name, thickness = this.thick) {
    this.solid.arrow(from, vector, thickness, colour);
    if (name) this.word(along(add(from, vector), unit(vector), 0.1 * this.unit), name);
  }

  word(r, name, more = {}) { this.words.push({ r, name, ...more }); }
  ball(r, radius, colour) { this.balls.push({ r, radius: radius * this.unit, colour }); }
  /** Something to drag. from: where its arrow starts, if it is the tip of one */
  handle(id, r, what, from = r) { this.handles.push({ id, r, what, from }); }

  /** A plane through r with a grid. a and b: half of its sides */
  #plane(at, a, b, colour, strength = 0.3, steps = 4) {
    const r = along(at, unit(cross(a, b)), 0.003 * this.model.size);        // a little above, so that the surface does not flicker through
    this.glass.sheet(r, a, b, fade(colour, strength));
    for (let k = -steps; k <= steps; k++) {
      const f = k / steps, line = fade(colour, abs(k) === steps ? 0.75 : 0.45), width = abs(k) === steps ? 1.4 : 0.9;
      this.lines.add([add(r, mix(a, f, b, -1)), add(r, mix(a, f, b, 1))], line, width, { hidden: false });
      this.lines.add([add(r, mix(a, -1, b, f)), add(r, mix(a, 1, b, f))], line, width, { hidden: false });
    }
  }

  // ---------------------------------------------------------- on a surface

  #surface() {
    const { model, scene: { point, path, transport, frame }, theme } = this, { path: line, here, base } = model, p = model.local, moving = path.position > 1e-6 && line.length > 0;
    this.#line();
    if (Model.aims(this.scene)) {
      const long = 0.8 * this.unit, tip = along(base.r, model.T, long);
      this.#arrow(base.r, scale(model.T, long), theme.line, null, 0.8 * this.thick);
      this.handle('direction', tip, 'Turn the direction', base.r);
    }
    if (moving) this.handle('here', here.r, 'Move along the line');
    this.ball(here.r, 0.07, moving ? theme.moving : theme.point);
    if (moving && path.kind !== 'circle') this.ball(base.r, 0.055, theme.point);
    if (path.kind !== 'drawn') this.handle('point', path.kind === 'circle' ? model.surface.place(...model.q) : base.r, 'Move the point');

    const typical = this.unit / model.surface.typical;
    if (point.basis) {
      this.#arrow(p.r, scale(p.ru, typical), theme.basis, ['r', 'u']);
      this.#arrow(p.r, scale(p.rv, typical), theme.basis, ['r', 'v']);
    }
    if (point.reciprocal) {
      const { inverse: g } = p, up = [0, 1].map((i) => mix(p.ru, g[i][0], p.rv, g[i][1])), long = this.unit * model.surface.typical;
      up.forEach((r, i) => this.#arrow(p.r, scale(r, min(long, (2.5 * this.unit) / norm(r))), theme.basisPale, ['r', '', 'uv'[i]], 0.75 * this.thick));
    }
    if (point.normal) this.#arrow(p.r, scale(p.n, this.unit), theme.normal, ['n']);
    if (point.principal && !p.umbilic) [p.d1, p.d2].forEach((d, i) => {
      this.solid.bar(p.r, scale(d, 0.75 * this.unit), 0.7 * this.thick, theme.principal);
      this.word(along(p.r, d, 0.86 * this.unit), ['k', '12'[i]]);
    });
    if (point.plane) this.#tangentPlane(p);
    if (point.paraboloid) this.#paraboloid(p);
    this.#circles(p);

    if (model.turning) this.#turning(p);
    else if (model.line.legs) this.#moves(p);
    else if (model.lift) this.#bundle(p);
    else if (frame.show) {
      const e = model.frame(this.scene), space = frame.kind === 'frenet', names = space ? [['T'], ['N'], ['B']] : [['e', '1'], ['e', '2'], ['n']];
      for (const q of model.places(this.scene, frame.copies)) (model.frame(this.scene, q) ?? []).slice(0, space ? 3 : 2).forEach((x) => this.solid.arrow(q.r, scale(x, 0.5 * this.unit), 0.6 * this.thick, theme.framePale, 8));
      if (e) {
        const shown = space || !point.normal ? 3 : 2;           // the third axis is the normal, which may be there already
        e.slice(0, shown).forEach((x, i) => this.#arrow(p.r, scale(x, 0.85 * this.unit), theme.frame, names[i]));
        if (['parallel', 'darboux', 'turning', 'coordinate'].includes(frame.kind)) this.handle('frame', along(p.r, e[0], 0.85 * this.unit), 'Turn the frame', p.r);
        const motion = frame.axis && line.length > 0 && line.motion(here.s, frame.kind, frame.angle * RAD, frame.turn * RAD);
        if (motion) this.#arrow(p.r, scale(motion.axis, 0.45 * this.unit * model.size), theme.principal, ['Ω']);
      }
    }
    if (transport.vector) this.#carried(here, line);
    if (transport.rolled && line.length > 0) this.#rolled(here, line);
  }

  /** A loop of four moves of a frame, and at its end what is left over: a shift, and a turn */
  #moves({ r }) {
    const { model, scene, theme } = this, { line: { legs, first, last } } = model, { frame, path } = scene, long = 0.85 * this.unit, swing = path.swing * RAD, up = (r_, n) => along(r_, n, 0.004 * model.size);
    const passed = model.passedLegs(scene), done = path.position > 0.9995, small = (q, e1, n) => [e1, cross(n, e1)].forEach((x) => this.solid.arrow(q, scale(x, min(0.55 * this.unit, 0.7 * path.side)), 0.6 * this.thick, theme.framePale, 8));
    for (const { move, sign, at, aside, end: { n, e1 } } of legs) {
      const name = [`${sign < 0 ? '−' : ''}${move[0]}`, move[1] ?? ''], from = sign > 0 ? turn(e1, n, -swing) : e1;
      if (move === 'V') this.lines.add(arc(up(at, n), 0.42 * this.unit, from, cross(n, from), swing, 24), theme.principal, 2.4);
      if (path.side > 0.8 * this.unit) this.word(move === 'V' ? along(at, turn(from, n, swing / 2), 0.6 * this.unit) : along(at, aside, 0.24 * this.unit), name, { slanted: true });
    }
    if (!frame.show) return;
    if (path.position > 1e-6) [first.e1, cross(first.n, first.e1)].forEach((x) => this.solid.arrow(first.r, scale(x, long), 0.7 * this.thick, theme.framePale));
    for (const { end } of passed.slice(0, 3)) small(end.r, end.e1, end.n);
    if (done) {
      const [x, y, angle] = model.left(scene), points = (n1) => Array.from({ length: n1 + 1 }, (_, k) => turn(first.e1, first.n, (k / n1) * angle)), at = up(first.r, first.n);
      if (Math.hypot(x, y) > 0.05 * this.unit) this.solid.arrow(first.r, add(last.r, scale(first.r, -1)), 1.25 * this.thick, theme.carried);
      if (abs(angle) > 0.02) {
        this.glass.band(points(24).map((d) => along(at, d, 0.12 * long)), points(24).map((d) => along(at, d, 0.62 * long)), fade(theme.principal, 0.4));
        this.lines.add(points(24).map((d) => along(at, d, 0.62 * long)), theme.principal, 2.6);
        if (path.moves === 'h1h2') this.word(along(at, turn(first.e1, first.n, max(angle, 0) + Math.PI / 6), 1.05 * long), [`${(angle / RAD).toFixed(1).replace('-', '−')}°`], { upright: true });
      }
    }
    model.frame(scene).slice(0, 2).forEach((e, i) => this.#arrow(r, scale(e, long), theme.frame, ['e', '12'[i]]));
  }

  /** A sphere that turns: the axis, the velocity of every point, and the frame that is taken along */
  #turning(p) {
    const { model, scene: { rotation, frame, path }, scene, theme } = this, { turning, other, state, size } = model, { motion } = turning, long = 0.85 * this.unit, active = state.part?.which ?? 0;
    const two = rotation.kind === 'two', axes = motion.axes ?? axesOf(rotation), shown = rotation.kind === 'loop' && distance(...axes) < 1e-6 ? axes.slice(0, 1) : axes;
    shown.forEach((a, i) => {
      this.#arrow(scale(a, -1.18 * size), scale(a, 2.48 * size), !two || i === active ? theme.principal : theme.principalPale, shown.length > 1 && ['ab'[i]], 1.1 * this.thick);
      if (!i || two) this.handle(i ? 'axis2' : 'axis', scale(a, 1.3 * size), 'Turn the axis');
    });
    const rate = scale(state.rate, 1 / (motion.axes ? 4 * Math.PI : norm(state.rate) || 1));
    if (rotation.field) for (let k = 0, n1 = 110; k < n1; k++) {        // points at about equal distances
      const z = 1 - (2 * k + 1) / n1, angle = k * Math.PI * (3 - sqrt(5)), s = sqrt(1 - z * z), r = [s * cos(angle), s * sin(angle), z], v = cross(rate, r);
      if (norm(v) > 0.06) this.solid.arrow(scale(r, 1.004 * size), scale(v, 0.24 * size), 0.55 * this.thick, theme.principalPale, 8);
    }
    const draw = (q, e, colour, names) => e.forEach((x, i) => (names ? this.#arrow(q, scale(x, long), colour, names[i]) : this.solid.arrow(q, scale(x, 0.8 * long), 0.7 * this.thick, colour)));
    if (other && path.position > 0.9995) {
      const { samples } = other, at = other.at(1);
      this.lines.add(samples.map((q) => q.r), theme.space, 1.8);
      if (frame.show) draw(samples.at(-1).r, other.frame(at.g, frame.angle * RAD), theme.space);
    }
    if (!frame.show) return;
    if (path.position > 1e-6) draw(model.base.r, turning.frame([1, 0, 0, 0], frame.angle * RAD), theme.framePale);
    for (const q of model.places(scene, frame.copies).slice(1)) turning.frame(q.g, frame.angle * RAD).slice(0, 2).forEach((x) => this.solid.arrow(q.r, scale(x, 0.5 * this.unit), 0.6 * this.thick, theme.framePale, 8));
    const e = model.frame(scene);
    draw(p.r, e, theme.frame, [['e', '1'], ['e', '2'], ['n']]);
    this.handle('frame', along(p.r, e[0], long), 'Turn the frame', p.r);
  }

  /** A frame that moves along the line, and next to it the first frame, only carried along. The angle between the two is what the
   *  frame has gone along the fibres. The fibre is drawn as the circle of all directions that e1 can have at this point. */
  #bundle({ r, n }) {
    const { model, scene, theme } = this, { frame } = scene, { angle } = model.state, long = 0.85 * this.unit, at = along(r, n, 0.004 * model.size);
    const e = model.frame(scene), h = model.carriedFrame(scene);
    for (const q of model.places(scene, frame.copies && (frame.steps || frame.copies))) {
      const carried = model.carriedFrame(scene, q);
      this.lines.add(arc(along(q.r, q.n, 0.004 * model.size), 0.5 * this.unit, carried[0], carried[1], 2 * Math.PI, 40), fade(theme.principal, 0.55), 1);
      this.solid.arrow(q.r, scale(carried[0], 0.5 * this.unit), 0.6 * this.thick, theme.carriedPale, 8);
      model.frame(scene, q).slice(0, 2).forEach((x) => this.solid.arrow(q.r, scale(x, 0.5 * this.unit), 0.75 * this.thick, theme.framePale, 8));
    }
    this.lines.add(arc(at, long, h[0], h[1]), theme.principal, 1.6);
    if (abs(angle) > 0.03) {
      const n1 = 2 + Math.ceil(abs(angle) / 0.06), ring = (k) => { const a = (k / n1) * angle;  return { a, out: turn(h[0], n, a), far: (0.42 + (0.05 * abs(a)) / Math.PI) * long }; };      // more than one turn makes a spiral
      const points = Array.from({ length: n1 + 1 }, (_, k) => ring(k)), full = points.filter((p) => abs(p.a) <= 2 * Math.PI + 1e-9);
      this.glass.band(full.map((p) => along(at, p.out, 0.12 * long)), full.map((p) => along(at, p.out, p.far)), fade(theme.principal, 0.4));
      this.lines.add(points.map((p) => along(at, p.out, p.far)), theme.principal, 2.6);
      const middle = ring(n1 / 2);
      if (abs(angle) > 0.15) this.word(along(at, middle.out, middle.far + 0.22 * this.unit), [`${(angle / RAD).toFixed(0).replace('-', '−')}°`], { upright: true });
    }
    h.slice(0, 2).forEach((x, i) => this.#arrow(r, scale(x, long), theme.carried, !i && abs(angle) > 0.3 && ['e', '1', '∥'], 0.7 * this.thick));
    e.slice(0, 2).forEach((x, i) => this.#arrow(r, scale(x, long), theme.frame, ['e', '12'[i]]));
    if (frame.kind !== 'principal') this.handle('frame', along(r, e[0], long), 'Turn the frame', r);
  }

  /** The line, thicker where it has been passed, and what belongs to it */
  #line() {
    const { model, scene: { path }, theme } = this, { path: line, here } = model, p = line.samples;
    for (const ray of model.fan) this.lines.add(ray, theme.lineFaint, 1.4);
    for (const ring of model.rings) this.lines.add(ring, theme.lineFaint, 1);
    if (line.length > 0) {
      const passed = p.filter((q) => q.s < here.s).map((q) => q.r), rest = p.filter((q) => q.s > here.s).map((q) => q.r);
      this.lines.add([...passed, here.r], theme.line, 3.4);
      this.lines.add([here.r, ...rest], theme.lineRest, 2.2);
    }
    if (path.kind === 'circle') this.ball(model.surface.place(...model.q), 0.045, theme.point);
    const extra = path.kind === 'triangle' ? path.corners : path.kind === 'shortest' ? path.target : [];
    for (let k = 0; k < extra.length; k += 2) {
      const r = model.surface.place(...model.surface.clamp([extra[k], extra[k + 1]]));
      this.ball(r, 0.055, theme.point);
      this.handle(path.kind === 'triangle' ? `corner${k / 2}` : 'target', r, path.kind === 'triangle' ? 'Move this corner' : 'Move the second point');
    }
  }

  #tangentPlane(p) {
    const { scene: { point, frame, transport } } = this;
    if (transport.rolled) return;                           // that plane is larger and has the line on it
    const w = 1.15 * this.unit, skew = point.basis && !frame.show, a = p.e1, b = skew ? unit(p.rv) : p.e2;
    this.#plane(p.r, scale(a, w), scale(b, w), this.theme.plane);
  }

  /** The surface near the point up to the second order */
  #paraboloid(p) {
    const w = 1.3 * this.unit, height = (x, y) => -(p.k1 * x * x + p.k2 * y * y) / 2;
    this.glass.patch((i, j) => {
      const x = w * i, y = w * j, r = along(onPlane(p.r, p.d1, p.d2, x, y), p.n, height(x, y));
      return [r, unit(add(p.n, mix(p.d1, p.k1 * x, p.d2, p.k2 * y)))];
    }, fade(this.theme.carried, 0.45));
    for (const f of [-1, -0.5, 0, 0.5, 1]) for (const turned of [false, true]) {
      const line = Array.from({ length: 25 }, (_, k) => { const [x, y] = turned ? [w * f, w * (k / 12 - 1)] : [w * (k / 12 - 1), w * f];  return along(onPlane(p.r, p.d1, p.d2, x, y), p.n, height(x, y)); });
      this.lines.add(line, fade(this.theme.carried, 0.6), 1, { hidden: false });
    }
  }

  /** Circles that touch the surface in a normal plane and are bent like it */
  #circles(p) {
    const { model, scene: { point }, theme } = this;
    if (point.circles === 'none') return;
    const list = point.circles === 'principal' ? [[p.d1, ['k', '1']], [p.d2, ['k', '2']]] : [[model.path.length > 0 ? model.here.T : model.T, ['κ', 'n']]];
    for (const [t, name] of list) {
      const c = model.circle(t), long = 0.9 * model.size;
      if (!c) this.lines.add([along(p.r, t, -long), along(p.r, t, long)], theme.principal, 1.8);          // hardly bent: a straight line
      else {
        const shown = min(2 * Math.PI, (2 * long) / c.radius), line = arc(c.middle, c.radius, c.towards, t, shown / 2), back = arc(c.middle, c.radius, c.towards, scale(t, -1), shown / 2);
        this.lines.add([...back.reverse(), ...line], theme.principal, 1.8);
        if (c.radius < 1.5 * model.size) {
          this.lines.add([p.r, c.middle], fade(theme.principal, 0.6), 1.1);
          this.ball(c.middle, 0.03, theme.principal);
        }
        if (point.circles === 'direction' || !point.principal) this.word(c.radius < model.size ? along(c.middle, c.towards, -1.12 * c.radius) : along(line.at(-1), t, 0.1 * this.unit), name);
      }
    }
  }

  /** The vector that is carried along, its trace, and one that stays parallel in space */
  #carried(here, line) {
    const { model, scene, theme } = this, { transport } = scene, long = 0.95 * this.unit, first = line.samples[0], start = model.vector(scene, first), now = model.vector(scene);
    const trace = model.places(scene, transport.copies);
    for (const p of trace) this.solid.arrow(p.r, scale(model.vector(scene, p), 0.8 * long), 0.75 * this.thick, theme.carriedPale, 10);
    if (transport.space) for (const p of [...trace, here]) this.solid.arrow(p.r, scale(start, 0.8 * long), 0.6 * this.thick, theme.space, 10);
    const done = line.closed && scene.path.position > 0.9995;
    if (done && line.holonomy !== null) {                    // the angle between the first vector and the last one
      const angle = line.holonomy, r = 0.55 * long;
      this.solid.arrow(first.r, scale(start, long), this.thick, theme.carriedPale);
      if (abs(angle) > 0.02) {
        const points = Array.from({ length: 41 }, (_, k) => along(first.r, turn(start, first.n, (k / 40) * angle), r));
        this.lines.add(points, theme.carried, 2.6);
        this.word(along(first.r, turn(start, first.n, angle / 2), r + 0.24 * this.unit), [`${(angle / RAD).toFixed(1).replace('-', '−')}°`], { upright: true });
      }
    }
    this.#arrow(here.r, scale(now, long), theme.carried, ['V']);
    this.handle('vector', along(here.r, now, long), 'Turn the vector', here.r);
  }

  /** The line rolled out on the tangent plane at the present place, with the vectors on it */
  #rolled(here, line) {
    const { model, scene, theme } = this, x = here.P, y = cross(here.n, here.P), lift = 0.004 * model.size, at = (p) => along(onPlane(here.r, x, y, p.flat[0] - here.flat[0], p.flat[1] - here.flat[1]), here.n, lift);
    const points = line.samples.map(at), all = [...line.samples.map((p) => p.flat), here.flat], room = 0.5 * this.unit;
    const [x0, x1, y0, y1] = [0, 0, 1, 1].map((i, k) => (k % 2 ? max : min)(...all.map((f) => f[i] - here.flat[i])) + (k % 2 ? room : -room));
    const longer = max(x1 - x0, y1 - y0), steps = 4;
    this.#plane(onPlane(here.r, x, y, (x0 + x1) / 2, (y0 + y1) / 2), scale(x, max(0.25 * longer, (x1 - x0) / 2)), scale(y, max(0.25 * longer, (y1 - y0) / 2)), theme.plane, 0.22, steps);
    const passed = line.samples.filter((p) => p.s < here.s).length;
    this.lines.add([...points.slice(0, passed), at(here)], theme.carried, 2.6, { hidden: true });
    this.lines.add([at(here), ...points.slice(passed)], fade(theme.carried, 0.55), 1.8, { hidden: true });
    if (scene.transport.vector) for (const p of model.places(scene, scene.transport.copies)) this.solid.arrow(at(p), scale(model.vector(scene), 0.6 * this.unit), 0.55 * this.thick, theme.carriedPale, 8);
  }

  // ----------------------------------------------------------- on a curve

  #curve() {
    const { model, scene, theme } = this, { curve, here } = model, { curve: c } = scene, both = c.frenet && c.parallel;
    this.ball(here.r, 0.06 * c.thickness + 0.03, theme.moving);
    this.handle('here', here.r, 'Move along the curve');
    for (const [kind, colour, pale, names, on] of [['frenet', theme.basis, theme.basisPale, [['T'], ['N'], ['B']], c.frenet], ['parallel', theme.frame, theme.framePale, [['T'], ['e', '1'], ['e', '2']], c.parallel]]) {
      if (c.ribbon === kind) this.#ribbon(kind, colour);
      if (!on) continue;
      const f = model.curveFrame(scene, kind);
      for (const p of model.places(scene, c.copies)) {
        const g = model.curveFrame(scene, kind, p);
        if (g) g.slice(1).forEach((x) => this.solid.arrow(p.r, scale(x, 0.45 * this.unit), 0.55 * this.thick, pale, 8));
      }
      if (f) f.forEach((x, i) => { if (i || kind === 'frenet' || !both || !here.B) this.#arrow(here.r, scale(x, this.unit), i || !both ? colour : theme.normal, names[i]); });
      if (f && kind === 'parallel') this.handle('frame', along(here.r, f[1], this.unit), 'Turn the parallel frame');
    }
    const f = Curve.frenet(here);
    if (c.circle && f && here.kappa * model.size > 0.05) {
      const radius = 1 / here.kappa, middle = along(here.r, f[1], radius), shown = min(2 * Math.PI, (3 * model.size) / radius) / 2;
      this.lines.add([...arc(middle, radius, scale(f[1], -1), scale(f[0], -1), shown).reverse(), ...arc(middle, radius, scale(f[1], -1), f[0], shown)], theme.carried, 2);
      if (radius < 2 * model.size) {
        this.lines.add([here.r, middle], fade(theme.carried, 0.6), 1.1);
        this.ball(middle, 0.035, theme.carried);
      }
    }
    if (c.plane !== 'none' && f) {
      const [a, b] = { osculating: [0, 1], normal: [1, 2], rectifying: [0, 2] }[c.plane], w = 1.2 * this.unit;
      this.#plane(here.r, scale(f[a], w), scale(f[b], w), theme.plane);
    }
    if (c.axis && f) this.#arrow(here.r, scale(add(scale(f[0], here.tau), scale(f[2], here.kappa)), 0.45 * this.unit * model.size * 0.6), theme.principal, ['Ω']);
  }

  /** A band from the curve to the tips of one direction of a frame */
  #ribbon(kind, colour) {
    const { model, scene } = this, { samples } = model.curve, wide = 0.45 * this.unit, every = 4;
    let one = [], other = [], last = null;
    const done = () => {
      if (one.length > 1) {
        this.glass.band(one, other, fade(colour, 0.55));
        this.lines.add(other, fade(colour, 0.85), 1.5, { hidden: false });
      }
      one = [];
      other = [];
    };
    for (let k = 0; k < samples.length; k += every) {
      const f = model.curveFrame(scene, kind, samples[k]);
      if (!f || (last && dot(last, f[1]) < 0)) done();         // the normal N can jump
      if (f) {
        one.push(samples[k].r);
        other.push(along(samples[k].r, f[1], wide));
      }
      last = f?.[1] ?? null;
    }
    done();
  }
}

/** The length of a line given as [x, y, z, x, y, z, ...] */
function lengthOf(list) {
  let sum = 0;
  for (let k = 3; k < list.length; k += 3) sum += Math.hypot(list[k] - list[k - 3], list[k + 1] - list[k - 2], list[k + 2] - list[k - 1]);
  return sum;
}

/** Lines with constant u or v, so that the squares between them are about as wide as they are high */
export function netLines(model, scene, colour, edge) {
  const { surface } = model, out = new Strokes(), triples = (l) => Array.from({ length: l.length / 3 }, (_, k) => l.slice(3 * k, 3 * k + 3));
  const lengths = [0, 1].map((i) => max(...[0.25, 0.5, 0.75].map((f) => lengthOf(surface.line(1 - i, surface.low[1 - i] + f * surface.span[1 - i], 40)))));
  for (const i of [0, 1]) {
    const n = max(2, Math.round((scene.view.lines * lengths[i]) / max(...lengths))), closed = surface.wraps(i);
    for (let k = 0; k <= n - (closed ? 1 : 0); k++) {
      const end = !closed && (k === 0 || k === n), rim = end && surface.edges[i][k ? 1 : 0] === 'open';
      if (rim || (scene.view.net && !(end && surface.edges[i][k ? 1 : 0] !== 'open'))) out.add(triples(surface.line(i, surface.low[i] + (k / n) * surface.span[i], 160)), rim ? edge : colour, rim ? 1.6 : 1, { hidden: false });
    }
  }
  return out;
}

/** Short lines all over the surface that show the principal directions, the asymptotic ones, or those of the coordinates */
export function fieldLines(model, scene, theme) {
  const { surface } = model, { field } = scene.view, out = new Strokes();
  if (field === 'none') return out;
  const middle = [0, 1].map((i) => lengthOf(surface.line(1 - i, (surface.low[1 - i] + surface.high[1 - i]) / 2, 40)));
  const gap = max(...middle) / (1.2 * scene.view.lines), rows = max(3, Math.round(middle[0] / gap));
  for (let i = 0; i < rows; i++) {
    const u = surface.low[0] + ((i + 0.5) / rows) * surface.span[0], n = max(1, Math.round(lengthOf(surface.line(0, u, 60)) / gap));
    for (let j = 0; j < n; j++) {
      const p = surface.at(u, surface.low[1] + ((j + 0.5 + 0.5 * (i % 2)) / n) * surface.span[1]), half = 0.36 * gap;
      const draw = (t, colour) => {                          // the tangent, bent down to the surface
        const { normal } = Surface.along(p, t);
        out.add([-1, -0.5, 0, 0.5, 1].map((f) => along(along(p.r, t, f * half), p.n, (-normal * (f * half) ** 2) / 2)), colour, 1.7, { hidden: false });
      };
      if (field === 'coordinates') { draw(unit(p.ru), theme.basis);  draw(unit(p.rv), theme.basis); }
      else if (field === 'principal' && !p.umbilic) { draw(p.d1, theme.carried);  draw(p.d2, theme.basis); }
      else if (field === 'asymptotic' && p.K < -1e-6 / model.size ** 2) {
        const angle = atan(sqrt(-p.k1 / p.k2));
        for (const s of [-1, 1]) draw(mix(p.d1, cos(angle), p.d2, s * sin(angle)), theme.principal);
      }
    }
  }
  return out;
}


