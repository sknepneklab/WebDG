// What happens to vectors and frames along a line on a surface.
//
// Parallel transport depends only on how the normal turns: from one point to the next, a vector takes part in the
// smallest rotation that takes one normal to the other. In the limit of small steps this is the rule of Levi-Civita,
// dV/ds = −(V · dn/ds) n, so the vector never turns around the normal. For steps that are not that small, the way of
// the normal on the unit sphere is a little longer than the shortest one. The area between the two is a small angle, which
// is added, so the error goes down with the fourth power of the step.

import { Surface } from './surface.js';
import { align, along, angleBetween, cross, distance, dot, flatten, mix, nearest, norm, principal, scale, sub, turn, unit } from './vec.js';

const { PI, abs, cos, max, min, sin } = Math;

/** Parallel transport over one step */
function carryOn(P, a, b) {
  const gap = dot(sub(a.change, b.change), cross(a.n, sub(b.n, a.n))), sliver = ((b.s - a.s) * gap) / -12;
  return turn(unit(flatten(align(P, a.n, b.n), b.n)), b.n, sliver);
}

export class Path {
  /** samples: from paths.js; kind: name of the line; stopped: why it ended early */
  constructor(surface, samples, { kind = '', stopped = null } = {}) {
    Object.assign(this, { surface, samples, kind, stopped });
    this.length = samples.at(-1).s;
    const first = samples[0], last = samples.at(-1);
    this.closed = this.length > 0.05 * surface.size && distance(first.r, last.r) < 2e-3 * surface.size;
    this.reversed = this.closed && dot(first.n, last.n) < 0;            // the normal has come back upside down
    this.#transport();
  }

