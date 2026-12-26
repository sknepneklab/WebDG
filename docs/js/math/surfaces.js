// The surfaces that can be chosen. Every one is a set of formulas, which the page also shows.
//
//   formulas     x, y and z in terms of u, v and the parameters
//   range        first and last value of u and v; formulas in the parameters
//   parameters   { name: { label, min, max, step, value } }, for the sliders
//   start        a good first point [u, v] and a direction in degrees
//   text         what is special about it; coordinates: what u and v mean

const number = (label, value, min, max, step = 0.01, hint) => ({ label, value, min, max, step, hint });

export const SURFACES = {
  sphere: {
    label: 'Sphere', group: 'Closed',
    formulas: { x: 'R*sin(u)*cos(v)', y: 'R*sin(u)*sin(v)', z: 'R*cos(u)' }, range: { u: ['0', 'pi'], v: ['0', '2*pi'] },
    parameters: { R: number('Radius <i>R</i>', 1, 0.3, 3) }, start: [1.1, 5.2, 60],
    coordinates: '<i>u</i> is the angle from the north pole and <i>v</i> the longitude.',
    text: 'The Gaussian curvature is 1/<i>R</i>² everywhere. Geodesics are great circles.',
  },
  ellipsoid: {
    label: 'Ellipsoid', group: 'Closed',
    formulas: { x: 'a*sin(u)*cos(v)', y: 'b*sin(u)*sin(v)', z: 'c*cos(u)' }, range: { u: ['0', 'pi'], v: ['0', '2*pi'] },
    parameters: { a: number('Half axis <i>a</i>', 1.6, 0.3, 3), b: number('Half axis <i>b</i>', 1.1, 0.3, 3), c: number('Half axis <i>c</i>', 0.8, 0.3, 3) }, start: [1.2, 5.1, 40],
    coordinates: '<i>u</i> goes from pole to pole and <i>v</i> around the axis.',
    text: 'With three different axes there are four umbilics, where all directions are bent by the same amount.',
  },
  torus: {
    label: 'Torus', group: 'Closed',
    formulas: { x: '(R + r*cos(v))*cos(u)', y: '(R + r*cos(v))*sin(u)', z: 'r*sin(v)' }, range: { u: ['0', '2*pi'], v: ['0', '2*pi'] },
    parameters: { R: number('Large radius <i>R</i>', 1.5, 0.5, 3), r: number('Small radius <i>r</i>', 0.6, 0.1, 1.5) }, start: [5.5, 0.9, 30],
    coordinates: '<i>u</i> goes around the hole and <i>v</i> around the tube.',
    text: 'The outside has positive Gaussian curvature and the inside negative. In total they cancel.',
  },
  redcell: {
    label: 'Red blood cell', group: 'Closed',
    formulas: { x: 'R*sin(u)*cos(v)', y: 'R*sin(u)*sin(v)', z: 'R/2*cos(u)*(0.207 + 2.003*sin(u)^2 - 1.123*sin(u)^4)' }, range: { u: ['0', 'pi'], v: ['0', '2*pi'] },
    parameters: { R: number('Radius <i>R</i>', 1, 0.3, 3) }, start: [0.8, 5.2, 60],
    coordinates: '<i>u</i> goes from pole to pole and <i>v</i> around the axis.',
    text: 'The resting shape that Evans and Fung measured. The radius of a real cell is 3.9 µm.',
  },
  peanut: {
    label: 'Peanut', group: 'Closed',
    formulas: { x: '(1 - b*sin(u)^2)*sin(u)*cos(v)', y: '(1 - b*sin(u)^2)*sin(u)*sin(v)', z: 'c*cos(u)' }, range: { u: ['0', 'pi'], v: ['0', '2*pi'] },
    parameters: { b: number('Waist <i>b</i>', 0.6, 0, 0.9), c: number('Half length <i>c</i>', 1.4, 0.4, 3) }, start: [1.571, 5.0, 90],
    coordinates: '<i>u</i> goes from pole to pole and <i>v</i> around the axis.',
    text: 'The waist has negative Gaussian curvature. The circle around it is a geodesic, but geodesics next to it run away.',
  },
  waves: {
    label: 'Sphere with waves', group: 'Closed',
    formulas: { x: '(1 + a*sin(u)^n*cos(n*v))*sin(u)*cos(v)', y: '(1 + a*sin(u)^n*cos(n*v))*sin(u)*sin(v)', z: '(1 + a*sin(u)^n*cos(n*v))*cos(u)' }, range: { u: ['0', 'pi'], v: ['0', '2*pi'] },
    parameters: { a: number('Height of the waves <i>a</i>', 0.15, -0.4, 0.4), n: number('Number of waves <i>n</i>', 4, 2, 9, 1) }, start: [1.2, 5.3, 60],
    coordinates: '<i>u</i> is the angle from the north pole and <i>v</i> the longitude.',
    text: 'The total Gaussian curvature is 4π, as for every closed surface without holes.',
  },
  klein: {
    label: 'Klein bottle', group: 'One-sided',
    formulas: { x: '(R + r*(cos(u/2)*sin(v) - sin(u/2)*sin(2*v)))*cos(u)', y: '(R + r*(cos(u/2)*sin(v) - sin(u/2)*sin(2*v)))*sin(u)', z: 'r*(sin(u/2)*sin(v) + cos(u/2)*sin(2*v))' }, range: { u: ['0', '2*pi'], v: ['0', '2*pi'] },
    parameters: { R: number('Large radius <i>R</i>', 2, 1, 3), r: number('Small radius <i>r</i>', 0.8, 0.2, 1.2) }, start: [5.0, 0.7, 0],
    coordinates: '<i>u</i> goes around the hole and <i>v</i> along the figure of eight.',
    text: 'A figure of eight that makes half a turn on its way round. It has only one side, and in space it has to go through itself.',
  },
  moebius: {
    label: 'Möbius strip', group: 'One-sided',
    formulas: { x: '(R + v*cos(u/2))*cos(u)', y: '(R + v*cos(u/2))*sin(u)', z: 'v*sin(u/2)' }, range: { u: ['0', '2*pi'], v: ['-w', 'w'] },
    parameters: { R: number('Radius <i>R</i>', 1.5, 0.6, 3), w: number('Half width <i>w</i>', 0.6, 0.1, 1) }, start: [5.0, 0, 0],
    coordinates: '<i>u</i> goes around the strip and <i>v</i> across it.',
    text: 'After one round the normal points to the other side.',
  },
  sheet: {
    label: 'Bent sheet', group: 'Unrolled without stretching',
    formulas: { x: 'sin(c*u)/c', y: 'v', z: '(cos(c*u) - 1)/c' }, range: { u: ['-2', '2'], v: ['-1.5', '1.5'] },
    parameters: { c: number('Curvature <i>c</i>', 0.6, 0.001, 1.5, 0.001) }, start: [-1.2, -0.9, 35],
    coordinates: '<i>u</i> and <i>v</i> are the lengths on a flat sheet of paper.',
    text: 'Bending the sheet changes the mean curvature, but the Gaussian curvature stays 0. So geodesics stay the straight lines of the paper.',
  },
  cylinder: {
    label: 'Cylinder', group: 'Unrolled without stretching',
    formulas: { x: 'R*cos(u)', y: 'R*sin(u)', z: 'v' }, range: { u: ['0', '2*pi'], v: ['-1.6', '1.6'] },
    parameters: { R: number('Radius <i>R</i>', 0.8, 0.2, 2) }, start: [4.6, -1.2, 20],
    coordinates: '<i>u</i> goes around the axis and <i>v</i> along it.',
    text: 'A rolled sheet of paper. Its geodesics are helices, circles and straight lines.',
  },
  cone: {
    label: 'Cone', group: 'Unrolled without stretching',
    formulas: { x: 'q*u*cos(v)', y: 'q*u*sin(v)', z: '-sqrt(1 - q^2)*u' }, range: { u: ['0', '2.4'], v: ['0', '2*pi'] },
    parameters: { q: number('Part of a full disc <i>q</i>', 5 / 6, 0.1, 0.99, 0.0001, 'With 5/6, a sector of 60° is missing, as around a vertex with five neighbours.') }, start: [1.3, 5.0, 90],
    coordinates: '<i>u</i> is the distance from the tip and <i>v</i> goes around the axis.',
    text: 'It is flat everywhere but at its tip, where the Gaussian curvature 2π(1 − <i>q</i>) is in one point.',
  },
  helicoid: {
    label: 'Helicoid and catenoid', group: 'Minimal',
    formulas: { x: 'cos(A*pi/180)*sinh(v)*sin(u) + sin(A*pi/180)*cosh(v)*cos(u)', y: 'sin(A*pi/180)*cosh(v)*sin(u) - cos(A*pi/180)*sinh(v)*cos(u)', z: 'u*cos(A*pi/180) + v*sin(A*pi/180)' }, range: { u: ['-pi', 'pi'], v: ['-1.3', '1.3'] },
    parameters: { A: number('Angle of bending <i>A</i>, in degrees', 90, 0, 90, 1, '0 is a helicoid and 90 a catenoid.') }, start: [-1.4, -0.8, 50],
    coordinates: '<i>u</i> goes around the axis and <i>v</i> away from the waist.',
    text: 'One can be bent into the other without stretching. All distances and angles on it stay, and the mean curvature is 0 all the time.',
  },
  enneper: {
    label: 'Enneper’s surface', group: 'Minimal',
    formulas: { x: 'u - u^3/3 + u*v^2', y: 'v - v^3/3 + v*u^2', z: 'u^2 - v^2' }, range: { u: ['-w', 'w'], v: ['-w', 'w'] },
    parameters: { w: number('Half width <i>w</i>', 1.2, 0.4, 2) }, start: [0.4, -0.5, 60],
    coordinates: '<i>u</i> and <i>v</i> keep all angles.',
    text: 'A minimal surface: its mean curvature is 0 everywhere. When it is wide, it goes through itself.',
  },
  quadric: {
    label: 'Paraboloid or saddle', group: 'Open',
    formulas: { x: 'u', y: 'v', z: '-(a*u^2 + b*v^2)/2' }, range: { u: ['-1.5', '1.5'], v: ['-1.5', '1.5'] },
    parameters: { a: number('First curvature <i>a</i>', 0.9, -2, 2), b: number('Second curvature <i>b</i>', -0.9, -2, 2) }, start: [0, 0, 30],
    coordinates: '<i>u</i> and <i>v</i> are <i>x</i> and <i>y</i>.',
    text: 'Near a point, every smooth surface looks like this one. <i>a</i> and <i>b</i> are the principal curvatures at the origin.',
  },
  monkey: {
    label: 'Monkey saddle', group: 'Open',
    formulas: { x: 'u', y: 'v', z: 'a*(u^3 - 3*u*v^2)/3' }, range: { u: ['-1.3', '1.3'], v: ['-1.3', '1.3'] },
    parameters: { a: number('Height <i>a</i>', 0.8, 0.1, 2) }, start: [0.5, -0.5, 60],
    coordinates: '<i>u</i> and <i>v</i> are <i>x</i> and <i>y</i>.',
    text: 'It has room for two legs and a tail. In the middle, where all curvatures are 0, the lines of curvature have a defect.',
  },
  bump: {
    label: 'Bump', group: 'Open',
    formulas: { x: 'u', y: 'v', z: 'h*exp(-(u^2 + v^2)/(2*w^2))' }, range: { u: ['-3', '3'], v: ['-3', '3'] },
    parameters: { h: number('Height <i>h</i>', 1.2, -2.5, 2.5), w: number('Width <i>w</i>', 0.8, 0.3, 2) }, start: [-2.3, 0.25, 0],
    coordinates: '<i>u</i> and <i>v</i> are <i>x</i> and <i>y</i>.',
    text: 'The top has positive Gaussian curvature, and a ring around it negative. Together they give 0.',
  },
  eggbox: {
    label: 'Egg box', group: 'Open',
    formulas: { x: 'u', y: 'v', z: 'h*cos(u)*cos(v)' }, range: { u: ['-1.5*pi', '1.5*pi'], v: ['-1.5*pi', '1.5*pi'] },
    parameters: { h: number('Height <i>h</i>', 0.8, 0, 2) }, start: [-3.6, -1.3, 20],
    coordinates: '<i>u</i> and <i>v</i> are <i>x</i> and <i>y</i>.',
    text: 'Hills and valleys have positive Gaussian curvature, and the passes between them negative.',
  },
  hyperboloid: {
    label: 'Hyperboloid', group: 'Open',
    formulas: { x: 'a*(cos(u) - v*sin(u))', y: 'a*(sin(u) + v*cos(u))', z: 'c*v' }, range: { u: ['0', '2*pi'], v: ['-1.5', '1.5'] },
    parameters: { a: number('Radius of the waist <i>a</i>', 0.8, 0.3, 2), c: number('Steepness <i>c</i>', 1, 0.2, 2) }, start: [5.7, -0.9, 90],
    coordinates: '<i>u</i> goes around the axis, and <i>v</i> along straight lines.',
    text: 'It is made of straight lines, and in two ways. They are its asymptotic lines.',
  },
  pseudosphere: {
    label: 'Pseudosphere', group: 'Open',
    formulas: { x: 'R*cos(v)/cosh(u)', y: '-R*sin(v)/cosh(u)', z: 'R*(u - tanh(u))' }, range: { u: ['0.05', '3'], v: ['0', '2*pi'] },
    parameters: { R: number('Radius <i>R</i>', 1.3, 0.5, 3) }, start: [0.5, 1.6, 40],
    coordinates: '<i>u</i> goes up the horn and <i>v</i> around it.',
    text: 'Its Gaussian curvature is −1/<i>R</i>² everywhere, so it is a piece of the hyperbolic plane.',
  },
  height: {
    label: 'Your own height z(x, y)', group: 'Your own', own: true,
    formulas: { x: 'u', y: 'v', z: '' }, range: { u: ['', ''], v: ['', ''] }, parameters: {}, start: [0, 0, 30],
    coordinates: '<i>u</i> and <i>v</i> are <i>x</i> and <i>y</i>.', text: 'A height above the plane.',
  },
  own: {
    label: 'Your own x, y, z of u and v', group: 'Your own', own: true,
    formulas: { x: '', y: '', z: '' }, range: { u: ['', ''], v: ['', ''] }, parameters: {}, start: [0, 0, 30],
    coordinates: '<i>u</i> and <i>v</i> are what you make of them.', text: 'Any smooth map from a rectangle into space.',
  },
};
