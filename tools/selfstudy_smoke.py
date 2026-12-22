"""A child alone: sleep, storage trouble, two tabs, a phone, locked places, missing sound, rewards and the end of the course."""
from smoke_lib import *
SEED='''async units=>{
  const M=await import('./src/learn/mastery.js');
  app.state.seenIntro=true;delete app.state.pendingStart;
  for(let u=0;u<units;u++)M.skipUnit(app.state,u);
  await app.save(true);app.goHome();
}'''
with sync_playwright() as pw:
    b=pw.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required'])
    site=Site(); errors=[]
    ctx=b.new_context(viewport={'width':1366,'height':598},service_workers='block')
    p=open_page(ctx,errors); begin(p,site.url)
    p.evaluate(SEED,3); shot(p,'town')

    # Locked places say what opens them.
    p.evaluate('app.eng.scene.ui.find(u=>u.label==="コース").onTap()')
    p.evaluate('app.eng.scene.tapNode(app.eng.scene.nodes.find(n=>n.id===6))')
    assert 'ユニット 5が' in p.evaluate('app.eng.scene.notice.ja'); shot(p,'course-locked')
    print('PASS a locked unit says what opens it')

    # A closed lid is not practice time. A long break returns to town with the lesson bookmarked.
    p.evaluate('app.goHome();app.eng.scene.play()')
    p.wait_for_function('app.state.bookmark')
    p.wait_for_timeout(700)
    lesson=p.evaluate('app.state.bookmark.lesson')
    used=p.evaluate('''()=>{const real=Date.now;let skip=10*60e3;Date.now=()=>real()+skip;window.sleepFor=ms=>skip+=ms;return app.eng.scene.minutes()}''')
    p.wait_for_timeout(500)
    assert p.evaluate('app.eng.scene.constructor.name')=='LessonScene' and p.evaluate('app.eng.scene.minutes()')<used+.2
    p.evaluate('sleepFor(9*3600e3)')
    p.wait_for_function('app.eng.scene.constructor.name==="HomeScene"')
    assert p.evaluate('app.state.bookmark.lesson')==lesson
    p.evaluate('app.eng.scene.play()'); p.wait_for_function('app.eng.scene.steps')
    print('PASS sleeping ten minutes costs nothing, and overnight returns to town with the lesson saved')

    # The browser drops the storage connection: the next save reopens it.
    p.evaluate('async()=>{app.store.db.close();app.state.test=1;await app.save(true)}')
    assert p.evaluate('async()=>(await app.store.get(app.rec.id)).state.test')==1
    # The database cannot be used at all: the copy goes elsewhere and is taken back later.
    p.evaluate('''async()=>{const o=indexedDB.open;IDBFactory.prototype.open=()=>{throw Error('blocked')};app.store.db.close();app.state.test=2;await app.save(true)}''')
    assert p.evaluate('app.store.db')is None
    begin(p); assert p.evaluate('app.state.test')==2 and p.evaluate('!!app.store.db') and p.evaluate('localStorage.length')==0
    print('PASS saves survive a lost storage connection')
    # A record that cannot be read is left alone and the child can still start.
    p.evaluate('async()=>{await app.store.put({id:"green",color:"green",state:"broken",updated:1})}')
    begin(p); assert p.evaluate('app.rec.id')!='green'
    assert p.evaluate('async()=>(await app.store.get("green")).state')=='broken'
    p.evaluate(SEED,3)
    print('PASS a damaged record does not block the start')

    # Two tabs: the older one takes the newer progress when it is used again.
    q=open_page(ctx,errors); begin(q,site.url)
    q.evaluate('async()=>{app.state.test=9;await app.save(true)}'); q.close()
    p.evaluate('app.returned(5000)'); p.wait_for_function('app.state.test===9')
    print('PASS an older tab takes up newer progress')

    # Weeks away: a welcome, everything kept.
    p.evaluate('async()=>{const r=await app.store.get(app.rec.id);r.state.items["gpc:s"]={id:"gpc:s",kind:"gpc",rung:4,hl:50,last:1,a:[]};r.updated=Date.now()-30*864e5;await app.store.put(r)}')
    begin(p); assert 'おかえり' in p.evaluate('app.eng.scene.notice.ja'); shot(p,'welcome-back')
    assert p.evaluate('Object.keys(app.state.units).length')>=3
    print('PASS a month away brings a welcome and loses nothing')

    # A clip that never arrives: retry, then a way on. Nothing is scored.
    p.evaluate('''()=>{app.audio.play=async()=>'missing';app.state.seenActs={'blend-choose':1,'listen-pick':1};
      import('./src/game/lesson.js').then(({LessonScene})=>{
        const s=new LessonScene(app,app.C.lessons.L3_3);
        s.run=async function(){this.outing='skip';await this.runQuestions({type:'blend',n:1,focus:[]});window.over=true;};
        app.eng.go(s);window.s=s;});}''')
    again="app.eng.scene.ui.find(u=>u.label.startsWith('おとを'))"
    p.wait_for_function('app.eng.scene.ui?.length===1 && !!'+again); p.evaluate(again+'.onTap()')
    p.wait_for_function('app.eng.scene.ui.some(u=>u.label==="つぎへ")'); shot(p,'sound-missing')
    p.evaluate('app.eng.scene.ui.find(u=>u.label==="つぎへ").onTap()')
    p.wait_for_function('window.over'); assert p.evaluate('s.results.length')==0
    print('PASS a missing clip can be passed without a score')

    # Repeated mistakes lead to an example, then a solo turn.
    begin(p); p.evaluate(BOT)
    p.evaluate('''async()=>{app.state.seenActs={'blend-choose':1};
      const {LessonScene}=await import('./src/game/lesson.js');
      const s=new LessonScene(app,app.C.lessons.L3_3);window.s=s;window.turns=[];window.over=false;
      s.shouldStop=()=>false;
      s.run=async function(){this.outing='skip';await this.runQuestions({type:'blend',n:4,focus:[]});window.over=true;};
      const ask=s.ask;s.ask=async function(q){turns.push(!!q.model);return ask.call(this,q);};
      app.eng.go(s);await bot({accuracy:0,stop:()=>window.over});}''')
    turns=p.evaluate('turns'); at=turns.index(True)
    assert at==2 and not turns[-1],turns
    print('PASS two mistakes bring an example, then a turn alone',turns)

    # A recorded Japanese line plays before an example and before help. Any clip will do here.
    begin(p); p.evaluate('''async()=>{app.audio.manifest['ja:blend-choose_start']=app.audio.manifest['ja:blend-choose_help']='w_cat.mp3';
      app.audio.play=async k=>{app.audio.log.push(...[].concat(k));return 'played';};
      app.state.seenActs={};app.audio.log.length=0;
      const {LessonScene}=await import('./src/game/lesson.js');
      const s=new LessonScene(app,app.C.lessons.L3_3);window.s=s;
      s.run=async function(){this.outing='skip';await this.runQuestions({type:'blend',n:2,focus:[]});};app.eng.go(s);}''')
    p.wait_for_function('s.demo && s.ui.some(u=>u.idx!=null)'); assert p.evaluate('app.audio.log[0]')=='ja:blend-choose_start'
    p.wait_for_function('!s.speaking && s.ui[0].enabled'); p.wait_for_timeout(200)
    p.evaluate('s.ui.find(u=>u.idx!=null&&u.idx!==s.cur.answer).onTap(s.ui.find(u=>u.idx!=null&&u.idx!==s.cur.answer),0,0)')
    p.wait_for_function("app.audio.log.includes('ja:blend-choose_help')")
    print('PASS a recorded Japanese line plays with an example and with help')

    # Finish the course in the browser: the last lesson of Unit 46, celebration, graduation, then review and the shelf.
    ctx2=b.new_context(viewport={'width':1366,'height':598},service_workers='block')
    p=open_page(ctx2,errors); begin(p,site.url); p.evaluate(BOT)
    p.evaluate(SEED,46)
    p.evaluate('bot({stop:s=>s.constructor.name==="CelebrateScene" && s.t>1.6})',None)
    shot(p,'last-unit'); assert p.evaluate('app.state.units[46].passed && app.eng.scene.graduate')
    p.evaluate('app.eng.scene.ui[0].onTap()'); p.wait_for_function('app.eng.scene.constructor.name==="GraduationScene"')
    p.wait_for_timeout(500); shot(p,'graduation')
    assert p.evaluate('!!app.state.graduated && app.state.hat')=='grad'
    p.evaluate('app.goHome()'); shot(p,'town-after')
    assert p.evaluate('app.eng.scene.next===null || app.eng.scene.next.after')
    p.evaluate('app.state.items["gpc:igh"]={id:"gpc:igh",kind:"gpc",rung:4,hl:24,last:Date.now()-30*864e5,a:[]};app.goHome()')
    assert p.evaluate('app.eng.scene.next.after'); shot(p,'town-review')
    done=p.evaluate('app.state.stats.sessions')
    p.evaluate('n=>bot({stop:s=>app.state.stats.sessions>n && s.finT && s.t-s.finT>.5})',done); shot(p,'review-done')
    print('PASS Unit 46 to graduation, with review after it')
    p.evaluate('app.openLibrary()'); shot(p,'shelf')
    p.evaluate('app.eng.scene.ui[1].onTap()'); shot(p,'book-choice')
    p.evaluate('app.eng.scene.ui[1].onTap()'); p.wait_for_function('app.eng.scene.book')
    p.evaluate('bot({stop:s=>s.constructor.name==="Library"})')
    assert p.evaluate('Object.values(app.state.units).some(u=>Object.values(u.stories||{}).some(s=>s.again===1))')
    print('PASS a book is chosen, read alone and put back')
    for tab,name in ((0,'stickers'),(1,'hats')):
        p.evaluate('async t=>{const {StickerScene}=await import("./src/game/rewards.js");app.eng.go(new StickerScene(app,t))}',tab); shot(p,name)

    # A phone: near misses count, and upright it asks for a turn.
    ctx3=b.new_context(viewport={'width':667,'height':375},has_touch=True,device_scale_factor=2,service_workers='block')
    p=open_page(ctx3,errors); begin(p,site.url); p.evaluate(SEED,3)
    p.evaluate('app.eng.scene.play()'); p.wait_for_function('app.eng.scene.home && app.eng.scene.steps')
    x,y=p.evaluate('(()=>{const e=app.eng,h=app.eng.scene.home;return [e.ox+(h.x+h.w+12)*e.scale,e.oy+(h.y+h.h/2)*e.scale]})()')
    shot(p,'phone'); p.touchscreen.tap(x,y); p.wait_for_function('app.eng.scene.constructor.name==="HomeScene"')
    p.set_viewport_size({'width':375,'height':667}); shot(p,'phone-upright')
    print('PASS a phone sized screen accepts a near miss')
    assert not errors,errors
    b.close()
