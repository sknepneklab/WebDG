// All examples, in the order of the list at the top of the page. The first one is shown at the start.
//
//   id, label   its name in the address of the page, and in the list
//   scene       the settings that differ from the defaults; see js/scene.js
//   look        where to look from; see js/view/camera.js
//   guide       { intro, sections: [{ title, body, tries, list }], references }
//               tries: buttons, { label, set: { 'group.key': value }, look, run(app), start, glide, seconds };
//               start: move along the line; glide: { 'group.key': [from, to] }, settings that then change by themselves

import first from './first.js';
import curvature from './curvature.js';
import zweibein from './zweibein.js';
import geodesics from './geodesics.js';
import transport from './transport.js';
import foucault from './foucault.js';
import triangles from './triangles.js';
import moving from './moving.js';
import bundle from './bundle.js';
import brackets from './brackets.js';
import rotations from './rotations.js';
import gaussmap from './gaussmap.js';
import bending from './bending.js';
import circles from './circles.js';
import cone from './cone.js';
import directions from './directions.js';
import moebius from './moebius.js';
import own from './own.js';
import helix from './helix.js';
import bishop from './bishop.js';
import knots from './knots.js';
import natural from './natural.js';

export const EXAMPLES = [first, curvature, zweibein, geodesics, transport, foucault, triangles, moving, bundle, brackets, rotations, gaussmap, bending, circles, cone, directions, moebius, own, helix, bishop, knots, natural];
