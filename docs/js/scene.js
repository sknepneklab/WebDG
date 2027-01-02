// A scene is everything needed to set up the page: the surface or curve, the point, the line, what is carried along it,
// and the view. Examples, saved files and the page itself all use this one format.

import { CURVES } from './math/curves.js';
import { Formulas, words } from './math/formula.js';
import { LOOPS } from './math/moves.js';
import { SURFACES } from './math/surfaces.js';

export const FORMAT = 'webdg-scene';
export const VERSION = 1;

/** Formulas for surfaces and curves of one's own. a, b and c have sliders. */
const OWN = { a: { label: '<i>a</i>', value: 1, min: -3, max: 3, step: 0.01 }, b: { label: '<i>b</i>', value: 1, min: -3, max: 3, step: 0.01 }, c: { label: '<i>c</i>', value: 1, min: -3, max: 3, step: 0.01 } };

export function defaultScene() {
  return {
    format: FORMAT,
    version: VERSION,
    id: 'free',
    label: 'Free exploration',
    system: {
      kind: 'surface', surface: 'torus', curve: 'helix', flip: false,
      height: 'a*sin(x)*cos(b*y)', x: 'u', y: 'v*cos(a*u)', z: 'v*sin(a*u)', u_from: '-2', u_to: '2', v_from: '-1.5', v_to: '1.5',
      cx: 'cos(t)', cy: 'sin(2*t)', cz: 'a*sin(t)', t_from: '0', t_to: '2*pi', kappa: '1 + a*cos(s)', tau: 'b/2', s_to: '20',
    },
    shape: {},                                           // values of the parameters, such as { R: 1.5, r: 0.6 }
    point: { u: 0, v: 0, angle: 30, basis: true, normal: true, plane: true, principal: false, reciprocal: false, circles: 'none', paraboloid: false },
    path: { kind: 'geodesic', length: 4, position: 0, speed: 1, repeat: false, radius: 0.5, width_u: 0.15, width_v: 0.15, corners: [], target: [], drawn: [], closed: true, fan: 0, spread: 60, rings: false, moves: 'h1h2', side: 0.6, swing: 30 },
    rotation: { kind: 'one', theta: 35, phi: 250, angle: 360, theta2: 90, phi2: 0, angle2: 90, order: 'ab', pull: 0, field: true, globe: true },
    transport: { vector: false, angle: 90, copies: 12, space: false, rolled: false },
    frame: { show: false, kind: 'parallel', angle: 0, turn: 360, copies: 0, axis: false, split: false, steps: 0, from: 'parallel' },
    curve: { frenet: true, parallel: false, angle: 0, copies: 0, ribbon: 'none', plane: 'none', circle: false, axis: false, thickness: 1 },
    view: {
      colour: 'plain', map: 'viridis', surface: 1, net: true, lines: 24, field: 'none', size: 1, labels: true, hidden: true,
      fog: 0.2, perspective: true, spin: false, graph: 'none', background: 'paper',
    },
  };
}

// Limits of every number. The controls use them, and so does the check of a loaded file.
export const LIMITS = {
  point: { u: [-1e3, 1e3], v: [-1e3, 1e3], angle: [-360, 360] },
  path: { length: [0.01, 500], position: [0, 1], speed: [0.05, 20], radius: [0.001, 50], width_u: [0.005, 0.9], width_v: [0.005, 0.9], fan: [0, 72], spread: [1, 360], side: [0.01, 20], swing: [1, 180] },
  rotation: { theta: [0, 180], phi: [-360, 360], angle: [-720, 720], theta2: [0, 180], phi2: [-360, 360], angle2: [-720, 720], pull: [0, 1] },
  transport: { angle: [-360, 360], copies: [0, 100] },
  frame: { angle: [-360, 360], turn: [-3600, 3600], copies: [0, 100], steps: [0, 60] },
  curve: { angle: [-360, 360], copies: [0, 200], thickness: [0.2, 4] },
  view: { surface: [0, 1], lines: [2, 100], size: [0.2, 3], fog: [0, 1] },
};
const WHOLE = { path: ['fan'], transport: ['copies'], frame: ['copies', 'steps'], curve: ['copies'], view: ['lines'] };

