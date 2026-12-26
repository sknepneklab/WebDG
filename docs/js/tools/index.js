// The tools, in the order of the toolbar. To add one, write an object like those below and list it here.
//
// A tool is an object with
//   id, icon, label, key         how it appears in the toolbar, and its key on the keyboard
//   help                         what to do with it, shown while it is in use
//   grabs                        true if it takes hold of points and arrows in the picture
//   needs                        'surface' if it has no use for a curve
//   moves                        optional; what dragging does: 'turn' or 'move'. Without it, dragging turns the picture
//   click(p)                     the pointer went down and up in one place
//   start(p), drag(p), end(p)    optional; start returns true if the tool takes the drag, otherwise the picture moves
//   cancel()                     optional; gives up a drag
//   leave()                      optional; another tool is taken
//   paint(ink, viewer)           optional; draws on the picture
// p has the place on screen (sx, sy) and the keys shift, ctrl, alt, meta.

/** Take hold of whatever can be dragged. Next to it, dragging turns the picture. */
const look = (app) => ({
  id: 'look', icon: 'look', label: 'Drag points and arrows, or turn the picture', key: 'v', grabs: true,
  start(p) {
    const handle = app.viewer.handleAt(p.sx, p.sy, p.touch ? 24 : 13);
    if (!handle) return false;
    app.setRunning(false);
    app.hold(handle);
    return true;
  },
  drag: (p) => app.drag(p),
  end: () => app.letGo(),
  cancel: () => app.held && app.letGo(),
  click(p) {
    if (app.model.curve) {
      const { s } = app.viewer.look(p.sx, p.sy);
      if (s !== null) app.goTo(s / app.model.length);
    }
  },
});

/** A tool that puts something at the place under the pointer, also while dragging */
const put = (id, icon, label, key, help, begin, move) => (app) => {
  const go = (p, close) => {
    const { q } = app.viewer.look(p.sx, p.sy, close);
    if (q) move(app, q);
    return !!q;
  };
  return {
    id, icon, label, key, help, needs: 'surface',
    start(p) {
      if (!app.viewer.look(p.sx, p.sy).q) return false;
      app.setRunning(false);
      begin(app, app.viewer.look(p.sx, p.sy).q);
      return go(p, false);
    },
    drag: (p) => go(p, true),
    click(p) {
      const { q } = app.viewer.look(p.sx, p.sy);
      if (!q) return;
      begin(app, q);
      go(p, false);
      app.trace();
      app.sidebar.renderPanel();
    },
    end() {
      app.trace();
      app.sidebar.renderPanel();
    },
  };
};

const place = put('place', 'point', 'Move the point', 'm', 'Click or drag on the surface. The point follows, and everything that belongs to it.', () => {}, (app, q) => app.movePoint('point', q));

const connect = put('connect', 'connect', 'Shortest line to the pointer', 's', 'Click or drag on the surface. The line is the shortest geodesic from the point to the pointer.', (app, q) => {
  app.scene.path.kind = 'shortest';
  app.scene.path.target = [...q];
  app.scene.path.position = 1;
}, (app, q) => app.movePoint('target', q));

/** Press at the first point and pull in the direction of the geodesic. */
const aim = (app) => {
  let from = null;
  const begin = (p) => {
    const { q } = app.viewer.look(p.sx, p.sy);
    if (!q) return false;
    app.setRunning(false);
    if (app.scene.path.kind !== 'geodesic') app.scene.path.kind = 'geodesic';
    app.scene.path.position = 1;
    app.movePoint('point', q);
    return true;
  };
  return {
    id: 'aim', icon: 'aim', label: 'Shoot a geodesic', key: 'g', help: 'Press at a point of the surface and drag in the direction in which the geodesic should start.', needs: 'surface',
    start(p) {
      from = begin(p) ? p : null;
      return !!from;
    },
    drag(p) {
      if (!from || Math.hypot(p.sx - from.sx, p.sy - from.sy) < 6) return;
      if (!app.held) app.hold({ id: 'direction', r: app.model.base.r });
      app.drag(p);
    },
    end() {
      app.letGo();
      app.sidebar.renderPanel();
    },
    click: () => app.sidebar.renderPanel(),
    cancel() {
      from = null;
      if (app.held) app.letGo();
    },
  };
};

