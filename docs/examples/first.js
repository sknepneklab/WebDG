export default {
  id: 'first', label: 'A point on a torus',
  scene: { system: { surface: 'torus' }, point: { basis: true, normal: true, plane: true }, path: { kind: 'none' } },
  guide: {
    intro: 'Drag the round point over the surface. The two blue arrows, the normal <b>n</b> and the tangent plane come along.',
    sections: [
      { title: 'Two tangent vectors', body: [
        'The surface is given by two coordinates, <i>u</i> around the hole and <i>v</i> around the tube. Its thin lines are those along which only one of them changes. The arrow <b>r</b><sub>u</sub> says how fast and in which direction the point moves with <i>u</i>, and <b>r</b><sub>v</sub> the same for <i>v</i>.',
        'Move the point from the outside to the inside: <b>r</b><sub>u</sub> gets shorter, because the way around the hole is shorter there. <b>r</b><sub>v</sub> keeps its length.'],
      tries: [{ label: 'Outside', set: { 'point.v': 0.3 } }, { label: 'On the top', set: { 'point.v': 1.5 } }, { label: 'Look from above', look: 'top' }, { label: 'Look from aside', look: 'slanted' }] },
      { title: 'Curvature', body: ['Colours show how the surface is bent. Red is positive and blue negative. The outside of the torus is bent like a sphere, the inside like a saddle.'],
        tries: [{ label: 'Gaussian curvature', set: { 'view.colour': 'gauss' } }, { label: 'Mean curvature', set: { 'view.colour': 'mean' } }, { label: 'No colours', set: { 'view.colour': 'plain' } }] },
      { title: 'More at the same point', tries: [
        { label: 'Principal directions', set: { 'point.principal': true, 'point.circles': 'principal' } }, { label: 'Best paraboloid', set: { 'point.paraboloid': true, 'point.circles': 'none', 'point.principal': false } },
        { label: 'A frame', set: { 'frame.show': true, 'point.paraboloid': false } }, { label: 'Only the basis', set: { 'frame.show': false, 'point.principal': false, 'point.circles': 'none', 'point.paraboloid': false } }] },
      { title: 'And now?', list: ['<b>Shoot a geodesic</b> with the third tool at the right: press at a point and drag.', '<b>Choose another surface</b> on the second tab, or type one of your own.', 'The list at the top has more examples. Each one has a guide like this.'] },
    ],
    references: ['docarmo', 'needham'],
  },
};
