"""Livera kitchen set, modelled in code. Run with bpy 5.x (see docs/05-oryzo-style.md).
Blender axes: x right, y back, z up, metres. The bottle stands at the origin."""
import bpy, bmesh, math, random, os
import numpy as np
from mathutils import Vector, Matrix

R = 0.026
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))


# ---------- helpers ----------
def reset(samples=128):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'
    prefs = bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type = 'METAL'
    prefs.refresh_devices()
    for d in prefs.devices:
        d.use = d.type == 'METAL'
    s.cycles.device = 'GPU'
    s.cycles.samples = samples
    s.cycles.use_denoising = True
    s.cycles.max_bounces = 10
    s.cycles.transmission_bounces = 10
    s.cycles.transparent_max_bounces = 12
    s.view_settings.view_transform = 'Khronos PBR Neutral'  # keeps the juice its real orange
    return s


def srgb(h):
    h = h.lstrip('#')
    c = [int(h[i:i + 2], 16) / 255 for i in (0, 2, 4)]
    return tuple((v / 12.92 if v <= 0.04045 else ((v + 0.055) / 1.055) ** 2.4) for v in c) + (1,)


class Nodes:
    """Tiny wrapper so materials read like formulas."""
    def __init__(self, name):
        self.mat = bpy.data.materials.new(name)
        self.mat.use_nodes = True
        self.t = self.mat.node_tree
        self.b = next(n for n in self.t.nodes if n.type == 'BSDF_PRINCIPLED')

    def add(self, kind, **inputs):
        n = self.t.nodes.new(kind)
        for k, v in inputs.items():
            key = k.replace('_', ' ')
            if key in n.inputs:
                self.set(n.inputs[key], v)
            else:
                setattr(n, k, v)
        return n

    def set(self, socket, v):
        if isinstance(v, bpy.types.NodeSocket):
            self.t.links.new(v, socket)
        else:
            socket.default_value = v

    def coord(self, scale=(1, 1, 1), kind='Object', loc=(0, 0, 0)):
        m = self.add('ShaderNodeMapping')
        if kind == 'Object':  # a stored copy, so patterns survive joining objects
            c = self.add('ShaderNodeAttribute', attribute_name='rest')
            self.t.links.new(c.outputs['Vector'], m.inputs['Vector'])
        else:
            c = self.add('ShaderNodeTexCoord')
            self.t.links.new(c.outputs[kind], m.inputs['Vector'])
        m.inputs['Scale'].default_value = scale
        m.inputs['Location'].default_value = loc
        return m.outputs[0]

    def noise(self, vec, scale, detail=6, rough=0.6, distort=0.0):
        n = self.add('ShaderNodeTexNoise', Scale=scale, Detail=detail, Roughness=rough, Distortion=distort)
        self.t.links.new(vec, n.inputs['Vector'])
        return n.outputs[0]

    def ramp(self, fac, stops):
        n = self.add('ShaderNodeValToRGB')
        e = n.color_ramp.elements
        while len(e) < len(stops):
            e.new(0.5)
        for el, (p, c) in zip(e, stops):
            el.position = p
            el.color = srgb(c) if isinstance(c, str) else (c, c, c, 1)
        self.t.links.new(fac, n.inputs[0])
        return n.outputs[0]

    def mix(self, fac, a, b, blend='MIX'):
        n = self.add('ShaderNodeMix', data_type='RGBA', blend_type=blend)
        self.set(n.inputs[0], fac)
        self.set(n.inputs[6], a)
        self.set(n.inputs[7], b)
        return n.outputs[2]

    def math(self, op, a, b=0.0):
        n = self.add('ShaderNodeMath', operation=op)
        self.set(n.inputs[0], a)
        self.set(n.inputs[1], b)
        return n.outputs[0]

    def bump(self, height, strength=0.3, dist=0.001):
        n = self.add('ShaderNodeBump', Strength=strength, Distance=dist)
        self.t.links.new(height, n.inputs['Height'])
        self.t.links.new(n.outputs[0], self.b.inputs['Normal'])

    def out(self, color=None, rough=None, **more):
        if color is not None:
            self.set(self.b.inputs['Base Color'], color)
        if rough is not None:
            self.set(self.b.inputs['Roughness'], rough)
        for k, v in more.items():
            self.set(self.b.inputs[k.replace('_', ' ')], v)
        return self.mat


