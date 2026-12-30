const circle = (kind, more = {}) => ({ 'system.surface': 'sphere', 'path.kind': 'v', 'path.position': 0, 'frame.kind': kind, 'frame.angle': 0, 'frame.steps': 0, ...more });
const U = 0.8411;                                             // cos U = 2/3, so the cap above this circle has a total curvature of 120°
export default {
  id: 'bundle', label: 'The bundle of frames',
  scene: {
    system: { surface: 'sphere' }, shape: { R: 1 }, point: { u: U, v: 4.4, angle: 90, basis: false, normal: false, plane: false }, path: { kind: 'v', position: 0 },
    frame: { show: true, kind: 'darboux', split: true, copies: 8 }, view: { graph: 'bundle', size: 0.9 },
  }, look: 'top',
  guide: {
    intro: 'A <b>zweibein</b>, green, moves along a line, and it turns as it moves. How much of this is the way of the point, and how much is turning? The <b>bundle of frames</b> separates the two.',
    sections: [
      { title: 'Two ways to move', body: [
        'Take all zweibeins at one point. They differ only by an angle, so they make up a circle, the <b>fibre</b> over this point. The purple circle shows it: each of its points is a direction that <b>e</b><sub>1</sub> can have. All fibres together are the bundle. The graph shows the fibres over the line, side by side and cut open.',
        '<b>Vertical</b> is a motion along the fibre. The point stays, and the frame turns. <b>Horizontal</b> is a motion from fibre to fibre, in which the frame is only carried along, by parallel transport. The orange frame moves in this way. The purple angle between the two frames is how far the green one has gone along the fibres.',
        'So the two words are about the bundle. They do not mean up and down in space, or any other direction there.'],
      tries: [{ label: 'Both at once', set: circle('darboux'), start: true }, { label: 'One after the other', set: circle('darboux', { 'frame.steps': 8 }), start: true }] },
      { title: 'Only one of them', body: ['A frame that is carried along moves only horizontally. The first axis of the Darboux frame stays on the tangent of the line. On a geodesic this is a horizontal motion too. On a triangle of geodesics, the frame moves horizontally along the sides and vertically at the corners.'],
        tries: [{ label: 'Only horizontal', set: circle('parallel'), start: true }, { label: 'Around a triangle', set: { ...circle('darboux'), 'path.kind': 'triangle', 'point.u': 0.8, 'point.v': 4.4, 'path.corners': [0.8, 0.2112, 0.8, 2.3056] }, start: true }, { label: 'Turning steadily', set: circle('turning', { 'frame.turn': 720 }), start: true }] },
      { title: 'Back in the first fibre', body: [
        'After one round, the point is back, and so the last fibre is the first one. But the orange frame is at another place in it: it has turned by 120°. This is the <b>holonomy</b>, and it equals the Gaussian curvature inside the line. A horizontal path over a closed line need not be closed.',
        'The Darboux frame does come back to itself. For this, it has to go 240° along the fibres, and 240° + 120° is a full turn. This is the theorem of Gauss and Bonnet.'],
        tries: [{ label: 'After one round', set: circle('darboux', { 'path.position': 1, 'point.u': U }) }, { label: 'Closer to the pole', set: circle('darboux', { 'point.u': 0.3 }), start: true }, { label: 'On the equator', set: circle('darboux', { 'point.u': 1.5708 }), start: true }, { label: 'See the numbers', run: (app) => app.sidebar.open('frames') }] },
      { title: 'Level is not horizontal', body: [
        'In the graph, a horizontal path is level, but only because the angles are measured from a frame that is carried along. They can also be measured from another frame, such as the one of the coordinates. This is one choice in every fibre, a <b>section</b>. Now the Darboux frame is level, and the horizontal lines are not. Their slope is minus the spin connection.',
        'What does not depend on the choice is which paths are horizontal. The connection alone says that.'],
        tries: [{ label: 'From the coordinates', set: circle('darboux', { 'frame.from': 'coordinate', 'path.position': 0.4 }) }, { label: 'From a carried frame', set: circle('darboux', { 'frame.from': 'parallel', 'path.position': 0.4 }) }] },
      { title: 'Turn them all', body: ['Drag the tip of <b>e</b><sub>1</sub>. This turns the frame by the same angle in every fibre. The whole path in the graph moves up or down, and horizontal lines stay horizontal.'],
        tries: [{ label: 'Turned by 60°', set: { 'frame.angle': 60 } }, { label: 'Back', set: { 'frame.angle': 0 } }, { label: 'On a torus', set: { ...circle('darboux', { 'frame.steps': 0, 'frame.copies': 12 }), 'system.surface': 'torus', 'path.kind': 'course', 'path.length': 8, 'point.u': 4, 'point.v': 5.3, 'point.angle': 26 }, start: true }] },
    ],
    references: ['nakahara', 'needham', 'kamien2002'],
  },
};
