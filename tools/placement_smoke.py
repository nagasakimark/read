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

    p.mouse.click(683,300)
    p.wait_for_function('__app.state',timeout=60000)
    p.wait_for_timeout(400)

    p.wait_for_function('__app.state')

    p.evaluate('window.app=__app')

    p.wait_for_function("app.eng.scene.constructor.name==='IntroScene'")
    p.mouse.click(1270,40)
    def choose():
        p.wait_for_function("__app.eng.scene.constructor.name==='StartChoiceScene'")
        p.evaluate('window.app=__app')
        p.mouse.click(940,310)
        p.wait_for_function('app.eng.scene.placementDemo && app.eng.scene.ui.length>0')
    def answer(correct=True):
        x,y=p.evaluate('''correct=>{
          const s=app.eng.scene;
          const u=s.ui.find(u=>u.idx!==undefined && (u.idx===s.cur.answer)===correct);
          return [u.x+u.w/2,u.y+u.h/2];
        }''',correct)
        p.mouse.click(x,y)
    def reload():
        p.reload()
        p.wait_for_function('window.__app?.eng.scene?.ui.length')
        p.mouse.click(683,300)
    def probe(n):
        print("probe",n)
        p.wait_for_function('n=>{const s=app.eng.scene;return s.cur && !s.placementDemo && s.results.length===n && !s.ui.some(u=>u.st==="right")}',arg=n)
        assert p.evaluate('!app.eng.scene.demoPoint() && app.eng.scene.cur.word!=="cat"')
    def preview():
        p.wait_for_function('app.eng.scene.stepNo===9 && !app.eng.scene.cur')
        assert p.evaluate('!app.state.placed && !Object.keys(app.state.units).length && !Object.keys(app.state.items).length')
    # The part without pictures: made-up words, and spelling after an example.
    def asked(act,demo=False):
        p.wait_for_function('''([act,demo])=>{const s=app.eng.scene;
          return s.cur?.act===act && !!s.placementDemo===demo && !s.speaking && s.ui[0]?.enabled &&
            !s.ui.some(u=>u.st==="right") && (!s.bld || s.bld.slotItems.every(x=>x.filled<0));}''',arg=[act,demo])
        assert not p.evaluate('app.eng.scene.cur.prompt.pic') or demo
        shot('placement-'+act+('-model' if demo else ''))
    def build(correct=True):
        order=p.evaluate('''correct=>{const b=app.eng.scene.bld,used=new Set();
          const o=b.slotItems.map(s=>{const t=b.trayItems.find(t=>t.label===s.label&&!used.has(t.i));used.add(t.i);return t.i});
          return correct?o:[o[1],o[0],...o.slice(2)];}''',correct)
        for i in order:
            x,y=p.evaluate('i=>{const b=app.eng.scene.bld,t=b.trayItems[i];return [t.cx+t.w/2,t.cy+b.slotH/2]}',i)
            p.mouse.click(x,y)
            p.wait_for_timeout(260)
    def no_pictures(spelling=True):
        asked('pseudo'); answer()
        asked('spell-tiles',True); build()
        asked('spell-tiles'); build(spelling)
        if not spelling:
            p.wait_for_function('app.eng.scene.bld?.slotItems.some(s=>s.filled<0) && app.eng.scene.ui.some(u=>u.label==="つぎへ")')
            p.wait_for_timeout(900)
            shot('placement-spelling-miss')
            p.mouse.click(150,555)
            asked('pseudo'); answer()
            p.wait_for_function('app.eng.scene.results.length===6')
        asked('pseudo'); answer()
    p.wait_for_function("app.eng.scene.constructor.name==='StartChoiceScene'")
    shot('start-choice')
    choose()
    shot('placement-model')
    p.wait_for_function('!app.eng.scene.speaking')
    assert p.evaluate('''async()=>{
      const s=app.eng.scene,a=app.audio,play=a.play;
      s.update(30);
      a.play=async()=> 'unavailable';
      const played=await s.coachReplay();
      a.play=play;
      return played===false && !s.speaking && !s.results.length;
    }''')
    for _ in range(3):answer(False)
    p.evaluate('()=>{app.eng.scene.coachReplay()}')
    reload()
    choose()
    answer(False)
    assert p.evaluate('app.eng.scene.placementDemo && !app.eng.scene.results.length')
    answer()
    probe(0)
    shot('placement-check')
    answer(False)
    p.mouse.click(150,555)
    preview()
    print('PASS model and stopping after an error')
    for accept in [False,None,True]:
        reload()
        choose()
        answer()
        for n in range(3):
            probe(n)
            answer()
        probe(3)
        p.mouse.click(150,555)
        if accept is None:       # knows the pictures, not the sounds
            for _ in range(2):
                p.wait_for_function('app.eng.scene.cur && !app.eng.scene.speaking && app.eng.scene.ui[0]?.enabled')
                if p.evaluate('app.eng.scene.placementDemo'):
                    asked('spell-tiles',True); build(); asked('spell-tiles')
                p.mouse.click(150,555); p.wait_for_timeout(500)
            preview()
            assert p.evaluate('app.eng.scene.ui.length===1')
            print('PASS pictures without letter sounds start at the beginning')
            continue
        no_pictures(spelling=accept)
        preview()
        assert p.evaluate('app.eng.scene.ui.length===2')
        shot('placement-result')
        if accept:
            p.mouse.click(970,510)
            p.wait_for_function("app.eng.scene.constructor.name==='HomeScene'")
            assert p.evaluate('app.state.placed.start===4 && !app.state.pendingStart')
            reload()
            p.wait_for_function("window.__app.eng.scene.constructor.name==='HomeScene'")
            assert p.evaluate('__app.state.placed.start===4')
    assert not errors
    print('PASS reading confirmed without pictures, with and without a spelling miss')
    print('PASS interrupted preview, explicit acceptance and saved start')
    b.close()
server.shutdown()
