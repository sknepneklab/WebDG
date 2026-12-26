export default {
  id: 'geodesics', label: 'Geodesics',
  scene: { system: { surface: 'bump' }, point: { basis: false, normal: false, plane: false }, path: { kind: 'geodesic', length: 5.6, fan: 16, spread: 40, rings: false, position: 1 }, view: { colour: 'gauss' } }, look: 'high',
  guide: {
    intro: 'A geodesic goes straight ahead: it never turns left or right, and is bent only because the surface is. Drag the round point, or the tip of the arrow next to it. The third tool at the right shoots a new one.',
    sections: [
      { title: 'A hill is a lens', body: ['These geodesics start at one point in slightly different directions. In the plane they would move apart evenly. Where the Gaussian curvature is positive (red) they turn towards each other, and where it is negative (blue) away from each other. A valley does the same as a hill, because only <i>K</i> matters.'],
        tries: [{ label: 'Hill', set: { 'shape.h': 1.2 } }, { label: 'Valley', set: { 'shape.h': -1.2 } }, { label: 'Nearly flat', set: { 'shape.h': 0.1 } }, { label: 'Equal distances', set: { 'path.rings': true } }, { label: 'Without them', set: { 'path.rings': false } }] },
      { title: 'On other surfaces', body: ['On a sphere all geodesics from a point meet again on the other side. On a torus one of them usually never comes back to where it started. On the waist of the peanut, one geodesic goes around in a circle, but its neighbours leave it.'],
        tries: [
          { label: 'Sphere', set: { 'system.surface': 'sphere', 'path.kind': 'geodesic', 'path.length': 3.14159, 'path.fan': 16, 'path.spread': 60 }, look: 'slanted' },
          { label: 'Torus', set: { 'system.surface': 'torus', 'path.kind': 'geodesic', 'path.length': 60, 'path.fan': 0, 'path.position': 0, 'path.speed': 3 }, look: 'slanted', start: true },
          { label: 'Peanut', set: { 'system.surface': 'peanut', 'path.kind': 'geodesic', 'path.length': 6, 'path.fan': 6, 'path.spread': 5 }, look: 'slanted' },
          { label: 'Bump', set: { 'system.surface': 'bump', 'path.kind': 'geodesic', 'path.length': 5.6, 'path.fan': 16, 'path.spread': 40, 'path.speed': 1 }, look: 'high' }] },
      { title: 'The shortest way', body: ['The shortest line between two points is a geodesic. But a geodesic need not be the shortest line: drag the second point over the hill, and at some place the line jumps to the other side.'],
        tries: [{ label: 'Between two points', set: { 'system.surface': 'bump', 'path.kind': 'shortest', 'path.fan': 0, 'path.target': [2.2, 0.4], 'point.u': -2.2, 'point.v': 0.3 }, look: 'high' }, { label: 'On the other side', set: { 'system.surface': 'bump', 'path.kind': 'shortest', 'path.fan': 0, 'path.target': [2.2, -0.4], 'point.u': -2.2, 'point.v': -0.3 }, look: 'high' }] },
      { title: 'Compare', body: ['A line of constant course looks straight on a map, but the graph shows that it turns: its geodesic curvature <i>κ</i><sub>g</sub> is not 0.'],
        tries: [{ label: 'Constant course', set: { 'system.surface': 'sphere', 'path.kind': 'course', 'path.fan': 0, 'path.length': 4, 'point.u': 2.4, 'point.angle': 110, 'view.graph': 'rates' } }, { label: 'Geodesic', set: { 'system.surface': 'sphere', 'path.kind': 'geodesic', 'path.fan': 0, 'path.length': 4, 'point.u': 2.4, 'point.angle': 110, 'view.graph': 'rates' } }, { label: 'No graph', set: { 'view.graph': 'none' } }] },
    ],
    references: ['docarmo', 'kamien2002'],
  },
};
