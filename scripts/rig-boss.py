"""The King's Stair's own people: a Meshy model put on the skeleton everybody else in the game stands on (the collection's
   larger one: same bones, same names, same turns), so every clip there is works on it. Each joint is put where that body
   has it. Weights are worked out by bone heat on a closed, even copy and handed over; what's stiff (a door on somebody's
   back) goes by rule. Arms that hang are brought up level, which is how the skeleton stands; and open hands are shut.
     blender -b -P scripts/rig-boss.py -- <who> in.glb assets/models/a_frost_golem.glb out.glb [tris]
     node scripts/pack-snow.mjs out.glb assets/models/b_<who>.glb"""
import bpy, sys, json, struct, math
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

a = sys.argv[sys.argv.index('--') + 1:]
who, src, skel, dst = a[:4]
tris = int(a[4]) if len(a) > 4 else 8000

# Everything's the model's own measure: x to its left, y up, z the way it faces, the middle of it at 0. Joints: up the middle
# (hips, spine, chest, head), then its left arm (shoulder, elbow, wrist, the ends of the fingers) and leg (hip, knee, ankle,
# toes). `stiff`: (the bone that has it, which points). `fist`: how far from the wrist to the fingertips the hand shuts.
BODY = {
    'nurse': dict(mid=[(0, -.12, -.04), (0, .02, -.04), (0, .18, -.04), (0, .50, -.02)], arm=[(.27, .38, -.09), (.50, .36, -.09), (.77, .335, -.08), (.95, .33, -.08)],
                  leg=[(.16, -.22, -.07), (.17, -.50, -.07), (.18, -.72, -.10), (.18, -.80, .02)], fist=.45,
                  stiff=[('head', lambda x, y, z: (y > .53)), ('hips', lambda x, y, z: (z > .2) & (y < .14) & (y > -.2) & (abs(x) > .12))]),
    'stove': dict(mid=[(0, -.30, 0), (0, -.24, 0), (0, -.14, 0), (0, .34, 0)], arm=[(.33, .165, 0), (.49, .165, 0), (.68, .155, 0), (.95, .15, 0)],
                  leg=[(.17, -.36, 0), (.175, -.50, .01), (.185, -.64, 0), (.20, -.69, .12)], fist=.5,
                  stiff=[('chest', lambda x, y, z: (y > -.30) & (y <= .345) & (abs(x) < .325)), ('head', lambda x, y, z: (y > .345) & (abs(x) < .32)), ('hips', lambda x, y, z: (y <= -.30) & (y > -.40) & (abs(x) < .09))]),
    'tailor': dict(mid=[(0, -.07, -.03), (0, .02, -.03), (0, .12, -.03), (0, .36, .02)], arm=[(.14, .26, -.05), (.38, .25, -.05), (.66, .25, -.05), (.92, .25, -.05)],
                   leg=[(.06, -.13, -.03), (.06, -.46, -.04), (.06, -.80, -.09), (.12, -.90, .02)], fist=.5,
                   stiff=[('head', lambda x, y, z: (y > .56) & (abs(x) < .2) & (z > -.18)), ('chest', lambda x, y, z: (z < -.108) & (y > -.32) & (y < .66) & (abs(x) < .45) & ((abs(x) > .12) | (y < .5))), ('lowerarm.r', lambda x, y, z: (x < -.52) & (x > -.71) & (y > .285))]),
    'bridge': dict(mid=[(0, -.32, -.15), (0, -.18, -.15), (0, 0, -.15), (0, .20, .12)], arm=[(.43, .22, -.13), (.63, -.02, -.12), (.80, -.36, -.06), (.80, -.72, .12)],
                   leg=[(.21, -.42, -.16), (.23, -.56, -.16), (.25, -.74, -.16), (.28, -.81, .0)], fist=None,
                   stiff=[('head', lambda x, y, z: (z > .10) & (abs(x) < .21) & (y > -.24)), ('chest', lambda x, y, z: ((y > .36) & (abs(x) < .46)) | ((y > .02) & (abs(x) < .34) & (z < .10)))]),
    'admiral': dict(mid=[(0, -.20, .08), (0, -.06, .08), (0, .10, .07), (0, .44, .10)], arm=[(.27, .30, .02), (.47, .14, .04), (.67, -.01, .09), (.90, -.17, .12)],
                    leg=[(.13, -.34, .05), (.16, -.60, .05), (.20, -.82, .03), (.22, -.89, .17)], fist=.5,
                    stiff=[('head', lambda x, y, z: (y > .505) | ((z > .20) & (y > .12) & (abs(x) < .17))), ('chest', lambda x, y, z: (z < -.14) & (y > -.40) & (y < .47) & ~((y < -.1) & (x > .2)))]),
    'moth': dict(mid=[(0, -.10, .12), (0, .03, .13), (0, .15, .13), (0, .50, .18)], arm=[(.20, .32, .12), (.44, .28, .12), (.66, .255, .12), (.87, .25, .12)],
                 leg=[(.12, -.28, .13), (.13, -.52, .12), (.13, -.82, .12), (.13, -.90, .20)], fist=.45,
                 stiff=[('head', lambda x, y, z: (y > .56) & (z > .02) & (abs(x) < .25)), ('chest', lambda x, y, z: (y > .28) & (abs(x) < .27) & (y <= .5)),
                        ('wing.l', lambda x, y, z: (x > .17) & ((z < -.01) | (abs(x) > .20) & (z < .03) & ((y > .40) | (y < .16)) & (y > -.26))), ('wing.r', lambda x, y, z: (x < -.17) & ((z < -.01) | (abs(x) > .20) & (z < .03) & ((y > .40) | (y < .16)) & (y > -.26)))],
                 wings=(.10, .32, -.02)),
    'toad': dict(mid=[(0, -.16, 0), (0, -.04, 0), (0, .10, 0), (0, .36, .02)], arm=[(.36, .29, -.05), (.55, .285, -.05), (.75, .28, -.04), (.95, .27, -.04)],
                 leg=[(.20, -.24, 0), (.21, -.45, .02), (.20, -.63, -.03), (.27, -.72, .12)], fist=.5,
                 stiff=[('head', lambda x, y, z: (y > .47) & (z > -.2)), ('chest', lambda x, y, z: (z < -.19) & (y > -.36) & (abs(x) < .47))]),
    'bell': dict(mid=[(0, -.12, .02), (0, 0, .02), (0, .13, .01), (0, .43, 0)], arm=[(.32, .28, 0), (.50, .285, 0), (.77, .29, 0), (.95, .30, 0)],
                 leg=[(.15, -.34, -.02), (.17, -.55, -.02), (.19, -.75, -.05), (.24, -.84, .10)], fist=.45,
                 stiff=[('head', lambda x, y, z: y > .425), ('hips', lambda x, y, z: (y < -.03) & (y > -.36) & (z > .24))]),
    'boar': dict(mid=[(0, -.20, -.06), (0, -.06, -.06), (0, .10, -.08), (0, .44, -.04)], arm=[(.36, .29, -.14), (.55, .13, -.13), (.72, -.03, -.10), (.92, -.28, -.05)],
                 leg=[(.18, -.40, -.10), (.20, -.56, -.13), (.21, -.69, -.10), (.22, -.76, 0)], fist=.45,
                 stiff=[('head', lambda x, y, z: ((y > .56) & (abs(x) < .3)) | ((z > .13) & (y > .36) & (abs(x) < .3))), ('chest', lambda x, y, z: (x > .32) & (y > .43) & (z < -.12))]),
    'keeper': dict(mid=[(0, -.20, .12), (0, -.09, .12), (0, .06, .12), (0, .42, .15)], arm=[(.33, .25, .10), (.50, .16, .10), (.68, .10, .10), (.95, .06, .10)],
                   leg=[(.16, -.36, .12), (.20, -.50, .14), (.20, -.74, .08), (.22, -.81, .22)], fist=.5,
                   stiff=[('chest', lambda x, y, z: z < -.155), ('head', lambda x, y, z: (y > .47) & (abs(x) < .16) & (z > -.155)), ('hips', lambda x, y, z: (z > .24) & (y < -.04) & (y > -.50) & (abs(x) < .19)),
                          ('hips', lambda x, y, z: (y < -.12) & (y > -.35) & (z > -.155))]),
}[who]
TALL = 4.4

