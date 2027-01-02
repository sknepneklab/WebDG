// From a scene to the things that are shown: the surface or curve, the line on it, and the place that moves along.
//
// make() is needed when the shape changes, trace() when the point or the line changes, and go() when only the place on
// the line changes. Each one calls the next.

import { Lift, turnTime } from './math/bundle.js';
import { Curve } from './math/curve.js';
import { algebraOf, leftOver, loop } from './math/moves.js';
import { FIELDS, angleOf, circle, connect, coordinateLine, direction, geodesic, join, march, reach, stepFor, through, triangle } from './math/paths.js';
import { Turning, after, angleOfTurn, inverse, motionOf } from './math/rotation.js';
import { Surface } from './math/surface.js';
import { Path } from './math/transport.js';
import { cross, dot, scale, turn } from './math/vec.js';
import { LINES, definitionOf, isCurve, isSplit } from './scene.js';

const RAD = Math.PI / 180;
const SQUARES = 150;                                       // of the surface in the picture, along each coordinate
export const pairs = (list) => Array.from({ length: list.length / 2 }, (_, k) => [list[2 * k], list[2 * k + 1]]);

export class Model {
  constructor() {
    this.surface = this.curve = this.path = this.here = this.mesh = this.lift = this.turning = this.other = null;
    this.problem = '';
    this.number = 0;                                       // goes up with every new shape
  }

  get size() { return (this.curve ?? this.surface).size; }
  get middle() { return (this.curve ?? this.surface).middle; }
  get length() { return (this.curve ?? this.path).length; }
  /** How long the motion takes, as a length. A frame that turns on the spot needs time as well. */
  get time() { return this.turning?.time ?? this.lift?.time ?? this.length; }

  /** Make the surface or the curve. If the formulas are wrong this throws, and everything stays as it was. */
  make(scene) {
    const definition = definitionOf(scene);
    if (isCurve(scene)) {
      this.curve = new Curve(definition);
      this.surface = this.mesh = this.path = this.lift = this.turning = null;
    } else {
      const surface = new Surface({ ...definition, flip: scene.system.flip }), mesh = surface.mesh(SQUARES, SQUARES);
      if (!mesh.positions.every(Number.isFinite)) throw new Error('The surface is not finite everywhere in this range.');
      this.surface = surface;
      this.mesh = mesh;
      this.curve = null;
    }
    this.number++;
    this.sides = null;
    this.trace(scene);
  }

