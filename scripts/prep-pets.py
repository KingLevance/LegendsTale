"""The magical pets, made ready for the game: turned to face straight ahead, one unit tall, feet at 0, cut to size, and
   given what the game needs to light them from inside (src/world/petlook.ts): in each point's colour, how thin the body
   is there (red), and how much of the sky it sees (blue).
     blender -b -P scripts/prep-pets.py -- in.glb out.glb tris texture [yaw, in degrees: worked out if it's not given]"""
import bpy, sys, math, os
import numpy as np
from mathutils import Matrix, Vector, kdtree
from mathutils.bvhtree import BVHTree

src, dst, tris, tex, *more = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
world = me.matrix_world.copy()
me.parent = None
me.data.transform(world)
me.matrix_world = Matrix()
for o in list(bpy.data.objects):
    if o is not me: bpy.data.objects.remove(o, do_unlink=True)
bpy.context.view_layer.objects.active = me
me.select_set(True)
if len(me.data.polygons) > int(tris):
    m = me.modifiers.new('d', 'DECIMATE'); m.ratio = int(tris) / len(me.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
for im in bpy.data.images:
    if im.size[0] > int(tex): im.scale(int(tex), int(tex))

P = np.array([v.co for v in me.data.vertices])
def lop(yaw):
    """How far it is from being the same on both sides, turned by so much."""
    c, s = math.cos(yaw), math.sin(yaw)
    x, y = P[:, 0] * c - P[:, 1] * s, P[:, 0] * s + P[:, 1] * c
    best = 9
    # (The middle of it: near the middle of its trunk, not of whatever sticks out.)
    for mid in np.linspace(np.percentile(x, 25), np.percentile(x, 75), 9):
        kd = kdtree.KDTree(len(P))
        for i in range(0, len(P)): kd.insert((x[i], y[i], P[i, 2]), i)
        kd.balance()
        d = [min(.08, kd.find((2 * mid - x[i], y[i], P[i, 2]))[2]) for i in range(0, len(P), max(1, len(P) // 350))]
        best = min(best, (float(np.mean(d))))
    return best
if more: yaw = math.radians(float(more[0]))
else:
    near = min((lop(math.radians(a)), abs(a), a) for a in range(-40, 41, 5))[2]
    near = min((lop(math.radians(near + a)), abs(a), near + a) for a in (-3, -2, -1, 0, 1, 2, 3))[2]
    yaw = math.radians(near if abs(near) >= 2 else 0)
me.data.transform(Matrix.Rotation(yaw, 4, 'Z'))
P = np.array([v.co for v in me.data.vertices])
lo, hi = P.min(0), P.max(0)
# (One across, for the one that's all wings.)
size = max(hi - lo) if 'skyray' in src else hi[2] - lo[2]
me.data.transform(Matrix.Scale(1 / size, 4) @ Matrix.Translation((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2])))
me.data.update()

bvh = BVHTree.FromPolygons([v.co for v in me.data.vertices], [tuple(p.vertices) for p in me.data.polygons])
rng = np.random.default_rng(1)
rays = rng.normal(size=(40, 3)); rays /= np.linalg.norm(rays, axis=1)[:, None]
N = [v.normal.copy() for v in me.data.vertices]
thick, sky = np.zeros(len(N)), np.zeros(len(N))
for i, v in enumerate(me.data.vertices):
    n = N[i]
    through = []
    for r in rays[:14]:
        d = (-n * 1.4 + Vector(r) * .55).normalized()
        hit = bvh.ray_cast(v.co - n * .003, d, 1.0)
        through.append(hit[3] if hit[0] else 0.0)
    thick[i] = np.median(through)
    clear = [bvh.ray_cast(v.co + n * .004, Vector(r) if n.dot(Vector(r)) > 0 else -Vector(r), .35)[0] is None for r in rays]
    sky[i] = np.mean(clear)
# (Evened out over its neighbours.)
E = np.array([e.vertices for e in me.data.edges])
co = np.array([v.co for v in me.data.vertices])
near = kdtree.KDTree(len(co))
for i, c in enumerate(co): near.insert(c, i)
near.balance()
def even(a, r=.02):
    out = a.copy()
    for i, c in enumerate(co):
        k = [j for _, j, _ in near.find_n(c, 9)]
        out[i] = a[k].mean()
    return out
thick, sky = even(even(thick)), even(even(sky))
thin = 1 - np.clip((thick - .02) / .10, 0, 1)
col = me.data.color_attributes.new('Col', 'FLOAT_COLOR', 'POINT')
wing = np.zeros(len(N))
if 'windsprite' in src:
    # Her wings (green): whatever's joined to itself out to the side of her, and behind her arms.
    same = {}
    root = list(range(len(co)))
    def top(i):
        while root[i] != i: root[i] = root[root[i]]; i = root[i]
        return i
    out = (np.abs(co[:, 0]) > .12) & (co[:, 2] > .28)
    for i, c in enumerate(co):
        k = tuple(np.round(c, 4)); j = same.setdefault(k, i); root[top(i)] = top(j)
    for a, b in E:
        if out[a] and out[b]: root[top(a)] = top(b)
    parts = {}
    for i in range(len(co)):
        if out[i]: parts.setdefault(top(i), []).append(i)
    back = np.percentile(co[np.abs(co[:, 0]) < .1][:, 1], 70)
    for p in parts.values():
        q = co[p]
        if len(p) < 40: continue
        is_wing = np.abs(q[:, 0]).max() > .28 and q[np.abs(q[:, 0]) > .2][:, 1].mean() > back
        print('PART', len(p), 'x %.2f' % q[np.abs(q[:, 0]).argmax(), 0], 'y %.2f' % q[:, 1].mean(), 'z %.2f..%.2f' % (q[:, 2].min(), q[:, 2].max()), 'WING' if is_wing else '')
        if is_wing: wing[p] = 1
name = os.path.basename(dst).split('.')[0]
for i in range(len(N)): col.data[i].color = (thin[i], wing[i], sky[i], 1)
me.data.color_attributes.active_color = col
me.data.color_attributes.render_color_index = 0
me.name = me.data.name = name
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_yup=True, export_image_format='JPEG', export_jpeg_quality=82, export_animations=False, export_materials='EXPORT', export_normals=True, export_colors=True)
print('PET', name, 'yaw %.0f' % math.degrees(yaw), 'tris', len(me.data.polygons), 'size', [round(float(x), 2) for x in (hi - lo) / size], 'thin %.2f' % thin.mean(), 'sky %.2f' % sky.mean())