g2b = lambda p: Vector((p[0], -p[2], p[1]))
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
mw = me.matrix_world.copy(); me.parent = None; me.matrix_world = mw
for o in list(bpy.data.objects):
    if o is not me: bpy.data.objects.remove(o, do_unlink=True)
def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
only(me); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
if len(me.data.polygons) > tris:
    m = me.modifiers.new('d', 'DECIMATE'); m.ratio = tris / len(me.data.polygons); bpy.ops.object.modifier_apply(modifier='d')
P = np.array([tuple(v.co) for v in me.data.vertices]); G = np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)

# The joints, both sides.
J = dict(zip(('hips', 'spine', 'chest', 'head'), map(np.array, BODY['mid'])))
for s, k in (('l', 1), ('r', -1)):
    m = np.array([k, 1, 1])
    for n, p in zip(('upperarm', 'lowerarm', 'wrist', 'tip'), BODY['arm']): J[f'{n}.{s}'] = np.array(p) * m
    for n, p in zip(('upperleg', 'lowerleg', 'foot', 'toes'), BODY['leg']): J[f'{n}.{s}'] = np.array(p) * m
    if 'wings' in BODY: J[f'wing.{s}'] = np.array(BODY['wings']) * m
top = G[:, 1].max(); low = G[:, 1].min()
ENDS = {'hips': ('spine', None), 'spine': ('chest', None), 'chest': ('head', None), 'head': (None, (0, top - .03, J['head'][2]))}
for s, k in (('l', 1), ('r', -1)):
    ENDS |= {f'upperarm.{s}': (f'lowerarm.{s}', None), f'lowerarm.{s}': (f'wrist.{s}', None), f'wrist.{s}': (f'tip.{s}', None),
             f'upperleg.{s}': (f'lowerleg.{s}', None), f'lowerleg.{s}': (f'foot.{s}', None), f'foot.{s}': (f'toes.{s}', None), f'toes.{s}': (None, tuple(J[f'toes.{s}'] + np.array([.02 * k, -.02, .08])))}
