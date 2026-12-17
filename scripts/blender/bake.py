"""Bakes the light of the kitchen set into textures and exports the meshes.
Usage: python bake.py <output folder>                 -> the room: set.glb, *.png, shadow-*.png
       python bake.py <output folder> <flavour id>    -> what changes with the flavour: near.glb, near.png, counter.png, towel.png"""
import sys, time
sys.path.insert(0, __import__('os').path.dirname(__file__))
from flavours import *
from PIL import Image

OUT = sys.argv[1]
os.makedirs(OUT, exist_ok=True)
SIZES = {'counter': (3072, 2048), 'outer': (2048, 1024), 'towel': (2048, 1536), 'near': (3072, 3072), 'wall': (2048, 768), 'far': (2560, 2560)}
SAMPLES = 96
FLAVOUR = sys.argv[2] if len(sys.argv) > 2 else None
WITH_FLAVOUR = ['counter', 'towel', 'near']  # fruit, and the shadows it throws
only = sys.argv[3].split(',') if len(sys.argv) > 3 else WITH_FLAVOUR + ['glb'] if FLAVOUR else [n for n in SIZES if n not in WITH_FLAVOUR] + ['shadow', 'glb']


def neutral(c):
    """Khronos PBR Neutral, so baked colours match the stills."""
    start, desat = 0.8 - 0.04, 0.15
    x = c.min(-1, keepdims=True)
    c = c - np.where(x < 0.08, x - 6.25 * x * x, 0.04)
    peak = c.max(-1, keepdims=True)
    d = 1 - start
    new = 1 - d * d / (peak + d - start)
    g = 1 - 1 / (desat * (peak - new) + 1)
    return np.where(peak < start, c, (c * new / np.maximum(peak, 1e-6)) * (1 - g) + new * g)


def save(im, path, gray=False):
    w, h = im.size
    a = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(a)
    a = a.reshape(h, w, 4)[::-1, :, :3].astype(np.float64)
    a = np.clip(neutral(np.maximum(a, 0)), 0, 1)
    a = np.where(a <= 0.0031308, a * 12.92, 1.055 * a ** (1 / 2.4) - 0.055)
    Image.fromarray((a * 255 + 0.5).astype(np.uint8)).save(path)


def all_of(objs):
    out = []
    for o in objs:
        out.append(o); out += all_of(o.children)
    return [o for o in out if o.type == 'MESH']


def select(objs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]


t0 = time.time()
sc = reset(SAMPLES)
def others():
    more_materials(); return near_set(FLAVOUR)
groups = build_set(others if FLAVOUR not in (None, 'orange-boost') else None)
lights()
camera((0.02, -0.75, 0.5), (0, 0.05, 0.05), 40)  # highlights are baked as seen from here
sc.render.bake.view_from = 'ACTIVE_CAMERA'
sc.render.bake.margin = 10
for name, objs in groups.items():
    objs = all_of(objs)
    for o in objs:
        mw = o.matrix_world.copy(); o.parent = None; o.matrix_world = mw
        if not o.data.uv_layers: o.data.uv_layers.new(name='UVMap')
    select(objs)
    bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
    if len(objs) > 1: bpy.ops.object.join()  # one object per texture: far fewer scene loads
    o = bpy.context.view_layer.objects.active; o.name = o.data.name = name
    objs = groups[name] = [o]
    me = o.data; lay = me.uv_layers.new(name='bake'); me.uv_layers.active = lay
    next(l for l in me.uv_layers if l.name == 'UVMap').active_render = True
    select(objs)
    if name == 'counter':
        me = objs[0].data
        for l in me.loops:
            c = me.vertices[l.vertex_index].co
            me.uv_layers['bake'].data[l.index].uv = ((c.x + 0.45) / 0.9, (c.y + 0.24) / 0.6)
    elif name == 'wall':
        me = objs[0].data
        for l in me.loops:
            c = me.vertices[l.vertex_index].co
            me.uv_layers['bake'].data[l.index].uv = ((c.x + 1.5) / 3, c.z / 1.1)
    elif name == 'towel':
        me = objs[0].data
        for l in me.loops: me.uv_layers['bake'].data[l.index].uv = me.uv_layers['UVMap'].data[l.index].uv
    else:
        bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.0012, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
        bpy.ops.object.mode_set(mode='OBJECT')
    if name in only:
        w, h = SIZES[name]
        im = bpy.data.images.new('bake_' + name, w, h, float_buffer=True)
        for m in {s.material for o in objs for s in o.material_slots}:
            nt = m.node_tree
            node = nt.nodes.get('BAKE') or nt.nodes.new('ShaderNodeTexImage'); node.name = 'BAKE'; node.image = im
            for x in nt.nodes: x.select = False
            node.select = True; nt.nodes.active = node
        bpy.ops.object.bake(type='COMBINED', use_clear=True)
        save(im, f'{OUT}/{name}.png')
        print(f'\nbaked {name} {round(time.time() - t0)}', flush=True)

if 'glb' in only:
    final = []
    for name, objs in groups.items():
        if (name == 'near') != bool(FLAVOUR): continue
        o = objs[0]; me = o.data
        for l in [l.name for l in me.uv_layers if l.name != 'bake']: me.uv_layers.remove(me.uv_layers[l])
        me.attributes.remove(me.attributes['rest']); me.materials.clear(); final.append(o)
        me.calc_loop_triangles(); print(name, len(me.loop_triangles))
    select(final)
    bpy.ops.export_scene.gltf(filepath=OUT + ('/near.glb' if FLAVOUR else '/set.glb'), use_selection=True, export_materials='NONE', export_normals=False, export_yup=True)

if 'shadow' in only:
    # how much the bottle darkens the surface under it, for both resting poses
    sc = reset(256); lights(gobo=False)
    plane = box('plane', (3, 3, 0.02), (0, 0, -0.01), Nodes('p').out((0.5, 0.5, 0.5, 1), 1), 0)
    cam = camera((0, 0, 3), (0, 0, 0)); cam.data.type = 'ORTHO'; cam.data.sensor_fit = 'HORIZONTAL'; cam.data.ortho_scale = 0.64
    sc.render.resolution_x = sc.render.resolution_y = 768
    sc.view_settings.view_transform = 'Raw'; sc.render.image_settings.file_format = 'OPEN_EXR'
    def shot(tag):
        sc.render.filepath = f'{OUT}/{tag}.exr'; bpy.ops.render.render(write_still=True)
        im = bpy.data.images.load(sc.render.filepath); a = np.empty(768 * 768 * 4, np.float32); im.pixels.foreach_get(a)
        os.remove(sc.render.filepath); return a.reshape(768, 768, 4)[::-1, :, :3].mean(-1)
    empty = shot('empty'); b = bottle()
    for o in all_of([b]): o.visible_camera = False
    for tag, loc, rot in (('stand', (0, 0, 0), (0, 0, 0)), ('lie', (0, -0.078, R), (-90, 0, 0))):
        place(b, loc, rot); r = np.clip(shot(tag) / empty.mean(), 0, 1)
        Image.fromarray((r ** (1 / 2.2) * 255).astype(np.uint8)).save(f'{OUT}/shadow-{tag}.png')
print('done', round(time.time() - t0))
