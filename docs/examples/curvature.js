export default {
  id: 'curvature', label: 'Mean and Gaussian curvature',
  scene: { system: { surface: 'quadric' }, point: { basis: false, plane: false, principal: true, circles: 'principal' }, path: { kind: 'none' }, view: { colour: 'gauss', graph: 'euler' } },
  guide: {
    intro: 'Cut the surface with a plane that contains the normal. The cut is a curve, and its curvature depends on the direction of the plane. The largest and the smallest value are the <b>principal curvatures</b> <i>k</i><sub>1</sub> and <i>k</i><sub>2</sub>. Their directions are perpendicular.',
    sections: [
      { title: 'Two numbers', body: [
        'The <b>mean curvature</b> is <i>H</i> = (<i>k</i><sub>1</sub> + <i>k</i><sub>2</sub>)/2, and the <b>Gaussian curvature</b> is <i>K</i> = <i>k</i><sub>1</sub><i>k</i><sub>2</sub>. The circles have the radii 1/<i>k</i><sub>1</sub> and 1/<i>k</i><sub>2</sub>. On a saddle they lie on different sides, so <i>K</i> is negative.'],
      tries: [
        { label: 'Saddle', set: { 'shape.a': 0.9, 'shape.b': -0.9 } }, { label: 'Cap', set: { 'shape.a': 0.9, 'shape.b': 0.5 } }, { label: 'Ridge', set: { 'shape.a': 0.9, 'shape.b': 0 } }, { label: 'Cup', set: { 'shape.a': -0.9, 'shape.b': -0.5 } }] },
      { title: 'Turn the normal round', body: ['Which side is the outside is a matter of choice. If the normal is turned round, the mean curvature changes its sign. The Gaussian curvature does not, as it is a product of two such numbers.'],
        tries: [{ label: 'Turn it', set: { 'system.flip': true } }, { label: 'And back', set: { 'system.flip': false } }, { label: 'Colour by H', set: { 'view.colour': 'mean' } }, { label: 'Colour by K', set: { 'view.colour': 'gauss' } }] },
      { title: 'On other surfaces', body: ['A minimal surface, such as a soap film between two rings, has <i>H</i> = 0 everywhere, but <i>K</i> is negative. A rolled sheet of paper has <i>K</i> = 0, but <i>H</i> is not 0.'],
        tries: [{ label: 'Red blood cell', set: { 'system.surface': 'redcell' }, look: 'slanted' }, { label: 'Soap film', set: { 'system.surface': 'helicoid' }, look: 'slanted' }, { label: 'Egg box', set: { 'system.surface': 'eggbox' }, look: 'slanted' }, { label: 'Paraboloid', set: { 'system.surface': 'quadric' }, look: 'slanted' }] },
      { title: 'All directions', body: ['The graph shows the normal curvature in every direction. It follows Euler’s formula, <i>κ</i><sub>n</sub> = <i>k</i><sub>1</sub> cos²<i>φ</i> + <i>k</i><sub>2</sub> sin²<i>φ</i>. Its average is <i>H</i>.'],
        tries: [{ label: 'Only one circle', set: { 'point.circles': 'direction', 'path.kind': 'section', 'path.length': 1 } }, { label: 'Turn by 30°', run: (app) => app.change('point', 'angle', ((app.scene.point.angle + 210) % 360) - 180) }, { label: 'Principal circles', set: { 'point.circles': 'principal', 'path.kind': 'none' } }, { label: 'Shape index', set: { 'view.colour': 'index' } }] },
    ],
    references: ['docarmo', 'koenderink1992', 'evans1972'],
  },
};
