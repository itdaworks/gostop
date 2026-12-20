"""Local Chromium smoke test for the packaged game and offline app. Requires Playwright."""
import os
from pathlib import Path
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading
from playwright.sync_api import sync_playwright
if 'LOCALAPPDATA' in os.environ:
    local=Path.home()/'AppData/Local/ms-playwright'
    if local.exists(): os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH',str(local))
class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map, '.mjs':'text/javascript'}
    def log_message(self,*a): pass
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='www'))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%s/'%server.server_port
Path('.checks').mkdir(exist_ok=True)
with sync_playwright() as p:
    b=p.chromium.launch()
    errors=[]
    for portable in [False, True]:
        ctx=b.new_context(has_touch=True,viewport={'width':1280,'height':800},is_mobile=True)
        page=ctx.new_page()
        page.set_default_timeout(7000)
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script('''{
          const nativeTimeout=window.setTimeout.bind(window)
          window.setTimeout=(cb,ms,...rest)=>nativeTimeout(cb,ms>200 ? ms/10 : ms,...rest)
        }''')
        page.goto(Path('Matgo.html').resolve().as_uri() if portable else url)
        assert not errors,errors
        def tap(a):
            root=page.locator('#panel[open]') if page.locator('#panel[open]').count() else page.locator('#table')
            root.locator('[data-action="'+a+'"]').first.tap()
        def state():
            return page.evaluate("JSON.parse(localStorage.getItem('woorijip-match-v1'))")
        assert state()['game'] is None
        assert page.locator('[data-action="continue"]').is_disabled()
        tap('settings')
        tap('help')
        tap('settings')
        tap('back')
        tap('start')
        page.locator('.hand .card').first.wait_for()
        assert page.locator('.hand .card').count()==10
        def check_deck():
            assert page.evaluate("""async () => {
              const cards = [...document.querySelectorAll('.hand img.face')]
              if (new Set(cards.map(f => f.src)).size !== 10) return false
              await Promise.all(cards.map(f => f.decode()))
              return cards.every(f => f.naturalWidth > 0 && f.naturalHeight > 0)
            }""")
        check_deck()
        if not portable:
            page.wait_for_function('!!navigator.serviceWorker.controller')
            ctx.set_offline(True)
            page.reload()
            tap('continue')
            assert page.locator('.hand .card').count()==10
            check_deck()
            assert page.evaluate("""async()=>{
              const {faces}=await import('./cards.mjs')
              if(new Set(faces).size!==48)return false
              for(const file of faces){
                const img=new Image()
                img.src=file
                await img.decode()
                const r=await fetch(file)
                const svg=await r.text()
                if(!file.endsWith('.svg') || !svg.includes('<path ') || svg.includes('<image'))return false
              }
              return true
            }""")
            assert page.evaluate("""async()=>{const r=await fetch('./sounds/ttadak.wav',{headers:{Range:'bytes=0-9'}});return r.status===206&&(await r.arrayBuffer()).byteLength===10}""")
            page.evaluate("""async()=>{const ctx=new AudioContext();for(const r of await (await caches.open((await caches.keys())[0])).keys())if(r.url.endsWith('.wav'))await ctx.decodeAudioData(await (await fetch(r.url)).arrayBuffer())}""")
        tap('menu')
        page.screenshot(path='.checks/menu.jpg')
        tap('settings')
        page.locator('select[data-key="rate"]').select_option('500')
        tap('back')
        tap('home')
        game=state()['game']
        tap('start')
        tap('back')
        assert game==state()['game']
        tap('continue')
        tap('menu')
        tap('reset')
        tap('back')
        tap('close')
        tap('hand0')
        assert state()['game']['phase']=='play'
        tap('hand0')
        page.reload()
        checkpoint=state()
        assert checkpoint['rate']==500
        page.wait_for_timeout(450)
        assert state()==checkpoint
        tap('continue')
        for i in range(140):
            page.wait_for_timeout(65)
            s=state()
            g=s['game']
            if page.locator('dialog[open]').count():
                if g['phase']=='end':break
                if g['phase']=='offer':tap('plain')
                elif g['phase']=='cup':tap('double')
                elif g['phase']=='ask':tap('stop')
                elif 'pick' in g['phase']:page.locator('.options button').first.tap()
            elif g['turn']==0 and g['phase']=='play':
                if len(g['hands'][0])==5:
                    page.wait_for_timeout(460)
                    page.screenshot(path='.checks/mid.jpg')
                    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth+1')
                    assert page.locator('.rack .card').first.bounding_box()['height'] > 60
                tap('hand0')
                tap('hand0')
            assert not errors,errors
        assert g['phase']=='end',g
        assert s['wins']+s['draws']+s['losses']==1
        assert abs(s['balance']-10000000)==500*g['result']['total']
        page.screenshot(path='.checks/result.jpg')
        tap('details')
        assert page.locator('.score-side').count()==2
        tap('back')
        assert state()==s
        tap('review')
        tap('result')
        tap('home')
        page.reload()
        assert state()['balance']==s['balance']
        assert page.locator('[data-action="continue"]').is_disabled()
        tap('start')
        assert state()['game']['result']==None
        tap('menu')
        tap('home')
        tap('exit')
        tap('close')
        page.evaluate("window.close=()=>{window.attemptedExit=true}")
        tap('exit')
        tap('quit')
        assert page.evaluate('window.attemptedExit')
        tap('close')
        assert page.locator('[data-action="continue"]').is_enabled()
        print('PASS', 'portable' if portable else 'offline PWA',s['balance'])
        ctx.close()
    b.close()
server.shutdown()

