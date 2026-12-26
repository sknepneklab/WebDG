const torus = { 'system.surface': 'torus', 'path.kind': 'triangle', 'path.position': 1 };
export default {
  id: 'triangles', label: 'Triangles and their angles',
  scene: { system: { surface: 'torus' }, point: { u: 4.3, v: 5.8, basis: false, normal: false, plane: false }, path: { kind: 'triangle', corners: [5.3, 5.9, 4.8, 0.9], position: 1 }, transport: { vector: true, angle: 60, copies: 18 }, view: { colour: 'gauss' } },
  guide: {
    intro: 'In the plane, the angles of a triangle add up to 180°. On a curved surface, take geodesics as sides, and they do not. Drag the corners. The numbers are on the tab <b>Line and transport</b>.',
    sections: [
      { title: 'Gauss and Bonnet', body: ['The sum of the angles is 180° plus the total Gaussian curvature inside, ∫<i>K</i> d<i>A</i>. On the outside of the torus the triangle is fat, and the sum is larger than 180°. On the inside it is thin, and the sum is smaller. By this excess, too, an arrow turns when it is carried around.'],
        tries: [{ label: 'Outside', set: { ...torus, 'point.u': 4.3, 'point.v': 5.8, 'path.corners': [5.3, 5.9, 4.8, 0.9] } }, { label: 'Inside', set: { ...torus, 'point.u': 1.2, 'point.v': 2.3, 'path.corners': [2.1, 2.3, 1.65, 3.6] }, look: 'slanted' }, { label: 'See the numbers', run: (app) => app.sidebar.open('line') }] },
      { title: 'Where K is the same everywhere', body: ['Then the area of a triangle follows from its angles alone. On a sphere with the radius 1, the excess is the area. On the pseudosphere <i>K</i> is negative, and no triangle can have an area larger than π<i>R</i>².'],
        tries: [{ label: 'Sphere', set: { 'system.surface': 'sphere', 'path.kind': 'triangle', 'point.u': 1.8, 'point.v': 4.5, 'path.corners': [1.8, 5.8, 0.6, 5.1], 'path.position': 1 }, look: 'slanted' }, { label: 'Pseudosphere', set: { 'system.surface': 'pseudosphere', 'path.kind': 'triangle', 'point.u': 0.2, 'point.v': 0.9, 'path.corners': [0.2, 2.3, 1.4, 1.6], 'path.position': 1 }, look: 'slanted' }, { label: 'Bent sheet', set: { 'system.surface': 'sheet', 'path.kind': 'triangle', 'point.u': -1.3, 'point.v': -1, 'path.corners': [1.4, -0.7, 0.1, 1.2], 'path.position': 1 }, look: 'slanted' }] },
      { title: 'The whole surface', body: ['Cover a closed surface with triangles, and all corners fit together around each point. Then the total curvature depends only on the number of holes: it is 4π for everything that can be turned into a sphere, and 0 for a torus.'] },
    ],
    references: ['docarmo', 'needham'],
  },
};