# ---------- materials ----------
def wood(name, dark, mid, light, scale=1.0, plank=0.0, rough=0.5, axis='x'):
    n = Nodes(name)
    s = (1, 9, 9) if axis == 'x' else (9, 1, 9) if axis == 'y' else (9, 9, 1)
    v = n.coord(s)
    if plank:
        # shift the grain per plank so neighbours differ
        raw = n.coord((1, 1, 1))
        sep = n.add('ShaderNodeSeparateXYZ'); n.t.links.new(raw, sep.inputs[0])
        row = n.math('FLOOR', n.math('DIVIDE', sep.outputs[1], plank))
        comb = n.add('ShaderNodeCombineXYZ'); n.set(comb.inputs[0], n.math('MULTIPLY', row, 3.7)); n.set(comb.inputs[2], n.math('MULTIPLY', row, 1.9))
        add = n.add('ShaderNodeVectorMath', operation='ADD'); n.t.links.new(v, add.inputs[0]); n.t.links.new(comb.outputs[0], add.inputs[1])
        v = add.outputs[0]
    big = n.noise(v, 3.2 * scale, 4, 0.55, 1.4)
    wave = n.add('ShaderNodeTexWave', wave_type='BANDS', bands_direction='Y' if axis != 'y' else 'X', Scale=1.5 * scale, Distortion=7, Detail=3, Detail_Scale=1.2)
    n.t.links.new(v, wave.inputs['Vector'])
    fine = n.noise(v, 42 * scale, 8, 0.75)
    grain = n.math('ADD', n.math('MULTIPLY', big, 0.55), n.math('ADD', n.math('MULTIPLY', wave.outputs[1], 0.07), n.math('MULTIPLY', fine, 0.42)))
    col = n.ramp(grain, [(0.3, dark), (0.52, mid), (0.75, light)])
    pores = n.ramp(n.noise(v, 110 * scale, 3, 0.8), [(0.33, 0.55), (0.46, 1.0)])
    col = n.mix(0.55, col, pores, 'MULTIPLY')
    if plank:
        sep2 = n.math('FRACT', n.math('DIVIDE', sep.outputs[1], plank))
        gap = n.math('MINIMUM', n.math('GREATER_THAN', sep2, 0.012), n.math('LESS_THAN', sep2, 0.988))
        col = n.mix(1.0, col, n.mix(gap, srgb('#3a2416'), (1, 1, 1, 1)), 'MULTIPLY')
    n.bump(grain, 0.25, 0.0012)
    return n.out(col, rough)


def ceramic(name, color, rough=0.25, speckle=None):
    n = Nodes(name)
    c = srgb(color)
    if speckle:
        c = n.mix(n.ramp(n.noise(n.coord((1, 1, 1)), 260, 2), [(0.62, 0), (0.67, 1.0)]), c, srgb(speckle))
    return n.out(c, rough)


def cloth(name):
    """Green tea towel with a thin cream check."""
    n = Nodes(name)
    v = n.coord((1, 1, 1), 'UV')
    sep = n.add('ShaderNodeSeparateXYZ'); n.t.links.new(v, sep.inputs[0])
    lines = []
    for out, count in ((0, 20), (1, 15)):
        f = n.math('FRACT', n.math('MULTIPLY', sep.outputs[out], count))
        lines.append(n.math('LESS_THAN', f, 0.055))
    grid = n.math('MAXIMUM', lines[0], lines[1])
    base = n.mix(n.ramp(n.noise(v, 9, 3), [(0.3, 0), (0.75, 1.0)]), srgb('#21513a'), srgb('#2d6246'))
    col = n.mix(n.math('MULTIPLY', grid, 0.8), base, srgb('#cfcaa6'))
    th = []
    for out, count in ((0, 620), (1, 470)):
        w = n.math('SINE', n.math('MULTIPLY', sep.outputs[out], count * 2 * math.pi))
        th.append(w)
    weave = n.math('MULTIPLY', th[0], th[1])
    shade = n.ramp(n.math('ADD', n.math('MULTIPLY', weave, 0.5), 0.5), [(0, 0.78), (1, 1.0)])
    col = n.mix(1.0, col, shade, 'MULTIPLY')
    n.bump(weave, 0.25, 0.0004)
    return n.out(col, 0.95, Sheen_Weight=0.2)


def peel(name, base, dark, size=170, strength=0.35):
    n = Nodes(name)
    v = n.coord((1, 1, 1))
    vor = n.add('ShaderNodeTexVoronoi', Scale=size * 2.2, feature='SMOOTH_F1')
    n.t.links.new(v, vor.inputs['Vector'])
    col = n.mix(n.ramp(n.noise(v, 14, 4), [(0.35, 0.0), (0.75, 1.0)]), srgb(base), srgb(dark))
    n.bump(vor.outputs[0], strength, 0.0012)
    return n.out(col, 0.36, Subsurface_Weight=0.12, Subsurface_Radius=(0.012, 0.005, 0.002), Subsurface_Scale=0.3)


def image_mat(name, image, rough=0.28, bump=0.25):
    n = Nodes(name)
    tex = n.add('ShaderNodeTexImage'); tex.image = image
    n.t.links.new(n.coord((1, 1, 1), 'UV'), tex.inputs[0])
    n.bump(n.noise(n.coord((1, 1, 1)), 420, 3), bump, 0.0006)
    return n.out(tex.outputs[0], rough, Subsurface_Weight=0.15, Subsurface_Radius=(0.01, 0.005, 0.002), Subsurface_Scale=0.3)


