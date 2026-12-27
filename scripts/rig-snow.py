"""The snow creatures of Whiteout: each given a small skeleton, for the game to move (src/world/snowkin.ts).
   In: a .blend of the Meshy model turned to face Blender's -Y, one unit tall, its feet at 0. The weights are worked out
   (bone heat) on a closed, even copy of it, which the model itself isn't, and handed over to it from there.
     blender -b in.blend -P scripts/rig-snow.py -- snowman|snowwolf|yeti|mammoth|krampus out.glb [tris]"""
import bpy, sys, math
import numpy as np
from mathutils import Vector, Matrix, Quaternion

a = sys.argv[sys.argv.index('--') + 1:]
kind, dst = a[0], a[1]
tris = int(a[2]) if len(a) > 2 else 0

# Every place is the game's: x to the creature's left, y up, z the way it faces. Name: (parent, where it turns, where it
# ends, whether it moves any of the skin).
def both(n, parent, at, end, skin=True):
    return {n + s: (parent[:-1] + s if parent.endswith('_') else parent, (k * at[0], *at[1:]), (k * end[0], *end[1:]), skin) for s, k in (('L', 1), ('R', -1))}

SKEL = {
    'snowman': {
        'hips': (None, (0, .02, 0), (0, .36, 0), True), 'chest': ('hips', (0, .40, 0), (0, .62, 0), True), 'head': ('chest', (0, .69, 0), (0, .95, 0), True),
        **both('arm', 'chest', (.22, .55, 0), (.33, .46, .01)), **both('fore', 'arm_', (.33, .46, .01), (.42, .37, .06)), **both('hand', 'fore_', (.42, .37, .06), (.48, .28, .16)),
    },
    'snowwolf': {
        'hips': (None, (0, .64, -.26), (0, .67, -.05), True), 'spine': ('hips', (0, .67, -.05), (0, .66, .18), True), 'chest': ('spine', (0, .66, .18), (0, .72, .36), True),
        'neck': ('chest', (0, .72, .36), (-.03, .80, .53), True), 'head': ('neck', (-.03, .80, .53), (-.20, .73, .73), True), 'jaw': ('head', (-.085, .735, .605), (-.18, .68, .71), False),
        'tail1': ('hips', (0, .66, -.36), (0, .50, -.49), True), 'tail2': ('tail1', (0, .50, -.49), (0, .33, -.58), True), 'tail3': ('tail2', (0, .33, -.58), (0, .20, -.74), True),
        **both('fup', 'chest', (.13, .56, .28), (.14, .37, .20)), **both('flow', 'fup_', (.14, .37, .20), (.14, .13, .27)), **both('fpaw', 'flow_', (.14, .13, .27), (.14, .03, .36)),
        **both('hup', 'hips', (.12, .60, -.24), (.14, .38, -.17)), **both('hlow', 'hup_', (.14, .38, -.17), (.14, .22, -.36)), **both('hpaw', 'hlow_', (.14, .22, -.36), (.14, .04, -.26)),
    },
    'yeti': {
        'hips': (None, (0, .27, 0), (0, .40, 0), True), 'spine': ('hips', (0, .40, 0), (0, .55, 0), True), 'chest': ('spine', (0, .55, 0), (0, .80, -.05), True),
        'head': ('chest', (0, .72, .07), (0, .74, .24), True), 'jaw': ('head', (0, .68, .10), (0, .62, .25), False),
        **both('arm', 'chest', (.28, .68, -.03), (.41, .47, -.05)), **both('fore', 'arm_', (.41, .47, -.05), (.49, .23, -.02)), **both('hand', 'fore_', (.49, .23, -.02), (.50, .06, .02)),
        **both('leg', 'hips', (.13, .30, 0), (.16, .16, .03)), **both('shin', 'leg_', (.16, .16, .03), (.18, .05, -.02)), **both('foot', 'shin_', (.18, .05, -.02), (.19, .02, .12)),
    },
    # (His legs bend as a goat's do: what's called his foot is all of it from the hock down. His coat hangs on three bones of its own.)
    'krampus': {
        'hips': (None, (0, .47, 0), (0, .55, 0), True), 'spine': ('hips', (0, .55, 0), (0, .64, 0), True), 'chest': ('spine', (0, .64, 0), (0, .77, -.01), True),
        'head': ('chest', (0, .785, .0), (0, .93, .03), True),
        **both('arm', 'chest', (.155, .725, -.01), (.235, .615, -.005)), **both('fore', 'arm_', (.235, .615, -.005), (.295, .525, .03)), **both('hand', 'fore_', (.295, .525, .03), (.31, .44, .06)),
        **both('leg', 'hips', (.075, .47, -.005), (.095, .27, .045)), **both('shin', 'leg_', (.095, .27, .045), (.10, .18, -.07)), **both('foot', 'shin_', (.10, .18, -.07), (.125, .03, .02)),
        **both('coat', 'hips', (.09, .50, .02), (.19, .24, .03), False), 'tailcoat': ('hips', (0, .50, -.05), (0, .23, -.15), False),
    },
    'mammoth': {
        'hips': (None, (0, .52, -.22), (0, .56, -.02), True), 'spine': ('hips', (0, .56, -.02), (0, .58, .18), True), 'chest': ('spine', (0, .58, .18), (0, .62, .38), True),
        'head': ('chest', (0, .64, .40), (0, .62, .62), True),
        'trunk1': ('head', (0, .49, .60), (0, .38, .615), True), 'trunk2': ('trunk1', (0, .38, .615), (0, .27, .60), True), 'trunk3': ('trunk2', (0, .27, .60), (0, .17, .57), True), 'trunk4': ('trunk3', (0, .17, .57), (0, .11, .52), True), 'trunk5': ('trunk4', (0, .11, .52), (0, .13, .46), True),
        **both('fup', 'chest', (.15, .42, .24), (.15, .22, .25)), **both('flow', 'fup_', (.15, .22, .25), (.14, .07, .23)), **both('fpaw', 'flow_', (.14, .07, .23), (.14, .02, .30)),
        **both('hup', 'hips', (.15, .42, -.20), (.15, .22, -.19)), **both('hlow', 'hup_', (.15, .22, -.19), (.14, .07, -.25)), **both('hpaw', 'hlow_', (.14, .07, -.25), (.14, .02, -.18)),
    },
}[kind]
g2b = lambda p: Vector((p[0], -p[2], p[1]))

