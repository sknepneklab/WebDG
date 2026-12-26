export default {
  id: 'directions', label: 'Lines of curvature and their defects',
  scene: { system: { surface: 'ellipsoid' }, point: { basis: false, normal: false, plane: false, principal: true }, path: { kind: 'curvature1', length: 8, position: 0 }, view: { colour: 'plain', net: false, field: 'principal', lines: 34 } },
  guide: {
    intro: 'At nearly every point there are two principal directions, one with the largest and one with the smallest curvature. They form a net of lines at right angles, which belongs to the surface and not to its coordinates.',
    sections: [
      { title: 'Umbilics', body: ['Where both curvatures are equal there is no principal direction. On an ellipsoid with three different axes this happens at four points. Around each of them the direction makes half a turn, as in the core of a fingerprint. A nematic liquid crystal has such defects as well, and there they have the strength ½.', 'On any surface like a sphere the strengths add up to 2.'],
        tries: [{ label: 'Look from the front', look: 'front' }, { label: 'From aside', look: 'side' }, { label: 'Slanted', look: 'slanted' }, { label: 'Smaller curvature', set: { 'path.kind': 'curvature2' } }, { label: 'Larger curvature', set: { 'path.kind': 'curvature1' } }] },
      { title: 'A defect with half a turn the other way', body: ['In the middle of a monkey saddle the surface is flat. Around it, the principal directions turn by half a turn in the opposite sense, so the strength is −½.'],
        tries: [{ label: 'Monkey saddle', set: { 'system.surface': 'monkey', 'path.length': 2 }, look: 'top' }, { label: 'Ellipsoid', set: { 'system.surface': 'ellipsoid', 'path.length': 8 }, look: 'slanted' }] },
      { title: 'Asymptotic lines', body: ['On a saddle there are also two directions in which the surface is not bent at all. On a hyperboloid they are straight lines, so it can be built from straight rods, as many cooling towers are.'],
        tries: [{ label: 'Hyperboloid', set: { 'system.surface': 'hyperboloid', 'path.kind': 'asymptotic', 'path.length': 4, 'point.angle': 80, 'view.field': 'asymptotic', 'point.v': -1.45 }, look: 'slanted' }, { label: 'Helicoid', set: { 'system.surface': 'helicoid', 'shape.A': 0, 'path.kind': 'asymptotic', 'path.length': 4, 'view.field': 'asymptotic' }, look: 'slanted' }, { label: 'Ellipsoid again', set: { 'system.surface': 'ellipsoid', 'path.kind': 'curvature1', 'path.length': 8, 'view.field': 'principal' }, look: 'slanted' }] },
    ],
    references: ['docarmo', 'kamien2002'],
  },
};
