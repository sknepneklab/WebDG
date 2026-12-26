// Collects arrows, tubes, planes and lines as lists of numbers for WebGL.

import { add, along, beside, cross, mix, norm, scale, sub, unit } from '../math/vec.js';

const { PI, cos, max, min, sin } = Math;

/** Triangles with a normal and a colour at every corner */
export class Solid {
  constructor() {
    this.positions = [];
    this.normals = [];
    this.colours = [];
    this.triangles = [];
  }

  get data() {
    return { positions: new Float32Array(this.positions), normals: new Float32Array(this.normals), colours: new Uint32Array(this.colours), triangles: new Uint32Array(this.triangles) };
  }

  corner(r, n, colour) {
    this.positions.push(r[0], r[1], r[2]);
    this.normals.push(n[0], n[1], n[2]);
    return this.colours.push(colour) - 1;
  }

  /** Rings around an axis: [distance along it, radius, slope of the normal along the axis] each */
  #turned(from, axis, rings, colour, sides) {
    const x = beside(axis), y = cross(axis, x), first = [];
    for (const [d, r, slope] of rings) {
      first.push(this.colours.length);
      for (let k = 0; k < sides; k++) {
        const a = (2 * PI * k) / sides, out = mix(x, cos(a), y, sin(a));
        this.corner(along(along(from, axis, d), out, r), unit(along(out, axis, slope)), colour);
      }
    }
    for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < sides; k++) {
      const a = first[i] + k, b = first[i] + ((k + 1) % sides), c = first[i + 1] + k, d = first[i + 1] + ((k + 1) % sides);
      this.triangles.push(a, b, d, a, d, c);
    }
  }

  arrow(from, vector, thickness, colour, sides = 14) {
    const length = norm(vector);
    if (!(length > 1e-9)) return;
    const axis = scale(vector, 1 / length), w = min(thickness, 0.14 * length), head = min(7 * w, 0.55 * length), neck = length - head, wide = 2.5 * w;
    this.#turned(from, axis, [[0, 0, -1e3], [0, w, -1e3], [0, w, 0], [neck, w, 0], [neck, w, -1e3], [neck, wide, -1e3], [neck, wide, wide / head], [length, 0, wide / head]], colour, sides);
  }

  /** A line without a head, for directions that have no sign */
  bar(middle, vector, thickness, colour) {
    const length = norm(vector), axis = scale(vector, 1 / (length || 1)), from = along(middle, axis, -length);
    this.#turned(from, axis, [[0, 0, -1e3], [0, thickness, -1e3], [0, thickness, 0], [2 * length, thickness, 0], [2 * length, thickness, 1e3], [2 * length, 0, 1e3]], colour, 12);
  }

  /** A tube around points with two directions perpendicular to the line at each. colours: one per point */
  tube(points, sideways, radius, colours, sides = 14) {
    const first = this.colours.length;
    points.forEach((r, i) => {
      const [x, y] = sideways[i];
      for (let k = 0; k < sides; k++) {
        const a = (2 * PI * k) / sides, out = mix(x, cos(a), y, sin(a));
        this.corner(along(r, out, radius), out, colours[i]);
      }
    });
    for (let i = 0; i + 1 < points.length; i++) for (let k = 0; k < sides; k++) {
      const a = first + i * sides + k, b = first + i * sides + ((k + 1) % sides);
      this.triangles.push(a, b, b + sides, a, b + sides, a + sides);
    }
  }

  /** A flat piece r + x a + y b with x and y between −1 and 1 */
  sheet(r, a, b, colour) {
    const n = unit(cross(a, b)), k = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([x, y]) => this.corner(add(r, mix(a, x, b, y)), n, colour));
    this.triangles.push(k[0], k[1], k[2], k[0], k[2], k[3]);
  }

  /** The band between two lines with the same number of points */
  band(one, other, colour) {
    const first = this.colours.length;
    one.forEach((r, i) => {
      const forward = sub(one[min(i + 1, one.length - 1)], one[max(i - 1, 0)]), n = unit(cross(forward, sub(other[i], r)));
      this.corner(r, n, colour);
      this.corner(other[i], n, colour);
    });
    for (let i = 0; i + 1 < one.length; i++) {
      const a = first + 2 * i;
      this.triangles.push(a, a + 1, a + 3, a, a + 3, a + 2);
    }
  }

  /** A surface patch given by a function of x and y between −1 and 1 that returns [place, normal] */
  patch(f, colour, n = 24) {
    const first = this.colours.length;
    for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) this.corner(...f((2 * i) / n - 1, (2 * j) / n - 1), colour);
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
      const a = first + i * (n + 1) + j;
      this.triangles.push(a, a + n + 1, a + n + 2, a, a + n + 2, a + 1);
    }
  }
}

/** Lines with a width in pixels, sorted by width */
export class Strokes {
  constructor() { this.groups = new Map(); }

  /** points: list of places; hidden: is it shown faintly behind the surface? */
  add(points, colour, width, { hidden = true, closed = false } = {}) {
    const key = `${width}:${hidden}`;
    if (!this.groups.has(key)) this.groups.set(key, { width, hidden, a: [], b: [], colour: [] });
    const g = this.groups.get(key), n = points.length;
    for (let i = 0; i + 1 < n + (closed ? 1 : 0); i++) {
      g.a.push(...points[i]);
      g.b.push(...points[(i + 1) % n]);
      g.colour.push(colour);
    }
  }

  get data() {
    return [...this.groups.values()].map(({ width, hidden, a, b, colour }) => ({ width, hidden, a: new Float32Array(a), b: new Float32Array(b), colour: new Uint32Array(colour), n: colour.length }));
  }
}

/** Points on a circle around middle, from the direction x towards the direction y. angle: how much of it */
export const arc = (middle, radius, x, y, angle = 2 * PI, n = 72) => Array.from({ length: n + 1 }, (_, k) => add(middle, mix(x, radius * cos((k / n) * angle), y, radius * sin((k / n) * angle))));
