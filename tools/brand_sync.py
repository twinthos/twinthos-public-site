#!/usr/bin/env python3
"""Brand sync for the Operational Drag template:
- founder block + sameAs in every Organization schema, areaServed on Services
- LinkedIn link in footer 'Get started' column, trading name in bottom bar
Idempotent."""
import json
import re
import sys
from pathlib import Path

LINKEDIN = "https://www.linkedin.com/in/tyson-mandela-63a792448/"
GITHUB = "https://github.com/twinthos"
FOUNDER_URL = "https://twinthos.com/about/#tyson"

FOOT_OLD = '<a href="/count/">Free one-job review</a>'
FOOT_NEW = (FOOT_OLD +
            f'<a href="{LINKEDIN}" rel="noopener">Tyson on LinkedIn</a>')
COPY_OLD = '<span>© 2026 Twinthos</span>'
COPY_NEW = '<span>© 2026 Twinthos · a trading name of Tyson Mandela, Bath, England</span>'

SCRIPT_RE = re.compile(
    r'(<script[^>]*application/ld\+json[^>]*>)(.*?)(</script>)', re.S)


def fix_node(node):
    changed = False
    if node.get("@type") == "Organization":
        if "founder" not in node:
            node["founder"] = {"@type": "Person", "name": "Tyson Mandela",
                               "url": FOUNDER_URL, "sameAs": [LINKEDIN]}
            changed = True
        f = node.get("founder")
        if isinstance(f, dict) and "sameAs" not in f:
            f["sameAs"] = [LINKEDIN]
            changed = True
        if "sameAs" not in node:
            node["sameAs"] = [GITHUB]
            changed = True
    elif node.get("@type") == "Service" and "areaServed" not in node:
        node["areaServed"] = {"@type": "Country", "name": "United Kingdom"}
        changed = True
    return changed


def fix_graph(data):
    seen = []

    def walk(node):
        if isinstance(node, dict):
            if node.get("@type") in ("Organization", "Service"):
                seen.append(node)
            for v in node.values():
                walk(v)
        elif isinstance(node, list):
            for v in node:
                walk(v)

    walk(data)
    return any(fix_node(n) for n in seen)


def process(path):
    html = path.read_text(encoding="utf-8")
    out = html
    if FOOT_OLD in out and "Tyson on LinkedIn" not in out:
        out = out.replace(FOOT_OLD, FOOT_NEW)
    if COPY_OLD in out and "trading name" not in out:
        out = out.replace(COPY_OLD, COPY_NEW)

    def repl(m):
        body = m.group(2)
        try:
            data = json.loads(body)
        except json.JSONDecodeError:
            return m.group(0)
        if fix_graph(data):
            return (m.group(1) +
                    json.dumps(data, separators=(",", ":"), ensure_ascii=False) +
                    m.group(3))
        return m.group(0)

    out = SCRIPT_RE.sub(repl, out)
    if out != html:
        path.write_text(out, encoding="utf-8")
        return True
    return False


def main():
    touched = 0
    for p in sorted(Path(".").rglob("*.html")):
        if ".git" in p.parts:
            continue
        if process(p):
            touched += 1
    print(f"files changed: {touched}")


if __name__ == "__main__":
    sys.exit(main())
