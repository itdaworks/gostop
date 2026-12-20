"""Check actual playback on a touch device, including a cached, offline launch."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
import os, threading, wave

if 'LOCALAPPDATA' in os.environ:
    os.environ.setdefault('PLAYWRIGHT_BROWSERS_PATH',str(Path.home()/'AppData/Local/ms-playwright'))

class Handler(SimpleHTTPRequestHandler):
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.mjs':'text/javascript'}
    def log_message(self,*args):pass

lengths={}
for file in Path('www').glob('*/*.wav'):
    with wave.open(str(file)) as w:
        assert w.getframerate()==44100 and w.getnchannels()==1
        lengths[file.stem]=w.getnframes()/44100
assert len(lengths)==32

with ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory='www')) as server, sync_playwright() as pw:
    threading.Thread(target=server.serve_forever,daemon=True).start()
    browser=pw.chromium.launch()
    for url in ['http://127.0.0.1:%d/'%server.server_port, Path('Matgo.html').resolve().as_uri()]:
        context=browser.new_context(has_touch=True,viewport={'width':1280,'height':800})
        page=context.new_page()
        page.set_default_timeout(7000)
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.add_init_script("""{
          window.played=[]
          const start=AudioBufferSourceNode.prototype.start
          AudioBufferSourceNode.prototype.start=function(...args){
            const event={duration:this.buffer.duration,start:this.context.currentTime}
            played.push(event)
            this.addEventListener('ended',()=>event.end=this.context.currentTime)
            return start.apply(this,args)
          }
        }""")
        page.goto(url)
        if url.startswith('http'):
            page.wait_for_function('!!navigator.serviceWorker.controller')
            context.set_offline(True)
            page.reload()
            assert page.evaluate("""async()=> (await (await caches.open((await caches.keys())[0])).keys())
              .filter(r=>r.url.endsWith('.wav')).length""")==32
        def tap(action):
            page.locator('[data-action="'+action+'"]:visible').last.tap()
        def count(name,n=1):
            page.wait_for_function('([seconds,n])=>played.filter(p=>Math.abs(p.duration-seconds)<.0001).length>=n',arg=[lengths[name],n])
        tap('start')
        count('start')
        count('shuffle')
        count('deal',4)
        tap('mute')
        page.wait_for_function('played.every(p=>p.end!==undefined)')
        n=page.evaluate('played.length')
        tap('hand0')
        page.wait_for_timeout(120)
        assert page.evaluate('played.length')==n
        tap('mute')
        count('tap')
        tap('menu')
        tap('home')
        page.evaluate('played=[]')
        tap('continue')
        page.wait_for_timeout(160)
        assert page.evaluate('played.length')==0
        tap('hand0')
        count('tap')
        tap('menu')
        if url.startswith('http'):
            page.evaluate("""async()=>{played=[];const a=await import('./audio.mjs')
                a.say('stop');a.say('win')}""")
            count('win')
            assert page.evaluate('played.length===2 && played[0].end<=played[1].start && played[0].end-played[0].start>1.1')
        assert not errors,errors
        print('PASS new game, mute, resume and audio playback',url.split(':')[0])
        context.close()
    browser.close()
    server.shutdown()
