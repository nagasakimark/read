"""Provisional word and sentence clips with the Piper LJSpeech voice, in the course accent (en-US).
Replaced by real recordings later. Letter sounds (gpc:*) are not touched: see tools/make_audio.py.

  PIPER_VOICE=/path/en_US-ljspeech-high.onnx python3 tools/make_voice.py          # only missing or changed clips
  PIPER_VOICE=... python3 tools/make_voice.py --check                             # list what is out of date

The model's own settings use a British, r-less front end, which contradicts ar / er / air as taught here.
Made-up words are spoken from their taught sounds instead of a guess from the spelling.
audio_src/voice.json records the sounds behind every clip, so a changed word or line is remade."""
import hashlib, json, os, re, subprocess, sys, warnings
from multiprocessing import Pool
warnings.filterwarnings('ignore')
import numpy as np
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cur = lambda n: json.load(open(f'{ROOT}/curriculum/{n}.json', encoding='utf8'))
slug = lambda s: re.sub(r'[^a-z0-9]+', '_', s.lower()).strip('_')

IPA = {'s':'s','m':'m','t':'t','a':'æ','i':'ɪ','n':'n','p':'p','o':'ɑː','d':'d','g':'ɡ','k':'k','e':'ɛ','u':'ʌ','r':'ɹ','h':'h','b':'b','f':'f','l':'l','dj':'dʒ','v':'v','w':'w','y':'j','z':'z',
  'sh':'ʃ','ch':'tʃ','th':'θ','dh':'ð','ng':'ŋ','ee':'iː','oo':'uː','ai':'eɪ','oa':'oʊ','igh':'aɪ','ow':'aʊ','oi':'ɔɪ','uu':'ʊ','ar':'ɑːɹ','or':'ɔːɹ','ur':'ɜː','air':'ɛɹ','ear':'ɪɹ','aw':'ɔː','schwa':'ə','zh':'ʒ'}
VOWEL = {'a','i','o','e','u','ee','oo','ai','oa','igh','ow','oi','uu','ar','or','ur','air','ear','aw','schwa'}
# Same spelling, two words: say the one this course teaches.
SAY = {'live':'lˈɪv','use':'jˈuːz','read':'ɹˈiːd','wind':'wˈɪnd','a':'ʌ','the':'ðə','I':'ˈaɪ','bow':'bˈoʊ','thirteen':'θɜːtˈiːn'}

# Letter names, American: zee, not zed.
NAMES = dict(a='ˈeɪ', b='bˈiː', c='sˈiː', d='dˈiː', e='ˈiː', f='ˈɛf', g='dʒˈiː', h='ˈeɪtʃ', i='ˈaɪ', j='dʒˈeɪ', k='kˈeɪ', l='ˈɛl', m='ˈɛm', n='ˈɛn', o='ˈoʊ', p='pˈiː', q='kjˈuː', r='ˈɑːɹ', s='ˈɛs', t='tˈiː', u='jˈuː', v='vˈiː', w='dˈʌbəljˌuː', x='ˈɛks', y='wˈaɪ', z='zˈiː')

def from_sounds(ph):
    out, done = [], False
    for i, p in enumerate(ph):
        if p in VOWEL and p != 'schwa' and not done: out.append('ˈ'); done = True
        out.append('ɚ' if p == 'ur' and i == len(ph) - 1 and i > 1 and out.count('ˈ') and any(x in VOWEL for x in ph[:i]) else IPA[p])
    return ''.join(out)

def script(voice):
    words, tricky, gpcs, packs = cur('words'), cur('tricky'), cur('gpcs'), cur('packs')
    say = lambda t: ''.join(sum(voice.phonemize(t), [])).replace('nˌæɡɐsˈæki', 'nˌɑːɡəsˈɑːki')      # as it is said in Nagasaki, not in the voice's dictionary
    want = {}
    base = {b: a for p in packs if p.get('epen') for a, b in p['sets']}
    W = {w['id']: w for w in words}
    for w in words:
        t = w['t']
        if w['tier'] == 'silly': want['w:' + t] = from_sounds(w['ph'])
        elif w['tier'] == 'epen':      # the extra Japanese vowel: hand / hando
            g, real = w['g'], W[base[w['id']]]['g']
            k = next(i for i in range(len(g)) if i >= len(real) or g[i] != real[i])
            ph, out = [], ''
            for i, x in enumerate(w['ph']): out += ('oʊ' if g[k] == 'o' else 'ʊ') if i == k else ('ˈ' if x in VOWEL and 'ˈ' not in out else '') + IPA[x]
            want['w:' + t] = out
        else: want['w:' + t] = SAY.get(t) or say(t)
    for t in tricky: want.setdefault('w:' + t['t'], SAY.get(t['t']) or say(t['t']))
    for g in gpcs:
        for k in ('bank', 'fbank', 'vbank'):
            for b in g.get(k) or []: want.setdefault('w:' + b[0], SAY.get(b[0]) or say(b[0]))
    for b in cur('meta')['sFinalBank']: want.setdefault('w:' + b[0], say(b[0]))
    topics = cur('topics')
    for v in topics['vocab']: want.setdefault('w:' + v['t'], SAY.get(v['t']) or say(v['t']))
    for t in topics['talk']:
        for s in (t['q'], t['a']): want['sent:' + s] = say(s)
    for k, phon in NAMES.items(): want['name:' + k] = phon
    # every word a child can tap in a book, with its endings
    ready = {k[2:].lower() for k in want if k.startswith('w:')}
    for st in cur('stories'):
        for p in st['pages']:
            for raw in re.findall(r"[A-Za-z][A-Za-z']*", p['text'].replace('’', "'")):
                raw = raw.rstrip("'"); low = raw.lower()
                if low not in ready: ready.add(low); want['w:' + low] = SAY.get(low) or say(raw if raw != raw.capitalize() else low)
    for w in EXTRA: want.setdefault('w:' + w, say(w))
    for s in cur('sentences'): want['sent:' + s['text']] = say(s['text'])
    for st in cur('stories'):
        for p in st['pages']: want['sent:' + p['text']] = say(p['text'])
        for q in st['questions']: want['sent:' + q['q']] = say(q['q'])
    return want

