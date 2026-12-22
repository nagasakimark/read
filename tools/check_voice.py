"""Transcribe every sentence clip and list those that do not match their text.
Needs: pip install faster-whisper. A listed line needs a listen; the recogniser is not perfect."""
import json, os, re, subprocess, sys
import numpy as np
from multiprocessing import Pool
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
norm = lambda s: re.sub(r'[^a-z ]', '', s.lower().replace('-', ' ')).split()
def start():
    global m
    from faster_whisper import WhisperModel
    m = WhisperModel('base.en', device='cpu', compute_type='int8', cpu_threads=1)
def run(job):
    k, f = job
    a = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{R}/audio/{f}', '-ar', '16000', '-ac', '1', '-f', 'f32le', '-'], capture_output=True).stdout, np.float32)
    s, _ = m.transcribe(a, beam_size=1, without_timestamps=True)
    return k[5:], ' '.join(x.text for x in s).strip()
def dist(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        p, d[0] = d[0], i
        for j, y in enumerate(b, 1): p, d[j] = d[j], min(d[j] + 1, d[j-1] + 1, p + (x != y))
    return d[-1]
if __name__ == '__main__':
    jobs = [(k, f) for k, f in json.load(open(f'{R}/audio/manifest.json')).items() if k.startswith('sent:')]
    bad = []
    with Pool(2, start) as p:
        for t, h in p.imap_unordered(run, jobs, 8):
            e = dist(norm(t), norm(h)) / max(1, len(norm(t)))
            if e > .34: bad.append((round(e, 2), t, h))
    for b in sorted(bad, reverse=True): print(*b, sep=' | ')
    print(len(jobs), 'clips,', len(bad), 'to listen to')
