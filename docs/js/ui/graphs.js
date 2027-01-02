// The graphs of the page, and the small pictures that can take their place.

import { LOOPS, bracketOf } from '../math/moves.js';
import { inBall, pathInBall } from '../math/rotation.js';
import { mix, nearest, principal, scale } from '../math/vec.js';
import { Surface } from '../math/surface.js';
import { angleOf } from '../math/paths.js';
import { isCurve, isGiven, isSplit } from '../scene.js';
import { format, h } from './dom.js';
import { LineGraph } from './graph.js';
import { BallSketch, BundleSketch, FlatSketch, SphereSketch } from './sketches.js';

const DEGREE = Math.PI / 180;

/** The names of the lines, for a graph that has several. Without looks, the lines have the first colours and the third one is dashed. */
export const graphKey = (spec) => spec.key && h('div', { class: 'graph__key' }, ...spec.key.map((name, k) => h('span', {}, h('i', spec.looks ? { style: `border-top: 2px ${spec.looks[k][1]} var(--chart-${spec.looks[k][0] + 1})` } : {}), h('span', { html: name }))));
export const graphNote = (spec) => spec.note && h('p', { class: 'graph__note', html: spec.note });

const axes = (yLabel, more = {}) => ({ xLabel: 'length s along the line', xName: '= s', yLabel, yName: yLabel, ...more });
/** Lines against the length, with a mark at the present place */
const lines = (graph, app, s, list, least) => graph.set(list.map(([label, y, dashed], tone) => ({ x: s, y, label: list.length > 1 ? label : '', tone, dashed })), { marks: [{ x: app.model.here.s, name: '' }], least: least ?? 0.02 / app.model.size });
/** Every sample, or fewer if there are many */
const some = (list, most = 700) => { const every = Math.ceil(list.length / most);  return every < 2 ? list : list.filter((p, k) => k % every === 0 || p.corner || k === list.length - 1); };
const passed = (samples, s) => samples.filter((p) => p.s < s).length;

