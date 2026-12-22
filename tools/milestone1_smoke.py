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
      const {planLesson}=await import('./src/learn/lessonplan.js');
      window.lessonPart=(unit,type,skill)=>{
        const l=app.C.unitById[unit].lessons.find(l=>planLesson(app.C,app.state,l,app.rng).some(s=>
          s.type===type&&(s.gpc===skill||s.pats?.includes(skill)||s.skills?.includes(skill)||s.pack===skill)));
        const scene=new LessonScene(app,l);
        scene.run=async function(){
          this.outing='skip';
          const step=this.steps.find(s=>s.type===type&&(s.gpc===skill||s.pats?.includes(skill)||s.skills?.includes(skill)||s.pack===skill));
          if(type==='meet')return this.meet(step);
          if(type==='revisit')step.skills=[skill];
          window.finished=false;
          await this.runQuestions(step);
          window.finished=true;
        };
        app.eng.go(scene);
      };
    }''')
    for unit,g in [(5,'ff'),(17,'ee'),(23,'a_e')]:
        p.evaluate('a=>lessonPart(...a)',[unit,'meet',g])
        p.wait_for_function('app.eng.scene.ui.at(-1)?.enabled && !app.eng.scene.speaking')
        assert p.evaluate('app.eng.scene.ui.filter(u=>u.y===322).length')==3
        shot('intro-'+g)
    def answer():
        x,y=p.evaluate('''()=>{
          const s=app.eng.scene,u=s.ui.find(u=>u.idx===s.cur.answer);
          return [u.x+u.w/2,u.y+u.h/2];
        }''')
        p.mouse.click(x,y)
    for unit,kind,target in [(5,'minpair','cp_r_l'),(16,'patterns','ed_t$'),(36,'patterns','af:double')]:
        p.evaluate('a=>lessonPart(...a)',[unit,kind,target])
        p.wait_for_function('app.eng.scene.cur?.model && !app.eng.scene.speaking')
        if unit==16:
            assert p.evaluate('app.eng.scene.ui[0].x+app.eng.scene.ui[0].w<500')
        shot('model-'+str(unit))
        answer()
        p.wait_for_function('app.eng.scene.cur && !app.eng.scene.demo && !app.eng.scene.speaking')
        assert p.evaluate('app.eng.scene.results.length===0')
        answer()
        p.wait_for_function('window.finished')
        assert p.evaluate('app.eng.scene.results')==[True]
    p.evaluate("lessonPart(37,'revisit','pat:af:double')")
    p.wait_for_function('app.eng.scene.cur && !app.eng.scene.speaking')
    assert p.evaluate('!app.eng.scene.demo && app.eng.scene.cur.word==="hopping"')
    shot('review-37')
    answer()
    p.wait_for_function('window.finished')
    assert not errors
    print('PASS introduction cards, contrast, ending, spelling rule and next-unit review')
    b.close()
server.shutdown()
