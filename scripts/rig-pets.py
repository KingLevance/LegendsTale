"""A skeleton for each of the magical pets, for the game to move (src/world/petbones.ts): the same bones, by the same names,
for all that go on four legs; and for the owls, and the fairies. (The rays have none: they're all wing, and go in the shader.)
   In: a model as scripts/prep-pets.py leaves it. The weights are worked out (bone heat) on a closed, even copy of it.
     blender -b -P scripts/rig-pets.py -- in.glb out.glb"""
import bpy, sys, math, os
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

src, dst = sys.argv[sys.argv.index('--') + 1:][:2]
name = os.path.basename(src).split('.')[0]; kind, age = name.split('_')[:2]; name = f'{kind}_{age}'

# Every place is the game's, on a model one unit tall: (z, the way it faces; y, up), or (x, y, z). For the four-legged: hips,
# spine, chest, neck, head, nose; the tail's joints; a front leg's and a hind leg's, down to the toe (each foot's own place is
# found, and its leg goes with it); an ear, if it has any to speak of; and what's hard, and goes with one bone.
Q = {
    'emberbear_baby': dict(back=[(-.42, .5), (-.15, .5), (.12, .5), (.2, .58), (.28, .6), (.62, .5)], tail=[(-.58, .6), (-.68, .58)], fore=[(.15, .36), (.13, .2), (.17, .08), (.28, .03)], hind=[(-.45, .34), (-.42, .2), (-.45, .09), (-.3, .03)], hard=[('spine', lambda x, y, z: (y > .66) & (z < .11))]),
    'emberbear_teen': dict(back=[(-.38, .66), (-.15, .64), (.15, .64), (.3, .7), (.42, .78), (.66, .74)], tail=[(-.5, .6), (-.68, .6)], fore=[(.15, .55), (.12, .3), (.25, .1), (.38, .04)], hind=[(-.42, .5), (-.36, .3), (-.44, .12), (-.28, .04)], hard=[('spine', lambda x, y, z: (y > .76) & (z < .2) & (z > -.13))]),
    'emberbear_adult': dict(back=[(-.32, .56), (-.1, .56), (.15, .56), (.3, .6), (.4, .62), (.65, .56)], tail=[(-.47, .5), (-.66, .52)], fore=[(.2, .42), (.15, .24), (.27, .1), (.38, .04)], hind=[(-.32, .4), (-.28, .24), (-.36, .1), (-.24, .04)], hard=[('spine', lambda x, y, z: (y > .66) & (z < .34))]),
    'rimehare_baby': dict(back=[(-.25, .38), (-.08, .42), (.12, .42), (.2, .48), (.22, .54), (.44, .55)], tail=[(-.33, .48), (-.42, .56)], fore=[(.2, .28), (.12, .18), (.16, .08), (.22, .03)], hind=[(-.22, .3), (-.15, .23), (-.33, .17), (-.23, .03)], ear=[(.06, .72, .22), (.17, .97, .1)]),
    'rimehare_teen': dict(back=[(-.25, .48), (-.1, .5), (.1, .46), (.22, .48), (.27, .53), (.45, .47)], tail=[(-.36, .52), (-.43, .57)], fore=[(.15, .35), (.07, .26), (.18, .1), (.27, .03)], hind=[(-.22, .42), (-.08, .25), (-.37, .2), (-.12, .04)], ear=[(.04, .62, .31), (.15, .97, .32)]),
    'rimehare_adult': dict(back=[(-.22, .5), (-.07, .5), (.1, .47), (.22, .5), (.28, .54), (.46, .48)], tail=[(-.34, .5), (-.46, .54)], fore=[(.15, .36), (.08, .25), (.2, .1), (.28, .03)], hind=[(-.2, .43), (-.1, .23), (-.37, .2), (-.12, .04)], ear=[(.04, .62, .31), (.15, .97, .32)]),
    'slatepangolin_baby': dict(back=[(-.3, .52), (-.05, .55), (.2, .55), (.32, .55), (.4, .6), (.78, .48)], tail=[(-.42, .42, .02), (-.6, .34, .16), (-.7, .3, .28), (-.8, .26, .42)], fore=[(.2, .35), (.15, .22), (.2, .1), (.28, .03)], hind=[(-.25, .34), (-.2, .22), (-.3, .1), (-.22, .03)]),
    'slatepangolin_teen': dict(back=[(-.3, .62), (-.05, .65), (.25, .62), (.45, .6), (.58, .6), (.93, .5)], tail=[(-.5, .55, -.05), (-.66, .44, .1), (-.8, .36, .26), (-.95, .3, .45)], fore=[(.3, .45), (.25, .28), (.33, .12), (.43, .04)], hind=[(-.3, .45), (-.2, .28), (-.35, .12), (-.24, .04)]),
    'slatepangolin_adult': dict(back=[(-.1, .52), (.12, .56), (.38, .56), (.58, .54), (.7, .52), (1.03, .4)], tail=[(-.25, .42), (-.5, .33), (-.78, .26), (-1.05, .22)], fore=[(.42, .42), (.36, .25), (.45, .12), (.54, .04)], hind=[(-.1, .4), (0, .25), (-.14, .12), (-.02, .04)]),
    'umbercat_baby': dict(back=[(-.28, .5), (-.1, .52), (.1, .5), (.2, .56), (.28, .62), (.55, .6)], tail=[(-.36, .55), (-.5, .7), (-.52, .88), (-.36, .92)], fore=[(.17, .4), (.1, .28), (.16, .1), (.23, .03)], hind=[(-.27, .38), (-.2, .28), (-.4, .2), (-.3, .03)], ear=[(.12, .86, .33), (.25, .99, .34)]),
    'umbercat_teen': dict(back=[(-.27, .53), (-.1, .54), (.12, .52), (.25, .6), (.32, .72, -.06), (.5, .7, -.06)], tail=[(-.36, .56, 0), (-.5, .64, .1), (-.46, .9, .22), (-.26, .92, .24)], fore=[(.2, .42), (.15, .32), (.22, .1), (.32, .03)], hind=[(-.28, .42), (-.18, .34), (-.4, .2), (-.28, .03)], ear=[(.1, .87, .33), (.2, .98, .36)]),
    'umbercat_adult': dict(back=[(-.28, .58), (-.05, .58), (.25, .56), (.42, .66, .02), (.55, .75, .06), (.74, .76, .2)], tail=[(-.38, .56), (-.65, .55), (-.7, .85), (-.38, .88)], fore=[(.28, .44), (.22, .33), (.31, .1), (.42, .03)], hind=[(-.28, .46), (-.16, .36), (-.42, .2), (-.3, .03)]),
    'dawnfawn_baby': dict(back=[(-.2, .42), (-.07, .42), (.1, .42), (.17, .5), (.2, .6), (.42, .62)], tail=[(-.28, .48), (-.4, .55)], fore=[(.14, .35), (.1, .26), (.12, .1), (.15, .03)], hind=[(-.2, .36), (-.15, .27), (-.3, .2), (-.25, .03)], ear=[(.14, .78, .17), (.3, .96, .17)]),
    'dawnfawn_teen': dict(back=[(-.2, .5), (-.05, .5), (.12, .5), (.2, .56), (.25, .8), (.38, .77)], tail=[(-.25, .54), (-.36, .6)], fore=[(.14, .42), (.11, .34), (.13, .12), (.16, .03)], hind=[(-.2, .44), (-.15, .36), (-.29, .25), (-.26, .03)], ear=[(.07, .88, .23), (.18, .93, .2)], hard=[('head', lambda x, y, z: (y > .87) & (np.abs(x) < .1))]),
    'dawnfawn_adult': dict(back=[(-.18, .4), (-.05, .4), (.1, .4), (.15, .48), (.2, .64), (.35, .62)], tail=[(-.24, .45), (-.33, .5)], fore=[(.13, .34), (.1, .27), (.12, .12), (.16, .03)], hind=[(-.19, .36), (-.12, .29), (-.28, .18), (-.25, .03)], hard=[('head', lambda x, y, z: y > .7)]),
}
# The rest are spelt out: bone: (parent, where it turns, where it ends); one ending in _ is a pair, this being the left.
O = {
    'starowl_baby': {'hips': (None, (0, .2, .1), (0, .4, .12)), 'chest': ('hips', (0, .4, .12), (0, .6, .13)), 'head': ('chest', (0, .62, .13), (0, .95, .13)), 'tail1': ('hips', (0, .2, -.12), (0, .03, -.45)),
                     'wing1_': ('chest', (.27, .5, .1), (.38, .42, .11)), 'wing2_': ('wing1_', (.38, .42, .11), (.51, .34, .12)), 'leg_': ('hips', (.08, .15, .08), (.09, .06, .07)), 'foot_': ('leg_', (.09, .06, .07), (.1, .02, .16))},
    'starowl_teen': {'hips': (None, (0, .3, -.02), (0, .45, .04)), 'chest': ('hips', (0, .45, .04), (0, .64, .1)), 'head': ('chest', (0, .67, .1), (0, .95, .14)), 'tail1': ('hips', (0, .35, -.12), (0, .16, -.28)),
                     'wing1_': ('chest', (.15, .57, .05), (.31, .6, .05)), 'wing2_': ('wing1_', (.31, .6, .05), (.5, .15, .02)), 'leg_': ('hips', (.08, .26, -.03), (.08, .15, -.08)), 'foot_': ('leg_', (.08, .15, -.08), (.09, .02, .06))},
    'starowl_adult': {'hips': (None, (0, .3, .02), (0, .47, .07)), 'chest': ('hips', (0, .47, .07), (0, .66, .14)), 'head': ('chest', (0, .72, .17), (0, .95, .2)), 'tail1': ('hips', (0, .3, -.06), (0, .03, -.3)),
                      'wing1_': ('chest', (.17, .62, .12), (.31, .66, .12)), 'wing2_': ('wing1_', (.31, .66, .12), (.45, .15, .15)), 'leg_': ('hips', (.07, .26, .04), (.07, .16, .0)), 'foot_': ('leg_', (.07, .16, .0), (.08, .06, .12))},
    'windsprite_baby': {'hips': (None, (0, .25, .05), (0, .4, .04)), 'chest': ('hips', (0, .4, .04), (0, .53, .04)), 'head': ('chest', (0, .55, .05), (0, .95, .05)), 'arm_': ('chest', (.14, .48, .03), (.25, .43, .04)), 'fore_': ('arm_', (.25, .43, .04), (.38, .39, .04)), 'leg_': ('hips', (.08, .24, .03), (.08, .13, .03)), 'foot_': ('leg_', (.08, .13, .03), (.08, .02, .08))},
    'windsprite_teen': {'hips': (None, (0, .37, .08), (0, .5, .08)), 'chest': ('hips', (0, .5, .08), (0, .66, .07)), 'head': ('chest', (0, .7, .08), (0, .93, .09)), 'arm_': ('chest', (.1, .63, .08), (.21, .53, .08)), 'fore_': ('arm_', (.21, .53, .08), (.34, .43, .09)), 'leg_': ('hips', (.07, .34, .08), (.08, .18, .08)), 'foot_': ('leg_', (.08, .18, .08), (.09, .03, .11))},
    'windsprite_adult': {'hips': (None, (0, .44, .03), (0, .54, .03)), 'chest': ('hips', (0, .54, .03), (0, .68, .02)), 'head': ('chest', (0, .72, .03), (0, .9, .05)), 'arm_': ('chest', (.08, .66, .02), (.2, .6, .03)), 'fore_': ('arm_', (.2, .6, .03), (.36, .53, .04)), 'gown': ('hips', (0, .42, .03), (0, .05, .02))},
}

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
me = max((o for o in bpy.data.objects if o.type == 'MESH'), key=lambda o: len(o.data.polygons))
def only(o):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
only(me); bpy.ops.object.parent_clear(type='CLEAR_KEEP_TRANSFORM'); bpy.ops.object.transform_apply(location=True, rotation=True, scale=True)
for o in list(bpy.data.objects):
    if o is not me: bpy.data.objects.remove(o, do_unlink=True)
