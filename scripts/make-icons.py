#!/usr/bin/env python3
"""Draws the extra Home Screen icons and writes every icon in the sizes the app needs.
   python3 scripts/make-icons.py   (needs Pillow + numpy; the results are committed, CI doesn't run this)
 - assets/icons/<id>.png            1024px art for every alternate icon
 - assets/alt-icons/AltIcon-<id>@2x.png (120) and @3x.png (180): loose files iOS reads through Info.plist
 - ios-shim/icons/<id>.png          180px previews for the picker, plus icons.json"""
import json, math, os
import numpy as np
from PIL import Image, ImageDraw, ImageChops, ImageFilter

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
N = 2048  # drawn at 2x then shrunk to 1024 (smooth edges)

def hexc(h): h = h.lstrip('#'); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def gradient(c1, c2, angle=135, c3=None):
    a = math.radians(angle); y, x = np.mgrid[0:N, 0:N] / (N - 1.0)
    t = np.clip(((x - .5) * math.cos(a) + (y - .5) * math.sin(a)) + .5, 0, 1)[..., None]
    A, B = np.array(hexc(c1), float), np.array(hexc(c2), float)
    if c3:
        C = np.array(hexc(c3), float); t2 = t * 2
        arr = np.where(t2 < 1, A + (B - A) * t2, B + (C - B) * (t2 - 1))
    else: arr = A + (B - A) * t
    return Image.fromarray(arr.astype('uint8'), 'RGB').convert('RGBA')

def P(v): return v * N  # unit coordinates (0..1) to pixels

def line(d, pts, w, col):
    d.line([(P(x), P(y)) for x, y in pts], fill=col, width=int(P(w)), joint='curve')
    for x, y in (pts[0], pts[-1]): d.ellipse([P(x) - P(w) / 2, P(y) - P(w) / 2, P(x) + P(w) / 2, P(y) + P(w) / 2], fill=col)

def arc(d, cx, cy, rx, ry, a0, a1, w, col):
    pts = [(cx + rx * math.cos(math.radians(a)), cy + ry * math.sin(math.radians(a))) for a in np.linspace(a0, a1, 60)]
    line(d, pts, w, col)

def circle(d, cx, cy, r, col, outline=None, w=0):
    d.ellipse([P(cx - r), P(cy - r), P(cx + r), P(cy + r)], fill=col, outline=outline, width=int(P(w)))

def rrect(d, x0, y0, x1, y1, r, col): d.rounded_rectangle([P(x0), P(y0), P(x1), P(y1)], radius=P(r), fill=col)

def poly(d, pts, col, round_w=0.0):
    d.polygon([(P(x), P(y)) for x, y in pts], fill=col)
    if round_w: line(d, pts + [pts[0]], round_w, col)

def bez(p0, c, p2): return [((1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0], (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1]) for t in np.linspace(0, 1, 60)]
def m_arch(d, c):
    line(d, bez((.2, .68), (.5, -.02), (.8, .68)), .075, c); line(d, bez((.36, .68), (.5, .3), (.64, .68)), .075, c)
def m_wave(d, c):
    line(d, [(.12 + .76 * i / 80, .5 + .2 * math.sin(i / 80 * 4 * math.pi)) for i in range(81)], .07, c)
def m_bars(d, c):
    for i, h in enumerate([.2, .4, .62, .34, .5, .26]): x = .2 + i * .12; rrect(d, x - .035, .5 - h / 2, x + .035, .5 + h / 2, .035, c)
def m_note(d, c):
    circle(d, .38, .68, .11, c); rrect(d, .455, .27, .51, .68, .02, c); poly(d, [(.5, .27), (.7, .33), (.7, .45), (.5, .39)], c)
def m_vinyl(d, c, label):
    circle(d, .5, .5, .34, c)
    for r in (.29, .24, .19): circle(d, .5, .5, r, None, outline=(0, 0, 0, 70), w=.004)
    circle(d, .5, .5, .1, label); circle(d, .5, .5, .018, c)
def m_phones(d, c):
    arc(d, .5, .55, .25, .27, 180, 360, .07, c); rrect(d, .2, .52, .33, .74, .05, c); rrect(d, .67, .52, .8, .74, .05, c)
def m_play(d, c): poly(d, [(.4, .3), (.4, .7), (.72, .5)], c, .07)
def m_moon(d, c, bg):
    big = Image.new('L', (N, N), 0); dd = ImageDraw.Draw(big); circle(dd, .5, .5, .27, 255); circle(dd, .62, .42, .23, 0)
    d._image.paste(Image.new('RGBA', (N, N), c), (0, 0), big)
