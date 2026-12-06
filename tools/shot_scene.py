"""사람이 선 장면을 찍는다. 쓰는 법: python3 shot3.py <저장소> <내보낼 폴더> 장면:일차[:x,y,방향[:a]] ...   끝에 a 를 붙이면 A 를 눌러 말을 건다.  map:일차 는 지도"""
import sys, subprocess, time
from playwright.sync_api import sync_playwright
root, out = sys.argv[1], sys.argv[2]
srv = subprocess.Popen([sys.executable, '-m', 'http.server', '8765', '--directory', root], stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL); time.sleep(1)
try:
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
        pg = b.new_page(viewport={'width': 412, 'height': 860}, device_scale_factor=2); errs = []
        pg.on('pageerror', lambda e: errs.append(str(e)))
        for s in sys.argv[3:]:
            f = s.split(':'); sc, day = f[0], f[1]
            pg.goto('http://localhost:8765/index.html?sc=' + ('plaza' if sc == 'map' else sc)); pg.wait_for_timeout(1200)
            pg.evaluate('S.day=%s; hud()' % day)
            if len(f) > 2: x, y, d = f[2].split(','); pg.evaluate('S.px=%s;S.py=%s;S.dir=%s' % (x, y, d))
            pg.wait_for_timeout(2300)
            if sc == 'map': pg.evaluate('W.map()'); pg.wait_for_timeout(500)
            if len(f) > 3: pg.keyboard.press('z'); pg.wait_for_timeout(600)
            pg.screenshot(path='%s/p-%s-%s.png' % (out, sc, day))
        print('errors', errs); b.close()
finally: srv.terminate()
