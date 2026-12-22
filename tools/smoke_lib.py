"""Shared set-up for the browser checks added after Milestone 6."""
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
import os, contextlib
from playwright.sync_api import sync_playwright

class Handler(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
    def handle(self):
        with contextlib.suppress(ConnectionError): super().handle()
ThreadingHTTPServer.request_queue_size = 128

class Site:
    """Serve the repository. stop() then start() loses and restores the network at the same address."""
    def __init__(self): self.port = 0; self.start()
    def start(self):
        self.server = ThreadingHTTPServer(('127.0.0.1', self.port), Handler); self.port = self.server.server_port
        Thread(target=self.server.serve_forever, daemon=True).start()
    def stop(self): self.server.shutdown(); self.server.server_close()
    @property
    def url(self): return 'http://127.0.0.1:%d/' % self.port

def open_page(ctx, errors):
    p = ctx.new_page(); p.set_default_timeout(20000)
    p.on('pageerror', lambda e: errors.append(e.message))
    return p

def begin(p, url=None, intro=True):
    """Start the app as a child does. Leaves window.app set."""
    p.goto(url) if url else p.reload()
    p.wait_for_function('window.__app?.eng.scene?.start')
    p.evaluate('window.app=__app; app.eng.scene.start.onTap()')
    p.wait_for_function('app.state && app.eng.scene.constructor.name!=="BootScene"')
    if intro and p.evaluate('app.eng.scene.constructor.name') == 'IntroScene':
        p.evaluate('app.eng.scene.finish()')

def shot(p, name):
    if os.getenv('SHOTS'): p.wait_for_timeout(450); p.screenshot(path=os.path.join(os.environ['SHOTS'], name + '.png'))

BOT = open(os.path.join(os.path.dirname(__file__), 'route_bot.js'), encoding='utf8').read() + ';0'   # not a function, or Playwright would call it
