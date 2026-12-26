export default {
  id: 'bending', label: 'Bending without stretching',
  scene: { system: { surface: 'helicoid' }, shape: { A: 90 }, point: { basis: false, plane: false }, path: { kind: 'circle', radius: 0.7, position: 1, rings: true }, transport: { vector: true, angle: 90, copies: 16 }, view: { colour: 'gauss' } },
  guide: {
    intro: 'This soap film, a catenoid, can be bent into a spiral staircase, a helicoid, without stretching it anywhere. Move the slider for <i>A</i> on the second tab.',
    sections: [
      { title: 'What stays, and what does not', body: [
        'Lengths and angles on the surface stay, so geodesics, circles and the holonomy stay as well. The colour of every point stays, too: the <b>Gaussian curvature</b> does not change when a surface is bent. This is the <b>Theorema Egregium</b> of Gauss. A being that lives in the surface can measure <i>K</i>, but it cannot find out how the surface lies in space.'],
      tries: [{ label: 'Bend it', run: (app) => glide(app, 'A', app.scene.shape.A > 45 ? 0 : 90) }, { label: 'Catenoid', set: { 'shape.A': 90 } }, { label: 'Halfway', set: { 'shape.A': 45 } }, { label: 'Helicoid', set: { 'shape.A': 0 } }] },
      { title: 'A sheet of paper', body: ['It can be rolled up, but keeps <i>K</i> = 0. Its geodesics are the straight lines of the paper, and an arrow comes back from every loop as it was. The mean curvature does change: colour the sheet by it and bend.'],
        tries: [{ label: 'Sheet', set: { 'system.surface': 'sheet', 'path.kind': 'geodesic', 'path.length': 3.2, 'path.position': 1, 'path.fan': 8, 'path.spread': 60, 'view.colour': 'mean', 'transport.vector': false }, look: 'slanted' }, { label: 'Bend it', run: (app) => app.scene.system.surface === 'sheet' && glide(app, 'c', app.scene.shape.c > 0.7 ? 0.001 : 1.4) }, { label: 'Back to the film', set: { 'system.surface': 'helicoid', 'path.kind': 'circle', 'path.radius': 0.7, 'path.fan': 0, 'view.colour': 'gauss', 'transport.vector': true }, look: 'slanted' }] },
      { title: 'Why no map is right', body: ['A sphere has <i>K</i> = 1/<i>R</i>² and the plane has <i>K</i> = 0. So no part of a sphere can be laid flat without stretching it, and every map of the Earth has wrong lengths somewhere.'] },
    ],
    references: ['docarmo', 'needham', 'deserno2015'],
  },
};

/** Move a parameter to a value in small steps, and stop if anything else is changed. */
function glide(app, key, to) {
  const { scene } = app, from = scene.shape[key], start = performance.now();
  let value = from;
  const step = (now) => {
    if (app.scene !== scene || app.scene.shape[key] !== value) return;
    const f = Math.min(1, Math.max(0, (now - start) / 3000));
    value = +(from + (to - from) * f * f * (3 - 2 * f)).toFixed(4);
    app.change('shape', key, value);
    if (f < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
