"""Exercise real service-worker changes on a project subpath with Chromium."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from tempfile import TemporaryDirectory
from playwright.sync_api import sync_playwright
import os, re, shutil, subprocess, sys, threading, zipfile

if 'LOCALAPPDATA' in os.environ:
    os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH',str(Path.home()/'AppData/Local/ms-playwright'))
requests=[]
class Server(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript'}
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory=str(root),**kwargs)
    def log_message(self,*args):pass
    def do_GET(self):
        requests.append(self.path)
        if 'If-Modified-Since' in self.headers:del self.headers['If-Modified-Since']
        super().do_GET()

with TemporaryDirectory() as temp, sync_playwright() as pw:
    root=Path(temp)
    site=root/'gostop'
    shutil.copytree('www',root/'www')
    for f in ['pack.mjs','worker-source.js']:shutil.copy(f,root)
    def deploy(tag,broken=False):
        source=Path('www/cards/12-4.svg').read_text(encoding='utf8')
        card=root/'www/cards/12-4.svg'
        card.write_bytes(source.replace('</svg>',f'<desc>{tag}</desc></svg>').encode())
        release=subprocess.check_output(['node','pack.mjs'],cwd=root,text=True).strip()
        shutil.copytree(root/'www',site,dirs_exist_ok=True)
        if broken:(site/'cards/12-4.svg').write_text('wrong response')
        return release
    server=ThreadingHTTPServer(('127.0.0.1',0),Server)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url='http://127.0.0.1:%s/gostop/'%server.server_port
    b=pw.chromium.launch()
    ctx=b.new_context(viewport={'width':1280,'height':800},has_touch=True)
    page=ctx.new_page()
    page.set_default_timeout(15000)
    def wait_until(predicate):
        for _ in range(150):
            if page.evaluate(predicate):return
            page.wait_for_timeout(100)
        raise AssertionError(predicate)
    def tap(action):
        page.locator('[data-action="'+action+'"]:visible').last.tap()
    def state():
        return page.evaluate("JSON.parse(localStorage.getItem('woorijip-match-v1'))")
    def version(release):
        page.locator('meta[name="matgo-version"][content="'+release+'"]').wait_for(state='attached')
        page.locator('[data-action="start"]').wait_for()
        page.wait_for_function('!!navigator.serviceWorker.controller')
    def trigger():
        page.evaluate("window.dispatchEvent(new Event('online'))")
    def check_card(tag):
        assert tag in page.evaluate("fetch('./cards/12-4.svg').then(r=>r.text())")
    if len(sys.argv)>1:
        with zipfile.ZipFile(sys.argv[1]) as old:old.extractall(site)
        page.goto(url)
        page.wait_for_function('!!navigator.serviceWorker.controller')
        tap('settings')
        page.locator('select[data-key="rate"]').select_option('500')
        tap('back')
        tap('start')
        oldsave=state()
        legacy=page.locator('meta[name="matgo-version"]').count()==0
        tap('menu')
        tap('home')
        shutil.copytree('www',site,dirs_exist_ok=True)
        actual=re.search(r'content="(\d+\.\d+\.\d+-[\da-f]+)"', (site/'index.html').read_text(encoding='utf8'))[1]
        page.reload()
        wait_until("async()=> (await caches.keys()).some(k=>k.endsWith(':"+actual+"')) && !(await caches.keys()).some(k=>k.startsWith('matgo-'))")
        if legacy:page.reload()
        version(actual)
        assert state()==oldsave
        print('PASS legacy migration and save')
    else:
        shutil.copytree('www',site)
        page.goto(url)
        page.wait_for_function('!!navigator.serviceWorker.controller')
    requests.clear()
    first=deploy('update-home')
    page.reload()
    version(first)
    check_card('update-home')
    print('PASS startup and automatic home reload')
    tap('settings')
    assert first in page.locator('dialog').inner_text()
    page.locator('select[data-key="rate"]').select_option('500')
    tap('back')
    tap('continue' if state()['game'] else 'start')
    saved=state()
    assert saved['rate']==500
    requests.clear()
    second=deploy('during-match')
    trigger()
    wait_until("async ()=>(await navigator.serviceWorker.getRegistration()).waiting?.state==='installed'")
    assert page.locator('.hand .card').count()==10 and state()==saved
    check_card('update-home')
    assert not any('/cards/' in req and '/12-4.svg' not in req for req in requests)
    tap('menu')
    tap('home')
    version(second)
    assert saved==state()
    check_card('during-match')
    print('PASS staged update, unchanged assets reused, no mid-game reload, game and settings retained')
    tap('settings')
    third=deploy('bad-then-good',True)
    trigger()
    page.get_by_text('나중에 업데이트를 다시 확인해요',exact=False).wait_for()
    ctx.set_offline(True)
    page.reload()
    version(second)
    check_card('during-match')
    assert state()==saved
    print('PASS invalid download rejected, previous release usable offline')
    deploy('bad-then-good')
    ctx.set_offline(False)
    version(third)
    check_card('bad-then-good')
    assert saved==state()
    print('PASS reconnect, automatic retry and activation')
    b.close()
    server.shutdown()
    server.server_close()

