export default {
  id: 'gaussmap', label: 'The Gauss map',
  scene: { system: { surface: 'torus' }, point: { u: 4.7, v: 0.3, basis: false, plane: false }, path: { kind: 'circle', radius: 0.5, position: 0 }, transport: { vector: true, angle: 90, copies: 16 }, view: { colour: 'gauss', graph: 'sphere' } },
  guide: {
    intro: 'Take the normal at each point of a line and put all of them into the middle of a sphere with the radius 1. Their tips draw a line on that sphere. This is the Gauss map, in the small picture.',
    sections: [
      { title: 'Curvature as an area', body: [
        'The area on the unit sphere, divided by the area on the surface, is <i>K</i>. So a strongly curved place makes a large picture. And where <i>K</i> is negative, the tip goes around in the opposite direction.'],
      tries: [{ label: 'Outside', set: { 'system.surface': 'torus', 'path.kind': 'circle', 'path.radius': 0.5, 'point.u': 4.7, 'point.v': 0.3, 'path.position': 0 }, start: true }, { label: 'Inside', set: { 'system.surface': 'torus', 'path.kind': 'circle', 'path.radius': 0.4, 'point.u': 1.5, 'point.v': 2.7, 'path.position': 0 }, start: true }, { label: 'On a cylinder', set: { 'system.surface': 'cylinder', 'path.kind': 'circle', 'path.radius': 0.7, 'point.v': 0, 'path.position': 0 }, start: true }] },
      { title: 'And the arrow', body: ['The orange arrow turns by the same area. Its transport depends only on how the tangent plane tips over, and this is what the Gauss map shows. On a cylinder the normals stay on one great circle, so there is no area, and the arrow comes back as it was.'],
        tries: [{ label: 'Line on the bump', set: { 'system.surface': 'bump', 'path.kind': 'circle', 'path.radius': 1.8, 'point.u': 0, 'point.v': 0, 'path.position': 1 } }, { label: 'Around the whole bump', set: { 'system.surface': 'bump', 'path.kind': 'circle', 'path.radius': 2.9, 'point.u': 0, 'point.v': 0, 'path.position': 1 } }] },
      { title: 'Not a sum of holes', body: ['Far away from a bump the ground is flat again, and all normals point up. So the total curvature of a bump is 0, whatever its shape: the red top and the blue ring cancel.'] },
    ],
    references: ['docarmo', 'kamien2002'],
  },
};
