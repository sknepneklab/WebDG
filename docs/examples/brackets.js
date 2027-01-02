const SIDE = 0.6, START = { sphere: [1.35, 4.85, 90], sheet: [-0.5, -0.5, 0], pseudosphere: [0.75, 1.3, -90], torus: [5, -0.3, 0] }, SPEED = { sphere: 0.6, sheet: 0.3, pseudosphere: 0.45, torus: 0.3 };      // slow enough to follow the four moves
const go = (moves, surface = 'sphere', more = {}) => ({
  'system.surface': surface, 'path.kind': 'bracket', 'path.moves': moves, 'path.side': SIDE, 'path.swing': 40, 'path.position': 0, 'path.speed': SPEED[surface], 'view.graph': 'left',
  'point.u': START[surface][0], 'point.v': START[surface][1], 'point.angle': START[surface][2], ...more,
});
export default {
  id: 'brackets', label: 'Small loops and Lie brackets',
  scene: {
    system: { surface: 'sphere' }, shape: { R: 1 }, point: { u: START.sphere[0], v: START.sphere[1], angle: 90, basis: false, normal: false, plane: false }, path: { kind: 'bracket', moves: 'h1h2', side: SIDE, swing: 40, position: 0, speed: SPEED.sphere },
    frame: { show: true }, view: { graph: 'left', size: 0.9 },
  },
  guide: {
    intro: 'A frame on a surface can make three moves: along its first axis, along its second axis, and a turn on the spot. Make one move, then another, undo the first, and undo the second. Is the frame back? What is missing is the <b>Lie bracket</b> of the two moves.',
    sections: [
      { title: 'Along, along, and back', body: [
        'The move <i>H</i><sub>1</sub> carries the frame along its own axis <b>e</b><sub>1</sub>, on a geodesic and without turning it. <i>H</i><sub>2</sub> does the same along <b>e</b><sub>2</sub>, and <i>V</i> turns the frame on the spot. The loop here is <i>H</i><sub>1</sub>, <i>H</i><sub>2</sub>, −<i>H</i><sub>1</sub>, −<i>H</i><sub>2</sub>.',
        'The frame comes back close to its start, but it has turned by 18.4°, although none of the four moves turns it. For moves of a small length <i>t</i>, the turn is <i>Kt</i>², the curvature times the area. The shift is much smaller, of the order <i>t</i>³. So the bracket is a turn: [<i>H</i><sub>1</sub>, <i>H</i><sub>2</sub>] = <i>KV</i>.'],
      tries: [{ label: 'Go around', set: go('h1h2'), start: true }, { label: 'What is left over', set: go('h1h2', 'sphere', { 'path.position': 1 }) }] },
      { title: 'Turn, along, and back', body: [
        'Now the moves are <i>V</i>, <i>H</i><sub>1</sub>, −<i>V</i>, −<i>H</i><sub>1</sub>: turn, go forward, turn back, and go backward. The frame ends beside its start, shifted along <b>e</b><sub>2</sub>. This is how a car gets into a narrow parking space. It cannot move sideways, but a loop of the moves that it can make brings it there.',
        'For small moves, only the shift to the side remains: [<i>V</i>, <i>H</i><sub>1</sub>] = <i>H</i><sub>2</sub>. In the same way, [<i>V</i>, <i>H</i><sub>2</sub>] = −<i>H</i><sub>1</sub>. Both hold on every surface.'],
      tries: [{ label: 'Turn, and along <b>e</b><sub>1</sub>', set: go('vh1'), start: true }, { label: 'Turn, and along <b>e</b><sub>2</sub>', set: go('vh2'), start: true }] },
      { title: 'Smaller and smaller', body: ['The graph shows what is left over, divided by the sizes of the two moves. As the loop shrinks, the three lines go to the numbers in the bracket: to 0, 0 and <i>K</i> for the first loop, and to 0, 1 and 0 for the second one.'],
        tries: [{ label: 'Shrink the first loop', set: go('h1h2', 'sphere', { 'path.position': 1 }), glide: { 'path.side': [0.75, 0.05] } }, { label: 'Shrink the second loop', set: go('vh1', 'sphere', { 'path.position': 1 }), glide: { 'path.side': [0.75, 0.05], 'path.swing': [45, 3] } }] },
      { title: 'Three Lie algebras', body: [
        'If the Gaussian curvature is the same everywhere, then the three moves and their brackets make up a <b>Lie algebra</b>, and <i>K</i> is one of its structure constants. Its sign decides which one it is.',
        'For <i>K</i> > 0 it is so(3), the algebra of the turns of a sphere. For <i>K</i> = 0 it is se(2), the shifts and turns of a plane. There, the first loop closes, because shifts commute. For <i>K</i> < 0 it is sl(2, ℝ), which belongs to the hyperbolic plane. On the pseudosphere, the frame comes back turned the other way.'],
      tries: [{ label: 'Sphere, <i>K</i> = 1', set: go('h1h2'), start: true }, { label: 'Bent sheet, <i>K</i> = 0', set: go('h1h2', 'sheet'), start: true, look: 'slanted' }, { label: 'Pseudosphere, <i>K</i> = −1', set: { ...go('h1h2', 'pseudosphere'), 'shape.R': 1 }, start: true, look: 'slanted' }] },
      { title: 'Where the curvature changes', body: ['On a torus, [<i>H</i><sub>1</sub>, <i>H</i><sub>2</sub>] = <i>KV</i> is still true at every point, but <i>K</i> is now a function and no longer a number. So the three moves do not make up a Lie algebra, and the frames are not a group. On the outside the frame comes back turned to the left, and on the inside to the right.'],
        tries: [{ label: 'Outside of a torus', set: go('h1h2', 'torus'), start: true, look: 'slanted' }, { label: 'Inside', set: go('h1h2', 'torus', { 'point.u': 1.3, 'point.v': 2.85, 'point.angle': 180, 'path.side': 0.4, 'path.speed': 0.2 }), start: true, look: 'slanted' }] },
    ],
    references: ['stillwell', 'hall', 'nakahara'],
  },
};