def citrus_face(name, rind, pith, flesh, deep, segments=10, size=1024, seed=1):
    """Cut face of a citrus fruit: rind, pith, segments with radial juice sacs."""
    rng = np.random.default_rng(seed)
    y, x = np.mgrid[0:size, 0:size] / (size - 1) * 2 - 1
    r = np.hypot(x, y); a = np.arctan2(y, x)
    k = (a / (2 * np.pi) * segments) % 1
    d = np.minimum(k, 1 - k) * 2 * np.pi / segments * r  # distance to the membrane
    def ss(e0, e1, v):
        t = np.clip((v - e0) / (e1 - e0), 0, 1); return t * t * (3 - 2 * t)
    wob = 0.012 * np.sin(a * 7 + 1) + 0.008 * np.sin(a * 13)
    inside = ss(0.0, 0.02, d - 0.012) * ss(0.865, 0.835, r + wob) * ss(0.07, 0.11, r)
    streak = np.zeros_like(r)
    for f, w in ((90, 0.5), (190, 0.3), (330, 0.2)):
        ph = rng.uniform(0, 6.28, segments + 1)[(a / (2 * np.pi) * segments).astype(int) % segments]
        streak += w * np.sin(a * f + ph + 6 * np.sin(r * 14 + ph))
    tone = np.clip(0.5 + 0.3 * streak + 0.25 * (r - 0.5), 0, 1)
    c = lambda h: np.array(srgb(h)[:3])
    f = c(deep) + (c(flesh) - c(deep)) * tone[..., None]
    p = np.ones((size, size, 3)) * c(pith)
    img = p + (f - p) * inside[..., None]
    ring = ss(0.935, 0.955, r)[..., None]
    img = img * (1 - ring) + c(rind) * ring
    out = np.ones((size, size, 4), np.float32); out[..., :3] = img
    im = bpy.data.images.new(name, size, size, float_buffer=True)
    im.colorspace_settings.name = 'Linear Rec.709'
    im.pixels.foreach_set(out.ravel()); im.pack()
    return im


def carrot_mat():
    n = Nodes('carrot')
    v = n.coord((1, 1, 26))
    rings = n.noise(v, 9, 5, 0.7)
    col = n.ramp(rings, [(0.3, '#b84a0c'), (0.5, '#ee7419'), (0.8, '#fb9a3c')])
    n.bump(rings, 0.7, 0.0016)
    return n.out(col, 0.5)


def apple_mat():
    n = Nodes('apple')
    v = n.coord((1, 1, 0.16))
    streaks = n.noise(v, 70, 6, 0.75)
    col = n.ramp(streaks, [(0.32, '#8d1013'), (0.55, '#c3241c'), (0.8, '#e8a13c')])
    dots = n.ramp(n.noise(n.coord((1, 1, 1)), 420, 1), [(0.68, 0), (0.72, 0.7)])
    return n.out(n.mix(dots, col, srgb('#f2d79a')), 0.2, Coat_Weight=0.3)


def metal(name, color='#b9b4aa', rough=0.28):
    n = Nodes(name)
    return n.out(srgb(color), rough, Metallic=1.0)


# ---------- geometry ----------
def link(me, name, mat=None):
    rest = me.attributes.new('rest', 'FLOAT_VECTOR', 'POINT')
    co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); rest.data.foreach_set('vector', co)
    o = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(o)
    if mat:
        o.data.materials.append(mat)
    return o


def smooth(o, on=True):
    for p in o.data.polygons:
        p.use_smooth = on
    return o


def place(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    o.location = loc
    o.rotation_euler = [math.radians(a) for a in rot]
    o.scale = (scale,) * 3 if isinstance(scale, (int, float)) else scale
    return o


def box(name, size, loc, mat, bevel=0.002, rot=(0, 0, 0), seg=2):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=size, verts=bm.verts)
    if bevel:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=seg, affect='EDGES', profile=0.5)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return place(smooth(link(me, name, mat), False), loc, rot)


def lathe(name, pts, mat, around=48, cap=False):
    """pts: (radius, height) from bottom to top."""
    bm = bmesh.new(); rings = []
    for r, z in pts:
        if r < 1e-6:
            rings.append([bm.verts.new((0, 0, z))])
        else:
            rings.append([bm.verts.new((r * math.cos(2 * math.pi * i / around), r * math.sin(2 * math.pi * i / around), z)) for i in range(around)])
    for a, b in zip(rings, rings[1:]):
        for i in range(around):
            j = (i + 1) % around
            if len(a) == 1 and len(b) == 1: continue
            if len(a) == 1: bm.faces.new((a[0], b[j], b[i]))
            elif len(b) == 1: bm.faces.new((a[i], a[j], b[0]))
            else: bm.faces.new((a[i], a[j], b[j], b[i]))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return smooth(link(me, name, mat))


def half_citrus(name, r, skin, face, squash=1.0, around=48):
    body = lathe(name, [(0, -r * squash)] + [(r * math.sin(t), -r * squash * math.cos(t)) for t in np.linspace(0, math.pi / 2, 14)[1:]], skin, around)
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap')
    rings = []
    for k in (0.0, 0.5, 0.88, 1.0):
        z = 0.0 if k == 1 else 0.0006
        rings.append([bm.verts.new((0, 0, z))] if k == 0 else [bm.verts.new((r * k * math.cos(2 * math.pi * i / around), r * k * math.sin(2 * math.pi * i / around), z)) for i in range(around)])
    for a, b in zip(rings, rings[1:]):
        for i in range(around):
            j = (i + 1) % around
            bm.faces.new((a[0], b[i], b[j]) if len(a) == 1 else (a[i], b[i], b[j], a[j]))
    for f in bm.faces:
        for l in f.loops:
            l[uv].uv = (l.vert.co.x / r / 2 + 0.5, l.vert.co.y / r / 2 + 0.5)
    me = bpy.data.meshes.new(name + '_face'); bm.to_mesh(me); bm.free()
    disc = smooth(link(me, name + '_face', face)); disc.parent = body
    return body


