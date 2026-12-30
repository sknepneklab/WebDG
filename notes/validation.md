# How it was tested

`tools/test_all.sh` runs all tests. Without the exported scripts it takes a few seconds, with them a minute or two.

## Against formulas that are known

`tests/surfaces.mjs` and `tests/curves.mjs` check, among other things:

- **Derivatives** against differences, and what is refused as a formula.
- **Curvatures** of the sphere, the torus, the pseudosphere, minimal surfaces, and surfaces that can be rolled out.
- **Geodesics:** great circles on a sphere, Clairaut's constant on a torus, and straight lines on a bent sheet. Bending a helicoid does not change them.
- **Holonomy** of circles of latitude, 2π(1 − cos *u*), and around the tip of a cone.
- **Gauss and Bonnet** for closed lines with and without corners, on several surfaces.
- **Gaussian curvature** from the circumference of a small circle.
- **Frames:** the rates of turning against the curvatures of the line, and the equations of Frenet and Serret.
- **The bundle of frames:** *ω* against the geodesic curvature, against the spin connection from the Christoffel symbols, and against the change of **e**<sub>1</sub>. On closed lines, the way along the fibres and the holonomy add up to full turns.
- **Closed curves:** the total curvature is at least 2π, and more than 4π for a knot. Twist and writhe add up to a whole number.

## In two ways

- The holonomy comes from carrying a vector, and the curvature inside from an integral. In the examples both agree within 0.02°.
- `tests/scripts.py` runs the Python scripts that the page exports: all surfaces and curves, 32 in total. For surfaces, NumPy and SciPy find the same metric, curvatures and end of a geodesic as the page. For a curve made from curvature and torsion, the end point is compared. For the other curves, only that the script runs.

## The page

`tests/page.mjs` runs without a browser: all examples and all their buttons, all surfaces with all colours, all kinds of lines and frames, saving and loading, exports, and what has to be refused. The numbers that the guides state are checked too, such as the 300° of the pendulum in Dundee, the strength of the defects, and the writhe of the trefoil.

In a browser (Chromium only) these were tried: all examples, all tabs, dragging of points and arrows, all tools for lines, a run to its end, wrong formulas, light and dark colours, and a narrow screen.

## What was not tested

- Other browsers, touch screens, and the speed on slow computers.
- The page from a web server. In the browser, only the packed file from `tools/single_file.py` was used. It contains the same modules.
- Whether a line between two points is really the shortest one. This was compared with the known distance on a sphere and a cylinder only. Elsewhere it is the shortest that was found.
