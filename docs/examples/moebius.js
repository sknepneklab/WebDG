export default {
  id: 'moebius', label: 'A surface with one side',
  scene: { system: { surface: 'moebius' }, point: { angle: 0, basis: false, normal: true, plane: true }, path: { kind: 'u', position: 0 }, transport: { vector: true, angle: 90, copies: 16 }, frame: { show: false } },
  guide: {
    intro: 'Follow the normal once around a Möbius strip. It never jumps, and still it comes back pointing to the other side.',
    sections: [
      { title: 'No inside and no outside', body: ['On a sphere one can choose the normal that points outwards, everywhere at once. Here this is not possible. A frame comes back as its mirror image: one axis is kept and the other one is reversed. So nobody on this strip can say which way is clockwise, unless they stay at home.', 'The mean curvature changes its sign with the normal, so it has no sign of its own here. This is why its colours have a seam. The Gaussian curvature has none.'],
        tries: [{ label: 'Once around', set: { 'system.surface': 'moebius', 'path.kind': 'u', 'path.position': 0 }, start: true }, { label: 'With a frame', set: { 'frame.show': true, 'frame.copies': 16, 'transport.vector': false, 'path.position': 0 }, start: true }, { label: 'Mean curvature', set: { 'view.colour': 'mean' } }, { label: 'Gaussian curvature', set: { 'view.colour': 'gauss' } }, { label: 'Plain', set: { 'view.colour': 'plain' } }] },
      { title: 'Without a rim', body: ['The Klein bottle has one side as well, and no rim. In space it must pass through itself.'],
        tries: [{ label: 'Klein bottle', set: { 'system.surface': 'klein', 'point.v': 0, 'path.kind': 'u', 'path.position': 0, 'view.surface': 0.6, 'transport.vector': true, 'frame.show': false }, look: 'slanted', start: true }, { label: 'Möbius strip', set: { 'system.surface': 'moebius', 'path.kind': 'u', 'path.position': 0, 'view.surface': 1, 'transport.vector': true, 'frame.show': false }, look: 'slanted' }] },
    ],
    references: ['docarmo'],
  },
};
