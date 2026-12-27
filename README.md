# WebDG

What does "parallel" mean on a curved surface? This is a page to explore the differential geometry of surfaces and curves in the browser, called **Geometry Explorer**. The surface is given by a formula and does not move. Everything on it can be dragged.

**Open the page: <https://sknepneklab.github.io/WebDG/>**

## What it does

- **Colour** by Gaussian, mean and principal curvature.
- **At a point:** the basis of the coordinates and its reciprocal, the normal, the tangent plane, principal directions, circles of curvature, and the paraboloid that fits best. Drag the point and see how they change.
- **Lines:** geodesics from a point and a direction, the shortest line between two points, triangles, geodesic circles, coordinate lines, lines of curvature, asymptotic lines, plane cuts, and lines drawn by hand.
- **Parallel transport** of a vector along any of these, with the arrows left behind. For a closed line, the angle by which the vector has turned is compared with the Gaussian curvature inside.
- **Frames (zweibeins):** along the coordinates, principal, parallel, Darboux or Frenet, together with the basis of the coordinates. The page shows how a frame moves and turns along a line, and the axis around which it turns.
- **Numbers:** metric, second fundamental form, shape operator, zweibein, Christoffel symbols, and totals over the surface.
- **Curves in space:** the frame of Frenet and Serret, the parallel frame of Bishop, ribbons, curvature, torsion, twist and writhe.
- **Your own** surface or curve: type a formula. A curve can also be made from its curvature and torsion.
- **Export:** pictures, tables, OBJ, a scene that can be loaded again, and a Python script that does the calculation with SymPy and SciPy.

There are 19 surfaces and 9 curves to choose from, besides your own.

### Examples

| | |
|---|---|
| A point on a torus | Basis, normal and tangent plane |
| Mean and Gaussian curvature | What each of them says |
| Basis and frame | Why the two are different |
| Geodesics | Straight ahead on a curved surface |
| Parallel transport | A triangle with three right angles |
| Foucault's pendulum | One day in Dundee |
| Triangles and their angles | More or less than 180° |
| Frames that move along a line | Moving and turning |
| The Gauss map | Normals on a sphere |
| Bending without stretching | From a catenoid to a helicoid |
| Geodesic circles | Too short, or too long |
| Curvature in one point: a cone | A vector that notices the tip |
| Lines of curvature and their defects | Defects of strength ½ and −½ |
| A surface with one side | The normal comes back upside down |
| Your own surface | Type a formula |
| Helix | The frame of Frenet and Serret |
| S-bend | Where that frame fails, and the parallel one does not |
| Knots, twist and writhe | How a frame fails to close |
| A curve from curvature and torsion | The two determine a curve |

## Running the page on your own computer

```bash
python3 -m http.server -d docs 8000
```

Then open <http://localhost:8000>. Any web server will do, but opening `docs/index.html` as a file does not work, because browsers do not load modules that way.

There is also a way without a server. This packs the whole page into one file, `build/geometry-explorer.html`, which opens with a double click:

```bash
python3 tools/single_file.py
```

## Layout

| Folder | Contents |
|---|---|
| `docs` | The page, ready for GitHub Pages: plain JavaScript modules, no framework and no build step |
| `docs/js/math` | Formulas, surfaces, curves, lines and transport. This part does not need a browser |
| `docs/js/view`, `docs/js/ui` | The picture, and the panels |
| `docs/examples` | The examples and their guides |
| `tests` | Tests of the mathematics, of the examples, and of what the page exports |
| `tools` | Scripts to test and to pack the page |
| `notes` | [How it works](notes/how-it-works.md), [how it was tested](notes/validation.md) |

Unlike its relatives, this page has no compiled engine. The calculations are small, and JavaScript is fast enough for them.

## Testing

This needs Node, and for the exported scripts a Python with SymPy and SciPy:

```bash
tools/test_all.sh
```

## Credits

Rastko Sknepnek, University of Dundee. The Credits tab lists the books and papers behind the methods and the examples.

## Licence

[MIT](LICENSE)
