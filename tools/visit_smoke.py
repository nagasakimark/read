"""Run from repository root with Python Playwright and Chrome.
Leave and return in the middle of lessons, with real reloads and saves."""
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
    b=pw.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required'])
    p=b.new_page(viewport={'width':1366,'height':598},service_workers='block')
    errors=[]
    p.on('pageerror',lambda e:errors.append(e.message))
    p.set_default_timeout(20000)
    url='http://127.0.0.1:%d/'%server.server_port
    def load(make=False):
        p.goto(url)
        p.wait_for_function('window.__app?.eng.scene?.ui.length')
        p.mouse.click(683,300)
        p.wait_for_function('__app.C && (__app.eng.scene.profiles!==undefined || __app.eng.scene.play_)')
        p.evaluate('''async make=>{
          window.app=__app;
          app.audio.play=async()=> 'played';
          window.M=await import('/src/learn/mastery.js');
          window.L=await import('/src/learn/lessonplan.js');
          window.LS=(await import('/src/game/lesson.js')).LessonScene;
          if(!make)return;
          const rec=await app.store.create('green');
          rec.state.seenIntro=true;
          for(const a of ['listen-pick','recall-flash','blend-choose','spell-tiles','pseudo','dictation','read-match','word-chain','heart-build','tricky-choose','minimal-pair'])(rec.state.seenActs??={})[a]=1;
          let t=Date.now()-60*3600e3;
          for(const u of [0,1,2])M.skipUnit(rec.state,u,t);
          for(const g of ['s','a','t','m','p','i','n'])for(let i=0;i<4;i++)
            M.record(rec.state,'gpc:'+g,'gpc',{ok:i<2||g!=='m',ev:'recall',act:'recall-flash',opts:4,t:t+=1000});
          app.select(rec);
        }''',make)
        p.wait_for_function('app.eng.scene.play_ || app.eng.scene.profiles===undefined')
    # Stop at each step's door instead of answering questions one by one.
    def play(spec,stop=None,minutes=0):
        p.evaluate('''([spec,stop,minutes])=>{
          const s=new LS(app,spec==='practice'?L.practiceSpec(3):app.C.lessons[spec]);
          window.ran=[];
          const step=async st=>{ran.push(st.type);if(s.stepNo===stop){s.onHold=true;await new Promise(()=>{});}};
          s.runQuestions=step; s.meet=async()=>{}; s.heartIntro=async()=>{}; s.concept=step; s.story=step;
          s.startedAt-=minutes*60000;
          app.eng.go(s);
        }''',[spec,stop,minutes])
    mark='app.state.bookmark'
    for spec in ['L3_1','L3_3','practice']:
        load(True)
        play(spec,3); p.wait_for_function('app.eng.scene.onHold')
        plan=p.evaluate(mark+'.plan')
        p.wait_for_timeout(600)              # saved without leaving politely
        load()
        assert p.evaluate(mark+'.step')==3
        # Same day: exactly the same steps, from the same place.
        play(spec,3); p.wait_for_function('app.eng.scene.onHold')
        assert p.evaluate('ran.length')==1 and p.evaluate(mark+'.plan')==plan,spec
        # Next day: a warm-up comes first and nothing is dropped.
        p.evaluate('async()=>{app.state.bookmark.at-=24*3600e3;await app.save(true)}')
        load(); play(spec)
        p.wait_for_function('app.eng.scene.stepNo===app.eng.scene.steps.length && app.eng.scene.ui.length')
        ran=p.evaluate('ran'); rest=p.evaluate('p=>JSON.parse(p).slice(3).filter(s=>s.type!=="close").map(s=>s.type)',plan)
        assert ran[0] in ('retrieval','revisit') and ran[-len(rest):]==rest,(spec,ran,rest)
        assert not p.evaluate(mark)
        print('PASS leave and return',spec,'same day and next day')
    # A long absence begins the lesson again. Earlier evidence stays.
    load(True); play('L3_1',4); p.wait_for_function('app.eng.scene.onHold')
    p.evaluate('async()=>{app.state.bookmark.at-=30*24*3600e3;await app.save(true)}')
    items=p.evaluate('JSON.stringify(app.state.items)')
    load(); play('L3_1',0); p.wait_for_function('app.eng.scene.onHold')
    assert p.evaluate(mark+'.step')==0 and p.evaluate('JSON.stringify(app.state.items)')==items
    print('PASS a month away restarts the lesson and keeps the evidence')
    # The visit ends between activities once ten minutes are used.
    load(True); play('L3_3',None,9.9)
    p.wait_for_function("app.eng.scene.stopped==='time' && app.eng.scene.ui.length")
    assert p.evaluate('ran.length')==1 and p.evaluate(mark+'.step')==1
    assert p.evaluate('app.eng.scene.stepNo')==1
    assert not p.evaluate("app.state.units[3]?.lessonsDone?.L3_3")
    p.wait_for_timeout(900)
    if os.getenv('SHOTS'):p.screenshot(path=os.path.join(os.environ['SHOTS'],'visit-end.png'))
    p.mouse.click(780,520); p.wait_for_function('app.eng.scene.play_'); p.wait_for_timeout(700)
    if os.getenv('SHOTS'):p.screenshot(path=os.path.join(os.environ['SHOTS'],'visit-home.png'))
    print('PASS ten-minute stop keeps the rest of the lesson')
    assert not errors,errors
    b.close()
server.shutdown()
