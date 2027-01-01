#!/usr/bin/env python3
"""Static server for CPU-GPU-DC (binds $PORT, serves only known files)."""
import os, sys
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = os.path.dirname(os.path.abspath(__file__))
ALLOWED_EXACT = {"", "/", "/index.html", "/README.md", "/favicon.svg", "/favicon.ico"}
ALLOWED_PREFIX = ("/vendor/",)


def allowed(path):
    if path in ALLOWED_EXACT:
        return True
    return any(path.startswith(prefix) for prefix in ALLOWED_PREFIX)


class Handler(SimpleHTTPRequestHandler):
    def __init__(self, *a, **kw):
        super().__init__(*a, directory=ROOT, **kw)

    def translate_path(self, path):
        p = path.split("?", 1)[0].split("#", 1)[0]
        if p in ("", "/"):
            return os.path.join(ROOT, "index.html")
        if not allowed(p):
            return os.path.join(ROOT, "__not_found__")
        rel = os.path.normpath(p.lstrip("/"))
        full = os.path.normpath(os.path.join(ROOT, rel))
        if not full.startswith(ROOT + os.sep) and full != ROOT:
            return os.path.join(ROOT, "__not_found__")
        return full

    def log_message(self, format, *args):
        sys.stderr.write("%s - %s\n" % (self.address_string(), format % args))


if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8080"))
    ThreadingHTTPServer(("0.0.0.0", port), Handler).serve_forever()
