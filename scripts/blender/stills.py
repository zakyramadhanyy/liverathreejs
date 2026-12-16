"""Product pictures for the gallery and posters, rendered from the real bottle model.
Usage: python stills.py <output folder> [name,name]"""
import sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from kitchen import *

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None


def studio(color, floor=None, key=(0.75, -0.7, 0.9), power=9, sky=0.35, sky_color=(1, 0.93, 0.85), rough=0.8):
    reset(110); make_materials()
    sc = bpy.context.scene
    n = Nodes('bg'); n.out(srgb(color), rough)
    bm = bmesh.new(); rows = []
    for y, z in [(-1.2, 0)] + [(0.45 + 0.3 * math.sin(t), 0.3 - 0.3 * math.cos(t)) for t in np.linspace(0, math.pi / 2, 14)] + [(0.75, 2.2)]:
        rows.append([bm.verts.new((x, y, z)) for x in (-2.2, 2.2)])
    for a, b in zip(rows, rows[1:]): bm.faces.new((a[0], a[1], b[1], b[0]))
    me = bpy.data.meshes.new('cyc'); bm.to_mesh(me); bm.free(); cyc = smooth(link(me, 'cyc', n.mat))
    if floor: box('floor', (4, 1.06, 0.03), (0, 0.0, -0.0145), MATS[floor], 0.004)
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (*sky_color, 1); bg.inputs[1].default_value = sky
    area(key, power, 0.16, (1, 0.86, 0.7))
    area((-0.9, -0.2, 0.7), power * 0.22, 0.8, (1, 0.95, 0.9))
    return cyc


def area(loc, power, size, color=(1, 1, 1), look=(0, 0, 0.07)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = color; l.shape = 'DISK'
    o = bpy.data.objects.new('a', l); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(loc) - Vector(look)).to_track_quat('Z', 'Y').to_euler()
    return o


def ice(x, y, s, a):
    n = Nodes('ice'); n.out((1, 1, 1, 1), 0.06, Transmission_Weight=1.0, IOR=1.31)
    n.bump(n.noise(n.coord((1, 1, 1)), 60, 3), 0.25, 0.002)
    o = box('ice', (s, s, s * 0.92), (x, y, s * 0.46), n.mat, s * 0.16, (4, -5, a), seg=5); smooth(o)


