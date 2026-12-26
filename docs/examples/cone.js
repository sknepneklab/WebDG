export default {
  id: 'cone', label: 'Curvature in one point: a cone',
  scene: { system: { surface: 'cone' }, point: { angle: 90, basis: false, normal: false, plane: false }, path: { kind: 'v', position: 0 }, transport: { vector: true, angle: 90, copies: 24 }, view: { graph: 'flat' } }, look: 'high',
  guide: {
    intro: 'Cut a sector of 60° out of a disc of paper and glue the edges together. The paper is still flat everywhere, and it can be rolled out. But an arrow that is carried around the tip comes back turned by 60°.',
    sections: [
      { title: 'All the curvature is at the tip', body: ['The angle does not depend on the size of the loop, or on its shape. A loop that does not go around the tip gives 0. So the total Gaussian curvature of 60° sits in one point. In a crystal of triangles, this is what happens around a vertex with five neighbours instead of six.'],
        tries: [{ label: 'Around the tip', set: { 'path.kind': 'v', 'path.position': 0, 'point.u': 1.3 }, start: true }, { label: 'Close to the tip', set: { 'path.kind': 'v', 'path.position': 0, 'point.u': 0.4 }, start: true }, { label: 'Not around it', set: { 'path.kind': 'circle', 'path.radius': 0.5, 'path.position': 0, 'point.u': 1.3 }, start: true }] },
      { title: 'Other sectors', body: ['With two sectors missing it is 120°, with three 180°, as for four and three neighbours.'],
        tries: [{ label: 'One', set: { 'shape.q': 5 / 6, 'path.kind': 'v', 'path.position': 1 }, look: 'high' }, { label: 'Two', set: { 'shape.q': 4 / 6, 'path.kind': 'v', 'path.position': 1 }, look: 'high' }, { label: 'Three', set: { 'shape.q': 0.5, 'path.kind': 'v', 'path.position': 1 }, look: 'high' }] },
      { title: 'Geodesics', body: ['On paper they are straight lines. Two of them that pass the tip on different sides cross behind it, although they never get close to any curvature. The middle one ends at the tip, where nobody can say which way is straight ahead. This is also how a thin cosmic string would bend light.'],
        tries: [{ label: 'On both sides', set: { 'path.kind': 'geodesic', 'path.length': 4.2, 'path.fan': 12, 'path.spread': 40, 'path.position': 0, 'point.u': 2.1, 'point.v': 5, 'point.angle': 180, 'transport.vector': false }, look: 'top' }, { label: 'A single one', set: { 'path.kind': 'geodesic', 'path.length': 4, 'path.fan': 0, 'path.position': 1, 'point.u': 2.1, 'point.v': 5, 'point.angle': 160, 'transport.vector': true } }] },
    ],
    references: ['kamien2002', 'needham'],
  },
};
