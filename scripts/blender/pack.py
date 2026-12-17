"""Turns bake and still renders into the files the website loads.
Usage: python pack.py <bake folder> <stills folder> [flavour id]
Without a flavour it packs the room (public/kitchen); with one, everything in public/rasa/<id>."""
import glob, math, os, random, sys
from PIL import Image, ImageChops, ImageDraw, ImageFilter

BAKE, STILLS = sys.argv[1:3]
FLAVOUR = sys.argv[3] if len(sys.argv) > 3 else None
PUBLIC = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public')
LIGHT = f'{PUBLIC}/rasa/{FLAVOUR}' if FLAVOUR else f'{PUBLIC}/kitchen'
os.makedirs(LIGHT, exist_ok=True); os.makedirs(f'{PUBLIC}/stills', exist_ok=True)


def bleed(im):
    """Fills the empty space between UV islands with nearby colour, so distant views get no dark seams."""
    im = im.convert('RGB')
    mask = im.convert('L').point(lambda v: 255 if v > 1 else 0).filter(ImageFilter.MinFilter(3))
    levels = [(im, mask)]
    while min(levels[-1][0].size) > 8:
        a, m = levels[-1]
        # average of the filled pixels only
        size = (a.width // 2, a.height // 2)
        black = Image.new('RGB', a.size)
        s = Image.composite(a, black, m).resize(size, Image.BOX); w = m.resize(size, Image.BOX)
        px = [tuple(min(255, c * 255 // k) for c in p) if k else (0, 0, 0) for p, k in zip(s.getdata(), w.getdata())] if size[0] <= 512 else None
        if px: s.putdata(px)
        else:
            import numpy as np
            f = np.asarray(s, float); k = np.maximum(np.asarray(w, float), 1)[..., None] / 255
            s = Image.fromarray(np.clip(f / k, 0, 255).astype('uint8'))
        levels.append((s, w.point(lambda v: 255 if v else 0)))
    fill = levels[-1][0]
    for a, m in reversed(levels[:-1]):
        fill = Image.composite(a, fill.resize(a.size, Image.BILINEAR), m)
    return fill


for path in sorted(glob.glob(f'{BAKE}/*.png')):
    name = os.path.basename(path)[:-4]
    im = Image.open(path)
    if name.startswith('shadow'):
        im.convert('L').filter(ImageFilter.GaussianBlur(1.2)).save(f'{LIGHT}/{name}.v1.webp', quality=80, method=6); continue
    im = bleed(im)
    im.save(f'{LIGHT}/{name}-d.v1.webp', quality=80, method=6)
    im.resize((im.width // 2, im.height // 2), Image.LANCZOS).save(f'{LIGHT}/{name}-m.v1.webp', quality=78, method=6)

for path in sorted(glob.glob(f'{STILLS}/*.png')):
    name = os.path.basename(path)[:-4]
    Image.open(path).convert('RGB').save(f'{LIGHT}/{name}.v1.webp', quality=90 if name == 'kulit' else 80, method=6)

if FLAVOUR: sys.exit()  # the rest is shared

# leaves' shadow on cream paper
W, H = 1600, 1000
shade = Image.new('L', (W, H), 0); d = ImageDraw.Draw(shade); rnd = random.Random(4)
for k in range(5):
    x0, y0, a = W * (0.98 + 0.05 * k - 0.1), -40 + k * 60, math.radians(118 + k * 17)
    for i in range(26):
        t = i / 25; r = 60 + t * 620; bend = a + t * 0.5
        x, y = x0 + math.cos(bend) * r, y0 + math.sin(bend) * r
        for side in (-1, 1):
            b = bend + side * (1.15 - t * 0.55); l = (1 - abs(t - 0.4)) * 210 * rnd.uniform(0.8, 1.1)
            tip = (x + math.cos(b) * l, y + math.sin(b) * l); n = b + math.pi / 2; w = 9
            m = ((x + tip[0]) / 2, (y + tip[1]) / 2)
            d.polygon([(x, y), (m[0] + math.cos(n) * w, m[1] + math.sin(n) * w), tip, (m[0] - math.cos(n) * w, m[1] - math.sin(n) * w)], fill=150)
soft = shade.filter(ImageFilter.GaussianBlur(9)); far = shade.filter(ImageFilter.GaussianBlur(26))
fade = Image.linear_gradient('L').rotate(90).resize((W, H)).point(lambda v: min(255, int(v * 1.5)))
mask = ImageChops.multiply(Image.blend(soft, far, 0.5), fade)
Image.composite(Image.new('RGB', (W, H), '#c9ab86'), Image.new('RGB', (W, H), '#fdebd2'), mask).save(f'{PUBLIC}/stills/daun.v1.webp', quality=78, method=6)

# glowing edge of the screen, brightest in the corners
import numpy as np
y, x = np.mgrid[0:400, 0:640] + 0.5; r = 46
qx = np.maximum(np.abs(x - 320) - (320 - r), 0); qy = np.maximum(np.abs(y - 200) - (200 - r), 0)
inside = r - np.hypot(qx, qy); inside = np.where((qx == 0) | (qy == 0), np.minimum(320 - np.abs(x - 320), 200 - np.abs(y - 200)), inside)
inside = np.maximum(inside, 0)
glow = np.clip(0.95 * np.exp(-inside / 5) + 0.3 * np.exp(-inside / 26) + 0.07, 0, 1)
edge = Image.new('RGBA', (640, 400), (255, 255, 255, 255)); edge.putalpha(Image.fromarray((glow * 255).astype('uint8')))
edge.save(f'{PUBLIC}/stills/bingkai.v1.webp', quality=80, alpha_quality=90, method=6)
