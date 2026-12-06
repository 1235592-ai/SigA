import sys, subprocess, time
from playwright.sync_api import sync_playwright
from PIL import Image
root='/home/claude/siga'
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--directory', root], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = b.new_page(viewport={'width': 412, 'height': 860}, device_scale_factor=2); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        pg.goto('http://localhost:8765/index.html?sc=farm'); pg.wait_for_timeout(1200)
        pg.evaluate("""S.up.p8=1;S.up.p12=1; const ids=Object.keys(ITEMS).filter(k=>ITEMS[k].crop);
          S.up.p40=1; S.plots.forEach((p,i)=>{ if(i%11!==10){p.id=ids[i%ids.length];p.st=[0,1,2,9][(i/ids.length|0)+i%2*2];p.wet=i%2===0;} });""")
        for n,(x,y) in enumerate([(3,5),(16,5)]):
            pg.evaluate('S.px=%d;S.py=%d;S.dir=0'%(x,y)); pg.wait_for_timeout(3400 if n==0 else 500)
            pg.screenshot(path='out/farm%d.png'%n)
        print('errors', errs); b.close()
finally: srv.terminate()
a=Image.open('out/farm0.png').crop((0,88,824,912)); c=Image.open('out/farm1.png').crop((0,88,824,912))
# 왼쪽 cam=0, 오른쪽 cam=128px → 화면 배율 824/192
k=824/192; W=int(320*k); im=Image.new('RGB',(W,824)); im.paste(a,(0,0)); im.paste(c,(W-824,0)); im.save('out/farm-wide.png')
