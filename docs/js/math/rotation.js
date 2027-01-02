// Rotations of a sphere: the group SO(3) and its Lie algebra so(3).
//
// A rotation is kept as a quaternion [w, x, y, z]. An element of the algebra is a vector: the axis, with the rate of turning as
// its length. The exponential map turns around it at this rate. On the unit sphere a frame e1, e2, n is a rotation as well,
// because the three are the columns of a rotation matrix.
//
// The group can be drawn as a ball with the radius π. The direction of a point is the axis and its distance from the middle the
// angle. Turning by π around an axis or around the opposite one is the same, so opposite points of the surface are one.

import { beside, cross, dot, norm, scale, unit } from './vec.js';

const { PI, abs, acos, atan2, cos, hypot, max, min, sin } = Math;

/** The rotation around a unit vector: the exponential of angle times axis */
export const spin = (axis, angle) => [cos(angle / 2), ...scale(axis, sin(angle / 2))];
/** First b, then a */
export const after = ([a, b, c, d], [w, x, y, z]) => [a * w - b * x - c * y - d * z, a * x + b * w + c * z - d * y, a * y - b * z + c * w + d * x, a * z + b * y - c * x + d * w];
export const inverse = ([w, x, y, z]) => [w, -x, -y, -z];
export function apply([w, x, y, z], v) {
  const u = [x, y, z], t = scale(cross(u, v), 2), c = cross(u, t);
  return [0, 1, 2].map((i) => v[i] + w * t[i] + c[i]);
}
/** The place of a rotation in the ball: its axis times its angle, which is between 0 and π */
export function inBall(g) {
  const [w, ...v] = g[0] < -1e-12 ? g.map((x) => -x) : g, l = norm(v);
  return l < 1e-12 ? [0, 0, 0] : scale(v, (2 * atan2(l, w)) / l);
}
export const angleOfTurn = (g) => norm(inBall(g));
export const axisAt = (theta, phi) => [sin(theta) * cos(phi), sin(theta) * sin(phi), cos(theta)];

/** A motion in the group from "no rotation" on. at(t), with t from 0 to 1, gives the rotation g and the axis times the rate, per t, in space. */
class Motion {
  /** parts: [[axis, angle, number of the axis], ...], one after the other */
  constructor(parts) {
    const all = parts.reduce((sum, [, angle]) => sum + abs(angle), 0) || 1;
    let begin = 0, done = [1, 0, 0, 0];
    this.parts = parts.map(([axis, angle, which]) => {
      const part = { axis, angle, which, begin, share: abs(angle) / all, done };
      begin += part.share;
      done = after(spin(axis, angle), done);
      return part;
    }).filter((part) => part.share > 0);
    this.corners = this.parts.slice(1).map((part) => part.begin);
    this.turning = all;
  }

  at(t, before = false) {
    const part = this.parts.findLast((x) => (before ? x.begin < t - 1e-12 : x.begin <= t + 1e-12)) ?? this.parts[0];
    if (!part) return { g: [1, 0, 0, 0], rate: [0, 0, 0], part: null };
    return { g: after(spin(part.axis, part.angle * min(1, max(0, (t - part.begin) / part.share))), part.done), rate: scale(part.axis, part.angle / part.share), part };
  }
}

/** Two full turns at the same time, the second one around an axis that can be turned over. pull = 0: both around the same axis, which
 *  makes 720°. pull = 1: around opposite axes, and nothing moves. In between, the path is closed all the time. */
class TwoTurns {
  constructor(axis, pull) {
    const aside = beside(axis);
    this.axes = [axis, apply(spin(aside, pull * PI), axis)];
    this.corners = [];
    this.turning = 4 * PI;
  }

  at(t) {
    const [a, b] = this.axes, first = spin(a, 2 * PI * t), moved = apply(first, b);
    return { g: after(first, spin(b, 2 * PI * t)), rate: [0, 1, 2].map((i) => 2 * PI * (a[i] + moved[i])), part: null };
  }
}