def jobs():
    M = MATS
    def jeruk():
        studio('#d9560f', power=12)
        bottle((0, 0, 0))
        place(half_citrus('a', 0.041, M['orange'], M['orange_face']), (0.072, -0.052, 0.04), (72, 0, 18))
        place(half_citrus('b', 0.04, M['orange'], M['orange_face']), (-0.075, -0.035, 0.0385))
        place(orange_whole('c', 0.04, M['orange']), (-0.06, 0.085, 0.038), (10, 20, 0))
        camera((0.02, -0.82, 0.16), (0, 0, 0.076), 19, (880, 1120))
    def apel():
        studio('#a3201c', power=12)
        bottle((0.012, 0, 0), (0, 0, -8))
        place(apple('a', 0.042), (-0.066, -0.03, 0.033), (0, 8, 0)); place(apple('b', 0.04), (0.085, 0.055, 0.031), (4, -10, 80))
        camera((-0.05, -0.8, 0.1), (0, 0, 0.078), 18, (880, 1120))
    def lemon():
        studio('#e6bd2c', power=11)
        bottle((0, 0.0, R), (-90, 0, 28))
        for i, (x, y) in enumerate(((-0.1, 0.02), (0.11, -0.05), (0.1, 0.1), (-0.075, 0.125), (-0.06, -0.1))):
            place(half_citrus(f'l{i}', 0.028, M['lemon'], M['lemon_face'], 1.15), (x, y, 0.031), (0, 0, i * 40))
        camera((0, -0.02, 0.86), (0, 0.012, 0), 22, (880, 1120))
    def wortel():
        studio('#2c5a40', power=13)
        bottle((0, 0, 0), (0, 0, 10))
        for i, (x, y, a) in enumerate(((-0.02, 0.1, 78), (0.02, 0.13, 97), (-0.05, 0.145, 66))):
            place(carrot(f'c{i}', 0.2, 0.019), (x - 0.13 * math.cos(math.radians(a)), 0.1, 0.19), (180, 0, 0))
        place(carrot('front', 0.15, 0.016), (0.1, -0.05, 0.016), (90, 0, 75))
        camera((0.05, -0.85, 0.13), (0, 0, 0.083), 19, (880, 1120))
    def tutup():
        studio('#1c120c', power=7, sky=0.03)
        area((-0.5, 0.35, 0.35), 8, 0.25, (1, 0.55, 0.25), (0, 0, 0.12))
        bottle((0, 0, 0))
        camera((0.1, -0.42, 0.22), (0.002, 0, 0.122), 15, (880, 1120))
    def buah():  # wide poster: oranges on wood
        studio('#b93c0c', 'counter', power=12)
        bottle((0.12, 0.02, 0))
        for i, (x, y, rot) in enumerate(((-0.02, 0.05, (0, 0, 0)), (0.215, -0.02, (70, 0, 20)), (0.02, -0.06, (64, 0, -24)))):
            place(half_citrus(f'h{i}', 0.04, M['orange'], M['orange_face']), (x, y, 0.039), rot)
        for i, (x, y) in enumerate(((0.235, 0.12), (0.32, 0.06), (-0.11, 0.13))): place(orange_whole(f'o{i}', 0.039, M['orange']), (x, y, 0.037), (20 * i, 10, 0))
        camera((0.03, -0.95, 0.17), (0.03, 0, 0.098), 21, (1440, 960))
    def belahan():  # narrow: cut face up close
        studio('#e8dcc4', power=10)
        place(half_citrus('h', 0.04, M['orange'], M['orange_face'], around=96), (0.016, 0, 0.04), (0, 0, 12))
        camera((0.0, -0.012, 0.28), (0.0, 0.0, 0.04), 17, (720, 960))
    def dingin():  # wide: ice at dusk
        studio('#12303f', power=3.2, sky=0.16, sky_color=(0.5, 0.75, 1), rough=0.35)
        area((-0.7, 0.35, 0.5), 9, 0.4, (0.55, 0.8, 1))
        bottle((0.1, 0, 0))
        for i, (x, y, s) in enumerate(((0.03, -0.04, 0.03), (0.175, -0.035, 0.034), (0.205, 0.03, 0.03), (-0.01, 0.03, 0.028), (0.145, -0.075, 0.024), (0.06, -0.085, 0.026), (0.26, -0.03, 0.026), (-0.05, -0.035, 0.024))): ice(x, y, s, i * 37)
        camera((0.02, -0.95, 0.15), (0.02, 0, 0.092), 20, (1440, 960))
    def jajar():  # narrow: bottles from above
        studio('#e8dcc4', power=12)
        for i in range(-2, 3):
            for j in range(-2, 3): bottle((i * 0.085 + (j % 2) * 0.0425, j * 0.074, 0))
        camera((0.0, -0.32, 0.62), (0, 0.0, 0.1), 20, (720, 960))
    def empat():  # wide: the four ingredients in a row
        studio('#4a4a18', 'white', power=13)
        place(orange_whole('o', 0.041, M['orange']), (-0.2, 0, 0.0395), (14, 10, 0)); place(apple('a', 0.042), (-0.085, 0, 0.034))
        place(carrot('c', 0.15, 0.02), (0.015, 0.0, 0.152), (180, 0, 0)); bottle((0.215, 0, 0))
        place(half_citrus('l', 0.03, M['lemon'], M['lemon_face'], 1.15), (0.115, 0, 0.03), (80, 0, 6))
        camera((0.01, -1.0, 0.12), (0.01, 0, 0.1), 19.5, (1440, 960))
    def kocok():
        studio('#c9480c', power=11)
        bottle((0.02, 0, 0.055), (0, 26, 0)); camera((0, -0.8, 0.14), (0.052, 0, 0.125), 17, (760, 620))
    def buka():
        studio('#2c5a40', power=11)
        bottle((0, 0, 0)); camera((0.0, -0.36, 0.3), (0, 0, 0.135), 14, (760, 620))
    def minum():
        studio('#e3cfae', power=12)
        bottle((0, 0, 0), (0, 0, 14))
        for i, (x, y, s) in enumerate(((-0.06, -0.03, 0.03), (0.062, -0.035, 0.028), (0.09, 0.02, 0.03))): ice(x, y, s, i * 33)
        camera((0.0, -0.7, 0.14), (0, 0, 0.078), 17, (760, 620))
    def kulit():  # full screen orange skin
        studio('#d9560f', power=2.6, sky=0.12, key=(0.5, 0.1, 0.22))
        n = Nodes('skin'); v = n.coord((1, 1, 1))
        vor = n.add('ShaderNodeTexVoronoi', Scale=270, feature='SMOOTH_F1'); n.t.links.new(v, vor.inputs['Vector'])
        big = n.noise(v, 22, 4); fine = n.noise(v, 900, 3)
        col = n.mix(n.ramp(big, [(0.35, 0), (0.7, 1)]), srgb('#f58410'), srgb('#d65a04'))
        col = n.mix(n.ramp(vor.outputs[0], [(0.0, 0.45), (0.35, 0)]), col, srgb('#a83c02'))
        n.bump(n.math('ADD', n.math('MULTIPLY', vor.outputs[0], 1.0), n.math('MULTIPLY', fine, 0.12)), 0.75, 0.0022)
        n.out(col, 0.3, Subsurface_Weight=0.1, Subsurface_Scale=0.002)
        o = lathe('ball', [(0, -0.3)] + [(0.3 * math.sin(t), -0.3 * math.cos(t)) for t in np.linspace(0, math.pi, 90)[1:-1]] + [(0, 0.3)], n.mat, 180); place(o, (0, 0, -0.2), (70, 0, 0))
        camera((0, -0.01, 0.36), (0, 0, 0.1), 20, (1920, 1200))
    return {k: v for k, v in locals().items() if callable(v)}


for name, build in jobs().items():
    if ONLY and name not in ONLY: continue
    build(); render(f'{OUT}/{name}.png'); print('still', name, flush=True)
