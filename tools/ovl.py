"""Overlap scan: landing text vs photo through the scroll, and text overlaps in the first sections (Works hover too)."""
import sys, os
from playwright.sync_api import sync_playwright
URL = sys.argv[1]; OUT = sys.argv[2]; os.makedirs(OUT, exist_ok=True)
SIZES = [(360,780),(390,844),(430,932),(768,1024),(1024,768),(1280,800),(1440,900),(1680,1050),(1920,1080),(2560,1080)]
JS_LAND = r"""() => {
  const vis = e => { if (!e) return null; const cs = getComputedStyle(e); let o = 1, n = e;
    while (n && n.nodeType === 1) { o *= +getComputedStyle(n).opacity; n = n.parentElement; }
    if (o < 0.05 || cs.visibility === 'hidden' || cs.display === 'none') return null;
    const r = e.getBoundingClientRect(); return r.width && r.height ? r : null; };
  const L = document.querySelector('.landing'); if (!L) return [];
  const items = {};
  L.querySelectorAll('h1 > span').forEach((s, i) => { const b = s.querySelector('b') || s; items['name' + i] = vis(b); });
  items.low = vis(L.querySelector('p.low')); items.bio = vis(L.querySelector('.bio'));
  items.role = vis(L.querySelector('.role')); items.pic = vis(L.querySelector('.vf'));
  const k = Object.keys(items).filter(x => items[x]); const hits = [];
  for (let i = 0; i < k.length; i++) for (let j = i + 1; j < k.length; j++) {
    const a = items[k[i]], b = items[k[j]];
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 2 && oy > 2 && !(k[i].startsWith('name') && k[j].startsWith('name'))) hits.push(k[i] + '/' + k[j] + ' ' + Math.round(ox) + 'x' + Math.round(oy));
  }
  return hits; }"""
JS_SEC = r"""(sel) => {
  const S = document.querySelector(sel); if (!S) return ['missing'];
  const leaves = [...S.querySelectorAll('h1,h2,h3,p,li,a,span,img,.wk-info')].filter(e => {
    const r = e.getBoundingClientRect(); if (!r.width || !r.height) return false;
    let o = 1, n = e; while (n && n.nodeType === 1) { o *= +getComputedStyle(n).opacity; n = n.parentElement; }
    return o > 0.05 && getComputedStyle(e).visibility !== 'hidden'; });
  const hits = [];
  for (let i = 0; i < leaves.length; i++) for (let j = i + 1; j < leaves.length; j++) {
    const A = leaves[i], B = leaves[j]; if (A.contains(B) || B.contains(A)) continue;
    const a = A.getBoundingClientRect(), b = B.getBoundingClientRect();
    const ox = Math.min(a.right, b.right) - Math.max(a.left, b.left), oy = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (ox > 3 && oy > 3) { const d = e => e.tagName.toLowerCase() + (e.className ? '.' + String(e.className).split(' ')[0] : '') + ':' + (e.textContent || '').trim().slice(0, 18);
      hits.push(d(A) + ' | ' + d(B)); } }
  return hits.slice(0, 6); }"""
with sync_playwright() as pw:
    br = pw.chromium.launch()
    for (w, h) in SIZES:
        touch = w < 768
        ctx = br.new_context(viewport={'width': w, 'height': h}, has_touch=touch, is_mobile=touch)
        pg = ctx.new_page(); pg.goto(URL + '/', wait_until='networkidle'); pg.wait_for_timeout(3500)
        land = {}
        total = pg.evaluate("(() => { const L = document.querySelector('.landing'); return L ? L.offsetHeight : innerHeight })()")
        for k in range(0, 21):
            y = int(total * k / 20); pg.evaluate(f"scrollTo(0,{y})"); pg.wait_for_timeout(120)
            r = pg.evaluate(JS_LAND)
            if r: land[k] = r
            if r and k in (5, 8, 10, 12): pg.screenshot(path=f"{OUT}/land_{w}x{h}_{k}.png")
        secs = {}
        for sel in ['#selected', '.svc', '#expertise', '.ab']:
            ok = pg.evaluate(f"(() => {{ const s = document.querySelector('{sel}'); if (!s) return false; s.scrollIntoView(); return true }})()")
            if not ok: continue
            pg.wait_for_timeout(700)
            if sel == '#selected' and not touch:
                t = pg.query_selector('#tiles .tile')
                if t: t.hover(); pg.wait_for_timeout(500); pg.screenshot(path=f"{OUT}/works_{w}x{h}.png")
            r = pg.evaluate(JS_SEC, sel)
            if r: secs[sel] = r
        print(f"{w}x{h} landing={land or 'ok'} sections={secs or 'ok'}", flush=True)
        ctx.close()
    br.close()
