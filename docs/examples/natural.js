const curve = (kappa, tau, s_to, a = 1, b = 1) => ({ 'system.curve': 'natural', 'system.kappa': kappa, 'system.tau': tau, 'system.s_to': s_to, 'shape.a': a, 'shape.b': b, 'path.position': 0 });
export default {
  id: 'natural', label: 'A curve from curvature and torsion',
  scene: { system: { kind: 'curve', curve: 'natural', kappa: '1 + a*cos(s)', tau: 'b/2', s_to: '20' }, shape: { a: 1, b: 0.6 }, path: { position: 0 }, curve: { frenet: true }, view: { colour: 'kappa', graph: 'frenet' } },
  guide: {
    intro: 'Think of driving through space with two wheels: one says how sharply to turn, the other how fast to roll to the side. Curvature and torsion as functions of the length are all that is needed. They fix the curve, except for where it starts and in which direction. This is the <b>fundamental theorem of curves</b>.',
    sections: [
      { title: 'Try some', body: ['Write your own formulas for <i>κ</i>(<i>s</i>) and <i>τ</i>(<i>s</i>) on the second tab, with the parameters <i>a</i>, <i>b</i> and <i>c</i>.'],
        tries: [
          { label: 'Circle', set: curve('1', '0', '2*pi'), look: 'slanted' }, { label: 'Helix', set: curve('1', '0.3', '20'), look: 'slanted' }, { label: 'Spiral of Cornu', set: curve('s - 7', '0', '14'), look: 'top' }, { label: 'Waves of curvature', set: curve('1 + a*cos(s)', 'b/2', '20', 1, 0.6), look: 'slanted' },
          { label: 'Growing torsion', set: curve('1', 's/10', '30'), look: 'slanted' }] },
      { title: 'And back again', body: ['The frame of Frenet and Serret is what is integrated here. At each step it turns around <b>B</b> by <i>κ</i> d<i>s</i> and around <b>T</b> by <i>τ</i> d<i>s</i>, and goes by d<i>s</i> along <b>T</b>. Press Run to watch it.', 'A surface has a similar theorem: metric and second fundamental form fix it. But they cannot be chosen freely, as they have to fit together. These are the equations of Gauss, Codazzi and Mainardi.'],
        tries: [{ label: 'Go along', set: { 'path.position': 0 }, start: true }, { label: 'Leave frames behind', set: { 'curve.copies': 40 } }, { label: 'Only one', set: { 'curve.copies': 0 } }] },
    ],
    references: ['docarmo'],
  },
};
