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
    b=pw.chromium.launch(channel=os.getenv("BROWSER_CHANNEL","chrome"),args=['--autoplay-policy=no-user-gesture-required'])
    p=b.new_page(viewport={'width':854,'height':400},has_touch=True,service_workers='block')
    errors=[]
    p.on('pageerror',lambda e: (print(e.message,e.stack),errors.append(e.message)))
    p.on('requestfailed',lambda req:print('failed',req.url))
    p.on("console",lambda m: print(m.text[:350]) if m.type=='error' else None)
    p.set_default_timeout(30000)
    p.goto('http://127.0.0.1:%d/'%server.server_port)
    p.wait_for_function('window.__app?.eng.scene?.ui.length')
    def shot(name):
        print(name,flush=True)
        p.wait_for_timeout(500)
        if errors:raise Exception(errors[0])
        if os.getenv('SHOTS'):p.screenshot(path=os.path.join(os.environ['SHOTS'],name+'.png'))

    # Convert 1366x598 stage points to a letterboxed landscape touch screen.
    def tap(x,y):
        p.touchscreen.tap(x*854/1366,(y-299)*854/1366+200)
    tap(320,460)
    p.wait_for_function('__app.state')
    p.evaluate("window.app=__app; app.state.settings.unlockAll=true;app.state.gameGuides={hop:true,race:true};app.goHome()")
    p.wait_for_timeout(500)
    for name,x,y in [('hop',237,224),('trail',1129,224),('race',1129,455),('pond',237,455)]:
        p.wait_for_function('app.eng.scene.play_')
        tap(x,y)
        if name=='race':
            p.wait_for_function('app.eng.scene.ready')
            shot('race')
            for i in range(36):
                p.wait_for_function('app.eng.scene.ready||app.eng.scene.finished')
                if p.evaluate('app.eng.scene.finished'):break
                x=p.evaluate('()=>{const s=app.eng.scene;return s.ui.find(u=>u.g===s.prompt.g).x+18}')
                tap(x,510)
                if i in (5,9):shot('stroke'+str(i))
            p.wait_for_function('app.eng.scene.finished')
            assert p.evaluate('app.eng.scene.boats[1].a===app.eng.scene.length')
            assert p.evaluate('app.eng.scene.score===5')
            shot('rank')
            tap(680,500)
            p.wait_for_function('app.eng.scene.ready&&app.eng.scene.index===0')
            tap(56,39)
        if name=='pond':
            for i in range(5):
                p.wait_for_function('i=>app.eng.scene.index===i&&app.eng.scene.flock.heard',arg=i)
                if i==0:
                    shot('pond')
                    tap(*p.evaluate('()=>{const f=app.eng.scene.flock,p=f.now.ponds.find(p=>p!==f.goal);return [p.x,p.y]}'))
                    p.wait_for_function('app.eng.scene.current.miss')
                    shot('retry')
                    p.wait_for_function('!app.eng.scene.flock.telling')
                tap(*p.evaluate('()=>{const p=app.eng.scene.flock.goal;return [p.x,p.y-145]}'))
                shot('pond'+str(i))
            p.wait_for_function('app.eng.scene.finished')
            assert p.evaluate('app.eng.scene.score===4')
            tap(680,408)
        if name=='hop':
            p.wait_for_function('app.eng.scene.ready')
            frame=p.frame_locator('iframe')
            frame.locator('#btnPause').tap()
            frame.locator('#btnResume').tap()
            frame.locator('#btnSlow').tap()
            p.wait_for_function('app.eng.scene.ready')
            frame.locator('#btnListen').tap()
            shot('pond-start')
            for i,correct in enumerate([False]+[True]*10):
                p.wait_for_function('''()=>{const g=document.querySelector('iframe').contentWindow.__G;return g.accept&&g.rows[g.rowIdx].stones.some(s=>s.correct&&s.hit)}''')
                p.wait_for_timeout(350)
                coords=p.evaluate('''ok=>{const f=document.querySelector('iframe').contentWindow,g=f.__G,canvas=f.document.querySelector('canvas'),r=canvas.getBoundingClientRect(),h=g.rows[g.rowIdx].stones.find(s=>s.correct===ok).hit;return [r.x+(h.x0+h.x1)/2*r.width/canvas.offsetWidth,r.y+(h.y0+h.y1)/2*r.height/720]}''',correct)
                p.touchscreen.tap(*coords)
                if i==0:shot('missed-pad')
            p.wait_for_function("document.querySelector('iframe')?.contentWindow.__G.finished")
            shot('flower')
            p.wait_for_function('app.eng.scene.finished')
            assert p.evaluate('app.eng.scene.score===9')
            tap(680,408)
        if name=='trail':
            p.wait_for_function('app.eng.scene.dash')
            tap(600,400)
            shot('jump')
            for i in range(10):
                p.wait_for_function('i=>{const s=app.eng.scene;return s.finished||(s.index===i&&s.dash.mode==="glide"&&s.dash.heard&&s.dash.up.t>.6)}',arg=i,timeout=30000)
                if p.evaluate('app.eng.scene.finished'):break
                coords=p.evaluate('''async i=>{const {spots}=await import('./src/game/dash.js');const q=app.eng.scene.current;return spots(q.choices.length)[q.choices.findIndex(g=>(g===q.g)===(i!==0))]}''',i)
                if i==2:shot('fruit')
                tap(*coords)
                if not i:shot('wrong-fruit')
            p.wait_for_function('app.eng.scene.finished')
            assert p.evaluate('app.eng.scene.score===8 && app.eng.scene.rounds.length===9')
            tap(680,408)
        p.wait_for_function('app.eng.scene.play_')
        print('PASS',name,flush=True)
    assert not errors
    b.close()
server.shutdown()