  /** The line that starts at the point. quick: use what was found last time as a guess, while something is dragged */
  trace(scene, quick = false) {
    this.problem = '';
    if (this.curve) return this.go(scene);
    const { surface } = this, { point, path } = scene, q = surface.clamp([point.u, point.v]), T = direction(surface, q, point.angle * RAD);
    this.q = q;
    this.T = T;
    this.fan = [];
    this.rings = [];
    this.turning = this.other = null;
    let line = null;
    const known = this.line;
    try { line = this.#line(scene, q, T, quick); } catch (error) { this.problem = error.message; }
    if (!line?.samples.length) line = { samples: march(surface, q, T, { length: 1e-9, step: 1 }).samples.slice(0, 1), stopped: null };
    this.path = new Path(surface, line.samples, { kind: path.kind, stopped: line.stopped });
    this.line = line;
    if (path.kind === 'geodesic' && path.fan > 0) this.#spread(scene, q);
    if (known && !line.sides) this.sides = null;
    return this.go(scene);
  }

  #line(scene, q, T, quick) {
    const { surface } = this, { path } = scene, { length, kind } = path, step = stepFor(surface, length);
    const follow = (field, none) => {
      const line = march(surface, q, T, { length, step, field });
      if (!line.samples.length) throw new Error(none);
      return line;
    };
    const fits = (line, why) => { if (!line) throw new Error(why);  return line; };
    switch (kind) {
      case 'geodesic': return geodesic(surface, q, T, length);
      case 'course': return follow(FIELDS.course(surface, scene.point.angle * RAD));
      case 'section': return follow(FIELDS.section(surface, cross(surface.normal(...q), T)), 'There is no such cut here.');
      case 'curvature1': case 'curvature2': return follow(FIELDS.principal(surface, kind === 'curvature1' ? 1 : 2), 'All directions are bent by the same amount here, so there is no line of curvature.');
      case 'asymptotic': return follow(FIELDS.asymptotic(surface), 'The Gaussian curvature is not negative here, so there is no asymptotic line.');
      case 'u': case 'v': {
        const i = kind === 'u' ? 0 : 1, sign = dot(surface.jet(...surface.safe(q))[1 + i], T) < 0 ? -1 : 1, delta = reach(surface, q, i, sign);
        if (Math.abs(delta) < 1e-6 * surface.span[i]) throw new Error('The point is at the edge. Turn the direction round, or move the point.');
        return { samples: coordinateLine(surface, q, i, delta), stopped: surface.wraps(i) ? null : 'edge' };
      }
      case 'circle': {
        const line = fits(circle(surface, q, path.radius), 'This circle does not fit on the surface. Make it smaller, or move the point.');
        this.rings = path.rings ? [0.25, 0.5, 0.75].map((f) => [...line.rays, line.rays[0]].map((ray) => ray[Math.round(f * (ray.length - 1))].r)) : [];
        this.fan = path.rings ? line.rays.filter((_, k) => k % 10 === 0).map((ray) => ray.map((p) => p.r)) : [];
        return line;
      }
      case 'box': {
        const d = [path.width_u, path.width_v].map((f, i) => f * surface.span[i]), at = surface.safe(q, 1e-3);
        for (const i of [0, 1]) if (!surface.wraps(i) && at[i] + d[i] > surface.high[i]) d[i] = -d[i];
        if ([0, 1].some((i) => !surface.wraps(i) && at[i] + d[i] < surface.low[i])) throw new Error('These four pieces do not fit on the surface.');
        const [u, v] = at, [du, dv] = d, around = [[[u, v], 0, du], [[u + du, v], 1, dv], [[u + du, v + dv], 0, -du], [[u, v + dv], 1, -dv]];
        const back = [[[u, v], 1, dv], [[u, v + dv], 0, du], [[u + du, v + dv], 1, -dv], [[u + du, v], 0, -du]];
        return { samples: join((du * dv * surface.sign > 0 ? around : back).map((piece) => coordinateLine(surface, ...piece))) };          // counterclockwise
      }
      case 'triangle': {
        const line = triangle(surface, [q, ...pairs(path.corners).map((p) => surface.clamp(p))], (quick && this.sides) || []);
        this.sides = line?.sides ?? null;
        return fits(line, 'There is no triangle of geodesics with these corners inside this piece of the surface.');
      }
      case 'shortest': {
        const found = fits(connect(surface, q, surface.clamp(pairs(path.target)[0] ?? q), quick && this.sides ? this.sides[0] : null), 'There is no geodesic between these points inside this piece of the surface.');
        this.sides = [found];
        return { ...geodesic(surface, q, direction(surface, q, found.angle), found.length), sides: this.sides };
      }
      case 'bracket': return fits(loop(surface, q, T, path.moves, path.side, path.swing * RAD), 'These moves do not fit on the surface. Make them shorter, or move the point.');
      case 'rotation': {
        if (scene.system.surface !== 'sphere') throw new Error('Only a sphere looks the same after every turn. Choose it on the tab above.');
        const n = surface.normal(...q);
        const first = [T, cross(n, T), n];
        this.turning = new Turning(surface, q, first, motionOf(scene.rotation));
        if (scene.rotation.kind === 'two') this.other = new Turning(surface, q, first, motionOf(scene.rotation, true));
        return { samples: this.turning.samples, stopped: null };
      }
      case 'drawn': return { samples: fits(through(surface, pairs(path.drawn), path.closed), 'Take the pencil at the right of the picture and draw a line on the surface.') };
      default: return null;
    }
  }

