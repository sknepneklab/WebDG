// The curves in space that can be chosen. They look like the surfaces in surfaces.js, with t as the only coordinate.

const number = (label, value, min, max, step = 0.01, hint) => ({ label, value, min, max, step, hint });

export const CURVES = {
  helix: {
    label: 'Helix', formulas: { x: 'a*cos(t)', y: 'a*sin(t)', z: 'b*t' }, range: ['-3*pi', '3*pi'],
    parameters: { a: number('Radius <i>a</i>', 1, 0.1, 3), b: number('Rise per angle <i>b</i>', 0.25, -1, 1) },
    text: 'Curvature <i>a</i>/(<i>a</i>² + <i>b</i>²) and torsion <i>b</i>/(<i>a</i>² + <i>b</i>²) are the same everywhere. A positive torsion is a right-handed screw.',
  },
  circle: {
    label: 'Circle', formulas: { x: 'a*cos(t)', y: 'a*sin(t)', z: '0' }, range: ['0', '2*pi'], parameters: { a: number('Radius <i>a</i>', 1, 0.1, 3) },
    text: 'The curvature is 1/<i>a</i>. A curve in a plane has no torsion.',
  },
  cubic: {
    label: 'Twisted cubic', formulas: { x: 't', y: 'a*t^2', z: 'b*t^3' }, range: ['-1.5', '1.5'],
    parameters: { a: number('<i>a</i>', 1, 0, 2), b: number('<i>b</i>', 0.7, -2, 2) }, text: 'Near a point, every curve in space with curvature and torsion looks like this one.',
  },
  bend: {
    label: 'S-bend', formulas: { x: 't', y: 't^3/3', z: 'h*t^2/2' }, range: ['-1.4', '1.4'],
    parameters: { h: number('Out of the plane <i>h</i>', 0, 0, 0.5) }, text: 'In the plane its curvature is 0 in the middle, and there the normal N jumps to the other side.',
  },
  knot: {
    label: 'Torus knot', formulas: { x: '(R + r*cos(q*t))*cos(p*t)', y: '(R + r*cos(q*t))*sin(p*t)', z: '-r*sin(q*t)' }, range: ['0', '2*pi'],
    parameters: { p: number('Times around the axis <i>p</i>', 2, 1, 7, 1), q: number('Times around the tube <i>q</i>', 3, 0, 9, 1), R: number('Large radius <i>R</i>', 2, 0.5, 3), r: number('Small radius <i>r</i>', 0.8, 0.05, 1.5) },
    text: 'With 2 and 3 it is the trefoil knot. The two numbers must not have a common factor.',
  },
  eight: {
    label: 'Figure-eight knot', formulas: { x: '(2 + cos(2*t))*cos(3*t)', y: '(2 + cos(2*t))*sin(3*t)', z: 'h*sin(4*t)' }, range: ['0', '2*pi'], parameters: { h: number('Height <i>h</i>', 1, 0.2, 2) },
    text: 'This knot can be turned into its mirror image, so it writhes to both sides equally, or nearly so in this shape.',
  },
  crown: {
    label: 'Crown', formulas: { x: 'cos(t)', y: 'sin(t)', z: 'h*cos(n*t)' }, range: ['0', '2*pi'], parameters: { h: number('Height <i>h</i>', 0.4, 0, 1.5), n: number('Number of points <i>n</i>', 3, 1, 9, 1) },
    text: 'A closed curve that goes up and down. Its torsion changes sign.',
  },
  viviani: {
    label: 'Viviani’s curve', formulas: { x: 'a*(1 + cos(t))', y: 'a*sin(t)', z: '2*a*sin(t/2)' }, range: ['0', '4*pi'], parameters: { a: number('Radius <i>a</i>', 0.8, 0.2, 2) },
    text: 'The cut of a sphere with a cylinder of half its radius that touches it from inside.',
  },
  natural: {
    label: 'From curvature and torsion', own: true, formulas: { kappa: '', tau: '' }, range: ['', ''], parameters: {},
    text: 'Curvature and torsion as functions of the length <i>s</i> determine a curve, up to its place and direction. This is the fundamental theorem of curves.',
  },
  owncurve: { label: 'Your own x, y, z of t', own: true, formulas: { x: '', y: '', z: '' }, range: ['', ''], parameters: {}, text: 'Any smooth curve.' },
};
