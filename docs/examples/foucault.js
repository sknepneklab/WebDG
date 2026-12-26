export default {
  id: 'foucault', label: 'Foucault’s pendulum',
  scene: { system: { surface: 'sphere' }, shape: { R: 1 }, point: { u: 0.5854, v: 4.4, angle: 90, basis: false, normal: false, plane: false }, path: { kind: 'v', position: 0 }, transport: { vector: true, angle: 90, copies: 24 }, view: { graph: 'flat' } }, look: 'high',
  guide: {
    intro: 'A long pendulum swings in the same plane all day, as far as it can. But the floor below it goes around the axis of the Earth. In one day the pendulum is carried once around a circle of latitude, and the direction in which it swings goes along by <b>parallel transport</b>.',
    sections: [
      { title: 'A day in Dundee', body: [
        'Dundee is at 56.46° north. Here, the arrow points north at the start. After one day it has turned. Seen from the floor, the pendulum turns by 360° sin(56.46°) = 300°, clockwise. Up to a full turn, this is the same as 60° the other way.',
        'The cap north of the circle has the area 2π(1 − sin(56.46°)) on a sphere with the radius 1. As an angle, this is 60° as well.'],
      tries: [{ label: 'One day', set: { 'point.u': 0.5854, 'path.position': 0 }, start: true }, { label: 'At the equator', set: { 'point.u': 1.5708, 'path.position': 0 }, start: true }, { label: 'Near the pole', set: { 'point.u': 0.1, 'path.position': 0 }, start: true }, { label: 'At 30° north', set: { 'point.u': 1.0472, 'path.position': 0 }, start: true }] },
      { title: 'Rolled out', body: ['The equator is a geodesic and becomes a straight line in the graph, so nothing turns there. Any other circle of latitude becomes a part of a circle. This is the rim of a paper cone that touches the sphere along that circle. The part that is missing in a full circle is the angle by which the arrow turns.'],
        tries: [{ label: 'In space', set: { 'transport.rolled': true, 'path.position': 0.5 } }, { label: 'Only the graph', set: { 'transport.rolled': false } }, { label: 'Angles', set: { 'view.graph': 'angles' } }, { label: 'Rolled out', set: { 'view.graph': 'flat' } }] },
    ],
    references: ['needham', 'kamien2002'],
  },
};