def m_sun(d, c):
    circle(d, .5, .5, .15, c)
    for i in range(12):
        a = math.radians(i * 30); line(d, [(.5 + .24 * math.cos(a), .5 + .24 * math.sin(a)), (.5 + .33 * math.cos(a), .5 + .33 * math.sin(a))], .04, c)
def m_bolt(d, c): poly(d, [(.56, .15), (.3, .55), (.47, .55), (.4, .86), (.7, .43), (.52, .43)], c, .03)
def m_heart(d, c):
    circle(d, .385, .42, .175, c); circle(d, .615, .42, .175, c); poly(d, [(.222, .5), (.778, .5), (.5, .8)], c)
def m_star(d, c):
    pts = [(.5 + (.34 if i % 2 == 0 else .15) * math.sin(i * math.pi / 5), .52 - (.34 if i % 2 == 0 else .15) * math.cos(i * math.pi / 5)) for i in range(10)]
    poly(d, pts, c, .03)
def m_ring(d, c):
    for i in range(36):
        a = i * math.pi / 18; h = .05 + .06 * abs(math.sin(i * 1.7)); r0 = .22
        line(d, [(.5 + r0 * math.cos(a), .5 + r0 * math.sin(a)), (.5 + (r0 + h) * math.cos(a), .5 + (r0 + h) * math.sin(a))], .03, c)
    circle(d, .5, .5, .1, c)
def m_diamond(d, c): poly(d, [(.5, .2), (.78, .5), (.5, .8), (.22, .5)], c, .06)
def m_mount(d, c): poly(d, [(.1, .74), (.38, .36), (.55, .6), (.66, .46), (.9, .74)], c, .03)
def m_tape(d, c, bg):
    rrect(d, .17, .3, .83, .7, .05, c); rrect(d, .3, .4, .7, .55, .07, bg); circle(d, .38, .475, .04, c); circle(d, .62, .475, .04, c); poly(d, [(.33, .7), (.38, .6), (.62, .6), (.67, .7)], bg)
def m_ripple(d, c):
    for r in (.1, .2, .3): circle(d, .5, .5, r, None, outline=c, w=.04)
    circle(d, .5, .5, .03, c)
def m_sunrise(d, c):
    m = Image.new('L', (N, N), 0); dd = ImageDraw.Draw(m); circle(dd, .5, .62, .22, 255); dd.rectangle([0, P(.62), N, N], fill=0)
    d._image.paste(Image.new('RGBA', (N, N), c), (0, 0), m); line(d, [(.18, .66), (.82, .66)], .045, c); line(d, [(.3, .76), (.7, .76)], .035, c)
def m_dots(d, c):
    for i in range(3):
        for j in range(3): circle(d, .3 + i * .2, .3 + j * .2, .055, c)

