"""Whole-site check at every size: each home section, About, a project page; overflow, JS errors, broken images.
Usage: python fullcheck.py BASEURL OUTDIR [dark]"""
import json, subprocess, sys, time, urllib.request, base64, os, websocket
BASE, OUT = sys.argv[1], sys.argv[2]
DARK = len(sys.argv) > 3
os.makedirs(OUT, exist_ok=True)
CH = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
SIZES = [(2000, 1100), (360, 780), (390, 844), (430, 932), (768, 1024), (1024, 768), (1280, 800), (1440, 900), (1680, 1050), (1920, 1080), (2560, 1080)]
if os.environ.get('CHK_SIZES'): SIZES = [tuple(map(int, s.split('x'))) for s in os.environ['CHK_SIZES'].split(',')]   # run sizes in parallel: one process each
PORT = int(os.environ.get('CHK_PORT', 9358 if DARK else 9357))
p = subprocess.Popen([CH, "--headless=new", f"--remote-debugging-port={PORT}", "--user-data-dir=" + os.path.abspath(os.path.join(OUT, "_prof")), "about:blank"], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
errs = []
HID = "(()=>[...document.querySelectorAll('.rise-r:not(.in),h2.rise-h:not(.in)')].filter(e=>{const r=e.getBoundingClientRect();return r.bottom>0&&r.top<innerHeight}).length)()"
try:
    for _ in range(100):
        try: tabs = json.load(urllib.request.urlopen(f"http://127.0.0.1:{PORT}/json", timeout=2)); break
        except Exception: time.sleep(0.2)
    ws = websocket.create_connection([t for t in tabs if t["type"] == "page"][0]["webSocketDebuggerUrl"], timeout=60)
    n = [0]
    def call(m, **pr):
        n[0] += 1; ws.send(json.dumps({"id": n[0], "method": m, "params": pr}))
        while True:
            r = json.loads(ws.recv())
            if r.get("method") == "Runtime.exceptionThrown": errs.append(r["params"]["exceptionDetails"].get("exception", {}).get("description", "")[:200])
            if r.get("method") == "Log.entryAdded" and r["params"]["entry"]["level"] == "error": errs.append(r["params"]["entry"].get("text", "")[:200] + " " + r["params"]["entry"].get("url", ""))
            if r.get("id") == n[0]: return r.get("result", {})
    def ev(js): return call("Runtime.evaluate", expression=js, awaitPromise=True, returnByValue=True).get("result", {}).get("value")
    def shot(name): open(os.path.join(OUT, name), "wb").write(base64.b64decode(call("Page.captureScreenshot", format="png")["data"]))
    call("Page.enable"); call("Runtime.enable"); call("Log.enable"); call("Network.enable"); call("Network.setCacheDisabled", cacheDisabled=True)
    if DARK:
        call("Page.navigate", url=BASE + "/"); time.sleep(2); ev("localStorage.setItem('ewis-theme','dark')")
    go = "(()=>{const e=document.getElementById('%s');if(!e)return 'missing';let y=0,el=e;while(el){y+=el.offsetTop;el=el.offsetParent}scrollTo(0,y-%s);return new Promise(r=>setTimeout(()=>r('ok'),1800))})()"
    broken = "[...document.images].filter(i=>i.complete&&i.naturalWidth===0&&i.getAttribute('src')).map(i=>i.getAttribute('src'))"
    for w, h in SIZES:
        call("Emulation.setDeviceMetricsOverride", width=w, height=h, deviceScaleFactor=1, mobile=w < 768)
        call("Page.navigate", url=BASE + "/"); time.sleep(4.5); shot(f"{w}x{h}-0landing.png")
        ov = []
        for sec in ["selected", "personal", "work", "cv", "talk"]:
            r = ev(go % (sec, 60)); shot(f"{w}x{h}-{sec}.png"); ov.append(ev("document.documentElement.scrollWidth-innerWidth"))
            if r != "ok": print("  section", sec, r)
        ev("scrollTo(0,document.documentElement.scrollHeight);new Promise(r=>setTimeout(r,1500))")
        bh = ev(broken)
        call("Page.navigate", url=BASE + "/about/"); time.sleep(3.5); shot(f"{w}x{h}-about.png")
        ov.append(ev("document.documentElement.scrollWidth-innerWidth")); ev("scrollTo(0,document.documentElement.scrollHeight);new Promise(r=>setTimeout(r,1200))"); ba = ev(broken); HB = ev(HID)
        hidden = [HB]
        bp = []
        for slug in ("golds-gym", "nike", "gorillaz", "fujairah-cultural-festival", "stem-racing-ksa", "dots-cafe", "sacha-jafri", "etisalat"):
            call("Page.navigate", url=BASE + f"/work/{slug}/"); time.sleep(3.5); shot(f"{w}x{h}-{slug}.png")
            ov.append(ev("document.documentElement.scrollWidth-innerWidth"))
            ev("(async()=>{for(let y=0;y<document.documentElement.scrollHeight;y+=400){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,document.documentElement.scrollHeight);await new Promise(r=>setTimeout(r,1200))})()")
            shot(f"{w}x{h}-{slug}-end.png"); bp += ev(broken); hidden.append(ev(HID))
        print(f"{w}x{h} overflow={ov} broken={bh + ba + bp} hiddenAtEnd={hidden} errors={len(errs)}")
    for e in sorted(set(errs)): print("ERR", e)
finally:
    p.terminate()
