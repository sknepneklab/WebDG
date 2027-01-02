// What the colours mean, on the picture and in an exported one.

import { isCurve, isGiven, isSplit } from '../scene.js';
import { QUANTITIES, unpack } from '../view/colour.js';
import { $, format, h } from './dom.js';

/** The arrows that are shown: [[colour, name], ...] */
function arrows({ scene, viewer: { theme }, model }) {
  const { point: p, frame, transport: t, curve: c } = scene, list = [];
  if (isCurve(scene)) {
    if (c.frenet || c.ribbon === 'frenet') list.push([theme.basis, 'Frenet–Serret frame']);
    if (c.parallel || c.ribbon === 'parallel') list.push([theme.frame, 'parallel frame']);
    if (c.circle) list.push([theme.carried, 'circle of curvature']);
    if (c.axis) list.push([theme.principal, 'axis of rotation']);
    return list;
  }
  if (p.basis) list.push([theme.basis, 'basis of the coordinates']);
  if (p.reciprocal) list.push([theme.basisPale, 'reciprocal basis']);
  if (model.turning) {
    if (frame.show) list.push([theme.frame, 'frame, turned with the sphere'], [theme.framePale, 'frame at the start']);
    list.push([theme.principal, 'axis of rotation']);
    if (scene.rotation.field) list.push([theme.principalPale, 'velocity of the points']);
    if (model.other) list.push([theme.space, 'end in the other order']);
  } else if (model.line?.legs) list.push([theme.frame, 'moving frame'], [theme.framePale, 'frame at the start'], [theme.carried, 'shift that is left over'], [theme.principal, scene.path.moves === 'h1h2' ? 'turn that is left over' : 'turns']);
  else if (frame.show && !isGiven(scene)) list.push([theme.frame, { parallel: 'parallel frame', darboux: 'Darboux frame', coordinate: 'frame from the coordinates', turning: 'turning frame', principal: 'principal frame', frenet: 'Frenet–Serret frame' }[frame.kind]]);
  if (isSplit(scene) && model.lift) list.push([theme.carried, 'horizontal: only carried'], [theme.principal, 'vertical: turned']);
  else if (frame.show && frame.axis && model.length > 0 && !isGiven(scene)) list.push([theme.principal, 'axis of rotation']);
  if (t.vector) list.push([theme.carried, 'vector carried along']);
  if (t.vector && t.space) list.push([theme.space, 'parallel in space']);
  if (t.rolled && model.length > 0) list.push([theme.carried, 'line rolled out']);
  if (p.paraboloid) list.push([theme.carried, 'paraboloid']);
  if (p.principal) list.push([theme.principal, 'principal directions']);
  if (p.circles !== 'none') list.push([theme.principal, 'circles of curvature']);
  return list;
}

/** The scale in use, or null */
const scaleOf = ({ viewer: { scale }, scene: { view } }) => (scale.quantity && scale.quantity === QUANTITIES[view.colour] && Number.isFinite(scale.low) ? scale : null);
const gradient = (colours) => `linear-gradient(to right, ${Array.from({ length: 17 }, (_, i) => unpack(colours[Math.min(255, i * 16)])).join(', ')})`;
const ends = ({ low, high, quantity }) => quantity.words ?? (quantity.centre !== undefined ? [low, quantity.centre, high] : [low, high]).map((v) => format(v));

export function updateLegends(app) {
  const scale = scaleOf(app), marks = arrows(app);
  $('legends').replaceChildren(...[
    scale && h('div', { class: 'legend' }, h('div', { class: 'legend__title' }, scale.quantity.label, h('span', {}, ` ${scale.quantity.symbol}`)),
      h('div', { class: 'legend__bar', style: `background:${gradient(scale.table)}` }), h('div', { class: 'legend__labels' }, ...ends(scale).map((text) => h('span', {}, text)))),
    marks.length && h('div', { class: 'legend legend__marks' }, ...marks.map(([colour, name]) => h('span', {}, h('i', { style: `background:${unpack(colour)}` }), name))),
  ].filter(Boolean));
}

/** Draw the legends and a line of text with the main settings into an exported picture. */
export function drawLegends(ink, app, canvas, ratio) {
  const css = getComputedStyle(document.documentElement), font = css.getPropertyValue('--font-sans').trim(), { theme } = app.viewer, scale = scaleOf(app), marks = arrows(app);
  ink.save();
  ink.scale(ratio, ratio);
  const width = canvas.width / ratio, height = canvas.height / ratio;
  const box = (x, top, w, tall) => {
    ink.fillStyle = theme.paper(0.88);
    ink.beginPath();
    ink.roundRect(x, top, w, tall, 6);
    ink.fill();
    ink.fillStyle = theme.ink(1);
  };
  ink.textBaseline = 'top';
  let top = 12;
  if (scale) {
    box(12, top, 200, 52);
    ink.font = `600 12px ${font}`;
    ink.textAlign = 'left';
    ink.fillText(`${scale.quantity.label} ${scale.quantity.symbol}`, 22, top + 7);
    for (let i = 0; i < 180; i++) {
      ink.fillStyle = unpack(scale.colour(scale.low + ((i + 0.5) / 180) * (scale.high - scale.low)));
      ink.fillRect(22 + i, top + 24, 1.5, 9);
    }
    ink.fillStyle = theme.ink(1);
    ink.font = `11px ${font}`;
    ends(scale).forEach((mark, i, all) => {
      ink.textAlign = i === 0 ? 'left' : i === all.length - 1 ? 'right' : 'center';
      ink.fillText(mark, 22 + (180 * i) / (all.length - 1), top + 37);
    });
    top += 60;
  }
  if (marks.length) {
    box(12, top, 200, 12 + 16 * marks.length);
    ink.font = `11px ${font}`;
    ink.textAlign = 'left';
    marks.forEach(([colour, name], i) => {
      ink.fillStyle = unpack(colour);
      ink.fillRect(22, top + 12 + 16 * i, 16, 3);
      ink.fillStyle = theme.ink(1);
      ink.fillText(name, 45, top + 8 + 16 * i);
    });
  }
  const line = app.describe();
  ink.font = `11px ${font}`;
  ink.textAlign = 'left';
  const w = ink.measureText(line).width;
  box(width - w - 28, height - 32, w + 16, 22);
  ink.fillText(line, width - w - 20, height - 26);
  ink.restore();
}