UP = {'spine': 'hips', 'chest': 'spine', 'head': 'chest'}
for s in 'lr': UP |= {f'upperarm.{s}': 'chest', f'lowerarm.{s}': f'upperarm.{s}', f'wrist.{s}': f'lowerarm.{s}', f'upperleg.{s}': 'hips', f'lowerleg.{s}': f'upperleg.{s}', f'foot.{s}': f'lowerleg.{s}', f'toes.{s}': f'foot.{s}'}

arm = bpy.data.armatures.new('r'); ao = bpy.data.objects.new('r', arm); bpy.context.scene.collection.objects.link(ao)
only(ao); bpy.ops.object.mode_set(mode='EDIT')
for n, (to, at) in ENDS.items():
    b = arm.edit_bones.new(n); b.head = g2b(J[n]); b.tail = g2b(J[to] if to else at)
for n, p in UP.items(): arm.edit_bones[n].parent = arm.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')

# Heat, on the closed copy; and across to this one from the nearest few points of that.
cp = me.copy(); cp.data = me.data.copy(); bpy.context.scene.collection.objects.link(cp); only(cp)
m = cp.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .016; bpy.ops.object.modifier_apply(modifier='r')
m = cp.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 24000 / len(cp.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
only(cp); ao.select_set(True); bpy.context.view_layer.objects.active = ao; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
names = list(ENDS) + ([f'wing.{s}' for s in 'lr'] if 'wings' in BODY else [])
at = {n: i for i, n in enumerate(names)}
CW = np.zeros((len(cp.data.vertices), len(names)))
gn = {g.index: at[g.name] for g in cp.vertex_groups}
for v in cp.data.vertices:
    for g in v.groups: CW[v.index, gn[g.group]] = g.weight
# (Thin ones, and ones in a lot of pieces, it can't do: those go by how near each bone is.)
if (CW.sum(1) < .01).mean() > .2:
    Q = np.array([tuple(v.co) for v in cp.data.vertices]); Q = np.stack([Q[:, 0], Q[:, 2], -Q[:, 1]], 1); CW[:] = 0
    for n, (to_, at_) in ENDS.items():
        p, q = J[n], J[to_] if to_ else np.array(at_); e = q - p
        k = np.clip(((Q - p) @ e) / (e @ e), 0, 1); CW[:, at[n]] = 1 / (np.linalg.norm(Q - p - k[:, None] * e, axis=1) + .012) ** 5
    CW /= CW.sum(1, keepdims=True); print(who, 'by nearness')
print(who, 'without heat:', int((CW.sum(1) < .01).sum()), 'of', len(CW))
kd = KDTree(len(CW))
for v in cp.data.vertices:
    if CW[v.index].sum() > .01: kd.insert(v.co, v.index)
kd.balance()
W = np.zeros((len(P), len(names)))
for i, p in enumerate(P):
    for _, j, d in kd.find_n(Vector(p), 5): W[i] += CW[j] / (d + .004)
W /= W.sum(1, keepdims=True)
for bone, which in BODY['stiff']:
    on = which(*G.T); W[on] = 0; W[on, at[bone]] = 1
# (Nothing on one side goes with the other's leg or arm.)
for s, k in (('l', 1), ('r', -1)):
    off = G[:, 0] * k < -.02
    for n in ('upperarm', 'lowerarm', 'wrist', 'upperleg', 'lowerleg', 'foot', 'toes'): W[off, at[f'{n}.{s}']] = 0
W /= np.maximum(W.sum(1, keepdims=True), 1e-9)
# Four to a point.
o = np.argsort(-W, 1)[:, :4]; w4 = np.take_along_axis(W, o, 1); w4[w4 < .02] = 0; w4 /= w4.sum(1, keepdims=True)

# The arms up level, each bone straight out from the last.
def turn(u, v):
    u = u / np.linalg.norm(u); v = v / np.linalg.norm(v); c = np.cross(u, v); d = u @ v
    K = np.array([[0, -c[2], c[1]], [c[2], 0, -c[0]], [-c[1], c[0], 0]]); return np.eye(3) + K + K @ K / (1 + d)
M = {n: (np.eye(3), np.zeros(3)) for n in names}
JT = {n: p.copy() for n, p in J.items()}
for s, k in (('l', 1), ('r', -1)):
    here = J[f'upperarm.{s}'].copy()
    for n, to in (('upperarm', 'lowerarm'), ('lowerarm', 'wrist'), ('wrist', 'tip')):
        p, q = J[f'{n}.{s}'], J[f'{to}.{s}']; R = turn(q - p, np.array([k, 0, 0.]))
        M[f'{n}.{s}'] = (R, here - R @ p); JT[f'{n}.{s}'] = here.copy(); here = here + np.array([k, 0, 0]) * np.linalg.norm(q - p)
    JT[f'tip.{s}'] = here
T = np.zeros_like(G)
for c in range(4):
    R = np.stack([M[n][0] for n in names])[o[:, c]]; t = np.stack([M[n][1] for n in names])[o[:, c]]
    T += w4[:, c:c + 1] * (np.einsum('nij,nj->ni', R, G) + t)
# The hands, shut: rolled round under themselves from the knuckles out.
if BODY['fist']:
    for s, k in (('l', 1), ('r', -1)):
        wr, tip = JT[f'wrist.{s}'], JT[f'tip.{s}']; far = abs(tip[0] - wr[0]); kn = abs(wr[0]) + far * BODY['fist']
        on = (T[:, 0] * k > kn) & (W[:, at[f'wrist.{s}']] > .4)
        if not on.any(): continue
        mid = np.median(T[on][:, 1]); r = far * (1 - BODY['fist']) / 2.7
        d = T[on, 0] * k - kn; h = np.clip(T[on, 1] - mid, -r * .7, None); th = np.minimum(d / r, 2.7); more = np.maximum(0, d - 2.7 * r)
        T[on, 0] = k * (kn + (r + h) * np.sin(th) + more * np.cos(th)); T[on, 1] = mid - r + (r + h) * np.cos(th) - more * np.sin(th)

big = TALL / (top - low); floor = low
place = lambda p: (np.asarray(p, float) - np.array([0, floor, 0])) * big
T = (T - np.array([0, floor, 0])) * big

# The skeleton: theirs, with each joint where this body has it.
b = open(skel, 'rb').read(); n = struct.unpack('<I', b[12:16])[0]; old = json.loads(b[20:20 + n])
par = {c: i for i, x in enumerate(old['nodes']) for c in x.get('children', [])}
def quat(q):
    X, Y, Z, w = q; return np.array([[1 - 2 * (Y * Y + Z * Z), 2 * (X * Y - Z * w), 2 * (X * Z + Y * w)], [2 * (X * Y + Z * w), 1 - 2 * (X * X + Z * Z), 2 * (Y * Z - X * w)], [2 * (X * Z - Y * w), 2 * (Y * Z + X * w), 1 - 2 * (X * X + Y * Y)]])
def world(i):
    x = old['nodes'][i]; R = quat(x.get('rotation', [0, 0, 0, 1])); return world(par[i]) @ R if i in par else R
idx = {x['name']: i for i, x in enumerate(old['nodes']) if 'mesh' not in x}
spot = {'root': np.zeros(3), 'Rig_Large': np.zeros(3), **{n: place(p) for n, p in JT.items() if not n.startswith('tip')}}
for s, k in (('l', 1), ('r', -1)):
    wr, tip = JT[f'wrist.{s}'], JT[f'tip.{s}']
    spot[f'hand.{s}'] = place(wr + (tip - wr) * .18); spot[f'handslot.{s}'] = place(wr + (tip - wr) * .45 + np.array([0, -.035, 0]))
nodes = []; new = {}
def add(i):
    nm = old['nodes'][i]['name']; me_ = len(nodes); new[nm] = me_
    R = world(par[i]) if i in par else np.eye(3); up = spot[old['nodes'][par[i]]['name']] if i in par else np.zeros(3)
    nodes.append({'name': nm, 'translation': [round(float(v), 5) for v in R.T @ (spot[nm] - up)], **({'rotation': old['nodes'][i]['rotation']} if 'rotation' in old['nodes'][i] else {})})
    kids = [add(c) for c in old['nodes'][i].get('children', []) if 'mesh' not in old['nodes'][c]]
    if nm == 'chest' and 'wings' in BODY:
        for s in 'lr':
            new[f'wing.{s}'] = len(nodes); kids.append(len(nodes)); C = world(i)
            nodes.append({'name': f'wing.{s}', 'translation': [round(float(v), 5) for v in C.T @ (spot[f'wing.{s}'] - spot['chest'])]})
    if kids: nodes[me_]['children'] = kids
    return me_
root = add(idx['Rig_Large'])
W3 = {nm: (world(idx[nm]) if nm in idx else world(idx['chest'])) for nm in new}
joints = [nm for nm in new if nm != 'Rig_Large']; jn = {nm: i for i, nm in enumerate(joints)}
inv = []
for nm in joints:
    m = np.eye(4); m[:3, :3] = W3[nm].T; m[:3, 3] = -W3[nm].T @ spot[nm]; inv.append(m.T)  # (by columns)

# A point for each corner that has a spot of its own on the picture.
me.data.calc_loop_triangles(); uv = me.data.uv_layers.active.data; seen = {}; vi = []; uvs = []; face = []
for t in me.data.loop_triangles:
    for l in t.loops:
        v = me.data.loops[l].vertex_index; q = (v, round(uv[l].uv[0], 5), round(uv[l].uv[1], 5))
        if q not in seen: seen[q] = len(vi); vi.append(v); uvs.append((uv[l].uv[0], 1 - uv[l].uv[1]))
        face.append(seen[q])
vi = np.array(vi); face = np.array(face, np.uint32)
F = vi[face].reshape(-1, 3); fn = np.cross(T[F[:, 1]] - T[F[:, 0]], T[F[:, 2]] - T[F[:, 0]])
key = {}; same = np.array([key.setdefault(tuple(np.round(p, 4)), len(key)) for p in P]); N = np.zeros((len(key), 3))
for c in range(3): np.add.at(N, same[F[:, c]], fn)
N = N[same]; N /= np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
to = np.array([jn[{'wrist.l': 'hand.l', 'wrist.r': 'hand.r'}.get(n, n)] for n in names])
im = max(bpy.data.images, key=lambda i: i.size[0]); im.scale(1024, 1024); s = bpy.context.scene; s.render.image_settings.file_format = 'JPEG'; s.render.image_settings.quality = 84
s.view_settings.view_transform = 'Standard'; im.filepath_raw = dst + '.jpg'; im.file_format = 'JPEG'; im.save(quality=84); jpg = open(dst + '.jpg', 'rb').read()
blob = b''; views = []; acc = []
def put(arr, comp, kind, target=None, minmax=False):
    global blob
    raw = arr.tobytes(); blob += b'\0' * (-len(blob) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw), **({'target': target} if target else {})}); blob += raw
    acc.append({'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': kind, **({'min': arr.min(0).tolist(), 'max': arr.max(0).tolist()} if minmax else {})}); return len(acc) - 1
