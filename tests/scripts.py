#!/usr/bin/env python3
"""Run the Python scripts that the page exports, and compare them with the page.

    WEBDG_SCRIPTS=some/folder node tests/page.mjs exports
    python3 tests/scripts.py some/folder

SymPy and SciPy compute the metric, the curvatures and the end of a geodesic in their own way.
"""

import json
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

NUMBER = re.compile(r"-?\d+\.?\d*(?:[eE][-+]?\d+)?")


def numbers(text):
    return np.array([float(x) for x in NUMBER.findall(text)])


def check(path):
    known = json.loads(path.with_suffix(".json").read_text())
    try:
        run = subprocess.run([sys.executable, "-u", str(path)], capture_output=True, text=True, timeout=45)
        out, error = run.stdout, run.stderr
    except subprocess.TimeoutExpired as late:             # simplifying long formulas can take minutes; the numbers come first
        out, error = (late.stdout or b"").decode(), ""
    lines, bad = re.sub(r"\n\s+", " ", re.sub(r"\n (?=\[)", " ", out)).split("\n"), []

    def compare(start, value, within, pick=lambda x: x):
        line = next((x for x in lines if x.startswith(start)), None)
        if line is None:
            bad.append(f"no line “{start}”")
            return
        found = pick(numbers(line.split("=", 1)[-1] if "=" in line else line))
        if len(found) != len(np.ravel(value)) or not np.allclose(found, np.ravel(value), atol=within):
            bad.append(f"{start}: {found} instead of {np.ravel(value)}")

    if known.get("own"):
        compare("From the origin", known["end"], 2e-5)
    elif known.get("kappa") is not None:
        if not any(x.startswith("At t") for x in lines):
            bad.append("no curvature")
    else:
        compare("Gaussian curvature =", [known["K"]], 1e-6)
        compare("mean curvature =", [known["H"]], 1e-6)
        compare("metric =", known["g"], 1e-6)
        compare("The geodesic", known["end"], 2e-4, lambda x: x[-3:])
    if "Error" in error:
        bad.append(error.strip().split("\n")[-1])
    return path.stem, bad


if __name__ == "__main__":
    scripts = sorted(Path(sys.argv[1]).glob("*.py"))
    with ThreadPoolExecutor(4) as pool:
        results = list(pool.map(check, scripts))
    for name, bad in results:
        print("ok     " if not bad else "FAILED ", name, *bad)
    sys.exit(1 if any(bad for _, bad in results) or not results else 0)
