// Small pictures that are not graphs: the line rolled out in the plane, directions on the unit sphere, and the bundle of frames.

import { cross, dot, nearest, scale, turn } from '../math/vec.js';
import { Plot } from './graph.js';

const { PI, abs, ceil, cos, floor, hypot, max, min, sin } = Math;

class Sketch extends Plot {
  constructor(label, wait) {
    super(label);
    this.wait = wait;
    this.element.classList.add('sketch');
  }

  point() { /* there is nothing to read off */ }
  nudge() {}

  set(content) {
    this.content = content;
    this.draw();
  }

  draw() {
    const ink = this.begin();
    if (!ink) return;
    if (this.content) this.sketch(ink, this.content);
    else this.empty(ink, this.wait);
  }

  stroke(ink, points, colour, width, dash = []) {
    if (points.length < 2) return;
    ink.strokeStyle = colour;
    ink.lineWidth = width;
    ink.setLineDash(dash);
    ink.beginPath();
    points.forEach(([x, y], i) => ink[i ? 'lineTo' : 'moveTo'](x, y));
    ink.stroke();
    ink.setLineDash([]);
  }

  dot(ink, [x, y], radius, colour) {
    ink.fillStyle = this.colour.surface;
    ink.beginPath();
    ink.arc(x, y, radius + 1.5, 0, 7);
    ink.fill();
    ink.fillStyle = colour;
    ink.beginPath();
    ink.arc(x, y, radius, 0, 7);
    ink.fill();
  }

  arrow(ink, [x, y], [dx, dy], colour, width = 2) {
    const l = hypot(dx, dy), head = min(7, 0.4 * l), ux = dx / l, uy = dy / l;
    this.stroke(ink, [[x, y], [x + dx - 0.7 * head * ux, y + dy - 0.7 * head * uy]], colour, width);
    ink.fillStyle = colour;
    ink.beginPath();
    ink.moveTo(x + dx, y + dy);
    ink.lineTo(x + dx - head * ux - 0.5 * head * uy, y + dy - head * uy + 0.5 * head * ux);
    ink.lineTo(x + dx - head * ux + 0.5 * head * uy, y + dy - head * uy - 0.5 * head * ux);
    ink.fill();
  }
}

/** content: { points: [[x, y], ...], passed: number of points behind the present place, here: [x, y], arrows: [[x, y], ...], angle of the arrows } */
export class FlatSketch extends Sketch {
  sketch(ink, { points, passed, here, arrows, angle }) {
    const all = [...points, here], room = angle === null ? 16 : 34, x0 = min(...all.map((p) => p[0])), x1 = max(...all.map((p) => p[0])), y0 = min(...all.map((p) => p[1])), y1 = max(...all.map((p) => p[1]));
    const size = min((this.width - 2 * room) / max(1e-9, x1 - x0), (this.height - 2 * room) / max(1e-9, y1 - y0)), at = ([x, y]) => [this.width / 2 + size * (x - (x0 + x1) / 2), this.height / 2 - size * (y - (y0 + y1) / 2)];
    this.stroke(ink, points.map(at), this.colour.past, 1.5);
    this.stroke(ink, [...points.slice(0, passed), here].map(at), this.colour.text, 2.5);
    if (angle !== null) for (const p of [...arrows, here]) this.arrow(ink, at(p), [26 * cos(angle), -26 * sin(angle)], this.colour.tones[1], 2);
    this.dot(ink, at(points[0]), 3.5, this.colour.text);
    this.dot(ink, at(here), 4, this.colour.tones[1]);
  }
}

/** The fibres over a line, side by side. All places are [length along the line, angle in the fibre in degrees].
 *  content: { length, here, way: of the frame, trail: the part of it that is over, carried: the way of the first frame if it is only
 *  carried along, passed: the length up to here, horizontal and vertical: arrows as [from, to], or null, back: where the first frame is in the last fibre, or null } */
