"""WebKit (Safari engine) as an iPhone: opening, slow scroll through the home page, Selected work and Personal taps,
page change to About. Screenshots every step + console errors. Usage: pwenv/Scripts/python wk.py URL OUTDIR"""
import sys, os, time
from playwright.sync_api import sync_playwright
URL, OUT = sys.argv[1].rstrip('/'), sys.argv[2]
os.makedirs(OUT, exist_ok=True)
with sync_playwright() as pw:
    dev = dict(pw.devices["iPhone 13"])
    b = pw.webkit.launch()
    ctx = b.new_context(**dev, record_video_dir=os.path.join(OUT, "video"), record_video_size={"width": 390, "height": 844})
    pg = ctx.new_page()
    errs = []
    pg.on("console", lambda m: errs.append(f"console.{m.type}: {m.text}") if m.type in ("error", "warning") else None)
    pg.on("pageerror", lambda e: errs.append(f"PAGE ERROR: {e}"))
    t0 = time.time()
    pg.goto(URL + "/", wait_until="commit")
    k = 0
    def shot(tag):
        global k
        pg.screenshot(path=os.path.join(OUT, f"{k:03d}-{tag}.png")); k += 1
    for i in range(10):
        shot(f"open{i}"); time.sleep(0.2)
    print("UA:", pg.evaluate("navigator.userAgent")[:120])
    print("features:", pg.evaluate("""({vt:'onpagereveal' in window, startVT:!!document.startViewTransition, svh:CSS.supports('height','100svh'),
        coarse:matchMedia('(pointer: coarse)').matches, fine:matchMedia('(pointer: fine)').matches, lenis:document.documentElement.className,
        reduce:matchMedia('(prefers-reduced-motion: reduce)').matches, landing:document.querySelector('.landing').className})"""))
    # slow native scroll, like a finger, 14px per frame
    H = pg.evaluate("document.documentElement.scrollHeight")
    y = 0
    while y < H - 844:
        pg.evaluate("""new Promise(r=>{let n=0;function f(){scrollBy(0,14);if(++n<30)requestAnimationFrame(f);else setTimeout(r,120)}requestAnimationFrame(f)})""")
        y = pg.evaluate("scrollY"); shot(f"y{y}")
        if k > 120: break
    # Selected work: next arrow and a card tap
    pg.evaluate("document.getElementById('selected').scrollIntoView()"); time.sleep(1); shot("dc0")
    nx = pg.query_selector(".dc-next")
    if nx:
        for i in range(3):
            nx.tap(); time.sleep(0.15); shot(f"dc-mid{i}"); time.sleep(0.6); shot(f"dc-next{i}")
    # Personal: tap the next photo
    pg.evaluate("document.getElementById('personal').scrollIntoView()"); time.sleep(1); shot("fc0")
    its = pg.query_selector_all(".fc-it")
    on = pg.evaluate("[...document.querySelectorAll('.fc-it')].findIndex(e=>e.classList.contains('on'))")
    if its:
        its[(on + 1) % len(its)].tap(); time.sleep(0.15); shot("fc-mid"); time.sleep(0.7); shot("fc1")
    # page change: menu About
    pg.evaluate("scrollTo(0,0)"); time.sleep(0.8)
    a = pg.query_selector("nav a[href*='about']")
    a.tap()
    for i in range(8):
        time.sleep(0.08)
        try: shot(f"nav{i}")
        except Exception as e: print("shot during nav failed", e)
    pg.wait_for_load_state("load"); time.sleep(1.5); shot("about")
    H = pg.evaluate("document.documentElement.scrollHeight"); y = 0
    while y < H - 844:
        pg.evaluate("""new Promise(r=>{let n=0;function f(){scrollBy(0,16);if(++n<30)requestAnimationFrame(f);else setTimeout(r,120)}requestAnimationFrame(f)})""")
        y = pg.evaluate("scrollY"); shot(f"ab{y}")
        if k > 200: break
    print("overflow:", pg.evaluate("document.documentElement.scrollWidth - innerWidth"))
    ctx.close(); b.close()
    print("screens:", k, "errors:", len(errs))
    for e in errs[:30]: print("  ", e[:240])
