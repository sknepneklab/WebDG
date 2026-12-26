const octant = { 'system.surface': 'sphere', 'shape.R': 1, 'point.u': 1.5708, 'point.v': 4.41, 'path.kind': 'triangle', 'path.corners': [1.5708, 5.9808, 0, 0], 'path.position': 0, 'transport.vector': true, 'transport.angle': 90 };
export default {
  id: 'transport', label: 'Parallel transport',
  scene: { system: { surface: 'sphere' }, shape: { R: 1 }, point: { u: 1.5708, v: 4.41, angle: 90, basis: false, normal: false, plane: false }, path: { kind: 'triangle', corners: [1.5708, 5.9808, 0, 0], position: 0 }, transport: { vector: true, angle: 90, copies: 18 } },
  guide: {
    intro: 'What does it mean that two arrows at different places on a curved surface are parallel? One can carry an arrow from one place to the other and take care that it never turns. Press Run.',
    sections: [
      { title: 'A triangle with three right angles', body: [
        'The arrow starts on the equator and points north. It goes a quarter of the way around, up to the pole, and back down. All the time it stays in the surface and does not turn to the left or right. Still, when it is back, it points west: it has turned by 90°.',
        'The triangle covers one eighth of the sphere, so its area is 4π/8 = π/2. With <i>K</i> = 1, the total Gaussian curvature inside is π/2 as well, or 90°. This is no accident: <b>the arrow turns by the Gaussian curvature inside the line</b>.'],
      tries: [{ label: 'Go around', set: octant, start: true }, { label: 'All at once', set: { ...octant, 'path.position': 1 } }, { label: 'A smaller one', set: { ...octant, 'path.corners': [1.5708, 5.2, 0.8, 4.8], 'path.position': 1 } }] },
      { title: 'What “parallel” means here', body: [
        'An arrow that stays parallel in space (grey) soon points out of the surface. Parallel transport keeps the part in the tangent plane at each small step. To see it another way, roll the surface over a plane: the line leaves a trace there, and on this trace all arrows are parallel in the usual sense.'],
      tries: [{ label: 'Parallel in space', set: { 'transport.space': true } }, { label: 'Without it', set: { 'transport.space': false } }, { label: 'Rolled out, as a graph', set: { 'view.graph': 'flat' } }, { label: 'Rolled out, in space', set: { 'transport.rolled': true } }, { label: 'Neither', set: { 'transport.rolled': false, 'view.graph': 'none' } }] },
      { title: 'Along a geodesic', body: ['A geodesic carries its own tangent along. So the angle between an arrow and a geodesic never changes. Drag the tip of <b>V</b> to turn it.'],
        tries: [{ label: 'Along a geodesic', set: { 'system.surface': 'torus', 'path.kind': 'geodesic', 'path.length': 7, 'path.position': 0, 'transport.angle': 60, 'transport.copies': 20 }, start: true }, { label: 'Along a drawn line', set: { 'system.surface': 'torus' }, run: (app) => app.useTool(app.tools.find((t) => t?.id === 'draw')) }] },
      { title: 'A small loop', body: ['Go around a small loop of four pieces along the coordinates. The angle divided by the area is <i>K</i> at that place, the better the smaller the loop. This is the <b>Riemann curvature</b>. In two dimensions it is only this one number.'],
        tries: [
          { label: 'Outside of a torus', set: { 'system.surface': 'torus', 'point.u': 4.7, 'point.v': 0.1, 'path.kind': 'box', 'path.width_u': 0.05, 'path.width_v': 0.07, 'path.position': 1, 'view.colour': 'gauss' } },
          { label: 'Inside', set: { 'system.surface': 'torus', 'point.u': 1.35, 'point.v': 2.6, 'path.kind': 'box', 'path.width_u': 0.08, 'path.width_v': 0.07, 'path.position': 1, 'view.colour': 'gauss' } },
          { label: 'See the numbers', run: (app) => app.sidebar.open('line') }] },
    ],
    references: ['needham', 'kamien2002'],
  },
};
