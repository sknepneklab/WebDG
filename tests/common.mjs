// Small helpers for the tests.

import { Surface } from '../docs/js/math/surface.js';
import { SURFACES } from '../docs/js/math/surfaces.js';

export const surfaceOf = (name, parameters = {}, flip = false) => {
  const { formulas, range, parameters: all } = SURFACES[name];
  return new Surface({ formulas, range, flip, parameters: { ...Object.fromEntries(Object.entries(all).map(([key, p]) => [key, p.value])), ...parameters } });
};

let failed = 0, passed = 0;
export function ok(condition, what) {
  if (condition) passed++;
  else {
    failed++;
    console.log(`  FAILED ${what}`);
  }
}
export const near = (a, b, within, what) => ok(Math.abs(a - b) <= within, `${what}: ${a} instead of ${b}`);
export const refused = (action) => { try { action(); } catch (error) { return error.message; } return ''; };

/** groups: { name: function }. Runs those named on the command line, or all. */
export async function runGroups(groups) {
  const wanted = process.argv.slice(2);
  for (const [name, run] of Object.entries(groups)) {
    if (wanted.length && !wanted.includes(name)) continue;
    const before = failed, start = performance.now();
    try { await run(); } catch (error) { ok(false, `${name}: ${error.stack || error}`); }
    console.log(`${failed === before ? 'ok     ' : 'FAILED '} ${name} (${Math.round(performance.now() - start)} ms)`);
  }
  console.log(`${passed} checks passed, ${failed} failed`);
  process.exitCode = failed ? 1 : 0;
}
