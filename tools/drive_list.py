import sys, re, urllib.request, html
sys.stdout.reconfigure(encoding='utf-8')
def get(fid):
    u='https://drive.google.com/embeddedfolderview?id='+fid
    return urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':'Mozilla/5.0'}),timeout=30).read().decode('utf-8','replace')
def walk(fid,path,depth=0):
    h=get(fid)
    for m in re.finditer(r'<div class="flip-entry" id="entry-([^"]+)".*?<div class="flip-entry-title">(.*?)</div>.*?<div class="flip-entry-last-modified"><div>(.*?)</div>',h,re.S):
        i,t,d=m.group(1),html.unescape(m.group(2)),m.group(3)
        isdir = 'folders/'+i in h
        print(f"{d:>12}  {path}/{t}{'/' if isdir else ''}")
        if isdir and depth<5: walk(i,path+'/'+t,depth+1)
walk(sys.argv[1],'')   # pass the Drive folder id (kept out of this public repo)
