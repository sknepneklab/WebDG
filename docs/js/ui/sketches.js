// Two small pictures that are not graphs: the line rolled out in the plane, and directions on the unit sphere.

import { cross, dot, scale, turn } from '../math/vec.js';
import { Plot } from './graph.js';

const { PI, cos, hypot, max, min, sin } = Math;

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
