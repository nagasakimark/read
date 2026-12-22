"""Play whole units from every stage through the real buttons. OFFLINE=1 does it with the network gone."""
from smoke_lib import *
import sys
UNITS=[int(u) for u in sys.argv[1:]] or [0,1,8,13,19,25,34,38,39,43,46]
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required'])
    site=Site(); errors=[]; failed=[]; off=bool(os.getenv('OFFLINE'))
    ctx=b.new_context(viewport={'width':1366,'height':598},service_workers='allow' if off else 'block')
    p=open_page(ctx,errors); p.on('requestfailed',lambda r:failed.append(r.url))
    begin(p,site.url)
    if off:
        p.evaluate('''async()=>{const want=Object.keys(await (await fetch('audio/sums.json')).json()).length;
          while((await (await caches.open('lre-audio')).keys()).length<want)await new Promise(r=>setTimeout(r,300));}''')
        site.stop(); begin(p)
    p.evaluate(BOT); acts=set()
    for unit in UNITS:
        p.evaluate('''async unit=>{
          const M=await import('./src/learn/mastery.js'); const s=M.newState(); s.seenIntro=true;
          for(let u=0;u<unit;u++)M.skipUnit(s,u);
          app.replaceState(s); app.audio.log.length=0; app.goHome();
        }''',unit)
        r=p.evaluate('''unit=>bot({accuracy:.92,seed:unit+3,stop:s=>{
          const u=app.state.units[unit]; const done=unit?u?.passed:Object.keys(u?.lessonsDone||{}).length===3;
          return done && s.constructor.name==='HomeScene' || app.state.stats.sessions>24;}})''',unit)
        assert p.evaluate('u=>u?app.state.units[u].passed:true',unit),(unit,'not passed')
        assert not r['missing'],r['missing'][:5]
        lost=p.evaluate('''async()=>{const c=await caches.open('lre-audio'),k=(await c.keys()).map(r=>new URL(r.url).pathname.split('/').pop());
          const have=new Set(k);return [...new Set(app.audio.log.map(x=>app.audio.manifest[x]))].filter(f=>!have.has(encodeURIComponent(f))&&!have.has(f));}''') if off else []
        assert not lost,lost[:5]
        acts|=set(r['acts'])
        print('PASS unit',unit,'offline' if off else 'online',p.evaluate('app.state.stats.sessions'),'lessons',len(r['acts']),'activities',flush=True)
    assert not errors,errors
    assert not failed,failed[:5]
    print('PASS',len(acts),'activity types:',' '.join(sorted(acts)))
    b.close()
