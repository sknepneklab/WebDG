// Lines on a surface: geodesics, coordinate lines, lines of curvature, circles, triangles and lines drawn by hand.
//
// A line is a list of samples { q, r, T, n, s }: coordinates, place, unit tangent, normal of the surface, length so far.
// The tangent is kept as a vector in space. So nothing special happens where the coordinates are bad, such as at a pole.

import { add, align, along, angleBetween, beside, cross, distance, dot, flatten, mix, nearest, norm, scale, sub, turn, unit } from './vec.js';

const { PI, abs, atan, ceil, max, min, sqrt } = Math;

/**
 * One step of length h by the method of Runge and Kutta. With a field the direction is given; without one the line is a geodesic.
 * outside: the step leaves the surface. This includes the places on the way, because beyond an edge the formulas can lead anywhere.
 */
function stride(surface, q, T, h, field) {
  const chart = surface.chart(q), c = chart.to(q);
  let left = false;
  const rates = (c_, T_) => {
    const p = chart.from(c_);
    left ||= surface.canonical(p).outside;
    const [, ru, rv, ruu, ruv, rvv] = surface.jet(...p), t = field ? field(p, T_) : T_;
    if (!t) return null;
    const [a, b] = surface.components(t, ru, rv), dc = chart.push(p, a, b);
    if (field) return { dc, dT: [0, 0, 0] };
    const n = unit(cross(ru, rv)), bend = a * a * dot(ruu, n) + 2 * a * b * dot(ruv, n) + b * b * dot(rvv, n);
    return { dc, dT: scale(n, bend) };                    // a geodesic turns only towards the normal
  };
  const go = (k, f) => rates([c[0] + f * k.dc[0], c[1] + f * k.dc[1]], along(T, k.dT, f));
  const k1 = rates(c, T), k2 = k1 && go(k1, h / 2), k3 = k2 && go(k2, h / 2), k4 = k3 && go(k3, h);
  if (!k4) return null;
  const sum = (a, b, d, e) => (h / 6) * (a + 2 * b + 2 * d + e);
  const raw = chart.from([0, 1].map((i) => c[i] + sum(k1.dc[i], k2.dc[i], k3.dc[i], k4.dc[i])));
  if (!Number.isFinite(raw[0] + raw[1])) return null;
  const { q: next, outside } = surface.canonical(raw), end = [0, 1, 2].map((i) => T[i] + sum(k1.dT[i], k2.dT[i], k3.dT[i], k4.dT[i]));
  return { q: next, T: end, outside: outside || left };
}

/** How many smaller steps a step needs, where the line bends a lot or the coordinates change quickly */
function parts(surface, q, T, h) {
  const p = surface.safe(q), [, ru, rv, ruu, ruv, rvv] = surface.jet(...p), [a, b] = surface.components(T, ru, rv), n = unit(cross(ru, rv));
  const bend = abs(a * a * dot(ruu, n) + 2 * a * b * dot(ruv, n) + b * b * dot(rvv, n));
  const fast = surface.pole(q) ? 0 : max(abs(a) / surface.span[0], abs(b) / surface.span[1]);
  return min(300, max(1, ceil(max((h * bend) / 0.12, (h * fast) / 0.04))));
}

const sample = (surface, q, T, s, last) => {
  let n = surface.normal(...q);
  if (last && dot(n, last.n) < 0) n = scale(n, -1);         // once around a Möbius strip the normal comes back upside down
  return { q, r: surface.place(...q), T: unit(flatten(T, n)), n, s };
};

