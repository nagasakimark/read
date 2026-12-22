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
      const {readStory}=await import('./src/game/storybook.js');
      window.startBook=(mode,kind='practice')=>{
        const scene=new LessonScene(app,{unit:19,kind});
        window.result=null;
        scene.run=async function(){
          const book=app.C.stories.s19c;
          window.result=mode ? await readStory(this,book,mode) : await this.storyQuestion(book);
        };
        app.eng.go(scene);
      };
    }''')
    def ready():
        p.wait_for_function('app.eng.scene.cur && !app.eng.scene.speaking && app.eng.scene.ui.some(u=>u.idx===0 && u.enabled)')
    def answer(correct):
        x,y=p.evaluate('''correct=>{
          const s=app.eng.scene;
          const u=s.ui.find(u=>u.idx!==undefined && (u.idx===s.cur.answer)===correct);
          return [u.x+u.w/2,u.y+u.h/2];
        }''',correct)
        p.mouse.click(x,y)
    p.evaluate('''()=>{
      window.originalPlay=app.audio.play;
      app.audio.play=async()=> 'unavailable';
      startBook(0);
    }''')
    p.wait_for_function("app.eng.scene.ui.some(u=>u.label.startsWith('おとを オン'))")
    p.evaluate('''()=>{
      app.audio.play=window.originalPlay;
      app.eng.scene.ui[0].onTap();
    }''')
    ready()
    p.evaluate('app.eng.scene.update(30)')
    assert p.evaluate('window.result===null && !app.eng.scene.coachReplay')
    for _ in range(3):answer(False)
    p.wait_for_function('!!app.eng.scene.coachReplay')
    p.evaluate('app.goHome()')
    assert p.evaluate('window.result===null')
    for route in ['help','miss','solo','checkpoint']:
        p.evaluate('r=>startBook(0,r==="checkpoint"?"checkpoint":"practice")',route)
        ready()
        assert p.evaluate('app.eng.scene.ui.some(u=>u.label==="わからない")')==(route!='checkpoint')
        if route=='help':
            p.mouse.click(145,550)
        elif route=='miss':
            answer(False)
        if route in ['help','miss']:
            p.wait_for_function('app.eng.scene.coachReplay && !app.eng.scene.speaking')
            assert p.evaluate('app.audio.log.slice(-2).join("|")')=='sent:Tom got a coin.|sent:It fell in the oil.'
            if route=='help':shot('story-clue')
            p.mouse.click(830,95)
            ready()
        answer(True)
        # The next two ask why, and which sentence tells you.
        for n in (1,2):
            p.wait_for_function('n=>app.eng.scene.results.length===n',arg=n)
            ready()
            shot('story-%s-%d'%(route,n))
            answer(True)
        p.wait_for_function('window.result!==null')
        solo=route in ['solo','checkpoint']
        assert p.evaluate('window.result')          # one miss in three can still show understanding
        assert p.evaluate('app.state.units[19].stories.s19c.qs[0]')==(1 if solo else 0)
        assert p.evaluate('app.eng.scene.results')==[solo,True,True]
        print('PASS comprehension',route)
    def tap(icon):
        p.wait_for_function('i=>app.eng.scene.ui.some(u=>u.icon===i)',arg=icon)
        p.evaluate('i=>{app.eng.scene.ui.find(u=>u.icon===i).onTap()}',icon)
    def on_page(index):
        p.wait_for_function('i=>app.eng.scene.book?.page===i && !app.eng.scene.book.flip',arg=index)
    for mode in [1,2,3,4]:
        p.evaluate('m=>startBook(m)',mode)
        p.wait_for_function("app.eng.scene.book?.practice==='try'")
        if mode==3:
            for _ in range(3):p.mouse.click(630,315)
            assert p.evaluate("app.eng.scene.bookTip[0].includes('いぬ')")
            shot('book-guide')
        p.mouse.click(430,315)
        p.wait_for_function("app.eng.scene.book.practice==='done'")
        p.mouse.click(450,530)
        p.wait_for_function("app.eng.scene.book.practice==='try'")
        p.mouse.click(430,315)
        assert p.evaluate('!app.eng.scene.book.t0 && !app.eng.scene.results.length')
        tap('book')
        on_page(0)
        p.wait_for_function('!app.eng.scene.speaking')
        p.evaluate('''()=>{const s=app.eng.scene,a=app.audio;
          window.play=a.play;
          a.play=async()=>{window.failCount++;return 'unavailable'};
          window.failCount=0;
          for(let i=0;i<3;i++)s.ui.at(-2).onTap();
        }''')
        p.wait_for_function("app.eng.scene.bookTip[1].includes('retry')")
        assert p.evaluate('failCount')==1
        p.evaluate('()=>{app.audio.play=window.play}')
        if mode in (1,4):
            p.evaluate('app.eng.scene.ui.at(-2).onTap()')
        else:
            p.evaluate('app.eng.scene.ui[0].onTap()')
        p.wait_for_function('!app.eng.scene.speaking')
        tap('fwd')
        on_page(1)
        tap('back')
        on_page(0)
        for i in range(1,5):
            tap('fwd')
            on_page(i)
        if mode==4:
            p.wait_for_function('app.eng.scene.book.result?.assisted')
            assert p.evaluate('!app.eng.scene.book.result.best && !app.state.fluency?.s19c')
            shot('story-practice')
        tap('check')
        p.wait_for_function('window.result!==null')
        if mode in (1,4):assert p.evaluate('result.helped')==4
        p.evaluate('m=>startBook(m)',mode)
        p.wait_for_function('app.eng.scene.book && !app.eng.scene.book.practice')
        if mode==2:
            p.mouse.click(150,550)
        else:
            tap('book')
        on_page(0)
        if mode==2:assert p.evaluate('app.eng.scene.book.solo && !app.eng.scene.speaking')
        p.evaluate('app.eng.scene.update(30)')
        assert p.evaluate('app.eng.scene.book.page===0')
        for i in range(1,5):
            tap('fwd')
            on_page(i)
        tap('check')
        p.wait_for_function('window.result!==null')
        assert p.evaluate('result.helped')==0
        p.evaluate('m=>startBook(m)',mode)
        p.wait_for_function('app.eng.scene.book?.page===-1')
        p.mouse.click(450,530)
        p.evaluate('app.goHome()')
        print('PASS reading mode',mode)
    assert not errors
    b.close()
server.shutdown()
