"""Flavours shared with the website (src/content/flavours.json): juice colours, label, and the
fruit that only some of them need. Imported by bake.py and stills.py."""
import json
from kitchen import *
from PIL import Image

FLAVOURS = {f['id']: f for f in json.load(open(os.path.join(ROOT, 'src/content/flavours.json')))}


def lin(h): return np.array(srgb(h)[:3])


def juice_image(flavour):
    """The juice texture in this flavour's colours. Same steps as `ramp` in src/scene/Bottle.ts."""
    import bpy
    src = next(i for i in bpy.data.images if i.name.startswith('juice') and i.size[0] == 2048 and not i.get('flavour'))
    w, h = src.size
    a = np.empty(w * h * 4, np.float32); src.pixels.foreach_get(a); a = a.reshape(-1, 4)
    c = {k: lin(v) for k, v in FLAVOURS[flavour]['juice'].items()}; o = {k: lin(v) for k, v in FLAVOURS['orange-boost']['juice'].items()}
    s = lambda v: np.where(v <= 0.0031308, v * 12.92, 1.055 * np.maximum(v, 1e-6) ** (1 / 2.4) - 0.055)
    to = lambda v: np.where(v <= 0.04045, v / 12.92, ((v + 0.055) / 1.055) ** 2.4)
    p = to(a[:, :3])  # byte images give display values
    step = lambda x, y, v: np.clip((v - x) / (y - x), 0, 1)[:, None]
    out = c['deep'] + (c['mid'] - c['deep']) * step(o['deep'][1], o['mid'][1], p[:, 1])
    out = out + (c['lite'] - out) * step(o['mid'][1], o['lite'][1], p[:, 1])
    out = out + (c['pulp'] - out) * step(o['lite'][2], o['pulp'][2], p[:, 2])
    out = out + (c['bubble'] - out) * step(o['pulp'][2], o['bubble'][2], p[:, 2])
    a[:, :3] = s(out)
    im = bpy.data.images.new('juice_' + flavour, w, h); im['flavour'] = flavour
    im.pixels.foreach_set(a.ravel()); im.pack()
    return im


_bottle = bottle
def flavoured_bottle(flavour, *args, **kw):
    """The product model with this flavour's juice and label. The shape never changes."""
    root = _bottle(*args, **kw)
    if flavour == 'orange-boost': return root
    juice = bpy.data.images.get('juice_' + flavour) or juice_image(flavour)
    path = os.path.join(ROOT, 'livera-3d-source', 'labels', flavour + '.png')
    label = bpy.data.images.load(path, check_existing=True)
    tint = lin(FLAVOURS[flavour]['juice']['lite'])
    for o in root.children_recursive:
        for slot in getattr(o, 'material_slots', []):
            m = slot.material
            for n in m.node_tree.nodes:
                if n.type == 'TEX_IMAGE' and m.name.startswith('Juice'): n.image = juice
                if n.type == 'TEX_IMAGE' and m.name.startswith('Label'): n.image = label
                if n.type == 'BSDF_PRINCIPLED' and m.name.startswith('Juice'): n.inputs['Sheen Tint'].default_value = (*tint, 1)
    return root


# ---------- pictures for cut faces and leaves ----------
def picture(name, rgb):
    h, w = rgb.shape[:2]
    out = np.ones((h, w, 4), np.float32); out[..., :3] = rgb
    im = bpy.data.images.new(name, w, h, float_buffer=True); im.colorspace_settings.name = 'Linear Rec.709'
    im.pixels.foreach_set(out.ravel()); im.pack()
    return im