def game(o):
    P = np.array([tuple(v.co) for v in o.data.vertices]); return np.stack([P[:, 0], P[:, 2], -P[:, 1]], 1)
g2b = lambda p: Vector((p[0], -p[2], p[1]))
P = game(me)

SKEL = {}
if name in Q:
    q = Q[name]
    # Where its feet are: what's on the ground, sorted into four.
    low = P[P[:, 1] < .035]; mid = (low[:, 2].min() + low[:, 2].max()) / 2; feet = {}
    for w, front in (('fore', True), ('hind', False)):
        f = low[(low[:, 2] > mid) == front]; c = np.median(f[:, 0]); lo, hi = f[:, 0].min(), f[:, 0].max()
        for _ in range(12):
            L = np.abs(f[:, 0] - hi) < np.abs(f[:, 0] - lo); hi, lo = f[L, 0].mean(), f[~L, 0].mean()
        L = f[:, 0] > (hi + lo) / 2
        feet[w + 'L'], feet[w + 'R'] = f[L].mean(0), f[~L].mean(0)
    mean = {w: (feet[w + 'L'] + feet[w + 'R']) / 2 for w in ('fore', 'hind')}
    # The middle of it, along it: it may stand a little to one side, or a little askew.
    def cx(z):
        k = np.clip((z - mean['hind'][2]) / max(.05, mean['fore'][2] - mean['hind'][2]), -.6, 1.6); return mean['hind'][0] + (mean['fore'][0] - mean['hind'][0]) * k
    at = lambda p: (p[2] if len(p) > 2 else cx(p[0]), p[1], p[0])
    B = [at(p) for p in q['back']]
    for i, n in enumerate(('hips', 'spine', 'chest', 'neck', 'head')): SKEL[n] = (('hips', 'spine', 'chest', 'neck')[i - 1] if i else None, B[i], B[i + 1])
    T = [at(p) for p in q['tail']]
    for i in range(len(T) - 1): SKEL[f'tail{i + 1}'] = (f'tail{i}' if i else 'hips', T[i], T[i + 1])
    for w, par in (('fore', 'chest'), ('hind', 'hips')):
        J = q[w]; ankle = (J[2][0] + J[3][0]) / 2
        for s in 'LR':
            f = feet[w + s]; dz = f[2] - mean[w][2]; c = cx(f[2])
            pts = [(c + (f[0] - c) * (.8 + .2 * k), y, z + dz * k) for (z, y), k in zip(J, (0, .5, 1, 1))]
            for i, n in enumerate(('up', 'low', 'paw')): SKEL[f'{w[0]}{n}{s}'] = ([par, f'{w[0]}up{s}', f'{w[0]}low{s}'][i], pts[i], pts[i + 1])
    print('FEET', {k: [round(float(c), 2) for c in v] for k, v in feet.items()})
    if 'ear' in q:
        (x0, y0, z0), (x1, y1, z1) = q['ear']; c = B[4][0]
        for s, k in (('L', 1), ('R', -1)): SKEL['ear' + s] = ('head', (c + k * x0, y0, z0), (c + k * x1, y1, z1))
