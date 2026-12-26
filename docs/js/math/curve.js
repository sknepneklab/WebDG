// A curve in space with its curvature, torsion and two kinds of frames.
//
// The frame of Frenet and Serret follows from the curve at each place: the tangent T, the normal N that points to where
// the curve bends, and the binormal B. The parallel frame of Bishop never turns around the tangent. Between them lies an
// angle that grows at the rate of the torsion.

import { compileMap, valueOf } from './formula.js';
import { align, along, angleBetween, beside, cross, distance, dot, flatten, mix, nearest, norm, principal, scale, sub, turn, unit } from './vec.js';

const { PI, abs, asin, hypot, max, min } = Math;
const POINTS = 2400;

export class Curve {
  /** formulas: { x, y, z } of t, or { kappa, tau } of the length s; range: [from, to]; parameters: { name: value } */
  constructor({ formulas, range, parameters = {} }) {
    [this.low, this.high] = range.map((x) => valueOf(x, parameters));
    if (!(this.high > this.low)) throw new Error('The range has to go from a smaller number to a larger one.');
    const names = Object.keys(parameters), values = names.map((name) => parameters[name]);
    this.samples = formulas.kappa === undefined ? this.#follow(formulas, names, values) : this.#build(formulas, names, values);
    const p = this.samples;
    if (!p.every((a) => Number.isFinite(a.s + a.r[0] + a.r[1] + a.r[2]))) throw new Error('The curve is not finite everywhere in this range.');
    this.length = p.at(-1).s;
    const least = [0, 1, 2].map((k) => p.reduce((a, b) => min(a, b.r[k]), Infinity)), most = [0, 1, 2].map((k) => p.reduce((a, b) => max(a, b.r[k]), -Infinity));
    this.middle = least.map((x, k) => (x + most[k]) / 2);
    this.size = p.reduce((a, b) => max(a, distance(b.r, this.middle)), 0);
    if (!(this.size > 0) || !(this.length > 0)) throw new Error('The curve is only a point.');
    this.closed = distance(p[0].r, p.at(-1).r) < 1e-6 * this.size && dot(p[0].T, p.at(-1).T) > 0.99999;
    this.#frames();
  }