me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
for o in list(bpy.data.objects):
    if o is not me: bpy.data.objects.remove(o, do_unlink=True)
def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
only(me)
if tris and len(me.data.polygons) > tris:
    m = me.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(me.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
for im in bpy.data.images:
    if im.size[0] > 1024: im.scale(1024, 1024)

def game(o):
    P = np.array([tuple(v.co) for v in o.data.vertices]); return np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
ss = lambda e0, e1, v: (lambda t: t * t * (3 - 2 * t))(np.clip((v - e0) / (e1 - e0), 0, 1))

arm = bpy.data.armatures.new(kind); ao = bpy.data.objects.new(kind + '_rig', arm); bpy.context.scene.collection.objects.link(ao)
only(ao); bpy.ops.object.mode_set(mode='EDIT')
for n, (par, at, end, skin) in SKEL.items():
    b = arm.edit_bones.new(n); b.head = g2b(at); b.tail = g2b(end); b.use_deform = skin
    if par: b.parent = arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')

W = {}
if kind == 'snowman':
    # Three balls and two arms, each its own hard piece: nothing of a snowman bends but where they meet.
    img = next(iter(bpy.data.images)); w, h = img.size; px = np.array(img.pixels[:]).reshape(h, w, 4); uv = me.data.uv_layers.active.data
    blue = np.zeros(len(me.data.vertices)); cnt = blue.copy(); wood = blue.copy()
    for l in me.data.loops:
        u, v = uv[l.index].uv; r, g, b, _ = px[min(h - 1, max(0, int(v * h))), min(w - 1, max(0, int(u * w)))]
        wood[l.vertex_index] += r + g + b < 1.45 and b < 1.15 * r + .05; blue[l.vertex_index] += (b > .1 and b > 1.45 * r and b > 1.25 * g and r < .3); cnt[l.vertex_index] += 1
    blue = blue / np.maximum(cnt, 1) > .5; wood = wood / np.maximum(cnt, 1) > .5
    wood_at = [tuple(me.data.vertices[i].co) for i in np.where(wood)[0]]
    x, y, z = game(me).T; ax = np.abs(x)
    head = ~blue & (np.hypot(x, z) < .21) & (y > .665 + .10 * ss(.06, -.08, z)) & ~((ax > .14) & (y < .745))
    # (By whole faces, so it comes away clean: what goes with it, and a lid on each side of the cut.)
    import bmesh
    only(me); bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='DESELECT')
    bm = bmesh.from_edit_mesh(me.data); bm.faces.ensure_lookup_table()
    for f in bm.faces: f.select = sum(bool(head[v.index]) for v in f.verts) >= 2
    bmesh.update_edit_mesh(me.data); bpy.ops.mesh.separate(type='SELECTED'); bpy.ops.object.mode_set(mode='OBJECT')
    top = next(o for o in bpy.context.selected_objects if o is not me)
    white = (.5, .5)
    # A plain white spot of the picture, for the lids.
    best = None
    for l in me.data.loops:
        v = me.data.vertices[l.vertex_index].co
        if .1 < v.z < .3 and v.y > .15:
            u, vv = me.data.uv_layers.active.data[l.index].uv; c = px[min(h - 1, int(vv * h)), min(w - 1, int(u * w)), :3]
            s = c.min()
            if best is None or s > best[0]: best = (s, (u, vv))
    white = best[1]
    def lid(o, c, r, squash):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=8, radius=r, location=g2b(c)); s = bpy.context.object; s.scale.z = squash
        bpy.ops.object.transform_apply(location=True, rotation=True, scale=True); bpy.ops.object.shade_smooth()
        for d in s.data.uv_layers.active.data: d.uv = white
        s.data.materials.clear(); s.data.materials.append(me.data.materials[0]); s.data.uv_layers.active.name = o.data.uv_layers.active.name
        only(o); s.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.join()
    lid(me, (0, .62, -.005), .145, .55); lid(top, (0, .765, -.005), .13, .8)
    vg = top.vertex_groups.new(name='head'); vg.add(list(range(len(top.data.vertices))), 1.0, 'REPLACE')
    x, y, z = game(me).T; ax = np.abs(x)
    # The arms start where the wood does.
    from mathutils.kdtree import KDTree
    kd = KDTree(len(wood_at)); [kd.insert(c, i) for i, c in enumerate(wood_at)]; kd.balance(); wooden = np.array([kd.find(v.co)[2] < 1e-5 for v in me.data.vertices])
    out = ax + .55 * (.56 - y)  # (down and out along them)
    armw = np.where((wooden & (ax > .205) & (y < .6)) | ((ax > .29) & (y > .36) & (y < .50)) | ((ax > .325) & (y > .15) & (y < .47)), 1.0, 0.0)
    fore = armw * ss(.325, .345, out - .055 * (y < .46)); hand = fore * ss(.395, .41, ax + .35 * (.40 - y))
    for s, k in (('L', 1), ('R', -1)):
        on = x * k > 0; W['arm' + s] = (armw - fore) * on; W['fore' + s] = (fore - hand) * on; W['hand' + s] = hand * on
    rest = 1 - armw; up = ss(.385, .405, y); W['chest'] = rest * up; W['hips'] = rest * (1 - up)
