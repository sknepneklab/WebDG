// Scenes, examples and exports, without a browser. Every number that a guide states is checked here.
//
//     node tests/page.mjs

import { mkdirSync, writeFileSync } from 'node:fs';
import { EXAMPLES } from '../docs/examples/index.js';
import { curveTable, objFile, pathTable, script, tubeOf } from '../docs/js/export.js';
import { SURFACES } from '../docs/js/math/surfaces.js';
import { CURVES } from '../docs/js/math/curves.js';
import { cross, distance, dot, norm } from '../docs/js/math/vec.js';
import { Model } from '../docs/js/model.js';
import { REFERENCES } from '../docs/js/references.js';
import { bracketOf } from '../docs/js/math/moves.js';
import { angleOfTurn, inBall, pathInBall } from '../docs/js/math/rotation.js';
import { COLOURS, FORMAT, FRAMES, LINES, clone, defaultScene, isGiven, readScene } from '../docs/js/scene.js';
import { near, ok, refused, runGroups } from './common.mjs';

const { PI, abs, cos, sin } = Math, DEGREE = PI / 180;
const scene = (more) => readScene({ format: FORMAT, version: 1, ...more });
const made = (more) => { const s = scene(more), m = new Model();  m.make(s);  return [m, s]; };
const example = (id) => EXAMPLES.find((e) => e.id === id);

/** What a button in a guide does to a scene, as in App.attempt */
function pressed(old, set = {}) {
  const next = clone(old);
  if (['kind', 'surface', 'curve'].some((key) => set[`system.${key}`] !== undefined && set[`system.${key}`] !== old.system[key])) {
    next.shape = {};
    for (const key of ['u', 'v', 'angle']) delete next.point[key];
  }
  for (const [path, value] of Object.entries(set)) {
    const [group, key] = path.split('.');
    next[group][key] = value;
  }
  return readScene(next);
}
/** The model after a button of an example was pressed, right after the example was opened. What glides is at its end. */
function after(id, label) {
  const e = example(id), t = e.guide.sections.flatMap((s) => s.tries ?? []).find((x) => x.label === label);
  if (!t) throw new Error(`${id} has no button “${label}”`);
  const s = pressed(scene(e.scene), { ...t.set, ...Object.fromEntries(Object.entries(t.glide ?? {}).map(([path, [, to]]) => [path, to])) }), m = new Model();
  m.make(s);
  return Object.assign(m, { scene: s });
}
const turned = (m) => m.closing.angle / DEGREE, inside = (m) => m.closing.inside.curvature / DEGREE;

