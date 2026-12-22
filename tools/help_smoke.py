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

    # Walk through one real example from each activity family, with normal playback.
    acts=p.evaluate('''async()=>{
      const {LessonScene}=await import('./src/game/lesson.js');
      const {planLesson,stepQuestions}=await import('./src/learn/lessonplan.js');
      const {makeRng}=await import('./src/learn/rng.js');
      const {newState}=await import('./src/learn/mastery.js');
      const C=app.C, rng=makeRng(42), samples=new Map(), picks=[];
      for(const unit of C.units)for(const l of unit.lessons){
        const ctx={unit:l.unit,used:new Set(),now:1};
        for(const step of planLesson(C,newState(),l,rng,1)){
          if(['close','concept','story','retrieval'].includes(step.type))continue;
          for(const q of stepQuestions(C,newState(),step,rng,ctx)){
            if(q.model)continue;
            if(q.act==='listen-pick' && l.kind!=='checkpoint' && !q.independent &&
                !picks.some(x=>JSON.stringify(x.prompt)===JSON.stringify(q.prompt)))picks.push(q);
            if(!samples.has(q.act))samples.set(q.act,[q,l]);
          }
        }
      }
      window.openActivity=(act,follow=false)=>{
        const [q,l]=samples.get(act);
        const scene=new LessonScene(app,l);
        app.state.seenActs??={};
        app.state.seenActs[act]=1;
        window.finished=false;
        scene.run=async function(){
          this.outing='skip';
          if(follow){
            const queue=[picks[0],structuredClone(picks[0]),picks[1]];
            await this.askPlanned(queue,0);
            if(queue[1]!==picks[1] || this.results.length)throw Error('Expected a fresh example');
            window.fresh=queue[1];
            await this.askPlanned(queue,1);
            window.finished=this.results.length===1 && this.results[0];
            return;
          }
          const result=await this.ask(q);
          window.finished=result.assisted && !this.results.length;
        };
        app.eng.go(scene);
      };
      return [...samples.keys()];
    }''')
    assert len(acts)==23,acts
    if os.getenv('RECOVERY'):
        p.evaluate('''()=>{
          app.audio.play=async()=>window.fail?'unavailable':'played';
          window.ready=()=>app.eng.scene.ui.some(u=>u.label==='わからない' && u.enabled) && !app.eng.scene.speaking;
        }''')
        for act in acts:
            print('Checking',act)
            p.evaluate('a=>{window.fail=true;openActivity(a)}',act)
            p.wait_for_function("ready() || app.eng.scene.ui.some(u=>u.label?.startsWith('おとを オン'))")
            p.evaluate('''()=>{
              const s=app.eng.scene;
              window.fail=false;
              s.ui.find(u=>u.label?.startsWith('おとを オン'))?.onTap();
            }''')
            p.wait_for_function('ready()')
            assert p.evaluate('''()=>{
              const s=app.eng.scene;
              s.update(.1);s.update(30);
              return !s.assisted && !s.results.length && !!s.cur;
            }''')
            p.evaluate('''()=>{
              const s=app.eng.scene,help=s.ui.find(u=>u.label==='わからない');
              window.fail=true;
              for(let i=0;i<3;i++)help.onTap();
            }''')
            p.wait_for_function('app.eng.scene.assisted && !app.eng.scene.speaking')
            assert p.evaluate('''async()=>{
              const s=app.eng.scene;
              window.fail=false;
              for(let i=0;i<3;i++){
                const b=s.bld;
                if(b){
                  const bad=b.trayItems.find(t=>t.label!==b.slotItems[0].label);
                  if(!bad)throw Error('No wrong tile');
                  s.ui.find(u=>u.t===bad).onTap();
                }else{
                  const wrong=s.ui.filter(u=>u.idx!==undefined && u.idx!==s.cur.answer);
                  const u=wrong[i%wrong.length];
                  u.onTap(u,u.x+100,u.y+100);
                }
                await new Promise(r=>setTimeout(r,40));
              }
              if(s.results.length || !s.demoPoint())return false;
              app.audio.playBeforeExit=app.audio.play;
              let finish;
              app.audio.play=()=>new Promise(r=>finish=r);
              s.coachReplay();
              app.goHome();
              finish?.('cancelled');
              app.audio.play=app.audio.playBeforeExit;
              await Promise.resolve();
              return s.dead && !s.speaking && !s.results.length;
            }'''),act
            assert not errors
        print('PASS 17 recovery scenarios')
        b.close()
        server.shutdown()
        raise SystemExit
    for act in acts:
        print('Testing',act)
        p.evaluate('a=>openActivity(a)',act)
        p.wait_for_function('app.eng.scene.ui.some(u=>u.label==="わからない" && u.enabled) && !app.eng.scene.speaking')
        if act=='spell-tiles':
            p.evaluate('''()=>{const s=app.eng.scene,b=s.bld;
              const t=b.trayItems.find(t=>t.label!==b.slotItems[0].label);
              s.ui.find(u=>u.t===t).onTap();
            }''')
            p.wait_for_timeout(300)
        p.mouse.click(155,556)
        p.wait_for_function('app.eng.scene.assisted && !app.eng.scene.speaking')
        if act in ('listen-pick','spell-tiles','initial-sound','same-different','dictation','word-sum'):shot('guide-'+act)
        count=p.evaluate('app.eng.scene.bld?.slotItems.length||1')
        for i in range(count):
            x,y=p.evaluate('''()=>{
              const s=app.eng.scene;
              if(s.bld){const point=s.demoPoint();return [point.x,point.y]}
              const u=s.ui.find(u=>u.idx===s.cur.answer);
              return [u.x+u.w/2,u.y+u.h/2];
            }''')
            p.mouse.click(x,y)
            p.wait_for_timeout(250)
        p.wait_for_function('window.finished')
        assert not errors and p.evaluate('Object.keys(app.state.items).length===0')
    print('PASS 17 guided activities without mastery credit')
    p.evaluate("openActivity('listen-pick',true)")
    p.wait_for_function('app.eng.scene.cur && !app.eng.scene.speaking')
    p.mouse.click(155,556)
    p.wait_for_function('app.eng.scene.assisted')
    for guided in [True,False]:
        p.wait_for_function('app.eng.scene.cur && !app.eng.scene.speaking')
        assert p.evaluate('!!app.eng.scene.demoPoint()')==guided
        x,y=p.evaluate('''()=>{
          const s=app.eng.scene,u=s.ui.find(u=>u.idx===s.cur.answer);
          return [u.x+u.w/2,u.y+u.h/2];
        }''')
        p.mouse.click(x,y)
        if guided:p.wait_for_function('window.fresh && app.eng.scene.cur===window.fresh')
    p.wait_for_function('window.finished')
    assert not errors and p.evaluate('Object.keys(app.state.items).length>0')
    print('PASS fresh independent listening attempt earns credit')
    # A first encounter can model both recognition and spelling of the same word.
    p.evaluate('''async()=>{
      const {LessonScene}=await import('./src/game/lesson.js');
      const {planLesson}=await import('./src/learn/lessonplan.js');
      const {newState}=await import('./src/learn/mastery.js');
      const l=app.C.units.flatMap(u=>u.lessons).find(l=>l.newTricky?.length);
      const step=planLesson(app.C,newState(),l,app.rng,1).find(s=>s.type==='heart'&&s.intro);
      delete app.state.seenActs['tricky-choose'];
      delete app.state.seenActs['heart-build'];
      window.finished=false;
      const scene=new LessonScene(app,l);
      scene.run=async function(){
        this.outing='skip';
        await this.runQuestions({...step,words:step.words.slice(0,1)});
        window.finished=true;
      };
      app.eng.go(scene);
    }''')
    for turn in range(4):
        act=['tricky-choose','heart-build'][turn%2]
        p.wait_for_function('act=>app.eng.scene.cur?.act===act && !app.eng.scene.speaking',arg=act)
        assert p.evaluate('!!app.eng.scene.demoPoint()')==(turn<2)
        if turn==2:shot('independent-word')
        for i in range(p.evaluate('app.eng.scene.bld?.slotItems.length||1')):
            x,y=p.evaluate('''()=>{
              const s=app.eng.scene,b=s.bld;
              if(b){
                const gap=b.slotItems.find(g=>g.filled<0);
                const t=b.trayItems.find(t=>t.placed<0 && t.label===gap.label);
                return [t.cx+t.w/2,t.cy+b.slotH/2];
              }
              const u=s.ui.find(u=>u.idx===s.cur.answer);
              return [u.x+u.w/2,u.y+u.h/2];
            }''')
            p.mouse.click(x,y)
            p.wait_for_timeout(250)
    p.wait_for_function('window.finished')
    assert not errors and p.evaluate('app.eng.scene.results')==[True,True]
    print('PASS first tricky word gets independent recognition and spelling')
    # Complete a model, then solve the next sentence or chain link alone.
    for activity in ['dictation','word-chain']:
        p.evaluate('''async act=>{
          const {LessonScene}=await import('./src/game/lesson.js');
          const scene=new LessonScene(app,{kind:'practice',unit:6});
          app.state.seenActs??={};
          delete app.state.seenActs[act];
          window.finished=false;
          window.turns=[];
          scene.run=async function(){
            this.outing='skip';
            const ask=this.ask.bind(this);
            this.ask=async q=>{
              turns.push([q,this.tryNext===q]);
              return ask(q);
            };
            await this.runQuestions(act==='dictation'?{type:'dictation'}:{type:'chain',n:1,focus:[]});
            window.finished=true;
          };
          app.eng.go(scene);
        }''',activity)
        for turn in range(2):
            p.wait_for_function('n=>turns.length===n && app.eng.scene.cur===turns[n-1][0] && !app.eng.scene.speaking',arg=turn+1)
            assert p.evaluate('!!app.eng.scene.demoPoint()')==(turn==0)
            if turn==1:
                assert p.evaluate('turns[1][1]')
                shot('next-'+activity)
            for i in range(p.evaluate('app.eng.scene.bld?.slotItems.length||1')):
                x,y=p.evaluate('''()=>{
                  const s=app.eng.scene,b=s.bld;
                  if(b){
                    const gap=b.slotItems.find(g=>g.filled<0);
                    const t=b.trayItems.find(t=>t.placed<0 && t.label===gap.label);
                    return [t.cx+t.w/2,t.cy+b.slotH/2];
                  }
                  const u=s.ui.find(u=>u.idx===s.cur.answer);
                  return [u.x+u.w/2,u.y+u.h/2];
                }''')
                p.mouse.click(x,y)
                p.wait_for_timeout(250)
        p.wait_for_function('window.finished')
        assert not errors and p.evaluate('app.eng.scene.results')==[True]
        assert p.evaluate('turns[0][0].item!==turns[1][0].item')
        if activity=='word-chain':assert p.evaluate('turns[0][0].to===turns[1][0].from')
        print('PASS independent follow-up',activity)
    b.close()
server.shutdown()
