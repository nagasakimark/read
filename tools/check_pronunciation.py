"""Compare every word's taught sounds with the CMU Pronouncing Dictionary (en-US), and
flag made-up words that are real words or sound like one.
Needs: pip install cmudict wordfreq. Printed lines are for review, not all are mistakes:
unstressed endings are taught with their full vowel, and a few sound-alikes are harmless."""
import os
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
import json,re,cmudict
from wordfreq import zipf_frequency as z
d=cmudict.dict()
W=json.load(open(ROOT+'/curriculum/words.json'))
G={g['id']:g for g in json.load(open(ROOT+'/curriculum/gpcs.json'))}
M={'S':'s','M':'m','T':'t','AE':'a','IH':'i','N':'n','P':'p','AA':'o','D':'d','G':'g','K':'k','EH':'e','AH':'u','R':'r','HH':'h','B':'b','F':'f','L':'l','JH':'dj','V':'v','W':'w','Y':'y','Z':'z','SH':'sh','CH':'ch','TH':'th','DH':'dh','NG':'ng','IY':'ee','UW':'oo','EY':'ai','OW':'oa','AY':'igh','AW':'ow','OY':'oi','UH':'uu','ER':'ur','AO':'aw','ZH':'zh'}
def conv(p):
    q=[M[re.sub(r'\d','',x)] for x in p]; s=' '.join(q)
    st=[x for x in p]
    # reduce
    q=['schwa' if re.match('AH0',x) else M[re.sub(r'\d','',x)] for x in p]; s=' '+' '.join(q)+' '
    for a,b in [(' o r ',' ar '),(' aw r ',' or '),(' e r ',' air '),(' i r ',' ear '),(' ee r ',' ear ')]: s=s.replace(a,b)
    return s.strip()
def norm(s):
    s=' '+s+' '
    s=s.replace(' schwa ',' u ').replace(' aw ',' o ')   # cot/caught, schwa/strut
    return s.strip()
bad=[];miss=[]
pr={}
for w,ps in d.items():
    if z(w,'en')>=2.3:
        for p in ps: pr.setdefault(norm(conv(p)),[]).append(w)
for w in W:
    ph=norm(' '.join(w['ph'])); t=w['t'].lower()
    if w['tier'] in('silly',):
        real=z(t,'en')>=2.6
        homo=[x for x in pr.get(ph,[]) if z(x,'en')>=3]
        if real or homo: print('SILLY',w['u'],w['id'],ph,'freq %.1f'%z(t,'en'),homo[:5])
    elif w['tier']!='epen':
        if t not in d: miss.append(t);continue
        c=[norm(conv(p)) for p in d[t]]
        if ph not in c: bad.append((w['u'],w['id'],' '.join(w['ph']),[conv(p) for p in d[t]]))
print('MISSING',miss)
for b in bad: print('PRON',*b)
