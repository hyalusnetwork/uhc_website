"""Embed the Minecraft bitmap glyphs used by trophy repeat counts as a tiny font.

Usage: python prepare-trophy-count-font.py path/to/minecraft-client.jar
The embedded font keeps both the hosted and offline archives self-contained.
"""
import base64
import io
import json
from pathlib import Path
import re
import sys
import zipfile

from PIL import Image
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

with zipfile.ZipFile(sys.argv[1]) as client:
    providers = json.loads(client.read('assets/minecraft/font/include/default.json'))['providers']
    provider = next(p for p in providers if p.get('file') == 'minecraft:font/ascii.png')
    image = Image.open(io.BytesIO(client.read('assets/minecraft/textures/font/ascii.png'))).convert('RGBA')

characters = ' 0123456789times'
names = {c: 'uni%04X' % ord(c) for c in characters}
glyphs = {'.notdef': TTGlyphPen(None).glyph()}
metrics = {'.notdef': (600, 0)}
cell = image.width // 16
for c in characters:
    pen = TTGlyphPen(None)
    if c == ' ':
        width = 3
    else:
        row, column = next((y, row.index(c)) for y, row in enumerate(provider['chars']) if c in row)
        width = 0
        for y in range(cell):
            for x in range(cell):
                if image.getpixel((column * cell + x, row * cell + y))[3] == 0:
                    continue
                width = max(width, x + 1)
                left, bottom = x * 100, (provider['ascent'] - y - 1) * 100
                pen.moveTo((left, bottom))
                pen.lineTo((left, bottom + 100))
                pen.lineTo((left + 100, bottom + 100))
                pen.lineTo((left + 100, bottom))
                pen.closePath()
    glyphs[names[c]] = pen.glyph()
    metrics[names[c]] = ((width + 1) * 100, 0)

font = FontBuilder(800, isTTF=True)
font.setupGlyphOrder(['.notdef', *names.values()])
font.setupCharacterMap({ord(c): name for c, name in names.items()})
font.setupGlyf(glyphs)
font.setupHorizontalMetrics(metrics)
font.setupHorizontalHeader(ascent=700, descent=-100)
font.setupNameTable({'familyName': 'Minecraft Trophy Count', 'styleName': 'Regular', 'uniqueFontIdentifier': 'MinecraftTrophyCount', 'fullName': 'Minecraft Trophy Count', 'psName': 'MinecraftTrophyCount'})
font.setupOS2(sTypoAscender=700, sTypoDescender=-100, usWinAscent=700, usWinDescent=100)
font.setupPost()
font.font.flavor = 'woff'
output = io.BytesIO()
font.font.save(output)
encoded = base64.b64encode(output.getvalue()).decode('ascii')
rule = "@font-face{font-family:'Minecraft Trophy Count';src:url(data:font/woff;base64," + encoded + ") format('woff');font-weight:400;font-style:normal;font-display:block}\n"
css = Path('dist/ore-theme.css')
text = re.sub(r"@font-face\{font-family:'Minecraft Trophy Count';[^\n]*\}\n", '', css.read_text(encoding='utf-8'))
css.write_text(rule + text, encoding='utf-8')
print('Embedded Minecraft trophy count font:', len(output.getvalue()), 'bytes')

