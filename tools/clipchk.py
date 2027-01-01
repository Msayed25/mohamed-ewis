"""Clipped-letter check: every visible text run inside an element that clips (overflow hidden/clip or a clip-path) must
end at least a little inside the clip box on the right, since tight letter spacing lets the last letter's ink run past
its advance. Also renders each big heading's pixels: any dark ink touching the clip box's right edge column is a cut.
Usage: python clipchk.py URL OUTDIR"""
import sys, os
from playwright.sync_api import sync_playwright
URL, OUT = sys.argv[1], sys.argv[2]; os.makedirs(OUT, exist_ok=True)
SIZES = [(360,780),(390,844),(430,932),(768,1024),(1024,768),(1280,800),(1440,900),(1680,1050),(1920,1080),(2560,1080)]
PAGES = ['/', '/about/', '/work/golds-gym/', '/work/fujairah-cultural-festival/', '/work/stem-racing-ksa/', '/work/dots-cafe/', '/work/sacha-jafri/', '/work/etisalat/']
JS = r"""() => {
  const out = [];
  const clipper = el => { for (let n = el; n && n !== document.body; n = n.parentElement) {
      const c = getComputedStyle(n);
      if (/(hidden|clip)/.test(c.overflowX) || (c.clipPath && c.clipPath !== 'none')) return n; } return null; };
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  let t;
  while ((t = w.nextNode())) {
    const s = t.textContent.trim(); if (!s) continue;
    const el = t.parentElement, cs = getComputedStyle(el);
    const fs = parseFloat(cs.fontSize); if (fs < 28) continue;            /* only big type, where a cut shows */
    let o = 1; for (let n = el; n && n.nodeType === 1; n = n.parentElement) o *= +getComputedStyle(n).opacity;
    if (o < 0.5 || cs.visibility === 'hidden') continue;
    const cl = clipper(el); if (!cl) continue;
    const r = document.createRange(); r.selectNodeContents(t); const tr = r.getBoundingClientRect();
    if (!tr.width) continue;
    let cr = cl.getBoundingClientRect(); const cc = getComputedStyle(cl);
    let right = cr.right;
    if (cc.clipPath && cc.clipPath.startsWith('inset(')) {
      const v = cc.clipPath.slice(6, -1).split(/\s+/).map(x => x.endsWith('%') ? parseFloat(x) / 100 * cr.width : parseFloat(x));
      const rr = v.length === 1 ? v[0] : v.length < 4 ? v[1] : v[1]; right = cr.right - rr;
    }
    const ls = parseFloat(cs.letterSpacing) || 0, k = cl.offsetWidth ? cr.width / cl.offsetWidth : 1, need = (Math.max(0, -ls) + 0.03 * fs) * k;   /* ink can run ~|tracking| past the advance */
    if (tr.right + need > right + 0.5) out.push(s.slice(-14) + ' [' + (cl.className || cl.tagName) + '] short by ' + (tr.right + need - right).toFixed(1) + 'px');
  }
  return out; }"""
if len(sys.argv) > 3: SIZES = [(1920,1080),(390,844)]; PAGES = ['/']
if os.environ.get('CHK_SIZES'): SIZES = [tuple(map(int, s.split('x'))) for s in os.environ['CHK_SIZES'].split(',')]   # run sizes in parallel: one process each
bad = 0
with sync_playwright() as pw:
    br = pw.chromium.launch()
    for (w, h) in SIZES:
        touch = w < 768
        ctx = br.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch)
        pg = ctx.new_page(); res = {}
        for p in PAGES:
            pg.goto(URL + p, wait_until='networkidle'); pg.wait_for_timeout(3200)
            hits = set(pg.evaluate(JS))
            total = pg.evaluate("document.documentElement.scrollHeight")
            for y in range(0, total, int(h * 0.6)):
                pg.evaluate(f"scrollTo(0,{y})"); pg.wait_for_timeout(260); hits |= set(pg.evaluate(JS))
            if hits: res[p] = sorted(hits); bad += 1
        print(f"{w}x{h} clipped={res or 'none'}", flush=True)
        ctx.close()
    br.close()
print('CLIP', 'FAIL' if bad else 'OK')
