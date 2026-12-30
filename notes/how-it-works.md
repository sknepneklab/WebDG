# How it works

## From a formula to a surface

A surface is three formulas *x*, *y*, *z* of *u* and *v*, and a range for each coordinate. `math/formula.js` reads them, differentiates them exactly, and makes one JavaScript function for the position and its first and second derivatives. Only known names and functions can get into this function, so a formula cannot run any other code.

Metric, normal, second fundamental form, curvatures and Christoffel symbols follow from these derivatives at each point. The mesh is only for the picture.

**Signs.** The second form is *b*<sub>ij</sub> = −**n** · **r**<sub>ij</sub>. A sphere with its normal outwards has positive mean curvature. The Gaussian curvature does not depend on the choice.

**Edges.** When a surface is made, the page looks at how its edges fit together. A line goes on across an edge that is closed, also if the surface is turned over there, as in a Möbius strip. Poles are smooth points. The tip of a cone is not.

## Lines

- **Geodesics** and the other lines are integrated with the method of Runge and Kutta (fourth order). The direction is kept as a vector in space, so nothing special happens at a pole.
- **The shortest line** between two points starts from 90 geodesics in all directions. The ones that pass close to the target are improved with Newton's method, and the shortest is kept. Where the curvature is strongly negative, geodesics run apart too fast for this. Then a chain of points is pulled tight first.
- **Circles** are the ends of geodesics of the same length.

## Parallel transport

From one point to the next, a vector takes part in the smallest rotation that takes one normal to the other. It never turns around the normal. In the limit of small steps, this is the parallel transport of Levi-Civita. A small correction makes the error go down with the fourth power of the step.

For a closed line, the angle between the vector at the start and at the end is the **holonomy**. Independently of this, the Gaussian curvature inside is integrated, with the theorem of Green, as a line integral in the coordinates. The tip of a cone counts with the angle that is missing there. The page shows both numbers, and they should agree.

## Frames

Between neighbouring points of a line, the rotation of a frame gives its rate of turning, in its own axes. For the frame of Darboux these are the geodesic curvature (around **n**), the normal curvature (around **e**<sub>2</sub>), and minus the geodesic torsion (around **e**<sub>1</sub>).

## The bundle of frames

All zweibeins at one point differ by an angle only, so they make up a circle, the fibre over this point. The motion of a zweibein along a line is a path in the bundle of all fibres. **Vertical** is the part of its velocity along the fibre, a rotation at a fixed point. **Horizontal** is the part that goes from fibre to fibre by parallel transport. These words do not mean directions in space.

`math/bundle.js` describes the path with one angle in each fibre, measured from the first tangent of the line, carried along. For a horizontal motion this angle is constant. Its derivative with respect to the length is the connection form *ω* = **e**<sub>2</sub> · D**e**<sub>1</sub>/d*s*. For the frame of Darboux, *ω* is the geodesic curvature, and for the frame from the coordinates it is the spin connection.

At a corner of the line, the frame of Darboux turns on the spot. This is a vertical motion with no horizontal part, so it takes some time of its own when the page runs. The motion can also be cut into steps, each of them first horizontal and then vertical.

The graph can measure the angles from the frame of the coordinates as well. That is another section of the bundle. The horizontal paths are the same, but they are drawn with a slope.

## Curves in space

For curves in space, the frame of Frenet and Serret comes from the first three derivatives. The parallel frame of Bishop is carried along the curve like a vector on a surface. The angle between the two grows by the torsion per length. On a closed curve, the parallel frame misses itself by 360° times the writhe, apart from whole turns.

## The picture

`view/gl.js` draws with WebGL 2. Names and drawing tools are on a second canvas above it. What lies behind the surface is drawn again, faintly.
