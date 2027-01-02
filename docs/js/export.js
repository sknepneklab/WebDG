// Tables and files for other programs.

import { Curve } from './math/curve.js';
import { isFunction, words } from './math/formula.js';
import { cross } from './math/vec.js';
import { definitionOf, entryOf, isCurve, isGiven } from './scene.js';
import { Solid } from './view/shapes.js';

const xyz = (name) => ['x', 'y', 'z'].map((k) => `${name}_${k}`);
const digits = (row) => row.map((x) => (typeof x === 'number' ? +x.toPrecision(9) : x));

/** The line on the surface with its normals, curvatures and the vector that is carried along. Moves and turns have the first axis of their frame instead. */
export function pathTable(model, scene) {
  const { samples, rates } = model.path, { turning } = model, own = isGiven(scene);
  const vector = (p, k) => (!own ? model.vector(scene, p) : model.frame(scene, turning ? { g: turning.motion.at(turning.times[k]).g } : p)[0]);
  return {
    names: ['s', 'u', 'v', 'x', 'y', 'z', ...xyz('tangent'), ...xyz('normal'), ...xyz(own ? 'e1' : 'vector'), 'geodesic_curvature', 'normal_curvature', 'geodesic_torsion', 'gaussian_curvature', 'mean_curvature'],
    rows: samples.map((p, k) => digits([p.s, ...p.q, ...p.r, ...p.T, ...p.n, ...vector(p, k), rates[k].geodesic, rates[k].normal, rates[k].torsion, rates[k].K, rates[k].H])),
  };
}

/** The curve with both frames */
export const curveTable = ({ curve }) => ({
  names: ['s', 't', 'x', 'y', 'z', ...xyz('T'), ...xyz('N'), ...xyz('B'), ...xyz('parallel'), 'curvature', 'torsion'],
  rows: curve.samples.map((p) => { const f = Curve.frenet(p) ?? [p.T, [NaN, NaN, NaN], [NaN, NaN, NaN]];  return digits([p.s, p.t, ...p.r, ...f[0], ...f[1], ...f[2], ...p.P, p.kappa, p.tau]); }),
});

