"""Rough Jekyll stand-in for local previews of the Ewis site (no Ruby here).
Renders index.html and about.html in _layouts/default.html, and every _projects/*.md with _layouts/project.html,
into OUT (served by python -m http.server). Assets and images are copied too.
Usage: python jk.py REPO OUT"""
import sys, os, re, glob, json, datetime, shutil, yaml, markdown
from liquid import Environment

REPO, OUT = sys.argv[1], sys.argv[2]
env = Environment()
env.add_filter("relative_url", lambda v: v or "")
env.add_filter("absolute_url", lambda v: "https://mohamedewis.com" + (v or ""))
env.add_filter("jsonify", lambda v: json.dumps(v))
env.add_filter("xml_escape", lambda v: (v or "").replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;").replace('"', "&quot;"))
env.add_filter("markdownify", lambda v: markdown.markdown(str(v or "")))
env.add_filter("push", lambda a, x: list(a or []) + [x])
def _wx(seq, var, expr):
    m = re.match(r"\s*\w+\.(\w+)\s*(!=|==)\s*true\s*$", expr); assert m, expr
    f, op = m.group(1), m.group(2)
    return [x for x in seq if (x.get(f) is True) == (op == "==")]
env.add_filter("where_exp", _wx)

def fm_split(path):
    t = open(path, encoding="utf-8").read().replace("\r\n", "\n")
    m = re.match(r"^---\n(.*?)\n---\n?(.*)$", t, re.S)
    if not m: return {}, t
    return (yaml.safe_load(m.group(1)) or {}), m.group(2)

def inline_includes(src, depth=0):
    """{% include file.html a=b c="x" %} -> the file's text with include.a replaced by b (recursively)."""
    def rep(m):
        name, args = m.group(1), m.group(2)
        body = open(os.path.join(REPO, "_includes", name), encoding="utf-8").read()
        for k, v in re.findall(r"(\w+)=(\"[^\"]*\"|'[^']*'|\S+)", args):
            body = re.sub(r"\binclude\." + k + r"\b", v, body)
        return inline_includes(body, depth + 1) if depth < 5 else body
    return re.sub(r"\{%-?\s*include\s+([\w.-]+)(.*?)-?%\}", rep, src)

projects = []
for f in sorted(glob.glob(os.path.join(REPO, "_projects", "*.md"))):
    fm, body = fm_split(f)
    slug = os.path.splitext(os.path.basename(f))[0]
    fm.update(slug=slug, url=f"/work/{slug}/", content=markdown.markdown(body))
    for k in ("cover_line", "video", "link", "link_label", "subtitle", "summary", "card_image"):
        fm.setdefault(k, "")
    fm.setdefault("tags", []); fm.setdefault("gallery", []); fm.setdefault("featured", False)
    projects.append(fm)
data = {os.path.splitext(os.path.basename(f))[0]: json.load(open(f, encoding="utf-8")) for f in glob.glob(os.path.join(REPO, "_data", "*.json"))}
site = {"projects": projects, "data": data, "time": datetime.datetime.now(), "url": "https://mohamedewis.com", "baseurl": ""}

def write(dest, html):
    p = os.path.join(OUT, dest); os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, "w", encoding="utf-8").write(html)

_, default = fm_split(os.path.join(REPO, "_layouts", "default.html"))
default = env.from_string(inline_includes(default))
for src, dest in (("index.html", "index.html"), ("about.html", "about/index.html")):
    pfm, body = fm_split(os.path.join(REPO, src))
    page = dict(pfm); page.setdefault("url", pfm.get("permalink", "/")); page.setdefault("title", None)
    content = env.from_string(inline_includes(body)).render(site=site, page=page)
    write(dest, default.render(site=site, page=page, content=content))
_, proj = fm_split(os.path.join(REPO, "_layouts", "project.html"))
proj = env.from_string(inline_includes(proj))
for p in projects:
    write(f"work/{p['slug']}/index.html", proj.render(site=site, page=p, content=p["content"]))
for d in ("assets", "images"):
    shutil.copytree(os.path.join(REPO, d), os.path.join(OUT, d), dirs_exist_ok=True)
for f in ('favicon.ico', 'icon-192.png', 'apple-touch-icon.png'):   # the tab icons live in the root
    shutil.copy(os.path.join(REPO, f), OUT)
print("rendered: home, about,", len(projects), "projects")
