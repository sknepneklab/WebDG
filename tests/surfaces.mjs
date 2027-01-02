// The mathematics of surfaces against exact results.
//
//   node tests/surfaces.mjs [group ...]

import { Lift } from '../docs/js/math/bundle.js';
import { compileMap, pretty, valueOf } from '../docs/js/math/formula.js';
import { LOOPS, algebraOf, bracketOf, leftOver, loop } from '../docs/js/math/moves.js';
import { FIELDS, angleOf, circle, connect, coordinateLine, direction, geodesic, join, march, reach, through, triangle } from '../docs/js/math/paths.js';
import { Turning, after, angleOfTurn, apply, axisAt, inBall, inverse, motionOf, pathInBall, spin } from '../docs/js/math/rotation.js';
import { Surface } from '../docs/js/math/surface.js';
import { SURFACES } from '../docs/js/math/surfaces.js';
import { Path } from '../docs/js/math/transport.js';
import { add, cross, distance, dot, norm, principal, scale, sub, unit } from '../docs/js/math/vec.js';
import { near, ok, refused, runGroups, surfaceOf } from './common.mjs';

const { PI, abs, cos, cosh, sin, sqrt, tanh } = Math, TURN = 2 * PI;
const named = Object.keys(SURFACES).filter((name) => !SURFACES[name].own);
const inside = (s, f, g) => [s.low[0] + f * s.span[0], s.low[1] + g * s.span[1]];
const spots = [[0.21, 0.33], [0.48, 0.71], [0.77, 0.12]];