/** Wavefront OBJ, which nearly every program for surfaces can read */
export function objFile({ positions, normals, triangles }) {
  const lines = ['# Geometry Explorer'], n = positions.length / 3;
  for (const [mark, list] of [['v', positions], ['vn', normals]]) for (let k = 0; k < n; k++) lines.push(`${mark} ${[0, 1, 2].map((i) => list[3 * k + i].toFixed(6)).join(' ')}`);
  for (let k = 0; k < triangles.length; k += 3) lines.push(`f ${[0, 1, 2].map((i) => `${triangles[k + i] + 1}//${triangles[k + i] + 1}`).join(' ')}`);
  return `${lines.join('\n')}\n`;
}

/** A curve as a thin tube */
export function tubeOf({ curve }, scene) {
  const some = curve.samples.filter((_, k) => k % 4 === 0), tube = new Solid();
  tube.tube(some.map((p) => p.r), some.map((p) => [p.P, cross(p.T, p.P)]), 0.018 * curve.size * scene.curve.thickness, some.map(() => 0));
  return tube.data;
}

/** A formula in the language of Python */
function python(text) {
  const list = words(text), names = { ln: 'log', abs: 'Abs', arcsin: 'asin', arccos: 'acos', arctan: 'atan' };
  return list.map((w, k) => {
    const last = list[k - 1], after = last && (last.kind === 'number' || last.text === ')' || (last.kind === 'name' && !(w.text === '(' && isFunction(last.text)))), before = w.kind !== 'sign' || w.text === '(';
    return `${after && before ? '*' : ''}${w.kind === 'name' ? names[w.text] ?? w.text : w.text === '^' ? '**' : w.text}`;
  }).join('');
}

const HEAD = (label) => `# ${label}, from Geometry Explorer. Needs SymPy, NumPy and SciPy.

import numpy as np
from scipy.integrate import solve_ivp
from sympy import *

`;

/** A script that finds the geometry again, with symbols in SymPy and with numbers in SciPy */
export function script(scene) {
  const { formulas: f, range, parameters } = definitionOf(scene), names = Object.keys(parameters);
  const symbols = `${names.map((name) => `${name} = symbols('${name}', real=True)`).join('\n')}${names.length ? '\n' : ''}values = {${names.map((name) => `${name}: ${parameters[name]}`).join(', ')}}\n`;
  const place = () => `place = Matrix([${[f.x, f.y, f.z].map(python).join(', ')}])\n`;
  if (isCurve(scene) && f.kappa !== undefined) return `${HEAD(entryOf(scene).label)}s = symbols('s', real=True)
${symbols}curvature, torsion = [lambdify(s, sympify(x).subs(values)) for x in (${python(f.kappa)}, ${python(f.tau)})]
end = float(sympify(${python(range[1])}).subs(values))


def frenet_serret(at, y):
    T, normal, binormal = y[3:6], y[6:9], y[9:]
    k, t = curvature(at), torsion(at)
    return np.concatenate([T, k * normal, -k * T + t * binormal, -t * normal])


start = np.concatenate([np.zeros(3), np.eye(3).ravel()])
curve = solve_ivp(frenet_serret, (0, end), start, rtol=1e-9, atol=1e-9)
print('From the origin, the curve goes to', curve.y[:3, -1])
print('which is this far away:', np.linalg.norm(curve.y[:3, -1]))
`;
  if (isCurve(scene)) return `${HEAD(entryOf(scene).label)}t = symbols('t', real=True)
${symbols}${place()}
d1, d2, d3 = place.diff(t), place.diff(t, 2), place.diff(t, 3)
binormal = d1.cross(d2)
curvature = sqrt(binormal.dot(binormal)) / d1.dot(d1) ** Rational(3, 2)
torsion = binormal.dot(d3) / binormal.dot(binormal)

at = ${python(range[0])} + 0.3 * (${python(range[1])} - (${python(range[0])}))
at = float(sympify(at).subs(values))
print('At t =', at, 'the curvature is', N(curvature.subs(values).subs(t, at)), 'and the torsion', N(torsion.subs(values).subs(t, at)))

# With symbols. This can take a while.
print('curvature =', simplify(curvature))
print('torsion   =', simplify(torsion))
`;
  const { u, v, angle } = scene.point;
  return `${HEAD(entryOf(scene).label)}u, v = symbols('u v', real=True)
${symbols}${place()}
# With numbers: first and second derivatives, and everything that follows from them
uv = (u, v)
number = lambda x: lambdify(uv, x.subs(values), 'numpy')
slopes, bends = number(place.jacobian(uv)), [[number(place.diff(a, b)) for b in uv] for a in uv]


def geometry(u, v):
    r = slopes(u, v)                                              # the columns are r_u and r_v
    second = np.array([[x(u, v).ravel() for x in row] for row in bends])
    metric, across = r.T @ r, np.cross(r[:, 0], r[:, 1])
    form = ${scene.system.flip ? '' : '-'}second @ across / np.linalg.norm(across)${scene.system.flip ? '               # the normal is turned round' : '              # positive for a sphere with its normal outwards'}
    christoffel = np.einsum('kl,ijm,ml->kij', np.linalg.inv(metric), second, r)
    return metric, form, christoffel


start, angle, length = np.array([${u}, ${v}]), np.radians(${scene.system.flip ? '-' : ''}${angle}), ${scene.path.length}
metric, form, christoffel = geometry(*start)
print('At u, v =', start)
print('metric =', metric)
print('second form =', form)
print('Gaussian curvature =', np.linalg.det(form) / np.linalg.det(metric))
print('mean curvature =', np.trace(np.linalg.inv(metric) @ form) / 2)
print('Christoffel symbols of u =', christoffel[0])
print('Christoffel symbols of v =', christoffel[1])


# A geodesic. The unknowns are u, v and their derivatives with respect to the length.
def geodesic(s, y):
    rate = y[2:]
    return np.concatenate([rate, -geometry(*y[:2])[2] @ rate @ rate])


(guu, guv), (_, gvv) = metric
area = np.sqrt(guu * gvv - guv**2)
rate = [(np.cos(angle) - guv / area * np.sin(angle)) / np.sqrt(guu), np.sqrt(guu) / area * np.sin(angle)]
line = solve_ivp(geodesic, (0, length), np.concatenate([start, rate]), rtol=1e-9, atol=1e-9)
end = line.y[:2, -1]
print('The geodesic of length', line.t[-1], 'ends at u, v =', end, 'and x, y, z =', number(place)(*end).ravel())

# With symbols. This can take long if the formulas are long.
first = [place.diff(x) for x in uv]
across = first[0].cross(first[1])
g = simplify(Matrix(2, 2, lambda i, j: first[i].dot(first[j])))
form = Matrix(2, 2, lambda i, j: ${scene.system.flip ? '' : '-'}across.dot(first[i].diff(uv[j]))) / sqrt(g.det())
print('metric:', g)
print('Gaussian curvature:', simplify(form.det() / g.det()))
print('mean curvature:', simplify((g.inv() * form).trace() / 2))
`;
}