else:
    # The closed copy.
    px_ = me.copy(); px_.data = me.data.copy(); bpy.context.scene.collection.objects.link(px_); only(px_)
    m = px_.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .013; bpy.ops.object.modifier_apply(modifier='r')
    m = px_.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 24000 / len(px_.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
    only(px_); ao.select_set(True); bpy.context.view_layer.objects.active = ao; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    got = {g.name: g.index for g in px_.vertex_groups}
    PW = np.zeros((len(px_.data.vertices), len(SKEL)))
    names = list(SKEL)
    for v in px_.data.vertices:
        for g in v.groups:
            n = px_.vertex_groups[g.group].name
            if n in got: PW[v.index, names.index(n)] = g.weight
    print('BARE', int((PW.sum(1) < .01).sum()), 'of', len(PW))
    from mathutils.kdtree import KDTree
    good = np.where(PW.sum(1) > .01)[0]; t = KDTree(len(good))
    for j, i in enumerate(good): t.insert(px_.data.vertices[i].co, j)
    t.balance(); M = np.zeros((len(me.data.vertices), len(names)))
    for v in me.data.vertices:
        s = 0
        for co, j, d in t.find_n(v.co, 6): k = 1 / (d + .002) ** 2; M[v.index] += PW[good[j]] * k; s += k
        M[v.index] /= s
    M /= M.sum(1, keepdims=True)
    x, y, z = game(me).T; ax = np.abs(x); I = {n: i for i, n in enumerate(names)}
    def all_to(n, k):  # give share `k` of a point to one bone, and the rest of it as it was
        global M
        M = M * (1 - k)[:, None]; M[:, I[n]] += k
    if kind == 'mammoth':
        # The head's one hard piece with its tusks, its ears and its brow; and the coat hangs from the body, not the legs.
        tusk = ss(.05, .07, ax) * ss(.50, .54, z) * ss(.24, .20, np.abs(y - .36)); all_to('head', np.maximum(tusk, (z > .66) * 1.0))
        all_to('head', ss(.43, .50, z) * ss(.50, .56, y))
        legs = [I[n] for n in names if n[0] in 'fh' and n[:4] not in ('hips', 'head') and n not in ('hips', 'head')]
        for i in legs: M[:, i] *= ss(.40, .16, y)
        coat = (ax > .235) | ((np.abs(z) < .13) & (y > .10))
        for i in legs: M[coat, i] = 0
        bare = M.sum(1) < .02; M[bare, I['spine']] = 1
        hang = (y < .45) & (z < .45); M[hang, I['head']] *= .0
        M[M.sum(1) < .02, I['chest']] = 1; M /= M.sum(1, keepdims=True)
    if kind == 'snowwolf':
        all_to('head', ss(.60, .66, z) * (y > .55))
        # The jaw: what's under the line of its mouth, which runs down from its cheek to its nose (it looks off to its right).
        long = (z - .53) * .80 - (x + .03) * .60; under = .755 - long * .30
        all_to('jaw', ss(.095, .135, long) * ss(under + .004, under - .012, y) * ss(.60, .64, y) * (long > .09))
    if kind == 'yeti':
        # The ice on its back is hard, and rides on the chest.
        all_to('chest', ss(.84, .90, y) * ss(.02, -.06, z))
        # Its flanks aren't its arms: lifted, they'd take its side up with them.
        side = ss(.27, .21, ax) * ss(.66, .58, y)
        for i in [I['armL'], I['armR'], I['foreL'], I['foreR']]: M[:, i] *= 1 - side
        M /= M.sum(1, keepdims=True)
        all_to('head', ss(.13, .17, z) * (y > .60) * (ax < .14))
        all_to('jaw', ss(.13, .19, z) * ss(.672, .655, y) * (y > .5) * (ax < .13))
    if kind == 'krampus':
        # What each point's painted says what it is: the red coat, the white of its collar, and what's him.
        img = next(iter(bpy.data.images)); w, h = img.size; px = np.array(img.pixels[:]).reshape(h, w, 4); uv = me.data.uv_layers.active.data
        C = np.zeros((len(me.data.vertices), 3)); cnt = np.zeros(len(C))
        for l in me.data.loops:
            u, v = uv[l.index].uv; C[l.vertex_index] += px[min(h - 1, max(0, int(v * h))), min(w - 1, max(0, int(u * w))), :3]; cnt[l.vertex_index] += 1
        r, g, b = (C / np.maximum(cnt, 1)[:, None]).T
        # (Smoothed over its neighbours, a seam or a shadow being one point among many.)
        def spread(q):
            q = q.astype(float); e = np.array([tuple(d.vertices) for d in me.data.edges])
            for _ in range(2):
                s = q.copy(); n = np.ones(len(q)); np.add.at(s, e[:, 0], q[e[:, 1]]); np.add.at(s, e[:, 1], q[e[:, 0]]); np.add.at(n, e[:, 0], 1); np.add.at(n, e[:, 1], 1); q = s / n
            return q
        red = (spread(r > 1.7 * g) > .5) & (ax < .24); white = (spread((np.minimum(r, np.minimum(g, b)) > .42)) > .5) & (y > .62) & (y < .86) & (ax < .16) & ~((ax < .065) & (z > .05) & (y > .755))  # (not his fangs, or his eyes)
        arms = [I[n] for n in names if n[:3] in ('arm', 'for', 'han')]; legs = [I[n] for n in names if n[:3] in ('leg', 'shi', 'foo')]
        for i in arms: M[:, i] *= ~(red | white) * (ax > .10)
        for i in legs: M[:, i] *= ~red
        for n in names:
            if n[-1] in 'LR': M[:, I[n]] *= (x > -.01) if n[-1] == 'L' else (x < .01)
        bare = M.sum(1) < .02; M[bare, I['chest']] = (y > .6)[bare]; M[bare, I['hips']] = (y <= .6)[bare]; M /= M.sum(1, keepdims=True)
        all_to('chest', white * 1.0)
        all_to('head', ((y > .79) & ~white & ~red & (ax < .2)) * ss(.78, .80, y))
        all_to('head', (ax < .06) * (z > .03) * ~white * ~red * ss(.70, .745, y))
        # His belt and bells ride on his hips; under it the coat hangs, a side to each side, and its tails behind.
        all_to('hips', ((y > .485) & (y < .575) & (ax < .16)) * 1.0)
        skirt = red * ss(.50, .36, y); behind = ss(.02, -.07, z) * ss(.115, .05, ax)
        all_to('hips', red * (y < .5) * 1.0)
        for n, k in (('tailcoat', behind), ('coatL', (1 - behind) * (x > 0)), ('coatR', (1 - behind) * (x <= 0))): W[n] = skirt * k
        M *= (1 - skirt)[:, None]
        for n in ('tailcoat', 'coatL', 'coatR'): M[:, I[n]] += W.pop(n)
    for n in names: W[n] = M[:, I[n]]
    bpy.data.objects.remove(px_, do_unlink=True)

for b in arm.bones: b.use_deform = True
for n, w_ in W.items():
    vg = me.vertex_groups.new(name=n)
    for i in np.where(w_ > .015)[0]: vg.add([int(i)], float(w_[i]), 'REPLACE')
if kind == 'snowman':
    only(me); top.select_set(True); bpy.context.view_layer.objects.active = me; bpy.ops.object.join()
only(me); bpy.ops.object.mode_set(mode='WEIGHT_PAINT'); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False); bpy.ops.object.mode_set(mode='OBJECT')

def bind():
    me.parent = ao; m = me.modifiers.new('a', 'ARMATURE'); m.object = ao
bind()
if kind == 'snowwolf':
    # It was sculpted looking off to its right: its neck and head turned to look straight on, and left so.
    only(ao); bpy.ops.object.mode_set(mode='POSE')
    for n, deg in (('neck', 14), ('head', 21)):
        p = ao.pose.bones[n]; piv = p.head.copy(); p.matrix = Matrix.Translation(piv) @ Matrix.Rotation(math.radians(deg), 4, 'Z') @ Matrix.Translation(-piv) @ p.matrix; bpy.context.view_layer.update()
    bpy.ops.object.mode_set(mode='OBJECT'); only(me); bpy.ops.object.modifier_apply(modifier='a')
    only(ao); bpy.ops.object.mode_set(mode='POSE'); bpy.ops.pose.armature_apply(selected=False); bpy.ops.object.mode_set(mode='OBJECT'); bind()

bpy.ops.object.select_all(action='DESELECT')
print('RIGGED', kind, len(me.data.vertices), len(me.data.polygons))
bpy.ops.wm.save_as_mainfile(filepath=dst.replace('.glb', '.blend'))
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=84, export_animations=False, export_skins=True, export_yup=True)
