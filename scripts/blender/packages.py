"""Pictures for the detox packages: one cut-out per bottle, and one empty shelf per package.
The page puts the bottles on the shelf, so both use the same flat camera (src/content/packages.json: shelf).
Usage: python packages.py <output folder> [name,name]   names: bottle ids and package ids"""
import sys
sys.path.insert(0, __import__('os').path.dirname(__file__))
from flavours import *
import flavours

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None
DATA = json.load(open(os.path.join(ROOT, 'src/content/packages.json')))
SHELF = DATA['shelf']
FLAVOURS.update({b['id']: b for b in DATA['bottles']})


def light(loc, power, size, color, look=(0, 0, 0.12)):
    l = bpy.data.lights.new('a', 'AREA'); l.energy = power; l.size = size; l.color = color; l.shape = 'DISK'
    o = bpy.data.objects.new('a', l); bpy.context.scene.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(loc) - Vector(look)).to_track_quat('Z', 'Y').to_euler()


def scene(size, centre, width):
    reset(160); make_materials(); more_materials()
    sc = bpy.context.scene
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True
    bg = w.node_tree.nodes['Background']; bg.inputs[0].default_value = (1, 0.95, 0.88, 1); bg.inputs[1].default_value = 0.75
    light((-1.1, -1.3, 1.5), 34, 0.35, (1, 0.9, 0.78)); light((1.2, -1.0, 0.6), 7, 1.2, (1, 0.95, 0.9))
    t = math.radians(SHELF['tilt'])
    camera((0, -3 * math.cos(t), centre + 3 * math.sin(t)), (0, 0, centre), 10, size)
    c = sc.camera.data; c.type = 'ORTHO'; c.sensor_fit = 'HORIZONTAL'; c.ortho_scale = width


def cutout(name):
    w, h = SHELF['cut']
    scene((300, round(300 * h / w)), SHELF['cutCentre'], w)
    bpy.context.scene.render.film_transparent = True
    flavoured_bottle(name, (0, 0, 0))
    if FLAVOURS[name]['label'] and FLAVOURS[name]['label'].get('kind') == 'smoothie': seal()
    floor = box('floor', (0.4, 0.4, 0.002), (0, 0, -0.001), MATS['cream'], 0); floor.is_shadow_catcher = True


def seal():
    """The red strip over the cap of the smoothie."""
    n = Nodes('seal').out(srgb('#b3202a'), 0.4)
    # follows the cap and the shoulder down the front
    side = [(-0.0192, 0.1568), (-0.0208, 0.1555), (-0.0212, 0.139), (-0.0222, 0.131), (-0.0255, 0.125), (-0.0278, 0.117)]
    bm = bmesh.new(); rows = [[bm.verts.new((x, y - 0.0006 + abs(x) ** 2 * 22, z)) for x in (-0.0048, -0.0024, 0, 0.0024, 0.0048)] for y, z in side]
    for a, b in zip(rows, rows[1:]):
        for i in range(4): bm.faces.new((a[i], a[i + 1], b[i + 1], b[i]))
    me = bpy.data.meshes.new('seal'); bm.to_mesh(me); bm.free(); smooth(link(me, 'seal', n))


def shelf(name):
    scene((1320, round(1320 * SHELF['height'] / SHELF['width'])), SHELF['centre'], SHELF['width'])
    M = MATS; step = SHELF['step']
    paper = {'level-1': '#f3d9b4', 'level-2': '#f6cf9a', 'gerd-wanita': '#e4e3c2', 'gerd-pria': '#eecfae'}[name]
    n = Nodes('wall').out(srgb(paper), 0.9)
    box('wall', (3, 0.02, 2), (0, 0.42, 0.5), n, 0); box('floor', (3, 1.4, 0.02), (0, -0.2, -0.046), n, 0)
    box('front', (0.53, 0.2, 0.036), (0, -0.02, -0.018), M['shelf'], 0.003); box('back', (0.49, 0.085, step), (0, SHELF['back'] + 0.005, step / 2), M['shelf'], 0.003)
    low = -0.036
    if name == 'level-1':
        place(pineapple('p', 0.05, 0.13), (-0.285, 0.15, low)); place(apple('a', 0.04), (0.292, -0.17, low + 0.032), (0, 10, 30)); place(spinach_bunch('s', 0.2, 17, 30, flat=False), (0.29, 0.12, low))
    if name == 'level-2':
        place(melon_half('m', 0.085), (-0.29, 0.1, low + 0.083), (78, 0, 24)); place(half_citrus('o', 0.036, M['orange'], M['orange_face']), (-0.288, -0.17, low + 0.036), (74, 0, 16))
        place(pineapple('p', 0.05, 0.13), (0.292, 0.13, low)); place(melon_wedge('w', 0.085), (0.297, -0.17, low + 0.075), (90, 180, -12))
    if name == 'gerd-wanita':
        place(spinach_bunch('s', 0.22, 19, 30, flat=False), (-0.29, 0.1, low)); place(pine_slice('r', 0.04), (-0.287, -0.17, low + 0.04), (80, 0, 14)); place(pineapple('p', 0.05, 0.13), (0.292, 0.13, low)); place(half_citrus('l', 0.028, M['lemon'], M['lemon_face'], 1.15), (0.292, -0.17, low + 0.029), (76, 0, -16))
    if name == 'gerd-pria':
        place(pineapple('p', 0.05, 0.13), (-0.292, 0.13, low)); place(half_citrus('o', 0.036, M['orange'], M['orange_face']), (-0.288, -0.17, low + 0.036), (74, 0, 16)); place(spinach_bunch('s', 0.2, 17, 30, flat=False), (0.29, 0.12, low)); place(orange_whole('o2', 0.037, M['orange']), (0.289, -0.17, low + 0.036), (10, 20, 0))
    # leaves outside the picture throw their shadow on the wall
    for i, (x, z, a) in enumerate(((-0.1, 0.62, 200), (0.02, 0.68, 170), (-0.22, 0.6, 230), (0.12, 0.66, 150), (-0.02, 0.6, 190))):
        place(leaf_mesh(f'palm{i}', 0.2, 0.035, M['herb'], 0.3), (x - 0.25, 0.0, z), (90, a, 0))


def pack(name):
    """The file the page loads. The soft shadow fades out before the edge of the cut-out."""
    im = Image.open(f'{OUT}/{name}.png'); folder = os.path.join(ROOT, 'public/paket'); os.makedirs(folder, exist_ok=True)
    if name in FLAVOURS:
        a = np.asarray(im.convert('RGBA'), np.float32).copy(); x = np.abs(np.linspace(-1, 1, a.shape[1]))
        a[..., 3] *= np.clip((1 - x) / 0.34, 0, 1) ** 1.2
        im = Image.fromarray(a.round().astype('uint8'))
    else: im = im.convert('RGB')
    im.save(f'{folder}/{name}.v1.webp', quality=82, method=6)


for name in [*FLAVOURS, *[p['id'] for p in DATA['packages']]]:
    if ONLY and name not in ONLY: continue
    (cutout if name in FLAVOURS else shelf)(name); render(f'{OUT}/{name}.png'); pack(name); print('picture', name, flush=True)