def orange_whole(name, r, mat, leaf=None):
    o = lathe(name, [(0, -r * 0.94)] + [(r * math.sin(t), -r * 0.96 * math.cos(t) - r * 0.06 * math.exp(-((math.pi - t) / 0.25) ** 2)) for t in np.linspace(0, math.pi, 26)[1:-1]] + [(0, r * 0.9)], mat)
    b = lathe(name + '_stem', [(0, 0), (r * 0.1, 0), (r * 0.07, r * 0.05), (0, r * 0.05)], MATS['stem'], 7); b.location.z = r * 0.885; b.parent = o
    return o


def apple(name, r):
    pts = [(0, -r * 0.78)]
    for t in np.linspace(0.08, math.pi - 0.06, 26):
        rr = math.sin(t) * (1 + 0.08 * -math.cos(t)); z = -math.cos(t) * 0.92
        z -= 0.26 * math.exp(-((math.pi - t) / 0.36) ** 2); z += 0.16 * math.exp(-(t / 0.3) ** 2)
        pts.append((r * rr, r * z))
    pts.append((0, r * 0.63))
    o = lathe(name, pts, MATS['apple'])
    s = lathe(name + '_stem', [(0, 0), (r * 0.035, 0), (r * 0.045, r * 0.45), (0, r * 0.46)], MATS['stem'], 8); place(s, (0, 0, r * 0.6), (12, 8, 0)); s.parent = o
    return o


def carrot(name, length, r):
    pts = [(0, 0)]
    for t in np.linspace(0.02, 1, 44):
        g = 1 - 0.05 * max(0, math.sin(t * 63)) ** 8 - 0.03 * max(0, math.sin(t * 37 + 1)) ** 10
        rr = r * (0.06 + 0.94 * t ** 0.62) * g
        if t > 0.95: rr *= math.sqrt(max(0.02, 1 - ((t - 0.95) / 0.055) ** 2))
        pts.append((rr, length * t))
    pts.append((0, length))
    o = lathe(name, pts, MATS['carrot'], 28)
    rng = random.Random(4)
    for i in range(9):
        c = bpy.data.curves.new(f'{name}_leaf{i}', 'CURVE'); c.dimensions = '3D'; c.bevel_depth = r * 0.07; c.bevel_resolution = 1
        sp = c.splines.new('BEZIER'); sp.bezier_points.add(1)
        a, lean, h = rng.uniform(0, 6.28), rng.uniform(0.1, 0.55), rng.uniform(0.25, 0.5) * length
        p0, p1 = sp.bezier_points
        p0.co = (0, 0, length * 0.98); p0.handle_left = p0.co; p0.handle_right = (0, 0, length * 0.98 + h * 0.5)
        p1.co = (math.cos(a) * lean * h, math.sin(a) * lean * h, length + h); p1.handle_left = (math.cos(a) * lean * h * 0.4, math.sin(a) * lean * h * 0.4, length + h * 0.6); p1.handle_right = p1.co
        ob = bpy.data.objects.new(c.name, c); bpy.context.scene.collection.objects.link(ob)
        me = bpy.data.meshes.new_from_object(ob); bpy.data.objects.remove(ob)
        leaf = smooth(link(me, f'{name}_leaf{i}', MATS['leaf'])); leaf.parent = o
    return o


