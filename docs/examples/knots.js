export default {
  id: 'knots', label: 'Knots, twist and writhe',
  scene: { system: { kind: 'curve', curve: 'knot' }, path: { position: 0 }, curve: { frenet: false, parallel: true, ribbon: 'parallel', copies: 0 }, view: { colour: 'kappa' } },
  guide: {
    intro: 'Carry a frame around a closed curve without turning it around the tangent. When it is back, it does not fit to where it began. The step in the green ribbon shows the angle.',
    sections: [
      { title: 'Writhe', body: ['This angle does not depend on the frame, but on how the curve coils in space. It is 360° times the <b>writhe</b>, up to full turns. The writhe counts how often the curve crosses itself, with a sign for each crossing, averaged over all directions of view. The trefoil has three crossings of the same sign, and its writhe here is about 3.3, so the frame has turned by three full turns and 121° more.', 'If a ribbon is to be closed, it has to be twisted by the difference. For a closed ribbon, twist and writhe add up to a whole number, the link: Tw + Wr = Lk. DNA rings are a famous case.'],
        tries: [{ label: 'Go around', set: { 'path.position': 0 }, start: true }, { label: 'Trefoil', set: { 'system.curve': 'knot', 'shape.r': 0.8 }, look: 'slanted' }, { label: 'Mirror images', set: { 'system.curve': 'eight' }, look: 'slanted' }, { label: 'A flat circle', set: { 'system.curve': 'circle' }, look: 'slanted' }, { label: 'See the numbers', run: (app) => app.sidebar.open('analysis') }] },
      { title: 'How much must a knot bend?', body: ['The total curvature of a closed curve is at least one full turn, and only flat, round curves reach it. For a knot it is more than two full turns. Fáry and Milnor proved this around 1950. In the small picture, all tangents are drawn from one point. The length of the line is the total curvature.'],
        tries: [{ label: 'Tangents', set: { 'view.graph': 'tangents' } }, { label: 'Curvature and torsion', set: { 'view.graph': 'frenet' } }, { label: 'No graph', set: { 'view.graph': 'none' } }, { label: 'Colour by torsion', set: { 'view.colour': 'tau' } }, { label: 'Colour by curvature', set: { 'view.colour': 'kappa' } }] },
    ],
    references: ['fuller1971', 'kamien2002'],
  },
};
