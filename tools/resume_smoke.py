"""Run from repository root with Python Playwright and Chrome."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
import os

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass

ThreadingHTTPServer.request_queue_size=128
server=ThreadingHTTPServer(('127.0.0.1',0), Handler)
Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    b=pw.chromium.launch(channel="chrome",args=['--autoplay-policy=no-user-gesture-required'])
    p=b.new_page(viewport={'width':1366,'height':598},service_workers='allow' if os.getenv('OFFLINE') else 'block')
    errors=[]
    p.on('pageerror',lambda e: (print(e.message,e.stack),errors.append(e.message)))
    p.on('requestfailed',lambda req:print('failed',req.url))
    p.on("console",lambda m: print(m.text[:350]) if m.type=='error' else None)
    p.set_default_timeout(15000)
    p.goto('http://127.0.0.1:%d/'%server.server_port)
    p.wait_for_function('window.__app?.eng.scene?.ui.length')
    if os.getenv('OFFLINE'):
        p.wait_for_function('!!navigator.serviceWorker.controller',timeout=250000)
        # Every clip, so any activity can be opened. selfstudy_smoke.py covers going offline early.
        p.evaluate('''async()=>{
          const want=Object.keys(await (await fetch('audio/sums.json')).json()).length;
          while((await (await caches.open('lre-audio')).keys()).length<want)await new Promise(r=>setTimeout(r,500));
        }''')
        p.context.set_offline(True)
        p.reload()
        p.wait_for_function('window.__app?.eng.scene?.ui.length')
        print('Offline cache ready')
    def shot(name):
        p.wait_for_timeout(500)
        if errors:raise Exception(errors[0])
        if os.getenv('SHOTS'):p.screenshot(path=os.path.join(os.environ['SHOTS'],name+'.png'))
    shot('title')
    p.mouse.click(683,300)
    p.wait_for_function('__app.state',timeout=60000)
    p.wait_for_timeout(400)
    p.wait_for_function('__app.state')
    shot('intro')
    p.evaluate('window.app=__app')
    p.mouse.click(1260,40)
    p.wait_for_function('app.eng.scene.constructor.name==="StartChoiceScene"')
    p.mouse.click(310,250)
    p.wait_for_function('app.eng.scene.play_')
    shot('start')
    p.mouse.click(650,300)
    p.wait_for_function('app.eng.scene.steps')
    shot('lesson')
    p.wait_for_function("app.eng.scene.cur?.act==='same-different' && app.eng.scene.ui[0].enabled")
    before=p.evaluate('app.audio.log.length')
    p.mouse.click(890,150)
    p.wait_for_function('n=>app.audio.log.length>=n+2 && !app.eng.scene.speaking',arg=before)
    def answer(correct):
        x,y=p.evaluate('''correct=>{
          const s=app.eng.scene,b=s.ui.find(u=>u.idx!=null && (u.idx===s.cur.answer)===correct);
          return [b.x+b.w/2,b.y+b.h/2];
        }''',correct)
        p.mouse.click(x,y)
    for i in range(5):
        p.wait_for_function("i=>app.eng.scene.cur?.act==='same-different' && app.eng.scene.ui[0].enabled && app.eng.scene.stepFrac===i/5",arg=i)
        answer(True)
        p.wait_for_timeout(900)
    p.wait_for_function("app.eng.scene.cur?.act==='syllable'")
    assert p.evaluate('app.state.bookmark.step===1')
    p.mouse.click(45,37)
    p.wait_for_function("app.eng.scene.play_")
    p.wait_for_timeout(500)
    p.reload()
    p.wait_for_function('window.__app?.eng.scene?.ui.length')
    p.mouse.click(683,300)
    p.wait_for_function('__app.eng.scene.play_')
    p.evaluate('window.app=__app')
    p.mouse.click(650,300)
    p.wait_for_function("app.eng.scene.cur?.act==='syllable'")
    assert p.evaluate('app.eng.scene.stepNo===1')
    shot('resumed')
    print('PASS resume at second activity after reload')
    p.evaluate("app.eng.scene.activeFrom=-1e9")
    p.wait_for_function('app.eng.scene.ui[0].enabled')
    answer(True)
    p.wait_for_function("app.eng.scene.stopped==='time'")
    p.wait_for_timeout(600)
    assert p.evaluate("!Object.keys(app.state.units[0].lessonsDone).length")
    assert not errors,errors
    print('PASS time does not complete the lesson')
    b.close()
server.shutdown()