export class BundleSketch extends Sketch {
  sketch(ink, { length, here, way, trail, carried, passed, horizontal, vertical, back }) {
    const again = (angle) => (back === null ? [] : [nearest(back, angle, 360)]), end = [carried.at(-1)[1], way.at(-1)[1]], rings = [...new Set(end.flatMap(again).map((a) => +a.toFixed(3)))];
    const all = [...way, ...trail, ...carried].map((p) => p[1]).concat(rings), low = min(...all), high = max(...all), room = max(12, 0.09 * (high - low), (100 - high + low) / 2), y0 = low - room, y1 = high + room;
    const left = 42, right = this.width - 14, top = 8, bottom = this.height - 44, line = this.height - 27, X = (s) => left + (s / length) * (right - left), Y = (a) => bottom - ((a - y0) / (y1 - y0)) * (bottom - top), at = ([s, a]) => [X(s), Y(a)];
    const { colour } = this, [, orange, green, purple] = colour.tones, faint = (alpha, action) => { ink.globalAlpha = alpha;  action();  ink.globalAlpha = 1; };
    for (let k = 0; k <= 12; k++) this.stroke(ink, [[X((k / 12) * length), top], [X((k / 12) * length), bottom]], colour.axis, 1);
    this.stroke(ink, [[X(passed), top], [X(passed), bottom]], colour.text, 1.25);
    const step = [15, 30, 45, 90, 180, 360, 720, 1440, 3600].find((x) => (y1 - y0) / x < 6.5) ?? 7200;
    ink.fillStyle = colour.text;
    ink.textAlign = 'right';
    ink.textBaseline = 'middle';
    for (let a = ceil(y0 / step) * step; a <= y1; a += step) {
      ink.fillText(`${a}°`.replace('-', '−'), left - 7, Y(a));
      this.stroke(ink, [[left - 4, Y(a)], [left, Y(a)]], colour.axis, 1);
    }
    ink.save();
    ink.beginPath();
    ink.rect(left, top, right - left, bottom - top);
    ink.clip();
    const base = carried[0][1], bend = carried.map((p) => p[1] - base), apart = max(15, step / 2);       // all horizontal lines are copies of one, moved along the fibres
    for (let k = floor((y0 - base - max(...bend)) / apart); k <= ceil((y1 - base - min(...bend)) / apart); k++) if (k) faint(0.3, () => this.stroke(ink, carried.map(([s, a]) => at([s, a + k * apart])), orange, 1));
    faint(0.65, () => this.stroke(ink, carried.map(at), orange, 1.5));
    this.stroke(ink, carried.filter((p) => p[0] <= passed).map(at), orange, 2.5);
    faint(0.55, () => this.stroke(ink, way.map(at), green, 1.5));
    this.stroke(ink, trail.map(at), green, 2.75);
    ink.restore();
    for (const a of rings) {
      ink.strokeStyle = colour.text;
      ink.lineWidth = 1.75;
      ink.beginPath();
      ink.arc(X(length), Y(a), 5, 0, 7);
      ink.stroke();
    }
    // the line itself, below its fibres
    const [x, y] = at(here);
    this.stroke(ink, [[X(0), line], [X(length), line]], colour.past, 1.5);
    this.stroke(ink, [[X(0), line], [X(passed), line]], colour.text, 3);
    this.stroke(ink, [[x, y], [x, line]], colour.text, 1, [2, 3]);
    this.dot(ink, [X(passed), line], 4, colour.text);
    ink.fillStyle = colour.faint;
    ink.textAlign = 'center';
    ink.textBaseline = 'top';
    ink.fillText('the line on the surface', (left + right) / 2, line + 9);
    // the two parts of the motion
    const names = [], arrow = ([from, to], tone, name) => {
      const a = at(from), b = at(to), way = [b[0] - a[0], b[1] - a[1]], long = hypot(...way);
      if (long < 6) return;
      this.arrow(ink, a, way, tone, 2.75);
      if (long > 10) names.push([name, a, b]);
    };
    if (horizontal && vertical) {                              // both arrows, shorter if they would leave the picture
      const tip = vertical[1][1] - here[1], part = min(1, (tip > 0 ? y1 - here[1] : here[1] - y0) / max(1e-9, abs(tip))), short = ([s, a]) => [here[0] + part * (s - here[0]), here[1] + part * (a - here[1])];
      [horizontal, vertical] = [horizontal.map(short), vertical.map(short)];
      this.stroke(ink, [at(here), at(vertical[1])], green, 1.5, [4, 3]);
    }
    if (horizontal) arrow(horizontal, orange, 'horizontal');
    if (vertical) arrow(vertical, purple, 'vertical');
    this.dot(ink, [x, y], 4.5, green);
    ink.font = `600 11px ${this.font}`;
    ink.textBaseline = 'middle';
    const up = vertical && vertical[1][1] < vertical[0][1] ? -1 : 1;
    for (const [name, a, b] of names) {
      const beside = b[0] + 9 + ink.measureText(name).width < this.width;
      ink.textAlign = name === 'horizontal' ? (a[0] < right - 70 ? 'left' : 'right') : beside ? 'left' : 'right';
      if (name === 'horizontal') this.note(ink, name, ink.textAlign === 'left' ? a[0] + 4 : right, min(bottom - 7, max(top + 7, up > 0 ? max(a[1], b[1]) + 12 : min(a[1], b[1]) - 12)), colour.text);
      else this.note(ink, name, b[0] + (beside ? 7 : -7), (a[1] + b[1]) / 2, colour.text);
    }
  }
}

