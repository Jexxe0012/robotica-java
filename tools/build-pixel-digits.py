"""Regenerate the 2/5 pixel correction. Development only: fonttools[woff]."""
from pathlib import Path
from tempfile import TemporaryDirectory
from fontTools.ttLib import TTFont
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from fontTools.designspaceLib import DesignSpaceDocument, AxisDescriptor, SourceDescriptor
from fontTools.varLib import build
from fontTools.varLib.instancer import instantiateVariableFont

ROOT = Path(__file__).resolve().parent.parent
SOURCE = ROOT / 'web/assets/fonts/pixelify-sans.ttf'
OUTPUT = ROOT / 'web/assets/fonts/miaubit-pixel-digits.woff2'
PATTERNS = {
    'two': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    'five': ['11111', '10000', '10000', '11110', '00001', '10001', '01110'],
}

def master(weight, path):
    original = instantiateVariableFont(TTFont(SOURCE), {'wght': weight}, inplace=True)
    cmap = original.getBestCmap()
    coords, ends, _ = original['glyf'][cmap[ord('0')]].getCoordinates(original['glyf'])
    outer, inner = coords[:ends[0] + 1], coords[ends[0] + 1:ends[1] + 1]
    left, right = min(x for x, _ in outer), max(x for x, _ in outer)
    bottom, top = min(y for _, y in outer), max(y for _, y in outer)
    # Match the source's square strokes and stepped spacing at each weight.
    stroke_x = min(x for x, _ in inner) - left
    stroke_y = top - max(y for _, y in inner)
    step_x = (right - left - stroke_x) / 4
    step_y = (top - bottom - stroke_y) / 6
    glyphs = {'.notdef': TTGlyphPen(None).glyph(), 'space': TTGlyphPen(None).glyph()}
    for name, pattern in PATTERNS.items():
        pen = TTGlyphPen(None)
        for row, bits in enumerate(pattern):
            for col, on in enumerate(bits):
                if on == '0':
                    continue
                x0 = round(left + col * step_x)
                x1 = round(left + col * step_x + stroke_x)
                y1 = round(top - row * step_y)
                y0 = round(top - row * step_y - stroke_y)
                pen.moveTo((x0, y0)); pen.lineTo((x0, y1))
                pen.lineTo((x1, y1)); pen.lineTo((x1, y0)); pen.closePath()
        glyphs[name] = pen.glyph()
        glyphs[name].flags[0] |= 0x40  # Adjacent pixel strokes overlap.
    fb = FontBuilder(original['head'].unitsPerEm, isTTF=True)
    fb.setupGlyphOrder(['.notdef', 'space', 'two', 'five'])
    fb.setupCharacterMap({0x20: 'space', 0x32: 'two', 0x35: 'five'})
    fb.setupGlyf(glyphs)
    fb.setupHorizontalMetrics({
        '.notdef': (500, 0), 'space': original['hmtx'][cmap[0x20]],
        'two': original['hmtx'][cmap[0x32]], 'five': original['hmtx'][cmap[0x35]],
    })
    fb.setupHorizontalHeader(ascent=original['hhea'].ascent,
                             descent=original['hhea'].descent,
                             lineGap=original['hhea'].lineGap)
    style = 'Regular' if weight == 400 else 'Bold'
    fb.setupNameTable({
        'familyName': 'Miaubit Pixel Digits', 'styleName': style,
        'uniqueFontIdentifier': f'Miaubit-Pixel-Digits-{style}-1.000',
        'fullName': f'Miaubit Pixel Digits {style}',
        'psName': f'MiaubitPixelDigits-{style}', 'version': 'Version 1.000',
        'copyright': original['name'].getDebugName(0) + '; pixel digit adjustments for Miaubit.',
        'licenseDescription': original['name'].getDebugName(13),
        'licenseInfoURL': original['name'].getDebugName(14),
    })
    os2 = original['OS/2']
    fb.setupOS2(sTypoAscender=os2.sTypoAscender, sTypoDescender=os2.sTypoDescender,
                sTypoLineGap=os2.sTypoLineGap, usWinAscent=os2.usWinAscent,
                usWinDescent=os2.usWinDescent, sxHeight=os2.sxHeight,
                sCapHeight=os2.sCapHeight, usWeightClass=weight)
    fb.setupPost(); fb.setupMaxp(); fb.save(path)

with TemporaryDirectory(prefix='miaubit-pixel-') as temporary:
    doc = DesignSpaceDocument()
    axis = AxisDescriptor(); axis.name = 'Weight'; axis.tag = 'wght'
    axis.minimum = axis.default = 400; axis.maximum = 700; doc.addAxis(axis)
    for weight in [400, 700]:
        path = Path(temporary) / f'{weight}.ttf'; master(weight, path)
        source = SourceDescriptor(); source.path = str(path)
        source.name = f'weight-{weight}'; source.location = {'Weight': weight}
        source.familyName = 'Miaubit Pixel Digits'
        source.styleName = 'Regular' if weight == 400 else 'Bold'
        source.copyInfo = source.copyLib = source.copyFeatures = weight == 400
        doc.addSource(source)
    font, _, _ = build(doc)
    font.flavor = 'woff2'; font.save(OUTPUT)
print(f'{OUTPUT}: {OUTPUT.stat().st_size} bytes; only U+0032 and U+0035 are patched.')
