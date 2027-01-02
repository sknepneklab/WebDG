// The picture: two canvases on top of each other, and the pointer.
//
// WebGL draws everything that has a place in space. A 2D canvas above it holds the names of the arrows and whatever the
// current tool wants to show. Much of this is copied from WebShell.

import { apply } from '../math/rotation.js';
import { dot, distance, sub, unit } from '../math/vec.js';
import { Camera, VIEWS } from './camera.js';
import { ColourScale, QUANTITIES, fade, pack } from './colour.js';
import { Painter } from './gl.js';
import { Picture, fieldLines, netLines } from './picture.js';
import { Solid } from './shapes.js';

const TOOLBAR = 46;                 // pixels at the right that the tools cover
const TURN = 2 * Math.PI;
const FAINT = 0.2;                  // how strongly things behind the surface are drawn

export class Viewer {
  constructor(stage, app) {
    this.stage = stage;
    this.app = app;
    this.base = stage.querySelector('#surfaceCanvas');
    this.over = stage.querySelector('#overlayCanvas');
    this.ink = this.over.getContext('2d');
    this.painter = new Painter(this.base);
    this.camera = new Camera();
    this.scale = new ColourScale();
    this.pointer = null;
    this.picture = null;
    this.staleSkin = this.stalePicture = true;
    this.painter.onrestore = () => this.repaint();
    this.readTheme();
    new ResizeObserver(() => this.#resize()).observe(stage);
    this.#listen();
  }

  // ------------------------------------------------------------ appearance

  readTheme() {
    const probe = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    const css = getComputedStyle(document.documentElement);
    const read = (name) => {
      probe.fillStyle = '#000';
      probe.fillStyle = css.getPropertyValue(name).trim();
      probe.fillRect(0, 0, 1, 1);
      return [...probe.getImageData(0, 0, 1, 1).data].slice(0, 3);
    };
    const { background } = this.app.scene.view, text = (rgb, a = 1) => `rgba(${rgb.join(', ')}, ${a})`;
    let [paper, ink] = ['--paper', '--fg-1'].map(read);
    const [ember, skin, basis, carried, frame, principal] = ['--ember', '--surface-tint', '--chart-1', '--chart-2', '--chart-3', '--chart-4'].map(read);
    if (background !== 'paper') [paper, ink] = background === 'white' ? [[255, 255, 255], [26, 31, 46]] : [[0, 0, 0], [238, 238, 232]];
    this.dark = paper[0] + paper[1] + paper[2] < 380;
    const mix = (a, b, f) => a.map((v, k) => Math.round(v + f * (b[k] - v))), pale = (c) => pack(...mix(c, paper, 0.38));
    this.theme = {
      paperParts: paper.map((v) => v / 255), skin: pack(...skin), net: pack(...mix(skin, ink, this.dark ? 0.34 : 0.32)), over: pack(...mix(paper, ink, this.dark ? 0.18 : 0.6)), rim: pack(...mix(skin, ink, 0.8)),
      basis: pack(...basis), basisPale: pale(basis), frame: pack(...frame), framePale: pale(frame), carried: pack(...carried), carriedPale: pale(carried), principal: pack(...principal), principalPale: pale(principal),
      normal: pack(...ink), line: pack(...ink), lineRest: pack(...mix(ink, skin, 0.4)), lineFaint: pack(...mix(ink, skin, 0.55)), space: pack(...mix(ink, paper, 0.5)), plane: pack(...mix(basis, ink, 0.25)), point: pack(...ink), moving: pack(...ember),
      ink: (a) => text(ink, a), ember: (a) => text(ember, a), paper: (a) => text(paper, a),
    };
    this.themeFor = background;
    this.repaint();
  }

  /** Everything has to be made again: the shape has changed, or its colours. */
  repaint() {
    this.staleSkin = true;
    this.refresh();
  }

  /** Arrows and lines have to be made again. */
  refresh() {
    this.stalePicture = true;
    this.invalidate();
  }

  #setSize() {
    for (const canvas of [this.base, this.over]) {
      canvas.width = Math.max(1, Math.round(this.camera.width * this.ratio));
      canvas.height = Math.max(1, Math.round(this.camera.height * this.ratio));
    }
  }

