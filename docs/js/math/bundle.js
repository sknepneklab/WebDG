// The bundle of frames over a line on a surface.
//
// All zweibeins at one point make up a circle: any of them is one fixed frame, turned by some angle. This circle is the fibre
// over the point. A frame that moves along the line is a path in the bundle of all fibres, and its velocity has two parts.
// The vertical one stays in the fibre: the frame turns, and the point does not move. The horizontal one goes from fibre to
// fibre by parallel transport. None of this is about directions in the space around the surface.
//
// So one angle in every fibre is enough to describe the path. Here it is measured from the first tangent of the line, carried
// along (P in transport.js). Then the angle is constant for a horizontal motion, and the connection form ω is its derivative.

import { angleBetween, cross, nearest, turn } from './vec.js';

const { PI, abs } = Math;
const EASY = (f) => f * f * (3 - 2 * f);

/** How long a turn on the spot takes, as a length */
export const turnTime = (surface, angle) => 0.4 * surface.size * abs(angle);

export class Lift {
  /** path: a Path; kind: see FRAMES, but not frenet, which is not tangent to the surface; whole: how far a frame of the kind
   *  'turning' turns along the line; given: for the kind 'given', how far the frame has turned at every sample; steps: go
   *  horizontally and vertically in turn, this many times. 0: both at once */
  constructor(path, kind, { whole = 0, steps = 0, given = [] } = {}) {
    const { samples: p } = path;
    this.path = path;
    const angles = { given: () => given, parallel: () => p.map(() => 0), darboux: () => p.map((q) => q.heading), turning: () => p.map((q) => (whole * q.s) / path.length), coordinate: () => this.section, principal: () => this.#follow((at) => at.d1, PI) }[kind]();
    this.start = angles[0];
    this.angles = angles.map((a) => a - this.start);
    // At the end of a closed line with corners, the tangent has one more corner to turn.
    const last = kind === 'darboux' && path.closed && !path.reversed ? angleBetween(p.at(-1).T, p[0].T, p[0].n) : 0;
    this.total = this.angles.at(-1) + (abs(last) > 1e-3 ? last : 0);
    this.#plan(steps);
  }

  /** The angle of some direction in the tangent plane at every sample, without jumps. period: π if the direction has no sign */
  #follow(direction, period = 2 * PI) {
    let last = 0;
    return this.path.samples.map((p, k) => {
      const angle = angleBetween(p.P, direction(this.path.local(p)), p.n);
      return (last = k ? nearest(angle, last, period) : angle);
    });
  }