  /** Samples from formulas. The length comes from the speed by the rule of Simpson. */
  #follow(formulas, names, values) {
    const map = compileMap(formulas, ['t'], names, 3), o = new Float64Array(12), dt = (this.high - this.low) / POINTS, out = [];
    const jet = (t) => { map(t, values, o);  return [0, 3, 6, 9].map((k) => [o[k], o[k + 1], o[k + 2]]); };
    let s = 0, before = 0;
    for (let k = 0; k <= POINTS; k++) {
      const t = this.low + k * dt, middle = norm(jet(t - dt / 2)[1]), [r, r1, r2, r3] = jet(t), speed = norm(r1), c = cross(r1, r2), area = norm(c);
      if (k) s += (dt / 6) * (before + 4 * middle + speed);
      before = speed;
      if (!(speed > 0)) throw new Error('The curve stands still at some place, so it has no tangent there.');
      const kappa = area / speed ** 3, bends = kappa * (this.high - this.low) * speed > 1e-6;
      out.push({ t, s, r, T: scale(r1, 1 / speed), B: bends ? scale(c, 1 / area) : null, kappa, tau: bends ? dot(c, r3) / (area * area) : NaN });
    }
    return out;
  }

  /** Samples from curvature and torsion: the frame of Frenet and Serret turns as they say, and the curve follows its tangent. */
  #build({ kappa, tau }, names, values) {
    const map = compileMap({ x: kappa, y: tau, z: '0' }, ['s'], names, 0), o = new Float64Array(3), ds = (this.high - this.low) / POINTS, out = [];
    const rates = (s) => { map(s, values, o);  return [o[0], o[1]]; };
    let r = [0, 0, 0], T = [1, 0, 0], N = [0, 1, 0], B = [0, 0, 1];
    for (let k = 0; k <= POINTS; k++) {
      const s = this.low + k * ds, [a, b] = rates(s), sign = a < 0 ? -1 : 1, bends = abs(a) > 1e-9;
      out.push({ t: s, s: k * ds, r, T, B: bends ? scale(B, sign) : null, kappa: abs(a), tau: bends ? b : NaN });
      const [x, y] = rates(s + ds / 2), w = hypot(x, y), angle = w * ds, axis = w > 0 ? mix(T, y / w, B, x / w) : T;       // one rotation around the axis of Darboux
      const spin = (v) => { const p = scale(axis, dot(v, axis));  return along(p, turn(sub(v, p), axis, angle), 1); };
      const half = (v) => { const p = scale(axis, dot(v, axis));  return along(p, turn(sub(v, p), axis, angle / 2), 1); };
      const middle = unit(half(T)), next = unit(spin(T));
      r = r.map((x_, i) => x_ + (ds / 6) * (T[i] + 4 * middle[i] + next[i]));
      T = next;
      N = unit(flatten(spin(N), T));
      B = cross(T, N);
    }
    return out;
  }

  /** The parallel frame, and the angle from it to the frame of Frenet and Serret */
  #frames() {
    const p = this.samples, first = p.find((a) => a.B);
    let P = first ? unit(flatten(cross(first.B, first.T), p[0].T)) : beside(p[0].T), angle = 0, twist = 0;
    if (!(norm(P) > 0.5)) P = beside(p[0].T);
    p.forEach((here, k) => {
      const last = p[k - 1];
      if (last) {
        const change = (a) => (a.B ? scale(cross(a.B, a.T), a.kappa) : [0, 0, 0]), gap = dot(sub(change(last), change(here)), cross(last.T, sub(here.T, last.T)));
        P = turn(unit(flatten(align(P, last.T, here.T), here.T)), here.T, ((here.s - last.s) * gap) / -12);
        if (Number.isFinite(here.tau) && Number.isFinite(last.tau)) twist += ((here.s - last.s) * (here.tau + last.tau)) / 2;
      }
      here.P = P;
      if (here.B) angle = nearest(angleBetween(P, cross(here.B, here.T), here.T), angle);
      here.angle = here.B ? angle : NaN;
      here.twist = twist;
    });
  }

  at(s) {
    const { samples: p } = this, x = max(0, min(this.length, s));
    let a = 0, b = p.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (p[m].s <= x) a = m;
      else b = m;
    }
    const A = p[a], B = p[b], h = B.s - A.s, f = (x - A.s) / h, g = 1 - f, near = f < 0.5 ? A : B, f2 = f * f, f3 = f2 * f;
    const w = [2 * f3 - 3 * f2 + 1, h * (f3 - 2 * f2 + f), 3 * f2 - 2 * f3, h * (f3 - f2)], T = unit(mix(A.T, g, B.T, f)), both = A.B && B.B && dot(A.B, B.B) > 0;
    return {
      index: f < 0.5 ? a : b, s: x, t: g * A.t + f * B.t, r: [0, 1, 2].map((i) => w[0] * A.r[i] + w[1] * A.T[i] + w[2] * B.r[i] + w[3] * B.T[i]), T,
      B: both ? unit(flatten(mix(A.B, g, B.B, f), T)) : near.B && unit(flatten(near.B, T)), P: unit(flatten(mix(A.P, g, B.P, f), T)),
      kappa: g * A.kappa + f * B.kappa, tau: both ? g * A.tau + f * B.tau : near.tau, angle: both ? g * A.angle + f * B.angle : near.angle, twist: g * A.twist + f * B.twist,
    };
  }

  /** [T, N, B], or null where the curve is straight */
  static frenet(p) { return p.B && [p.T, cross(p.B, p.T), p.B]; }
  /** The parallel frame [T, P, T × P], turned by an angle around T */
  static parallel(p, angle = 0) { const P = angle ? turn(p.P, p.T, angle) : p.P;  return [p.T, P, cross(p.T, P)]; }

  /** Total curvature, total torsion in turns, and for a closed curve how much the parallel frame misses itself and the writhe */
  get totals() {
    if (this.known) return this.known;
    const p = this.samples, sum = (f) => p.reduce((a, here, k) => (k && Number.isFinite(f(here) + f(p[k - 1])) ? a + ((here.s - p[k - 1].s) * (f(here) + f(p[k - 1]))) / 2 : a), 0), last = p.at(-1);
    const totals = { curvature: sum((a) => a.kappa), torsion: sum((a) => a.tau) / (2 * PI) };
    if (this.closed) {
      totals.gap = principal(angleBetween(p[0].P, last.P, p[0].T));
      totals.writhe = this.#writhe();
    }
    return (this.known = totals);
  }

  /** Writhe of a closed polygon, exactly, by the solid angles of all pairs of its edges (Klenin and Langowski) */
  #writhe() {
    const p = this.samples, n = 480, r = Array.from({ length: n }, (_, k) => p[Math.round((k * (p.length - 1)) / n)].r);
    let sum = 0;
    for (let i = 2; i < n; i++) for (let j = 0; j < i - 1; j++) {
      if (i === n - 1 && j === 0) continue;
      const a = r[i], b = r[(i + 1) % n], c = r[j], d = r[j + 1], ac = sub(c, a), ad = sub(d, a), bc = sub(c, b), bd = sub(d, b);
      const normals = [cross(ac, ad), cross(ad, bd), cross(bd, bc), cross(bc, ac)].map(unit), angle = normals.reduce((t, m, k) => t + asin(max(-1, min(1, dot(m, normals[(k + 1) % 4])))), 0);
      sum += angle * Math.sign(dot(cross(sub(d, c), sub(b, a)), ac));
    }
    return sum / (2 * PI);
  }
}
