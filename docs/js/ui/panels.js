// The tabs of the side panel.

import { EXAMPLES } from '../../examples/index.js';
import { CURVES } from '../math/curves.js';
import { pretty } from '../math/formula.js';
import { LOOPS } from '../math/moves.js';
import { angleOfTurn, inBall } from '../math/rotation.js';
import { SURFACES } from '../math/surfaces.js';
import { dot } from '../math/vec.js';
import { REFERENCES } from '../references.js';
import { COLOURS, FRAMES, LINES, definitionOf, entryOf, isCurve, isGiven, isSplit, parametersOf } from '../scene.js';
import { QUANTITIES } from '../view/colour.js';
import { controls, metrics } from './controls.js';
import { download, format, h } from './dom.js';
import { graphKey, graphNote, graphsFor } from './graphs.js';

const RAD = Math.PI / 180;
const button = (label, onclick, properties = {}) => h('button', { type: 'button', class: 'button', onclick, ...properties }, label);
const link = (href, text) => h('a', { href, target: '_blank', rel: 'noopener' }, text);
const degrees = (angle) => (Number.isFinite(angle) ? `${format(angle / RAD, 4)}°` : '—');
const i = (text) => `<i>${text}</i>`;

export function panels(app) {
  const { slider, select, checkbox, choice, formulas, section } = controls(app);
  const help = (html) => h('p', { class: 'help-text', html });
  const rows = (...children) => h('div', { class: `action-row${children.length === 1 ? ' action-row--single' : ''}` }, ...children);
  const plain = (title, ...children) => h('section', { class: 'panel-section' }, h('h2', {}, title), ...children);
  const now = (read) => () => (app.viewer.ready ? read(app.model) : NaN);

  /** Numbers in rows and columns, refreshed as the text elsewhere */
  function matrix(columns, compute) {
    const element = h('span', { class: 'matrix', style: `grid-template-columns: repeat(${columns}, auto)` });
    const fill = () => element.replaceChildren(...compute().flat().map((x) => h('span', {}, format(Math.abs(x) < 1e-12 ? 0 : x))));
    fill();
    app.follow(element, fill);
    return element;
  }
  const matrices = (list) => h('div', { class: 'matrices' }, ...list.flatMap(([name, columns, compute]) => [h('span', { html: name }), h('span', {}, matrix(columns, compute))]));

  // ------------------------------------------------------ Surface or curve
  function shape(panel) {
    const { system: s } = app.scene, curve = isCurve(app.scene), entry = entryOf(app.scene), { formulas: f, range } = definitionOf(app.scene), parameters = Object.entries(parametersOf(app.scene));
    const own = { height: [['height', 'z'], ['u_from', 'u_to', 'x'], ['v_from', 'v_to', 'y']], own: [['x', 'x'], ['y', 'y'], ['z', 'z'], ['u_from', 'u_to', 'u'], ['v_from', 'v_to', 'v']], owncurve: [['cx', 'x'], ['cy', 'y'], ['cz', 'z'], ['t_from', 't_to', 't']], natural: [['kappa', 'κ'], ['tau', 'τ']] }[curve ? s.curve : s.surface];
    const list = Object.entries(curve ? CURVES : SURFACES).map(([key, e]) => [key, e.label, e.group]), line = (name, text) => h('div', { html: `${i(name)} = ${pretty(text)}` });
    const example = curve ? (s.curve === 'natural' ? '1 + a*cos(s)^2' : 'a*cos(t)^3') : s.surface === 'height' ? 'a*exp(-x^2)*cos(b*y)' : 'a*exp(-u^2)*cos(b*v)';
    panel.append(...[
      section('Shape',
        choice('system', 'kind', 'What to look at', [['surface', 'A surface'], ['curve', 'A curve in space']]),
        curve ? select('system', 'curve', 'Curve', list) : select('system', 'surface', 'Surface', list),
        help(entry.text)),
      entry.own ? section('Formulas',
        formulas('system', own),
        s.curve === 'natural' && curve && formulas('system', [['s_to', 'length']]),
        help(`${s.surface === 'height' && !curve ? 'In terms of <i>x</i> and <i>y</i>' : curve ? `In terms of ${i(s.curve === 'natural' ? 's' : 't')}` : 'In terms of <i>u</i> and <i>v</i>'}, with the parameters <i>a</i>, <i>b</i> and <i>c</i> below. For example: <code>${example}</code>. Known functions: sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, exp, log, sqrt, abs, and the number pi.`))
        : section('Formulas',
          h('div', { class: 'formula' }, ...Object.entries(f).map(([name, text]) => line(name, text)),
            ...(curve ? [h('div', { class: 'formula__range', html: `${i('t')} from ${pretty(range[0])} to ${pretty(range[1])}` })]
              : ['u', 'v'].map((name) => h('div', { class: 'formula__range', html: `${i(name)} from ${pretty(range[name][0])} to ${pretty(range[name][1])}` })))),
          !curve && help(entry.coordinates)),
      parameters.length > 0 && section('Parameters', ...parameters.map(([key, p]) => slider('shape', key, p.label, { min: p.min, max: p.max, step: p.step, hint: p.hint, limits: [p.min, p.max] }))),
      !curve && section('Normal',
        checkbox('system', 'flip', 'Turn the normal round'),
        help('This changes the sign of the mean curvature, but not of the Gaussian curvature. Here, a sphere with its normal outwards has a positive mean curvature.')),
    ].filter(Boolean));
  }

  // ----------------------------------------------------------------- Point
  const moving = () => section('Along the line',
    slider('path', 'position', 'Place, from the start to the end', { min: 0, max: 1, step: 0.001 }),
    slider('path', 'speed', 'Speed', { min: 0.1, max: 5, log: true, hint: 'Run at the top of the page moves the point along the line.' }),
    checkbox('path', 'repeat', 'Start again at the end'));
  const lookAt = () => rows(button('Look at the point', () => app.viewer.lookAt(), { title: 'From above its normal (L)' }));

  function point(panel) {
    const { model } = app;
    if (isCurve(app.scene)) return panel.append(
      section('Where', slider('path', 'position', 'Place, as a part of the length', { min: 0, max: 1, step: 0.001 }), lookAt()),
      section('Show there',
        checkbox('curve', 'circle', 'Circle of curvature'),
        select('curve', 'plane', 'Plane', [['none', 'None'], ['osculating', 'Osculating, with T and N'], ['normal', 'Normal, with N and B'], ['rectifying', 'Rectifying, with T and B']]),
        checkbox('curve', 'axis', 'Axis around which the frame turns'),
        help('The circle has the radius 1/<i>κ</i> and lies in the osculating plane. It fits the curve better than any other circle. The axis is the Darboux vector <b>Ω</b> = <i>τ</i><b>T</b> + <i>κ</i><b>B</b>.')),
      plain('Now', metrics(app, [['Parameter <i>t</i>', now((m) => m.here.t)], ['Length <i>s</i>', now((m) => m.here.s)], ['Curvature <i>κ</i>', now((m) => m.here.kappa)], ['Torsion <i>τ</i>', now((m) => m.here.tau)], ['Radius of curvature 1/<i>κ</i>', now((m) => (m.here.kappa > 1e-6 ? 1 / m.here.kappa : NaN))]])));
    const { low, high } = model.surface, limits = [0, 1].map((k) => [Math.floor(1e6 * low[k]) / 1e6, Math.ceil(1e6 * high[k]) / 1e6]);
    return panel.append(
      section('Where',
        help(`${entryOf(app.scene).coordinates} The point can also be dragged in the picture.`),
        ...['u', 'v'].map((name, k) => slider('point', name, i(name), { min: limits[k][0], max: limits[k][1], step: (limits[k][1] - limits[k][0]) / 1000, limits: limits[k] })),
        slider('point', 'angle', 'Direction, in degrees', { min: -180, max: 180, step: 1, hint: 'Measured from <b>r</b><sub>u</sub>. A geodesic starts in this direction.' }),
        lookAt()),
      section('Show there',
        checkbox('point', 'basis', 'Basis of the coordinates, <b>r</b><sub><i>u</i></sub> and <b>r</b><sub><i>v</i></sub>'),
        checkbox('point', 'normal', 'Normal n'),
        checkbox('point', 'plane', 'Tangent plane'),
        checkbox('point', 'reciprocal', 'Reciprocal basis, <b>r</b><sup><i>u</i></sup> and <b>r</b><sup><i>v</i></sup>'),
        checkbox('point', 'principal', 'Principal directions'),
        select('point', 'circles', 'Circles of curvature', [['none', 'None'], ['direction', 'In the direction of the line'], ['principal', 'In the principal directions']]),
        checkbox('point', 'paraboloid', 'Paraboloid that fits best')),
      plain('What they are',
        help('<b>r</b><sub>u</sub> = ∂<b>r</b>/∂<i>u</i> says how the point moves when only <i>u</i> changes, and <b>r</b><sub>v</sub> the same for <i>v</i>. They span the tangent plane, but in general they are not perpendicular, and their lengths differ from place to place. Dot products of the two are the metric <i>g</i><sub>ij</sub>.'),
        help('The normal is <b>n</b> = <b>r</b><sub>u</sub> × <b>r</b><sub>v</sub> / |<b>r</b><sub>u</sub> × <b>r</b><sub>v</sub>|. The reciprocal vectors <b>r</b><sup>u</sup> and <b>r</b><sup>v</sup> have <b>r</b><sup>i</sup> · <b>r</b><sub>j</sub> = 1 for <i>i</i> = <i>j</i>, and otherwise 0.')));
  }

  // ------------------------------------------- Moves and turns of a frame
  function moves() {
    const { path } = app.scene, { moves: kind } = path, { bracket } = LOOPS[kind], turns = kind !== 'h1h2', left = (k, each) => now((m) => m.left(app.scene, each)?.[k] ?? NaN);
    return [
      section('The moves',
        select('path', 'moves', 'Which two', Object.entries(LOOPS).map(([key, { label }]) => [key, label])),
        slider('path', 'side', 'Length of the moves along the axes', { min: 0.02, max: 2, log: true }),
        turns && slider('path', 'swing', 'Angle of the turns, in degrees', { min: 2, max: 90, step: 1 }),
        help('<i>H</i><sub>1</sub> and <i>H</i><sub>2</sub> carry the frame along its own axes, without turning it. <i>V</i> turns it on the spot. A minus means the opposite move.')),
      plain('What is left over', metrics(app, [
        ['Shift along <b>e</b><sub>1</sub>', left(0)], ['Shift along <b>e</b><sub>2</sub>', left(1)], ['Turn', now((m) => degrees(m.left(app.scene)?.[2]))]])),
      plain('Divided by the size of the moves', metrics(app, [
        ['Along <i>H</i><sub>1</sub>', left(0, true)], ['Along <i>H</i><sub>2</sub>', left(1, true)], ['Along <i>V</i>', left(2, true)], ['<i>K</i> at the start', now((m) => m.surface.at(...m.q).K)], ['Lie algebra', now((m) => m.algebra ?? 'none, as K changes')]]),
        h('p', { class: 'equation', html: bracket }),
        help('The first three are in radians and lengths. For small moves they go to the bracket of the two. The three moves make up a Lie algebra only if <i>K</i> is the same everywhere.')),
    ];
  }

  function turns() {
    const { rotation: r } = app.scene, degree = (key, label, min, max) => slider('rotation', key, label, { min, max, step: 1 }), axis = (two, name) => [degree(`theta${two}`, `Axis${name}: angle from <i>z</i>, in degrees`, 0, 180), degree(`phi${two}`, `Axis${name}: angle around <i>z</i>, in degrees`, 0, 360)];
    const g = (read) => now((m) => (m.state?.g ? read(m.state.g, m) : NaN)), vector = (v) => v.map((x) => format(Math.abs(x) < 1e-9 ? 0 : x, 2)).join(', ');
    return [
      section('The turn',
        choice('rotation', 'kind', 'What to do', [['one', 'One axis'], ['two', 'Two axes'], ['loop', 'Two full turns']]),
        axis('', r.kind === 'two' ? ' <b>a</b>' : ''),
        r.kind !== 'loop' && degree('angle', r.kind === 'two' ? 'Turn around <b>a</b>, in degrees' : 'Turn, in degrees', -720, 720),
        r.kind === 'two' && [axis('2', ' <b>b</b>'), degree('angle2', 'Turn around <b>b</b>, in degrees', -720, 720), choice('rotation', 'order', 'Order', [['ab', 'First a, then b'], ['ba', 'First b, then a']])],
        r.kind === 'loop' && slider('rotation', 'pull', 'Pull together', { min: 0, max: 1, step: 0.01, hint: 'Both full turns happen at the same time. At 0 they have the same axis, which makes 720°. At 1 the axes are opposite, and nothing moves.' }),
        help('The axes can also be dragged in the picture.')),
      moving(),
      section('Show', checkbox('rotation', 'field', 'Velocity of the points'), checkbox('rotation', 'globe', 'Turn the lines on the sphere, too')),
      plain('Turned so far', metrics(app, [
        ['Angle, up to 180°', g((q) => degrees(angleOfTurn(q)))], ['Axis', g((q) => { const a = angleOfTurn(q);  return a < 1e-9 ? '—' : vector(inBall(q).map((x) => x / a)); })],
        ['Quaternion', g(vector)],
        ...(r.kind === 'two' ? [['Between the two orders, at the end', now((m) => degrees(m.difference))]] : []),
      ]), help('This is the one turn that leads from the start to now. The quaternion is the same turn in the group SU(2), where a turn by 360° is −1 and only 720° is 1.')),
    ];
  }

  // --------------------------------------------------- Line and transport
  function line(panel) {
    const { path, transport: t } = app.scene;
    if (isCurve(app.scene)) return panel.append(moving(), section('Curve', slider('curve', 'thickness', 'Thickness', { min: 0.2, max: 4, step: 0.1 })),
      section('On a surface', help('Geodesics and parallel transport need a surface. Choose one on the tab above.')));
    const { kind } = path, about = LINES[kind], small = { min: 0.01, max: 0.5, step: 0.01 };
    return panel.append(...[
      section('Line',
        select('path', 'kind', 'Kind', Object.entries(LINES).map(([key, { label }]) => [key, label, key === 'none' ? undefined : ['bracket', 'rotation'].includes(key) ? 'Moves of a frame' : ['geodesic', 'shortest', 'triangle', 'circle'].includes(key) ? 'Geodesics' : ['u', 'v', 'box'].includes(key) ? 'Along the coordinates' : 'Others'])),
        help(about.text),
        about.long && slider('path', 'length', 'Length', { min: 0.2, max: 60, log: true }),
        about.aims && slider('point', 'angle', 'Direction, in degrees', { min: -180, max: 180, step: 1 }),
        ['u', 'v'].includes(kind) && rows(button('Go the other way', () => app.change('point', 'angle', +(((app.scene.point.angle + 360) % 360) - 180).toFixed(3)))),
        kind === 'circle' && [slider('path', 'radius', 'Radius', { min: 0.05, max: 3, log: true }), checkbox('path', 'rings', 'Geodesics from the middle, and smaller circles')],
        kind === 'box' && [slider('path', 'width_u', 'Width along <i>u</i>, as a part of the range', small), slider('path', 'width_v', 'Width along <i>v</i>', small)],
        kind === 'geodesic' && [
          slider('path', 'fan', 'Neighbours', { min: 0, max: 36, step: 1, hint: 'Geodesics from the same point. They run together where <i>K</i> is positive, and apart where it is negative.' }),
          path.fan > 0 && [slider('path', 'spread', 'Angle between the outer ones, in degrees', { min: 5, max: 360, step: 5 }), checkbox('path', 'rings', 'Lines through points at equal distances')]]),
      ...(kind === 'rotation' ? (app.model.turning ? turns() : []) : kind === 'bracket' ? [...moves(), moving()] : []),
      kind !== 'none' && !isGiven(app.scene) && moving(),
      !isGiven(app.scene) && section('Parallel transport',
        checkbox('transport', 'vector', 'Carry a vector along'),
        t.vector && [
          slider('transport', 'angle', 'Its angle to the line at the start, in degrees', { min: -180, max: 180, step: 1 }),
          slider('transport', 'copies', 'Arrows left behind', { min: 0, max: 60, step: 1 }),
          checkbox('transport', 'space', 'Compare with an arrow that is parallel in space')],
        checkbox('transport', 'rolled', 'Roll the line out on the tangent plane'),
        help('Carried along means: at every small step, the vector stays parallel to itself in space, and is then laid back into the tangent plane. It never turns around the normal. The arrows left behind are what a being on the surface would call parallel.')),
      kind !== 'none' && !isGiven(app.scene) && plain('Around a closed line', metrics(app, [
        ['Holonomy', now((m) => (m.closing ? (m.closing.reversed ? 'upside down' : degrees(m.closing.angle)) : 'not closed'))],
        ['∫<i>K</i> d<i>A</i> inside', now((m) => (m.closing?.inside ? degrees(m.closing.inside.curvature) : '—'))],
        ['Area inside', now((m) => m.closing?.inside?.area ?? NaN)],
        ...(kind === 'triangle' ? [['Sum of the three angles', now((m) => (m.closing?.turning ? degrees(3 * Math.PI - m.closing.turning.corners) : '—'))]] : []),
        ...(kind === 'box' ? [['Holonomy / area, in radians', now((m) => (m.closing?.inside ? m.closing.angle / m.closing.inside.area : NaN))], ['<i>K</i> at the point', now((m) => m.surface.at(...m.q).K)]] : []),
      ]), help('An area is negative if the line goes around it clockwise. The holonomy is the angle by which the vector has turned when it is back. It equals the total Gaussian curvature inside, up to full turns. The page computes the two in different ways.')),
    ].filter(Boolean));
  }

  // ---------------------------------------------------------------- Frames
  function frames(panel) {
    const { frame: f, curve: c } = app.scene;
    if (isCurve(app.scene)) {
      const copies = slider('curve', 'copies', 'Frames left behind', { min: 0, max: 100, step: 1 });
      return panel.append(
        section('Frenet and Serret', checkbox('curve', 'frenet', 'Show T, N and B'),
          help('<b>T</b> is the tangent, <b>N</b> points to where the curve bends, and <b>B</b> = <b>T</b> × <b>N</b>. Along the curve,'),
          h('p', { class: 'equation', html: '<b>T</b>′ = <i>κ</i><b>N</b>,  <b>N</b>′ = −<i>κ</i><b>T</b> + <i>τ</i><b>B</b>,  <b>B</b>′ = −<i>τ</i><b>N</b>' }),
          help('Where <i>κ</i> is 0, this frame does not exist.')),
        section('Parallel frame', checkbox('curve', 'parallel', 'Show the parallel frame'),
          c.parallel && slider('curve', 'angle', 'Angle at the start, in degrees', { min: -180, max: 180, step: 1 }),
          help('<b>e</b><sub>1</sub> and <b>e</b><sub>2</sub> never turn around the tangent. This is the frame of Bishop. It exists on every smooth curve, and is good for sweeping a shape along it.')),
        section('Traces', copies, select('curve', 'ribbon', 'Ribbon', [['none', 'None'], ['frenet', 'From the curve to N'], ['parallel', 'From the curve to e₁']])),
        plain('How the Frenet–Serret frame moves', metrics(app, [['It goes along <b>T</b> by', () => 1], ['It turns around <b>T</b> by <i>τ</i>', now((m) => m.here.tau)], ['Around <b>N</b> by', () => 0], ['Around <b>B</b> by <i>κ</i>', now((m) => m.here.kappa)]]), help('Per unit of length, angles in radians.')));
    }
    if (isGiven(app.scene)) return panel.append(
      section('Frame, or zweibein', checkbox('frame', 'show', 'Show the frame'), help(app.scene.path.kind === 'bracket' ? 'The loop of moves on the tab above says how the frame goes.' : 'The sphere takes the frame along. All frames on a sphere are the rotations of a single one: the three vectors <b>e</b><sub>1</sub>, <b>e</b><sub>2</sub> and <b>n</b> are the columns of a rotation matrix.'),
        app.scene.path.kind === 'rotation' && [slider('frame', 'angle', 'Turned by, in degrees', { min: -180, max: 180, step: 1 }), slider('frame', 'copies', 'Frames left behind', { min: 0, max: 60, step: 1 })]));
    const motion = () => { const { model } = app;  return f.show && model.length > 0 ? model.path.motion(model.here.s, f.kind, f.angle * RAD, f.turn * RAD) : null; };
    const split = isSplit(app.scene), part = (which, k) => () => motion()?.[which][k] ?? NaN, axes = f.kind === 'frenet' ? ['T', 'N', 'B'] : ['e</b><sub>1</sub><b>', 'e</b><sub>2</sub><b>', 'n'];
    const reading = { parallel: 'It does not turn around the normal: that is what parallel means here. It still tips over with the surface.', darboux: 'Around <b>n</b> it turns by the geodesic curvature <i>κ</i><sub>g</sub>, around <b>e</b><sub>2</sub> by the normal curvature <i>κ</i><sub>n</sub>, and around <b>e</b><sub>1</sub> by −<i>τ</i><sub>g</sub>, the geodesic torsion.', turning: 'Around <b>n</b> it always turns at the same rate.', coordinate: 'How it turns around <b>n</b> is the spin connection of these coordinates, along this line.', principal: 'It turns around <b>n</b> as the principal directions do.', frenet: 'Around <b>B</b> it turns by the curvature of the line, and around <b>T</b> by its torsion.' }[f.kind];
    return panel.append(...[
      section('Frame, or zweibein',
        checkbox('frame', 'show', 'Show the frame'),
        select('frame', 'kind', 'Kind', Object.entries(FRAMES).map(([key, { label }]) => [key, label])),
        help(FRAMES[f.kind].text),
        f.kind === 'turning' && slider('frame', 'turn', 'Turn from start to end, in degrees', { min: -720, max: 720, step: 5 }),
        ['parallel', 'darboux', 'turning', 'coordinate'].includes(f.kind) && slider('frame', 'angle', 'Turned by, in degrees', { min: -180, max: 180, step: 1 }),
        slider('frame', 'copies', 'Frames left behind', { min: 0, max: 60, step: 1 }),
        !split && checkbox('frame', 'axis', 'Axis around which it turns')),
      f.show && f.kind !== 'frenet' && app.scene.path.kind !== 'none' && section('Horizontal and vertical motion',
        checkbox('frame', 'split', 'Split the motion in the bundle of frames'),
        help('All frames at one point are a <b>fibre</b>. <b>Vertical</b> means along the fibre: the frame turns, and the point stays. <b>Horizontal</b> means from fibre to fibre, by parallel transport. This has nothing to do with up and down in space.'),
        split && [
          slider('frame', 'steps', 'One after the other, in so many steps', { min: 0, max: 24, step: 1, hint: 'With 0, both happen at the same time.' }),
          select('frame', 'from', 'Angles in the graph are measured from', [['parallel', 'a frame that is carried along'], ['coordinate', 'the frame of the coordinates']])]),
      split && plain('The two parts of the motion', metrics(app, [
        ['Horizontal, <i>θ</i><sup>1</sup> = <b>T</b> · <b>e</b><sub>1</sub>', now((m) => (m.lift ? dot(m.here.T, m.lift.frame(m.here, f.angle * RAD)[0]) : NaN))],
        ['Horizontal, <i>θ</i><sup>2</sup> = <b>T</b> · <b>e</b><sub>2</sub>', now((m) => (m.lift ? dot(m.here.T, m.lift.frame(m.here, f.angle * RAD)[1]) : NaN))],
        ['Vertical, <i>ω</i>', now((m) => m.lift?.rate(m.here.s) ?? NaN)],
        ['Along the fibres so far', now((m) => degrees(m.state?.angle))],
        ['On the whole line', now((m) => degrees(m.lift?.total))],
        ['Holonomy', now((m) => (m.closing && !m.closing.reversed ? degrees(m.closing.angle) : m.closing ? 'upside down' : 'not closed'))],
        ['From the first frame to the last', now((m) => (m.closing && !m.closing.reversed && m.lift ? degrees(m.lift.total + m.closing.angle) : '—'))],
      ]), help('The first three are per unit of length, with angles in radians. The velocity of the frame in the bundle is <i>θ</i><sup>1</sup><i>H</i><sub>1</sub> + <i>θ</i><sup>2</sup><i>H</i><sub>2</sub> + <i>ωV</i>, where <i>H</i><sub>a</sub> carries the frame along its own axis <b>e</b><sub>a</sub>, and <i>V</i> turns it. The connection form is <i>ω</i> = <b>e</b><sub>2</sub> · D<b>e</b><sub>1</sub>/d<i>s</i>. The holonomy is known up to full turns.')),
      f.show && !split && plain('How it moves along the line',
        app.scene.path.kind === 'none' ? help('Choose a line on the tab above.') : metrics(app, [
          ...axes.map((name, k) => [`Goes along <b>${name}</b> by`, part('going', k)]), ...axes.map((name, k) => [`Turns around <b>${name}</b> by`, part('turning', k)])]),
        help(`Per unit of length, angles in radians, and along its own axes. ${reading}`)),
      plain('Frame and basis',
        help('A frame has two perpendicular unit vectors in the tangent plane, and the normal as the third. The basis <b>r</b><sub>u</sub>, <b>r</b><sub>v</sub> comes from the coordinates and is usually neither. The zweibein says how one is made from the other: <b>e</b><sub>a</sub> = <i>e</i><sub>a</sub><sup>u</sup> <b>r</b><sub>u</sub> + <i>e</i><sub>a</sub><sup>v</sup> <b>r</b><sub>v</sub>. The numbers are on the Analysis tab.'),
        checkbox('point', 'basis', 'Show the basis of the coordinates, too')),
    ].filter(Boolean));
  }

  // --------------------------------------------------------------- Display
  function display(panel) {
    const { view, system } = app.scene, percent = { min: 0, max: 1, step: 0.01 }, quantity = QUANTITIES[view.colour], curve = isCurve(app.scene);
    const hold = h('input', { type: 'checkbox', onchange: () => app.keepColours(hold.checked) });
    hold.checked = app.viewer.scale.held;
    const from = (name, label) => button(label, () => app.viewer.lookFrom(name));
    panel.append(...[
      section(curve ? 'Curve' : 'Surface',
        select('view', 'colour', 'Colour by', COLOURS[system.kind].map((key) => [key, key === 'plain' ? 'Plain' : QUANTITIES[key].label])),
        view.colour === 'index' && help('It tells the shape from the size: −1 is a cup, −½ a groove, 0 a saddle, ½ a ridge and 1 a cap.'),
        quantity && !quantity.fixed && h('label', { class: 'checkbox' }, hold, 'Keep the present colour range'),
        quantity?.zero && select('view', 'map', 'Colours for amounts', [['viridis', 'Viridis'], ['blues', 'Blues']]),
        curve ? slider('curve', 'thickness', 'Thickness', { min: 0.2, max: 4, step: 0.1 }) : slider('view', 'surface', 'Opacity', { ...percent, hint: 'Below 1 the far side shines through.' })),
      !curve && section('Lines on it',
        checkbox('view', 'net', 'Lines of the coordinates'),
        slider('view', 'lines', 'How many', { min: 4, max: 60, step: 1 }),
        select('view', 'field', 'Directions', [['none', 'None'], ['principal', 'Principal directions'], ['asymptotic', 'Asymptotic directions'], ['coordinates', 'Basis of the coordinates']]),
        view.field === 'principal' && help('Orange is the direction of the larger curvature, and blue of the smaller one. Where they are equal there is no such direction, and around these places the lines have defects.'),
        view.field === 'asymptotic' && help('In these directions the surface is not bent. They exist only where the Gaussian curvature is negative.')),
      section('Arrows',
        slider('view', 'size', 'Size', { min: 0.3, max: 2, step: 0.05 }),
        checkbox('view', 'labels', 'Names'),
        !curve && checkbox('view', 'hidden', 'Show faintly what is behind the surface')),
      section('View',
        h('div', { class: 'control' }, h('div', { class: 'control__label' }, 'Look from'), rows(from('top', 'The top'), from('front', 'The front'), from('side', 'The side'), from('slanted', 'Aside'), from('high', 'Higher up'))),
        checkbox('view', 'spin', 'Turn slowly'),
        checkbox('view', 'perspective', 'Perspective'),
        slider('view', 'fog', 'Fade with distance', percent),
        select('view', 'background', 'Background', [['paper', 'Paper'], ['white', 'White'], ['black', 'Black']])),
      section('Graph on the picture', select('view', 'graph', 'Show', [['none', 'None'], ...graphsFor(app.scene).map(([key, g]) => [key, g.label])])),
    ].filter(Boolean));
  }

  // -------------------------------------------------------------- Analysis
  function analysis(panel) {
    const { scene } = app;
    if (isCurve(scene)) panel.append(
      plain('At the point', metrics(app, [['Curvature <i>κ</i>', now((m) => m.here.kappa)], ['Torsion <i>τ</i>', now((m) => m.here.tau)], ['Length <i>s</i>', now((m) => m.here.s)]])),
      plain('Whole curve', metrics(app, [
        ['Length', now((m) => m.length)], ['∫<i>κ</i> d<i>s</i> / 2π', now((m) => m.curve.totals.curvature / (2 * Math.PI))], ['∫<i>τ</i> d<i>s</i> / 2π', now((m) => m.curve.totals.torsion ?? NaN)],
        ...(app.model.curve.closed ? [['Writhe', now((m) => m.curve.totals.writhe)], ['Parallel frame turned after one round', now((m) => degrees(m.curve.totals.gap))]] : []),
      ]), help(app.model.curve.closed ? 'The total curvature of a closed curve is at least one full turn (Fenchel), and more than two if it is knotted (Fáry and Milnor). The writhe says how much the curve coils around itself. The parallel frame comes back turned by 360° times the writhe, up to full turns (Fuller).' : 'The curve is open. A closed one also has a writhe.')));
    else {
      const at = (read) => () => read(app.model.local), G = (k, a, b) => `Γ<sup>${k}</sup><sub>${a}${b}</sub>`;
      const zweibein = () => { const { model } = app, p = model.local, e = scene.frame.show && scene.frame.kind !== 'frenet' ? model.frame(scene).slice(0, 2) : [p.e1, p.e2];  return e.map((x) => { const low = [dot(x, p.ru), dot(x, p.rv)];  return p.inverse.map((row) => row[0] * low[0] + row[1] * low[1]); }); };
      panel.append(
        plain('Curvature at the point', metrics(app, [
          ['Gaussian <i>K</i> = <i>k</i><sub>1</sub><i>k</i><sub>2</sub>', now((m) => m.local.K)], ['Mean <i>H</i> = (<i>k</i><sub>1</sub> + <i>k</i><sub>2</sub>)/2', now((m) => m.local.H)], ['Principal <i>k</i><sub>1</sub>', now((m) => m.local.k1)], ['Principal <i>k</i><sub>2</sub>', now((m) => m.local.k2)],
        ])),
        plain('Metric and shape at the point', matrices([
          ['Metric <i>g</i><sub>ij</sub>', 2, at((p) => p.g)], ['Inverse <i>g</i><sup>ij</sup>', 2, at((p) => p.inverse)], ['Second form <i>b</i><sub>ij</sub>', 2, at((p) => p.b)],
          ['Shape operator <i>b</i><sub>i</sub><sup>j</sup>', 2, at((p) => p.b.map((row) => [0, 1].map((k) => row[0] * p.inverse[0][k] + row[1] * p.inverse[1][k])))],
          [`Zweibein <i>e</i><sub>a</sub><sup>i</sup>`, 2, zweibein],
        ]), help('Rows and columns are <i>u</i> and <i>v</i>. For the zweibein, the rows are <b>e</b><sub>1</sub> and <b>e</b><sub>2</sub>, and Σ<sub>a</sub> <i>e</i><sub>a</sub><sup>i</sup> <i>e</i><sub>a</sub><sup>j</sup> = <i>g</i><sup>ij</sup>. <i>K</i> is the determinant of the shape operator, and <i>H</i> half of its trace.')),
        plain('Christoffel symbols', metrics(app, ['u', 'v'].flatMap((k, a) => [[0, 0], [0, 1], [1, 1]].map(([b, c]) => [G(k, 'uv'[b], 'uv'[c]), now((m) => { const x = m.local.gamma[a][b][c];  return Math.abs(x) < 1e-12 ? 0 : x; })]))),
          help('How the basis changes from place to place, as seen in the tangent plane: ∂<sub>i</sub><b>r</b><sub>j</sub> = Γ<sup>k</sup><sub>ij</sub> <b>r</b><sub>k</sub> − <i>b</i><sub>ij</sub><b>n</b>.')));
      if (scene.path.kind !== 'none') {
        const rate = (key) => now(({ path, here }) => { const r = path.rates, a = r[here.index], b = r[Math.min(here.index + 1, r.length - 1)], f = b.s > a.s ? (here.s - a.s) / (b.s - a.s) : 0;  return a[key] + f * (b[key] - a[key]); });
        panel.append(plain('Line at the point', metrics(app, [['Geodesic curvature <i>κ</i><sub>g</sub>', rate('geodesic')], ['Normal curvature <i>κ</i><sub>n</sub>', rate('normal')], ['Geodesic torsion <i>τ</i><sub>g</sub>', rate('torsion')]]), help('<i>κ</i><sub>g</sub> is what a being on the surface can feel, and is 0 for a geodesic. <i>κ</i><sub>n</sub> is forced by the surface.')),
          ...(isGiven(scene) ? [] : [plain('Gauss and Bonnet', metrics(app, [
            ['Turning of the line, ∫<i>κ</i><sub>g</sub> d<i>s</i>', now((m) => (m.closing?.turning ? degrees(m.closing.turning.smooth) : 'not closed'))], ['Turning at the corners', now((m) => (m.closing?.turning ? degrees(m.closing.turning.corners) : '—'))],
            ['∫<i>K</i> d<i>A</i> inside', now((m) => (m.closing?.inside ? degrees(m.closing.inside.curvature) : '—'))],
            ['Sum', now((m) => (m.closing?.inside && m.closing.turning ? degrees(m.closing.inside.curvature + m.closing.turning.smooth + m.closing.turning.corners) : '—'))],
            ['Holonomy', now((m) => (m.closing && !m.closing.reversed ? degrees(m.closing.angle) : '—'))],
          ]), help('For a line around a piece without holes, the sum is 360°.'))]));
      }
    }
    for (const [, spec] of graphsFor(scene)) {
      const graph = spec.make(), refresh = () => spec.fill(graph, app);
      panel.append(plain(spec.label, graph.element, ...[graphKey(spec), graphNote(spec)].filter(Boolean)));
      app.shownGraphs.add({ element: graph.element, refresh });
      refresh();                                              // at once, because the picture is not drawn again as long as nothing moves
    }
  }

  // ---------------------------------------------------------------- Export
  function exporting(panel) {
    const message = h('p', { class: 'help-text', role: 'status' });
    const attempt = async (action) => {
      message.textContent = '';
      try { await action(); } catch (error) { message.textContent = `Not done. ${error instanceof SyntaxError ? 'This file is not valid JSON.' : error.message}`; }
    };
    const input = h('input', {
      type: 'file', accept: 'application/json,.json', hidden: true,
      onchange: () => attempt(async () => {
        const file = input.files[0];
        input.value = '';
        if (file) app.loadScene(JSON.parse(await file.text()));
      }),
    }), curve = isCurve(app.scene);
    const group = (title, about, ...children) => h('section', { class: 'panel-section' }, h('h2', {}, title), h('p', { class: 'panel-section__desc' }, about), rows(...children));
    panel.append(
      group('Picture', 'What is on screen, as a PNG file. The large one has three times as many pixels in each direction, for print.', button('Save picture', () => app.savePicture()), button('Large picture', () => app.savePicture(3))),
      group('Table', curve ? 'In CSV format: the points of the curve, both frames, curvature and torsion.' : `In CSV format: the points of the line, its tangents and normals, ${isGiven(scene) ? 'the first axis of the frame' : 'the vector that is carried along'}, and all curvatures.`, button(curve ? 'Curve' : 'Line', () => app.saveLine())),
      group('For other programs', `The ${curve ? 'curve as a thin tube' : 'surface'}, as a Wavefront OBJ file. Blender, ParaView and MeshLab can read it.`, button(curve ? 'Tube (OBJ)' : 'Surface (OBJ)', () => app.saveObj())),
      group('To do it yourself', `A Python script that finds ${curve ? 'curvature and torsion' : 'the metric, the Christoffel symbols and the curvatures of this surface, and a geodesic from the present point'}. It needs SymPy and SciPy.`, button('Script (Python)', () => app.saveScript())),
      message, input,
      group('Everything', 'All settings, as a JSON file that this page can load again. Nothing is stored on a server.',
        button('Save everything', () => download(app.fileName('scene', 'json'), JSON.stringify(app.scene, null, 1), 'application/json')), button('Load', () => input.click())));
  }

  // ----------------------------------------------------------------- Guide
  const rich = (tag, html, properties = {}) => h(tag, { ...properties, html });

  function guide(panel) {
    const example = EXAMPLES.find((e) => e.id === app.scene.id);
    if (example) {
      const { intro, sections, references = [] } = example.guide;
      panel.append(h('section', { class: 'panel-section guide' },
        h('h2', {}, example.label), rich('p', intro),
        ...sections.flatMap((s) => [
          h('h3', {}, s.title),
          ...(s.body ?? []).map((text) => rich('p', text)),
          s.tries && h('div', { class: 'tries' }, ...s.tries.map((t) => button('', () => app.attempt(t), { html: t.label }))),
          s.list && h('ul', {}, ...s.list.map((text) => rich('li', text))),
        ].filter(Boolean))));
      if (references.length) panel.append(sources('Further reading', references));
    }
    panel.append(h('section', { class: 'panel-section guide' },
      h('h2', {}, 'With the mouse'),
      h('ul', {}, ...[
        '<b>Drag the point</b> to move it, and the tip of the <b>dark arrow</b> to turn the direction of the line.',
        '<b>Drag the orange point</b> along the line. Run does the same.',
        '<b>Drag the tip</b> of the orange vector, of <b>e</b><sub>1</sub>, or of the axis of a sphere to turn them.',
        '<b>Drag next to them</b> to turn the picture, <b>wheel</b> or right button to zoom, <b>Shift + drag</b> to move it.',
        'The tools at the right <b>shoot a geodesic</b>, <b>draw a line</b>, or make a <b>triangle</b>.',
      ].map((text) => rich('li', text))),
      rich('p', 'Keys: space runs or pauses, L looks at the point, 0 shows everything.'),
      h('h3', {}, 'Colours'),
      rich('ul', '<li><b>Blue</b>: the basis that comes from the coordinates; on a curve, the frame of Frenet and Serret.</li><li><b>Green</b>: the frame, or the parallel frame of a curve.</li><li><b>Orange</b>: what is carried along.</li><li><b>Purple</b>: turns, and the axes around which something turns.</li><li><b>Dark</b>: the line and the normal.</li>'),
      h('h3', {}, 'Signs'),
      rich('p', 'A sphere with its normal outwards has positive curvatures, <i>b</i><sub>ij</sub> = −<b>n</b> · ∂<sub>i</sub>∂<sub>j</sub><b>r</b>. Many books choose the opposite sign. <i>K</i> is the same for both.')));
    panel.append(sources('Books and reviews', ['docarmo', 'needham', 'kamien2002', 'deserno2015']));
  }

  function sources(title, keys) {
    return plain(title, h('ul', { class: 'sources' }, ...keys.map((key) => { const [text, doi] = REFERENCES[key];  return h('li', {}, `${text}. `, doi && link(`https://doi.org/${doi}`, `doi:${doi}`)); })));
  }

  // --------------------------------------------------------------- Credits
  function credits(panel) {
    panel.append(h('section', { class: 'panel-section guide' }, h('h2', {}, 'This page'),
      h('p', {}, h('b', {}, 'Rastko Sknepnek'), h('br'), 'University of Dundee'),
      h('p', {}, 'The page runs in your browser and sends nothing to a server. Its look is that of Vertex Model Explorer, SAMoS Explorer, Thomson Explorer and Shell Explorer.')),
    h('section', { class: 'panel-section guide' }, h('h2', {}, 'How it computes'),
      h('p', {}, 'Surfaces and curves are formulas. The page differentiates them with symbols, so metric, normals and curvatures have no error from a mesh. The mesh that you see is only for the picture.'),
      h('p', {}, 'Geodesics and other lines are integrated with the method of Runge and Kutta. Parallel transport turns the vector by the smallest rotation from one normal to the next. The total curvature inside a closed line is computed as an integral around it, so it can be compared with the holonomy.'),
      h('p', {}, 'The checks are described in the file ', h('b', {}, 'notes/validation.md'), '.')),
    sources('Methods and data', ['bishop1975', 'wang2008', 'fuller1971', 'koenderink1992', 'evans1972']));
  }

  return [
    { id: 'guide', label: 'Guide', icon: 'notes', render: guide },
    { id: 'shape', label: 'Surface or curve', icon: 'surface', render: shape },
    { id: 'point', label: 'Point', icon: 'point', render: point },
    { id: 'line', label: 'Line and transport', icon: 'path', render: line },
    { id: 'frames', label: 'Frames', icon: 'frames', render: frames },
    { id: 'display', label: 'Display', icon: 'visualisation', render: display },
    { id: 'analysis', label: 'Analysis', icon: 'analysis', render: analysis },
    { id: 'export', label: 'Export', icon: 'export', render: exporting },
    { id: 'credits', label: 'Credits', icon: 'credits', render: credits },
  ];
}
