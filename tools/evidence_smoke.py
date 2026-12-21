"""Run from repository root with Python Playwright and Chrome.
Plays the weak-skill block with real taps and checks what is saved."""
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
    p.goto('http://127.0.0.1:%d/'%server.server_port)
    p.wait_for_function('window.__app?.eng.scene?.ui.length')
    p.mouse.click(683,300)
    p.wait_for_function('__app.eng.scene.profiles !== undefined')
    p.evaluate('''async()=>{
      window.app=__app;
      app.audio.play=async()=> 'played';
      app.select(await app.store.create('green'));
      const {LessonScene}=await import('/src/game/lesson.js');
      window.M=await import('/src/learn/mastery.js');
      app.state.seenIntro=true;
      app.state.seenActs={'spell-tiles':1};
      // Recognises s, cannot spell it.
      let t=Date.now()-40*3600e3;
      for(let i=0;i<4;i++){
        M.record(app.state,'gpc:s','gpc',{ok:true,ev:'recog',act:'listen-pick',opts:3,t:t+=1000});
        M.record(app.state,'gpc:s','gpc',{ok:false,ev:'apply',act:'spell-tiles',opts:4,t:t+=1000});
      }
      const {planLesson}=await import('/src/learn/lessonplan.js');
      const spec=app.C.lessons.L3_1;
      const step=planLesson(app.C,app.state,spec,app.rng).find(s=>s.type==='weak');
      if(step?.id!=='gpc:s' || step.strand!=='spell')throw Error('plan '+JSON.stringify(step));
      globalThis.__forceSteps=[step,{type:'close'}];
      app.eng.go(new LessonScene(app,spec));
    }''')
    spell='app.state.items["gpc:s"].a.filter(x=>x.act==="spell-tiles")'
    def ready(): p.wait_for_function('app.eng.scene.bld && app.eng.scene.ui[0].enabled && !app.eng.scene.speaking && app.eng.scene.bld.slotItems.every(s=>s.filled<0)')
    def tap(tile): p.mouse.click(*p.evaluate('''i=>{const s=app.eng.scene,t=s.bld.trayItems[i];return [t.cx+t.w/2,t.cy+s.bld.slotH/2]}''',tile)); p.wait_for_timeout(260)
    def order(): return p.evaluate('''()=>{const b=app.eng.scene.bld,used=new Set();
      return b.slotItems.map(s=>{const t=b.trayItems.find(t=>t.label===s.label&&!used.has(t.i));used.add(t.i);return t.i})}''')
    def shot(name):
        if os.getenv('SHOTS'):p.screenshot(path=os.path.join(os.environ['SHOTS'],name+'.png'))
    # 1. Mikan's example is not scored.
    ready(); assert p.evaluate('app.eng.scene.demo'); shot('weak-model')
    before=p.evaluate(spell+'.length')
    word=p.evaluate('app.eng.scene.cur.word')
    for t in order(): tap(t)
    p.wait_for_function('w=>app.eng.scene.cur && app.eng.scene.cur.word!==w',arg=word)
    assert p.evaluate(spell+'.length')==before
    # 2. Swap s with another tile. Only the misplaced parts are blamed.
    ready(); assert not p.evaluate('app.eng.scene.demo')
    word,parts=p.evaluate('[app.eng.scene.cur.word,app.C.words[app.eng.scene.cur.word].g]')
    right=order(); s=parts.index('s'); other=1 if s!=1 else 0
    wrong=right[:]; wrong[s],wrong[other]=right[other],right[s]
    for t in wrong: tap(t)
    p.wait_for_timeout(1000); shot('weak-miss')
    for i,g in enumerate(parts):
        last=p.evaluate('g=>app.state.items["gpc:"+g].a.at(-1)',g)
        assert last['ok']==0 and bool(last.get('i'))==(i not in (s,other)),(word,g,last)
    # 3. Finishing with the hints adds no credit.
    misses=p.evaluate(spell+'.length')
    for i in order():
        if p.evaluate('i=>app.eng.scene.bld?.trayItems[i].placed<0',i): tap(i)
    p.wait_for_function('w=>!app.eng.scene.cur || app.eng.scene.cur.word!==w',arg=word)
    assert p.evaluate(spell+'.length')==misses
    # 4. The next answer alone counts, and the skill is still weak.
    ready()
    for t in order(): tap(t)
    p.wait_for_timeout(400); assert p.evaluate(spell+'.length')==misses+1
    assert p.evaluate(spell+'.at(-1).ok')==1
    assert p.evaluate('M.strandOf(app.state.items["gpc:s"],"spell").status')=='weak'
    assert p.evaluate('M.strandOf(app.state.items["gpc:s"],"recog").status')=='strong'
    assert p.evaluate('app.state.recentWeak')==['gpc:s|spell']
    assert not errors,errors
    print('PASS weak spelling block, tile blame, helped completion and later solo answer')
    b.close()
server.shutdown()