/** content: { trail: unit vectors, passed, here: unit vector, camera, name } */
export class SphereSketch extends Sketch {
  sketch(ink, { trail, passed, here, camera, name }) {
    const R = min(this.width, this.height) / 2 - 16, a = camera.axes, middle = [this.width / 2, this.height / 2];
    const see = (v) => [middle[0] + R * (a[0] * v[0] + a[1] * v[1] + a[2] * v[2]), middle[1] - R * (a[3] * v[0] + a[4] * v[1] + a[5] * v[2]), a[6] * v[0] + a[7] * v[1] + a[8] * v[2]];
    const line = (list, colour, width, faint = 0.3) => {      // the far side is faint
      let part = [], front = null;
      const done = () => {
        ink.globalAlpha = front ? 1 : faint;
        this.stroke(ink, part, colour, width);
        ink.globalAlpha = 1;
      };
      for (const v of list) {
        const p = see(v);
        if (front !== null && p[2] >= 0 !== front) {
          part.push(p);
          done();
          part = [];
        }
        front = p[2] >= 0;
        part.push(p);
      }
      if (part.length) done();
    };
    ink.fillStyle = this.colour.grid;
    ink.beginPath();
    ink.arc(...middle, R, 0, 7);
    ink.fill();
    const circle = (n, height) => { const x = turn(cross(n, Math.abs(n[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]), n, 0), l = hypot(...x), r = Math.sqrt(1 - height * height);  return Array.from({ length: 73 }, (_, k) => turn(scale(x, r / l), n, (k * PI) / 36).map((c, i) => c + height * n[i])); };
    for (const height of [-0.7, 0, 0.7]) line(circle([0, 0, 1], height), this.colour.axis, 0.75, 0.4);
    for (const k of [0, 1, 2]) line(circle([cos((k * PI) / 3), sin((k * PI) / 3), 0], 0), this.colour.axis, 0.75, 0.4);
    this.stroke(ink, circle([a[6], a[7], a[8]], 0).map(see), this.colour.axis, 1);
    line(trail, this.colour.past, 1.5);
    line([...trail.slice(0, passed), here], this.colour.text, 2.5, 0.35);
    const tip = see(here);
    ink.globalAlpha = dot(here, a.slice(6)) >= 0 ? 1 : 0.4;
    this.stroke(ink, [middle, tip], this.colour.tones[1], 2);
    this.dot(ink, tip, 4, this.colour.tones[1]);
    ink.font = `bold 15px ${getComputedStyle(this.element).getPropertyValue('--font-display')}`;
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    const far = hypot(tip[0] - middle[0], tip[1] - middle[1]), [ux, uy] = far > 8 ? [(tip[0] - middle[0]) / far, (tip[1] - middle[1]) / far] : [0.7, -0.7];
    this.note(ink, name, tip[0] + 13 * ux, tip[1] + 13 * uy, this.colour.text);
    ink.globalAlpha = 1;
  }
}
