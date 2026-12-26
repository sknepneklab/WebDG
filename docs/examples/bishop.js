export default {
  id: 'bishop', label: 'S-bend: two ways to frame a curve',
  scene: { system: { kind: 'curve', curve: 'bend' }, shape: { h: 0.06 }, path: { position: 0.3 }, curve: { frenet: true, parallel: true, copies: 0, ribbon: 'frenet', angle: -60 }, view: { graph: 'twist' } }, look: 'high',
  guide: {
    intro: 'The normal <b>N</b> points to where the curve bends. Where a curve changes from a bend to the left to a bend to the right, <b>N</b> has to change sides. On this curve it does so very fast.',
    sections: [
      { title: 'The blue frame spins', body: ['The curve is nearly flat, but in its middle the frame of Frenet and Serret makes almost half a turn around the tangent. There the torsion is large, although hardly anything happens to the curve. If it is quite flat, the curvature in the middle is 0. Then the frame does not exist there and jumps to the other side.'],
        tries: [{ label: 'Go along', set: { 'path.position': 0 }, start: true }, { label: 'Quite flat', set: { 'shape.h': 0 } }, { label: 'Nearly flat', set: { 'shape.h': 0.06 } }, { label: 'Less flat', set: { 'shape.h': 0.4 } }] },
      { title: 'The green frame does not', body: ['The <b>parallel frame</b> of Bishop follows the tangent, but never turns around it. This is parallel transport again, now along a curve instead of on a surface. It exists everywhere, and it is the frame to use for a tube, a cable or a camera. Its angle at the start is free. The graph shows the angle between both frames. It grows by the torsion.'],
        tries: [{ label: 'Green ribbon', set: { 'curve.ribbon': 'parallel' } }, { label: 'Blue ribbon', set: { 'curve.ribbon': 'frenet' } }, { label: 'On a helix', set: { 'system.curve': 'helix', 'curve.ribbon': 'parallel' }, look: 'slanted' }, { label: 'S-bend again', set: { 'system.curve': 'bend', 'shape.h': 0.06 }, look: 'high' }] },
    ],
    references: ['bishop1975', 'wang2008', 'kamien2002'],
  },
};
