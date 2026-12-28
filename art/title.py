"""첫 화면 제목의 글자를 그림으로 바꾼다. python art/title.py 글꼴.woff2 > src/title.json

글꼴은 Pretendard Black(SIL OFL 1.1), node_modules/pretendard/dist/web/static/woff2/Pretendard-Black.woff2다.
"""

import json
import sys

from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

font = TTFont(sys.argv[1])
glyphs, names = font.getGlyphSet(), font.getBestCmap()
SCALE = 100 / font["head"].unitsPerEm


def line(text, x=0, size=1.0, tight=-4):
    """글자마다 path 하나. x에서 시작해 100 * size 크기로 놓는다."""
    scale, out = SCALE * size, []
    for letter in text:
        if letter == " ":
            x += 26
            continue
        glyph = glyphs[names[ord(letter)]]
        pen = SVGPathPen(glyphs, ntos=lambda v: f"{v:.1f}".rstrip("0").rstrip("."))
        glyph.draw(TransformPen(pen, (scale, 0, 0, -scale, x, 0)))
        out.append(pen.getCommands())
        x += glyph.width * scale + tight * size
    return out, x


lit, end = line("축제", size=1.72)
above, _ = line("가 남긴", x=end + 6)
below, _ = line("진짜 선물", size=1.5)
print(json.dumps({"lit": lit, "above": above, "below": below}))
