// A surface r(u, v) with everything that follows from its first and second derivatives.
//
// Signs: the curvature is positive where the surface bends away from its normal n, as a sphere does with the normal
// that points outwards. So the second fundamental form is b_ij = r_i · n_j = −n · r_ij.
//
// The edges of the domain are looked at when a surface is made. An edge can be
//   open     the surface ends there
//   wrap     it goes on at the opposite edge
//   twist    the same, but with the other coordinate turned round, as in a Möbius strip
//   pole     the whole edge is one smooth point, as at the north pole of a sphere
//   tip      the whole edge is one point, and the surface is not smooth there, as in a cone

import { compileMap, valueOf } from './formula.js';
import { add, along, cross, distance, dot, mix, norm, scale, sub, unit } from './vec.js';

const { PI, abs, atan2, cos, hypot, max, min, sin, sqrt } = Math;

export class Surface {
  /** formulas: { x, y, z }; range: { u: [from, to], v: [from, to] } with formulas in the parameters; flip: turn the normal round */
  constructor({ formulas, range, parameters = {}, flip = false }) {
    const names = Object.keys(parameters);
    this.values = names.map((name) => parameters[name]);
    this.map = compileMap(formulas, ['u', 'v'], names, 2);
    this.sign = flip ? -1 : 1;
    this.low = [range.u[0], range.v[0]].map((x) => valueOf(x, parameters));
    this.high = [range.u[1], range.v[1]].map((x) => valueOf(x, parameters));
    this.span = this.high.map((x, i) => x - this.low[i]);
    if (!this.span.every((x) => x > 0)) throw new Error('A range has to go from a smaller number to a larger one.');
    this.out = new Float64Array(18);
    this.#measure();
    this.edges = [[this.#edge(0, 0), this.#edge(0, 1)], [this.#edge(1, 0), this.#edge(1, 1)]];
    for (const i of [0, 1]) for (const k of [0, 1]) if (this.edges[i][k] === null) this.edges[i][k] = this.#point(i, k);
  }

  /** r and its derivatives as six vectors [r, r_u, r_v, r_uu, r_uv, r_vv] */
  jet(u, v) {
    const o = this.out;
    this.map(u, v, this.values, o);
    return [[o[0], o[1], o[2]], [o[3], o[4], o[5]], [o[6], o[7], o[8]], [o[9], o[10], o[11]], [o[12], o[13], o[14]], [o[15], o[16], o[17]]];
  }

  place(u, v) {
    const o = this.out;
    this.map(u, v, this.values, o);
    return [o[0], o[1], o[2]];
  }

  #inside(f, g) { return [this.low[0] + f * this.span[0], this.low[1] + g * this.span[1]]; }

  /** Middle and size of the surface */
  #measure() {
    const points = [];
    for (let i = 0; i <= 24; i++) for (let j = 0; j <= 24; j++) points.push(this.place(...this.#inside(i / 24, j / 24)));
    if (!points.flat().every(Number.isFinite)) throw new Error('The surface is not finite everywhere in this range.');
    const least = [0, 1, 2].map((k) => min(...points.map((p) => p[k]))), most = [0, 1, 2].map((k) => max(...points.map((p) => p[k])));
    this.middle = least.map((x, k) => (x + most[k]) / 2);
    this.size = max(...points.map((p) => distance(p, this.middle)));
    if (!(this.size > 0)) throw new Error('The surface is only a point.');
  }

  /** What happens at one end of coordinate i, or null if the edge is not a line. */
  #edge(i, end) {
    const j = 1 - i, at = end ? this.high[i] : this.low[i], other = end ? this.low[i] : this.high[i], small = 1e-6 * this.size;
    const jet = (x, y) => this.jet(...(i ? [y, x] : [x, y])), samples = [0.03, 0.17, 0.31, 0.5, 0.64, 0.79, 0.93].map((f) => this.low[j] + f * this.span[j]);
    const here = samples.map((y) => jet(at, y));
    if (here.every((a) => distance(a[0], here[0][0]) < small)) return null;
    const same = (mirror) => samples.every((y, k) => {
      const there = jet(other, mirror ? this.low[j] + this.high[j] - y : y), slope = 1 + i;
      return distance(here[k][0], there[0]) < small && distance(here[k][slope], there[slope]) < 1e-5 * (norm(there[slope]) + this.size / this.span[i]);
    });
    return same(false) ? 'wrap' : same(true) ? 'twist' : 'open';
  }

  /** The edge is a point. It is smooth if the lines through it have no kink. */
  #point(i, end) {
    const j = 1 - i, at = end ? this.high[i] : this.low[i];
    if (this.edges[j][0] !== 'wrap') return 'tip';
    const slope = (y) => this.jet(...(i ? [y, at] : [at, y]))[1 + i];
    return [0.1, 0.27, 0.41].every((f) => {
      const y = this.low[j] + f * this.span[j], a = slope(y), b = slope(y + this.span[j] / 2);
      return norm(a) > 0 && norm(add(a, b)) < 1e-5 * norm(a);
    }) ? 'pole' : 'tip';
  }

  /** Is a coordinate closed, so that a line along it comes back? */
  wraps(i) { return this.edges[i][0] === 'wrap' || this.edges[i][0] === 'twist'; }
  get twisted() { return this.edges.some((e) => e[0] === 'twist'); }

  /** The same point with coordinates inside the domain. outside: it lies beyond an open edge. */
  canonical([u, v]) {
    const q = [u, v];
    let outside = false;
    for (let round = 0; round < 2; round++) for (const i of [0, 1]) {
      const j = 1 - i, { low, high, span } = this, [first, last] = this.edges[i];
      if (first === 'wrap' || first === 'twist') {
        const turns = Math.floor((q[i] - low[i]) / span[i]);
        if (!turns) continue;
        q[i] -= turns * span[i];
        if (first === 'twist' && turns % 2) q[j] = low[j] + high[j] - q[j];
      } else if (q[i] < low[i]) {
        if (first !== 'pole') outside = true;
        else {
          q[i] = 2 * low[i] - q[i];
          q[j] += span[j] / 2;
        }
      } else if (q[i] > high[i]) {
        if (last !== 'pole') outside = true;
        else {
          q[i] = 2 * high[i] - q[i];
          q[j] += span[j] / 2;
        }
      }
    }
    return { q, outside };
  }

  /** The nearest point inside the domain */
  clamp(q) {
    const c = this.canonical(q).q;
    return c.map((x, i) => (this.wraps(i) ? x : max(this.low[i], min(this.high[i], x))));
  }

  /** Move a tiny bit away from an edge that is only a point, because the coordinates say nothing there. */
  safe(q, by = 1e-5) {
    const out = [...q];
    for (const i of [0, 1]) {
      const gap = by * this.span[i];
      if (['pole', 'tip'].includes(this.edges[i][0]) && abs(out[i] - this.low[i]) < gap) out[i] = this.low[i] + gap;
      if (['pole', 'tip'].includes(this.edges[i][1]) && abs(out[i] - this.high[i]) < gap) out[i] = this.high[i] - gap;
    }
    return out;
  }

  /** The pole that is close, if there is one: { i, end } */
  pole(q) {
    for (const i of [0, 1]) for (const end of [0, 1]) {
      if (this.edges[i][end] === 'pole' && abs(q[i] - (end ? this.high[i] : this.low[i])) < 0.2 * this.span[i]) return { i, end };
    }
    return null;
  }

  /** Coordinates that are fine around a pole: as x and y instead of distance and angle. Elsewhere u and v themselves. */
  chart(q) {
    const pole = this.pole(q);
    if (!pole) return { to: (p) => [...p], from: (c) => c, push: (p, a, b) => [a, b] };
    const { i, end } = pole, j = 1 - i, at = end ? this.high[i] : this.low[i], s = end ? -1 : 1, w = (2 * PI) / this.span[j], least = 1e-9 * this.span[i];
    return {
      pole,
      to: (p) => { const d = s * (p[i] - at), a = w * p[j];  return [d * cos(a), d * sin(a)]; },
      from: (c) => {
        const d = hypot(c[0], c[1]), p = [0, 0];
        p[i] = at + s * max(least, d);
        p[j] = atan2(c[1], c[0]) / w;
        return p;
      },
      push: (p, du, dv) => {
        const rate = [du, dv], d = s * (p[i] - at), a = w * p[j], dd = s * rate[i], da = w * rate[j];
        return [dd * cos(a) - d * da * sin(a), dd * sin(a) + d * da * cos(a)];
      },
    };
  }

  /** Coordinates [a, b] of a tangent vector: t = a r_u + b r_v */
  components(t, ru, rv) {
    const E = dot(ru, ru), F = dot(ru, rv), G = dot(rv, rv), det = E * G - F * F, x = dot(t, ru), y = dot(t, rv);
    return [(G * x - F * y) / det, (E * y - F * x) / det];
  }

  normal(u, v) {
    const [, ru, rv] = this.jet(...this.safe([u, v]));
    return scale(unit(cross(ru, rv)), this.sign);
  }

  /** Everything about one point */
  at(u, v) {
    const q = this.safe([u, v]), [r, ru, rv, ruu, ruv, rvv] = this.jet(...q), c = cross(ru, rv), area = norm(c), n = scale(c, this.sign / area);
    const E = dot(ru, ru), F = dot(ru, rv), G = dot(rv, rv), L = -dot(n, ruu), M = -dot(n, ruv), N = -dot(n, rvv), det = area * area;
    // The shape operator in the frame that starts with r_u
    const e1 = scale(ru, 1 / sqrt(E)), e2 = cross(n, e1), s = this.sign;
    const a = L / E, b = (s * (M - (F * L) / E)) / area, d = ((N - (2 * F * M) / E + (F * F * L) / (E * E)) * E) / det;
    const H = (a + d) / 2, D = hypot((a - d) / 2, b), angle = 0.5 * atan2(2 * b, a - d), umbilic = D < 1e-6 * (abs(H) + 1 / this.size);
    const g = [[E, F], [F, G]], inverse = [[G / det, -F / det], [-F / det, E / det]], second = [[ruu, ruv], [ruv, rvv]];
    const gamma = [0, 1].map((k) => [0, 1].map((i) => [0, 1].map((j) => inverse[k][0] * dot(ru, second[i][j]) + inverse[k][1] * dot(rv, second[i][j]))));
    return {
      u, v, r: this.place(u, v), ru, rv, n, area, g, inverse, b: [[L, M], [M, N]], gamma, e1, e2, shape: [[a, b], [b, d]],
      K: (H - D) * (H + D), H, k1: H + D, k2: H - D, d1: mix(e1, cos(angle), e2, sin(angle)), d2: mix(e1, -sin(angle), e2, cos(angle)), umbilic,
    };
  }

  /** Normal curvature and torsion of the surface in the direction of the unit vector t at a point from at() */
  static along(p, t) {
    const x = dot(t, p.e1), y = dot(t, p.e2), [[a, b], [, d]] = p.shape;
    return { normal: a * x * x + 2 * b * x * y + d * y * y, torsion: b * (x * x - y * y) + (d - a) * x * y };
  }

  /** The point of the surface next to a point x in space, found by steps from the coordinates q */
  nearest(x, q) {
    let p = this.safe(this.clamp(q)), far = distance(this.place(...p), x);
    for (let step = 0; step < 30; step++) {
      const chart = this.chart(p), [r, ru, rv] = this.jet(...p), [a, b] = this.components(sub(x, r), ru, rv), c = chart.to(p), dc = chart.push(p, a, b);
      if (!Number.isFinite(a + b)) break;
      let f = 1, better = null;
      for (; f > 1e-3; f /= 2) {                          // shorter and shorter steps, until one is better
        const next = this.safe(this.clamp(chart.from([c[0] + f * dc[0], c[1] + f * dc[1]]))), d = distance(this.place(...next), x);
        if (d < far) {
          better = { next, d };
          break;
        }
      }
      if (!better) break;
      const done = far - better.d < 1e-13 * this.size;
      p = better.next;
      far = better.d;
      if (done) break;
    }
    return p;
  }

  /** The surface as triangles, with coordinates and curvatures at every corner. n: triangles along each coordinate */
  mesh(nu = 160, nv = 160) {
    const count = (nu + 1) * (nv + 1), positions = new Float32Array(3 * count), normals = new Float32Array(3 * count), coordinates = new Float32Array(2 * count);
    const values = Object.fromEntries(['gauss', 'mean', 'largest', 'smallest', 'area'].map((name) => [name, new Float32Array(count)]));
    for (let i = 0, k = 0; i <= nu; i++) for (let j = 0; j <= nv; j++, k++) {
      const q = this.#inside(i / nu, j / nv), p = this.at(...q);
      positions.set(p.r, 3 * k);
      normals.set(p.n, 3 * k);
      coordinates.set(q, 2 * k);
      values.gauss[k] = p.K;
      values.mean[k] = p.H;
      values.largest[k] = p.k1;
      values.smallest[k] = p.k2;
      values.area[k] = p.area;
    }
    const triangles = new Uint32Array(6 * nu * nv), order = this.sign > 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
    for (let i = 0, k = 0; i < nu; i++) for (let j = 0; j < nv; j++, k += 6) {
      const a = i * (nv + 1) + j, corner = [a, a + nv + 1, a + nv + 2, a + 1];
      triangles.set(order.map((c) => corner[c]), k);
    }
    return { positions, normals, coordinates, triangles, values, nu, nv };
  }

  /** A line with one coordinate fixed, as points [x, y, z, x, y, z, ...]. i: the coordinate that is fixed */
  line(i, value, n = 200) {
    const out = [];
    for (let k = 0; k <= n; k++) {
      const x = this.low[1 - i] + (k / n) * this.span[1 - i];
      out.push(...this.place(...(i ? [x, value] : [value, x])));
    }
    return out;
  }

  /** A typical length of r_u and r_v, to compare arrows with */
  get typical() {
    if (this.length) return this.length;
    let sum = 0;
    for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) {
      const [, ru, rv] = this.jet(...this.#inside((i + 0.5) / 12, (j + 0.5) / 12));
      sum += (dot(ru, ru) + dot(rv, rv)) / 288;
    }
    return (this.length = sqrt(sum));
  }
}

/** The point r + x e1 + y e2 of a plane */
export const onPlane = (r, e1, e2, x, y) => along(along(r, e1, x), e2, y);