def ss(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def blotch(size, cells, seed):
    """Soft noise, -1 to 1."""
    g = np.random.default_rng(seed).random((cells, cells)).astype(np.float32)
    im = Image.fromarray(g).resize((size, size), Image.BICUBIC)
    return np.clip(np.asarray(im) * 2 - 1, -1, 1)


def mix(a, b, t): return a + (b - a) * t[..., None]


def melon_face(size=1024):
    y, x = np.mgrid[0:size, 0:size] / (size - 1) * 2 - 1
    r = np.hypot(x, y) + 0.006 * blotch(size, 9, 3); a = np.arctan2(y, x)
    grain = 0.5 * blotch(size, 22, 1) + 0.35 * blotch(size, 90, 2) + 0.25 * blotch(size, 320, 4)
    img = mix(lin('#d81f2a') * np.ones((size, size, 3)), lin('#f2545a'), np.clip(0.45 + 0.5 * grain, 0, 1))
    img = mix(img, lin('#f79b92'), ss(0.8, 0.87, r)); img = mix(img, lin('#f4f2cf'), ss(0.865, 0.9, r)); img = mix(img, lin('#b9d47c'), ss(0.925, 0.955, r)); img = mix(img, lin('#2f6a2c'), ss(0.962, 0.978, r))
    rng = np.random.default_rng(8)
    for ring, count in ((0.42, 9), (0.58, 15), (0.71, 19)):
        for i in range(count):
            t = 2 * math.pi * (i + rng.uniform(-0.3, 0.3)) / count; d = ring + rng.uniform(-0.045, 0.045)
            if abs(math.sin(t)) * d < 0.05 and math.cos(t) > 0: continue  # melon_wedge takes its straight cuts from this line
            u = (x - d * math.cos(t)) * math.cos(t) + (y - d * math.sin(t)) * math.sin(t); v = -(x - d * math.cos(t)) * math.sin(t) + (y - d * math.sin(t)) * math.cos(t)
            k = np.hypot(u / 0.03, v / (0.0155 * (1 + 0.35 * np.clip(u / 0.03, -1, 1))))
            img = mix(img, lin('#f9a7a0'), 1 - ss(1.05, 1.45, k)); img = mix(img, lin('#22130f'), 1 - ss(0.92, 1.05, k))
    return picture('melon_face', img)


def pine_face(size=1024):
    y, x = np.mgrid[0:size, 0:size] / (size - 1) * 2 - 1
    a = np.arctan2(y, x); r = np.hypot(x, y) + 0.012 * np.cos(a * 17)
    fibre = 0.5 * np.sin(a * 61 + 3 * blotch(size, 12, 5)) + 0.5 * np.sin(a * 143 + 5 * blotch(size, 20, 6)); fibre = fibre * 0.5 + 0.5 * blotch(size, 60, 7)
    img = mix(lin('#f1b51c') * np.ones((size, size, 3)), lin('#ffdf62'), np.clip(0.5 + 0.45 * fibre, 0, 1))
    img = mix(img, lin('#f7dd86'), 1 - ss(0.2, 0.27, r))
    pore = (np.cos(a * 17) > 0.45) * ss(0.7, 0.74, r) * (1 - ss(0.8, 0.84, r)); img = mix(img, lin('#c98412'), pore * 0.55)
    img = mix(img, lin('#b87a1c'), ss(0.9, 0.945, r)); img = mix(img, lin('#6a4a1c'), ss(0.95, 0.985, r))
    return picture('pine_face', img)


def leaf_face(size=1024, deep='#1a4a1e', light='#347a2c', vein='#6fa04a'):
    """u across the leaf, v from stem to tip."""
    v, u = np.mgrid[0:size, 0:size] / (size - 1); s = np.abs(u * 2 - 1)
    img = mix(lin(deep) * np.ones((size, size, 3)), lin(light), np.clip(0.4 + 0.4 * blotch(size, 14, 11) + 0.3 * blotch(size, 70, 12), 0, 1))
    rows = (v * 9 - s * 1.9) % 1; side = np.minimum(rows, 1 - rows) * (1 - 0.35 * s)
    img = mix(img, lin(vein), (1 - ss(0.0, 0.07, side)) * 0.55 * (1 - ss(0.75, 1, s)))
    fine = np.abs((v * 31 + s * 6 + 0.8 * blotch(size, 18, 13)) % 1 - 0.5); img = mix(img, lin(vein), (1 - ss(0.0, 0.08, fine)) * 0.16)
    img = mix(img, lin('#9cc46c'), 1 - ss(0.015, 0.04, s * (1 + v)))
    return picture('leaf_face', img)


def rind(name, stripes=9, wave=60, wide=1.5):
    """Watermelon skin: ragged stripes running from pole to pole."""
    n = Nodes(name); v = n.coord((1, 1, 1))
    sep = n.add('ShaderNodeSeparateXYZ'); n.t.links.new(v, sep.inputs[0])
    angle = n.math('ARCTAN2', sep.outputs[1], sep.outputs[0])
    wobble = n.math('MULTIPLY', n.math('SUBTRACT', n.noise(v, wave, 5, 0.65), 0.5), wide)
    stripe = n.math('SINE', n.math('MULTIPLY', n.math('ADD', angle, wobble), stripes))
    col = n.ramp(n.math('ADD', n.math('MULTIPLY', stripe, 0.5), 0.5), [(0.36, '#1d4a1f'), (0.5, '#3d7a34'), (0.62, '#93b95c')])
    return n.out(col, 0.3)


def more_materials():
    """Only for flavours that use them; call after make_materials()."""
    m = MATS
    m['melon_face'] = image_mat('melon_face', melon_face(), 0.22, 0.3); m['pine_face'] = image_mat('pine_face', pine_face(), 0.26, 0.5)
    m['spinach'] = image_mat('spinach', leaf_face(), 0.42, 0.1)
    m['melon_rind'] = rind('melon_rind')
    n = Nodes('pine_skin'); c = n.add('ShaderNodeAttribute', attribute_name='tone'); m['pine_skin'] = n.out(c.outputs['Color'], 0.5); n.bump(n.noise(n.coord((1, 1, 1)), 700, 3), 0.3, 0.0008)
    m['stalk'] = Nodes('stalk').out(srgb('#a9c96c'), 0.4)
    m['crown'] = Nodes('crown').out(srgb('#4f7f3a'), 0.45)


# ---------- fruit ----------
def melon_half(name, r):
    o = half_citrus(name, r, MATS['melon_rind'], MATS['melon_face'], 0.94, around=72); return o


def melon_wedge(name, r, angle=58, thick=0.018):
    """A triangle cut from a round slice: tip at the origin, rind towards +y, lying on z = 0."""
    n = 18; bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); bv = []
    a = [math.radians(90 - angle / 2 + angle * i / n) for i in range(n + 1)]
    for z in (0, thick): bv.append(([bm.verts.new((0, 0, z))], [[bm.verts.new((r * k * math.cos(t), r * k * math.sin(t), z)) for t in a] for k in (0.5, 0.9, 1.0)]))
    def face(vs, mat, cut=False):
        f = bm.faces.new(vs); f.material_index = mat
        for l in f.loops: l[uv].uv = (l.vert.co.xy.length / r / 2 + 0.5, 0.5 + l.vert.co.z * 0.4) if cut else (l.vert.co.x / r / 2 + 0.5, l.vert.co.y / r / 2 + 0.5)
    for side, (tip, rings) in enumerate(bv):
        o = (lambda v: v) if side else (lambda v: v[::-1])
        for i in range(n):
            face(o([tip[0], rings[0][i], rings[0][i + 1]]), 0)
            for p, q in zip(rings, rings[1:]): face(o([p[i], q[i], q[i + 1], p[i + 1]]), 0)
    lo, hi = bv
    for i in range(n): face([lo[1][2][i], lo[1][2][i + 1], hi[1][2][i + 1], hi[1][2][i]], 1)
    for i, flip in ((0, False), (n, True)):
        lp = [lo[0][0]] + [ring[i] for ring in lo[1]]; hp = [hi[0][0]] + [ring[i] for ring in hi[1]]
        for k in range(3):
            q = [lp[k], lp[k + 1], hp[k + 1], hp[k]]; face(q[::-1] if flip else q, 0, True)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    o = link(me, name, MATS['melon_face']); o.data.materials.append(MATS['melon_rind'])
    b = o.modifiers.new('bevel', 'BEVEL'); b.width = 0.0012; b.segments = 2; b.limit_method = 'ANGLE'
    return o