def leaf_mesh(name, length, width, mat, curl=0.25):
    bm = bmesh.new(); rows = []
    for i in range(9):
        t = i / 8; w = width * math.sin(math.pi * min(1, t * 0.96 + 0.02)) ** 0.8 * (1 - 0.25 * t)
        z = -curl * length * t * t
        rows.append([bm.verts.new((-w / 2, t * length, z + 0.12 * w)), bm.verts.new((0, t * length, z)), bm.verts.new((w / 2, t * length, z + 0.12 * w))])
    for a, b in zip(rows, rows[1:]):
        bm.faces.new((a[0], a[1], b[1], b[0])); bm.faces.new((a[1], a[2], b[2], b[1]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    return smooth(link(me, name, mat))


def knife(name):
    blade = bpy.data.meshes.new(name); bm = bmesh.new()
    outline = [(0, 0.0), (0.105, 0.0), (0.118, 0.006), (0.102, 0.0155), (0.06, 0.0185), (0, 0.0185)]
    top = [bm.verts.new((x, y, 0.0009 if y > 0.012 else 0.0005)) for x, y in outline]
    bot = [bm.verts.new((x, y, -0.0005)) for x, y in outline]
    bm.faces.new(top); bm.faces.new(bot[::-1])
    for i in range(len(outline)):
        j = (i + 1) % len(outline); bm.faces.new((top[j], top[i], bot[i], bot[j]))
    bm.to_mesh(blade); bm.free()
    o = smooth(link(blade, name, MATS['blade']), False)
    h = box(name + '_handle', (0.098, 0.019, 0.012), (-0.047, 0.0095, 0), MATS['walnut'], 0.0045, seg=4); h.parent = o; smooth(h)
    for x in (-0.02, -0.05, -0.08):
        r = lathe(f'{name}_rivet{x}', [(0, 0), (0.0024, 0), (0.0022, 0.0006), (0, 0.0007)], MATS['brass'], 14); r.location = (x, 0.0095, 0.006); r.parent = o
    return o


def reamer(name):
    pts = [(0, 0), (0.007, 0.001), (0.0095, 0.01), (0.008, 0.05), (0.0085, 0.078), (0.012, 0.084), (0.0125, 0.088), (0.0185, 0.094)]
    bm_pts = pts + [(0.019 * math.sqrt(max(0, 1 - t ** 1.7)), 0.094 + 0.04 * t) for t in np.linspace(0.08, 0.98, 9)] + [(0, 0.1345)]
    o = lathe(name, bm_pts, MATS['beech'], 60)
    for v in o.data.vertices:
        if v.co.z > 0.092:
            a = math.atan2(v.co.y, v.co.x); k = 1 - 0.2 * (0.5 + 0.5 * math.cos(a * 10)) * min(1, (v.co.z - 0.092) / 0.006)
            v.co.x *= k; v.co.y *= k
    return o


MATS = {}


def make_materials():
    m = MATS
    m['counter'] = wood('counter', '#5e3a20', '#8a5c36', '#ad7f52', 1.0, plank=0.145, rough=0.42)
    m['cabinet'] = wood('cabinet', '#3b2415', '#57351e', '#70482b', 1.0, rough=0.5)
    m['walnut'] = wood('walnut', '#2e1a10', '#4a2a18', '#6b4126', 4, rough=0.35)
    m['beech'] = wood('beech', '#b07a45', '#d19d66', '#e6bd8a', 4, rough=0.45, axis='z')
    m['board'] = wood('board', '#8f5c30', '#b98349', '#d9a86c', 1.6, rough=0.5, axis='z')
    m['shelf'] = wood('shelfwood', '#8a5a33', '#b07c4b', '#cb9a67', 1.2, rough=0.5)
    m['towel'] = cloth('towel')
    m['orange'] = peel('orange', '#f07f10', '#d85f06')
    m['lemon'] = peel('lemon', '#f3c81c', '#dba90a', 190)
    m['apple'] = apple_mat()
    m['carrot'] = carrot_mat()
    m['stem'] = Nodes('stem').out(srgb('#5c4a22'), 0.8)
    m['leaf'] = Nodes('leaf').out(srgb('#3f7430'), 0.5, Subsurface_Weight=0.1)
    m['herb'] = Nodes('herb').out(srgb('#3c7a34'), 0.45)
    m['soil'] = Nodes('soil').out(srgb('#2b1d14'), 0.95)
    m['steel'] = metal('steel', '#cfcac0', 0.22)
    # seen from above a mirror-like blade only reflects the dark ceiling, so this one is brushed
    m['blade'] = Nodes('blade').out(srgb('#c9cccb'), 0.42, Metallic=0.3)
    m['brass'] = metal('brass', '#c99a4a', 0.3)
    m['white'] = ceramic('white', '#ece4d4', 0.3, '#a58f70')
    m['green'] = ceramic('green', '#3f6b4c', 0.25)
    m['terracotta'] = ceramic('terracotta', '#b9663a', 0.75)
    m['cream'] = ceramic('cream', '#e8dcc4', 0.35)
    m['orange_face'] = image_mat('orange_face', citrus_face('orange_face', '#e87408', '#f8dca8', '#ffa21c', '#ef6d04', 10, seed=2))
    m['lemon_face'] = image_mat('lemon_face', citrus_face('lemon_face', '#efbf14', '#fbf3cf', '#fbe069', '#e9bf2a', 9, seed=5))
    # wall: hand-made square tiles, every one a little different
    n = Nodes('tiles')
    v = n.coord((1, 1, 1))
    sep = n.add('ShaderNodeSeparateXYZ'); n.t.links.new(v, sep.inputs[0])
    comb = n.add('ShaderNodeCombineXYZ'); n.set(comb.inputs[0], sep.outputs[0]); n.set(comb.inputs[1], sep.outputs[2])
    br = n.add('ShaderNodeTexBrick', Scale=1.0, Mortar_Size=0.0016, Mortar_Smooth=0.4, Brick_Width=0.088, Row_Height=0.088, Bias=0.0)
    br.offset = 0.0; br.squash = 1.0
    n.set(br.inputs['Color1'], srgb('#ded2b8')); n.set(br.inputs['Color2'], srgb('#c9bc9e')); n.set(br.inputs['Mortar'], srgb('#a3957a'))
    n.t.links.new(comb.outputs[0], br.inputs['Vector'])
    col = n.mix(n.ramp(n.noise(v, 16, 4), [(0.3, 0), (0.8, 0.5)]), br.outputs[0], srgb('#e9dfc8'))
    h = n.math('SUBTRACT', n.math('MULTIPLY', n.noise(v, 20, 2), 0.4), br.outputs[1])
    n.bump(h, 0.5, 0.003)
    n.out(col, 0.22)
    m['tiles'] = n.mat


# ---------- the set ----------
def towel():
    nx, ny, w, d = 90, 66, 0.46, 0.345
    bm = bmesh.new(); uv = bm.loops.layers.uv.new('UVMap'); g = []
    rng = np.random.default_rng(3)
    for j in range(ny + 1):
        row = []
        for i in range(nx + 1):
            x, y = (i / nx - 0.5) * w, (j / ny - 0.5) * d
            edge = min(i / nx, 1 - i / nx) * w, min(j / ny, 1 - j / ny) * d
            far = max(0.0, math.hypot(x / 0.1, y / 0.12) - 1)
            z = 0.0016 + min(1, far) * 0.0016 * (1 + math.sin(x * 46 + y * 18) * math.cos(y * 38 - x * 9))
            z += 0.0012 * math.exp(-(min(edge) / 0.004) ** 2)
            x += 0.0025 * math.sin(y * 31 + 1); y += 0.002 * math.sin(x * 27)
            row.append(bm.verts.new((x, y, z)))
        g.append(row)
    for j in range(ny):
        for i in range(nx):
            f = bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
            for l, (a, b) in zip(f.loops, ((i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1))):
                l[uv].uv = (a / nx, b / ny)
    me = bpy.data.meshes.new('towel'); bm.to_mesh(me); bm.free()
    return place(smooth(link(me, 'towel', MATS['towel'])), (0.052, 0.012, 0.0002), (0, 0, 7))


def build_set(near_objects=None):
    """`near_objects` builds what lies around the bottle for another flavour; the default is Orange Boost."""
    make_materials()
    g = {k: [] for k in ('counter', 'outer', 'towel', 'near', 'wall', 'far')}
    M = MATS
    # counter: a sharp middle and a coarser rest, cut from one slab so the grain continues
    def slab(name, x0, x1, y0, y1):
        bm = bmesh.new(); vs = [bm.verts.new(p) for p in ((x0, y0, 0), (x1, y0, 0), (x1, y1, 0), (x0, y1, 0))]; bm.faces.new(vs)
        me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
        return link(me, name, M['counter'])
    cx, cy0, cy1 = 0.45, -0.24, 0.36
    g['counter'].append(slab('counter_mid', -cx, cx, cy0, cy1))
    for k, a in enumerate(((-1.5, -cx, cy0, cy1), (cx, 1.5, cy0, cy1), (-1.5, 1.5, -0.36, cy0), (-1.5, 1.5, cy1, 0.5))):
        g['outer'].append(slab(f'counter_{k}', *a))
    g['outer'].append(box('counter_edge', (3.0, 0.006, 0.036), (0, -0.357, -0.0185), M['counter'], 0.0))
    for i in range(6):
        g['outer'].append(box(f'drawer{i}', (0.496, 0.02, 0.17), (-1.25 + i * 0.5, -0.325, -0.135), M['cabinet'], 0.003))
        g['outer'].append(box(f'door{i}', (0.496, 0.02, 0.5), (-1.25 + i * 0.5, -0.325, -0.48), M['cabinet'], 0.003))
        g['outer'].append(box(f'pull{i}', (0.11, 0.012, 0.008), (-1.25 + i * 0.5, -0.345, -0.1), M['brass'], 0.002))
    g['towel'].append(towel())

    near = g['near']
    if near_objects:
        near += near_objects()
    else:
        near.append(place(knife('knife'), (0.095, 0.142, 0.0105), (0, 0, -52)))
        near.append(place(half_citrus('half1', 0.037, M['orange'], M['orange_face']), (0.196, -0.112, 0.033), (9, -6, 20)))
        near.append(place(half_citrus('half2', 0.036, M['orange'], M['orange_face']), (0.262, -0.052, 0.027), (36, 30, 60)))
        near.append(place(orange_whole('orange1', 0.038, M['orange']), (-0.228, 0.118, 0.0365), (12, 18, 0)))
        near.append(place(orange_whole('orange2', 0.036, M['orange']), (0.335, 0.075, 0.0345), (-14, 24, 0)))
        near.append(place(half_citrus('lemon1', 0.025, M['lemon'], M['lemon_face'], 1.18), (-0.142, -0.03, 0.0225), (14, -18, 0)))
        near.append(place(lathe('lemon2', [(0, -0.037), (0.004, -0.0365), (0.0075, -0.034)] + [(0.0265 * math.sin(t), -0.031 * math.cos(t)) for t in np.linspace(0.42, math.pi - 0.42, 18)] + [(0.0065, 0.034), (0.003, 0.0365), (0, 0.037)], M['lemon']), (-0.183, 0.028, 0.026), (90, 0, 62)))
        near.append(place(carrot('carrot1', 0.17, 0.0155), (-0.168, -0.107, 0.0155), (90, 0, 127)))
        near.append(place(carrot('carrot2', 0.145, 0.013), (-0.232, -0.15, 0.013), (90, 0, 112)))
        near.append(place(apple('apple1', 0.037), (-0.31, 0.03, 0.0305), (6, 10, 0)))
        near.append(place(reamer('reamer'), (0.222, 0.06, 0.0165), (84, 0, 70)))
        for i, (x, y, a) in enumerate(((0.16, -0.04, 30), (0.175, -0.028, 80), (-0.082, -0.15, 200))):
            near.append(place(leaf_mesh(f'mint{i}', 0.03, 0.017, M['herb'], 0.2), (x, y, 0.0075), (0, 8, a)))

    # wall, shelf and the things on it
    bm = bmesh.new(); bm.faces.new([bm.verts.new(p) for p in ((-1.5, 0.5, 0), (1.5, 0.5, 0), (1.5, 0.5, 1.1), (-1.5, 0.5, 1.1))])
    me = bpy.data.meshes.new('wallplane'); bm.to_mesh(me); bm.free()
    wall = link(me, 'wallplane', M['tiles'])
    g['wall'].append(wall)
    far = g['far']
    far.append(box('shelf', (1.25, 0.15, 0.024), (-0.05, 0.43, 0.395), M['shelf'], 0.002))
    for x in (-0.5, 0.4):
        far.append(box(f'bracket{x}', (0.014, 0.12, 0.012), (x, 0.435, 0.377), M['brass'], 0.002))
    def jar(name, x, y, z, r, h, mat, lid):
        far.append(place(lathe(name, [(0, 0), (r * 0.94, 0), (r, r * 0.08), (r, h - r * 0.1), (r * 0.94, h), (0, h)], mat, 40), (x, y, z)))
        if lid:
            far.append(place(lathe(name + '_lid', [(0, 0), (r * 0.98, 0), (r * 0.98, 0.012), (r * 0.9, 0.015), (r * 0.18, 0.016), (r * 0.2, 0.03), (0, 0.032)], lid, 32), (x, y, z + h)))
    top = 0.407
    jar('jar1', -0.52, 0.42, top, 0.045, 0.10, M['white'], M['beech'])
    jar('jar2', -0.41, 0.425, top, 0.037, 0.075, M['green'], M['beech'])
    jar('jar3', 0.44, 0.42, top, 0.047, 0.115, M['cream'], M['beech'])
    def cup(name, x, y, z, mat, r=0.036, h=0.06):
        c = place(lathe(name, [(0, 0), (r * 0.7, 0), (r * 0.92, h * 0.3), (r, h), (r * 0.92, h), (r * 0.84, h * 0.35), (0, h * 0.12)], mat, 36), (x, y, z)); far.append(c)
    for i, m in enumerate(('white', 'cream', 'green')):
        cup(f'cup{i}', -0.28 + i * 0.088, 0.425, top, M[m])
    far.append(place(lathe('bowlstack', [(0, 0), (0.03, 0), (0.07, 0.028), (0.074, 0.036), (0.074, 0.044), (0.078, 0.05), (0.072, 0.05), (0.05, 0.026), (0, 0.02)], M['white'], 44), (0.27, 0.42, top)))
    # boards against the wall
    far.append(place(box('board1', (0.22, 0.02, 0.31), (0, 0, 0), M['board'], 0.008, seg=3), (-0.56, 0.452, 0.152), (-9, 0, 0)))
    far.append(place(lathe('board2', [(0, 0), (0.12, 0), (0.124, 0.004), (0.124, 0.014), (0.12, 0.018), (0, 0.018)], M['walnut'], 56), (-0.43, 0.418, 0.122), (80, 0, 0)))
    # bowl of oranges
    far.append(place(lathe('bowl', [(0, 0.004), (0.045, 0), (0.05, 0.006), (0.098, 0.05), (0.112, 0.075), (0.107, 0.076), (0.092, 0.05), (0.045, 0.012), (0, 0.01)], M['green'], 56), (-0.4, 0.27, 0)))
    for i, (x, y, z) in enumerate(((-0.445, 0.25, 0.062), (-0.372, 0.235, 0.064), (-0.36, 0.305, 0.064), (-0.43, 0.32, 0.062), (-0.4, 0.275, 0.115))):
        far.append(place(orange_whole(f'bowl_orange{i}', 0.0375, M['orange'] if i != 2 else M['lemon']), (x, y, z), (20 * i, 13 * i, 0)))
    # crock with wooden spoons
    jar('crock', 0.52, 0.33, 0, 0.052, 0.12, M['cream'], None)
    for i, (dx, lean, turn) in enumerate(((-0.012, 10, 20), (0.012, 13, 160), (0.0, 8, 270))):
        far.append(place(lathe(f'spoon{i}', [(0, 0), (0.0055, 0.004), (0.005, 0.17), (0.008, 0.185), (0.02, 0.21), (0.02, 0.235), (0.011, 0.252), (0, 0.256)], M['beech'], 16), (0.52 + dx, 0.33, 0.05), (lean, 0, turn)))
    # herb pot
    far.append(place(lathe('pot', [(0, 0), (0.04, 0), (0.054, 0.08), (0.06, 0.08), (0.06, 0.096), (0.053, 0.096), (0.051, 0.084), (0, 0.084)], M['terracotta'], 40), (0.7, 0.3, 0)))
    rng = random.Random(9)
    for i in range(70):
        a, rad, h = rng.uniform(0, 360), rng.uniform(0, 0.05), rng.uniform(0.09, 0.2)
        far.append(place(leaf_mesh(f'herb{i}', rng.uniform(0.03, 0.05), rng.uniform(0.018, 0.028), M['herb'], 0.3), (0.7 + rad * math.cos(a), 0.3 + rad * math.sin(a), h), (rng.uniform(-15, 55), 0, a)))
    # rail with hanging tools
    far.append(place(lathe('rail', [(0, 0), (0.005, 0), (0.005, 0.62), (0, 0.62)], M['brass'], 14), (0.18, 0.482, 0.315), (0, 90, 0)))
    for i, x in enumerate((0.27, 0.36)):
        far.append(place(lathe(f'ladle{i}', [(0, 0), (0.004, 0), (0.0042, 0.15), (0, 0.152)], M['steel'], 12), (x, 0.472, 0.155)))
        far.append(place(lathe(f'ladlebowl{i}', [(0, -0.026)] + [(0.032 * math.sin(t), -0.026 * math.cos(t)) for t in np.linspace(0.2, math.pi / 2, 8)] + [(0.029, 0.001), (0.02, -0.014), (0, -0.02)], M['steel'], 28), (x, 0.455, 0.15), (70, 0, 0)))
    far.append(place(lathe('trivet', [(0.055, 0), (0.085, 0), (0.088, 0.006), (0.085, 0.012), (0.055, 0.012), (0.052, 0.006), (0.055, 0)], M['walnut'], 48), (0.54, 0.475, 0.225), (90, 0, 0)))
    return g


def lights(gobo=True, sun=5.2, sky=0.55, warm=1.0):
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (0.95, 0.9, 0.82, 1); bg.inputs[1].default_value = sky
    l = bpy.data.lights.new('sun', 'SUN'); l.energy = sun; l.angle = math.radians(1.4); l.color = (1.0, 0.82, 0.6)
    o = bpy.data.objects.new('sun', l); sc.collection.objects.link(o)
    d = Vector((0.66, -0.36, 0.66)).normalized()  # towards the sun: right, a little in front
    o.rotation_euler = d.to_track_quat('Z', 'Y').to_euler()
    if gobo:
        # leaves outside the window: only their shadow is seen
        m = Nodes('gobo').out(srgb('#203018'), 1)
        rng = random.Random(12); up = Vector((0, 0, 1)); side = d.cross(up).normalized(); v = side.cross(d).normalized()
        for b in range(9):
            at = d * 1.3 + side * rng.uniform(-0.95, 0.75) + v * rng.uniform(-0.25, 0.75)
            turn = rng.uniform(0, 6.28)
            for i in range(11):
                t = i / 10; leaf = leaf_mesh(f'gobo{b}_{i}', rng.uniform(0.1, 0.17), rng.uniform(0.035, 0.055), m, 0.1)
                p = at + (side * math.cos(turn) + v * math.sin(turn)) * t * 0.42
                ang = turn + (1 if i % 2 else -1) * rng.uniform(0.5, 1.0) - math.pi / 2
                basis = Matrix((side, v, d)).transposed().to_4x4() @ Matrix.Rotation(ang, 4, 'Z')
                leaf.matrix_world = Matrix.Translation(p) @ basis
                leaf.visible_camera = False; leaf.visible_diffuse = False; leaf.visible_glossy = False
    return o


def camera(loc, look, fov=26, size=(1600, 900)):
    sc = bpy.context.scene
    c = bpy.data.cameras.new('cam'); c.sensor_fit = 'VERTICAL'; c.angle_y = math.radians(fov); c.clip_start = 0.01
    o = bpy.data.objects.new('cam', c); sc.collection.objects.link(o); sc.camera = o
    o.location = loc
    back = (Vector(loc) - Vector(look)).normalized()
    up = Vector((0, 1, 0)) if abs(back.z) > 0.999 else Vector((0, 0, 1))
    right = up.cross(back).normalized()
    o.rotation_euler = Matrix((right, back.cross(right), back)).transposed().to_euler()
    sc.render.resolution_x, sc.render.resolution_y = size
    return o


def bottle(loc=(0, 0, 0), rot=(0, 0, 0), scale=1.0):
    """The real product model, untouched."""
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT, 'livera-3d-source', 'start-bottle.glb'))
    new = [o for o in bpy.data.objects if o not in before]
    root = bpy.data.objects.new('bottle', None); bpy.context.scene.collection.objects.link(root)
    for o in new:
        if o.parent is None:
            o.parent = root
    place(root, loc, rot, scale)
    return root


def render(path, samples=None):
    sc = bpy.context.scene
    if samples: sc.cycles.samples = samples
    sc.render.filepath = path
    sc.render.image_settings.file_format = 'PNG' if path.endswith('png') else 'JPEG'
    sc.render.image_settings.quality = 92
    bpy.ops.render.render(write_still=True)