else:
    for n, (par, a, b) in O[name].items():
        if n.endswith('_'):
            for s, k in (('L', 1), ('R', -1)): SKEL[n[:-1] + s] = (par[:-1] + s if par.endswith('_') else par, (k * a[0], *a[1:]), (k * b[0], *b[1:]))
        else: SKEL[n] = (par, a, b)

arm = bpy.data.armatures.new(name); ao = bpy.data.objects.new(name + '_rig', arm); bpy.context.scene.collection.objects.link(ao)
only(ao); bpy.ops.object.mode_set(mode='EDIT')
for n, (par, a, b) in SKEL.items():
    e = arm.edit_bones.new(n); e.head = g2b(a); e.tail = g2b(b)
    if par: e.parent = arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')

# The closed copy.
big = max(P.max(0) - P.min(0))
cp = me.copy(); cp.data = me.data.copy(); bpy.context.scene.collection.objects.link(cp); only(cp)
m = cp.modifiers.new('r', 'REMESH'); m.mode = 'VOXEL'; m.voxel_size = .011 * max(1, big / 1.4); bpy.ops.object.modifier_apply(modifier='r')
m = cp.modifiers.new('d', 'DECIMATE'); m.ratio = min(1, 22000 / len(cp.data.polygons)); bpy.ops.object.modifier_apply(modifier='d')
only(cp); ao.select_set(True); bpy.context.view_layer.objects.active = ao; bpy.ops.object.parent_set(type='ARMATURE_AUTO')
names = list(SKEL); I = {n: i for i, n in enumerate(names)}
W = np.zeros((len(cp.data.vertices), len(names)))
for v in cp.data.vertices:
    for g in v.groups:
        n = cp.vertex_groups[g.group].name
        if n in I: W[v.index, I[n]] = g.weight
