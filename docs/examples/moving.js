export default {
  id: 'moving', label: 'Frames that move along a line',
  scene: { system: { surface: 'torus' }, point: { u: 4, v: 5.3, angle: 26, basis: false, normal: false, plane: false }, path: { kind: 'course', length: 8, position: 0 }, frame: { show: true, kind: 'darboux', copies: 24, axis: true }, view: { graph: 'rates' } },
  guide: {
    intro: 'When a frame moves along a line, two things happen at the same time: its origin <b>goes</b> along the tangent, and its axes <b>turn</b>. Six numbers say it all, three for each.',
    sections: [
      { title: 'The frame of Darboux', body: [
        'Its first axis is the tangent of the line and its third the normal of the surface. So it goes only along <b>e</b><sub>1</sub>. Its three rates of turning are the curvatures of the line: the <b>geodesic curvature</b> <i>κ</i><sub>g</sub> around <b>n</b>, the <b>normal curvature</b> <i>κ</i><sub>n</sub> around <b>e</b><sub>2</sub>, and the <b>geodesic torsion</b> <i>τ</i><sub>g</sub>, with a minus sign, around <b>e</b><sub>1</sub>.',
        'The purple arrow <b>Ω</b> is the axis around which the frame turns, and its length is the rate.'],
      tries: [{ label: 'Run', set: { 'path.position': 0, 'frame.kind': 'darboux' }, start: true }, { label: 'See the numbers', run: (app) => app.sidebar.open('frames') }, { label: 'Without the axis', set: { 'frame.axis': false } }, { label: 'With the axis', set: { 'frame.axis': true } }] },
      { title: 'Others along the same line', body: ['The <b>parallel frame</b> is carried along by parallel transport. It tips over with the surface, but does not turn around <b>n</b>. The line leaves its first axis, so it goes along <b>e</b><sub>1</sub> and <b>e</b><sub>2</sub>. The <b>frame of Frenet and Serret</b> does not know the surface at all.'],
        tries: [{ label: 'Parallel', set: { 'path.position': 0, 'frame.kind': 'parallel' }, start: true }, { label: 'From the coordinates', set: { 'path.position': 0, 'frame.kind': 'coordinate' }, start: true }, { label: 'Principal', set: { 'path.position': 0, 'frame.kind': 'principal' }, start: true }, { label: 'Frenet and Serret', set: { 'path.position': 0, 'frame.kind': 'frenet' }, start: true }] },
      { title: 'Along a geodesic', body: ['On a geodesic <i>κ</i><sub>g</sub> is 0, and the Darboux frame is a parallel frame. The normal of the line is then the normal of the surface, up to its sign.'],
        tries: [{ label: 'Geodesic', set: { 'path.kind': 'geodesic', 'path.position': 0, 'frame.kind': 'darboux' }, start: true }, { label: 'Constant course', set: { 'path.kind': 'course', 'path.position': 0, 'frame.kind': 'darboux' }, start: true }, { label: 'Line of curvature', set: { 'path.kind': 'curvature1', 'path.position': 0, 'frame.kind': 'darboux' }, start: true }] },
    ],
    references: ['docarmo', 'kamien2002'],
  },
};