def pineapple(name, r=0.044, h=0.12, crown=True, around=200, rows=150):
    """Skin of interlocking eyes, standing on z = 0."""
    bm = bmesh.new(); layer = bm.verts.layers.float_color.new('tone'); rings = []
    gold, brown, green, dry = lin('#d99a22'), lin('#6b4318'), lin('#7d8a2c'), lin('#e9c063')
    for j in range(rows + 1):
        v = j / rows; body = (1 - abs(v * 2 - 1) ** 3.2) ** 0.42 * (1 - 0.06 * v); ring = []
        for i in range(around):
            u = i / around; p, q = u * 8 + v * 5.2, u * 8 - v * 5.2
            e = (1 - abs(p % 1 * 2 - 1)) * (1 - abs(q % 1 * 2 - 1)); edge = min(1 - abs(p % 1 * 2 - 1), 1 - abs(q % 1 * 2 - 1))
            bulge = min(1, edge * 2.6) ** 0.6; spike = max(0, 1 - ((p % 1 - 0.5) ** 2 + (q % 1 - 0.5) ** 2) * 60)
            rr = r * (body * (0.94 + 0.065 * bulge) + 0.03 * spike * body)
            vert = bm.verts.new((rr * math.cos(2 * math.pi * u), rr * math.sin(2 * math.pi * u), h * v))
            c = brown + (gold - brown) * min(1, edge * 2.2); c = c + (green - c) * (0.55 * max(0, 1 - v * 1.9)) * min(1, edge * 2); c = c + (dry - c) * spike * 0.8
            vert[layer] = (*c, 1); ring.append(vert)
        rings.append(ring)
    for a, b in zip(rings, rings[1:]):
        for i in range(around): k = (i + 1) % around; bm.faces.new((a[i], a[k], b[k], b[i]))
    bm.faces.new(rings[0][::-1]); bm.faces.new(rings[-1])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = smooth(link(me, name, MATS['pine_skin']))
    if crown:
        rng = random.Random(6)
        for i in range(34):
            t = i / 34; length = (0.052 + 0.05 * t) * r / 0.044 * rng.uniform(0.9, 1.1)
            blade = leaf_mesh(f'{name}_crown{i}', length, r * 0.3, MATS['crown'], 0.5 * (1 - t))
            for vert in blade.data.vertices: vert.co.x *= max(0.04, 1 - (vert.co.y / length) ** 1.6)
            # inner leaves stand up, outer ones lean out
            place(blade, (0, 0, h * 0.985), (88 - 62 * (1 - t) ** 1.2, 0, i * 137.5)); blade.parent = o
            blade.location = (math.sin(-math.radians(i * 137.5)) * r * 0.22 * (1 - t), math.cos(math.radians(i * 137.5)) * r * 0.22 * (1 - t), h * 0.985)
    return o


