#!/usr/bin/env python3
"""Convert the latin woff2 subsets used by the OG preview generator to TTF."""
import re, os, json
from fontTools.ttLib import TTFont

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
os.chdir(ROOT)

css = open('src/css/fonts.css').read()  # rewritten: urls point at local md5-named files
want = {
  ('UnifrakturCook', 'normal', 700): None,
  ('EB Garamond', 'normal', 400): None,
  ('EB Garamond', 'italic', 400): None,
  ('EB Garamond', 'normal', 600): None,
}
for block in re.findall(r'@font-face\s*\{[^}]+\}', css):
    fam = re.search(r"font-family:\s*'([^']+)'", block).group(1)
    style = re.search(r'font-style:\s*(\w+)', block).group(1)
    weight = int(re.search(r'font-weight:\s*(\d+)', block).group(1))
    ur = re.search(r'unicode-range:\s*([^;]+);', block)
    key = (fam, style, weight)
    if key in want and ur and 'U+0000' in ur.group(1):
        local = re.search(r'url\(([^)]+)\)', block).group(1).split('/')[-1]
        want[key] = 'src/assets/fonts/' + local

os.makedirs('src/assets/fonts/ttf', exist_ok=True)
out = {}
for (fam, style, weight), path in want.items():
    assert path, f'missing latin subset for {fam} {style} {weight}'
    font = TTFont(path)
    name = f"{fam.replace(' ', '')}-{style}-{weight}.ttf"
    dest = os.path.join('src/assets/fonts/ttf', name)
    font.flavor = None
    font.save(dest)
    out[f'{fam}|{style}|{weight}'] = dest
    print('converted', name, os.path.getsize(dest) // 1024, 'KB')
json.dump(out, open(os.path.join(HERE, 'font_ttf_map.json'), 'w'), indent=1)
print('map -> tools/font_ttf_map.json')