runGroups({
  scenes() {
    const usual = readScene(defaultScene());
    ok(JSON.stringify(readScene(JSON.parse(JSON.stringify(usual)))) === JSON.stringify(usual), 'a scene survives being saved');
    for (const [bad, why] of [[null, /does not contain/], [{}, /not a webdg-scene/], [{ format: FORMAT, version: 9 }, /Version 9/]]) ok(why.test(refused(() => readScene(bad))), `refused: ${why}`);
    for (const more of [{ path: { length: -1 } }, { path: { length: 'x' } }, { path: { kind: 'none of these' } }, { path: { corners: [1, 2, 3] } }, { path: { corners: [1, NaN] } }, { view: { lines: 5.5 } }, { point: { nonsense: 1 } }, { shape: { Q: 1 } }, { shape: { R: 99 } }, { shape: { R: 'x' } }, { system: { height: 'x'.repeat(600), surface: 'height' } }]) ok(refused(() => scene(more)), `refused: ${JSON.stringify(more).slice(0, 60)}`);
    const corners = [1, 1, 2, 1], s = scene({ path: { corners } });
    s.path.corners[0] = 5;
    ok(corners[0] === 1, 'a scene has its own copy of a list');
    ok(/“x \+”/.test(refused(() => made({ system: { surface: 'height', height: 'x +' } })).replace('x + ', 'x +')), 'a message shows the formula as it was typed');
    for (const kind of Object.keys(LINES)) for (const surface of ['torus', 'bump']) for (const frame of Object.keys(FRAMES)) {
      const [m, q] = made({ system: { surface }, point: { u: 0.7, v: 0.9 }, path: { kind, length: 2, radius: 0.4, corners: [1.2, 0.9, 1, 1.5], target: [1.5, 1.2], drawn: [0.7, 0.9, 1, 1, 1.3, 1.4, 0.9, 1.5], position: 0.5 }, frame: { show: true, kind: frame }, transport: { vector: true } });
      if (kind === 'rotation') {                               // only a sphere is the same after a turn
        ok(/Only a sphere/.test(m.problem) && !m.turning, `${surface}, ${kind}: refused, ${m.problem}`);
        continue;
      }
      if (kind !== 'asymptotic') ok(!m.problem, `${surface}, ${kind}: ${m.problem}`);
      const e = m.frame(q);
      if (e) for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) near(dot(e[i], e[j]), i === j ? 1 : 0, 1e-9, `${surface}, ${kind}, ${frame}: a right-angled frame`);
    }
    // moves and turns bring their own motion of the frame, whatever the settings of other lines are
    for (const frame of Object.keys(FRAMES)) for (const [path, rotation] of [...['h1h2', 'vh1', 'vh2'].map((moves) => [{ kind: 'bracket', moves, side: 0.5, swing: 50 }, {}]), ...['one', 'two', 'loop'].map((kind) => [{ kind: 'rotation' }, { kind, angle: 100, angle2: 70, theta: 40, phi: 20, theta2: 80, phi2: 130, pull: 0.3 }])]) {
      const [m, s] = made({ system: { surface: 'sphere' }, point: { u: 1.2, v: 0.9, angle: 25 }, path: { ...path, position: 1 }, rotation, frame: { show: true, kind: frame, angle: 15, split: true } }), F = m.frame(s), here = m.here.r, name = `${path.moves ?? rotation.kind}, ${frame}`;
      const at = (position) => { s.path.position = position;  m.go(s);  return m.frame(s); };
      ok(!m.problem && isGiven({ system: {}, path }), `${name}: ${m.problem}`);
      ok(m.closing === null, `${name}: no holonomy`);
      near(distance(F[2], m.here.n), 0, 1e-9, `${name}: the third axis is the normal`);
      if (m.line.last) near(distance(F[0], m.line.last.e1) + distance(here, m.line.last.r), 0, 1e-8, `${name}: the frame in the picture ends where the moves lead`);
      let last = at(0), far = 0;
      for (let k = 1; k <= 300; k++) { const next = at(k / 300);  far = Math.max(far, distance(next[0], last[0]));  last = next; }
      ok(far < 0.15, `${name}: the frame does not jump (${far})`);
    }
  },

  everything() {
    for (const surface of Object.keys(SURFACES)) for (const colour of COLOURS.surface) ok(made({ system: { surface }, view: { colour } })[0].mesh, surface);
    for (const curve of Object.keys(CURVES)) ok(made({ system: { kind: 'curve', curve } })[0].curve.length > 0, curve);
  },

  examples() {
    ok(new Set(EXAMPLES.map((e) => e.id)).size === EXAMPLES.length, 'every example has its own name');
    for (const e of EXAMPLES) {
      let s = scene({ ...e.scene, id: e.id, label: e.label });
      const m = new Model();
      m.make(s);
      ok(!m.problem, `${e.id}: ${m.problem}`);
      for (const key of e.guide.references ?? []) ok(REFERENCES[key], `${e.id}: source ${key}`);
      for (const t of e.guide.sections.flatMap((x) => x.tries ?? [])) {
        ok(t.set || t.run || t.look, `${e.id}, ${t.label}: does something`);
        for (const from of [scene(e.scene), s]) {               // right after opening the example, and after the button before
          try {
            m.make(pressed(from, t.set));
            ok(!m.problem, `${e.id}, ${t.label}: ${m.problem}`);
          } catch (error) { ok(false, `${e.id}, ${t.label}: ${error.message}`); }
        }
        s = pressed(s, t.set);
      }
    }
  },

  claims() {
    const torus = made({ system: { surface: 'torus' } })[0].surface;
    ok(norm(torus.at(0, 0.3).ru) > norm(torus.at(0, 2.8).ru), 'r_u is shorter on the inside of the torus');
    near(norm(torus.at(0, 0.3).rv), norm(torus.at(0, 2.8).rv), 1e-12, 'and r_v keeps its length');
    // transport
    let m = after('transport', 'All at once');
    near(turned(m), 90, 1e-3, 'the triangle with three right angles turns a vector by 90°');
    near(m.closing.inside.area, PI / 2, 1e-4, 'and has an eighth of the sphere');
    for (const a of m.closing.turning.angles) near(a, PI / 2, 1e-5, 'its angles are right');
    for (const label of ['Outside of a torus', 'Inside']) { m = after('transport', label);  near(m.closing.angle / m.closing.inside.area / m.surface.at(...m.q).K, 1, 0.2, `small loop, ${label}: angle / area is close to K`); }
    // the pendulum
    m = after('foucault', 'One day');
    near(m.q[0], (90 - 56.46) * DEGREE, 1e-4, 'the latitude of Dundee');
    near(360 * sin(56.46 * DEGREE), 300, 0.1, 'the pendulum turns by 300°');
    near(turned(m), 60, 0.1, 'which is 60° the other way');
    near(m.closing.inside.area, 2 * PI * (1 - sin(56.46 * DEGREE)), 1e-3, 'the area of the cap');
    near(m.path.samples[0].heading - m.path.samples.at(-1).heading, -300 * DEGREE, 0.002, 'as seen from the line, it turns clockwise');
    near(turned(after('foucault', 'At the equator')), 0, 0.01, 'nothing turns at the equator');
    // the bundle of frames
    for (const label of ['After one round', 'Both at once', 'One after the other', 'From the coordinates']) {
      m = after('bundle', label);
      near(m.lift.total / DEGREE, 240, 0.02, `${label}: 240° along the fibres`);
      near(turned(m), 120, 0.02, 'and a holonomy of 120°');
      near(inside(m), 120, 0.02, 'which is the curvature inside');
    }
    ok(m.lift.angles.every((a, k) => abs(a - m.lift.section[k] + m.lift.section[0]) < 1e-4), 'the Darboux frame is level if angles are measured from the coordinates');
    near(after('bundle', 'Only horizontal').lift.total, 0, 0, 'a frame that is carried along stays level');
    near(after('bundle', 'Turning steadily').lift.total / DEGREE, 720, 1e-9, 'two turns');
    near(after('bundle', 'On the equator').lift.total, 0, 1e-4, 'the equator is a geodesic');
    m = after('bundle', 'Around a triangle');
    ok(m.lift.pieces.filter((x) => x.part === 'vertical').length === 3, 'a triangle has three corners');
    near(m.lift.pieces.filter((x) => x.part === 'both').reduce((far, x) => Math.max(far, abs(x.angle[1] - x.angle[0])), 0), 0, 1e-4, 'and its sides are horizontal');
    // small loops and Lie brackets
    const rest = (x, each) => x.left(x.scene, each), K = (x) => x.surface.at(...x.q).K;
    for (const label of ['Go around', 'What is left over', 'Sphere, <i>K</i> = 1']) near(rest(after('brackets', label))[2] / DEGREE, 18.4, 0.05, `${label}: the frame has turned by 18.4°`);
    const small = (moves, t) => { const x = after('brackets', 'Go around');  return bracketOf(x.surface, x.q, x.T, moves, t, t); };
    near((Math.hypot(...small('h1h2', 0.05).slice(0, 2)) / Math.hypot(...small('h1h2', 0.1).slice(0, 2))) * 2, 1, 0.05, 'the shift of the first loop is of the order t³');
    near((small('h1h2', 0.05)[2] - 1) / (small('h1h2', 0.1)[2] - 1), 0.25, 0.05, 'and its turn goes to K t²');
    m = after('brackets', 'Turn, and along <b>e</b><sub>1</sub>');
    ok(rest(m)[1] > 2 * abs(rest(m)[0]) && rest(m)[1] > 0.3, 'the second loop shifts the frame along e2');
    m = after('brackets', 'Turn, and along <b>e</b><sub>2</sub>');
    ok(-rest(m)[0] > 2 * abs(rest(m)[1]) && rest(m)[0] < -0.3, 'and the third one against e1');
    for (const [label, limit] of [['Shrink the first loop', [0, 0, 1]], ['Shrink the second loop', [0, 1, 0]]]) rest(after('brackets', label), true).forEach((x, i) => near(x, limit[i], 0.05, `${label}: line ${i + 1} of the graph`));
    for (const [label, name, value] of [['Sphere, <i>K</i> = 1', 'so(3)', 1], ['Bent sheet, <i>K</i> = 0', 'se(2)', 0], ['Pseudosphere, <i>K</i> = −1', 'sl(2, ℝ)', -1], ['Outside of a torus', null], ['Inside', null]]) {
      m = after('brackets', label);
      ok(m.algebra === name, `${label}: ${m.algebra}`);
      if (value !== undefined) near(K(m), value, 1e-9, `${label}: its curvature`);
    }
    near(Math.hypot(...rest(after('brackets', 'Bent sheet, <i>K</i> = 0'))), 0, 1e-9, 'on the bent sheet the first loop closes');
    ok(rest(after('brackets', 'Pseudosphere, <i>K</i> = −1'))[2] < -0.3 && rest(after('brackets', 'Outside of a torus'))[2] > 0.2 && rest(after('brackets', 'Inside'))[2] < -0.2, 'turned to the left where K > 0, and to the right where K < 0');
    // the group of rotations
    const turnOf = (x, t = 1) => x.turning.motion.at(t).g, axisOf = (g) => inBall(g).map((x) => x / angleOfTurn(g)), ways = (x) => pathInBall(x.turning.motion).crossings;
    for (const [label, angle] of [['Half a turn', 180], ['Another axis', 180], ['A full turn', 0], ['Leave frames behind', 0], ['Two full turns', 0], ['A part of the way', 0], ['Pull it together', 0]]) near(angleOfTurn(turnOf(after('rotations', label))) / DEGREE, angle, 1e-6, `${label}: ends at ${angle}°`);
    for (const [label, second] of [['First <b>a</b>, then <b>b</b>', 1], ['First <b>b</b>, then <b>a</b>', -1]]) {
      m = after('rotations', label);
      near(angleOfTurn(turnOf(m)) / DEGREE, 120, 1e-9, `${label}: one turn by 120°`);
      near(distance(axisOf(turnOf(m)), [1, second, 1].map((x) => x / Math.sqrt(3))), 0, 1e-9, `${label}: its axis`);
    }
    m = after('rotations', 'Two small turns');
    near(m.difference / DEGREE, 1.74, 0.005, 'two turns by 10° end 1.74° apart');
    near(m.difference, (10 * DEGREE) ** 2, 2e-4, 'which is 10° times 10°, in radians');
    near(angleOfTurn(turnOf(after('rotations', 'At 180°'), 0.5)) / DEGREE, 180, 1e-9, 'at 180° the way is at the surface');
    for (const [label, count] of [['A full turn', 1], ['Two full turns', 2], ['A part of the way', 2], ['Pull it together', 0]]) near(ways(after('rotations', label)), count, 0, `${label}: times through the surface`);
    near(turnOf(after('rotations', 'A full turn'))[0], -1, 1e-12, 'a turn by 360° is −1 in SU(2)');
    near(turnOf(after('rotations', 'Two full turns'))[0], 1, 1e-12, 'and one by 720° is 1');
    m = after('rotations', 'Pull it together');
    near(Math.max(...[0.1, 0.3, 0.5, 0.9].map((t) => angleOfTurn(turnOf(m, t)))), 0, 1e-9, 'with opposite axes nothing moves');
    m = after('rotations', 'The point on the axis');
    ok(m.turning.still && m.length === 0, 'the point on the axis stays');
    m = after('rotations', 'Leave frames behind');
    m.scene.path.position = 1;
    near(m.places(m.scene, m.scene.frame.copies).length, 12, 0, 'twelve frames are left behind');
    // triangles
    const sum = (x) => 180 - (x.closing.turning.corners / DEGREE - 360);
    for (const [label, sign] of [['Outside', 1], ['Inside', -1], ['Sphere', 1], ['Pseudosphere', -1], ['Bent sheet', 0]]) {
      m = after('triangles', label);
      const excess = sum(m) - 180;
      ok(sign ? sign * excess > 5 : abs(excess) < 1e-3, `${label}: the excess is ${excess}`);
      near(excess, inside(m), 0.02, `${label}: the excess is the curvature inside`);
    }
    near(sum(after('triangles', 'Sphere')) * DEGREE - PI, after('triangles', 'Sphere').closing.inside.area, 1e-4, 'on the unit sphere the excess is the area');
    // cone
    for (const [label, angle] of [['Around the tip', 60], ['Close to the tip', 60], ['Not around it', 0], ['One', 60], ['Two', 120], ['Three', 180]]) {
      m = after('cone', label);
      near(abs(turned(m)), angle, 0.01, `cone, ${label}`);
      near(inside(m), angle, 0.01, `cone, ${label}, with the tip`);
    }
    // bending
    const film = ['Catenoid', 'Halfway', 'Helicoid'].map((label) => after('bending', label));
    for (const x of film) {
      near(x.length, film[0].length, 1e-6, 'a circle keeps its length when the film is bent');
      near(turned(x), turned(film[0]), 1e-4, 'and its holonomy');
      near(x.surface.at(0.3, 0.4).K, film[0].surface.at(0.3, 0.4).K, 1e-9, 'and K stays');
      near(x.surface.at(0.3, 0.4).H, 0, 1e-9, 'H is 0');
    }
    // circles
    m = after('circles', 'r = 2.5');
    near(m.length, 2 * PI * sin(2.5), 1e-3, 'a circle on the sphere is 2π sin r long');
    ok(after('circles', 'Sphere').length < 2 * PI * 1.2, 'too short on a sphere');
    ok(after('circles', 'Saddle').length > 2 * PI * 1.2 && after('circles', 'Pseudosphere').length > 2 * PI * 0.8, 'too long where K is negative');
    near(after('circles', 'Cylinder').length, 2 * PI * 0.9, 1e-3, 'as in the plane on a cylinder');
    // Gauss map
    ok(turned(after('gaussmap', 'Outside')) > 0 && turned(after('gaussmap', 'Inside')) < 0, 'the Gauss map changes its sense');
    near(turned(after('gaussmap', 'On a cylinder')), 0, 1e-3, 'nothing turns on a cylinder');
    near(inside(after('gaussmap', 'Around the whole bump')), 0, 1, 'the bump has no curvature in total');
    // one side
    for (const label of ['Once around', 'Klein bottle']) ok(after('moebius', label).closing?.reversed, `${label}: the normal is reversed`);
    // directions: half a turn around an umbilic, and half a turn the other way on the monkey saddle
    const index = (s, q, radius) => {
      let angle = 0, last = null;
      for (let k = 0; k <= 400; k++) {
        const p = s.at(q[0] + radius * cos(k * PI / 200), q[1] + radius * sin(k * PI / 200) / (q[2] ?? 1)), d = p.d1, x = Math.atan2(dot(d, p.e2), dot(d, p.e1));
        if (last !== null) angle += x - last - PI * Math.round((x - last) / PI);
        last = x;
      }
      return (angle * s.sign) / (2 * PI);                     // counterclockwise as seen along the normal
    };
    const monkey = made({ system: { surface: 'monkey' } })[0].surface;
    near(index(monkey, [0, 0], 0.2), -0.5, 0.01, 'strength of the defect in the monkey saddle');
    const { surface } = made({ system: { surface: 'ellipsoid' } })[0], [a, b, c] = [1.6, 1.1, 0.8], X = a * Math.sqrt((a * a - b * b) / (a * a - c * c)), Z = c * Math.sqrt((b * b - c * c) / (a * a - c * c));
    for (const [x, z] of [[X, Z], [-X, Z], [X, -Z], [-X, -Z]]) {
      const q = surface.nearest([x, 0, z], [Math.acos(z / c), x > 0 ? 0.01 : PI + 0.01]), p = surface.at(...q);
      near(p.k1 - p.k2, 0, 1e-4, 'an umbilic of the ellipsoid');
      near(index(surface, [...q, sin(q[0])], 0.05), 0.5, 0.01, 'its strength');
    }
    // curves
    m = made(example('knots').scene)[0];
    near(m.curve.totals.writhe, 3.3, 0.05, 'writhe of the trefoil');
    near(360 * m.curve.totals.writhe, 3 * 360 + 121, 1.5, 'three turns and 121°');
    near(m.curve.totals.gap / DEGREE, 121, 0.5, 'which the frame shows');
    ok(m.curve.totals.curvature > 4 * PI, 'a knot bends by more than two turns');
    near(after('knots', 'A flat circle').curve.totals.curvature, 2 * PI, 1e-5, 'a circle by one');
    const twist = (h) => { const p = made({ system: { kind: 'curve', curve: 'bend' }, shape: { h } })[0].curve.samples, x = p.map((q) => q.angle).filter(Number.isFinite);  return (Math.max(...x) - Math.min(...x)) / DEGREE; };
    ok(twist(0.06) > 170 && twist(0.06) < 180, 'almost half a turn in the S-bend');
    const { curve } = made({ system: { kind: 'curve', curve: 'helix' } })[0], p = curve.at(5), axis = [0, 1, 2].map((i) => p.tau * p.T[i] + p.kappa * p.B[i]);
    near(norm(cross(axis, [0, 0, 1])), 0, 1e-5, 'the axis of the motion is the axis of the helix');
  },

  exports() {
    let [m, s] = made({ ...example('transport').scene });
    const table = pathTable(m, s);
    ok(table.rows.length === m.path.samples.length && table.rows.every((r) => r.length === table.names.length), 'table of a line');
    for (const [id, set] of [['brackets', {}], ['rotations', {}], ['rotations', { rotation: { kind: 'two', angle: 50, angle2: 70, theta2: 20, phi2: 10 } }]]) {
      const [x, y] = made({ ...example(id).scene, ...set, path: { ...example(id).scene.path, position: 1 } }), { names, rows } = pathTable(x, y), from = names.indexOf('e1_x');
      ok(from > 0 && rows.every((r) => r.length === names.length && r.every(Number.isFinite)), `table of ${id}`);
      near(distance(rows.at(-1).slice(from, from + 3), x.frame(y)[0]), 0, 1e-8, `table of ${id}: the frame at the end`);
    }
    const lines = objFile(m.mesh).split('\n'), count = (mark) => lines.filter((l) => l.startsWith(`${mark} `)).length;
    ok(count('v') === m.mesh.positions.length / 3 && count('f') === m.mesh.triangles.length / 3, 'OBJ of a surface');
    [m, s] = made(example('knots').scene);
    const knot = curveTable(m);
    ok(knot.rows.every((r) => r.length === knot.names.length), 'table of a curve');
    ok(objFile(tubeOf(m, s)).includes('\nf '), 'OBJ of a curve');
    const folder = process.env.WEBDG_SCRIPTS;                  // tests/scripts.py runs them
    if (folder) mkdirSync(folder, { recursive: true });
    const write = (name, more) => {
      const [x, y] = made(more), end = x.curve ? x.curve.samples.at(-1).r : x.path.samples.at(-1).r, text = script(y);
      ok(!/undefined|NaN|\[object/.test(text), `script for ${name}`);
      if (folder) {
        writeFileSync(`${folder}/${name}.py`, text);
        writeFileSync(`${folder}/${name}.json`, JSON.stringify({ end, K: x.local?.K, H: x.local?.H, g: x.local?.g, kappa: x.curve?.at(0).kappa, own: !!y.system.kappa && y.system.curve === 'natural' && y.system.kind === 'curve' }));
      }
    };
    for (const surface of Object.keys(SURFACES)) write(surface, { system: { surface }, path: { kind: 'geodesic', length: surface === 'monkey' ? 0.8 : 1.5 } });          // it has to stay on the surface
    write('flipped', { system: { surface: 'torus', flip: true }, path: { kind: 'geodesic', length: 1.5 } });
    for (const curve of Object.keys(CURVES)) write(`curve-${curve}`, { system: { kind: 'curve', curve } });
  },
});
