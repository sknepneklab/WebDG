// Turning numbers into colours. Mostly copied from WebShell.

const hex = (s) => [1, 3, 5].map((i) => parseInt(s.slice(i, i + 2), 16));
export const pack = (r, g, b, a = 255) => ((a << 24) | (b << 16) | (g << 8) | r) >>> 0;
export const unpack = (c) => `rgb(${c & 255}, ${(c >> 8) & 255}, ${(c >> 16) & 255})`;
/** The same colour with another opacity, from 0 to 1 */
export const fade = (c, a) => ((c & 0xffffff) | (Math.round(255 * a) << 24)) >>> 0;

const RAMPS = {
  viridis: ['#440154', '#482878', '#3e4a89', '#31688e', '#26828e', '#1f9e89', '#35b779', '#6dcd59', '#b4de2c', '#fde725'],
  blues: ['#e3effa', '#b6d5f8', '#84b9f3', '#519ced', '#257de0', '#1b64be', '#0f4a96', '#0b2f63'],
  diverging: ['#2166ac', '#4393c3', '#92c5de', '#d1e5f0', '#f7f7f2', '#fddbc7', '#f4a582', '#d6604d', '#b2182b'],
};
const DARK = {
  blues: ['#1b2a40', '#1d4370', '#1f5ea3', '#2f7dcc', '#5597dd', '#86b8ec', '#bcd9f7', '#e8f3fd'],
  diverging: ['#7db8ea', '#5a93c8', '#47709a', '#3f5270', '#3a3f4a', '#6b4a4c', '#9c5550', '#cf6558', '#f2806e'],
};

function table(stops) {
  const rgb = stops.map(hex), out = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    const u = (i / 255) * (rgb.length - 1), k = Math.min(rgb.length - 2, Math.floor(u)), f = u - k;
    out[i] = pack(...rgb[k].map((v, c) => Math.round(v + f * (rgb[k + 1][c] - v))));
  }
  return out;
}
const tables = new Map();
function ramp(name, dark) {
  const key = `${name}:${dark}`;
  if (!tables.has(key)) tables.set(key, table((dark && DARK[name]) || RAMPS[name]));
  return tables.get(key);
}

// zero: the scale starts at 0. centre: the value in the middle of a scale with two hues. fixed: the ends never change.
export const QUANTITIES = {
  gauss: { label: 'Gaussian curvature', symbol: 'K', centre: 0 },
  mean: { label: 'Mean curvature', symbol: 'H', centre: 0 },
  largest: { label: 'Larger principal curvature', symbol: 'k₁', centre: 0 },
  smallest: { label: 'Smaller principal curvature', symbol: 'k₂', centre: 0 },
  index: { label: 'Shape index', symbol: 'S', centre: 0, fixed: 1, words: ['cup', 'saddle', 'cap'] },
  area: { label: 'Area per du dv', symbol: '√g', zero: true },
  kappa: { label: 'Curvature', symbol: 'κ', zero: true },
  tau: { label: 'Torsion', symbol: 'τ', centre: 0 },
};

/** A colour scale that adapts to the data, or stays put while it is held. */
export class ColourScale {
  constructor() {
    this.reset();
    this.held = false;
  }

  reset() {
    this.low = this.high = NaN;
    this.quantity = null;
  }

  /** Find the range that covers all but the most extreme few values. least: the scale covers at least this much. */
  adapt(values, quantity, map, dark, least) {
    if (quantity !== this.quantity) this.reset();          // the old range means nothing for another quantity
    this.quantity = quantity;
    this.table = ramp(quantity.centre !== undefined ? 'diverging' : map, dark);
    if (this.held && Number.isFinite(this.low)) return;
    if (quantity.fixed) {
      [this.low, this.high] = [-quantity.fixed, quantity.fixed];
      return;
    }
    const sorted = (quantity.centre !== undefined ? Float32Array.from(values, Math.abs) : Float32Array.from(values)).filter(Number.isFinite).sort();
    if (!sorted.length) return;
    this.high = Math.max(least, sorted[Math.round(0.985 * (sorted.length - 1))]);
    this.low = quantity.centre !== undefined ? -this.high : 0;
  }

  colour(value) {
    if (!Number.isFinite(value)) return pack(150, 150, 150);
    return this.table[Math.max(0, Math.min(255, Math.round((255 * (value - this.low)) / (this.high - this.low)))) || 0];
  }
}