/** Follow a line from q in the direction T. Returns { samples, stopped }, where stopped says why it ended early. */
export function march(surface, q, T, { length, step, field = null }) {
  let here = surface.safe(q, 1e-7), t = field ? field(here, T) : T;
  if (!t) return { samples: [], stopped: 'field' };
  const samples = [sample(surface, here, t, 0)], n = max(1, ceil(length / step - 1e-9)), h = length / n;
  t = samples[0].T;
  for (let k = 0; k < n; k++) {
    const m = parts(surface, here, t, h);
    for (let j = 0; j < m; j++) {
      const next = stride(surface, here, t, h / m, field);
      if (next && !next.outside) {
        here = next.q;
        t = unit(flatten(field ? field(surface.safe(here), t) ?? t : next.T, surface.normal(...here)));
        continue;
      }
      let sure = 0, bad = 1, last = null;                    // the edge lies within this step; find it by halves
      for (let i = 0; i < 30; i++) {
        const f = (sure + bad) / 2, trial = stride(surface, here, t, (f * h) / m, field);
        if (trial && !trial.outside) {
          sure = f;
          last = trial;
        } else bad = f;
      }
      if (last) samples.push(sample(surface, last.q, field ? field(surface.safe(last.q), t) ?? t : last.T, h * (k + (j + sure) / m), samples.at(-1)));
      return { samples, stopped: next?.outside ? 'edge' : field ? 'field' : 'edge' };
    }
    samples.push(sample(surface, here, t, h * (k + 1), samples.at(-1)));
  }
  return { samples, stopped: null };
}

/** The usual step for a line of some length */
export const stepFor = (surface, length) => max(surface.size / 110, length / 3000);

/** The unit tangent vector at an angle from r_u */
export function direction(surface, q, angle) {
  const p = surface.at(...q);
  return mix(p.e1, Math.cos(angle), p.e2, Math.sin(angle));
}
/** And the angle of a tangent vector from r_u */
export function angleOf(surface, q, T) {
  const p = surface.at(...q);
  return Math.atan2(dot(T, p.e2), dot(T, p.e1));
}

export const geodesic = (surface, q, T, length) => march(surface, q, T, { length, step: stepFor(surface, length) });

// Directions that the surface itself gives. Each one takes the point and the direction so far, and returns null where there is none.

const same = (t, before) => (dot(t, before) < 0 ? scale(t, -1) : t);
export const FIELDS = {
  /** Lines of curvature. which: 1 for the larger curvature, 2 for the smaller one */
  principal: (surface, which) => (q, before) => { const p = surface.at(...q);  return p.umbilic ? null : same(which === 1 ? p.d1 : p.d2, before); },
  /** Directions without normal curvature. They exist where the Gaussian curvature is negative. */
  asymptotic: (surface) => (q, before) => {
    const p = surface.at(...q);
    if (!(p.K < 0)) return null;
    const angle = atan(sqrt(-p.k1 / p.k2)), two = [angle, -angle].map((a) => same(mix(p.d1, Math.cos(a), p.d2, Math.sin(a)), before));
    return dot(two[0], before) > dot(two[1], before) ? two[0] : two[1];
  },
  /** A constant angle with the lines along u, like a ship that keeps its course */
  course: (surface, angle) => (q) => { const p = surface.at(...q);  return mix(p.e1, Math.cos(angle), p.e2, Math.sin(angle)); },
  /** The cut with a plane that has the normal m */
  section: (surface, m) => (q, before) => { const t = cross(surface.normal(...q), m);  return norm(t) < 1e-6 ? null : same(unit(t), before); },
};

/** A line with only coordinate i changing by delta, from q. */
export function coordinateLine(surface, q, i, delta, before = null) {
  const start = surface.safe(q), sign = Math.sign(delta), at = (x) => { const p = [...start];  p[i] += x;  return p; };
  const speed = (x) => norm(surface.jet(...at(x))[1 + i]);
  let rough = 0;
  for (let k = 0; k < 40; k++) rough += (speed(((k + 0.5) / 40) * delta) * abs(delta)) / 40;
  const n = max(24, min(3000, ceil(rough / (surface.size / 110)))), samples = [];
  let s = before?.s ?? 0;
  for (let k = 0; k <= n; k++) {
    const x = (k / n) * delta, h = delta / n;
    if (k) s += (abs(h) / 6) * (speed(x - h) + 4 * speed(x - h / 2) + speed(x));
    const T = scale(surface.jet(...at(x))[1 + i], sign), p = surface.canonical(at(x)).q;
    samples.push(sample(surface, p, T, s, samples.at(-1) ?? before));
  }
  return samples;
}