  /** The angle of the frame from the coordinates. This is a section of the bundle: it chooses one frame in every fibre. */
  get section() { return (this.known ??= this.#follow((at) => at.e1)); }

  /** Pieces of the motion: { part, s: [from, to], angle: [from, to], first and last sample, begin and cost: when, and for how long } */
  #plan(steps) {
    const { path: { samples: p, length, surface }, angles } = this, pieces = [], add = (part, s, angle, range) => {
      if (part === 'vertical' && abs(angle[1] - angle[0]) < 1e-6) return;
      const begin = pieces.length ? pieces.at(-1).begin + pieces.at(-1).cost : 0;
      pieces.push({ part, s, angle, range, begin, cost: part === 'vertical' ? turnTime(surface, angle[1] - angle[0]) : s[1] - s[0] });
    };
    if (steps) {
      for (let k = 0; k < steps; k++) {
        const s = [(k * length) / steps, ((k + 1) * length) / steps], from = k ? this.turned(s[0]) : 0, to = k === steps - 1 ? this.total : this.turned(s[1]);
        add('horizontal', s, [from, from]);
        add('vertical', [s[1], s[1]], [from, to]);
      }
    } else {
      let first = 0;
      for (let k = 1; k <= p.length; k++) {
        if (k < p.length && !(p[k].s === p[k - 1].s && abs(angles[k] - angles[k - 1]) > 1e-6)) continue;
        add('both', [p[first].s, p[k - 1].s], [angles[first], angles[k - 1]], [first, k - 1]);
        add('vertical', [p[k - 1].s, p[k - 1].s], [angles[k - 1], angles[k] ?? this.total]);              // a corner: the frame turns on the spot
        first = k;
      }
    }
    this.pieces = pieces;
    this.time = pieces.at(-1).begin + pieces.at(-1).cost;       // in units of length; a vertical motion also takes time
  }

  /** A value between two samples */
  #between(list, s, [a, b] = [0, list.length - 1]) {
    const { samples: p } = this.path;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (p[m].s <= s) a = m;
      else b = m;
    }
    const h = p[b].s - p[a].s, f = h > 0 ? Math.min(1, Math.max(0, (s - p[a].s) / h)) : 1;
    return list[a] + f * (list[b] - list[a]);
  }

  /** How far the frame has gone along the fibres, from the start to a place on the line. At a corner: after it */
  turned(s) { return this.#between(this.angles, s); }
  sectionAt(s) { return this.#between(this.section, s); }

  /** How fast the frame turns against one that is carried along: the connection form ω, per length */
  rate(s) {
    const { samples: p } = this.path, at = (k) => k > 0 && k < p.length && p[k].s > p[k - 1].s;
    let k = p.findIndex((q) => q.s > s);
    if (k < 0) k = p.length - 1;
    const a = at(k - 1) ? k - 2 : k - 1, b = at(k + 1) ? k + 1 : k, slope = (this.angles[b] - this.angles[a]) / (p[b].s - p[a].s);
    return Number.isFinite(slope) && abs(slope) * this.path.surface.size > 1e-5 ? slope : 0;
  }

  /** Where the frame is after a part of the whole motion, from 0 to 1: { s, angle, part, piece } */
  at(position) {
    const t = position * this.time, piece = this.pieces.findLast((x) => x.begin <= t) ?? this.pieces[0], f = piece.cost > 0 ? Math.min(1, (t - piece.begin) / piece.cost) : 1;
    if (piece.part === 'vertical') return { s: piece.s[0], angle: piece.angle[0] + EASY(f) * (piece.angle[1] - piece.angle[0]), part: piece.part, piece };
    const s = piece.s[0] + f * (piece.s[1] - piece.s[0]);
    return { s, angle: piece.range ? this.#between(this.angles, s, piece.range) : piece.angle[0], part: piece.part, piece };
  }

  /** The part of the motion that is over when the frame gets to a place on the line */
  positionOf(s) {
    const piece = this.pieces.find((x) => x.part !== 'vertical' && s <= x.s[1]) ?? this.pieces.findLast((x) => x.part !== 'vertical');
    return (piece.begin + Math.min(piece.cost, s - piece.s[0])) / this.time;
  }

  /** The motion up to a position, as pairs of place and angle */
  trail(position) {
    const now = this.at(position), t = position * this.time, out = [];
    for (const { part, s, angle, range, begin } of this.pieces) {
      if (begin > t) break;
      const end = Math.min(s[1], now.s);
      if (part === 'both') for (let k = range[0]; k <= range[1] && this.path.samples[k].s < end; k++) out.push([this.path.samples[k].s, this.angles[k]]);
      else if (part === 'horizontal') for (let k = 0; k <= 8; k++) out.push([s[0] + (k / 8) * (end - s[0]), angle[0]]);
      else out.push([s[0], angle[0]]);
    }
    return [...out, [now.s, now.angle]];
  }

  /** The frame at a place from Path.at(). angle: turns the whole motion; turned: how far it has gone along the fibres. 0: only carried along */
  frame(p, angle = 0, turned = this.turned(p.s)) {
    const e1 = turn(p.P, p.n, this.start + angle + turned);
    return [e1, cross(p.n, e1), p.n];
  }
}
