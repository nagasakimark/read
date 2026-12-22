"""Trace letters with a real mouse and with touch, in a lesson and from town."""
from smoke_lib import *
PTS='''()=>{const t=app.eng.scene.tracer,e=app.eng,r=e.canvas.getBoundingClientRect();return t.f.stroke.filter((_,i,a)=>i%4===0||i===a.length-1).map(p=>{const [x,y]=t.px(p);return [r.left+e.ox+x*e.scale,r.top+e.oy+y*e.scale]});}'''
def letter(p,draw):
    n=p.evaluate('app.eng.scene.tracer.strokes.length')
    for turn in (1,2):
        p.wait_for_function('app.eng.scene.tracer.rest<=0')
        for i in range(n): draw(p.evaluate(PTS)); p.wait_for_timeout(40)
        assert p.evaluate('app.eng.scene.tracer.turn')==turn
def at(p,js): return p.evaluate('()=>{const u='+js+',e=app.eng;return [e.ox+(u.x+u.w/2)*e.scale,e.oy+(u.y+u.h/2)*e.scale]}')
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required']); site=Site(); errors=[]
    for touch,size in ((False,(1366,598)),(True,(1366,768)),(True,(740,360))):
        ctx=b.new_context(viewport={'width':size[0],'height':size[1]},has_touch=touch,service_workers='block'); p=open_page(ctx,errors); begin(p,site.url)
        cdp=ctx.new_cdp_session(p)
        def mouse(q):
            p.mouse.move(*q[0]); p.mouse.down()
            for x in q[1:]: p.mouse.move(*x)
            p.mouse.up()
        def finger(q):
            t=lambda k,x:cdp.send('Input.dispatchTouchEvent',{'type':k,'touchPoints':[{'x':x[0],'y':x[1]}] if x else []})
            t('touchStart',q[0])
            for x in q[1:]: t('touchMove',x)
            t('touchEnd',None)
        draw=finger if touch else mouse; press=p.touchscreen.tap if touch else p.mouse.click
        # From town: the button, a letter, both turns, the next letter, back to the list.
        p.evaluate('''async()=>{const M=await import('./src/learn/mastery.js');const s=M.newState();s.seenIntro=true;app.replaceState(s);app.goHome();}''')
        press(*at(p,"app.eng.scene.ui.find(u=>u.label==='もじを かく')")); p.wait_for_function("app.eng.scene.constructor.name==='TraceScene'")
        press(*at(p,'app.eng.scene.ui[3+8]')); p.wait_for_function("app.eng.scene.ch==='i'")
        assert not p.evaluate("app.eng.scene.ui[3].enabled"); letter(p,draw)
        assert p.evaluate('app.state.traced.i')==1 and p.evaluate("app.eng.scene.ui[3].enabled"); shot(p,'trace-i-%d'%size[0])
        press(*at(p,'app.eng.scene.ui[3]')); p.wait_for_function("app.eng.scene.ch==='j'")
        # Two buttons: the sound of the letter, then its name.
        for i,k in ((1,'gpc:j'),(2,'name:j')):
            p.wait_for_function('!app.eng.scene.speaking',timeout=15000); press(*at(p,'app.eng.scene.ui[%d]'%i)); p.wait_for_timeout(120)
            assert p.evaluate('app.audio.log.at(-1)')==k,k
        press(*at(p,'app.eng.scene.ui[0]')); p.wait_for_function("app.eng.scene.ch===null")
        # In a lesson: meet s, write it, then the questions begin. No evidence is recorded.
        p.evaluate('''async()=>{const {LessonScene}=await import('./src/game/lesson.js');app.audio.play=async()=>'played';
          window.__forceSteps=[{type:'meet',gpc:'s'},{type:'close'}];app.eng.go(new LessonScene(app,app.C.lessons.L1_1));}''')
        p.wait_for_function("app.eng.scene.ui.find(u=>u.icon==='play')?.enabled")
        press(*at(p,"app.eng.scene.ui.find(u=>u.icon==='play')")); p.wait_for_function('app.eng.scene.tracer')
        p.wait_for_function('!app.eng.scene.tracer.demo',timeout=15000)      # the example ends by itself
        letter(p,draw); assert p.evaluate("app.state.items['gpc:s'].a.length")==0; shot(p,'trace-s-%d'%size[0])
        press(*at(p,"app.eng.scene.ui.find(u=>u.icon==='play')")); p.wait_for_function('!app.eng.scene.tracer&&app.eng.scene.cur')
        # A child who cannot trace is never held there.
        p.evaluate('''async()=>{const {LessonScene}=await import('./src/game/lesson.js');window.__forceSteps=[{type:'meet',gpc:'m'},{type:'close'}];app.eng.go(new LessonScene(app,app.C.lessons.L1_1));}''')
        p.wait_for_function("app.eng.scene.ui.find(u=>u.icon==='play')?.enabled"); press(*at(p,"app.eng.scene.ui.find(u=>u.icon==='play')")); p.wait_for_function('app.eng.scene.tracer')
        p.evaluate('app.eng.stepManual(1/30,800)'); press(*at(p,"app.eng.scene.ui.find(u=>u.icon==='play')")); p.wait_for_function('!app.eng.scene.tracer&&app.eng.scene.cur')
        assert not errors,errors; ctx.close(); print('PASS','touch' if touch else 'mouse',size,flush=True)
    b.close()