/** How far a coordinate line can go from q: once around if it is closed, otherwise to the edge. */
export function reach(surface, q, i, sign) {
  if (surface.wraps(i)) return sign * surface.span[i];
  return sign > 0 ? surface.high[i] - q[i] : surface.low[i] - q[i];
}

/** All points at the same distance from q. Returns { samples, rays }, or null if the circle does not fit on the surface. */
export function circle(surface, q, radius, n = 240) {
  const start = surface.at(...q), step = max(surface.size / 60, radius / 400), rays = [];
  for (let k = 0; k < n; k++) {
    const angle = (2 * PI * k) / n, ray = march(surface, q, mix(start.e1, Math.cos(angle), start.e2, Math.sin(angle)), { length: radius, step });
    if (ray.stopped) return null;
    rays.push(ray.samples);
  }
  const samples = [];
  for (let k = 0; k <= n; k++) {
    const end = rays[k % n].at(-1), last = samples.at(-1), n_ = last && dot(end.n, last.n) < 0 ? scale(end.n, -1) : end.n;
    samples.push({ q: end.q, r: end.r, n: n_, T: cross(n_, end.T), s: 0 });
  }
  measure(samples);
  return { samples, rays };
}

/** Lengths along samples that have none yet. An arc is a little longer than its chord. */
function measure(samples, from = 0) {
  samples[0].s = from;
  for (let k = 1; k < samples.length; k++) {
    const a = samples[k - 1], b = samples[k], chord = distance(a.r, b.r), bend = Math.acos(min(1, max(-1, dot(a.T, b.T))));
    b.s = a.s + chord * (1 + (bend * bend) / 24);
  }
  return samples;
}

// ------------------------------------------------ geodesics between two points

/** Shortest of the simple ways in the coordinates: an upper limit for the distance */
function detour(surface, a, b) {
  const images = [0, 1].map((i) => (surface.edges[i][0] === 'wrap' ? [-1, 0, 1].map((k) => b[i] + k * surface.span[i]) : [b[i]])), out = [];
  for (const u of images[0]) for (const v of images[1]) {
    let length = 0, last = surface.place(...a);
    for (let k = 1; k <= 60; k++) {
      const next = surface.place(a[0] + (k / 60) * (u - a[0]), a[1] + (k / 60) * (v - a[1]));
      length += distance(last, next);
      last = next;
    }
    out.push(length);
  }
  for (const i of [0, 1]) for (const end of [0, 1]) if (surface.edges[i][end] === 'pole') {
    let length = 0;
    for (const p of [a, b]) {
      let last = surface.place(...p);
      for (let k = 1; k <= 40; k++) {
        const c = [...p];
        c[i] += (k / 40) * ((end ? surface.high[i] : surface.low[i]) - p[i]);
        const next = surface.place(...c);
        length += distance(last, next);
        last = next;
      }
    }
    out.push(length);
  }
  return min(...out);
}

/** Improve direction and length of a geodesic from a until it ends at b. */
function hit(surface, a, b, angle, length) {
  const start = surface.at(...a), goal = surface.at(...b), step = surface.size / 60, close = 1e-7 * surface.size;
  const shoot = (x, l) => {
    const { samples, stopped } = march(surface, a, mix(start.e1, Math.cos(x), start.e2, Math.sin(x)), { length: l, step }), end = samples.at(-1);
    return stopped ? null : { end, miss: sub(end.r, goal.r) };
  };
  const flat = (x) => [dot(x, goal.e1), dot(x, goal.e2)];
  let now = shoot(angle, length);
  for (let round = 0; now && round < 25; round++) {
    if (norm(now.miss) < close) return { angle, length };
    const small = 1e-5, other = shoot(angle + small, length);
    if (!other) return null;
    const [x, y] = flat(now.miss), [ax, ay] = flat(scale(sub(other.end.r, now.end.r), 1 / small)), [lx, ly] = flat(now.end.T), det = ax * ly - ay * lx;
    if (abs(det) < 1e-12) return null;
    let da = -(x * ly - y * lx) / det, dl = -(ax * y - ay * x) / det;
    const far = max(abs(da) / 0.5, abs(dl) / (0.3 * length + close), 1);
    da /= far;
    dl /= far;
    let better = null;
    for (let f = 1; f > 0.02 && !better; f /= 2) {
      const trial = length + f * dl > 0 ? shoot(angle + f * da, length + f * dl) : null;
      if (trial && norm(trial.miss) < norm(now.miss)) better = { trial, f };
    }
    if (!better) return null;
    angle += better.f * da;
    length += better.f * dl;
    now = better.trial;
  }
  return null;
}