W, K = (255, 255, 255, 255), (16, 16, 20, 255)
# id, name, bg1, bg2, bg3, angle, motif, ink, badge color (circle behind motif)
SPEC = [
 ('vinyl',   'Vinyl',      '#1b1b22', '#0a0a0e', None, 135, lambda d, i: m_vinyl(d, (30, 30, 36, 255), hexc('#1ed760') + (255,)), None, None),
 ('goldvinyl', 'Gold Record', '#2a2008', '#0c0904', None, 135, lambda d, i: m_vinyl(d, (245, 196, 80, 255), (40, 30, 8, 255)), None, None),
 ('headphones', 'Headphones', '#7a5cff', '#2de2c9', None, 135, lambda d, i: m_phones(d, W), None, None),
 ('play',    'Play',       '#ff5c93', '#ff9a45', None, 135, lambda d, i: m_play(d, W), None, None),
 ('moon',    'Moon',       '#1a1f4d', '#05060f', None, 160, lambda d, i: m_moon(d, (255, 240, 200, 255), None), None, None),
 ('sun',     'Sunbeam',    '#ffb02a', '#ff5a2a', None, 135, lambda d, i: m_sun(d, W), None, None),
 ('bolt',    'Bolt',       '#ffe14a', '#ff9d00', None, 135, lambda d, i: m_bolt(d, (30, 20, 0, 255)), None, None),
 ('heart',   'Heart',      '#ff3b5f', '#a30f3a', None, 135, lambda d, i: m_heart(d, W), None, None),
 ('star',    'Star',       '#6a4cff', '#2a0f6e', None, 135, lambda d, i: m_star(d, (255, 226, 120, 255)), None, None),
 ('pulse',   'Pulse',      '#10162b', '#05070f', None, 135, lambda d, i: m_ring(d, (60, 225, 255, 255)), None, None),
 ('diamond', 'Diamond',    '#38e1ff', '#3d6bff', None, 135, lambda d, i: m_diamond(d, W), None, None),
 ('summit',  'Summit',     '#ff9a6b', '#5b3fd0', None, 180, lambda d, i: m_mount(d, W), None, None),
 ('cassette', 'Cassette',  '#ff7a59', '#c92a6d', None, 135, lambda d, i: m_tape(d, W, (201, 42, 109, 255)), None, None),
 ('ripple',  'Ripple',     '#14b8a6', '#0b3d4a', None, 135, lambda d, i: m_ripple(d, W), None, None),
 ('sunrise', 'Sunrise',    '#2b1b5a', '#ff9d4d', None, 0, lambda d, i: m_sunrise(d, (255, 244, 214, 255)), None, None),
 ('grid',    'Dots',       '#0f0f14', '#1d1d28', None, 135, lambda d, i: m_dots(d, hexc('#1ed760') + (255,)), None, None),
 ('ruby',    'Ruby',       '#ff3b4f', '#7a0f22', None, 135, lambda d, i: m_arch(d, W), None, None),
 ('forest',  'Forest',     '#2fe08a', '#0c4a2c', None, 135, lambda d, i: m_arch(d, W), None, None),
 ('snow',    'Snow',       '#ffffff', '#cfd8ea', None, 135, lambda d, i: m_arch(d, (30, 36, 56, 255)), None, None),
 ('rainwave', 'Rainbow Wave', '#ff3bd8', '#3bd8ff', '#ffe14a', 135, lambda d, i: m_wave(d, W), None, None),
 ('sunbars', 'Sunbars',    '#ffb02a', '#ff3b5f', None, 135, lambda d, i: m_bars(d, W), None, None),
 ('plumnote', 'Plum Note', '#a855f7', '#3b0f6b', None, 135, lambda d, i: m_note(d, W), None, None),
 ('carbon',  'Carbon',     '#2a2a30', '#0b0b0e', None, 135, lambda d, i: m_arch(d, (200, 200, 210, 255)), None, None),
 ('aqua',    'Aqua',       '#9fe3ff', '#3d9bff', None, 135, lambda d, i: m_arch(d, W), None, None),
 ('lava',    'Lava',       '#ffb02a', '#d9220f', '#4a0a0a', 160, lambda d, i: m_arch(d, W), None, None),
]

def render(spec):
    _, _, c1, c2, c3, ang, motif, _, _ = spec
    img = gradient(c1, c2, ang, c3)
    lay = Image.new('RGBA', (N, N), (0, 0, 0, 0)); d = ImageDraw.Draw(lay); d._image = lay
    motif(d, None)
    sh = lay.filter(ImageFilter.GaussianBlur(24)); sh = Image.merge('RGBA', (Image.new('L', (N, N), 0),) * 3 + (sh.split()[3].point(lambda v: int(v * .35)),))
    img = Image.alpha_composite(img, ImageChops.offset(sh, 0, 14)); img = Image.alpha_composite(img, lay)
    return img.convert('RGB').resize((1024, 1024), Image.LANCZOS)

def main():
    os.makedirs(f'{ROOT}/assets/icons', exist_ok=True); os.makedirs(f'{ROOT}/assets/alt-icons', exist_ok=True)
    meta = json.load(open(f'{ROOT}/ios-shim/icons/icons.json'))
    have = {m['id'] for m in meta}
    for s in SPEC:
        img = render(s); img.save(f'{ROOT}/assets/icons/{s[0]}.png')
        if s[0] not in have: meta.append({'id': s[0], 'name': s[1]})
    for m in meta:
        i = m['id']
        src = f'{ROOT}/assets/icons/{i}.png' if i != 'classic' else None
        if src and os.path.exists(src):
            im = Image.open(src).convert('RGB')
            im.resize((120, 120), Image.LANCZOS).save(f'{ROOT}/assets/alt-icons/AltIcon-{i}@2x.png')
            im.resize((180, 180), Image.LANCZOS).save(f'{ROOT}/assets/alt-icons/AltIcon-{i}@3x.png')
            im.resize((180, 180), Image.LANCZOS).save(f'{ROOT}/ios-shim/icons/{i}.png')
    json.dump(meta, open(f'{ROOT}/ios-shim/icons/icons.json', 'w'), ensure_ascii=False)
    print(len(meta), 'icons')

if __name__ == '__main__': main()