/** Kinds of lines. aims: the direction at the point matters; long: the length can be chosen */
export const LINES = {
  none: { label: 'None, only the point', text: 'Everything is shown at the point.' },
  geodesic: { label: 'Geodesic', aims: true, long: true, text: 'The straightest line: it turns neither left nor right, and bends only as much as the surface does.' },
  shortest: { label: 'Shortest line to a second point', text: 'Also a geodesic, but with both ends given. Drag either of them.' },
  triangle: { label: 'Triangle of geodesics', text: 'Three shortest lines. Drag the corners.' },
  circle: { label: 'Geodesic circle', text: 'All points at the same distance from the point, measured along the surface.' },
  u: { label: 'Line along u', text: 'Only <i>u</i> changes.' },
  v: { label: 'Line along v', text: 'Only <i>v</i> changes.' },
  box: { label: 'Four pieces of coordinate lines', text: 'First along <i>u</i>, then along <i>v</i>, and back the same way. For a small one, the holonomy is <i>K</i> times the area: this is the Riemann curvature.' },
  course: { label: 'Constant course', aims: true, long: true, text: 'It keeps its angle to the lines along <i>u</i>, like a ship with a compass.' },
  section: { label: 'Normal section', aims: true, long: true, text: 'The cut with the plane that contains the normal and the direction at the point.' },
  curvature1: { label: 'Line of curvature, larger', aims: true, long: true, text: 'It follows the direction of the larger principal curvature.' },
  curvature2: { label: 'Line of curvature, smaller', aims: true, long: true, text: 'It follows the direction of the smaller principal curvature.' },
  asymptotic: { label: 'Asymptotic line', aims: true, long: true, text: 'Its normal curvature is 0, so its tangent plane contains its circle of curvature. There are such lines only where <i>K</i> is negative.' },
  bracket: { label: 'Loop of four moves', aims: true, text: 'The frame makes one move, then another, undoes the first, and undoes the second. What is left over shows the Lie bracket of the two moves.' },
  rotation: { label: 'Turn of the whole sphere', text: 'The sphere turns around an axis and takes the frame along. This is the group SO(3).' },
  drawn: { label: 'Drawn by hand', text: 'Take the pencil at the right of the picture and draw on the surface.' },
};

export const FRAMES = {
  parallel: { label: 'Parallel', text: 'It is carried along by parallel transport. So it never turns around the normal.' },
  darboux: { label: 'Darboux', text: 'The first axis is the tangent of the line. It turns around the normal at the rate of the geodesic curvature.' },
  turning: { label: 'Turning steadily', text: 'It turns around the normal by the same angle on every piece of the line, as seen from a frame that is carried along.' },
  coordinate: { label: 'From the coordinates', text: 'The first axis has the direction of <b>r</b><sub>u</sub>. The second one is perpendicular to it, which <b>r</b><sub>v</sub> need not be. How it turns around the normal is the spin connection of these coordinates.' },
  principal: { label: 'Principal directions', text: 'The axes are the directions of the largest and smallest curvature.' },
  frenet: { label: 'Frenet and Serret', text: 'The frame of the line as a curve in space: tangent, normal and binormal. It does not know about the surface.' },
};

export const COLOURS = { surface: ['plain', 'gauss', 'mean', 'largest', 'smallest', 'index', 'area'], curve: ['plain', 'kappa', 'tau'] };
const GRAPHS = ['none', 'flat', 'sphere', 'curvature', 'rates', 'angles', 'euler', 'ring', 'bundle', 'left', 'ball', 'frenet', 'tangents', 'twist'];
const CHOICES = {
  system: { kind: ['surface', 'curve'], surface: Object.keys(SURFACES), curve: Object.keys(CURVES) },
  point: { circles: ['none', 'direction', 'principal'] },
  path: { kind: Object.keys(LINES), moves: Object.keys(LOOPS) },
  rotation: { kind: ['one', 'two', 'loop'], order: ['ab', 'ba'] },
  frame: { kind: Object.keys(FRAMES), from: ['parallel', 'coordinate'] },
  curve: { ribbon: ['none', 'frenet', 'parallel'], plane: ['none', 'osculating', 'normal', 'rectifying'] },
  view: {
    colour: [...new Set([...COLOURS.surface, ...COLOURS.curve])], map: ['viridis', 'blues'], field: ['none', 'principal', 'asymptotic', 'coordinates'], graph: GRAPHS, background: ['paper', 'white', 'black'],
  },
};

const GROUPS = ['system', 'point', 'path', 'rotation', 'transport', 'frame', 'curve', 'view'];
export const clone = (value) => JSON.parse(JSON.stringify(value));

