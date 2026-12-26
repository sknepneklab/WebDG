export default {
  id: 'circles', label: 'Geodesic circles',
  scene: { system: { surface: 'sphere' }, shape: { R: 1 }, point: { u: 0.6, v: 5.2, basis: false, normal: false, plane: false }, path: { kind: 'circle', radius: 1.2, position: 1, rings: true }, view: { colour: 'gauss', graph: 'ring' } }, look: 'high',
  guide: {
    intro: 'Tie a goat to a pole and let it walk around with the rope stretched along the ground. It walks a circle. How long is one round? In the plane it is 2π<i>r</i>. On a curved surface it is not.',
    sections: [
      { title: 'Measure K with a rope', body: ['For small circles the length is 2π<i>r</i> (1 − <i>K r</i>²/6). So where <i>K</i> is positive the circle is too short, and where it is negative too long. This is a way to find <i>K</i> without leaving the surface, and it was found by Bertrand and Puiseux in 1848. The graph shows the length for all radii up to the present one.'],
        tries: [
          { label: 'Sphere', set: { 'system.surface': 'sphere', 'path.radius': 1.2, 'point.u': 0.6 }, look: 'slanted' }, { label: 'Pseudosphere', set: { 'system.surface': 'pseudosphere', 'path.radius': 0.8, 'point.u': 1.4, 'point.v': 1.6 }, look: 'slanted' },
          { label: 'Saddle', set: { 'system.surface': 'quadric', 'path.radius': 1.2, 'point.u': 0, 'point.v': 0 }, look: 'slanted' }, { label: 'Cylinder', set: { 'system.surface': 'cylinder', 'path.radius': 0.9, 'point.v': 0 }, look: 'slanted' }] },
      { title: 'Beyond the equator', body: ['On a sphere with the radius 1 the length is 2π sin <i>r</i>. It is largest at the equator, and at <i>r</i> = π the circle has shrunk to a point.'],
        tries: [{ label: 'r = 0.5', set: { 'system.surface': 'sphere', 'path.radius': 0.5 } }, { label: 'r = π/2', set: { 'system.surface': 'sphere', 'path.radius': 1.5708 } }, { label: 'r = 2.5', set: { 'system.surface': 'sphere', 'path.radius': 2.5 } }] },
      { title: 'Not always round', body: ['On other surfaces the points at the same distance need not look like a circle. Drag the point in the middle.'], tries: [{ label: 'Torus', set: { 'system.surface': 'torus', 'path.radius': 0.9 }, look: 'slanted' }, { label: 'Bump', set: { 'system.surface': 'bump', 'path.radius': 1.4, 'point.u': -1.2, 'point.v': 0.3 }, look: 'slanted' }] },
    ],
    references: ['docarmo', 'needham'],
  },
};
