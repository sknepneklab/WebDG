const along = (kind) => ({ 'path.kind': 'v', 'path.position': 0, 'point.u': 0.8, 'point.v': -2.8, 'point.angle': 90, 'frame.kind': kind, 'frame.angle': 0, 'frame.copies': 12 });
export default {
  id: 'zweibein', label: 'Basis and frame',
  scene: { system: { surface: 'bump' }, shape: { h: 2, w: 1.3 }, point: { u: 0.7, v: -1.1, angle: 0, basis: true, normal: true, plane: true }, path: { kind: 'none', length: 5 }, frame: { show: true, kind: 'principal' } },
  guide: {
    intro: 'The blue arrows <b>r</b><sub>u</sub> and <b>r</b><sub>v</sub> are the basis that comes from the coordinates. The green ones, <b>e</b><sub>1</sub> and <b>e</b><sub>2</sub>, are a <b>frame</b>, or zweibein: two unit vectors at a right angle in the same plane.',
    sections: [
      { title: 'Why two of them', body: [
        'The basis is easy to compute, but on a slope it is skew, and its arrows are longer than elsewhere. All of that is in the metric <i>g</i><sub>ij</sub> = <b>r</b><sub>i</sub> · <b>r</b><sub>j</sub>. In the frame, lengths and angles are those of the plane.',
        'The zweibein <i>e</i><sub>a</sub><sup>i</sup> turns one into the other, <b>e</b><sub>a</sub> = <i>e</i><sub>a</sub><sup>i</sup> <b>r</b><sub>i</sub>. Its numbers, and those of the metric, are on the Analysis tab. Drag the point and watch them.'],
      tries: [{ label: 'On the slope', set: { 'point.u': 0.7, 'point.v': -1.1 } }, { label: 'On the top', set: { 'point.u': 0, 'point.v': 0 } }, { label: 'Reciprocal basis', set: { 'point.reciprocal': true } }, { label: 'Without it', set: { 'point.reciprocal': false } }, { label: 'See the numbers', run: (app) => app.sidebar.open('analysis') }] },
      { title: 'Any frame will do', body: ['A frame can be turned around the normal by any angle, at every point. This is a freedom of choice, not something in the surface. Here the axes are the principal directions: up the hill and around it. Another choice is <b>e</b><sub>1</sub> along <b>r</b><sub>u</sub>. Drag the tip of <b>e</b><sub>1</sub> to turn it.'],
        tries: [{ label: 'Along <b>r</b><sub>u</sub>', set: { 'frame.kind': 'coordinate', 'frame.angle': 0 } }, { label: 'Turned by 45°', set: { 'frame.kind': 'coordinate', 'frame.angle': 45 } }, { label: 'Principal directions', set: { 'frame.kind': 'principal' } }] },
      { title: 'Along a line', body: ['If the choice is made everywhere, one can ask how the frame turns when the point moves. The rate around the normal is the <b>spin connection</b>. A frame that is carried along by parallel transport does not turn around the normal at all. Compare the two at the end of the line.'],
        tries: [{ label: 'Along <b>r</b><sub>u</sub>', set: along('coordinate'), start: true }, { label: 'Carried along', set: along('parallel'), start: true }, { label: 'See the numbers', run: (app) => app.sidebar.open('frames') }] },
    ],
    references: ['kamien2002', 'deserno2015'],
  },
};
