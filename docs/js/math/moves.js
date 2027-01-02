// Small loops of moves of a frame, and what they leave over.
//
// A zweibein can make three moves: H1 and H2 carry it along its own first or second axis, on a geodesic and without turning,
// and V turns it on the spot. Do one move, then another, undo the first, and undo the second. For small moves of the sizes a
// and b, what is left over is a b times the Lie bracket of the two:
//
//   [H1, H2] = K V,   [V, H1] = H2,   [V, H2] = −H1
//
// So where the Gaussian curvature K is the same everywhere, the three make up a Lie algebra, and K is one of its structure
// constants: so(3) for K > 0, se(2) for K = 0, and sl(2, R) for K < 0.

import { geodesic } from './paths.js';
import { align, angleBetween, cross, dot, flatten, scale, sub, turn, unit } from './vec.js';

/** The loops that can be chosen. limit: the bracket as [along H1, along H2, along V], at a point with the curvature K */
export const LOOPS = {
  h1h2: { moves: ['H1', 'H2'], label: 'H₁ and H₂: along the two axes', bracket: '[<i>H</i><sub>1</sub>, <i>H</i><sub>2</sub>] = <i>KV</i>', limit: (K) => [0, 0, K] },
  vh1: { moves: ['V', 'H1'], label: 'V and H₁: turn, and along e₁', bracket: '[<i>V</i>, <i>H</i><sub>1</sub>] = <i>H</i><sub>2</sub>', limit: () => [0, 1, 0] },
  vh2: { moves: ['V', 'H2'], label: 'V and H₂: turn, and along e₂', bracket: '[<i>V</i>, <i>H</i><sub>2</sub>] = −<i>H</i><sub>1</sub>', limit: () => [-1, 0, 0] },
};

/**
 * Move a frame around a loop. T: its first axis at the start; side: length of the moves along the axes; swing: angle of the turns.
 * Returns { samples, turned, legs, first, last }, or null if the loop does not fit on the surface.
 *   turned   how far the frame has turned on the spot, at every sample
 *   legs     the four moves: { move, sign, at: where its name belongs, aside: a direction away from the loop, end: the frame after it }
 *   first, last   the frame before and after: { q, r, n, e1 }
 */
export function loop(surface, q, T, kind, side, swing) {
  const [a, b] = LOOPS[kind].moves, samples = [], turned = [], legs = [], n0 = surface.normal(...q), first = { q, r: surface.place(...q), n: n0, e1: unit(flatten(T, n0)), s: 0 };
  let here = first, angle = 0;
  const stay = () => {                                       // where a turn begins or ends without a line before or after it
    samples.push({ q: here.q, r: here.r, n: here.n, s: here.s, T: here.e1 });
    turned.push(angle);
  };
  for (const [k, [move, sign]] of [[a, 1], [b, 1], [a, -1], [b, -1]].entries()) {
    const { n, e1, s } = here, e2 = cross(n, e1);
    if (move === 'V') {
      if (!k) stay();
      angle += sign * swing;
      here = { ...here, e1: turn(e1, n, sign * swing) };
      if (k === 3) stay();
      legs.push({ move, sign, at: here.r, aside: scale(e2, -1), end: here });
      continue;
    }
    const way = scale(move === 'H1' ? e1 : e2, sign), line = geodesic(surface, here.q, way, side);
    if (line.stopped) return null;
    const flip = dot(line.samples[0].n, n) < 0, list = line.samples.map((p) => ({ ...p, n: flip ? scale(p.n, -1) : p.n, s: p.s + s }));
    for (const p of list) {
      samples.push(p);
      turned.push(angle);
    }
    const end = list.at(-1), middle = list[list.length >> 1];
    here = { q: end.q, r: end.r, n: end.n, s: end.s, e1: turn(end.T, end.n, angleBetween(way, e1, n)) };     // the angle to a geodesic stays
    legs.push({ move, sign, at: middle.r, aside: cross(middle.T, middle.n), end: here });
  }
  return { samples, turned, legs, first, last: here };
}

/** What a loop leaves over: how far the frame is from its start, along its own axes, and by how much it is turned */
export function leftOver({ first, last }) {
  const { n, e1 } = first, gap = sub(last.r, first.r);
  return [dot(gap, e1), dot(gap, cross(n, e1)), angleBetween(e1, unit(flatten(align(last.e1, last.n, n), n)), n)];
}

/** The Lie algebra that the three moves make up, from the smallest and largest Gaussian curvature of a surface with this size, or null */
export function algebraOf(low, high, size) {
  const K = (low + high) / 2;
  if (!(high - low < 1e-4 * (Math.abs(K) + 1 / size ** 2))) return null;
  return Math.abs(K) * size ** 2 < 1e-6 ? 'se(2)' : K > 0 ? 'so(3)' : 'sl(2, ℝ)';
}

/** The same, divided by the size of the two moves, so that the bracket is what it goes to for small loops */
export function bracketOf(surface, q, T, kind, side, swing) {
  const line = loop(surface, q, T, kind, side, swing), size = kind === 'h1h2' ? side * side : side * swing;
  return line && leftOver(line).map((x) => x / size);
}
