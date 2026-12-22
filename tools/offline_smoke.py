"""Lose the network early, restart, and update without downloading every clip again."""
from smoke_lib import *
import re, time, json, threading
asked=[]; slow=threading.Event(); patch={}
_get=SimpleHTTPRequestHandler.do_GET
def do_GET(self):
    path=self.path.split('?')[0]
    if path.endswith('.mp3'):
        asked.append(path[1:])
        if slow.is_set(): time.sleep(.02)
    if path[1:] in patch:
        body=patch[path[1:]]; self.send_response(200)
        self.send_header('Content-Type','text/javascript' if path.endswith('.js') else 'application/json'); self.send_header('Content-Length',str(len(body))); self.end_headers(); self.wfile.write(body); return
    _get(self)
Handler.do_GET=do_GET
FIRST='''async()=>{
  const {audioOrder}=await import('./src/learn/audioorder.js');
  const want=audioOrder(app.C,app.audio.manifest,0), sums=await (await fetch('audio/sums.json')).json();
  for(;;){const c=await caches.open('lre-audio'),have=new Set((await c.keys()).map(r=>r.url));
    if(want.every(f=>have.has(new URL(f+'?h='+sums[f],location.href).href)))return [have.size,Object.keys(sums).length];
    await new Promise(r=>setTimeout(r,200));}
}'''
def say(t): print('  ',t,flush=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required'])
    site=Site(); errors=[]; slow.set()
    ctx=b.new_context(viewport={'width':1366,'height':598}); p=open_page(ctx,errors)
    begin(p,site.url); p.evaluate('app.goHome()'); p.wait_for_function('!!navigator.serviceWorker.controller')
    p.evaluate('app.fetchAudio()')
    have,total=p.evaluate(FIRST); assert have<total*.8,(have,total)
    site.stop(); p.close(); p=open_page(ctx,errors)
    begin(p,site.url); p.evaluate(BOT)
    # Real playback, so a clip that did not arrive would stop the lesson.
    p.evaluate("()=>{window.lost=0;const play=app.audio.play;app.audio.play=async function(...a){const r=await play.apply(this,a);if(r==='missing')lost++;return r;};}")
    p.evaluate("n=>bot({realAudio:true,speed:3,stop:s=>app.state.stats.sessions>=1})",0)
    assert p.evaluate('lost')==0 and p.evaluate('Object.keys(app.state.units[0].lessonsDone).length')==1
    print('PASS network lost after',have,'of',total,'clips: restart and a whole lesson with sound')
    # Back online: the rest arrives.
    slow.clear(); site.start(); begin(p); say('online again')
    p.evaluate("async n=>{while((await (await caches.open('lre-audio')).keys()).length<n)await new Promise(r=>setTimeout(r,300));}",total)
    # Publish a new version with one changed clip.
    sums=json.load(open('audio/sums.json')); sums['audio/w_cat.mp3']='changed0'
    patch['audio/sums.json']=json.dumps(sums).encode()
    patch['sw.js']=re.sub(r"lre-v\d+","lre-v9999",open('sw.js',encoding='utf8').read(),count=1).encode()
    asked.clear(); say('all clips saved')
    # Chrome decides when an idle worker hands over, sometimes a little later. Open the app again until it has.
    p.evaluate('async()=>{await (await navigator.serviceWorker.getRegistration()).update()}')
    for visit in range(1,40):
        p.wait_for_timeout(3000)
        # A load that starts in the middle of the hand-over can stall under Playwright. Plain Chrome did not stall in
        # 20 loads across five version changes. Close the tab and open it again.
        try: begin(p)
        except Exception: say('load stalled, opening again'); p.close(); p=open_page(ctx,errors); begin(p,site.url)
        if p.evaluate("async()=>!(await caches.keys()).some(k=>/^lre-v/.test(k)&&k!=='lre-v9999')"): break
    else: raise Exception('still the old version')
    print('   visits until the new version:',visit); say('new version active')
    begin(p)
    p.evaluate("async()=>{while(!(await (await caches.open('lre-audio')).keys()).some(r=>r.url.endsWith('changed0')))await new Promise(r=>setTimeout(r,300));}")
    p.wait_for_timeout(1500)
    assert set(asked)=={'audio/w_cat.mp3'},asked[:9]
    assert p.evaluate("async()=>(await (await caches.open('lre-audio')).keys()).length")==total
    assert p.evaluate('Object.keys(app.state.units[0].lessonsDone).length')==1
    print('PASS an update downloads only the clip that changed and keeps progress')
    assert not errors,errors
    b.close()