# spoken words outside the curriculum lists (the syllable game)
EXTRA = re.findall(r"\['([a-z]+)','[^']+',[123]\]", open(f'{ROOT}/src/learn/questions.js', encoding='utf8').read())

def start():
    global voice, Config
    from piper import PiperVoice
    from piper.config import SynthesisConfig as Config
    voice = PiperVoice.load(os.environ['PIPER_VOICE'])

def clip(job):
    k, kind, phon, f = job
    a = voice.phoneme_ids_to_audio(voice.phonemes_to_ids(list(phon)), Config(length_scale=1.2 if kind in ('w', 'name') else 1.12))
    a = a[0] if isinstance(a, tuple) else a
    a = np.asarray(a, np.float32); a = a / max(1e-6, np.abs(a).max()) * .9
    i = np.where(np.abs(a) > .012)[0]; a = np.concatenate([np.zeros(330, np.float32), a[max(0, i[0] - 220):i[-1] + 900]])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'f32le', '-ar', '22050', '-ac', '1', '-i', '-', '-af', 'loudnorm=I=-18:TP=-2:LRA=7', '-ar', '22050', '-b:a', '48k', f'{ROOT}/audio/{f}'], input=a.tobytes(), check=True)
    return k, f

def main():
    from piper import PiperVoice
    voice = PiperVoice.load(os.environ['PIPER_VOICE']); voice.config.espeak_voice = 'en-us'
    want = script(voice)
    mf, vf = f'{ROOT}/audio/manifest.json', f'{ROOT}/audio_src/voice.json'
    manifest = json.load(open(mf)); have = json.load(open(vf, encoding='utf8')) if os.path.exists(vf) else {}
    todo = [k for k in sorted(want) if have.get(k) != want[k] or k not in manifest]
    if '--check' in sys.argv: print(len(todo), 'clips to make', todo[:20]); sys.exit(1 if todo else 0)
    used = {v: k for k, v in manifest.items() if not k.startswith('b:')}
    jobs = []
    for k in todo:
        kind, text = k.split(':', 1); phon = want[k]
        if kind in ('w', 'name') and phon[-1] not in '.!?': phon += '.'
        name = slug(text)
        if len(name) > 100: name = name[:90] + '_' + hashlib.sha1(text.encode()).hexdigest()[:6]
        f = f'{kind}_{name}.mp3'
        if used.get(f, k) != k and used[f].lower() != k.lower(): f = f[:-4] + '_2.mp3'    # two lines that differ only in punctuation
        used[f] = k; jobs.append((k, kind, phon, f))
    def save():
        json.dump(manifest, open(mf, 'w'), indent=0, sort_keys=True); json.dump(have, open(vf, 'w', encoding='utf8'), ensure_ascii=False, indent=0, sort_keys=True)
    with Pool(int(os.environ.get('JOBS', os.cpu_count())), start) as pool:
        for n, (k, f) in enumerate(pool.imap_unordered(clip, jobs, 4)):
            manifest[k] = f; have[k] = want[k]
            if n % 100 == 0: print(n, '/', len(jobs), flush=True); save()
    # aliases: b:<word>, and lower-case lookups for names
    for k in list(manifest):
        if k[:2] in ('w:', 'b:') and 'w:' + k[2:] not in want and k[2:] not in {x[2:].lower() for x in want}: del manifest[k]
        elif k.startswith('sent:') and k not in want: del manifest[k]
    for k in want:
        if k.startswith('w:'):
            t = k[2:]; manifest['b:' + t] = manifest[k]
            if t.lower() != t and 'w:' + t.lower() not in want: manifest['w:' + t.lower()] = manifest['b:' + t.lower()] = manifest[k]
    have = {k: v for k, v in have.items() if k in want}
    json.dump(manifest, open(mf, 'w'), indent=0, sort_keys=True); json.dump(have, open(vf, 'w', encoding='utf8'), ensure_ascii=False, indent=0, sort_keys=True)
    keep = set(manifest.values()) | {'manifest.json'}
    gone = [f for f in os.listdir(f'{ROOT}/audio') if f not in keep]
    for f in gone: os.remove(f'{ROOT}/audio/{f}')
    print(len(todo), 'clips made,', len(gone), 'unused files removed,', len(manifest), 'keys')
if __name__ == '__main__': main()