f4 = np.float32
att = {'POSITION': put(T[vi].astype(f4), 5126, 'VEC3', 34962, True), 'NORMAL': put(N[vi].astype(f4), 5126, 'VEC3', 34962), 'TEXCOORD_0': put(np.array(uvs, f4), 5126, 'VEC2', 34962),
       'JOINTS_0': put(to[o][vi].astype(np.uint8), 5121, 'VEC4', 34962), 'WEIGHTS_0': put(w4[vi].astype(f4), 5126, 'VEC4', 34962)}
ind = put(face, 5125, 'SCALAR', 34963); ibm = put(np.array(inv, f4).reshape(-1, 16), 5126, 'MAT4')
blob += b'\0' * (-len(blob) % 4); views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(jpg)}); blob += jpg + b'\0' * (-len(jpg) % 4)
nodes.append({'name': f'{who}_Body', 'mesh': 0, 'skin': 0}); nodes[root]['children'].append(len(nodes) - 1)
g = {'asset': {'version': '2.0'}, 'scene': 0, 'scenes': [{'nodes': [root]}], 'nodes': nodes, 'meshes': [{'name': who, 'primitives': [{'attributes': att, 'indices': ind, 'material': 0}]}],
     'materials': [{'name': who, 'pbrMetallicRoughness': {'baseColorTexture': {'index': 0}, 'metallicFactor': 0, 'roughnessFactor': 1}}], 'textures': [{'source': 0}], 'images': [{'mimeType': 'image/jpeg', 'bufferView': len(views) - 1}],
     'skins': [{'joints': [new[nm] for nm in joints], 'inverseBindMatrices': ibm, 'skeleton': new['root']}], 'buffers': [{'byteLength': len(blob)}], 'bufferViews': views, 'accessors': acc}
j = json.dumps(g, separators=(',', ':')).encode(); j += b' ' * (-len(j) % 4)
open(dst, 'wb').write(struct.pack('<III', 0x46546C67, 2, 28 + len(j) + len(blob)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(blob), 0x004E4942) + blob)
print(who, 'points', len(vi), 'faces', len(face) // 3, 'hips at', round(float(spot['hips'][1]), 2))
