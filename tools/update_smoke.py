# Run from the repo root with Playwright and Chrome.
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread, Event
from playwright.sync_api import sync_playwright

legacy = True
release = Event()
requested = Event()

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
    def do_GET(self):
        if self.path == '/favicon.ico':
            self.send_response(204)
            self.end_headers()
        elif self.path == '/sw.js' and legacy:
            code = b'''self.oninstall=e=>e.waitUntil(caches.open('lre-v14').then(c=>c.put('./',new Response('old'))));
self.onactivate=e=>e.waitUntil(clients.claim());
self.onfetch=e=>e.respondWith(caches.match(e.request).then(r=>r||fetch(e.request)));'''
            self.send_response(200)
            self.send_header('Content-Type','text/javascript')
            self.end_headers()
            self.wfile.write(code)
        elif self.path.startswith('/audio/') and self.path != '/audio/manifest.json':
            requested.set()
            release.wait(45)
            if not release.is_set():
                self.send_error(503)
        else:
            super().do_GET()

ThreadingHTTPServer.request_queue_size=128
server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
Thread(target=server.serve_forever,daemon=True).start()
try:
    with sync_playwright() as pw:
        browser=pw.chromium.launch(channel='chrome')
        p=browser.new_page()
        p.on('pageerror',lambda e: print(e))
        p.on('requestfailed',lambda r: print(r.url,r.failure))
        p.on('console',lambda m: print(m.text[:160]) if m.type=='error' else None)
        url='http://127.0.0.1:%d/'%server.server_port
        p.goto(url+'index.html')
        p.wait_for_function('!!navigator.serviceWorker.controller')
        p.evaluate("localStorage.setItem('sample','kept')")
        p.goto(url)
        assert p.locator('body').inner_text()=='old'
        legacy=False
        p.evaluate('''async()=>{
          const reg=await navigator.serviceWorker.getRegistration();
          const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener(
            'controllerchange',()=>resolve(true),{once:true}));
          await reg.update();
          await Promise.race([changed,new Promise((_,reject)=>
            setTimeout(()=>reject(Error('Upgrade timed out')),30000))]);
        }''')
        p.reload()
        p.wait_for_function('window.__app?.eng.scene?.ui.length')
        assert not p.evaluate("caches.has('lre-v14')")
        assert requested.wait(5)
        assert p.evaluate("localStorage.getItem('sample')")=='kept'
        p.context.set_offline(True)
        p.reload()
        p.wait_for_function('window.__app?.eng.scene?.ui.length')
        print('PASS old cache replaced and app opens offline with audio blocked')
        browser.close()
finally:
    release.set()
    server.shutdown()
