import os, re, sys
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
parts = sorted(f for f in os.listdir(HERE) if re.match(r"^\d\d\w?_.*\.html$", f))
out, in_script = [], False
for i, f in enumerate(parts):
    body = open(os.path.join(HERE, f)).read().rstrip() + "\n"
    opens = body.count("<script"); closes = body.count("</script>")
    # Keep the document starting at <!DOCTYPE html>. Markers inside the module
    # stay JavaScript comments; markers still in HTML stay HTML comments.
    if i == 0:
        out.append(body)
    else:
        marker = f"/* ===== {f} ===== */" if in_script else f"<!-- ===== {f} ===== -->"
        out.append(marker)
        out.append(body)
    if closes > opens: in_script = False
    elif opens > closes: in_script = True
html = "\n".join(out)
if not html.lstrip().startswith("<!DOCTYPE html>"):
    print("FAIL document must start with <!DOCTYPE html>"); sys.exit(1)
open(os.path.join(ROOT, "index.html"), "w").write(html)
# structural checks
checks = {
    "div open": html.count("<div"), "div close": html.count("</div>"),
    "section open": html.count("<section"), "section close": html.count("</section>"),
    "script open": html.count("<script"), "script close": html.count("</script>"),
}
print("bytes", len(html))
for k, v in checks.items():
    print(f"  {k:14s} {v}")
pairs = [(checks["div open"], checks["div close"], "div"),
         (checks["section open"], checks["section close"], "section"),
         (checks["script open"], checks["script close"], "script")]
bad = [(a, b, n) for a, b, n in pairs if a != b]
if bad:
    print("FAIL unbalanced:", bad); sys.exit(1)
# a source file whose name breaks the rule would be skipped silently, so refuse to build instead
skipped = sorted(f for f in os.listdir(HERE) if f.endswith(".html") and f not in parts)
if skipped:
    print("FAIL source files not included in the build (name must be two digits, optional letter, underscore):", skipped); sys.exit(1)
print("BUILD OK")
