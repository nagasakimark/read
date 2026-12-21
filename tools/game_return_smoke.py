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
        p.context.set_offline(True)
        p.reload()
        p.wait_for_function('window.__app?.eng.scene?.ui.length')
        print('Offline cache ready')
    def shot(name):
        p.wait_for_timeout(500)
        if errors:raise Exception(errors[0])
        if os.getenv('SHOTS'):p.screenshot(path=os.path.join(os.environ['SHOTS'],name+'.png'))

    p.mouse.click(683,300)
    p.wait_for_function('__app.eng.scene.profiles !== undefined',timeout=60000)
    p.wait_for_timeout(400)

    p.mouse.click(255,250)
    p.wait_for_function('__app.state')

    p.evaluate('window.app=__app')

    p.evaluate('''async()=>{
      const {LessonScene}=await import('./src/game/lesson.js');
      const Q=await import('./src/learn/questions.js');
      app.state.settings.unlockAll=true;
      window.startTrip=id=>{
        app.state.town={hop:1,trail:1,pond:1,race:1,[id]:0};
        app.state.gameGuides={};
        const lesson=new LessonScene(app,{unit:6,kind:'practice'});
        window.pending=Q.listenPick(app.C,'s',6,app.rng);
        lesson.run=async function(){await this.ask(pending)};
        app.eng.go(lesson);
      };
    }''')
    # Hold audio pending while the child leaves each tutorial.
    for game in ['hop','race','pond','trail']:
        p.evaluate('id=>startTrip(id)',game)
        p.wait_for_function('id=>app.eng.scene.id===id && app.eng.scene.guide',arg=game)
        p.wait_for_function("['duck','try'].includes(app.eng.scene.guide.phase)")
        assert p.evaluate('''async()=>{
          const h=app.eng.scene,g=h.guide,a=app.audio,play=a.play;
          a.play=async()=> 'unavailable';
          await g.listen();
          if(g.phase!=='failed')return false;
          a.play=async()=> 'played';
          await g.listen();
          h.t+=30;
          g.update();
          if(g.phase!=='try')return false;
          if(h.id==='trail'){
            g.pick(g.target.g);
            h.t+=2;
            g.update();
            await Promise.resolve();
          }
          for(let i=0;i<3;i++)g.pick(g.choices.find(x=>x!==g.target.g));
          if(!g.wrong || g.phase!=='try')return false;
          let release;
          a.play=()=>new Promise(r=>release=r);
          const pending=g.listen();
          a.play=play;
          h.home.onTap();
          release('played');
          await pending;
          a.play=play;
          return g.phase==='listen' && h.dead;
        }'''),game
        p.wait_for_function('app.eng.scene.cur===pending && !app.eng.scene.speaking')
        print('PASS guide recovery',game)
    def resumed():
        p.wait_for_function('app.eng.scene.cur===pending && !app.eng.scene.speaking')
        assert p.evaluate('app.eng.scene.results.length===0 && !Object.keys(app.state.items).length')
    for game in ['hop','race','pond','trail']:
        p.evaluate('id=>startTrip(id)',game)
        p.wait_for_function('id=>app.eng.scene.id===id && app.eng.scene.guide',arg=game)
        if game=='trail':
            p.wait_for_function('app.eng.scene.guide.phase==="try"')
            p.mouse.click(590,300)
            p.wait_for_function('app.eng.scene.guide.low && app.eng.scene.guide.phase==="try"')
            p.mouse.click(590,300)
            shot('guide-lower')
            p.wait_for_function('app.eng.scene.guide.phase==="done"')
            p.mouse.click(1100,510)
            p.wait_for_function('app.eng.scene.dash')
        p.mouse.click(48,45)
        resumed()
        print('PASS return to pending lesson',game)
    p.evaluate('app.goHome()')
    shot('guide-town')
    p.mouse.click(983,157)
    p.wait_for_function('app.eng.scene.id==="trail" && app.eng.scene.guide')
    print('PASS town replay')
    p.mouse.click(48,45)
    p.evaluate('startTrip("race")')
    p.wait_for_function('app.eng.scene.guide')
    for i in range(p.evaluate('app.eng.scene.guide.q.strokes.length')):
        p.wait_for_function('i=>app.eng.scene.guide.stroke===i && app.eng.scene.guide.phase==="try"',arg=i)
        if i==1:shot('guide-oars')
        x=p.evaluate('()=>{const g=app.eng.scene.guide;return 630+340*g.choices.indexOf(g.target.g)}')
        p.mouse.click(x,300)
    p.wait_for_function('app.eng.scene.guide.phase==="done"')
    p.mouse.click(1110,525)
    p.wait_for_function('app.eng.scene.ready')
    while not p.evaluate('app.eng.scene.finished'):
        p.wait_for_function('app.eng.scene.ready || app.eng.scene.finished')
        if p.evaluate('app.eng.scene.finished'):break
        p.evaluate('()=>{const s=app.eng.scene;s.choose(s.ui.find(u=>u.g===s.prompt.g))}')
        p.wait_for_function('!app.eng.scene.move')
    p.mouse.click(680,409)
    resumed()
    assert not errors
    print('PASS completed race resumes pending lesson')
    b.close()
server.shutdown()
