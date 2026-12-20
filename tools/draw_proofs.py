from math import cos, pi, sin
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
SIZE = (920, 294)

BLUEPRINT = '01-blueprint'
FIELD_NOTES = '02-field-notes'
WORKBENCH = '03-workbench'
ATLAS = '04-project-atlas'

# Paper, text, accent, secondary panel, guides, highlight.
THEMES = {
    BLUEPRINT: (
        ('#eff3ff', '#19234b', '#2450ce', '#d6e1ff', '#c6d2f3', '#ed7145'),
        ('#17213d', '#eef3ff', '#a4bcff', '#283b6b', '#344b80', '#ff9a67'),
    ),
    FIELD_NOTES: (
        ('#f9eddb', '#39291f', '#a44429', '#efcdb0', '#d9bfa5', '#8e6b23'),
        ('#332620', '#fff1e3', '#ffb191', '#50372f', '#68463b', '#e6bd76'),
    ),
    WORKBENCH: (
        ('#e4f3e9', '#172d28', '#1d6249', '#c1e2d2', '#b8d9ca', '#a64024'),
        ('#142b25', '#e7f5ed', '#a7edcb', '#204339', '#315a4e', '#ffb29c'),
    ),
    ATLAS: (
        ('#f7eaf7', '#35213e', '#70408c', '#eac9ef', '#ddc2de', '#9a4c4a'),
        ('#32213e', '#f8edff', '#e0b4f9', '#542f63', '#694775', '#ffab9e'),
    ),
}

COPY = {
    BLUEPRINT: ('SIGNAL PATHS', ('Evidence', 'in view.'), 'AGENTS / RETRIEVAL / VERIFICATION'),
    FIELD_NOTES: ('ENGINEERING FIELD NOTES', ('The work,', 'in context.'), 'RATNADEEP PATIL / PROJECT NOTES'),
    WORKBENCH: ('THE VERIFICATION WORKBENCH', ('Run the', 'checks.'), 'OLYDER / CART-PRICING FIXTURE'),
    ATLAS: ('PROJECT ATLAS', ('Systems', 'in use.'), 'TOOLS / KNOWLEDGE / OPERATIONS'),
}


def font(name, size):
    win = Path('C:/Windows/Fonts') / name
    fallback = 'DejaVuSerif.ttf' if name == 'georgia.ttf' else 'DejaVuSans.ttf'
    try:
        return ImageFont.truetype(str(win) if win.exists() else fallback, size)
    except OSError:
        return ImageFont.load_default(size=size)


MONO = font('consola.ttf', 16)
TINY = font('consola.ttf', 13)
SERIF = font('georgia.ttf', 67)
SANS = font('bahnschrift.ttf', 66)


def point_at(points, progress):
    lengths = [((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2) ** .5 for a, b in zip(points, points[1:])]
    at = max(0, min(1, progress)) * sum(lengths)
    for a, b, length in zip(points, points[1:], lengths):
        if at <= length:
            f = at / length
            return (a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]))
        at -= length
    return points[-1]


def dot(draw, x, y, radius, color, outline=None):
    draw.ellipse((x-radius, y-radius, x+radius, y+radius), fill=color, outline=outline, width=2)


def blueprint(draw, theme, t):
    paper, ink, accent, panel, guides, hot = theme
    for x in range(452, 877, 23):
        draw.line((x, 48, x, 248), fill=guides)
    for y in range(48, 249, 22):
        draw.line((452, y, 877, y), fill=guides)
    for level, fill in enumerate((accent, panel, paper)):
        y = 198 - level * 28
        points = [(474, y-24), (661, y-78), (834, y-16), (646, y+42)]
        lower = [(x, h + 12) for x, h in points]
        draw.polygon([points[0], points[3], lower[3], lower[0]], fill=guides, outline=ink)
        draw.polygon([points[3], points[2], lower[2], lower[3]], fill=panel, outline=ink)
        draw.polygon(points, fill=fill, outline=accent)
    route = [(502,112), (577,91), (604,101), (558,114), (618,137), (676,120),
             (707,131), (676,142), (721,158), (784,139)]
    draw.line(route, fill=accent, width=4, joint='curve')
    for x, y in [route[0], route[-1], (648,70), (647,181)]:
        dot(draw, x, y, 5, paper, accent)
    x, y = point_at(route, t)
    dot(draw, x, y, 7, hot, paper)
    draw.text((464, 254), 'INPUT', font=TINY, fill=ink)
    draw.text((866, 254), 'EVIDENCE', font=TINY, fill=ink, anchor='ra')


def field_notes(draw, theme, t):
    paper, ink, accent, panel, guides, hot = theme
    draw.rounded_rectangle((469, 71, 849, 238), 8, fill=guides)
    draw.polygon([(456,72),(536,43),(835,58),(846,211),(539,237),(455,220)], fill=panel, outline=accent)
    draw.polygon([(462,69),(621,47),(647,210),(478,236)], fill=paper, outline=ink)
    draw.polygon([(621,47),(802,52),(830,219),(647,210)], fill=paper, outline=ink)
    draw.line((621,48,647,209), fill=accent, width=2)
    for row in range(5):
        y = 102 + row * 21
        draw.line((494,y,598,y-13), fill=guides, width=2)
        draw.line((661,y-3,785,y), fill=guides, width=2)
    draw.text((487,72), 'FIELD NOTE', font=TINY, fill=accent)
    draw.text((651,70), 'PROJECT INDEX', font=TINY, fill=ink)
    route = [(493,186),(528,166),(553,173),(580,127),(608,116)]
    draw.line(route, fill=accent, width=3, joint='curve')
    x, y = point_at(route, t)
    dot(draw, x, y, 6, hot, paper)
    draw.polygon([(777,52),(797,53),(805,107),(792,101),(785,111)], fill=accent)
    draw.ellipse((755, 159, 803, 202), outline=accent, width=2)
    draw.text((779, 181), 'RP', font=MONO, fill=accent, anchor='mm')