await runGroups({
  formulas() {
    for (const [text, value] of [['1 + 2*3', 7], ['2^3^2', 512], ['-2^2', -4], ['6/2*3', 9], ['2 pi', TURN], ['2(1+1)(3)', 12], ['2^-1', 0.5], ['a b', 6], ['sin(pi/2) + ln(exp(3))', 4], ['a−b·2', -4], ['b²', 9], ['.5e1', 5]]) near(valueOf(text, { a: 2, b: 3 }), value, 1e-12, text);
    for (const text of ['', '1 +', 'sin u', 'foo(2)', '(1', '1)', 'a $ b', 'constructor', 'alert(1)', 'u.v', '2**']) ok(refused(() => valueOf(text, { a: 1 })), `“${text}” is refused`);
    const f = 'exp(-u^2)*sin(3*v) + sqrt(1 + u^2*v^2)/cosh(u) + abs(u - 5)^1.5 + atan(u*v) + tanh(v)^3 + log(2 + cos(u)) + u^(v + 1) + asin(u/9) + tan(v/4) + acos(v/8) + sinh(u*v)', map = compileMap({ x: f, y: 'u*v', z: 'a*u' }, ['u', 'v'], ['a'], 2), at = (u, v) => { const o = []; map(u, v, [3], o); return o; };
    const h = 1e-4, u = 0.7, v = 0.4, o = at(u, v), d = (g) => g;
    near(o[3], (at(u + h, v)[0] - at(u - h, v)[0]) / (2 * h), 1e-6, 'derivative in u');
    near(o[6], (at(u, v + h)[0] - at(u, v - h)[0]) / (2 * h), 1e-6, 'derivative in v');
    near(o[9], (at(u + h, v)[3] - at(u - h, v)[3]) / (2 * h), 1e-6, 'second derivative in u');
    near(o[12], (at(u, v + h)[3] - at(u, v - h)[3]) / (2 * h), 1e-6, 'mixed derivative');
    near(o[15], (at(u, v + h)[6] - at(u, v - h)[6]) / (2 * h), 1e-6, 'second derivative in v');
    ok(pretty('(R + r*cos(v))^2*pi') === '(<i>R</i> + <i>r</i> cos(<i>v</i>))<sup>2</sup> π', `pretty: ${pretty('(R + r*cos(v))^2*pi')}`);
    ok(pretty('u^(n+1)/2').includes('<sup>(<i>n</i> + 1)</sup>/2'), 'a power in brackets');
  },

  edges() {
    const kinds = (name, p) => surfaceOf(name, p).edges.flat().join(' ');
    for (const [name, expected, p] of [['sphere', 'pole pole wrap wrap'], ['ellipsoid', 'pole pole wrap wrap'], ['torus', 'wrap wrap wrap wrap'], ['redcell', 'pole pole wrap wrap'], ['peanut', 'pole pole wrap wrap'], ['waves', 'pole pole wrap wrap'], ['klein', 'twist twist wrap wrap'],
      ['moebius', 'twist twist open open'], ['sheet', 'open open open open'], ['cylinder', 'wrap wrap open open'], ['cone', 'tip open wrap wrap'], ['helicoid', 'wrap wrap open open'], ['helicoid', 'open open open open', { A: 40 }], ['hyperboloid', 'wrap wrap open open'], ['pseudosphere', 'open open wrap wrap']]) ok(kinds(name, p) === expected, `${name}: ${kinds(name, p)}`);
    for (const name of named) {
      const s = surfaceOf(name);
      for (const f of [-0.02, 1.02]) for (const g of [0.3, 0.8]) for (const q of [inside(s, f, g), inside(s, g, f)]) {
        const c = s.canonical(q);
        if (!c.outside) near(distance(s.place(...q), s.place(...c.q)), 0, 1e-9, `${name}: the same point inside the domain`);
      }
    }
  },

  curvature() {
    const at = (name, f, g, p) => { const s = surfaceOf(name, p);  return s.at(...inside(s, f, g)); };
    for (const [f, g] of spots) {
      const p = at('sphere', f, g, { R: 2 });
      near(p.K, 0.25, 1e-12, 'K of a sphere');
      near(p.H, 0.5, 1e-12, 'H of a sphere, positive with the normal outwards');
      ok(dot(p.n, p.r) > 0, 'the normal of a sphere points outwards');
      const t = at('torus', f, g), c = cos(t.v);
      near(t.K, c / (0.6 * (1.5 + 0.6 * c)), 1e-12, 'K of a torus');
      near(t.H, (1 / 0.6 + c / (1.5 + 0.6 * c)) / 2, 1e-12, 'H of a torus');
      near(at('pseudosphere', f, g).K, -1 / 1.69, 1e-9, 'K of the pseudosphere');
      for (const name of ['sheet', 'cylinder', 'cone']) near(at(name, f, g).K, 0, 1e-12, `K of ${name}`);
      for (const [name, p2] of [['enneper'], ['helicoid', { A: 0 }], ['helicoid', { A: 50 }], ['helicoid', { A: 90 }]]) near(at(name, f, g, p2).H, 0, 1e-12, `H of ${name}`);
      const flipped = surfaceOf('torus', {}, true).at(t.u, t.v);
      near(flipped.H, -t.H, 1e-12, 'the other normal changes the sign of H');
      near(flipped.K, t.K, 1e-12, 'but not of K');
      near(flipped.k1, -t.k2, 1e-12, 'and the principal curvatures change places');
    }
    near(surfaceOf('quadric').at(0, 0).k1, 0.9, 1e-12, 'first curvature of the saddle');
    near(surfaceOf('quadric').at(0, 0).k2, -0.9, 1e-12, 'second curvature of the saddle');
    for (const name of named) {                                // definitions, by differences of the normal
      const s = surfaceOf(name);
      for (const [f, g] of spots) {
        const q = inside(s, f, g), p = s.at(...q), h = 1e-5;
        near(p.K, p.k1 * p.k2, 1e-9 * (1 + abs(p.K)), `${name}: K = k1 k2`);
        for (const [k, d] of [[p.k1, p.d1], [p.k2, p.d2]]) {
          const [a, b] = s.components(d, p.ru, p.rv), dn = scale(sub(s.normal(q[0] + h * a, q[1] + h * b), s.normal(q[0] - h * a, q[1] - h * b)), 1 / (2 * h));
          near(norm(sub(dn, scale(d, k))), 0, 1e-6 * (1 + abs(k)), `${name}: dn = k d along a principal direction`);
        }
        const e = 1e-5, g11 = (x, y) => { const [, a] = s.jet(x, y);  return dot(a, a); }, lowered = p.g[0][0] * p.gamma[0][0][0] + p.g[0][1] * p.gamma[1][0][0];
        near(lowered, (g11(q[0] + e, q[1]) - g11(q[0] - e, q[1])) / (4 * e), 1e-5 * (1 + abs(lowered)), `${name}: Christoffel symbol from the metric`);
      }
    }
    const pole = surfaceOf('sphere').at(0, 1);
    near(pole.K, 1, 1e-8, 'K at the pole of a sphere');
    near(surfaceOf('redcell').at(0, 0).K, surfaceOf('redcell').at(1e-3, 2).K, 1e-3, 'K at the pole of a red blood cell');
    const m = surfaceOf('waves').mesh(40, 40);
    ok(m.values.gauss.every(Number.isFinite) && m.normals.every(Number.isFinite), 'everything is finite, also at the poles');
  },

  geodesics() {
    const S = surfaceOf('sphere');
    for (const angle of [0, 0.4, PI / 2, PI]) for (const q of [[1.1, 2], [0.02, 1], [3.1, 6.2]]) {          // great circles, also through the poles
      const T = direction(S, q, angle), r = S.place(...q), { samples, stopped } = geodesic(S, q, T, TURN);
      ok(!stopped, 'nothing stops a great circle');
      near(Math.max(...samples.map((p) => distance(p.r, r.map((x, i) => x * cos(p.s) + T[i] * sin(p.s))))), 0, 1e-6, `great circle from ${q} at ${angle.toFixed(1)}`);
    }
    const T = surfaceOf('torus');                                 // the constant of Clairaut
    for (const angle of [0.3, 1.2, 2.5]) {
      const { samples } = geodesic(T, [1, 0.5], direction(T, [1, 0.5], angle), 30), clairaut = (p) => p.r[0] * p.T[1] - p.r[1] * p.T[0];
      near(Math.max(...samples.map((p) => abs(clairaut(p) - clairaut(samples[0])))), 0, 2e-6, 'Clairaut’s constant on a torus');
    }
    const E = surfaceOf('ellipsoid'), there = geodesic(E, [1, 2], direction(E, [1, 2], 0.7), 12).samples.at(-1), back = geodesic(E, there.q, scale(there.T, -1), 12).samples.at(-1);
    near(distance(back.r, E.place(1, 2)), 0, 1e-5, 'there and back on an ellipsoid');
    const B = surfaceOf('sheet', { c: 0.9 }), line = geodesic(B, [-1, -1], direction(B, [-1, -1], 0.5), 1.5).samples.at(-1);
    near(line.q[0], -1 + 1.5 * cos(0.5), 1e-7, 'a straight line on a bent sheet, u');
    near(line.q[1], -1 + 1.5 * sin(0.5), 1e-7, 'a straight line on a bent sheet, v');
    const out = geodesic(B, [0, 0], direction(B, [0, 0], 0), 9);
    ok(out.stopped === 'edge', 'a geodesic stops at the edge');
    near(out.samples.at(-1).s, 2, 1e-7, 'exactly there');
    const C = surfaceOf('cone', { q: 0.5 }), passed = geodesic(C, [1, 0], direction(C, [1, 0], 3.0), 1.8);     // unrolled: a straight line that passes the tip
    const x = 1 + 1.8 * cos(3), y = 1.8 * sin(3);
    near(passed.samples.at(-1).q[0], Math.hypot(x, y), 1e-6, 'past the tip of a cone');
    for (const A of [0, 45, 90]) {
      const s = surfaceOf('helicoid', { A }), end = geodesic(s, [-1, -0.8], direction(s, [-1, -0.8], 0.6), 2.5).samples.at(-1);
      near(end.q[0], geodesic(surfaceOf('helicoid', { A: 10 }), [-1, -0.8], direction(surfaceOf('helicoid', { A: 10 }), [-1, -0.8], 0.6), 2.5).samples.at(-1).q[0], 1e-7, 'bending does not change geodesics');
    }
    // no jumps, in particular not over an edge: a chord is never longer than the line
    for (const name of named) {
      const s = surfaceOf(name);
      for (const [f, g] of spots) for (let k = 0; k < 8; k++) {
        const q = inside(s, f, g), { samples, stopped } = geodesic(s, q, direction(s, q, (k * PI) / 4 + 0.1), 1.5 * s.size);
        for (let i = 1; i < samples.length; i++) if (distance(samples[i].r, samples[i - 1].r) > 1.002 * (samples[i].s - samples[i - 1].s) + 1e-9) { ok(false, `${name}: a jump on the geodesic ${k} from ${q}`);  break; }
        if (stopped) ok([0, 1].some((i) => !s.wraps(i) && Math.min(abs(samples.at(-1).q[i] - s.low[i]), abs(samples.at(-1).q[i] - s.high[i])) < 1e-5 * s.span[i]), `${name}: a geodesic ends at ${samples.at(-1).q}, which is no edge`);
      }
    }
    const P = surfaceOf('pseudosphere', { R: 1 });               // here a step could come down on the other side of the rim
    for (let length = 0.7; length < 1.2; length += 0.004) { const g = geodesic(P, [0.75, 1.3], direction(P, [0.75, 1.3], -PI / 2), length);  ok(g.stopped ? abs(g.samples.at(-1).q[0] - 0.05) < 1e-6 : length < 0.75, `the rim stops a line of the length ${length}`); }
    const M = surfaceOf('moebius'), around = new Path(M, coordinateLine(M, [0, 0], 0, TURN));
    ok(around.closed && around.reversed && around.holonomy === null, 'once around a Möbius strip');
  },

  transport() {
    const S = surfaceOf('sphere');
    for (const u of [0.3, 1.0, PI / 2, 2.4]) {                    // circles of latitude, as in Foucault’s pendulum
      const path = new Path(S, coordinateLine(S, [u, 0.4], 1, TURN));
      near(path.length, TURN * sin(u), 1e-9, 'length of a circle of latitude');
      ok(path.closed, 'it is closed');
      near(principal(path.holonomy - TURN * (1 - cos(u))), 0, 1e-6, `holonomy at ${u}`);
      near(path.inside.curvature, TURN * (1 - cos(u)), 1e-6, 'curvature inside');
      near(path.inside.area, TURN * (1 - cos(u)), 1e-6, 'area inside');
      near(path.turning.smooth + path.inside.curvature, TURN, 2e-4, 'Gauss and Bonnet');
      near(path.rates[40].geodesic, cos(u) / sin(u), 1e-3 * (1 + 1 / sin(u)), 'geodesic curvature of a circle of latitude');
      near(path.rates[40].normal, 1, 1e-9, 'its normal curvature');
    }
    const flipped = new Path(surfaceOf('sphere', {}, true), coordinateLine(S, [1, 0.4], 1, TURN).map((p) => ({ ...p, n: scale(p.n, -1) })));
    near(principal(flipped.holonomy - flipped.inside.curvature), 0, 2e-4, 'the same with the other normal');
    const other = new Path(S, coordinateLine(S, [1, 0.4], 1, -TURN));
    near(principal(other.holonomy - other.inside.curvature), 0, 2e-4, 'and the other way round');
    for (const name of ['torus', 'bump', 'ellipsoid', 'eggbox']) {
      const s = surfaceOf(name), [u, v] = inside(s, 0.4, 0.3), d = s.span.map((x) => 0.2 * x), box = new Path(s, join([coordinateLine(s, [u, v], 0, d[0]), coordinateLine(s, [u + d[0], v], 1, d[1]), coordinateLine(s, [u + d[0], v + d[1]], 0, -d[0]), coordinateLine(s, [u, v + d[1]], 1, -d[1])]));
      ok(box.closed && box.turning.angles.length === 4, `${name}: a closed line with four corners`);
      near(principal(box.holonomy - box.inside.curvature), 0, 3e-4, `${name}: holonomy and curvature inside`);
      near(box.turning.smooth + box.turning.corners + box.inside.curvature, TURN, 3e-4, `${name}: Gauss and Bonnet`);
    }
    const T = surfaceOf('torus');
    ok(new Path(T, coordinateLine(T, [0, 1], 0, TURN)).inside === null, 'a circle around a torus has no inside');
    near(new Path(T, coordinateLine(T, [0, 1], 0, TURN)).holonomy, -principal(TURN * sin(1)), 1e-6, 'but it has a holonomy');
    const C = surfaceOf('cone'), round = new Path(C, coordinateLine(C, [1.3, 0], 1, TURN));
    near(round.holonomy, TURN / 6, 1e-6, 'around the tip of a cone with a sector of 60° missing');
    const g = new Path(T, geodesic(T, [1, 0.5], direction(T, [1, 0.5], 1.1), 12).samples);
    near(Math.max(...g.samples.map((p) => abs(p.heading))), 0, 1e-6, 'a geodesic carries its own tangent along');
    near(Math.max(...g.samples.map((p) => abs(p.flat[1]))), 0, 1e-5, 'and is rolled out to a straight line');
    ok(g.samples.every((p) => abs(dot(p.P, p.n)) < 1e-12 && abs(norm(p.P) - 1) < 1e-12), 'the vector stays tangent and keeps its length');
    const v = Path.carried(g.at(5), 0.8);                         // dV/ds has no part in the tangent plane
    const dv = scale(sub(Path.carried(g.at(5.01), 0.8), Path.carried(g.at(4.99), 0.8)), 50), here = g.at(5);
    near(norm(sub(dv, scale(here.n, dot(dv, here.n)))), 0, 1e-4, 'the change of a transported vector is along the normal');
    ok(abs(dot(v, here.n)) < 1e-12, 'at any place');
  },

  frames() {
    const S = surfaceOf('torus'), path = new Path(S, march(S, [0.4, 0.9], direction(S, [0.4, 0.9], 0.6), { length: 4, step: 0.01, field: FIELDS.course(S, 0.6) }).samples);
    for (const kind of ['parallel', 'darboux', 'coordinate', 'principal', 'frenet']) for (const s of [0, 1.234, 4]) {
      const f = path.frame(path.at(s), kind, 0.3);
      ok(f.every((e) => abs(norm(e) - 1) < 1e-9) && abs(dot(f[0], f[1])) < 1e-9 && norm(sub(cross(f[0], f[1]), f[2])) < 1e-9, `${kind}: right-handed and orthonormal`);
    }
    const s = 2.2, here = path.at(s), rate = path.rates[here.index], d = path.motion(s, 'darboux');
    near(d.going[0], 1, 1e-9, 'the frame of Darboux goes along its first axis');
    near(d.turning[2], rate.geodesic, 2e-3, 'turning around n is the geodesic curvature');
    near(d.turning[1], rate.normal, 2e-3, 'turning around the second axis is the normal curvature');
    near(d.turning[0], rate.torsion * -1, 2e-3, 'turning around the tangent is minus the torsion of the surface');
    near(path.motion(s, 'parallel').turning[2], 0, 1e-4, 'the parallel frame does not turn around n');
    const f = path.motion(s, 'frenet');
    near(f.turning[1], 0, 2e-3, 'the frame of Frenet does not turn around N');
    near(f.turning[2] ** 2, rate.geodesic ** 2 + rate.normal ** 2, 5e-3, 'curvature in space from the two on the surface');
  },

  bundle() {
    const T = surfaceOf('torus'), course = new Path(T, march(T, [0.4, 0.9], direction(T, [0.4, 0.9], 0.6), { length: 4, step: 0.01, field: FIELDS.course(T, 0.6) }).samples), kinds = ['parallel', 'darboux', 'turning', 'coordinate', 'principal'];
    // the vertical part of the motion, ω, against numbers that are found without it
    for (const k of [40, 150, 333]) {
      const here = course.samples[k], p = T.at(...here.q), s = here.s, step = (i) => (course.samples[k + 1].q[i] - course.samples[k - 1].q[i]) / (course.samples[k + 1].s - course.samples[k - 1].s);
      near(new Lift(course, 'darboux').rate(s), course.rates[k].geodesic, 5e-3, 'ω of the frame of Darboux is the geodesic curvature');
      const area = Math.sqrt(p.g[0][0] * p.g[1][1] - p.g[0][1] ** 2), spin = T.sign * (area / p.g[0][0]) * (p.gamma[1][0][0] * step(0) + p.gamma[1][0][1] * step(1));
      near(new Lift(course, 'coordinate').rate(s), spin, 5e-3, 'ω of the frame from the coordinates is the spin connection, from the Christoffel symbols');
      near(new Lift(course, 'turning', { whole: 3 }).rate(s), 3 / course.length, 1e-9, 'ω of a frame that turns steadily');
      near(new Lift(course, 'parallel').rate(s), 0, 0, 'ω of a frame that is carried along');
      for (const kind of kinds) {
        const lift = new Lift(course, kind, { whole: 3 }), h = 1e-3, [a, b] = [s - h, s + h].map((x) => lift.frame(course.at(x), 0.4)[0]), e = lift.frame(course.at(s), 0.4);
        near(dot(e[1], scale(sub(b, a), 1 / (2 * h))), lift.rate(s), 1e-2, `${kind}: ω is e2 · de1/ds`);
      }
    }
    for (const kind of kinds) {
      const lift = new Lift(course, kind, { whole: 3 });
      for (const s of [0, 0.7, 2.345, course.length]) { const p = course.at(s), a = lift.frame(p, 0.3)[0], b = course.frame(p, kind, 0.3, 3)[0];  near(kind === 'principal' ? abs(dot(a, b)) : dot(a, b), 1, 1e-6, `${kind}: the same frame as without the bundle`); }
    }
    // closed lines: what a frame that comes back has gone along the fibres makes up for the holonomy
    const S = surfaceOf('sphere'), closed = [['circle of latitude', new Path(S, coordinateLine(S, [0.8, 0.3], 1, TURN)), ['darboux', 'coordinate']], ['circle', new Path(T, circle(T, [1, 1], 0.4).samples), ['darboux', 'coordinate', 'principal']], ['triangle', new Path(T, triangle(T, [[0.2, 0.3], [1.1, 0.8], [0.5, 1.6]]).samples), ['darboux', 'coordinate']]];
    for (const [name, path, list] of closed) for (const kind of list) for (const steps of [0, 7]) near(principal(new Lift(path, kind, { steps }).total + path.holonomy), 0, 1e-3, `${name}, ${kind}: back in the first fibre at the first frame`);
    near(new Lift(closed[0][1], 'darboux').total, TURN * cos(0.8), 1e-4, 'the way along the fibres on a circle of latitude');
    // on the sides of a triangle of geodesics the Darboux frame moves horizontally, and at its corners vertically
    const lift = new Lift(closed[2][1], 'darboux'), corners = lift.pieces.filter((x) => x.part === 'vertical'), sides = lift.pieces.filter((x) => x.part === 'both');
    ok(corners.length === 3 && sides.length === 3, 'three sides and three corners');
    for (const x of sides) near(x.angle[1] - x.angle[0], 0, 1e-4, 'a side is horizontal');
    near(corners.reduce((sum, x) => sum + x.angle[1] - x.angle[0], 0), closed[2][1].turning.corners, 1e-6, 'the corners are all of the vertical motion');
    // the order in time
    for (const [name, path] of closed) for (const steps of [0, 1, 5]) {
      const l = new Lift(path, 'darboux', { steps });
      let last = l.at(0), jump = 0, back = 0;
      near(last.s + abs(last.angle), 0, 1e-9, `${name}: starts at the start`);
      for (let k = 1; k <= 4000; k++) {
        const next = l.at(k / 4000);
        jump = Math.max(jump, abs(next.angle - last.angle));
        back = Math.min(back, next.s - last.s);
        if (steps) ok((next.s - last.s) * (next.angle - last.angle) === 0 || next.piece !== last.piece, `${name}: one after the other`);
        last = next;
      }
      ok(jump < 0.05 && back === 0, `${name}, ${steps} steps: no jumps (${jump}), and never back (${back})`);
      near(last.s, path.length, 1e-9, `${name}: ends at the end`);
      near(last.angle, l.total, 1e-9, `${name}: with all turns`);
      for (const s of [0.1, 0.5, 0.77].map((f) => f * path.length)) near(l.at(l.positionOf(s)).s, s, 1e-9, `${name}: the position of a place`);
    }
  },

  brackets() {
    // small loops: what is left over, divided by the size, goes to the bracket. Two sizes give the value at zero.
    const kinds = Object.keys(LOOPS);
    for (const [name, p, flip] of [['sphere', { R: 1.3 }], ['torus'], ['ellipsoid'], ['pseudosphere', { R: 1 }], ['helicoid', { A: 30 }], ['sheet'], ['monkey'], ['torus', {}, true]]) {
      const s = surfaceOf(name, p, flip), h = 0.02 * s.size;
      for (const [f, g] of spots.slice(0, 2)) for (const angle of [0.3, 2]) for (const kind of kinds) {
        const q = inside(s, f, g), T = direction(s, q, angle), [a, b] = [h, h / 2].map((t) => bracketOf(s, q, T, kind, t, t / s.size)), limit = LOOPS[kind].limit(s.at(...q).K);
        limit.forEach((x, i) => near(2 * b[i] - a[i], x, 4e-3 * Math.max(1, abs(x), 1 / s.size ** 2), `${name}${flip ? ', flipped' : ''}, ${kind}: part ${i + 1} of the bracket`));
      }
    }
    // On the unit sphere a frame is a rotation matrix, and a move along its own axes multiplies it from the right.
    const S = surfaceOf('sphere', { R: 1 }), q = [1.2, 0.8], T = direction(S, q, 0.7), columns = ({ n, e1 }) => [e1, cross(n, e1), n];
    const times = (A, B) => B.map((c) => [0, 1, 2].map((i) => A[0][i] * c[0] + A[1][i] * c[1] + A[2][i] * c[2]));
    const step = { H1: (t) => [[cos(t), 0, -sin(t)], [0, 1, 0], [sin(t), 0, cos(t)]], H2: (t) => [[1, 0, 0], [0, cos(t), -sin(t)], [0, sin(t), cos(t)]], V: (t) => [[cos(t), sin(t), 0], [-sin(t), cos(t), 0], [0, 0, 1]] };
    near(dot(S.normal(...q), S.place(...q)), 1, 1e-12, 'the normal of the sphere points outwards');
    for (const kind of kinds) for (const [side, swing] of [[0.6, 0.7], [1.3, 2.5]]) {
      const l = loop(S, q, T, kind, side, swing);
      let F = columns(l.first);
      for (const { move, sign, end } of l.legs) {
        F = times(F, step[move](sign * (move === 'V' ? swing : side)));
        columns(end).forEach((c, i) => near(distance(c, F[i]), 0, 1e-7, `${kind}: a move is a matrix from the right`));
      }
      near(distance(l.last.r, F[2]), 0, 1e-7, `${kind}: and so the frame ends where the matrices say`);
      ok(l.turned.length === l.samples.length && l.samples.every((p, i) => !i || p.s >= l.samples[i - 1].s), `${kind}: the length only grows`);
      near(l.turned.at(-1), 0, 1e-12, `${kind}: the turns on the spot are undone`);
      near(Math.max(...l.turned), kind === 'h1h2' ? 0 : swing, 1e-12, `${kind}: one turn in between`);
    }
    // In the plane: a loop of two shifts closes, and the other two can be written down.
    const B = surfaceOf('sheet', { c: 0.001 }), at = [-0.2, 0.1], [t, w] = [0.5, 0.8], of = (kind) => leftOver(loop(B, at, direction(B, at, 0.4), kind, t, w));
    for (const [kind, expected] of [['h1h2', [0, 0, 0]], ['vh1', [t * (cos(w) - 1), t * sin(w), 0]], ['vh2', [-t * sin(w), t * (cos(w) - 1), 0]]]) of(kind).forEach((x, i) => near(x, expected[i], 2e-4, `in the plane, ${kind}, part ${i + 1}`));
    ok(loop(surfaceOf('pseudosphere', { R: 1 }), [0.75, 1.3], direction(surfaceOf('pseudosphere', { R: 1 }), [0.75, 1.3], -PI / 2), 'h1h2', 0.9, 0) === null, 'a loop that leaves the surface');
    for (const [low, high, size, name] of [[1, 1, 1, 'so(3)'], [4, 4, 0.5, 'so(3)'], [0, 0, 2, 'se(2)'], [-1, -1, 1, 'sl(2, ℝ)'], [-1, 1, 1, null], [0.9, 1, 1, null], [1e-9, 1.1e-9, 1, 'se(2)']]) ok(algebraOf(low, high, size) === name, `K from ${low} to ${high}: ${algebraOf(low, high, size)}`);
  },

  rotations() {
    const a = axisAt(0.7, 2), b = axisAt(1.9, 5), v = [0.3, -1.2, 0.5];
    // the formula of Rodrigues, and the order
    for (const x of [0.3, 2, 4, -1]) near(distance(apply(spin(a, x), v), add(add(scale(v, cos(x)), scale(cross(a, v), sin(x))), scale(a, dot(a, v) * (1 - cos(x))))), 0, 1e-12, `a turn by ${x}`);
    near(distance(apply(after(spin(a, 1), spin(b, 2)), v), apply(spin(a, 1), apply(spin(b, 2), v))), 0, 1e-12, 'after(a, b) is first b, then a');
    near(distance(apply(inverse(spin(a, 1)), apply(spin(a, 1), v)), v), 0, 1e-12, 'and back');
    // the ball
    for (const x of [0.2, 3.1]) near(distance(inBall(spin(a, x)), scale(a, x)), 0, 1e-12, 'a turn is at its axis times its angle');
    for (const x of [3.2, 6]) near(distance(inBall(spin(a, x)), scale(a, x - TURN)), 0, 1e-12, 'more than half a turn is less than half a turn the other way');
    near(distance(apply(spin(a, PI), v), apply(spin(scale(a, -1), PI), v)), 0, 1e-12, 'opposite points of the surface are the same rotation');
    // small turns in both orders differ by the product of the angles, around the axis a × b
    for (const x of [0.1, 0.01]) {
      const gap = inBall(after(inverse(after(spin(b, x), spin(a, x))), after(spin(a, x), spin(b, x))));
      near(distance(scale(gap, 1 / x ** 2), cross(a, b)), 0, 1.5 * x, `the bracket of two axes is a × b, from turns by ${x}`);
    }
    // closed ways, and how often they go through the surface
    const way = (more) => motionOf({ kind: 'one', theta: 50, phi: 70, angle: 360, theta2: 90, phi2: 200, angle2: 90, order: 'ab', pull: 0, ...more });
    for (const [more, crossings] of [[{ angle: 170 }, 0], [{ angle: 190 }, 1], [{}, 1], [{ angle: 720 }, 2], [{ angle: 1080 }, 3], ...[0, 0.1, 0.3, 0.49].map((pull) => [{ kind: 'loop', pull }, 2]), ...[0.5, 0.51, 0.8, 1].map((pull) => [{ kind: 'loop', pull }, 0])]) {
      const motion = way(more), ball = pathInBall(motion), name = JSON.stringify(more);
      ok(ball.crossings === crossings, `${name}: ${ball.crossings} times through the surface instead of ${crossings}`);
      ball.points.forEach((p, i) => {
        ok(norm(p.at) < 1 + 1e-9, `${name}: inside the ball`);
        if (!i) return;
        const last = ball.points[i - 1];
        if (p.jump) near(distance(p.at, scale(last.at, -1)), 0, 0.03, `${name}: in again at the opposite point`);
        else ok(distance(p.at, last.at) < 0.06, `${name}: no other jumps`);
      });
    }
    for (const pull of [0, 0.2, 0.5, 0.77, 1]) near(distance(way({ kind: 'loop', pull }).at(1).g.slice(1), [0, 0, 0]) + abs(way({ kind: 'loop', pull }).at(1).g[0] - 1), 0, 1e-12, `two full turns are closed in SU(2) as well, pull ${pull}`);
    near(way({}).at(1).g[0], -1, 1e-12, 'one full turn is −1 in SU(2)');
    for (const theta of [10, 45, 80, 130]) for (const phi of [0, 33, 200, 270]) ok(pathInBall(way({ kind: 'loop', pull: 0.5, theta, phi })).crossings === 0, `axes at a right angle only touch the surface, ${theta}° and ${phi}°`);
    // what a motion does to a frame on the sphere
    const S = surfaceOf('sphere', { R: 1.4 }), q = [1.1, 0.6], r0 = S.place(...q), n = S.normal(...q), e1 = direction(S, q, 0.4), first = [e1, cross(n, e1), n];
    for (const more of [{ angle: 250 }, { kind: 'two', angle: 80 }, { kind: 'two', angle: 80, order: 'ba' }, { kind: 'loop', pull: 0.3 }]) {
      const motion = way(more), turning = new Turning(S, q, first, motion), name = JSON.stringify(more);
      for (const p of turning.samples) near(distance(S.place(...p.q), p.r), 0, 1e-9, `${name}: the point stays on the sphere`);
      for (const x of [0, 0.21, 0.68, 1]) {
        const { g, rate, s } = turning.at(x), F = turning.frame(g, 0.3), r = apply(g, r0);
        F.forEach((c, i) => F.forEach((d, j) => near(dot(c, d), i === j ? 1 : 0, 1e-12, `${name}: a right-angled frame`)));
        near(distance(F[2], unit(r)), 0, 1e-12, `${name}: its third axis is the normal`);
        near(turning.at(turning.positionOf(s)).s, s, 1e-9, `${name}: the position of a place`);
        if (x === 0.21 || x === 0.68) { const h = 1e-5, slope = scale(sub(apply(motion.at(x + h).g, r0), apply(motion.at(x - h).g, r0)), 1 / (2 * h));  near(distance(slope, cross(rate, r)), 0, 1e-6 * norm(slope) + 1e-6, `${name}: the velocity of a point is ω × r`); }
      }
    }
    const end = (order) => way({ kind: 'two', angle: 80, order }).at(1).g, turns = [spin(axisAt(50 * (PI / 180), 70 * (PI / 180)), 80 * (PI / 180)), spin(axisAt(PI / 2, 200 * (PI / 180)), PI / 2)];
    near(angleOfTurn(after(end('ab'), inverse(after(turns[1], turns[0])))), 0, 1e-9, 'first a, then b');
    near(angleOfTurn(after(end('ba'), inverse(after(turns[0], turns[1])))), 0, 1e-9, 'first b, then a');
    const pole = new Turning(S, q, first, motionOf({ kind: 'one', theta: q[0] * (180 / PI), phi: q[1] * (180 / PI), angle: 360 }));
    ok(pole.still && pole.at(0.3).s === 0, 'a point on the axis stays');
    near(dot(pole.frame(pole.at(0.25).g)[0], first[1]), 1, 1e-9, 'and its frame turns in its fibre');
  },

  circles() {
    const S = surfaceOf('sphere'), T = surfaceOf('torus');
    for (const R of [0.2, 1, 2]) {
      const p = new Path(S, circle(S, [1, 1], R).samples);
      near(p.length, TURN * sin(R), 1e-4, 'circumference on a sphere');
      near(p.inside.area, TURN * (1 - cos(R)), 1e-3, 'area on a sphere');
    }
    const c = new Path(T, circle(T, [1, 0.8], 0.1).samples), K = T.at(1, 0.8).K;
    near((3 * (TURN * 0.1 - c.length)) / (PI * 0.001), K, 0.02, 'Gaussian curvature from the circumference (Bertrand, Diguet and Puiseux)');
    ok(circle(surfaceOf('quadric'), [1.4, 0], 0.5) === null, 'a circle that does not fit');
  },

  triangles() {
    const S = surfaceOf('sphere'), octant = triangle(S, [[0, 0], [PI / 2, 0], [PI / 2, PI / 2]]), p = new Path(S, octant.samples);
    near(p.length, 1.5 * PI, 1e-5, 'three quarters of great circles');
    near(p.holonomy, PI / 2, 1e-4, 'a vector turns by 90° around an octant');
    near(p.turning.corners, 1.5 * PI, 1e-4, 'and it has three right angles');
    near(p.inside.curvature, PI / 2, 1e-4, 'and a total curvature of 90°');
    for (const [name, corners] of [['torus', [[0.2, 0.3], [1.1, 0.8], [0.5, 1.6]]], ['bump', [[-1.5, -1], [1.4, -0.9], [0.1, 1.5]]], ['pseudosphere', [[0.4, 1], [1.4, 1.6], [0.5, 2.6]]], ['ellipsoid', [[0.6, 1], [1.4, 0.2], [1.5, 1.9]]], ['quadric', [[-1, -1], [1, -0.8], [0, 1]]]]) for (const list of [corners, [...corners].reverse()]) {
      const s = surfaceOf(name), t = triangle(s, list);
      ok(t, `${name}: there is a triangle`);
      const q = new Path(s, t.samples), angles = 3 * PI - q.turning.corners;
      near(q.turning.angles.length, 3, 0, `${name}: three corners`);
      near(angles - PI, q.inside.curvature, 5e-4, `${name}: excess of the angles and curvature inside`);
      near(principal(q.holonomy - q.inside.curvature), 0, 5e-4, `${name}: holonomy`);
    }
    for (const [a, b] of [[[1, 1], [2, 3]], [[0.2, 0], [0.3, 3]], [[1.5, 0.1], [1.4, 6.2]]]) near(connect(S, a, b).length, Math.acos(dot(S.place(...a), S.place(...b))), 1e-6, 'distance on a sphere');
    const cyl = surfaceOf('cylinder', { R: 1 });
    near(connect(cyl, [0.3, -1], [6, 1]).length, Math.hypot(TURN - 5.7, 2), 1e-6, 'the shorter way around a cylinder');
    const band = new Surface({ formulas: { x: 'u', y: 'v*cos(u)', z: 'v*sin(u)' }, range: { u: ['-3', '3'], v: ['-1', '1'] } }), across = connect(band, [-2.5, 0.5], [2.5, -0.5]);
    ok(across?.length > 5 && across.length < 5.3, 'a line on a twisted band, where neighbours run apart fast');
    let seed = 3;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (const name of Object.keys(SURFACES).filter((key) => !SURFACES[key].own)) {
      const s = surfaceOf(name), some = () => [0, 1].map((i) => s.low[i] + (0.08 + 0.84 * random()) * s.span[i]);
      let missing = 0;
      for (let k = 0; k < 6; k++) if (!connect(s, some(), some())) missing++;
      near(missing, 0, 0, `${name}: random points without a line between them`);
    }
  },

  lines() {
    const T = surfaceOf('torus'), curve = march(T, [1, 0.6], direction(T, [1, 0.6], 0.1), { length: 3, step: 0.02, field: FIELDS.principal(T, 1) }).samples;
    near(Math.max(...curve.map((p) => abs(p.q[0] - 1))), 0, 1e-6, 'lines of curvature on a torus are circles');
    const H = surfaceOf('hyperboloid'), straight = march(H, [1, -0.6], H.at(1, -0.6).rv, { length: 1.5, step: 0.02, field: FIELDS.asymptotic(H) }).samples;
    near(Math.max(...straight.map((p) => abs(p.q[0] - 1))), 0, 1e-6, 'asymptotic lines of a hyperboloid are straight');
    ok(march(surfaceOf('sphere'), [1, 1], [1, 0, 0], { length: 1, step: 0.02, field: FIELDS.principal(surfaceOf('sphere'), 1) }).stopped, 'a sphere has no lines of curvature');
    const E = surfaceOf('ellipsoid'), q = [1.1, 0.8], t = direction(E, q, 0.7), m = cross(E.normal(...q), t), cut = march(E, q, t, { length: 5, step: 0.02, field: FIELDS.section(E, m) }).samples;
    near(Math.max(...cut.map((p) => abs(dot(sub(p.r, E.place(...q)), m)))), 0, 1e-6, 'a cut stays in its plane');
    near(new Path(E, cut).rates[0].geodesic, 0, 0.03, 'and starts like a geodesic');
    const S = surfaceOf('sphere'), drawn = through(S, [[1, 0], [1.3, 0.5], [1.1, 1.1], [0.7, 0.9], [0.6, 0.3]], true), p = new Path(S, drawn);
    ok(p.closed, 'a closed line by hand');
    near(principal(p.holonomy - p.inside.curvature), 0, 2e-3, 'its holonomy');
    const pole = new Path(S, through(S, Array.from({ length: 12 }, (_, k) => [0.4, (k * TURN) / 12]), true));
    near(principal(pole.holonomy - pole.inside.curvature), 0, 2e-3, 'a line by hand around the pole');
    near(angleOf(S, [1, 2], direction(S, [1, 2], 0.7)), 0.7, 1e-12, 'an angle and its direction');
    ok(reach(S, [1, 1], 0, 1) === PI - 1 && reach(S, [1, 1], 1, -1) === -TURN, 'how far a coordinate line goes');
  },

  speed() {
    const S = surfaceOf('waves'), time = (what, n, run) => { const start = performance.now(); for (let k = 0; k < n; k++) run(); console.log(`        ${what}: ${((performance.now() - start) / n).toFixed(1)} ms`); };
    time('surface with 160 × 160 squares', 3, () => S.mesh());
    time('geodesic of length 6', 20, () => new Path(S, geodesic(S, [1, 1], direction(S, [1, 1], 0.6), 6).samples).rates);
    time('shortest geodesic', 5, () => connect(S, [1, 1], [2, 2.5]));
    time('the same with a guess', 20, () => connect(S, [1, 1], [2, 2.5], { angle: 0.9, length: 1.7 }));
    time('circle', 5, () => circle(S, [1, 1], 0.5));
    const p = new Path(S, circle(S, [1, 1], 0.5).samples);
    time('curvature inside', 1, () => p.inside);
  },
});