/** Draw a line with the mouse. It is closed if it ends near its beginning. */
const draw = (app) => {
  let points = null, last = null;
  const add = (p) => {
    const { q } = app.viewer.look(p.sx, p.sy);
    if (!q || (last && Math.hypot(p.sx - last.sx, p.sy - last.sy) < 7)) return;
    points.push({ q, sx: p.sx, sy: p.sy });
    last = p;
  };
  return {
    id: 'draw', icon: 'pencil', label: 'Draw a line', key: 'd', help: 'Draw on the surface. A line that ends near its beginning is closed.', needs: 'surface',
    start(p) {
      points = [];
      last = null;
      add(p);
      if (!points.length) return false;
      app.setRunning(false);
      return true;
    },
    drag: add,
    end() {
      const list = points;
      points = null;
      if (list.length < 4) return;
      const [a, b] = [list[0], list.at(-1)], long = list.reduce((sum, p, k) => (k ? sum + Math.hypot(p.sx - list[k - 1].sx, p.sy - list[k - 1].sy) : 0), 0);
      const every = Math.max(1, Math.ceil(list.length / 120)), some = list.filter((_, k) => k % every === 0 || k === list.length - 1);
      Object.assign(app.scene.path, { kind: 'drawn', closed: Math.hypot(a.sx - b.sx, a.sy - b.sy) < Math.max(18, 0.12 * long), drawn: some.flatMap((p) => p.q.map((x) => +x.toFixed(5))), position: 1 });
      [app.scene.point.u, app.scene.point.v] = a.q;
      app.trace();
      app.sidebar.renderPanel();
    },
    cancel() { points = null; },
    paint(ink, viewer) {
      if (!points?.length) return;
      ink.strokeStyle = viewer.theme.ember(1);
      ink.lineWidth = 3;
      ink.lineCap = ink.lineJoin = 'round';
      ink.beginPath();
      for (const p of points) ink.lineTo(p.sx, p.sy);
      ink.stroke();
    },
  };
};

/** Three clicks make a triangle of geodesics. */
const corners = (app) => {
  let list = [];
  return {
    id: 'triangle', icon: 'triangle', label: 'Triangle of geodesics', key: 't', help: 'Click three points of the surface. They are joined by the shortest lines.', needs: 'surface',
    click(p) {
      const { q } = app.viewer.look(p.sx, p.sy);
      if (!q) return;
      list.push(q.map((x) => +x.toFixed(5)));
      if (list.length < 3) return;
      const [a, b, c] = list;
      list = [];
      app.setRunning(false);
      [app.scene.point.u, app.scene.point.v] = a;
      Object.assign(app.scene.path, { kind: 'triangle', corners: [...b, ...c], position: 1 });
      app.trace();
      app.sidebar.renderPanel();
    },
    leave() { list = []; },
    paint(ink, viewer) {
      ink.fillStyle = viewer.theme.ember(1);
      for (const q of list) {
        const [x, y] = viewer.camera.toScreen(...viewer.model.surface.place(...q));
        ink.beginPath();
        ink.arc(x, y, 5, 0, 7);
        ink.fill();
      }
    },
  };
};

const drags = (id, icon, label, key, moves, help) => () => ({ id, icon, label, key, moves, help });

const all = [
  look, place, null, aim, connect, corners, draw, null,
  drags('turn', 'turn', 'Turn the picture', 'r', 'turn', 'Drag to turn the picture. Shift moves it instead, and the right button zooms.'),
  drags('move', 'move', 'Move the picture', 'p', 'move', 'Drag to move the picture. The right button zooms.'),
];
export const makeTools = (app) => all.map((make) => make && make(app));
