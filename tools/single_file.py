#!/usr/bin/env python3
"""Pack the page into one HTML file that opens without a web server.

    python3 tools/single_file.py [output]        (default: build/geometry-explorer.html)

Browsers do not load JavaScript modules from files on disk. So every module goes into the page as a data URL, and an
import map tells the browser which name belongs to which module. Nothing in the modules changes but the names.
"""

import base64
import json
import posixpath
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DOCS = ROOT / "docs"
IMPORT = re.compile(r"""(^|\n|;)((?:import|export)\b[^'"`;]*?from\s*)(['"])(\.[^'"]+)\3""")


def data_url(kind, content):
    return f"data:{kind};base64,{base64.b64encode(content).decode()}"


def pack():
    modules, waiting = {}, ["js/main.js"]
    while waiting:
        name = waiting.pop()
        if name in modules:
            continue

        def renamed(found):
            other = posixpath.normpath(posixpath.join(posixpath.dirname(name), found[4]))
            waiting.append(other)
            return f"{found[1]}{found[2]}'webdg/{other}'"

        modules[name] = IMPORT.sub(renamed, (DOCS / name).read_text(encoding="utf-8"))
    names = {f"webdg/{name}": data_url("text/javascript", text.encode()) for name, text in modules.items()}

    page = (DOCS / "index.html").read_text(encoding="utf-8")
    page = re.sub(r'<link rel="stylesheet" href="\./([^"]+)">', lambda m: f"<style>\n{(DOCS / m[1]).read_text(encoding='utf-8')}</style>", page)
    page = re.sub(r'href="\./(assets/[^"]+\.svg)"', lambda m: f'href="{data_url("image/svg+xml", (DOCS / m[1]).read_bytes())}"', page)
    start = f'<script type="importmap">{json.dumps({"imports": names})}</script>\n    <script type="module">import "webdg/js/main.js";</script>'
    page, count = re.subn(r'<script type="module" src="\./js/main\.js"></script>', lambda _: start, page)
    if count != 1 or 'href="./' in page or 'src="./' in page:
        sys.exit("The page has a part that this script does not know how to pack.")
    return page, len(modules)


if __name__ == "__main__":
    output = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "build" / "geometry-explorer.html"
    page, count = pack()
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(page, encoding="utf-8")
    print(f"{output}: {count} modules, {len(page) // 1024} kB")