  /** Neighbours of a geodesic, and the lines through points at equal distances */
  #spread(scene, q) {
    const { surface } = this, { fan, spread, length, rings } = scene.path, n = fan + (spread < 360 ? 1 : 0), step = Math.max(surface.size / 50, length / 600);
    const rays = Array.from({ length: n }, (_, k) => geodesicFrom(surface, q, (scene.point.angle + spread * (k / fan - 0.5)) * RAD, length, step));
    this.fan = rays.map((ray) => ray.map((p) => p.r));
    if (!rings) return;
    const every = Math.max(1, Math.round(rays[0].length / 9)), most = Math.max(...rays.map((ray) => ray.length)), fine = Math.max(72, 2 * fan);
    const all = Array.from({ length: fine + 1 }, (_, k) => geodesicFrom(surface, q, (scene.point.angle + spread * (k / fine - 0.5)) * RAD, length, step));
    for (let k = every; k < most; k += every) {
      let part = [];
      for (const ray of [...all, []]) {
        if (ray.length > k) part.push(ray[k].r);
        else {
          if (part.length > 1) this.rings.push(part);
          part = [];
        }
      }
    }
  }

  /** The place on the line where everything is shown */
  go(scene) {
    if (this.curve) {
      this.here = this.curve.at(scene.path.position * this.curve.length);
      return;
    }
    this.#raise(scene);
    this.state = (this.turning ?? this.lift)?.at(scene.path.position);
    this.here = this.path.at(this.state?.s ?? scene.path.position * this.path.length);
    this.local = this.path.local(this.here);
    this.base = this.path.local(this.path.samples[0]);
  }

  /** The path of the frame in the bundle of frames, if that is to be shown or if the line comes from moves of the frame */
  #raise(scene) {
    const given = this.line.turned, { turn, steps } = scene.frame, kind = given ? 'given' : scene.frame.kind;
    if (!(given || isSplit(scene)) || !(this.path.length > 0)) return (this.lift = null);
    const key = [kind, kind === 'turning' && turn, steps].join();
    if (this.lift?.path !== this.path || this.lift.key !== key) this.lift = Object.assign(new Lift(this.path, kind, { whole: turn * RAD, steps: given ? 0 : steps, given }), { key });
  }

  /** The position, from 0 to 1, at which a place on the line is reached */
  positionOf(s) { return (this.turning ?? this.lift)?.positionOf(s) ?? s / this.length; }

  /** Is the direction at the point something to choose? */
  static aims(scene) { return !isCurve(scene) && !!LINES[scene.path.kind].aims; }

  /** The vector that is carried along, at a place on the line */
  vector(scene, p = this.here) { return Path.carried(p, scene.transport.angle * RAD); }

  frame(scene, p = this.here) {
    const { kind, angle, turn } = scene.frame;
    if (this.turning) return this.turning.frame((p === this.here ? this.state : p).g ?? [1, 0, 0, 0], angle * RAD);
    return this.lift ? this.lift.frame(p, this.#offset(scene), p === this.here ? this.state.angle : undefined) : this.path.frame(p, kind, angle * RAD, turn * RAD);
  }

  /** The frame from the start, only carried along: the horizontal part of its motion */
  carriedFrame(scene, p = this.here) { return this.lift.frame(p, this.#offset(scene), 0); }
  /** The angle that turns the whole motion. A loop of moves has the direction at the point for that. */
  #offset(scene) { return this.line.turned ? 0 : scene.frame.angle * RAD; }

  // ------------------------------------------------- moves and rotations

  /** What a loop of moves leaves over: [along e1, along e2, turned by], or null. each: divided by the size of the two moves */
  left({ path: { moves, side, swing } }, each = false) {
    if (!this.line?.legs) return null;
    const size = each ? side * (moves === 'h1h2' ? side : swing * RAD) : 1;
    return leftOver(this.line).map((x) => x / size);
  }

  /** The moves of a loop that are complete */
  passedLegs({ path }) {
    let time = 0;
    return (this.line.legs ?? []).filter(({ move }) => (time += move === 'V' ? turnTime(this.surface, path.swing * RAD) : path.side) <= path.position * this.time * (1 + 1e-9));
  }

  /** The Lie algebra that the moves of a frame make up on this surface, or null */
  get algebra() {
    const { mesh } = this;
    if (mesh.algebra === undefined) {
      let low = Infinity, high = -Infinity;
      for (const K of mesh.values.gauss) if (Number.isFinite(K)) [low, high] = [Math.min(low, K), Math.max(high, K)];
      mesh.algebra = algebraOf(low, high, this.size);
    }
    return mesh.algebra;
  }

  /** The angle in radians between what two turns do in one order and in the other */
  get difference() { return this.other ? angleOfTurn(after(this.turning.motion.at(1).g, inverse(this.other.motion.at(1).g))) : NaN; }

  /** A frame of the curve in space: Frenet and Serret, or parallel */
  curveFrame(scene, kind, p = this.here) { return kind === 'frenet' ? Curve.frenet(p) : Curve.parallel(p, scene.curve.angle * RAD); }

  /** Places at equal distances along the part of the line that has been passed, without its end */
  places(scene, copies) {
    const line = this.curve ?? this.path, end = this.here.s, every = line.length / Math.max(1, copies);
    if (!copies || !(line.length > 0 || this.turning)) return [];
    if (this.turning) return Array.from({ length: copies }, (_, k) => k / copies).filter((x) => x < scene.path.position - 1e-6).map((x) => { const { s, g } = this.turning.at(x);  return { ...line.at(s), g }; });      // at equal angles
    return Array.from({ length: Math.floor(end / every + 1e-6) + 1 }, (_, k) => k * every).filter((s) => s < end - 1e-6 * line.length).map((s) => line.at(s));
  }

  /** The angle in degrees between a tangent vector at the point and r_u */
  angle(T) { return angleOf(this.surface, this.q, T) / RAD; }

  /** The coordinates of a place at some distance from the point, in a direction in degrees from the one that is chosen */
  around(angle, far) {
    const { samples } = march(this.surface, this.q, turn(this.T, this.surface.normal(...this.q), angle * RAD), { length: far, step: this.surface.size / 60 });
    return samples[Math.floor(0.95 * (samples.length - 1))].q.map((x) => +x.toFixed(5));
  }

  /** How far the vector is turned when a closed line is complete: { angle, curvature, ... } in radians, or null. Moves and turns are not about that. */
  get closing() {
    const { path } = this;
    if (!path?.closed || this.turning || this.line.legs) return null;
    return { angle: path.holonomy, reversed: path.reversed, inside: path.inside, turning: path.turning };
  }

  /** The curvature vector of a circle that touches the surface in the direction t: { middle, radius } or null */
  circle(t) {
    const { r, n } = this.local, { normal } = Surface.along(this.local, t);
    if (Math.abs(normal) * this.size < 0.02) return null;
    return { middle: r.map((x, k) => x - n[k] / normal), radius: 1 / Math.abs(normal), towards: scale(n, normal > 0 ? 1 : -1), t, normal };
  }
}

const geodesicFrom = (surface, q, angle, length, step) => march(surface, q, direction(surface, q, angle), { length, step }).samples;
