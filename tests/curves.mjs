// The mathematics of curves in space against exact results.
//
//   node tests/curves.mjs [group ...]

import { Curve } from '../docs/js/math/curve.js';
import { CURVES } from '../docs/js/math/curves.js';
import { cross, distance, dot, norm, principal, scale, sub } from '../docs/js/math/vec.js';
import { near, ok, refused, runGroups } from './common.mjs';

const { PI, abs, cos, hypot, sin } = Math;
const curveOf = (name, set = {}) => { const { formulas, range, parameters } = CURVES[name];  return new Curve({ formulas, range, parameters: { ...Object.fromEntries(Object.entries(parameters).map(([key, p]) => [key, p.value])), ...set } }); };
const named = Object.keys(CURVES).filter((name) => !CURVES[name].own);

await runGroups({
  helix() {
    const a = 1, b = 0.25, c = hypot(a, b), h = curveOf('helix', { a, b });
    near(h.length, 6 * PI * c, 1e-9, 'length');
    for (const s of [0, 3.3, 11]) {
      const p = h.at(s), [T, N, B] = Curve.frenet(p);
      near(p.kappa, a / (c * c), 1e-9, 'curvature');
      near(p.tau, b / (c * c), 1e-9, 'torsion');
      near(norm(sub(N, [-cos(p.t), -sin(p.t), 0])), 0, 1e-6, 'N points to the axis');
      near(norm(sub(cross(T, N), B)), 0, 1e-9, 'right-handed');
    }
    near(h.samples.at(-1).angle, (b / (c * c)) * h.length, 1e-6, 'the angle to the parallel frame is the torsion times the length');
    ok(curveOf('helix', { b: -0.25 }).at(1).tau < 0, 'a left-handed screw');
  },

  equations() {                                             // Frenet and Serret, by differences
    for (const name of named) {
      const c = curveOf(name), h = 0.004 * c.size;
      for (const f of [0.13, 0.37, 0.81]) {
        const s = f * c.length, p = c.at(s), F = Curve.frenet(p), a = c.at(s - h), b = c.at(s + h), A = Curve.frenet(a), B = Curve.frenet(b);
        const rate = (k) => scale(sub(B[k], A[k]), 1 / (2 * h)), size = 1 + p.kappa + abs(p.tau), small = 2e-3 * size ** 3;
        near(norm(sub(rate(0), scale(F[1], p.kappa))), 0, small, `${name}: dT/ds = κ N`);
        near(norm(sub(rate(2), scale(F[1], -p.tau))), 0, small, `${name}: dB/ds = −τ N`);
        const [P, Q] = [Curve.parallel(a), Curve.parallel(b)].map((x) => x[1]), dP = scale(sub(Q, P), 1 / (2 * h));
        near(dot(dP, cross(p.T, p.P)), 0, small, `${name}: the parallel frame does not turn around T`);
      }
      const last = c.samples.at(-1);
      if (name !== 'bend') near(last.angle - c.samples[0].angle, last.twist, 2e-3, `${name}: angle between the frames`);
    }
  },

  closed() {
    for (const name of ['circle', 'knot', 'eight', 'crown', 'viviani']) {
      const c = curveOf(name), { torsion, gap, writhe } = c.totals;
      ok(c.closed, `${name} is closed`);
      ok(c.totals.curvature > 2 * PI - 1e-6, `${name}: the total curvature is at least 2π (Fenchel)`);
      near(principal(gap + 2 * PI * torsion), 0, 2e-3, `${name}: the parallel frame misses itself by the total torsion`);
      const link = torsion + writhe;
      near(link, Math.round(link), 0.01, `${name}: twist and writhe add up to a whole number (Călugăreanu, White and Fuller)`);
    }
    near(curveOf('circle').totals.curvature, 2 * PI, 1e-9, 'a circle');
    ok(abs(curveOf('eight').totals.writhe) < 0.1, 'the figure-eight knot has hardly any writhe');
    ok(curveOf('knot').totals.curvature > 4 * PI, 'a knot has more than 4π (Fáry and Milnor)');
    ok(curveOf('knot').totals.writhe > 3, 'this trefoil is right-handed');
    ok(!curveOf('helix').closed, 'a helix is not closed');
  },

  natural() {
    const helix = new Curve({ formulas: { kappa: 'a', tau: 'b' }, range: ['0', '20'], parameters: { a: 0.8, b: 0.3 } }), c2 = 0.8 ** 2 + 0.3 ** 2, along = 0.3 / Math.sqrt(c2);
    near(distance(helix.samples[0].r, helix.at((2 * PI) / Math.sqrt(c2)).r), (2 * PI * along) / Math.sqrt(c2), 1e-6, 'constant curvature and torsion make a helix');
    const circle = new Curve({ formulas: { kappa: '1', tau: '0' }, range: ['0', '2*pi'], parameters: {} });
    ok(circle.closed, 'constant curvature makes a circle');
    const known = curveOf('crown'), again = new Curve({ formulas: { kappa: 'cos(s)', tau: '0' }, range: ['0', '6'], parameters: {} });
    ok(known.length > 0 && again.samples.every((p) => p.kappa >= 0), 'curvature is never negative');
  },

  straight() {
    const line = new Curve({ formulas: { x: 't', y: '2*t', z: '1' }, range: ['0', '1'], parameters: {} });
    ok(Curve.frenet(line.at(0.3)) === null, 'a straight line has no Frenet frame');
    ok(abs(dot(Curve.parallel(line.at(0.3))[1], line.at(0.3).T)) < 1e-12, 'but a parallel one');
    const bend = curveOf('bend'), [a, b] = [0.48, 0.52].map((f) => bend.at(f * bend.length));
    ok(dot(Curve.frenet(a)[1], Curve.frenet(b)[1]) < -0.9, 'N jumps in the middle of an S-bend');
    ok(dot(Curve.parallel(a)[1], Curve.parallel(b)[1]) > 0.9, 'the parallel frame does not');
    ok(refused(() => new Curve({ formulas: { x: 't^2', y: 't^2', z: '0' }, range: ['-1', '1'], parameters: {} })), 'a curve that stands still is refused');
  },
});