export const isCurve = (scene) => scene.system.kind === 'curve';
/** Lines that say themselves how the frame moves */
export const isGiven = (scene) => !isCurve(scene) && ['bracket', 'rotation'].includes(scene.path.kind);
/** Is the motion of the frame shown as a path in the bundle of frames? The frame of Frenet and Serret is not tangent to the surface, so it is not in there. */
export const isSplit = (scene) => !isCurve(scene) && scene.frame.show && scene.frame.split && scene.frame.kind !== 'frenet' && scene.path.kind !== 'none' && !isGiven(scene);
/** What the lists in math/surfaces.js or math/curves.js say about the present surface or curve */
export const entryOf = ({ system }) => (system.kind === 'curve' ? CURVES[system.curve] : SURFACES[system.surface]);
export const parametersOf = (scene) => { const entry = entryOf(scene);  return entry.own ? OWN : entry.parameters; };
export const usualShape = (scene) => Object.fromEntries(Object.entries(parametersOf(scene)).map(([key, p]) => [key, p.value]));

/** A formula with some of its names replaced */
const rename = (text, names) => words(text).map((w) => (w.kind === 'name' && names[w.text]) || w.text).join(' ');

/** Formulas, range and parameters, ready for the classes Surface and Curve */
export function definitionOf(scene) {
  const { system: s, shape } = scene, entry = entryOf(scene), parameters = { ...usualShape(scene), ...shape };
  if (!entry.own) return { formulas: entry.formulas, range: entry.range, parameters };
  if (isCurve(scene)) return s.curve === 'natural' ? { formulas: { kappa: s.kappa, tau: s.tau }, range: ['0', s.s_to], parameters } : { formulas: { x: s.cx, y: s.cy, z: s.cz }, range: [s.t_from, s.t_to], parameters };
  const range = { u: [s.u_from, s.u_to], v: [s.v_from, s.v_to] };
  if (s.surface === 'height') new Formulas(['x', 'y', ...Object.keys(parameters)]).read(s.height);           // complains about the formula as it was typed
  return { formulas: s.surface === 'height' ? { x: 'u', y: 'v', z: rename(s.height, { x: 'u', y: 'v' }) } : { x: s.x, y: s.y, z: s.z }, range, parameters };
}

/** Fill a partial scene up with defaults and check it. Throws with a reason the user can read. */
export function readScene(source) {
  if (!source || typeof source !== 'object' || Array.isArray(source)) throw new Error('This file does not contain a scene.');
  if (source.format !== FORMAT) throw new Error(`This is not a ${FORMAT} file.`);
  if (source.version !== VERSION) throw new Error(`Version ${source.version} of the scene format is not supported.`);
  const scene = defaultScene();
  for (const key of ['id', 'label']) if (typeof source[key] === 'string') scene[key] = source[key].slice(0, 120);
  for (const group of GROUPS) {
    const given = source[group] ?? {};
    if (typeof given !== 'object') throw new Error(`"${group}" is not a group of settings.`);
    for (const [key, value] of Object.entries(given)) {
      if (!Object.hasOwn(scene[group], key)) throw new Error(`Unknown setting: ${group}.${key}`);
      const usual = scene[group][key];
      if (Array.isArray(usual)) {
        if (!Array.isArray(value) || value.length % 2 || value.length > 1000 || !value.every(Number.isFinite)) throw new Error(`${group}.${key} should be a list of pairs of numbers.`);
      } else if (typeof value !== typeof usual) throw new Error(`${group}.${key} should be a ${typeof usual}.`);
      if (typeof value === 'string' && value.length > 500) throw new Error(`${group}.${key} is too long.`);
      const limits = LIMITS[group]?.[key];
      if (limits && !(value >= limits[0] && value <= limits[1])) throw new Error(`${group}.${key} must be between ${limits[0]} and ${limits[1]}.`);
      if (WHOLE[group]?.includes(key) && !Number.isInteger(value)) throw new Error(`${group}.${key} must be a whole number.`);
      const choices = CHOICES[group]?.[key];
      if (choices && !choices.includes(value)) throw new Error(`${group}.${key} must be one of: ${choices.join(', ')}.`);
      scene[group][key] = Array.isArray(value) ? [...value] : value;            // an example must not change when a corner is dragged
    }
  }
  const known = parametersOf(scene), shape = source.shape ?? {};
  scene.shape = usualShape(scene);
  for (const [key, value] of Object.entries(shape)) {
    if (!Object.hasOwn(known, key)) throw new Error(`This shape has no parameter ${key}.`);
    const { min, max, step } = known[key];
    if (!(value >= min && value <= max)) throw new Error(`shape.${key} must be between ${min} and ${max}.`);
    if (step === 1 && !Number.isInteger(value)) throw new Error(`shape.${key} must be a whole number.`);
    scene.shape[key] = value;
  }
  const { start } = entryOf(scene);                       // a good point for this surface, unless the scene names one
  if (start) [['u', start[0]], ['v', start[1]], ['angle', start[2]]].forEach(([key, value]) => { if (source.point?.[key] === undefined) scene.point[key] = value; });
  return scene;
}