  #resize() {
    const { width, height } = this.stage.getBoundingClientRect(), zoom = this.camera.scale / this.camera.fitted;
    this.ratio = Math.min(3, window.devicePixelRatio || 1);
    this.camera.resize(width, height);
    this.#setSize();
    if (this.ready && (this.camera.following || !(zoom > 0))) this.fit();
    this.#draw();                                  // at once: changing the size has emptied the canvases
  }

  get model() { return this.app.model; }
  get ready() { return !!(this.model?.surface || this.model?.curve); }

  /** Some points that say how much room everything takes */
  get outline() {
    const { model } = this, out = [];
    if (model.curve) model.curve.samples.forEach((p, k) => { if (k % 12 === 0) out.push(...p.r); });
    else {
      const { positions: p } = model.mesh;
      for (let i = 0; i < p.length; i += 39) out.push(p[i], p[i + 1], p[i + 2]);
    }
    return out;
  }

  fit() {
    if (!this.ready) return;
    const { camera, outline } = this, fit = (covered) => { camera.fit(outline, 0.13, covered, this.model.middle); return camera.scale; };
    const beside = { right: TOOLBAR }, above = { right: TOOLBAR, bottom: 0 }, card = this.card?.getBoundingClientRect();
    if (card?.width > 0) {                            // a card lies on the picture: next to it or above it, wherever there is more room
      const stage = this.over.getBoundingClientRect(), atRight = stage.right - card.right < 60;
      beside.right = atRight ? stage.right - card.left : 0.9 * stage.width;
      above.bottom = stage.bottom - card.top;
    }
    if (fit(above) < fit(beside)) fit(beside);
    else fit(above);
    this.invalidate();
    this.app.emit('view');
  }

  /** Look from a certain side: 'top', 'front', 'side', 'slanted' or 'high'. */
  lookFrom(name) {
    this.camera.axes = [...VIEWS[name]];
    this.fit();
  }

  /** Look at the present place along its normal, or along the tangent of a curve, from a little aside. */
  lookAt() {
    const { here } = this.model, back = here.n ?? here.B ?? here.P, help = Math.abs(back[2]) < 0.95 ? [0, 0, 1] : [0, 1, 0];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const tilted = unit(back.map((x, k) => x + 0.55 * help[k])), side = unit(cross(help, tilted));
    this.camera.axes = [...side, ...cross(tilted, side), ...tilted];
    this.fit();
  }

  /** Tell which card covers a part of the picture. */
  cover(card) {
    this.card = card;
    if (this.camera.following) this.fit();
  }

  invalidate() {
    if (this.waiting) return;
    this.waiting = true;
    requestAnimationFrame((now) => {
      this.waiting = false;
      this.app.tick(now);                                      // moves the place on the line while it runs
      if (this.app.scene.view.spin && this.ready) {
        this.camera.spin(-0.35 * Math.min(0.1, (now - (this.spunAt ?? now)) / 1000));
        this.spunAt = now;
      } else this.spunAt = undefined;
      this.#draw();
      if (this.spunAt !== undefined || this.app.running) this.invalidate();
      this.app.emit('drawn');
    });
  }

  // ------------------------------------------------------- colours and parts

  /** Colours and triangles of the surface or the tube */
  #prepareSkin() {
    const { model, theme, painter, scale } = this, { scene } = this.app, { view } = scene;
    if (this.themeFor !== view.background) this.readTheme();
    this.staleSkin = false;
    const quantity = QUANTITIES[view.colour], colours = (values, least) => {
      if (!quantity || !values) {
        scale.reset();
        return new Uint32Array(model.curve ? model.curve.samples.length : model.mesh.positions.length / 3).fill(theme.skin);
      }
      scale.adapt(values, quantity, view.map, this.dark, least);
      return Uint32Array.from(values, (v) => scale.colour(v));
    };
    if (model.curve) {
      const { samples } = model.curve, tube = new Solid(), values = { kappa: () => samples.map((p) => p.kappa), tau: () => samples.map((p) => p.tau) }[view.colour]?.(), colour = colours(values, 0.02 / model.size), every = 2;
      const some = samples.filter((_, k) => k % every === 0);
      tube.tube(some.map((p) => p.r), some.map((p) => [p.P, [p.T[1] * p.P[2] - p.T[2] * p.P[1], p.T[2] * p.P[0] - p.T[0] * p.P[2], p.T[0] * p.P[1] - p.T[1] * p.P[0]]]), 0.018 * model.size * scene.curve.thickness, some.map((_, k) => colour[every * k]));
      painter.setMesh('skin', tube.data);
      this.net = [];
      return;
    }
    const { mesh } = model;
    if (view.colour === 'index' && !mesh.values.index) mesh.values.index = mesh.values.largest.map((a, k) => { const b = mesh.values.smallest[k];  return a - b < 1e-6 * (Math.abs(a) + 1 / model.size) ? Math.abs(a) * model.size < 1e-4 ? NaN : Math.sign(a) : (2 / Math.PI) * Math.atan((a + b) / (a - b)); });
    painter.setMesh('skin', { ...mesh, colours: colours(mesh.values[view.colour], 0.02 / model.size ** (view.colour === 'gauss' ? 2 : 1)) });
    this.net = [...netLines(model, scene, quantity ? fade(theme.over, 0.85) : theme.net, theme.rim).data, ...fieldLines(model, scene, theme).data];
  }

  #preparePicture() {
    this.stalePicture = false;
    const { painter } = this, picture = (this.picture = new Picture(this.model, this.app.scene, this.theme));
    painter.setMesh('solid', picture.solid.data);
    painter.setMesh('glass', picture.glass.data);
    this.strokes = picture.lines.data;
    const n = picture.balls.length;
    this.balls = { ball: new Float32Array(picture.balls.flatMap((b) => [...b.r, b.radius])), colour: new Uint32Array(picture.balls.map((b) => b.colour)), n };
  }

  // --------------------------------------------------------------- drawing

  #draw() {
    const { ink, camera, painter } = this;
    if (!this.ratio) return;
    ink.setTransform(this.ratio, 0, 0, this.ratio, 0, 0);
    ink.clearRect(0, 0, camera.width, camera.height);
    if (!this.ready) {
      painter.begin({ camera, paper: this.theme.paperParts, fog: [0, 1], reach: 1 });
      return;
    }
    const { view } = this.app.scene, { model } = this, { size } = model;
    if (this.staleSkin) this.#prepareSkin();
    if (this.stalePicture) this.#preparePicture();
    const aside = distance(camera.target, model.middle), solid = this.solid, width = (w) => w * this.ratio;
    painter.begin({ camera, paper: this.theme.paperParts, fog: [0.85 * view.fog, size], reach: 3.2 * size + aside });
    painter.drawBalls(this.balls);
    painter.drawMesh('solid');
    for (const g of this.#turnedNet()) painter.drawLines(g, { width: width(g.width), lift: 0.003 * size });
    for (const g of this.strokes) painter.drawLines(g, { width: width(g.width), lift: 0.006 * size });
    painter.drawMesh('skin', { opacity: model.curve ? 1 : view.surface, sides: true });
    painter.drawMesh('glass', { glass: true });
    if (view.hidden && solid) {
      for (const g of this.strokes) if (g.hidden) painter.drawLines(g, { width: width(g.width), lift: 0.006 * size, behind: FAINT });
      painter.drawMesh('solid', { behind: FAINT });
    }
    this.#drawAxes();
    if (view.labels) this.#drawWords();
    this.#drawHandle();
    this.app.paint(ink, this);
    this.app.emit('coloured');
  }

  /** The lines on a sphere that turns go with it. */
  #turnedNet() {
    const { model, net } = this;
    if (!model.turning || !this.app.scene.rotation.globe) return net;
    const axes = [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => apply(model.state.g, v)), turned = (list) => {
      const out = new Float32Array(list.length);
      for (let k = 0; k < list.length; k += 3) for (let i = 0; i < 3; i++) out[k + i] = list[k] * axes[0][i] + list[k + 1] * axes[1][i] + list[k + 2] * axes[2][i];
      return out;
    };
    return net.map((g) => ({ ...g, a: turned(g.a), b: turned(g.b) }));
  }

  font(size, style = '') { return `${style} ${size}px ${getComputedStyle(document.documentElement).getPropertyValue(style ? '--font-display' : '--font-sans')}`; }

  /** Small arrows for the three directions, in a corner of the picture */
  #drawAxes() {
    const { ink, camera } = this, a = camera.axes, x = 44, y = camera.height - 44, long = 26;
    ink.save();
    ink.font = this.font(11).replace(' ', '600 ');
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    ink.lineCap = 'round';
    ink.lineWidth = 1.8;
    [0, 1, 2].map((k) => ({ name: 'xyz'[k], dx: a[k], dy: -a[3 + k], near: a[6 + k] })).sort((p, q) => p.near - q.near).forEach(({ name, dx, dy, near }) => {
      ink.strokeStyle = ink.fillStyle = this.theme.ink(0.6 + 0.4 * near);
      ink.beginPath();
      ink.moveTo(x, y);
      ink.lineTo(x + long * dx, y + long * dy);
      ink.stroke();
      ink.fillText(name, x + (long + 9) * dx, y + (long + 9) * dy);
    });
    ink.restore();
  }

  /** Names of the arrows: a letter, with an index below or above it. Where two would lie on each other, the later one moves away. */
  #drawWords() {
    const { ink, theme, camera } = this, placed = [];
    ink.save();
    ink.textBaseline = 'middle';
    ink.lineJoin = 'round';
    ink.lineWidth = 4;
    for (const { r, name: [letter, below = '', above = ''], upright, slanted } of this.picture.words) {
      const [x, y0, , s] = camera.toScreen(...r);
      if (!(s > 0)) continue;
      let y = y0;
      for (let round = 0; round < 3; round++) for (const p of placed) if (Math.abs(p.x - x) < 22 && Math.abs(p.y - y) < 16) y = p.y + (y0 >= p.y ? 16 : -16);
      placed.push({ x, y });
      ink.globalAlpha = this.isHidden(r) ? 0.45 : 1;
      const big = upright ? this.font(14).replace(' ', '600 ') : this.font(18, slanted || 'kκ'.includes(letter) ? 'italic' : 'bold'), small = this.font(12, 'italic');
      ink.font = big;
      ink.textAlign = 'left';
      const w = ink.measureText(letter).width, at = x - w / 2;
      const put = (text, font, dx, dy) => {
        ink.font = font;
        ink.strokeStyle = theme.paper(0.85);
        ink.fillStyle = theme.ink(1);
        ink.strokeText(text, at + dx, y + dy);
        ink.fillText(text, at + dx, y + dy);
      };
      if (below) put(below, small, w + 0.5, 6);
      if (above) put(above, above === '∥' ? this.font(13) : small, w + 1, -7);
      put(letter, big, 0, 0);
    }
    ink.restore();
  }

  /** A ring around what can be dragged */
  #drawHandle() {
    const id = this.app.held?.id ?? this.hovered, handle = this.picture.handles.find((h) => h.id === id), { ink } = this;
    if (!handle) return;
    const [x, y, , s] = this.camera.toScreen(...handle.r);
    if (!(s > 0)) return;
    ink.strokeStyle = this.theme.ember(1);
    ink.lineWidth = 2.2;
    ink.beginPath();
    ink.arc(x, y, 11, 0, TURN);
    ink.stroke();
  }

  /** Can the surface not be looked through? */
  get solid() { return !this.model.curve && this.app.scene.view.surface >= 0.99; }

  /** Does the surface lie between the eye and a point? */
  isHidden(r) {
    if (!this.solid) return false;
    const { eye } = this.camera, d = unit(sub(r, eye)), hit = this.#cast(eye, d);
    return !!hit && hit.far < distance(r, eye) - 0.03 * this.model.size;
  }

  // --------------------------------------------------------------- pointer

  /** The first triangle on the way of a ray (Möller and Trumbore): { far, q }, or null */
  #cast(from, d) {
    const { positions: p, triangles: t, coordinates: c } = this.model.mesh;
    let far = Infinity, face = -1, a1 = 0, a2 = 0;
    for (let f = 0; f < t.length; f += 3) {
      const a = 3 * t[f], b = 3 * t[f + 1], e = 3 * t[f + 2];
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[e] - p[a], vy = p[e + 1] - p[a + 1], vz = p[e + 2] - p[a + 2];
      const px = d[1] * vz - d[2] * vy, py = d[2] * vx - d[0] * vz, pz = d[0] * vy - d[1] * vx, det = ux * px + uy * py + uz * pz;
      if (Math.abs(det) < 1e-14) continue;
      const sx = from[0] - p[a], sy = from[1] - p[a + 1], sz = from[2] - p[a + 2], u = (sx * px + sy * py + sz * pz) / det;
      if (u < 0 || u > 1) continue;
      const qx = sy * uz - sz * uy, qy = sz * ux - sx * uz, qz = sx * uy - sy * ux, v = (d[0] * qx + d[1] * qy + d[2] * qz) / det;
      if (v < 0 || u + v > 1) continue;
      const at = (vx * qx + vy * qy + vz * qz) / det;
      if (at > 0 && at < far) {
        far = at;
        face = f;
        a1 = u;
        a2 = v;
      }
    }
    if (face < 0) return null;
    return { far, q: [0, 1].map((k) => (1 - a1 - a2) * c[2 * t[face] + k] + a1 * c[2 * t[face + 1] + k] + a2 * c[2 * t[face + 2] + k]) };
  }

  /** What is under a point on the screen: { sx, sy, q }, with the coordinates on the surface, or s, the length along a curve.
   *  close: take the nearest place that can be seen if there is nothing under the pointer */
  look(sx, sy, close = false) {
    const out = { sx, sy, q: null, s: null }, { model } = this;
    if (!this.ready) return out;
    if (model.curve) {
      let best = close ? Infinity : 24 ** 2;
      for (const p of model.curve.samples) {
        const [x, y, z, s] = this.camera.toScreen(...p.r), far = (sx - x) ** 2 + (sy - y) ** 2 - (3 * z) / model.size;        // the nearer one where the curve crosses itself
        if (s > 0 && far < best) {
          best = far;
          out.s = p.s;
        }
      }
      return out;
    }
    const [from, d] = this.camera.ray(sx, sy), hit = this.#cast(from, d);
    if (hit) out.q = model.surface.nearest(from.map((x, k) => x + hit.far * d[k]), hit.q);
    else if (close) {
      const { positions: p, coordinates: c } = model.mesh;
      let best = Infinity;
      for (let i = 0; i < p.length / 3; i++) {
        const [x, y, z, s] = this.camera.toScreen(p[3 * i], p[3 * i + 1], p[3 * i + 2]), far = (sx - x) ** 2 + (sy - y) ** 2 - (20 * z) / model.size;
        if (s > 0 && far < best) {
          best = far;
          out.q = [c[2 * i], c[2 * i + 1]];
        }
      }
    }
    return out;
  }

  /** Where the pointer meets the plane through r with the normal n */
  onPlane(sx, sy, r, n) {
    const [from, d] = this.camera.ray(sx, sy), slope = dot(d, n);
    if (Math.abs(slope) < 0.03) return null;                 // seen from the side
    const way = dot(sub(r, from), n) / slope;
    return way > 0 ? from.map((x, k) => x + way * d[k]) : null;
  }

  /** The direction from the origin to the place under the pointer on a sphere with the radius R. near: take the side on which this point is */
  onSphere(sx, sy, R, near) {
    const [from, d] = this.camera.ray(sx, sy), middle = from.map((x, k) => x - dot(from, d) * d[k]), rest = R * R - dot(middle, middle);
    if (rest <= 0) return unit(middle);                      // beside the sphere: its rim
    return [-1, 1].map((side) => middle.map((x, k) => x + side * Math.sqrt(rest) * d[k])).sort((a, b) => distance(a, near) - distance(b, near)).map(unit)[0];
  }

  /** The nearest thing that can be dragged, within a few pixels */
  handleAt(sx, sy, within = 13) {
    let best = within, found = null;
    for (const handle of this.picture?.handles ?? []) {
      const [x, y, , s] = this.camera.toScreen(...handle.r), far = Math.hypot(sx - x, sy - y);
      if (s > 0 && far < best && !(this.isHidden(handle.r) && this.isHidden(handle.from))) {       // a tip that dips below the surface can still be taken
        best = far;
        found = handle;
      }
    }
    return found;
  }

  /** Move by hand: 'turn', 'move' or 'zoom' */
  steer(how, dx, dy) {
    if (how === 'zoom') return this.zoom(Math.exp(-0.008 * dy));
    if (how === 'turn') this.camera.rotate(dx, dy);
    else this.camera.pan(dx, dy);
    this.app.emit('view');
    this.invalidate();
  }

  zoom(factor, sx = this.camera.width / 2, sy = this.camera.height / 2) {
    this.camera.zoomAt(sx, sy, factor);
    this.app.emit('view');
    this.invalidate();
  }

  #listen() {
    const canvas = this.over;
    const at = (event) => {
      const rect = canvas.getBoundingClientRect(), { shiftKey: shift, ctrlKey: ctrl, altKey: alt, metaKey: meta } = event;
      return { sx: event.clientX - rect.left, sy: event.clientY - rect.top, shift, ctrl, alt, meta, touch: event.pointerType === 'touch' };
    };
    const touches = new Map();
    let down = null;

    canvas.addEventListener('blur', () => canvas.classList.remove('by-pointer'));
    canvas.addEventListener('pointerdown', (event) => {
      canvas.classList.add('by-pointer');            // the frame that marks the focus is for the keyboard
      canvas.setPointerCapture(event.pointerId);
      if (document.activeElement !== canvas) document.activeElement?.blur();      // so that shortcuts do not end up in a control
      const p = at(event);
      if (event.pointerType === 'touch') touches.set(event.pointerId, p);
      if (touches.size === 2) {                    // two fingers: move and zoom
        if (down?.tool) this.app.tool.cancel?.();
        down = null;
        return;
      }
      // On a Mac, a click with Ctrl can come as one with the right button.
      const main = event.button === 0 || p.ctrl;
      down = { p, moved: false, main, tool: main && !p.shift && this.app.tool.start?.(p) === true, how: !main ? 'zoom' : p.shift ? 'move' : this.app.tool.moves ?? 'turn' };
      if (down.tool) this.invalidate();
    });

    canvas.addEventListener('pointermove', (event) => {
      const p = at(event);
      if (touches.has(event.pointerId) && touches.size === 2) {
        const [a, b] = [...touches.values()], other = a === touches.get(event.pointerId) ? b : a, last = touches.get(event.pointerId);
        const d0 = Math.hypot(last.sx - other.sx, last.sy - other.sy), d1 = Math.hypot(p.sx - other.sx, p.sy - other.sy);
        this.camera.pan((p.sx - last.sx) / 2, (p.sy - last.sy) / 2);
        touches.set(event.pointerId, p);
        this.zoom(d1 / Math.max(1, d0), (p.sx + other.sx) / 2, (p.sy + other.sy) / 2);
        return;
      }
      if (touches.has(event.pointerId)) touches.set(event.pointerId, p);
      this.pointer = p;
      if (down) {
        if (!down.moved && Math.hypot(p.sx - down.p.sx, p.sy - down.p.sy) < 3) return;
        const last = down.last ?? down.p;
        if (down.tool) this.app.tool.drag(p);
        else {
          this.steer(down.how, p.sx - last.sx, p.sy - last.sy);
          canvas.classList.add('is-dragging');
        }
        down.moved = true;
        down.last = p;
        this.invalidate();
      } else {
        const over = this.app.tool.grabs ? this.handleAt(p.sx, p.sy)?.id : undefined;
        if (over !== this.hovered) {
          this.hovered = over;
          canvas.classList.toggle('is-over', !!over);
          this.invalidate();
        }
      }
      this.app.emit('hover', down ? null : p);
      if (this.app.tool.paint) this.invalidate();
    });

    const up = (event) => {
      const p = at(event), was = down;
      touches.delete(event.pointerId);
      down = null;
      canvas.classList.remove('is-dragging');
      if (!was) return;
      if (event.type === 'pointercancel') this.app.tool.cancel?.();
      else if (was.tool && was.moved) this.app.tool.end(p);
      else if (!was.moved && was.main) {
        this.app.tool.cancel?.();
        this.app.tool.click?.(p);
      }
      if (event.pointerType === 'touch') {
        this.pointer = null;
        this.hovered = undefined;
      }
      this.invalidate();
    };
    canvas.addEventListener('pointerup', up);
    canvas.addEventListener('pointercancel', up);
    canvas.addEventListener('pointerleave', () => {
      this.pointer = null;
      this.hovered = undefined;
      this.app.emit('hover', null);
      this.invalidate();
    });
    canvas.addEventListener('wheel', (event) => {
      event.preventDefault();
      const rect = canvas.getBoundingClientRect(), lines = event.deltaMode === 1 ? 16 : 1;
      this.zoom(Math.exp(-event.deltaY * lines * (event.ctrlKey ? 0.01 : 0.0016)), event.clientX - rect.left, event.clientY - rect.top);
    }, { passive: false });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
    canvas.addEventListener('keydown', (event) => {
      const way = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[event.key];
      if (!way) return;
      event.preventDefault();
      this.steer(event.shiftKey ? 'move' : 'turn', 24 * way[0], 24 * way[1]);
    });
  }

  /** The picture as one canvas, for export. factor: how many times more pixels than on screen in each direction. */
  compose(factor = 1) {
    const { ratio, painter: { gl } } = this, most = Math.min(8192, gl.getParameter(gl.MAX_RENDERBUFFER_SIZE), ...gl.getParameter(gl.MAX_VIEWPORT_DIMS));
    this.ratio = Math.min(ratio * factor, most / Math.max(this.camera.width, this.camera.height));
    this.#setSize();
    this.#draw();
    const out = document.createElement('canvas');
    out.width = this.base.width;
    out.height = this.base.height;
    const ink = out.getContext('2d');
    ink.drawImage(this.base, 0, 0);
    ink.drawImage(this.over, 0, 0);
    const drawn = this.ratio;
    this.ratio = ratio;
    this.#setSize();
    this.#draw();
    return { picture: out, ratio: drawn };
  }
}

