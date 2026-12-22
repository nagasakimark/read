"""Every screen of the app as pictures, with a check for buttons that overlap or leave the stage.
Usage: python3 tools/gallery.py OUTDIR [WIDTHxHEIGHT] [only-names-containing]"""
from smoke_lib import *
import sys, json
out=sys.argv[1]; os.makedirs(out,exist_ok=True)
w,h=map(int,(sys.argv[2] if len(sys.argv)>2 else '1366x598').split('x')); only=sys.argv[3] if len(sys.argv)>3 else ''
SETUP='''async()=>{
  const im=f=>import('/src/'+f);
  const [L,R,S,M,P,Q,O,V,G]=await Promise.all(['game/lesson.js','game/rewards.js','game/scenes.js','learn/mastery.js','learn/lessonplan.js','learn/questions.js','learn/outings.js','learn/rng.js','game/minigames.js'].map(im));
  const {Outing}=await im('game/outing.js'), {IntroScene}=await im('game/intro.js'), {readStory}=await im('game/storybook.js');
  app.audio.play=async()=>'played'; app.audio.sfx=()=>{};
  const seed=(units,extra)=>{const s=M.newState({color:'green'});s.seenIntro=true;s.seenActs={};const now=Date.now();
    for(const u of app.C.units){if(u.id>=units)break;const x=M.unitState?M.unitState(s,u.id):(s.units[u.id]={lessonsDone:{},stories:{}});
      for(const l of u.lessons)x.lessonsDone[l.id]=now;x.passed=true;x.passedAt=now;for(const v of u.vocab||[])s.items['voc:'+v]={id:'voc:'+v,kind:'voc',rung:4,hl:900,last:now,a:[{t:now,ok:1,ev:'recall',act:'vocab-match',o:3}]};
      for(const g of u.newGpcs)s.items['gpc:'+g]={id:'gpc:'+g,kind:'gpc',rung:4,hl:900,last:now,a:[{t:now,ok:1,ev:'recall',act:'recall-flash',o:4}]};
      for(const b of u.stories||[])x.stories[b]={reads:{1:now},decoded:b.endsWith('a')||b.endsWith('b'),q:true};}
    for(const t of app.C.trickyList)if(t.release<units)s.items['tr:'+t.id]={id:'tr:'+t.id,kind:'tricky',rung:4,hl:900,last:now,a:[{t:now,ok:1,ev:'recall',act:'heart-build',o:4}]};
    s.days={last:null,total:units*3};extra?.(s);app.rec.state=s;app.state=s;app.rng=V.makeRng(7);return s;};
  for(const f of ['book-1','book-2','book-3','book-4'])0;
  const lesson=(id,run,kind)=>{const spec=typeof id==='object'?id:app.C.lessons[id];const s=new L.LessonScene(app,spec);s.run=async function(){this.outing='skip';this.stepNo=3;this.steps=this.steps||[];try{await run.call(this,this);}catch(e){if(!this.dead)console.error(e)}};app.eng.go(s);return s;};
  const guides=s=>{for(let i=1;i<5;i++)s.seenActs['book-'+i]=1;s.gameGuides={hop:1,pond:1,trail:1,race:1};};
  const act=(name,mode)=>{for(const u of app.C.units)for(const l of u.lessons){const ctx={unit:u.id,used:new Set(),now:1},rng=V.makeRng(u.id+4);
      for(const st of P.planLesson(app.C,M.newState(),l,rng,1)){if(['close','concept','story','retrieval'].includes(st.type))continue;
        for(const q of P.stepQuestions(app.C,M.newState(),st,rng,ctx))if(q.act===name&&!q.model&&(u.id>=(mode?.from||0)))return [q,l];}}};
  const activity=(name,mode={})=>{const s=seed(6);guides(s);if(!mode.demo)s.seenActs[name]=1;const [q,l]=act(name,mode);
    const sc=lesson(l,async function(){await this.ask(q);});window.after=mode.wrong?()=>{
      const u=sc.ui.find(u=>u.idx!=null&&u.idx!==q.answer);
      if(u)u.onTap(u,u.x+u.w-20,u.y+u.h-20);else{const b=sc.bld;const n=b.slotItems.length;const ord=[...b.slotItems].map(x=>b.trayItems.find(t=>t.label===x.label&&!(t._u)&&(t._u=1)));ord.reverse();ord.forEach((t,i)=>setTimeout(()=>sc.ui.find(u=>u.t===t).onTap(),i*250));}}:null;return sc;};
  const S2={};const add=(n,f,wait=700)=>S2[n]=[f,wait];
  add('00-title',()=>{app.eng.go(new S.BootScene(app));});
  for(let i=0;i<5;i++)add('01-intro-'+(i+1),()=>{seed(0);const s=new IntroScene(app,()=>{});app.eng.go(s);s.p=i;s.build();});
  add('02-start-choice',()=>{seed(0);app.eng.go(new S.StartChoiceScene(app));});
  add('03-placement',()=>{const s=seed(0);app.eng.go(new L.LessonScene(app,S.placementSpec()));});
  add('10-town-new',()=>{seed(0);app.goHome();});
  add('11-town',()=>{seed(9);app.goHome();});
  add('12-town-practice',()=>{seed(9,s=>{const u=s.units[9]={lessonsDone:{},stories:{}};for(const l of app.C.unitById[9].lessons)u.lessonsDone[l.id]=1;});app.goHome();});
  add('13-town-complete',()=>{seed(47,s=>{s.graduated=1;s.hat='grad'});app.goHome();});
  for(const st of [0,1,3,5,6,7,8])add('14-course-'+st,()=>{seed(st?app.C.course.stages[st].units[0]+(st<7?2:0):0);app.goHome();const h=app.eng.scene;h.course=true;h.page=st;h.build();});
  add('15-course-locked',()=>{seed(3);app.goHome();const h=app.eng.scene;h.course=true;h.build();h.tapNode(h.nodes.at(-1));});
  add('20-stickers',()=>{seed(9);app.eng.go(new R.StickerScene(app,0));});
  add('21-hats',()=>{seed(12);app.eng.go(new R.StickerScene(app,1));});
  add('22-gems',()=>{seed(19);app.eng.go(new S.MasteryScene(app));});
  add('23-shelf',()=>{seed(9);app.openLibrary();});
  add('24-shelf-empty',()=>{seed(0);app.openLibrary();});
  add('25-book-choice',()=>{seed(9);app.openLibrary();app.eng.scene.ui[1].onTap();});
  add('26-games',()=>{seed(9);app.eng.go(new G.GamesScene(app));});
  add('27-games-locked',()=>{seed(0);app.eng.go(new G.GamesScene(app));});
  for(const g of ['catch','ladder','dragon','beast'])add('28-mini-'+g,()=>{seed(9);app.eng.go(new G.MiniScene(app,g));},1500);
  const acts=['same-different','syllable','initial-sound','recall-flash','listen-pick','minimal-pair','blend-choose','read-match','pseudo','tricky-choose','spell-tiles','heart-build','word-chain','dictation','syllable-chop','word-sum','affix-build'];
  for(const a of acts){add('30-'+a,()=>activity(a));add('31-'+a+'-wrong',()=>activity(a,{wrong:true}),900);}
  for(const a of ['vocab-match','vocab-hear','vocab-gap','reply','name-pick','case-match']){add('34-'+a,()=>activity(a));add('35-'+a+'-wrong',()=>activity(a,{wrong:true}),900);}
  const Qs=await im('learn/questions.js');
  const one=(name,q)=>add('36-'+name,()=>{guides(seed(47));app.state.seenActs[q.act]=1;lesson('L46_1',async function(){await this.ask(q);});});
  const longest=f=>(a,b)=>f(b).length-f(a).length;
  one('gap-longest',Qs.vocabGap(app.C,[...app.C.gapList].sort(longest(g=>g.text))[0].text,46,V.makeRng(1)));
  one('reply-longest',Qs.reply(app.C,[...app.C.talkList].sort(longest(t=>t.q+t.a))[0].id,V.makeRng(1)));
  one('match-longest',Qs.vocabMatch(app.C,[...app.C.vocabList].sort(longest(v=>v.ja))[0].id,46,V.makeRng(1)));
  one('hear-longest',Qs.vocabHear(app.C,[...app.C.vocabList].sort(longest(v=>v.t))[0].id,46,V.makeRng(1)));
  one('match-nopic',Qs.vocabMatch(app.C,app.C.vocabList.find(v=>!v.pic&&v.u===40).id,46,V.makeRng(1)));
  add('41-words',()=>{seed(39);lesson('L39_1',async function(){await this.wordsIntro(app.C.lessons.L39_1.words.slice(0,4));});},1500);
  add('41-words-long',()=>{seed(45);lesson('L45_2',async function(){await this.wordsIntro([...app.C.vocabList].sort(longest(v=>v.t)).slice(0,4).map(v=>v.id));});},1500);
  add('41-words-three',()=>{seed(40);lesson('L40_1',async function(){await this.wordsIntro([...app.C.vocabList].sort(longest(v=>v.ja)).slice(0,3).map(v=>v.id));});},1500);
  add('41-names',()=>{seed(7);lesson('L7_1',async function(){await this.namesIntro(['a','g','q','w']);});},1500);
  add('48-class-word',()=>{seed(9);const s=new S.ClassScene(app);s.unit=43;app.eng.go(s);s.i=2;s.rebuild();});
  add('14-course-8-new',()=>{seed(39);app.goHome();const h=app.eng.scene;h.course=true;h.page=8;h.build();});
  add('32-same-different-demo',()=>activity('same-different',{demo:true}));
  add('32-spell-demo',()=>activity('spell-tiles',{demo:true}));
  add('33-recall-late',()=>activity('recall-flash',{from:23}));
  add('33-blend-late',()=>activity('blend-choose',{from:33}));
  add('33-spell-late',()=>activity('spell-tiles',{from:32}));
  add('33-dictation-late',()=>activity('dictation',{from:36}));
  add('40-meet',()=>{seed(2);lesson('L3_1',async function(){this.instr='meet';await this.meet({type:'meet',gpc:'d'});});});
  add('40-meet-digraph',()=>{seed(8);lesson('L8_1',async function(){this.instr='meet';await this.meet({type:'meet',gpc:'sh'});});});
  add('40-trace-demo',()=>{seed(2);lesson('L3_1',async function(){await this.trace({type:'meet',gpc:'d'});});},900);
  const T=await im('game/trace.js');
  for(const ch of 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ')add('45-trace-'+(ch<'a'?'big-':'')+ch,()=>{seed(9);const s=new T.TraceScene(app,ch,ch<'a');app.eng.go(s);s.tracer.demo=null;const f=s.tracer.f;f.at=Math.floor(f.stroke.length*.35);},100);
  add('46-trace-list',()=>{seed(9,s=>{s.traced={a:1,s:1,m:2}});app.eng.go(new T.TraceScene(app));});
  add('46-trace-list-big',()=>{seed(9);app.eng.go(new T.TraceScene(app,null,true));});
  add('47-trace-done',()=>{seed(9);const s=new T.TraceScene(app,'g');app.eng.go(s);s.tracer.turn=2;s.tracer.f.done=true;});
  add('41-heart',()=>{seed(3);lesson('L3_1',async function(){await this.heartIntro('the');});});
  add('42-concept-syl',()=>{seed(32);lesson('L32_1',async function(){await this.concept({type:'concept',kind:'syl',n:3});});window.after=()=>app.eng.scene.ui[1].onTap();});
  add('43-concept-morph',()=>{seed(34);lesson('L34_1',async function(){await this.concept({type:'concept',kind:'morph',n:3});});window.after=()=>app.eng.scene.ui[1].onTap();});
  const book=(id,m,after)=>()=>{guides(seed(9));lesson({id:'x',unit:app.C.stories[id].unit,kind:'lesson',newGpcs:[]},async function(){await readStory(this,app.C.stories[id],m,()=>{});});window.after=after;};
  const page=()=>app.eng.scene.ui.find(u=>u.label?.startsWith('ひらく')).onTap();
  add('50-book-cover',book('s9b',1));add('50-book-cover4',book('s9b',4));add('51-book-page',book('s9b',1,page),1300);add('52-book-page-painted',book('s2a',1,page),1300);
  add('53-book-end',book('s1a',1,async()=>{page();const s=app.eng.scene;for(let i=0;i<4;i++){await new Promise(r=>setTimeout(r,900));if(s.book?.page<3)s.ui.find(u=>u.icon==='fwd')?.onTap();}}),4600);
  add('54-book-guide',()=>{seed(9);lesson({id:'x',unit:9,kind:'lesson',newGpcs:[]},async function(){await readStory(this,app.C.stories.s9b,3,()=>{});});},900);
  const quiz=(id,k)=>()=>{guides(seed(9));lesson({id:'x',unit:9,kind:'lesson',newGpcs:[]},async function(){const b=app.C.stories[id];const {storyClue}=await im('game/coaching.js');const i=b.questions.findIndex(k);await this.storyQ(b.questions[i],storyClue(b,i),b);});};
  add('55-quiz-picture',quiz('s19c',q=>q.type==='literal'));add('56-quiz-line',quiz('s19c',q=>q.line!=null));
  add('57-quiz-clue',()=>{quiz('s19c',q=>q.type==='literal')();window.after=()=>app.eng.scene.ui.find(u=>u.label==='わからない').onTap();});
  {const long=app.C.storyList.filter(b=>b.long), page1=()=>app.eng.scene.ui.find(u=>u.label?.startsWith('ひらく')).onTap(), most=[...long].sort((a,b)=>Math.max(...b.pages.map(p=>p.text.length))-Math.max(...a.pages.map(p=>p.text.length)))[0];
   for(const b of long)add('58-long-'+b.id,book(b.id,1),500);
   add('58-page-longest',()=>{const n=most.pages.findIndex(p=>p.text.length===Math.max(...most.pages.map(p=>p.text.length)));book(most.id,1,()=>{page1();const s=app.eng.scene;setTimeout(()=>{s.book.page=n;},400);})();},1300);
   for(const b of long)b.questions.forEach((q,i)=>{add('59-q-'+b.id+'-'+i,()=>{guides(seed(47));lesson({id:'x',unit:b.unit,kind:'lesson',newGpcs:[]},async function(){const {storyClue}=await im('game/coaching.js');await this.storyQ(q,storyClue(b,i),b);});window.after=()=>app.eng.scene.ui.find(u=>u.label==='わからない').onTap();});});}
  const finish=(id,over={})=>()=>{seed(9,s=>{const u=s.units[9]={lessonsDone:{},stories:{}};if(over.almost)for(const l of app.C.unitById[9].lessons)if(l.id!==id)u.lessonsDone[l.id]=1;});const spec=id==='P9'?P.practiceSpec(9):app.C.lessons[id];
    if(id==='P9')for(const l of app.C.unitById[9].lessons)app.state.units[9].lessonsDone[l.id]=1;
    lesson(spec,async function(){this.results=Array(18).fill(true).fill(false,0,2);this.stopped=over.stopped||null;if(over.stopped)app.state.bookmark={lesson:spec.id,plan:'[]',step:0};await this.finish();});};
  add('60-finish',finish('L9_1'),1800);add('61-finish-last',finish('L9_5',{almost:true}),1800);add('62-finish-practice',finish('P9'),1800);add('63-finish-time',finish('L9_2',{stopped:'time'}),1500);add('64-finish-tired',finish('L9_2',{stopped:'tired'}),1500);
  add('60-finish-topic',()=>{seed(39);lesson('L39_1',async function(){this.results=Array(18).fill(true);await this.finish();});},1800);
  add('70-celebrate-unit',()=>{seed(8);app.eng.go(new R.CelebrateScene(app,{unit:7,stage:null,hat:'party',stickers:R.stickerList(app.C).filter(s=>s.unit===7).map(s=>s.pic)}));},2300);
  add('71-celebrate-stage',()=>{seed(17);app.eng.go(new R.CelebrateScene(app,{unit:16,stage:3,hat:'tophat',stickers:R.stickerList(app.C).filter(s=>s.unit===16).map(s=>s.pic)}));},2300);
  add('72-graduation',()=>{seed(47);app.eng.go(new R.GraduationScene(app));},1500);
  for(const g of ['pond','trail','race']){if(g==='race')add('80-'+g+'-guide',()=>{seed(9);app.eng.go(new Outing(app,g,O.pool(app,8)));},1600);
    add('81-'+g,()=>{guides(seed(9));app.eng.go(new Outing(app,g,O.pool(app,8)));},2600);}
  add('81-pond-fence',()=>{guides(seed(9));app.eng.go(new Outing(app,'pond',O.pool(app,8)));window.after=()=>{const f=app.eng.scene.flock;f.heard=true;f.now.ponds.find(p=>p!==f.goal).shut=2;app.eng.scene.current.miss=true;};},900);
  add('81-trail-choice',()=>{guides(seed(9));app.eng.go(new Outing(app,'trail',O.pool(app,8)));window.after=()=>{const s=app.eng.scene;s.index=5;s.dash.s=s.dash.sec.len-40;};},2600);
  add('82-hop',()=>{guides(seed(9));app.eng.go(new Outing(app,'hop',O.pool(app,8)));},3000);
  window.screens=S2;return Object.keys(S2);
}'''
CHECK='''()=>{const s=app.eng.scene, bad=[], ui=[...(s.fixed||[]),...(s.ui||[])].filter(u=>u&&u.visible!==false&&!(u.customDraw&&/^\\(\\)\\s*=>\\s*\\{\\s*\\}$/.test(String(u.customDraw))));
  const n=u=>u.label||u.icon||'card@'+Math.round(u.x)+','+Math.round(u.y), top=app.eng.top||0,H=598+(app.eng.bottom||0);
  for(const u of ui){if(u.x<-1||u.y<-top-1||u.x+u.w>1367||u.y+u.h>H+1)bad.push('off stage: '+n(u));}
  for(let i=0;i<ui.length;i++)for(let j=i+1;j<ui.length;j++){const a=ui[i],b=ui[j],x=Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x),y=Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y);if(x>4&&y>4)bad.push('overlap: '+n(a)+' / '+n(b)+' '+Math.round(x)+'x'+Math.round(y));}
  return bad;}'''
if __name__=='__main__':
    with sync_playwright() as pw:
        b=pw.chromium.launch(channel='chrome',args=['--autoplay-policy=no-user-gesture-required']); site=Site(); errors=[]
        p=open_page(b.new_context(viewport={'width':w,'height':h},service_workers='block'),errors); begin(p,site.url)
        p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
        names=p.evaluate(SETUP); found=0
        for n in names:
            if only and only not in n: continue
            try:
                wait=p.evaluate('n=>{window.after=null;screens[n][0]();return screens[n][1]}',n)
                p.wait_for_timeout(600)
                p.evaluate('()=>{window.after?.()}'); p.wait_for_timeout(wait)
                for x in p.evaluate(CHECK): print(n,x); found+=1
                p.screenshot(path=f'{out}/{n}.png')
            except Exception as e: print(n,'FAILED',str(e).split("\n")[0][:160]); found+=1
            for e in errors: print(n,'error',e[:200])
            errors.clear()
        print(len(names),'screens,',found,'notes'); b.close()