// on: 'surface' or 'curve'; line: needs a line; when: another condition
export const GRAPHS = {
  flat: {
    label: 'The line rolled out', on: 'surface', line: true, note: 'The surface is rolled over a plane, without slipping or turning on the spot. A geodesic leaves a straight line, and a vector carried by parallel transport always has the same direction.',
    make: () => new FlatSketch('The line rolled out in the plane', 'There is no line'),
    fill: (graph, { model, scene }) => {
      const { path, here } = model;
      graph.set(path.length > 0 ? { points: path.samples.map((p) => p.flat), passed: passed(path.samples, here.s), here: here.flat, arrows: model.places(scene, scene.transport.copies).map((p) => p.flat), angle: scene.transport.vector ? scene.transport.angle * DEGREE : null } : null);
    },
  },
  sphere: {
    label: 'Gauss map', on: 'surface', note: 'The normal, drawn from the middle of a unit sphere. The area that its tip goes around is the total Gaussian curvature inside the line, and also the angle by which a vector turns.',
    make: () => new SphereSketch('The normal on the unit sphere', ''),
    fill: (graph, { model, viewer }) => graph.set({ trail: model.path.samples.map((p) => p.n), passed: passed(model.path.samples, model.here.s), here: model.here.n, camera: viewer.camera, name: 'n' }),
  },
  curvature: {
    label: 'Curvature of the surface along the line', on: 'surface', line: true, key: ['Gaussian K', 'mean H'],
    make: () => new LineGraph('Gaussian and mean curvature along the line', axes('K and H')),
    fill: (graph, app) => { const r = some(app.model.path.rates);  lines(graph, app, r.map((p) => p.s), [['K', r.map((p) => p.K)], ['H', r.map((p) => p.H)]]); },
  },
  rates: {
    label: 'Curvature of the line', on: 'surface', line: true, key: ['geodesic κg', 'normal κn', 'torsion τg'],
    make: () => new LineGraph('Geodesic curvature, normal curvature and torsion', axes('κg, κn and τg')),
    fill: (graph, app) => { const r = some(app.model.path.rates);  lines(graph, app, r.map((p) => p.s), [['κg', r.map((p) => p.geodesic)], ['κn', r.map((p) => p.normal)], ['τg', r.map((p) => p.torsion), true]]); },
  },
  angles: {
    label: 'Angles of the vector', on: 'surface', line: true, when: (scene) => !isGiven(scene), key: ['to the line', 'to the basis vector <b>r</b><sub>u</sub>'], note: 'The angle to a geodesic never changes. The angle to the lines of the coordinates does, because those turn.',
    make: () => new LineGraph('Angles of the vector that is carried along', axes('angle (°)')),
    fill: (graph, app) => {
      const { model, scene } = app, p = some(model.path.samples, 300), a = scene.transport.angle, to = [];
      p.forEach((q, k) => {                                  // continuous, but for the jump at a pole
        const side = Math.sign(q.n.reduce((sum, x, i) => sum + x * model.surface.normal(...q.q)[i], 0)), angle = (side * angleOf(model.surface, q.q, model.vector(scene, q))) / DEGREE;
        to.push(k ? nearest(angle, to[k - 1], 360) : angle);
      });
      lines(graph, app, p.map((q) => q.s), [['to the line', p.map((q) => a - q.heading / DEGREE)], ['to rᵤ', to]], 10);
    },
  },
  euler: {
    label: 'Normal curvature in all directions', on: 'surface', note: 'Euler’s formula: <i>κ</i><sub>n</sub> = <i>k</i><sub>1</sub> cos²<i>φ</i> + <i>k</i><sub>2</sub> sin²<i>φ</i>, where <i>φ</i> is the angle to the first principal direction. The line marks the present direction.',
    make: () => new LineGraph('Normal curvature against direction', { xLabel: 'angle φ to the first principal direction (°)', xName: '= φ in °', yLabel: 'κn', yName: 'κn' }),
    fill: (graph, { model }) => {
      const { local: p, here } = model, x = Array.from({ length: 91 }, (_, k) => 2 * k - 90), t = model.path.length > 0 ? here.T : model.T, dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
      const now = principal(2 * Math.atan2(dot(t, p.d2), dot(t, p.d1))) / 2 / DEGREE;
      graph.set([{ x, y: x.map((a) => Surface.along(p, mix(p.d1, Math.cos(a * DEGREE), p.d2, Math.sin(a * DEGREE))).normal) }], { marks: [{ x: Math.max(-89.9, Math.min(89.9, now)), name: '' }], least: 0.02 / model.size, reference: { value: p.H, name: 'mean H' } });
    },
  },
  ring: {
    label: 'Circumference of circles', on: 'surface', when: (scene) => scene.path.kind === 'circle', note: 'Circumference of geodesic circles, divided by 2π<i>r</i>. In the plane this is 1. For small circles it is 1 − <i>K r</i>²/6, the dashed line.', key: ['this surface', '1 − K r²/6'],
    make: () => new LineGraph('Circumference of geodesic circles against their radius', { xLabel: 'radius r', xName: '= r', yLabel: 'C / 2πr', yName: 'C / 2πr', wait: 'The circle does not fit' }),
    fill: (graph, { model }) => {
      const rays = model.line?.rays, K = model.surface.at(...model.q).K, x = [0], y = [1];
      if (!rays) return graph.set([]);
      if (graph.rays !== rays) {
        for (let k = 1; k < rays[0].length; k++) {
          let sum = 0;
          rays.forEach((ray, i) => { const a = ray[k], b = rays[(i + 1) % rays.length][k], bend = Math.acos(Math.min(1, Math.max(-1, a.T[0] * b.T[0] + a.T[1] * b.T[1] + a.T[2] * b.T[2])));  sum += Math.hypot(a.r[0] - b.r[0], a.r[1] - b.r[1], a.r[2] - b.r[2]) * (1 + (bend * bend) / 24); });
          x.push(rays[0][k].s);
          y.push(sum / (2 * Math.PI * rays[0][k].s));
        }
        Object.assign(graph, { rays, known: { x, y } });
      }
      const { known } = graph;
      graph.set([{ ...known, label: 'C / 2πr', tone: 0 }, { x: known.x, y: known.x.map((r) => 1 - (K * r * r) / 6), label: '1 − K r²/6', tone: 1, dashed: true }], { least: 0.01 });
    },
  },
  bundle: {
    label: 'The bundle of frames over the line', on: 'surface', line: true, when: isSplit,
    note: 'Each upright line is a <b>fibre</b>: all frames at one point of the line. It is a circle, cut open: 360° further up is the same frame. The faint orange lines are <b>horizontal</b>: along them, a frame is only carried. The green line is the way of the frame. If the line is closed, a ring at its end marks the first frame.',
    make: () => new BundleSketch('The motion of the frame in the bundle of frames', 'There is no line'),
    fill: (graph, { model, scene }) => {
      const { lift, path, state } = model, { frame, path: { position } } = scene;
      if (!lift) return graph.set(null);
      // Heights in the picture are the angle of e1, either from the first tangent, carried along, or from the frame of the coordinates.
      const section = (s) => (frame.from === 'coordinate' ? lift.sectionAt(s) : 0), first = lift.start + frame.angle * DEGREE - section(0), base = nearest(first, 0) + section(0);
      const height = ([s, turned]) => [s, (base + turned - section(s)) / DEGREE], c = model.closing, { s, angle, part, piece } = state;
      const p = path.samples, every = Math.ceil(p.length / 300), way = p.map((q, k) => [q.s, lift.angles[k]]).filter((_, k) => k % every === 0 || p[k].corner || p[k + 1]?.corner || k === p.length - 1);
      const ahead = part === 'horizontal' ? piece.s[1] : Math.min(path.length, s + 0.16 * path.length), corner = [ahead, angle];
      graph.set({
        length: path.length, here: height([s, angle]), way: [...way, [path.length, lift.total]].map(height), trail: lift.trail(position).map(height), carried: way.map((x) => height([x[0], 0])), passed: s,
        horizontal: part === 'vertical' ? null : [[s, angle], corner].map(height),
        vertical: { both: [corner, [ahead, angle + lift.rate(s) * (ahead - s)]], vertical: [[s, angle], [s, piece.angle[1]]], horizontal: null }[part]?.map(height),
        back: c && !c.reversed ? height([path.length, -c.angle])[1] : null,
      });
    },
  },
  left: {
    label: 'What is left over, divided by the size', on: 'surface', line: true, when: (scene) => scene.path.kind === 'bracket', key: ['shift along <b>e</b><sub>1</sub>', 'shift along <b>e</b><sub>2</sub>', 'turn'], looks: [[1, 'solid'], [1, 'dashed'], [3, 'solid']],
    note: 'Each point belongs to a loop with moves of the length <i>t</i>; a turn <i>V</i> gets smaller in step. What the loop leaves over is divided by the sizes of its two moves. At the left end, for very small loops, this is the <b>bracket</b>. The upright line marks the loop in the picture.',
    make: () => new LineGraph('What a loop of moves leaves over, divided by its size', { xLabel: 'length t of the moves', xName: '= t', yLabel: 'left over / size', yName: '', wait: 'The moves do not fit on the surface' }),
    fill: (graph, { model, scene }) => {
      const { surface, q, T, size } = model, { moves, side, swing } = scene.path, K = surface.at(...q).K, ratio = (swing * DEGREE) / side, most = Math.max(1.05 * side, 0.75 * size), key = [model.number, moves, moves === 'h1h2' ? 0 : ratio.toPrecision(6), most.toPrecision(6), ...q, ...T].join();
      if (graph.known !== key) {
        const x = Array.from({ length: 41 }, (_, k) => (k ? (k / 40) * most : 1e-3 * size));
        Object.assign(graph, { known: key, loops: { x, rest: x.map((t) => (ratio * t <= Math.PI && bracketOf(surface, q, T, moves, t, ratio * t)) || [NaN, NaN, NaN]) } });
      }
      const limit = LOOPS[moves].limit(K).find((x) => Math.abs(x) * size ** 2 > 1e-6) ?? 0;
      graph.set(['along e₁', 'along e₂', 'turn'].map((label, i) => ({ x: graph.loops.x, y: graph.loops.rest.map((v) => v[i]), label, tone: i < 2 ? 1 : 3, dashed: i === 1 })), { marks: [{ x: side, name: '' }], least: 1, reference: moves === 'h1h2' ? { value: limit, name: `K = ${format(limit)}`, right: true } : undefined });
    },
  },
  ball: {
    label: 'All rotations, as a ball', on: 'surface', when: (scene) => scene.path.kind === 'rotation',
    note: 'Each point of the ball is a rotation. Its direction from the middle is the axis, and its distance the angle. The thick line is the way through the group. Opposite points of the surface are the same rotation: where the way leaves through one ring, it comes in through the other.',
    make: () => new BallSketch('The group of rotations as a ball', 'Only a sphere can turn'),
    fill: (graph, { model, scene, viewer }) => {
      const { turning, other, state } = model;
      if (!turning) return graph.set(null);
      if (graph.motion !== turning.motion) Object.assign(graph, { motion: turning.motion, way: pathInBall(turning.motion).points, second: other && pathInBall(other.motion).points });
      graph.set({ points: graph.way, t: scene.path.position, here: scale(inBall(state.g), 1 / Math.PI), other: graph.second, camera: viewer.camera });
    },
  },
  frenet: {
    label: 'Curvature and torsion', on: 'curve', key: ['curvature κ', 'torsion τ'],
    make: () => new LineGraph('Curvature and torsion along the curve', axes('κ and τ', { xLabel: 'length s along the curve' })),
    fill: (graph, app) => { const p = some(app.model.curve.samples);  lines(graph, app, p.map((q) => q.s), [['κ', p.map((q) => q.kappa)], ['τ', p.map((q) => q.tau)]]); },
  },
  tangents: {
    label: 'Tangents on the unit sphere', on: 'curve', note: 'All tangents, drawn from the middle of a unit sphere. The length of this line is the total curvature.',
    make: () => new SphereSketch('The tangent on the unit sphere', ''),
    fill: (graph, { model: { curve, here }, viewer }) => graph.set({ trail: some(curve.samples, 500).map((p) => p.T), passed: passed(some(curve.samples, 500), here.s), here: here.T, camera: viewer.camera, name: 'T' }),
  },
  twist: {
    label: 'Angle between the two frames', on: 'curve', note: 'From the parallel frame to the normal <b>N</b>. It grows by <i>τ</i> per length.',
    make: () => new LineGraph('Angle from the parallel frame to the Frenet–Serret frame', axes('angle (°)', { xLabel: 'length s along the curve' })),
    fill: (graph, app) => { const p = some(app.model.curve.samples);  lines(graph, app, p.map((q) => q.s), [['angle', p.map((q) => (q.angle - app.scene.curve.angle * DEGREE) / DEGREE)]], 10); },
  },
};
export const graphsFor = (scene) => Object.entries(GRAPHS).filter(([, spec]) => (spec.on === 'curve') === isCurve(scene) && !(spec.line && scene.path.kind === 'none') && (!spec.when || spec.when(scene)));
