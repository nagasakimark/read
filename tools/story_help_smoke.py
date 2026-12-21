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
        p.wait_for_function('window.result!==null')
        assert p.evaluate('window.result')==(route in ['solo','checkpoint'])
        print('PASS comprehension',route)
    def tap(icon):
        p.wait_for_function('i=>app.eng.scene.ui.some(u=>u.icon===i)',arg=icon)
        p.evaluate('i=>{app.eng.scene.ui.find(u=>u.icon===i).onTap()}',icon)
    def on_page(index):
        p.wait_for_function('i=>app.eng.scene.book?.page===i && !app.eng.scene.book.flip',arg=index)
    for mode in [1,2,3,4]:
        p.evaluate('m=>startBook(m)',mode)
        tap('book')
        on_page(0)
        if mode in (1,4):
            p.evaluate('app.eng.scene.ui.at(-2).onTap()')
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
        print('PASS reading mode',mode)
    assert not errors
    b.close()
server.shutdown()