good = np.where(W.sum(1) > .01)[0]
print('BARE', len(W) - len(good), 'of', len(W))
t = KDTree(len(good))
for j, i in enumerate(good): t.insert(cp.data.vertices[i].co, j)
t.balance(); M = np.zeros((len(P), len(names)))
for v in me.data.vertices:
    s = 0
    for co, j, d in t.find_n(v.co, 6): k = 1 / (d + .002) ** 2; M[v.index] += W[good[j]] * k; s += k
    M[v.index] /= s
M /= M.sum(1, keepdims=True)
x, y, z = P.T
for bone, where in Q.get(name, {}).get('hard', []):
    k = where(x, y, z); M[k] = 0; M[k, I[bone]] = 1
if kind == 'windsprite':
    # Her wings go with her back, whatever they're beside.
    c = me.data.color_attributes[0]; wing = np.zeros(len(P))
    if c.domain == 'POINT': wing = np.array([d.color[1] for d in c.data])
    else:
        for l in me.data.loops: wing[l.vertex_index] = max(wing[l.vertex_index], c.data[l.index].color[1])
    k = wing > .5; M[k] = 0; M[k, I['chest']] = 1; print('WINGS', int(k.sum()))
bpy.data.objects.remove(cp, do_unlink=True)
for n in names:
    vg = me.vertex_groups.new(name=n); w = M[:, I[n]]
    for i in np.where(w > .015)[0]: vg.add([int(i)], float(w[i]), 'REPLACE')
only(me); bpy.ops.object.mode_set(mode='WEIGHT_PAINT'); bpy.ops.object.vertex_group_limit_total(group_select_mode='ALL', limit=4); bpy.ops.object.vertex_group_normalize_all(group_select_mode='ALL', lock_active=False); bpy.ops.object.mode_set(mode='OBJECT')
me.parent = ao; m = me.modifiers.new('a', 'ARMATURE'); m.object = ao
print('RIGGED', name, len(P), 'share', {n: round(float(M[:, I[n]].mean()), 3) for n in names})
bpy.ops.object.select_all(action='DESELECT')
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=86, export_animations=False, export_skins=True, export_yup=True, export_colors=True)
