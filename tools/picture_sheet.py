"""Contact sheets of every pictured word with its caption, drawn by the app itself.
Usage: python3 tools/picture_sheet.py OUTDIR   (Chrome and Playwright)"""
import sys, os
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from threading import Thread
from playwright.sync_api import sync_playwright
class H(SimpleHTTPRequestHandler):
    def log_message(self, *_): pass
s = ThreadingHTTPServer(('127.0.0.1', 0), H); Thread(target=s.serve_forever, daemon=True).start()
with sync_playwright() as pw:
    b = pw.chromium.launch(channel='chrome'); p = b.new_page(viewport={'width': 1500, 'height': 1100}, service_workers='block')
    p.goto('http://127.0.0.1:%d/' % s.server_port); p.wait_for_function('window.__app?.eng.scene?.ui.length')
    n = p.evaluate('''async()=>{
      const {loadCurriculum}=await import('/src/learn/loader.browser.js');const C=await loadCurriculum();
      const {picText}=await import('/src/game/ui.js');const {text,JP,FONT}=await import('/src/game/engine.js');
      await document.fonts.load('40px ReadEmoji','🐱');
      const list=C.wordList.filter(w=>w.pic&&!['name','silly'].includes(w.tier));
      document.body.innerHTML='<canvas id=k width=1500 height=1100 style="width:1500px;height:1100px"></canvas>';
      const c=document.getElementById('k').getContext('2d');
      window.page=i=>{c.fillStyle='#fff';c.fillRect(0,0,1500,1100);list.slice(i*150,i*150+150).forEach((w,k)=>{const x=50+k%15*100,y=48+Math.floor(k/15)*110;
        picText(c,w.pic,x,y-8,50);text(c,w.t,x,y+32,{size:17,color:'#000',font:FONT});text(c,w.ja,x,y+50,{size:12,color:'#555',font:JP});});};
      return Math.ceil(list.length/150)}''')
    for i in range(n):
        p.evaluate('i=>page(i)', i); p.screenshot(path=os.path.join(sys.argv[1], f'pics{i}.png'))
    print(n, 'sheets'); b.close()