const RAD = PI / 180;
/** The axes in the settings of a scene */
export const axesOf = ({ kind, theta, phi, theta2, phi2 }) => [axisAt(theta * RAD, phi * RAD), ...(kind === 'two' ? [axisAt(theta2 * RAD, phi2 * RAD)] : [])];
/** The motion that they describe. swapped: in the other order */
export function motionOf(rotation, swapped = false) {
  const { kind, angle, angle2, pull } = rotation, [a, b] = axesOf(rotation);
  if (kind === 'loop') return new TwoTurns(a, pull);
  const parts = [[a, angle * RAD, 0]];
  if (kind === 'two') parts.push([b, angle2 * RAD, 1]);
  return new Motion(kind === 'two' && (rotation.order === 'ba') !== swapped ? parts.reverse() : parts);
}

/** What a motion does to a frame on a sphere around the origin */
export class Turning {
  /** first: the frame at the start as [e1, e2, n]; q: the point */
  constructor(surface, q, first, motion) {
    Object.assign(this, { first, motion });
    const r0 = surface.place(...q), R = norm(r0), side = dot(first[2], r0) < 0 ? -1 : 1, steps = max(48, Math.ceil(motion.turning / 0.03)), samples = [];
    this.times = [];
    let s = 0, speed = null, T = first[0];
    const add = (t, before) => {
      const { g, rate } = motion.at(t, before), r = apply(g, r0), way = cross(rate, r), now = norm(way);
      if (samples.length) s += ((t - this.times.at(-1)) * (speed + now)) / 2;
      speed = now;
      if (now > 1e-6 * R * motion.turning) T = scale(way, 1 / now);
      samples.push({ q: [acos(max(-1, min(1, r[2] / R))), (atan2(r[1], r[0]) + 2 * PI) % (2 * PI)], r, n: scale(r, side / R), T, s });
      this.times.push(t);
    };
    const times = [...new Set([...Array.from({ length: steps + 1 }, (_, k) => k / steps), ...motion.corners])].sort((a, b) => a - b);
    for (const t of times) {
      if (motion.corners.includes(t)) add(t, true);
      add(t);
    }
    this.still = s < 1e-4 * R;                               // the point is on the axis, and the frame turns in its fibre
    this.samples = this.still ? [{ ...samples[0], T: first[0], s: 0 }] : samples;
    this.ways = samples.map((p) => (this.still ? 0 : p.s));
    this.time = 0.55 * surface.size * motion.turning;         // as a length, see Model.time
  }

  #between(from, to, x) {
    let a = 0, b = from.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (from[m] <= x) a = m;
      else b = m;
    }
    const h = from[b] - from[a];
    return to[a] + (h > 0 ? min(1, max(0, (x - from[a]) / h)) : 1) * (to[b] - to[a]);
  }

  at(position) { return { ...this.motion.at(position), s: this.#between(this.times, this.ways, position), position }; }
  positionOf(s) { return this.#between(this.ways, this.times, s); }
  /** The frame after a rotation. angle: turns it around its normal before that */
  frame(g, angle = 0) {
    const [e1, e2, n] = this.first, c = cos(angle), d = sin(angle);
    return [e1.map((x, i) => c * x + d * e2[i]), e2.map((x, i) => c * x - d * e1[i]), n].map((e) => apply(g, e));
  }
}

/** A motion as lines in the ball with the radius 1. Where it goes through the surface, it goes on at the opposite point.
 *  Returns { points: [{ at: [x, y, z], t, part, jump }], crossings }; jump: no line from the point before */
export function pathInBall(motion, steps = 360) {
  const points = [], times = [...new Set([...Array.from({ length: steps + 1 }, (_, k) => k / steps), ...motion.corners])].sort((a, b) => a - b);
  let crossings = 0;
  for (const t of times) {
    const { g, part } = motion.at(t, t > 0), at = scale(inBall(g), 1 / PI), last = points.at(-1), which = part?.which ?? 0;
    if (last && hypot(...at.map((x, i) => x - last.at[i])) > 1) {
      crossings++;
      points.push({ at: unit(last.at), t, part: which, jump: false }, { at: unit(at), t, part: which, jump: true });
    }
    points.push({ at, t, part: which, jump: false });
  }
  return { points, crossings };
}