/** Pull a thread tight between a and b: a first guess where neighbouring geodesics run apart so fast that no trial comes close to b */
function pull(surface, a, b) {
  const images = [0, 1].map((i) => (surface.edges[i][0] === 'wrap' ? nearest(b[i], a[i], surface.span[i]) : b[i]));
  let line = Array.from({ length: 5 }, (_, k) => surface.clamp([0, 1].map((i) => a[i] + (k / 4) * (images[i] - a[i]))));
  for (;;) {
    const r = line.map((q) => surface.place(...q)), n = line.length - 1;
    for (let round = 0; round < 24; round++) for (let k = 1 + (round % 2); k < n; k += 2) {            // every second point goes to the middle between its neighbours
      line[k] = surface.nearest(mix(r[k - 1], 0.5, r[k + 1], 0.5), line[k]);
      r[k] = surface.place(...line[k]);
    }
    if (n >= 64) {
      const p = surface.at(...line[0]), t = sub(r[1], r[0]);
      return { angle: Math.atan2(dot(t, p.e2), dot(t, p.e1)), length: r.reduce((sum, x, k) => (k ? sum + distance(x, r[k - 1]) : 0), 0) };
    }
    line = line.flatMap((q, k) => (k < n ? [q, surface.nearest(mix(r[k], 0.5, r[k + 1], 0.5), q)] : [q]));
  }
}

/** The shortest geodesic from a to b as { angle, length }, or null if there is none. guess: a solution for points close by */
export function connect(surface, a, b, guess = null) {
  const target = surface.place(...b), apart = distance(surface.place(...a), target);
  if (apart < 1e-6 * surface.size) return null;
  if (guess) {
    const found = hit(surface, a, b, guess.angle, guess.length);
    if (found) return found;
  }
  const most = 1.01 * detour(surface, a, b), start = surface.at(...a), n = 90, tries = [];
  for (let k = 0; k < n; k++) {
    const angle = (2 * PI * k) / n, { samples } = march(surface, a, mix(start.e1, Math.cos(angle), start.e2, Math.sin(angle)), { length: most, step: surface.size / 30 });
    let best = { miss: Infinity };
    for (const p of samples) {
      const miss = distance(p.r, target);
      if (miss < best.miss) best = { angle, length: p.s, miss };
    }
    tries.push(best);
  }
  const good = tries.filter((t, k) => t.length > 0 && t.miss <= tries[(k + 1) % n].miss && t.miss <= tries[(k + n - 1) % n].miss && t.miss < 0.25 * surface.size).sort((p, q) => p.length + p.miss - q.length - q.miss);
  let shortest = null;
  for (const t of good.slice(0, 8)) {
    if (shortest && t.length - t.miss > shortest.length) continue;
    const found = hit(surface, a, b, t.angle, t.length);
    if (found && found.length > 0 && (!shortest || found.length < shortest.length - 1e-6 * surface.size)) shortest = found;
  }
  if (shortest) return shortest;
  const tight = pull(surface, a, b);
  return hit(surface, a, b, tight.angle, tight.length);
}

/** Put pieces one after the other. Where two meet at an angle, there are two samples with the same length. */
export function join(pieces) {
  const out = [];
  for (const piece of pieces) {
    const from = out.at(-1)?.s ?? 0, flip = out.length && dot(out.at(-1).n, piece[0].n) < 0;
    for (const p of piece) out.push({ ...p, s: p.s + from, n: flip ? scale(p.n, -1) : p.n });
  }
  return out;
}