def pine_slice(name, r=0.04, thick=0.013):
    side = lathe(name, [(r, 0), (r * 1.015, thick * 0.3), (r * 1.015, thick * 0.7), (r, thick)], MATS['stem'], 64)
    top = half_citrus(name + '_t', r, MATS['stem'], MATS['pine_face'], 0.01, 64); top.location.z = thick; top.parent = side
    return side


def spinach_leaf(name, length, width, curl=0.2, seed=0):
    rng = random.Random(seed); bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); rows = []; N, K = 26, 12
    f1, f2 = rng.uniform(0, 6), rng.uniform(0, 6)
    for i in range(N + 1):
        t = i / N; w = width * (math.sin(math.pi * t ** 0.72) ** 0.6 if 0 < t < 1 else 0.02); row = []
        for k in range(K + 1):
            s = k / K * 2 - 1
            z = -curl * length * t * t + 0.22 * w * s * s + 0.02 * length * math.sin(t * 17 + s * 3 + f1) * abs(s) + 0.012 * length * math.sin(t * 34 + f2) * s * s
            row.append(bm.verts.new((s * w / 2, t * length, z)))
        rows.append(row)
    for i, (a, b) in enumerate(zip(rows, rows[1:])):
        for k in range(K):
            f = bm.faces.new((a[k], a[k + 1], b[k + 1], b[k]))
            for l, (p, q) in zip(f.loops, ((k, i), (k + 1, i), (k + 1, i + 1), (k, i + 1))): l[uv].uv = (p / K, q / N)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = smooth(link(me, name, MATS['spinach']))
    s = lathe(name + '_stalk', [(0, 0), (width * 0.035, 0), (width * 0.045, length * 0.95), (0, length * 0.96)], MATS['stalk'], 10); place(s, (0, 0.004, 0), (90, 0, 0)); s.parent = o
    return o


