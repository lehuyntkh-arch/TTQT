from pathlib import Path
import shutil
import os, secrets, subprocess, tempfile, time, urllib.request
from playwright.sync_api import sync_playwright

url = 'http://127.0.0.1:3101'
secret = secrets.token_hex(16)
password = secrets.token_hex(16)
with tempfile.TemporaryDirectory() as tmp:
    srv = subprocess.Popen(['node','giao_dien/may_chu/may_chu.js'], cwd=Path(__file__).resolve().parents[1],
        env=dict(PATH=os.environ['PATH'], TTQT_DU_LIEU=tmp, TTQT_MA_CAI_DAT=secret, TTQT_KIEM_BAN_MOI='0', PORT='3101'))
    try:
        for _ in range(60):
            assert srv.poll() is None
            try:
                urllib.request.urlopen(url+'/api/toi').close()
                break
            except OSError: time.sleep(.1)
        with sync_playwright() as pw:
            b=pw.chromium.launch(executable_path=shutil.which('chromium') or shutil.which('chromium-browser') or shutil.which('google-chrome'))
            r=pw.request.new_context(base_url=url).post('/api/cai-dat',headers={'x-ttqt':'1'},data=dict(ma=secret,ten='ktra',ho_ten='Kiểm thử',mat_khau=password))
            assert r.ok and r.json()['nguoi']['mau'],r.status
            for w in (1440,1280,1000,390):
                p=b.new_page(viewport={'width':w,'height':844})
                errors=[]
                p.on('console',lambda msg: errors.append(msg.text[:200]) if msg.type=='error' else None)
                p.on('pageerror',lambda ex:errors.append(str(ex)[:200]))
                p.set_default_timeout(5500)
                try:
                    p.goto(url)
                    p.locator('input[name=ten]').fill('ktra')
                    p.locator('input[name=mat_khau]').fill(password)
                    p.locator('#fvao button[type=submit]').click()
                    p.locator('a[href^="#/ho-so/"]').first.click()
                    p.locator('#c3').wait_for(state='attached')
                    if not p.locator('#c3').is_visible(): p.get_by_role('button',name='Phụ lục',exact=True).click()
                    panel=p.locator('#cuon')
                    panel.wait_for()
                    tabs=p.locator('#tabs [role=tab]')
                    assert tabs.count()>=6,tabs.count()
                    tabs.first.click()
                    p.wait_for_timeout(250)
                    dims=panel.evaluate('e=>[e.scrollWidth,e.clientWidth,e.scrollHeight,e.clientHeight]')
                    panel.evaluate('e=>e.scrollTo(100,260)')
                    p.wait_for_timeout(200)
                    x,y=panel.evaluate('e=>[e.scrollLeft,e.scrollTop]')
                    assert x>0 and (y>0 or dims[2]<=dims[3]),dims
                    upper=p.locator('.sheet-top-scroll')
                    assert upper.count() == 1
                    if upper.count():
                        assert abs(upper.evaluate('e=>e.scrollLeft')-x)<=1
                        tabs.first.focus()
                        p.keyboard.press('ArrowRight')
                        p.wait_for_timeout(200)
                        assert tabs.nth(1).get_attribute('aria-selected')=='true'
                        tabs.first.click()
                        p.wait_for_timeout(200)
                        assert panel.evaluate('e=>[e.scrollLeft,e.scrollTop]')==[x,y]
                    print(w,'OK',tabs.count(),'tabs',dims,'scroll',x,y,'sync',upper.count(),flush=True)
                    assert not errors,errors
                except Exception:
                    print(w,errors,p.locator('body').inner_text()[-350:],flush=True)
                    raise
                finally: p.close()
            b.close()
    finally:
        srv.terminate()
        srv.wait()