def workbench(draw, theme, t):
    paper, ink, accent, panel, guides, hot = theme
    draw.rounded_rectangle((26,23,894,270), 10, fill=panel, outline=accent, width=2)
    draw.line((27,61,893,61), fill=guides, width=2)
    for i in range(3):
        dot(draw, 53 + 17*i, 43, 4, hot if i == 0 else accent)
    draw.text((113, 36), 'OLYDER / CART-PRICING REPLAY', font=TINY, fill=ink)
    draw.text((54, 88), '$ olyder verify', font=MONO, fill=ink)
    pass_ = t >= .55
    for row, (label, amount) in enumerate((('Expected','$75.00'),('Observed','$75.00' if pass_ else '$100.00'))):
        y = 144 + 34*row
        draw.text((54,y), label, font=MONO, fill=ink)
        draw.text((433,y), amount, font=MONO, fill=ink, anchor='ra')
        draw.line((55,y+24,434,y+24), fill=guides)
    draw.rounded_rectangle((475,87,865,220), 6, fill=paper)
    verdict = accent if pass_ else hot
    draw.text((496,105), 'DISCOUNT CHECK', font=TINY, fill=ink)
    draw.text((493,120), 'PASS' if pass_ else 'FAIL', font=SANS, fill=verdict)
    draw.rounded_rectangle((56,240,864,244), 2, fill=guides)
    if t > 0:
        draw.rounded_rectangle((56,240,56+808*t,244), 2, fill=verdict)


def atlas(draw, theme, t):
    paper, ink, accent, panel, guides, hot = theme
    cx, cy = 669, 146
    for radius in (44, 80, 112):
        draw.ellipse((cx-radius, cy-radius, cx+radius, cy+radius), outline=guides, width=2)
    draw.line((444,146,877,146), fill=guides)
    draw.line((669,33,669,259), fill=guides)
    nodes = [(520,100),(610,216),(780,204),(801,80),(660,64)]
    for i, (x, y) in enumerate(nodes):
        bend = (x, cy if i % 2 else (y + cy) / 2)
        draw.line([(cx,cy),bend,(x,y)], fill=accent, width=2)
        dot(draw, x, y, 8, hot if i == 0 else panel, accent)
    for i, radius in enumerate((44,80,112)):
        angle = t * (pi + .32*i) + i*1.86
        dot(draw, cx+cos(angle)*radius, cy+sin(angle)*radius*.97, 5, hot, paper)
    draw.polygon([(669,107),(701,147),(669,184),(637,147)], fill=panel, outline=ink)
    draw.polygon([(669,117),(682,147),(669,176),(656,147)], fill=accent)
    draw.text((464, 72), 'VERIFY', font=TINY, fill=ink)
    draw.text((854, 76), 'RETRIEVE', font=TINY, fill=ink, anchor='ra')
    draw.text((867, 219), 'BUILD', font=TINY, fill=ink, anchor='ra')


DRAW = {BLUEPRINT: blueprint, FIELD_NOTES: field_notes, WORKBENCH: workbench, ATLAS: atlas}


def frame(concept, theme, progress):
    paper, ink, accent, _, guides, hot = theme
    image = Image.new('RGB', SIZE, paper)
    draw = ImageDraw.Draw(image)
    if concept == WORKBENCH:
        workbench(draw, theme, progress)
        return image
    draw.rounded_rectangle((10, 10, 909, 283), 11, outline=guides, width=2)
    name, title, footer = COPY[concept]
    x = 473 if concept == FIELD_NOTES else 43
    draw.line((x, 46, x+33, 46), fill=hot, width=3)
    draw.text((x+45, 38), name, font=MONO, fill=ink)
    face = SERIF if concept in (FIELD_NOTES, ATLAS) else SANS
    draw.text((x, 80), title[0], font=face, fill=ink)
    draw.text((x-1, 145), title[1], font=face, fill=accent)
    draw.text((x+2, 248), footer, font=TINY, fill=ink)
    if concept == FIELD_NOTES:
        art = Image.new('RGB', SIZE, paper)
        field_notes(ImageDraw.Draw(art), theme, progress)
        image.paste(art.crop((440, 32, 858, 247)), (32, 32))
    else:
        DRAW[concept](draw, theme, progress)
    return image


def build(concept):
    assets = ROOT / concept / 'assets'
    assets.mkdir(parents=True, exist_ok=True)
    for mode, theme in zip(('light','dark'), THEMES[concept]):
        final = frame(concept, theme, 1)
        final.save(assets / f'banner-{mode}.png', optimize=True)
        keyframes = [frame(concept, theme, i / 22).quantize(colors=96) for i in range(23)]
        keyframes[0].save(assets / f'banner-{mode}.gif', save_all=True,
                          append_images=keyframes[1:], duration=[120]*22+[550],
                          optimize=True, disposal=1)


if __name__ == '__main__':
    for theme_name in THEMES:
        build(theme_name)
