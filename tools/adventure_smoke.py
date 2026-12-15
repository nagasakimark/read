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
    p=b.new_page(viewport={'width':1366,'height':598},service_workers='block')
    errors=[]
    p.on('pageerror',lambda e: (print(e.stack),errors.append(e.stack)))
    p.on('requestfailed',lambda req:print('failed',req.url))
    p.on("console",lambda m: print(m.text[:350]) if m.type=='error' else None)
    p.set_default_timeout(15000)
    p.goto('http://127.0.0.1:%d/'%server.server_port)
    p.wait_for_function('window.__app && __app.eng.scene.ui.length')
    p.mouse.click(683,300)
    p.wait_for_timeout(850)
    p.mouse.click(255,250)
    p.wait_for_function('__app.state')
    p.evaluate("""()=>{window.app=__app;app.state.seenIntro=true;app.state.settings.unlockAll=true;app.goHome()}""")
    def shot(name):
        p.wait_for_timeout(500)
        if errors:raise Exception(errors[0])
        if os.getenv('SHOTS'):p.screenshot(path=os.path.join(os.environ['SHOTS'],name+'.png'))
    shot('home')
    p.mouse.click(1040,46)
    shot('shelf')
    p.mouse.click(220,200)
    p.wait_for_function("app.eng.scene.book")
    p.mouse.click(46,38)
    p.wait_for_timeout(500)
    p.evaluate('app.audio.muted=true')
    p.mouse.click(210,300)
    p.wait_for_function('app.eng.scene.failed')
    p.mouse.click(684,270)
    assert p.evaluate('app.eng.scene.index===0 && !app.eng.scene.ready')
    p.mouse.click(1270,45)
    p.wait_for_function('app.eng.scene.ready')
    p.mouse.click(50,40)
    p.wait_for_timeout(500)
    for name,x,y in [('hop',210,300),('pond',348,450),('trail',913,280),('race',1152,450)]:
        p.mouse.click(x,y)
        shot(name)
        print(name,p.evaluate('app.eng.scene.id'),flush=True)
        if name=='pond':
            p.mouse.click(338,200)
            p.wait_for_function('app.eng.scene.ready')
            wrong=p.evaluate('''()=>{const s=app.eng.scene;return s.ui.find(u=>u.g&&u.g!==s.prompt.g).x+110}''')
            p.mouse.click(wrong,450)
            j=p.evaluate('''()=>{const s=app.eng.scene;return s.rounds.findIndex(q=>q.g!==s.prompt.g)}''')
            p.mouse.click(338+230*j,200)
            p.wait_for_function('app.eng.scene.ready')
            assert p.evaluate('''()=>{const s=app.eng.scene;return !s.ui.find(u=>u.g===s.prompt.g).bad}''')
        for i in range(32):
            if p.evaluate('app.eng.scene.finished'):break
            if name=='pond':
                j=p.evaluate('app.eng.scene.rounds.findIndex(q=>!q.saved)')
                p.mouse.click(338+230*j,200)
            p.wait_for_function('app.eng.scene.ready || app.eng.scene.failed')
            assert not p.evaluate('app.eng.scene.failed')
            x1,y1=p.evaluate("""()=>{const s=app.eng.scene,u=s.ui.find(u=>u.g===s.prompt.g);return [u.x+110,u.y+50]}""")
            p.mouse.click(x1,y1)
            p.wait_for_function('!app.eng.scene.move')
            if errors:raise Exception(errors[0])
        assert p.evaluate('app.eng.scene.finished && app.eng.scene.rounds.length-app.eng.scene.score') == int(name=='pond') and p.evaluate('app.eng.scene.finished')
        p.mouse.click(680,400)
        shot('return')
    print(p.evaluate('app.state.town'))
    # Use the real lesson runner, skip a book without taps, then verify two independent checks.
    p.evaluate('''async()=>{
        const {LessonScene}=await import('./src/game/lesson.js');
        window.__forceSteps=[{type:'story',story:'s1a',read:1},{type:'close'}];
        const lesson=app.C.units.find(u=>u.id===1).lessons[0];
        app.eng.go(new LessonScene(app,lesson));
    }''')
    def button(cond):
        code='app.eng.scene.ui.find(u=>u.enabled!==false && ('+cond+'))'
        p.wait_for_function('!!'+code)
        x,y=p.evaluate('()=>{const u='+code+';return [u.x+u.w/2,u.y+u.h/2]}')
        p.mouse.click(x,y)
        p.wait_for_timeout(650)
    button("u.icon==='book'")
    shot('book')
    for _ in range(3):button("u.icon==='fwd'")
    button("u.icon==='check'")
    for _ in range(2):
        p.wait_for_function('app.eng.scene.cur?.independent')
        button("u.idx===app.eng.scene.cur.answer")
        p.wait_for_timeout(950)
    p.wait_for_function('app.state.units[1]?.stories.s1a?.decoded')
    assert not errors,errors
    print('Book checks passed')
    p.evaluate('''async()=>{
      delete window.__forceSteps;
      const {LessonScene}=await import('./src/game/lesson.js');
      const s=new LessonScene(app,app.C.lessons.L1_1);
      s.introduced=new Set(['s','a']);
      app.eng.go(s);
      s.excursion({act:'listen-pick',gpc:'s'});
    }''')
    p.wait_for_function('app.eng.scenes.length===2')
    p.mouse.click(52,46)
    p.wait_for_function('app.eng.scenes.length===1')
    assert not errors,errors
    print('Lesson resumed')
    b.close()
server.shutdown()
