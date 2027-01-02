#!/bin/bash
# Runs all tests, several at a time.
#
#   tools/test_all.sh
#
# Needs Node. With a Python that has SymPy and SciPy, the exported scripts are run as well: PYTHON=... chooses it.

set -euo pipefail
cd "$(dirname "$0")/.."
PYTHON="${PYTHON:-python3}"
export logs=$(mktemp -d "${TMPDIR:-/tmp}/webdg.XXXXXX")
trap 'rm -rf "$logs"' EXIT

part() {                                       # name of the test file and of a group in it
  if node "tests/$1.mjs" "$2" > "$logs/$1-$2" 2>&1; then echo "ok      $1: $2"; else echo "FAILED  $1: $2"; grep FAILED "$logs/$1-$2" | head; exit 1; fi
}
export -f part
result=0
{
  for group in formulas edges curvature geodesics transport frames bundle brackets rotations circles triangles lines; do echo "surfaces $group"; done
  for group in helix equations closed natural straight; do echo "curves $group"; done
  for group in scenes everything examples claims exports; do echo "page $group"; done
} | xargs -n 2 -P "${JOBS:-6}" bash -c 'part "$0" "$1"' || result=1

if "$PYTHON" -c 'import scipy, sympy' 2> /dev/null; then
  WEBDG_SCRIPTS="$logs/scripts" node tests/page.mjs exports > /dev/null
  if "$PYTHON" tests/scripts.py "$logs/scripts" > "$logs/python"; then echo "ok      exported scripts: $(grep -c '^ok' "$logs/python")"; else grep FAILED "$logs/python" || true; result=1; fi
else
  echo "skipped exported scripts: $PYTHON has no SymPy or SciPy"
fi
if [ $result = 0 ]; then echo "all tests passed"; else echo "some tests FAILED"; fi
exit $result
