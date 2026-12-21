"""Gallery pictures made from the bottle cut-outs and shelf in public/paket, so no 3D render.
  1..6.v1.webp        the window of the 'siap dibawa' scene: six bottles, arranged six ways
  poster-1..5.v1.webp the strip that scrolls sideways: the 10 bottles of a package (the first five of each shelf row), or 6
Usage: python scripts/gallery.py   (needs Pillow and numpy)"""
import json, math, os
import numpy as np
from PIL import Image

ROOT = os.path.join(os.path.dirname(__file__), '..')
PAKET, OUT = os.path.join(ROOT, 'public/paket'), os.path.join(ROOT, 'public/galeri')
os.makedirs(OUT, exist_ok=True)
data = json.load(open(os.path.join(ROOT, 'src/content/packages.json')))
shelf, pack = data['shelf'], next(p for p in data['packages'] if p['id'] == 'level-2')
SIX = [pack['back'][i] for i in (0, 2, 4)] + [pack['front'][i] for i in (0, 2, 4)]
import functools
bottle = {n: Image.open(f'{PAKET}/{n}.v1.webp').convert('RGBA') for n in SIX}
_all = lambda n: bottle[n] if n in bottle else bottle.setdefault(n, Image.open(f'{PAKET}/{n}.v1.webp').convert('RGBA'))
W, H = 880, 1120  # 0.786, the window's shape


def backdrop(top, bottom, glow=None, horizon=None, dark=0.42, size=(W, H)):
    """Soft vertical gradient, an optional lit spot, and a vignette. `horizon` darkens the floor."""
    w, h = size
    y, x = np.mgrid[0:h, 0:w].astype(np.float32)
    t = (y / h)[..., None]
    a, b = np.array(top, np.float32), np.array(bottom, np.float32)
    img = a * (1 - t) + b * t
    if horizon:
        img = np.where((y > horizon)[..., None], img * 0.86, img)
    if glow:
        cx, cy, r, c = glow
        k = np.clip(1 - np.hypot(x - cx, y - cy) / r, 0, 1)[..., None] ** 1.6
        img = img + (np.array(c, np.float32) - img) * k * 0.55
    v = np.clip(np.hypot((x - w / 2) / (w * 0.75), (y - h / 2) / (h * 0.75)), 0, 1)[..., None] ** 2.2
    img = img * (1 - v * dark)
    return Image.fromarray(np.clip(img, 0, 255).astype('uint8')).convert('RGBA')


def put(img, name, cx, base, scale, turn=0.0):
    """The bottle stands with the foot of its cut-out at `base`, centred on `cx`; `turn` in degrees."""
    b = _all(name)
    w, h = round(b.width * scale), round(b.height * scale)
    b = b.resize((w, h), Image.LANCZOS)
    if turn:
        pad = Image.new('RGBA', (w * 3, h + w * 2), (0, 0, 0, 0)); pad.alpha_composite(b, (w, w))
        b = pad.rotate(turn, resample=Image.BICUBIC, center=(w * 1.5, w + h * 0.92))
        img.alpha_composite(b, (round(cx - b.width / 2), round(base - h * 0.92 - w)))
        return
    img.alpha_composite(b, (round(cx - w / 2), round(base - h)))


def save(img, n):
    img.convert('RGB').save(f'{OUT}/{n}.v1.webp', quality=84, method=6)
    print('galeri', n, flush=True)


# 1. on the shelf, as on the package
base = Image.open(f'{PAKET}/{pack["id"]}.v1.webp').convert('RGBA')
cw, ch = shelf['cut']; unit = 100 / shelf['width']; cqw = base.width / 100; tilt = math.radians(shelf['tilt'])
for row in ('back', 'front'):
    up = ((shelf['step'] if row == 'back' else 0) + shelf['cutCentre'] - shelf['centre']) * math.cos(tilt) + shelf[row] * math.sin(tilt)
    y = (shelf['height'] / 2 + up - ch / 2) * unit
    for i in (0, 2, 4):
        x = (shelf['width'] / 2 + (i / 2 - 1) * shelf['gapHalf'] - cw / 2) * unit
        b = bottle[pack[row][i]].resize((round(cw * unit * cqw), round(ch * unit * cqw)), Image.LANCZOS)
        base.alpha_composite(b, (round(x * cqw), round(base.height - b.height - y * cqw)))
left = (base.width - round(base.height * 0.786)) // 2
save(base.crop((left, 0, left + round(base.height * 0.786), base.height)).resize((W, H), Image.LANCZOS), 1)

# 2. a pyramid receding over a terracotta floor
img = backdrop((176, 78, 48), (128, 44, 26), glow=(440, 420, 520, (230, 130, 80)), horizon=560)
for name, cx, base_y, s in [('orange-boost', 440, 660, 0.62), ('summer-red', 300, 840, 0.8), ('super-green', 580, 840, 0.8),
                            ('pinacolada', 160, 1050, 1.0), ('hydrating-elixir', 440, 1050, 1.0), ('green-glow', 720, 1050, 1.0)]:
    put(img, name, cx, base_y, s)
save(img, 2)

