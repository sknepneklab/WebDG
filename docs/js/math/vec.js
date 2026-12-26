// Vectors in space, as lists of three numbers.

export const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const scale = (a, f) => [a[0] * f, a[1] * f, a[2] * f];
/** a + f b */
export const along = (a, b, f) => [a[0] + f * b[0], a[1] + f * b[1], a[2] + f * b[2]];
/** x a + y b */
export const mix = (a, x, b, y) => [x * a[0] + y * b[0], x * a[1] + y * b[1], x * a[2] + y * b[2]];
export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const norm = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
export const unit = (a) => { const l = norm(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
export const distance = (a, b) => norm(sub(a, b));

/** The part of a that is perpendicular to the unit vector n */
export const flatten = (a, n) => along(a, n, -dot(a, n));

/** Any unit vector that is perpendicular to the unit vector n */
export const beside = (n) => unit(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));

/** Turn a, which is perpendicular to the unit vector n, around n. */
export const turn = (a, n, angle) => mix(a, Math.cos(angle), cross(n, a), Math.sin(angle));

/** Turn v by the smallest rotation that takes the unit vector from to the unit vector to. */
export function align(v, from, to) {
  const sum = add(from, to), c = 1 + dot(from, to);
  if (c < 1e-9) return [...v];
  const f = dot(sum, v) / c, g = 2 * dot(from, v);
  return [v[0] - f * sum[0] + g * to[0], v[1] - f * sum[1] + g * to[1], v[2] - f * sum[2] + g * to[2]];
}

/** Angle from a to b, both perpendicular to the unit vector n, counterclockwise when n points to the viewer */
export const angleBetween = (a, b, n) => Math.atan2(dot(cross(a, b), n), dot(a, b));

/** The same angle, shifted by full turns so that it is as close as possible to another one */
export const nearest = (angle, other, period = 2 * Math.PI) => angle - period * Math.round((angle - other) / period);

/** An angle between -pi and pi */
export const principal = (angle) => nearest(angle, 0);
