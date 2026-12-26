const height = (formula, more = {}, half = '2') => ({ 'path.kind': 'geodesic', 'system.surface': 'height', 'system.height': formula, 'system.u_from': `-${half}`, 'system.u_to': half, 'system.v_from': `-${half}`, 'system.v_to': half, 'shape.a': 1, 'shape.b': 1, 'shape.c': 1, ...more });
export default {
  id: 'own', label: 'Your own surface',
  scene: { system: { surface: 'height', height: 'a*sin(x)*cos(b*y)', u_from: '-3', u_to: '3', v_from: '-3', v_to: '3' }, shape: { a: 0.7, b: 1, c: 1 }, point: { u: -2, v: -0.6, angle: 10 }, path: { kind: 'geodesic', length: 5, position: 0.5 }, transport: { vector: true, angle: 60, copies: 14 }, view: { colour: 'gauss' } }, look: 'high',
  guide: {
    intro: 'Type any formula for the height <i>z</i>, on the second tab. The page finds its derivatives by itself, and everything else works as before.',
    sections: [
      { title: 'Some to start with', tries: [
        { label: 'Waves', set: height('a*sin(x)*cos(b*y)', { 'shape.a': 0.7 }, '3') }, { label: 'Volcano', set: height('a*(x^2 + y^2)*exp(-(x^2 + y^2))', { 'shape.a': 2 }, '2.5') }, { label: 'Ripples', set: height('a*cos(3*sqrt(x^2 + y^2 + 0.1))/3', { 'shape.a': 0.6 }, '3') }, { label: 'Pass', set: height('a*(x^4 - 3*x^2)/4 + b*y^2/4') }] },
      { title: 'More than a height', body: ['With <i>x</i>, <i>y</i> and <i>z</i> as functions of <i>u</i> and <i>v</i>, a surface can also go around something, or cross itself. If its edges fit together, the page finds this out, and lines go on across them.'],
        tries: [
          { label: 'Shell of a snail', set: { 'path.kind': 'geodesic', 'system.surface': 'own', 'system.x': 'exp(a*u/10)*(1 + cos(v)/1.5)*cos(u)', 'system.y': 'exp(a*u/10)*(1 + cos(v)/1.5)*sin(u)', 'system.z': 'exp(a*u/10)*(b*2 + sin(v)/1.5)', 'system.u_from': '-12', 'system.u_to': '3', 'system.v_from': '0', 'system.v_to': '2*pi', 'point.u': 0, 'point.v': 0.5, 'point.angle': 40 }, look: 'slanted' },
          { label: 'Twisted band', set: { 'system.surface': 'own', 'system.x': 'u', 'system.y': 'v*cos(a*u)', 'system.z': 'v*sin(a*u)', 'system.u_from': '-3', 'system.u_to': '3', 'system.v_from': '-1', 'system.v_to': '1', 'shape.a': 1, 'point.u': -2.5, 'point.v': 0.5, 'path.kind': 'shortest', 'path.target': [2.5, -0.5] }, look: 'slanted' }] },
      { title: 'What is allowed', list: ['The names <code>u</code> and <code>v</code> (or <code>x</code> and <code>y</code> for a height), the parameters <code>a</code>, <code>b</code>, <code>c</code>, and the number <code>pi</code>.', 'The signs + − * / ^ and brackets. The sign * can be left out, as in <code>2x</code>.', 'sin, cos, tan, asin, acos, atan, sinh, cosh, tanh, exp, log, sqrt and abs.', 'The surface has to be smooth: all formulas need two derivatives.'] },
    ],
  },
};