  /** Carry the first tangent along, and measure the angle of the line from it. */
  #transport() {
    const p = this.samples;
    let P = p[0].T, heading = 0, x = 0, y = 0;
    p.forEach((here, k) => {
      const last = p[k - 1], { normal, torsion } = Surface.along(this.local(here), here.T);
      here.change = mix(here.T, normal, cross(here.n, here.T), torsion);          // dn/ds
      if (last) {
        P = carryOn(P, last, here);
        const next = nearest(angleBetween(P, here.T, here.n), heading), ds = here.s - last.s, middle = (heading + next) / 2, half = (next - heading) / 2;
        const chord = ds * (abs(half) > 1e-6 ? sin(half) / half : 1);
        x += chord * cos(middle);
        y += chord * sin(middle);
        heading = next;
      }
      here.P = P;
      here.heading = heading;
      here.corner = !!last && here.s === last.s;
      here.flat = [x, y];                                   // the line rolled out in the plane
    });
  }

  /** Curvatures of the line at every sample: geodesic, normal, and the torsion of the surface along it */
  get rates() {
    if (this.known) return this.known;
    const { samples: p, surface } = this, last = p.length - 1, small = 1e-5 / surface.size;
    return (this.known = p.map((here, k) => {
      const a = k && !here.corner ? p[k - 1] : here, b = k < last && !p[k + 1].corner ? p[k + 1] : here, g = b.s > a.s ? (b.heading - a.heading) / (b.s - a.s) : 0;
      const at = this.local(here), { normal, torsion } = Surface.along(at, here.T);
      return { s: here.s, geodesic: abs(g) < small ? 0 : g, normal, torsion, K: at.K, H: at.H };
    }));
  }

  /** Everything about the surface at a sample, with the normal that was carried along */
  local({ q, n }) {
    const p = this.surface.at(...q);
    if (dot(p.n, n) > 0) return p;
    const [[a, b], [, d]] = p.shape;
    return { ...p, n: scale(p.n, -1), e2: scale(p.e2, -1), H: -p.H, k1: -p.k2, k2: -p.k1, d1: p.d2, d2: scale(p.d1, 1), b: p.b.map((row) => row.map((x) => -x)), shape: [[-a, b], [b, -d]] };
  }

  /** The place at a length s, between two samples */
  at(s) {
    const { samples: p } = this, x = max(0, min(this.length, s));
    let a = 0, b = p.length - 1;
    while (b - a > 1) {
      const m = (a + b) >> 1;
      if (p[m].s <= x) a = m;
      else b = m;
    }
    if (p.length === 1) b = a;
    const A = p[a], B = p[b], h = B.s - A.s, f = h > 0 ? (x - A.s) / h : 1;
    if (f <= 0) return { ...A, index: a };
    if (f >= 1) return { ...B, index: b };
    const f2 = f * f, f3 = f2 * f, w = [2 * f3 - 3 * f2 + 1, h * (f3 - 2 * f2 + f), 3 * f2 - 2 * f3, h * (f3 - f2)];
    const guess = [0, 1, 2].map((i) => w[0] * A.r[i] + w[1] * A.T[i] + w[2] * B.r[i] + w[3] * B.T[i]);
    const q = this.surface.nearest(guess, f < 0.5 ? A.q : B.q), n0 = this.surface.normal(...q), n = dot(n0, A.n) < 0 ? scale(n0, -1) : n0;
    const P = unit(flatten(align(A.P, A.n, n), n)), heading = A.heading + f * (B.heading - A.heading);
    return { q, r: this.surface.place(...q), n, P, T: turn(P, n, heading), s: x, heading, index: a, flat: [0, 1].map((i) => A.flat[i] + f * (B.flat[i] - A.flat[i])) };
  }

  /** A vector that starts at an angle from the line and is carried along, at a place from at() */
  static carried(p, angle) { return turn(p.P, p.n, angle); }

  /** A frame of three unit vectors at a place from at(). kind: see FRAMES. angle: turns it around the normal.
   *  whole: by how much a frame of the kind 'turning' turns along the line */
  frame(p, kind, angle = 0, whole = 0) {
    const { n } = p, twist = (e) => { const e1 = angle ? turn(e, n, angle) : e;  return [e1, cross(n, e1), n]; };
    if (kind === 'parallel') return twist(p.P);
    if (kind === 'darboux') return twist(p.T);
    if (kind === 'turning') return twist(turn(p.P, n, this.length > 0 ? (whole * p.s) / this.length : 0));
    const at = this.local(p);
    if (kind === 'coordinate') return twist(at.e1);
    if (kind === 'principal') return twist(at.d1);
    const { normal } = Surface.along(at, p.T), g = this.#bend(p), bend = mix(cross(n, p.T), g, n, -normal);       // Frenet and Serret: dT/ds has the direction of N
    if (norm(bend) * this.surface.size < 1e-4) return null;
    const N = unit(bend);
    return [p.T, N, cross(p.T, N)];
  }

  #bend(p) {
    const r = this.rates, k = p.index, a = r[k], b = r[min(k + 1, r.length - 1)], h = b.s - a.s;
    return h > 0 ? a.geodesic + ((p.s - a.s) / h) * (b.geodesic - a.geodesic) : a.geodesic;
  }

  /** How a frame moves per length: how fast it goes along its own axes, and how fast it turns around each of them */
  motion(s, kind, angle = 0, whole = 0) {
    const h = min(this.surface.size / 400, this.length / 8), here = this.at(s);
    const beyond = (x) => this.samples.some((p) => p.corner && (p.s - s) * (p.s - x) < 0) || x < 0 || x > this.length;
    const a = beyond(s - h) ? s : s - h, b = beyond(s + h) ? s : s + h, [f, before, after] = [here, this.at(a), this.at(b)].map((p) => this.frame(p, kind, angle, whole));
    if (!f || !before || !after || !(b > a)) return null;
    if (kind === 'principal') for (const g of [before, after]) if (dot(g[0], f[0]) < 0) for (const i of [0, 1]) g[i] = scale(g[i], -1);
    const rate = f.map((_, i) => scale(sub(after[i], before[i]), 1 / (b - a))), w = (i, j) => (dot(rate[i], f[j]) - dot(rate[j], f[i])) / 2;       // de_i/ds · e_j
    const turning = [w(1, 2), w(2, 0), w(0, 1)];
    return { going: f.map((e) => dot(here.T, e)), turning, axis: f.reduce((sum, e, i) => along(sum, e, turning[i]), [0, 0, 0]) };
  }

  // ------------------------------------------------------------ closed lines

  /** The angle by which a vector has turned when it comes back. It is known up to full turns. */
  get holonomy() {
    const a = this.samples[0], b = this.samples.at(-1);
    return this.closed && !this.reversed ? principal(angleBetween(a.P, b.P, a.n)) : null;
  }

  /** The two parts of the total turning of a closed line: in its smooth parts, and at its corners */
  get turning() {
    if (!this.closed || this.reversed) return null;
    const { samples: p } = this, angles = [];
    let smooth = 0;
    for (let k = 1; k < p.length; k++) {
      const d = p[k].heading - p[k - 1].heading;
      if (p[k].corner) angles.push(d);
      else smooth += d;
    }
    const last = angleBetween(p.at(-1).T, p[0].T, p[0].n);
    if (abs(last) > 1e-3) angles.push(last);
    return { smooth: abs(smooth) < 1e-6 ? 0 : smooth, corners: angles.reduce((a, b) => a + b, 0), angles };
  }

  /** Area and total Gaussian curvature inside a closed line. This does not use the transport, so the two can be compared.
   *  tip: the part of it that is in the tip of a cone. null: the line does not enclose a part of the surface, as one that goes around a torus. */
  get inside() {
    if (this.enclosed !== undefined) return this.enclosed;
    return (this.enclosed = this.closed && !this.surface.twisted ? this.#integrate() : null);
  }

  #integrate() {
    const { surface, samples } = this, every = max(1, Math.floor(samples.length / 500)), list = samples.filter((p, k) => k % every === 0 || p.corner || samples[k + 1]?.corner || k === samples.length - 1);
    const total = [0, 0], unrolled = [[...list[0].q]];
    for (let k = 1; k < list.length; k++) unrolled.push(list[k].q.map((x, i) => (surface.wraps(i) ? nearest(x, unrolled[k - 1][i], surface.span[i]) : x)));
    const around = [0, 1].map((i) => (surface.wraps(i) ? Math.round((unrolled.at(-1)[i] - unrolled[0][i]) / surface.span[i]) : 0));
    // By Green's theorem the integral over the inside is one along the line. x is the coordinate that is integrated first.
    const x = around[0] ? 1 : 0, y = 1 - x, orientation = (x ? -1 : 1) * surface.sign;
    let from = unrolled[0][x];
    if (around[y]) {
      if (around[x]) return null;
      const poles = surface.edges[x].map((e) => e === 'pole' || e === 'tip'), low = around[y] * orientation > 0;
      if (!poles[0] && !poles[1]) return null;
      from = (low && poles[0]) || !poles[1] ? surface.low[x] : surface.high[x];
    }
    const column = (q) => {
      const parts = 1 + Math.ceil((6 * abs(q[x] - from)) / surface.span[x]), out = [0, 0];
      for (let i = 0; i < parts; i++) for (const [f, w] of GAUSS) {
        const p = [...q], width = (q[x] - from) / parts;
        p[x] = from + width * (i + 0.5 + f / 2);
        const [ , ru, rv, ruu, ruv, rvv] = surface.jet(...p), c = cross(ru, rv), g = dot(c, c), area = Math.sqrt(g);
        if (!(area > 0)) continue;
        out[0] += (w * width * area) / 2;
        out[1] += (w * width * (dot(c, ruu) * dot(c, rvv) - dot(c, ruv) ** 2)) / (2 * g * area);
      }
      return out;
    };
    let last = column(unrolled[0]);
    for (let k = 1; k < unrolled.length; k++) {
      const next = column(unrolled[k]), dy = unrolled[k][y] - unrolled[k - 1][y];
      if (dy) for (const i of [0, 1]) total[i] += ((last[i] + next[i]) / 2) * dy;
      last = next;
    }
    // The tip of a cone is a single point with curvature: what the angle around it misses to a full turn.
    const end = around[y] && surface.edges[x][from === surface.low[x] ? 0 : 1] === 'tip';
    const tip = end ? Math.sign(orientation * total[0]) * abs(around[y]) * (2 * PI - this.#around(x, from)) : 0;
    return { area: orientation * total[0], curvature: orientation * total[1] + tip, tip };
  }

  /** The angle around a tip, by the way its generators turn */
  #around(x, edge) {
    const { surface } = this, y = 1 - x, n = 400;
    let sum = 0;
    for (let k = 0; k < n; k++) {
      const q = [0, 0];
      q[x] = edge;
      q[y] = surface.low[y] + ((k + 0.5) / n) * surface.span[y];
      const jet = surface.jet(...q), l = norm(jet[1 + x]), t = scale(jet[1 + x], 1 / l);
      sum += norm(flatten(scale(jet[4], 1 / l), t)) * (surface.span[y] / n);
    }
    return sum;
  }
}

// Points and weights of Gauss and Legendre on the interval from −1 to 1
const GAUSS = [[0.1834346424956498, 0.362683783378362], [0.525532409916329, 0.3137066458778873], [0.7966664774136267, 0.2223810344533745], [0.9602898564975363, 0.1012285362903763]].flatMap(([x, w]) => [[-x, w], [x, w]]);