/** Geodesic triangle, counterclockwise around its inside. Returns { samples, sides }, or null. */
export function triangle(surface, corners, guesses = []) {
  const sides = [0, 1, 2].map((k) => connect(surface, corners[k], corners[(k + 1) % 3], guesses[k]));
  if (sides.some((side) => !side)) return null;
  const make = (order) => join(order.map(([from, side]) => geodesic(surface, corners[from], direction(surface, corners[from], side.angle), side.length).samples));
  const samples = make(sides.map((side, k) => [k, side]));
  // Around the inside the corners turn to the left. The other way round, take the sides backwards.
  let sum = 0;
  for (let k = 0; k < samples.length; k++) {
    const next = samples[(k + 1) % samples.length];
    if (k === samples.length - 1 || next.s === samples[k].s) sum += angleBetween(samples[k].T, next.T, samples[k].n);
  }
  if (sum > 0) return { samples, sides };
  const back = [...samples].reverse(), total = samples.at(-1).s;
  return { samples: back.map((p) => ({ ...p, T: scale(p.T, -1), s: total - p.s })), sides };
}

// ------------------------------------------------------------- drawn by hand

/** A smooth line through points given by their coordinates */
export function through(surface, points, closed) {
  let list = points.map((q) => ({ q, r: surface.place(...q) })).filter((p, k, all) => !k || distance(p.r, all[k - 1].r) > 1e-4 * surface.size);
  if (closed && list.length > 2 && distance(list[0].r, list.at(-1).r) < surface.size / 50) list = list.slice(0, -1);
  if (list.length < 2) return null;
  if (list.length < 3) closed = false;
  const n = list.length, pick = (k) => (closed ? list[(k + n) % n] : list[max(0, min(n - 1, k))]);
  for (let round = 0; round < 3; round++) list = list.map((p, k) => (!closed && (k === 0 || k === n - 1) ? p : { q: p.q, r: add(scale(p.r, 0.5), scale(add(pick(k - 1).r, pick(k + 1).r), 0.25)) }));
  // Between the points a smooth curve in space, and then the nearest point of the surface
  const out = [], step = surface.size / 110, pieces = closed ? n : n - 1;
  let q = list[0].q;
  const put = (x) => {
    q = surface.nearest(x, q);
    const r = surface.place(...q);
    if (!out.length || distance(r, out.at(-1).r) > 0.2 * step) out.push({ q, r });
  };
  for (let k = 0; k < pieces; k++) {
    const [a, b, c, d] = [pick(k - 1).r, pick(k).r, pick(k + 1).r, pick(k + 2).r], m = max(1, ceil(distance(b, c) / step));
    for (let j = 0; j < m; j++) {
      const t = j / m, w = [-t + 2 * t * t - t ** 3, 2 - 5 * t * t + 3 * t ** 3, t + 4 * t * t - 3 * t ** 3, t ** 3 - t * t];
      put([0, 1, 2].map((i) => 0.5 * (w[0] * a[i] + w[1] * b[i] + w[2] * c[i] + w[3] * d[i])));
    }
  }
  if (closed) out.push({ ...out[0] });
  else put(list.at(-1).r);
  if (out.length < 4) return null;
  const last = out.length - 1, samples = [];
  for (let k = 0; k <= last; k++) {
    const before = k ? out[k - 1] : closed ? out[last - 1] : null, after = k < last ? out[k + 1] : closed ? out[1] : null, here = out[k];
    const T = before && after ? unit(sub(after.r, before.r)) : sub((after ?? here).r, (before ?? here).r);
    samples.push(sample(surface, here.q, T, 0, samples.at(-1)));
  }
  return measure(samples);
}

/** The direction that a tangent vector gets when it is carried from one point straight to another one close by */
export const carry = (surface, T, from, to) => {
  const a = surface.normal(...from), b = surface.normal(...to), t = align(T, a, dot(a, b) < 0 ? scale(b, -1) : b), flat = flatten(t, b);
  return norm(flat) > 1e-9 ? unit(flat) : beside(b);
};
