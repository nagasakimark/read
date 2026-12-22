"""Bundle only the emoji this app draws, so every device shows the same pictures.
Usage: python3 tools/subset_emoji.py path/to/noto-color-emoji-emoji-400-normal.woff2
Source: npm package @fontsource/noto-color-emoji (SIL Open Font License 1.1). Needs fonttools and brotli.
Rerun after adding a picture. tools/content_audit.mjs fails when a picture is missing from the font."""
import glob, os, re, subprocess, sys, json
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
text = ''.join(open(f, encoding='utf8').read() for pat in ('curriculum/*.json', 'src/**/*.js') for f in glob.glob(f'{root}/{pat}', recursive=True))
keep = {ord(c) for c in text if ord(c) >= 0x2190 and not 0x3000 <= ord(c) <= 0x9fff and not 0xff00 <= ord(c) <= 0xffef}
keep |= {0x200d, 0xfe0f, 0x20e3} | set(range(0x30, 0x3a))
out = f'{root}/fonts/noto-emoji-subset.woff2'
subprocess.run(['pyftsubset', sys.argv[1], '--unicodes=' + ','.join('%x' % c for c in sorted(keep)), '--flavor=woff2', f'--output-file={out}', '--layout-features=*', '--no-hinting'], check=True)
from fontTools.ttLib import TTFont
have = sorted(TTFont(out).getBestCmap())
json.dump([chr(c) for c in have], open(f'{root}/fonts/noto-emoji-subset.json', 'w', encoding='utf8'), ensure_ascii=False)
print(len(have), 'characters', os.path.getsize(out) // 1024, 'KB')