def spinach_bunch(name, size=0.1, count=17, spread=34, flat=True, seed=2):
    """Leaves fanning out of one hand of stalks; lies on z = 0 pointing to +y, or stands."""
    root = bpy.data.objects.new(name, None); bpy.context.scene.collection.objects.link(root); rng = random.Random(seed)
    for i in range(count):
        t = (i / (count - 1) * 2 - 1); length = size * rng.uniform(0.72, 1.05) * (1 - 0.18 * abs(t)); a = t * spread + rng.uniform(-5, 5)
        leaf = spinach_leaf(f'{name}{i}', length * 0.52, length * 0.31, rng.uniform(0.05, 0.3), i)
        if flat: place(leaf, (math.sin(-math.radians(a)) * length * (0.28 + 0.25 * (i * 7 % 5) / 4), math.cos(math.radians(a)) * length * (0.28 + 0.25 * (i * 7 % 5) / 4), 0.008 + 0.0026 * (i * 5 % count)), (rng.uniform(2, 14), rng.uniform(-16, 16), a))
        else: place(leaf, (math.sin(math.radians(a)) * length * 0.3, 0.012 * math.cos(i * 2.4), length * 0.36), (0, 0, 0))
        if not flat: leaf.rotation_euler = (Matrix.Rotation(math.radians(a), 3, 'Y') @ Matrix.Rotation(math.radians(80 + rng.uniform(-12, 10)), 3, 'X') @ Matrix.Rotation(rng.uniform(-0.5, 0.5), 3, 'Y')).to_euler()
        leaf.parent = root
    return root


def whole_lemon(name):
    return lathe(name, [(0, -0.037), (0.004, -0.0365), (0.0075, -0.034)] + [(0.0265 * math.sin(t), -0.031 * math.cos(t)) for t in np.linspace(0.42, math.pi - 0.42, 18)] + [(0.0065, 0.034), (0.003, 0.0365), (0, 0.037)], MATS['lemon'])


def near_set(flavour):
    """What lies around the bottle: the knife and leaves stay, the fruit follows the label."""
    M = MATS
    near = [place(knife('knife'), (0.095, 0.142, 0.0105), (0, 0, -52)), place(reamer('reamer'), (0.222, 0.06, 0.0165), (84, 0, 70)), place(half_citrus('lemon1', 0.025, M['lemon'], M['lemon_face'], 1.18), (-0.142, -0.03, 0.0225) if flavour != 'green-light' else (-0.128, 0.05, 0.0225), (14, -18, 0))]
    for i, (x, y, a) in enumerate(((0.16, -0.04, 30), (0.175, -0.028, 80), (-0.082, -0.15, 200))): near.append(place(leaf_mesh(f'mint{i}', 0.03, 0.017, M['herb'], 0.2), (x, y, 0.0075), (0, 8, a)))
    if flavour == 'summer-red':
        near += [
            place(melon_wedge('w1', 0.12), (0.135, -0.07, 0.0065), (0, 0, -128)), place(melon_wedge('w2', 0.12), (0.245, -0.01, 0.022), (10, -7, 168)),
            place(melon_half('m1', 0.092), (-0.255, 0.14, 0.082), (18, 14, 0)), place(whole_lemon('lemon2'), (-0.183, 0.022, 0.026), (90, 0, 62)),
            place(melon_wedge('w3', 0.115), (-0.115, -0.165, 0.0065), (0, 0, 62)), place(apple('apple1', 0.037), (-0.31, 0.0, 0.0305), (6, 10, 0)), place(apple('apple2', 0.038), (0.33, 0.085, 0.031), (-8, 12, 40)),
        ]
    elif flavour == 'green-light':
        near += [
            place(pineapple('pine', 0.047, 0.125, around=104, rows=72), (-0.25, -0.18, 0.047), (90, 0, 134)), place(pine_slice('ring1', 0.044), (0.2, -0.112, 0.0065), (0, 0, 10)), place(pine_slice('ring2', 0.042), (0.246, -0.066, 0.017), (14, -16, 40)),
            place(spinach_bunch('horenzo', 0.15), (-0.3, 0.21, 0.0065), (0, 0, -118)), place(whole_lemon('lemon2'), (-0.185, 0.0, 0.026), (90, 0, 62)),
            place(half_citrus('half1', 0.036, M['orange'], M['orange_face']), (0.338, -0.045, 0.033), (12, -10, 20)), place(apple('apple1', 0.037), (-0.31, 0.01, 0.0305), (6, 10, 0)), place(apple('apple2', 0.037), (0.33, 0.12, 0.031), (-8, 12, 40)),
        ]
    return near
