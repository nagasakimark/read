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

    p.evaluate('''async()=>{
      const {LessonScene}=await import('./src/game/lesson.js');
      app.state.seenActs??={};
      app.state.seenActs['read-match']=1;
      const scene=new LessonScene(app,{unit:6,kind:'lesson'});
      window.finished=false;
      scene.run=async function(){
        this.outing='skip';
        await this.runQuestions({type:'readmatch',n:1,focus:[]});
        window.finished=true;
      };
      app.eng.go(scene);
    }''')
    def pick(right):
        p.wait_for_function('app.eng.scene.cur?.word && !app.eng.scene.speaking')
        x,y,word,choice=p.evaluate('''right=>{
          const s=app.eng.scene;
          const u=s.ui.find(u=>u.idx!==undefined && (u.idx===s.cur.answer)===right);
          return [u.x+u.w/2,u.y+u.h/2,s.cur.word,s.cur.options[u.idx].word];
        }''',right)
        p.mouse.click(x,y)
        return word,choice
    old,wrong=pick(False)
    p.wait_for_function('app.eng.scene.coachReplay && !app.eng.scene.speaking')
    shot('compare-pictures')
    log=p.evaluate('app.audio.log.slice(-2)')
    print(old,wrong,log)
    assert log==['w:'+wrong,'w:'+old]
    pick(True)
    p.wait_for_function('w=>app.eng.scene.cur?.word && app.eng.scene.cur.word!==w && !app.eng.scene.speaking',arg=old)
    assert not p.evaluate('!!app.eng.scene.demoPoint()')
    pick(True)
    p.wait_for_function('window.finished')
    assert p.evaluate('app.eng.scene.results')==[False,True]
    assert not errors
    print('PASS picture correction, fresh example and first-try scoring')
    b.close()
