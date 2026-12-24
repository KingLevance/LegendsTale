"""The animals (src/world/life.ts): each Meshy model cut down, given a corner of one shared picture, and set to its size.
     blender -b -P scripts/pack-animals.py -- <folder of .glb> out.glb"""
import bpy, sys, math
import numpy as np
SRC, DST = sys.argv[sys.argv.index('--') + 1:][:2]
# Name: triangles, how big (metres) and which way that's measured (0 across, 1 along, 2 up), where its feet are (or its middle).
KIN = {
    'cat': (2000, .86, 1, 'feet'), 'catnap': (2000, .84, 0, 'feet'), 'sheep': (1800, 1.4, 1, 'feet'), 'hare': (1500, .74, 2, 'feet'),
    'frog': (1100, .36, 0, 'feet'), 'horse': (2400, 2.5, 1, 'feet'), 'crow': (1000, 1.24, 0, 'middle'), 'dove': (1000, 1.15, 0, 'middle'),
    'gull': (900, 1.9, 0, 'middle'), 'vulture': (1200, 3.4, 0, 'middle'), 'bat': (900, .9, 0, 'middle'),
}
# (Under the game's strong light black comes out as a hole, and bright green as neon: the first lifted, the other calmed.)
LIFT = {'cat': .1, 'catnap': .1, 'crow': .1}
CALM = {'frog': (.38, .82)}
COLS, ROWS, SIZE = 4, 3, 1024
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.samples = 1; sc.cycles.use_denoising = False
atlas = np.ones((SIZE, SIZE, 4), np.float32) * .5; atlas[..., 3] = 1
def only(*os):
    bpy.ops.object.select_all(action='DESELECT')
    for o in os: o.select_set(True)
    bpy.context.view_layer.objects.active = os[-1]
done = []
for n, (kind, (tris, big, way, stand)) in enumerate(KIN.items()):
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=f'{SRC}/{kind}.glb')
    new = [o for o in bpy.data.objects if o not in before]
    src = next(o for o in new if o.type == 'MESH')
    only(src); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply()
    for o in new:
        if o is not src: bpy.data.objects.remove(o)
    P = np.array([v.co for v in src.data.vertices]); lo, hi = P.min(0), P.max(0)
    k = big / (hi - lo)[way]; mid = (lo + hi) / 2
    # (A bird's middle is its body's, not the middle of how high its wings go.)
    if stand == 'middle':
        body = P[np.abs(P[:, 0] - mid[0]) < (hi - lo)[0] * .06]; mid[2] = (body[:, 2].min() + body[:, 2].max()) / 2
    else: mid[2] = lo[2]
    for v in src.data.vertices: v.co = [(v.co[a] - mid[a]) * k for a in range(3)]
    # The cut-down one, welded first so that it holds together, with a picture of its own laid out afresh.
    o = src.copy(); o.data = src.data.copy(); sc.collection.objects.link(o); o.name = o.data.name = kind
    only(o); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.mesh.remove_doubles(threshold=big * 1e-4); bpy.ops.object.mode_set(mode='OBJECT')
    m = o.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, tris / len(o.data.polygons)); m.use_symmetry = False; bpy.ops.object.modifier_apply(modifier='d')
    for uv in list(o.data.uv_layers): o.data.uv_layers.remove(uv)
    o.data.uv_layers.new(name='UVMap')
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT'); bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=.012); bpy.ops.object.mode_set(mode='OBJECT')
    for p in o.data.polygons: p.use_smooth = True
    w, h = SIZE // COLS, SIZE // ROWS
    im = bpy.data.images.new(kind, w * 2, h * 2); mat = bpy.data.materials.new(kind); mat.use_nodes = True
    t = mat.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; mat.node_tree.nodes.active = t
    o.data.materials.clear(); o.data.materials.append(mat)
    only(src, o)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_selected_to_active=True, cage_extrusion=big * .02, max_ray_distance=big * .06, margin=10)
    px = np.array(im.pixels[:], np.float32).reshape(h * 2, w * 2, 4); px = (px[::2, ::2] + px[1::2, ::2] + px[::2, 1::2] + px[1::2, 1::2]) / 4
    up, (calm, dim) = LIFT.get(kind, 0), CALM.get(kind, (0, 1)); rgb = px[..., :3]
    rgb = rgb * (1 - up) + np.array([.95, .95, 1.15]) * up
    rgb = (rgb * (1 - calm) + rgb.mean(-1, keepdims=True) * calm) * dim
    px[..., :3] = np.clip(rgb, 0, 1)
    c, r = n % COLS, n // COLS
    atlas[r * h:r * h + h, c * w:c * w + w, :3] = px[..., :3]
    for l in o.data.uv_layers[0].data: l.uv = ((c + l.uv[0]) * w / SIZE, (r + l.uv[1]) * h / SIZE)
    bpy.data.objects.remove(src); done.append(o)
    print('KIN', kind, len(o.data.polygons), [round(x, 2) for x in ((hi - lo) * k)])
im = bpy.data.images.new('animals', SIZE, SIZE); im.pixels = atlas.ravel(); im.pack()
mat = bpy.data.materials.new('animals'); mat.use_nodes = True
t = mat.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; mat.node_tree.links.new(t.outputs[0], mat.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
for o in done: o.data.materials.clear(); o.data.materials.append(mat)
only(*done)
bpy.ops.export_scene.gltf(filepath=DST, use_selection=True, export_image_format='JPEG', export_jpeg_quality=88, export_animations=False)