# 3. one bottle in front, the other five behind it
img = backdrop((44, 96, 66), (22, 58, 40), glow=(520, 480, 560, (90, 160, 110)), horizon=600)
for name, cx, base_y, s in [('summer-red', 520, 730, 0.78), ('super-green', 670, 730, 0.78), ('pinacolada', 820, 730, 0.78),
                            ('hydrating-elixir', 590, 930, 0.92), ('green-glow', 750, 930, 0.92), ('orange-boost', 270, 1080, 1.42)]:
    put(img, name, cx, base_y, s)
save(img, 3)

# 4. a line running into the distance over yellow
img = backdrop((226, 182, 62), (176, 128, 24), glow=(300, 760, 520, (255, 232, 150)), horizon=520)
order = ['orange-boost', 'hydrating-elixir', 'green-glow', 'pinacolada', 'super-green', 'summer-red']
for i in range(5, -1, -1):  # the far one first
    k = i / 5  # 0 near, 1 far
    put(img, order[i], 200 + k * 500, 1050 - k * 410, 1.0 - k * 0.45)
save(img, 4)

# 5. a fan in front of a pale sun
img = backdrop((40, 28, 22), (22, 15, 11), dark=0.3)
y, x = np.mgrid[0:H, 0:W]
arr = np.asarray(img.convert('RGB')).astype(np.float32); edge = np.clip((350 - np.hypot(x - 440, y - 540)) / 6, 0, 1)[..., None]
arr = arr * (1 - edge) + np.array([244, 214, 160], np.float32) * edge
img = Image.fromarray(arr.astype('uint8')).convert('RGBA')
for i, name in enumerate(SIX):
    d = (i - 2.5) / 2.5
    put(img, name, 440 + d * 340, 930 - (1 - d * d) * 70, 0.92, d * 9)
save(img, 5)

# 6. two rows, the front one close and cropped by the frame
img = backdrop((214, 104, 38), (160, 66, 18), glow=(440, 500, 560, (255, 170, 100)), horizon=640)
for name, cx in [('summer-red', 230), ('super-green', 440), ('orange-boost', 650)]:
    put(img, name, cx, 720, 0.74)
for name, cx in [('pinacolada', 130), ('hydrating-elixir', 440), ('green-glow', 750)]:
    put(img, name, cx, 1170, 1.22)
save(img, 6)


# ---- the strip that scrolls sideways
package = lambda id: next(p for p in data['packages'] if p['id'] == id)
ten = lambda id: package(id)['back'][:5] + package(id)['front'][:5]  # a package is 10 bottles, as on the shelf
def spread(img, names, x0, x1, base, scale, turn=0.0):
    """A row of bottles with their centres evenly between x0 and x1."""
    for i, name in enumerate(names):
        put(img, name, x0 + (x1 - x0) * (i / max(1, len(names) - 1)), base, scale)


# 1. ten in two rows of five on terracotta, the title above them on the left
img = backdrop((176, 78, 48), (128, 44, 26), glow=(1000, 420, 700, (230, 130, 80)), horizon=560, size=(1440, 960))
l1 = ten('level-1')
spread(img, l1[:5], 700, 1300, 650, 0.62)
spread(img, l1[5:], 650, 1340, 960, 0.8)
save(img, 'poster-1')

# 2. six close, in two rows of three
img = backdrop((44, 96, 66), (22, 58, 40), glow=(360, 420, 520, (90, 160, 110)), horizon=500, size=(720, 960))
for names, base in ((SIX[:3], 520), (SIX[3:], 960)):
    spread(img, names, 150, 570, base, 0.88)
save(img, 'poster-2')

# 3. six in a row in the dark blue of the cold scene, the title above on the left
img = backdrop((20, 58, 92), (7, 22, 40), glow=(1020, 520, 520, (70, 130, 180)), horizon=640, dark=0.5, size=(1440, 960))
spread(img, SIX, 640, 1360, 880, 0.82)
save(img, 'poster-3')

# 4. ten seen from above the shelf: four rows receding, two and three bottles in turn
img = backdrop((236, 214, 178), (198, 164, 122), glow=(360, 300, 520, (255, 240, 210)), horizon=330, dark=0.3, size=(720, 960))
l2 = ten('level-2')
start = 0
for base, s_, n in ((330, 0.5, 2), (520, 0.62, 3), (730, 0.76, 2), (960, 0.92, 3)):
    half = 140 * s_ / 0.62 * 0.9 * (n - 1) / 2  # the same gap between bottles in every row
    spread(img, l2[start:start + n], 360 - half, 360 + half, base, s_)
    start += n
save(img, 'poster-4')

# 5. ten of GERD Wanita over yellow in three rows of three, three and four, the title above on the left
img = backdrop((226, 182, 62), (176, 128, 24), glow=(900, 460, 640, (255, 232, 150)), horizon=560, size=(1440, 960))
gw = ten('gerd-wanita')
start = 0
for base, s_, n in ((600, 0.56, 3), (770, 0.7, 3), (960, 0.86, 4)):
    x0, x1 = 800 - 120 * s_ / 0.56, 1280 + 40 * s_ / 0.56
    step = (x1 - x0) / 3; mid = (x0 + x1) / 2  # the gap of a row of four, rows of three centred on it
    spread(img, gw[start:start + n], mid - step * (n - 1) / 2, mid + step * (n - 1) / 2, base, s_)
    start += n
save(img, 'poster-5')
