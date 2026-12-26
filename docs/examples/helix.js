export default {
  id: 'helix', label: 'Helix: the frame of Frenet and Serret',
  scene: { system: { kind: 'curve', curve: 'helix' }, path: { position: 0.44 }, curve: { frenet: true, circle: true, plane: 'osculating', copies: 0 }, view: { graph: 'frenet' } },
  guide: {
    intro: 'A curve in space has a frame of its own: the tangent <b>T</b>, the normal <b>N</b>, which points to where the curve bends, and the binormal <b>B</b> = <b>T</b> × <b>N</b>. Drag the orange point along the curve, or press Run.',
    sections: [
      { title: 'Two numbers', body: [
        'When the frame moves along, it turns around <b>B</b> by the <b>curvature</b> <i>κ</i> and around <b>T</b> by the <b>torsion</b> <i>τ</i>. It never turns around <b>N</b>. The circle has the radius 1/<i>κ</i> and lies in the plane of <b>T</b> and <b>N</b>. The torsion says how fast the curve leaves this plane.',
        'On a helix both are the same everywhere. Change the rise <i>b</i> on the second tab.'],
      tries: [{ label: 'Go along', set: { 'path.position': 0 }, start: true }, { label: 'Leave frames behind', set: { 'curve.copies': 40 } }, { label: 'Only one frame', set: { 'curve.copies': 0 } }, { label: 'Steeper', set: { 'shape.b': 0.7 } }, { label: 'Left-handed', set: { 'shape.b': -0.25 } }, { label: 'A circle', set: { 'shape.b': 0 } }, { label: 'As before', set: { 'shape.b': 0.25 } }] },
      { title: 'The axis of the motion', body: ['At each moment the frame turns around the vector <b>Ω</b> = <i>τ</i><b>T</b> + <i>κ</i><b>B</b>. On a helix it is always parallel to the axis of the helix.'],
        tries: [{ label: 'Show the axis', set: { 'curve.axis': true, 'curve.plane': 'none', 'curve.circle': false } }, { label: 'Show circle and plane', set: { 'curve.axis': false, 'curve.plane': 'osculating', 'curve.circle': true } }, { label: 'Look from above', look: 'top' }, { label: 'Slanted', look: 'slanted' }] },
      { title: 'Other curves', tries: [{ label: 'Twisted cubic', set: { 'system.curve': 'cubic' }, look: 'slanted' }, { label: 'Crown', set: { 'system.curve': 'crown' }, look: 'slanted' }, { label: 'Viviani’s curve', set: { 'system.curve': 'viviani' }, look: 'slanted' }, { label: 'Helix', set: { 'system.curve': 'helix' }, look: 'slanted' }] },
    ],
    references: ['docarmo', 'kamien2002'],
  },
};
