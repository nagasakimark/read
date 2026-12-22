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
    shot('first')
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
    answer(False)
    p.wait_for_function('app.eng.scene.coachReplay')
    shot('coaching')
    p.wait_for_function('!app.eng.scene.speaking')
    before=p.evaluate('app.audio.log.length')
    p.mouse.click(160,410)
    p.wait_for_function('n=>app.audio.log.length>=n+2 && !app.eng.scene.speaking',arg=before)
    answer(True)
    p.wait_for_timeout(950)
    p.mouse.click(45,37)
    p.wait_for_function('app.eng.scene.play_')
    # Remove one sound, then restore it and retry by tapping Mikan.
    p.evaluate('''async()=>{
      const {LessonScene}=await import('./src/game/lesson.js');
      window.savedClip=app.audio.manifest['gpc:s'];
      delete app.audio.manifest['gpc:s'];
      window.__forceSteps=[{type:'meet',gpc:'s'},{type:'close'}];
      app.eng.go(new LessonScene(app,app.C.lessons.L1_1));
    }''')
    p.wait_for_function('app.eng.scene.introFailed')
    shot('retry')
    assert not p.evaluate("app.eng.scene.ui.at(-1).enabled")
    p.evaluate("app.audio.manifest['gpc:s']=savedClip")
    p.mouse.click(168,410)
    p.wait_for_function('app.eng.scene.ui.at(-1).enabled')
    shot('sound')
    p.mouse.click(45,37)
    p.wait_for_function('app.eng.scene.play_')
    p.evaluate('delete window.__forceSteps;app.state.settings.unlockAll=true;app.goHome()')
    assert p.evaluate('''async()=>{
      app.save()
      const pending=app.store.pending.has(app.rec.id)
      window.dispatchEvent(new Event('pagehide'))
      const stored=(await app.store.list()).find(r=>r.id===app.rec.id)
      return pending && !app.store.pending.has(app.rec.id) && stored.state.seenIntro
    }''')
    print('First lesson, replay, sound retry and save passed')
    # Keep the correct centre tile and let the learner fix the other two.
    p.evaluate("""async()=>{
      const {LessonScene}=await import('./src/game/lesson.js');
      const {spellTiles}=await import('./src/learn/questions.js');
      const scene=new LessonScene(app,app.C.lessons.L1_1);
      scene.run=async function(){
        this.outing='skip';
        app.state.seenActs['spell-tiles']=1;
        window.buildResult=await this.ask(spellTiles(app.C,'sat',1,app.rng));
      };
      app.eng.go(scene);
    }""")
    p.wait_for_function('app.eng.scene.bld && app.eng.scene.ui[0].enabled')
    def tile(letter):
        x,y=p.evaluate("""l=>{
          const t=app.eng.scene.bld.trayItems.find(t=>t.label===l && t.placed<0);
          return [t.cx+t.w/2,t.cy+30]
        }""",letter)
        p.mouse.click(x,y)
        p.wait_for_timeout(300)
    for word in ('tas','ts'):
        for letter in word:tile(letter)
        p.wait_for_timeout(1150)
        assert p.evaluate('app.eng.scene.bld.slotItems[1].st==="right"')
    assert p.evaluate('app.eng.scene.bld.guided')
    shot('spelling')
    tile('t')
    assert p.evaluate('app.eng.scene.bld.slotItems[0].filled===-1')
    tile('s')
    tile('t')
    p.wait_for_function('window.buildResult?.ok===false')
    p.evaluate('app.goHome()')
    print('Guided spelling and first-attempt scoring passed')
    shot('home')
    p.mouse.click(278,50)
    shot('games')
    p.evaluate('app.goHome()')
    p.wait_for_timeout(450)
    p.mouse.click(174,50)
    shot('shelf')
    p.mouse.click(220,200)
    p.wait_for_function("app.eng.scene.constructor.name==='BookChoice'")
    p.wait_for_timeout(450)
    p.mouse.click(920,425)
    p.wait_for_function("app.eng.scene.book?.words")
    p.mouse.click(46,38)
    p.wait_for_timeout(500)
    def results(name):
        p.wait_for_function('app.eng.scene.finished',timeout=30000)
        print(name,p.evaluate('app.eng.scene.score'),flush=True)
        if errors:raise Exception(errors[0])
        p.mouse.click(680,409)
        p.wait_for_timeout(400)

    def tutorial(game):
        p.wait_for_function('app.eng.scene.guide')
        p.wait_for_function('app.eng.scene.guide.phase==="try"')
        shot('guide-'+game)
        if True:
            i=p.evaluate('()=>{const g=app.eng.scene.guide;return g.choices.indexOf(g.target.g)}')
            p.mouse.click(630+(1-i)*340,310)
            assert p.evaluate('app.eng.scene.guide.wrong')
            p.mouse.click(630+i*340,310)
            if game=='race':
                while p.evaluate('app.eng.scene.guide.phase!=="done"'):
                    p.wait_for_function('["try","failed"].includes(app.eng.scene.guide.phase)')
                    if p.evaluate('app.eng.scene.guide.phase==="failed"'):
                        p.mouse.click(470,520)
                        continue
                    i=p.evaluate('()=>{const g=app.eng.scene.guide;return g.choices.indexOf(g.target.g)}')
                    p.mouse.click(630+i*340,310)
        p.wait_for_function('app.eng.scene.guide.phase==="done"')
        assert p.evaluate('app.eng.scene.score===0 && !app.eng.scene.index')
        if game=='race':p.evaluate('app.audio.muted=true')
        p.mouse.click(1100,515)
        p.wait_for_function('id=>app.state.gameGuides?.[id]',arg=game)
        print('PASS tutorial',game)
    p.mouse.click(270,222)
    tutorial('hop')
    river=p.frame_locator('iframe')
    river.locator('#hud').wait_for()
    p.wait_for_function('app.eng.scene.ready')
    shot('hop')
    river.locator('#btnPause').click()
    river.locator('#btnToMap').click()
    river.locator('#btnPlay').wait_for()
    shot('original')
    river.locator('#readExit').click()
    p.wait_for_timeout(400)
    p.mouse.click(270,454)
    # Herd with a held finger: get to the far side of the flock from the right pond and push.
    p.wait_for_function('app.eng.scene.flock?.heard'); shot('pond')
    p.mouse.move(683,540); p.mouse.down()
    for i in range(1500):
        to=p.evaluate('''()=>{const s=app.eng.scene,f=s.flock;if(s.finished)return null;const live=f.ducks.filter(d=>d.state==='walk'),c=f.cat;if(f.pan||f.won||!live.length)return [c.x,Math.max(170,c.y)];
          const pond=f.goal,mx=live.reduce((n,d)=>n+d.x,0)/live.length,my=live.reduce((n,d)=>n+d.y,0)/live.length,far=live.slice().sort((a,b)=>Math.hypot(b.x-mx,b.y-my)-Math.hypot(a.x-mx,a.y-my))[0];
          const g=Math.hypot(far.x-mx,far.y-my)>130?far:{x:mx,y:my},dx=g.x-pond.x,dy=g.y-pond.y,l=Math.hypot(dx,dy)||1,ux=dx/l,uy=dy/l;let x=g.x+ux*120,y=g.y+uy*120;
          if((c.x-g.x)*ux+(c.y-g.y)*uy<30){const k=Math.sign((c.x-g.x)*-uy+(c.y-g.y)*ux)||1;x=g.x-uy*k*210+ux*70;y=g.y+ux*k*210+uy*70;}
          return [Math.min(1320,Math.max(50,x)),Math.min(560,Math.max(160,y))];}''')
        if to is None: break
        p.mouse.move(*to); p.wait_for_timeout(110)
        if i==25: shot('pond-herding')
    p.mouse.up()
    results('pond')

    p.mouse.click(1096,222)
    p.wait_for_function('app.eng.scene.dash'); p.wait_for_timeout(700); p.mouse.click(600,400)
    p.wait_for_function('app.eng.scene.dash.mode==="air"'); shot('trail')
    for i in range(8):
        p.wait_for_function('i=>{const s=app.eng.scene;return s.index===i&&s.dash.mode==="glide"&&s.dash.heard&&s.dash.up.t>.6}',arg=i)
        x,y=p.evaluate('''async()=>{const {spots}=await import('./src/game/dash.js');const q=app.eng.scene.current;return spots(q.choices.length)[q.choices.indexOf(q.g)]}''')
        if i==1: shot('trail-choice')
        p.mouse.click(x,y)
        p.wait_for_function('app.eng.scene.dash.picked!==null'); assert p.evaluate('app.eng.scene.dash.ok')
    results('trail')

    p.mouse.click(270,222)
    river.locator('#hud').wait_for()
    for i in range(10):
        p.wait_for_function('''i=>{const g=document.querySelector('iframe').contentWindow.__G;
           return g.accept&&g.rowIdx===i&&g.rows[i].stones.some(s=>s.correct&&s.hit)}''',arg=i)
        x,y=p.evaluate('''()=>{const f=document.querySelector('iframe').contentWindow,g=f.__G;
          const h=g.rows[g.rowIdx].stones.find(s=>s.correct).hit,r=f.document.querySelector('canvas').getBoundingClientRect();
          return [r.x+(h.x0+h.x1)/2*r.width/f.document.querySelector("canvas").offsetWidth,r.y+(h.y0+h.y1)/2*r.height/720]}''')
        p.mouse.click(x,y)
    results('hop')
    p.mouse.click(1096,454)
    p.wait_for_function('app.eng.scene.guide?.phase==="try"')
    p.evaluate('app.audio.muted=true')
    p.mouse.click(470,520)
    p.wait_for_function('app.eng.scene.guide.phase==="failed"')
    p.mouse.click(470,520)
    p.wait_for_function('app.eng.scene.guide.phase==="try"')
    tutorial('race')
    p.wait_for_function('app.eng.scene.failed')
    p.mouse.click(318,509)
    assert p.evaluate('!app.eng.scene.ready && app.eng.scene.step===0')
    p.mouse.click(1270,45)
    shot('race')
    p.wait_for_function('app.eng.scene.ready')
    p.evaluate('()=>{const s=app.eng.scene;s.choose(s.ui.find(u=>u.g && u.g!==s.prompt.g))}')
    p.wait_for_function('app.eng.scene.ready && app.eng.scene.miss')
    for i in range(32):
        if p.evaluate('app.eng.scene.finished'):break
        p.wait_for_function('app.eng.scene.ready')
        x,y=p.evaluate('''()=>{const s=app.eng.scene,u=s.ui.find(u=>u.g===s.prompt.g);return [u.x+110,u.y+50]}''')
        p.mouse.click(x,y)
        p.wait_for_function('!app.eng.scene.move')
    assert p.evaluate('app.eng.scene.score===4 && app.state.rowingReview.includes(app.eng.scene.rounds[0].word.id)')
    results('race')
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
      s.run=async function(){
        this.introduced=new Set(['s','a']);
        await this.excursion({act:'listen-pick',gpc:'s'});
      };
      app.eng.go(s);
    }''')
    p.wait_for_function('app.eng.scenes.length===2')
    river.locator('#readExit').click()
    p.wait_for_function('app.eng.scenes.length===1')
    assert not errors,errors
    print('Lesson resumed')
    p.reload()
    p.wait_for_function('window.__app?.eng.scene?.ui.length')
    p.mouse.click(683,300)
    p.wait_for_function('__app.eng.scene.play_')
    shot('returning')
    # Progress from the old profile picker: open the one played last, keep the rest.
    p.evaluate('''async()=>{
      const old=await __app.store.create('blue');
      old.state.seenIntro=true;old.state.settings={sessionMin:12};
      old.state.items['gpc:s']={id:'gpc:s',kind:'gpc',a:[],rung:0,hl:12,last:Date.now()+1000};
      await __app.store.put(old);
    }''')
    p.reload()
    p.wait_for_function('window.__app?.eng.scene?.ui.length')
    p.mouse.click(683,300)
    p.wait_for_function('__app.rec?.id==="blue" && __app.eng.scene.play_')
    assert p.evaluate('__app.state.settings.sessionMin')==10
    assert p.evaluate('(async()=>(await __app.store.list()).length)()')==2
    assert not errors,errors
    print('Solo return without a picker passed')
    b.close()
server.shutdown()
