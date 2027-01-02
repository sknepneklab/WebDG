const turn = (kind, more = {}) => ({ 'system.surface': 'sphere', 'path.kind': 'rotation', 'path.position': 0, 'path.speed': 0.7, 'view.graph': 'ball', 'rotation.kind': kind, 'rotation.theta': 45, 'rotation.phi': 270, 'rotation.pull': 0, 'frame.copies': 0, 'point.u': 1.25, 'point.v': 5.3, ...more });
const two = (order, angle, more = {}) => turn('two', { 'rotation.theta': 90, 'rotation.phi': 0, 'rotation.theta2': 0, 'rotation.phi2': 0, 'rotation.angle': angle, 'rotation.angle2': angle, 'rotation.order': order, 'path.speed': angle < 45 ? 0.08 : 0.5, 'point.u': 0.35, 'point.v': 4.2, ...more });
export default {
  id: 'rotations', label: 'The group of rotations, SO(3)',
  scene: {
    system: { surface: 'sphere' }, shape: { R: 1 }, point: { u: 1.25, v: 5.3, angle: 90, basis: false, normal: false, plane: false }, path: { kind: 'rotation', position: 0, speed: 0.7 }, rotation: { kind: 'one', theta: 45, phi: 270, angle: 360 },
    frame: { show: true }, view: { graph: 'ball', size: 0.9 },
  },
  guide: {
    intro: 'All turns of a sphere make up a group, <b>SO(3)</b>. The sphere shows what a turn does. The ball beside it shows where this turn is in the group.',
    sections: [
      { title: 'An axis, and how fast', body: [
        'An element of the Lie algebra so(3) is a vector <b>ω</b>. Its direction is the axis, purple, and its length says how fast the sphere turns. It gives every point the velocity <b>ω</b> × <b>r</b>, the pale arrows. Following them stretches nothing on the sphere. Such a field of velocities is a <b>Killing field</b>.',
        'Run follows the field. Where the sphere is after one unit of time is the <b>exponential</b> of <b>ω</b>. This map leads from the algebra to the group. Drag the tip of the axis to choose another element.'],
      tries: [{ label: 'Half a turn', set: turn('one', { 'rotation.angle': 180 }), start: true }, { label: 'Another axis', set: turn('one', { 'rotation.theta': 75, 'rotation.phi': 325, 'rotation.angle': 180 }), start: true }] },
      { title: 'A frame is a turn', body: [
        'On the unit sphere, <b>e</b><sub>1</sub>, <b>e</b><sub>2</sub> and <b>n</b> are the columns of a rotation matrix. So every frame, at every point, comes from the first one by exactly one turn. The bundle of frames of the sphere is the group itself.',
        'With the point on the axis, the point stays and its frame turns within its fibre. These turns are a smaller group, SO(2). In the example on Lie brackets, the frame moves along its own axes, and here around axes in space. The first multiplies the matrix from the right, and the second from the left.'],
      tries: [{ label: 'Leave frames behind', set: turn('one', { 'rotation.angle': 360, 'frame.copies': 12 }), start: true }, { label: 'The point on the axis', set: turn('one', { 'rotation.angle': 360, 'point.u': Math.PI / 4, 'point.v': 1.5 * Math.PI }), start: true }] },
      { title: 'The order matters', body: [
        'Turn by 90° around <b>a</b> and then by 90° around <b>b</b>, or the other way round. Each time, this is a single turn by 120°, but the two have different axes. At the end, grey shows where the other order leads.',
        'For small turns the two orders nearly agree. Two turns by 10° end only 1.74° apart. This is 10° times 10°, in radians, and again a Lie bracket: the smaller the turns, the better it describes the difference.'],
      tries: [{ label: 'First <b>a</b>, then <b>b</b>', set: two('ab', 90), start: true }, { label: 'First <b>b</b>, then <b>a</b>', set: two('ba', 90), start: true }, { label: 'Two small turns', set: two('ab', 10, { 'point.u': 1.25, 'point.v': 5.3 }), start: true }] },
      { title: 'The group as a ball', body: [
        'A turn has an axis, and an angle of at most 180°. So it is a point in a ball: the axis is its direction, and the angle its distance from the middle. A turn by 180° around an axis is the same as one around the opposite axis. So <b>opposite points of the surface are one point</b>.',
        'A full turn goes from the middle to the surface, comes in again at the opposite point, and ends in the middle. This is a closed way in the group, but it cannot be pulled together to a point. If one end on the surface moves, the other one has to stay opposite.'],
      tries: [{ label: 'A full turn', set: turn('one', { 'rotation.angle': 360 }), start: true }, { label: 'At 180°', set: turn('one', { 'rotation.angle': 360, 'path.position': 0.5 }) }] },
      { title: 'Twice around', body: [
        'Two full turns go through the surface twice, and this way can be pulled together. Make both turns at the same time, and slowly turn the axis of the second one over. At first the axes are the same, and this is 720°. When they are at a right angle, the two places where the way goes through the surface meet and vanish, and then it lies inside the ball. At last the axes are opposite, and nothing moves at all. All the time, the way changes smoothly and stays closed.',
        'So there are two kinds of closed ways in SO(3). This is why there is a second group, <b>SU(2)</b>, with two elements for every turn. In it, a turn by 360° is −1, and only one by 720° is 1. The quaternion on the Line tab shows the sign. A spinor, such as the state of an electron, changes its sign in the same way.'],
      tries: [{ label: 'Two full turns', set: turn('loop', { 'path.speed': 1 }), start: true }, { label: 'Pull it together', set: turn('loop', { 'path.position': 1 }), glide: { 'rotation.pull': [0, 1] }, seconds: 7 }, { label: 'A part of the way', set: turn('loop', { 'rotation.pull': 0.4, 'path.speed': 1 }), start: true }, { label: 'See the numbers', run: (app) => app.sidebar.open('line') }] },
    ],
    references: ['stillwell', 'hall', 'nakahara'],
  },
};
