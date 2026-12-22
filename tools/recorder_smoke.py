"""Record with a pretend microphone: words hands-free, then sounds by holding the space bar. Import the saved file into a copy."""
from smoke_lib import *
import json, subprocess, tempfile, shutil, wave, sys
import numpy as np
RATE=48000; rng=np.random.default_rng(3); tmp=tempfile.mkdtemp()
voice=lambda s,a=.3: a*np.sin(2*np.pi*220*np.arange(int(s*RATE))/RATE)*np.minimum(1,np.minimum(np.arange(int(s*RATE)),np.arange(int(s*RATE))[::-1])/600)*(1+.4*np.sin(2*np.pi*900*np.arange(int(s*RATE))/RATE))
def mic(name,parts):
    x=np.concatenate([np.zeros(int(p*RATE)) if isinstance(p,(int,float)) else p for p in parts]); x=x+rng.normal(0,.0008,len(x))
    f=f'{tmp}/{name}.wav'
    with wave.open(f,'wb') as w: w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((np.clip(x,-1,1)*32767).astype('<i2').tobytes())
    return f
def browser(pw,f): return pw.chromium.launch(channel='chrome',args=['--use-fake-ui-for-media-stream','--use-fake-device-for-media-stream','--use-file-for-fake-audio-capture='+f+'%noloop'])
def shot2(p,n):
    if os.getenv('SHOTS'): p.screenshot(path=os.path.join(os.environ['SHOTS'],n+'.png'))
with sync_playwright() as pw:
    site=Site(); errors=[]
    # Silence, four words with ordinary gaps, a mouse click, a shout that clips, then a good one.
    b=browser(pw,mic('words',[3.2,voice(.5),.7,voice(.4),.7,voice(.6),.7,voice(.45),.8,voice(.012),.8,np.clip(voice(.5,3),-1,1),1.2,voice(.5),6]))
    p=open_page(b.new_context(viewport={'width':1366,'height':700},accept_downloads=True),errors); p.goto(site.url+'tools/recorder.html')
    p.wait_for_function('window.recorder'); shot2(p,'rec-start')
    p.click('text=Words >> nth=0'); order=p.evaluate("()=>null")
    p.keyboard.press(' '); p.wait_for_function('recorder.takes.size>=2',timeout=20000); shot2(p,'rec-words')
    p.wait_for_function("document.querySelector('#tip').textContent.startsWith('Too loud')",timeout=20000); shot2(p,'rec-loud'); assert p.evaluate('recorder.takes.size')==4
    p.wait_for_function('recorder.takes.size===5',timeout=20000)
    secs=p.evaluate('[...recorder.takes.values()].map(t=>t.secs)'); assert all(abs(a-b)<.09 for a,b in zip(secs,[.5,.4,.6,.45,.5])),secs
    ids=p.evaluate('[...recorder.takes.keys()]')
    # Pause, go back one, reload: nothing is lost.
    p.keyboard.press(' '); assert not p.evaluate('recorder.state.on'); p.keyboard.press('Backspace'); assert p.evaluate('recorder.at.id')==ids[-1]
    p.on('dialog',lambda d:d.accept()); p.reload(); p.wait_for_function('window.recorder'); assert p.evaluate('[...recorder.takes.keys()].length')==5
    # Listen back and reject one, then save one file.
    p.click('text=Words >> nth=0'); p.keyboard.press('l'); first=None
    p.wait_for_function("document.querySelector('#state').textContent.includes('1 of 5')"); p.keyboard.press('r')
    p.wait_for_function("document.querySelector('#state').textContent.startsWith('1 to record again')",timeout=30000); assert p.evaluate('recorder.takes.size')==4; shot2(p,'rec-back')
    with p.expect_download() as d: p.click('#save')
    out=f'{tmp}/'+d.value.suggested_filename; d.value.save_as(out); assert out.endswith('.zip'); subprocess.run(['unzip','-tq',out],check=True,stdout=subprocess.DEVNULL)
    assert p.evaluate("document.querySelector('#save').disabled"); b.close()
    # The letter sounds: hold the space bar. A quiet breath such as th is accepted.
    breath=rng.normal(0,.012,int(.6*RATE)); b=browser(pw,mic('sounds',[4,voice(.7),3,breath,8]))
    p=open_page(b.new_context(viewport={'width':1366,'height':700},accept_downloads=True),errors); p.goto(site.url+'tools/recorder.html'); p.wait_for_function('window.recorder')
    p.keyboard.press(' '); p.wait_for_function("recorder.state.on&&!recorder.state.settle"); shot2(p,'rec-sound')
    for n in (1,2):
        p.keyboard.down(' '); p.wait_for_function('recorder.state.loud>.01',timeout=20000); p.wait_for_function('recorder.state.loud<.002'); p.wait_for_timeout(200); p.keyboard.up(' '); p.wait_for_function('n=>recorder.takes.size===n',arg=n)
    s=p.evaluate('[...recorder.takes.values()].map(t=>t.secs)'); assert abs(s[0]-.7)<.1 and abs(s[1]-.6)<.15,s
    for w,h in ((1024,640),(1366,650)):
        p.set_viewport_size({'width':w,'height':h}); r=p.evaluate("()=>{const bad=[];for(const e of document.querySelectorAll('button,#card,#say')){const b=e.getBoundingClientRect();if(b.width&&(b.right>innerWidth+1||b.left<-1))bad.push(e.id||e.textContent)}return bad}"); assert not r,(w,r)
    with p.expect_download() as d: p.click('#save')
    out2=f'{tmp}/two.zip'; d.value.save_as(out2); b.close(); assert not errors,errors
# Import both files into a copy of the project.
copy=f'{tmp}/copy'; shutil.copytree('.',copy,ignore=shutil.ignore_patterns('.git','assets','originals','replaced'))
env={**os.environ,'READ_ROOT':copy}
for f,n in ((out,4),(out2,2)):
    said=subprocess.run(['node','tools/apply_recordings.mjs',f],cwd=copy,env=env,capture_output=True,text=True); assert f'{n} recordings imported' in said.stdout,(said.stdout,said.stderr)
shutil.rmtree(tmp); print('PASS hands-free, hold to talk, warnings, redo, reload, listen back, one file, import')
