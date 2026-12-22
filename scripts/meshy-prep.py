"""Clean a Meshy model for LegendsTale: drop stray objects, (optionally) decimate, texture to 1024 JPEG, export GLB.
   For a serpent, also map every vertex onto its spine (see `spine` below), stored as attributes _spine (s, up, side)
   and _along (along the spine), so the game can bend it along any path.
   blender -b -P prep.py -- in.glb out.glb [--tris N] [--spine]"""
import bpy, sys, math
import numpy as np
from mathutils import Vector
from mathutils.kdtree import KDTree

argv = sys.argv[sys.argv.index('--') + 1:]
src, dst = argv[0], argv[1]
tris = int(argv[argv.index('--tris') + 1]) if '--tris' in argv else 0
want_spine = '--spine' in argv

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
# Meshy's rig comes with a stray sphere; the model is the biggest mesh.
meshes.sort(key=lambda o: len(o.data.polygons), reverse=True)
for o in meshes[1:]:
    bpy.data.objects.remove(o, do_unlink=True)
me = meshes[0]

if tris and len(me.data.polygons) > tris:
    m = me.modifiers.new('dec', 'DECIMATE')
    m.ratio = tris / len(me.data.polygons)
    bpy.context.view_layer.objects.active = me
    bpy.ops.object.modifier_apply(modifier='dec')

for im in bpy.data.images:
    if im.size[0] > 1024:
        im.scale(1024, 1024)

def spine(obj):
    mesh = obj.data
    mw = obj.matrix_world
    P = np.array([tuple(mw @ v.co) for v in mesh.vertices])
    n = len(P)
    # Weld by position (Meshy splits vertices at seams), then a graph over the welded points.
    key = {}
    weld = np.zeros(n, dtype=np.int64)
    for i, p in enumerate(P):
        k = (round(p[0], 4), round(p[1], 4), round(p[2], 4))
        weld[i] = key.setdefault(k, len(key))
    W = len(key)
    WP = np.zeros((W, 3))
    WP[weld] = P
    adj = [set() for _ in range(W)]
    for e in mesh.edges:
        a, b = weld[e.vertices[0]], weld[e.vertices[1]]
        if a != b:
            adj[a].add(b); adj[b].add(a)
    import heapq
    def dijkstra(s):
        d = np.full(W, np.inf); d[s] = 0; h = [(0.0, s)]
        while h:
            dd, u = heapq.heappop(h)
            if dd > d[u]: continue
            for v in adj[u]:
                nd = dd + np.linalg.norm(WP[u] - WP[v])
                if nd < d[v]:
                    d[v] = nd; heapq.heappush(h, (nd, v))
        return d
    # The biggest connected piece is the body: its two far ends are the tail tip and the head.
    d0 = dijkstra(0)
    if np.isfinite(d0).sum() < W * 0.5:
        # vertex 0 was on a small piece: start from one on the biggest
        best = None
        seen = np.zeros(W, bool)
        for s in range(W):
            if seen[s]: continue
            ds = dijkstra(s); comp = np.isfinite(ds); seen |= comp
            if best is None or comp.sum() > best[1]: best = (s, comp.sum())
        d0 = dijkstra(best[0])
    fin = np.isfinite(d0)
    A = int(np.argmax(np.where(fin, d0, -1)))
    dA = dijkstra(A)
    B = int(np.argmax(np.where(np.isfinite(dA), dA, -1)))
    L = dA[B]
    # Which end is the head: the bulkier one.
    def bulk(d):
        sel = np.isfinite(d) & (d < 0.12 * L)
        return np.ptp(WP[sel], axis=0).prod()
    dB = dijkstra(B)
    d = dA if bulk(dB) > bulk(dA) else dB  # distance from the tail tip
    if d is dB: A, B = B, A
    # Pieces off the body take the distance of the nearest point on it.
    tree = KDTree(int(np.isfinite(d).sum()))
    idx = np.where(np.isfinite(d))[0]
    for j, i in enumerate(idx): tree.insert(Vector(WP[i]), j)
    tree.balance()
    for i in np.where(~np.isfinite(d))[0]:
        _, j, _ = tree.find(Vector(WP[i])); d[i] = d[idx[j]]
    L = d.max()
    # Thin things off the head (whiskers, horn tips) run the far end of that out past the head: end the spine where
    # the body ends, where the count of points along it falls away, and let them ride on the head.
    hist, _ = np.histogram(d, bins=200, range=(0, L))
    med = np.median(hist[hist > 0])
    last = max(i for i in range(200) if hist[i] > 0.3 * med)
    L = (last + 1) / 200 * L
    dfull = d.copy()
    d = np.minimum(d, L)
    NB = 64
    t = d / L * (NB - 1)
    bins = np.clip(np.round(t).astype(int), 0, NB - 1)
    C = np.array([WP[bins == b].mean(axis=0) if (bins == b).any() else np.zeros(3) for b in range(NB)])
    for b in range(NB):
        if not (bins == b).any(): C[b] = C[b - 1]
    for _ in range(3):  # smooth the centre line
        C[1:-1] = (C[:-2] + C[1:-1] * 2 + C[2:]) / 4
    T = np.gradient(C, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True)
    # The body coils in one plane: its normal is the side; up is the other way across.
    cc = C - C.mean(axis=0)
    _, _, vt = np.linalg.svd(cc)
    side = vt[2]
    N = np.cross(side, T); N /= np.linalg.norm(N, axis=1, keepdims=True)
    sign = 1.0 if N[-4] @ np.array([0, 0, 1.0]) > 0 else -1.0  # the head is the right way up
    N *= sign; side = side * sign  # keep (T, N, side) right-handed as T x N = side
    # Each point: where along the spine, and how far up, aside and along from it.
    tw = d / L * (NB - 1)
    i0 = np.clip(np.floor(tw).astype(int), 0, NB - 2); f = (tw - i0)[:, None]
    c = C[i0] * (1 - f) + C[i0 + 1] * f
    tt = T[i0] * (1 - f) + T[i0 + 1] * f
    nn = N[i0] * (1 - f) + N[i0 + 1] * f
    o = WP - c
    up = (o * nn).sum(1); aside = o @ side; along = (o * tt).sum(1)
    if '--project' in argv:
        # Legs, spines and fins run off the body, so their distance along the surface is not where they stand on it: put
        # every point at the nearest place on the centre line instead (near enough its own distance not to jump to the
        # next coil), so it is carried square to the body there and never sheared along it.
        HB = float(argv[argv.index('--head') + 1]) if '--head' in argv else 0.86  # from here on it's the head
        F = 16  # finer steps along the line
        ft = np.linspace(0, NB - 1, (NB - 1) * F + 1)
        fi = np.clip(np.floor(ft).astype(int), 0, NB - 2); ff = (ft - fi)[:, None]
        FC = C[fi] * (1 - ff) + C[fi + 1] * ff
        FT = T[fi] * (1 - ff) + T[fi + 1] * ff; FT /= np.linalg.norm(FT, axis=1, keepdims=True)
        FN = np.cross(side, FT); FN /= np.linalg.norm(FN, axis=1, keepdims=True); FN *= np.sign((FN * (N[fi] * (1 - ff) + N[fi + 1] * ff)).sum(1))[:, None]
        # (Real lengths along the line, not steps of the surface distance.)
        seg = np.linalg.norm(np.diff(FC, axis=0), axis=1); cum = np.concatenate([[0], np.cumsum(seg)]); LC = cum[-1]
        fs = cum / LC
        gs = d / L  # where its surface distance puts it (0..1), roughly
        gf = ft / (NB - 1)
        s_new = np.zeros(W); fr = np.zeros(W, dtype=int)
        win = 0.13
        for i in range(W):
            D2 = ((FC - WP[i]) ** 2).sum(1)
            D2 = np.where(np.abs(gf - gs[i]) < win, D2, np.inf)
            fr[i] = int(np.argmin(D2))
        for q in np.arange(0.76, 0.99, 0.02):
            h = int(np.searchsorted(fs, q)); fa = WP[(gs > 0.97)].mean(axis=0) - FC[h]
            print('SCAN %.2f %.2f' % (q, float(fa @ FT[h] / np.linalg.norm(fa))))
        hb = int(np.searchsorted(fs, HB))
        # Neighbours that landed far apart (between coils) would stretch a face: ease them together.
        for _ in range(6):
            nxt = fr.astype(float).copy()
            for i in range(W):
                if adj[i]:
                    m = np.median([fr[j] for j in adj[i]])
                    if abs(m - fr[i]) > F * 1.5: nxt[i] = m
            fr = np.round(nxt).astype(int)
        # The head is one hard piece: all of it rides on the line where the neck ends, whichever way that points.
        fr = np.minimum(fr, hb)
        o = WP - FC[fr]
        # (The way the skull itself looks, so it's carried straight on from the neck.)
        far = WP[(gs > 0.97)].mean(axis=0) - FC[hb]
        print('HEAD dir . neck', float(far @ FT[hb] / np.linalg.norm(far)))
        up = (o * FN[fr]).sum(1); aside = o @ side; along = (o * FT[fr]).sum(1)
        nrm_rot = None
        if '--skull' in argv:
            # The skull was sculpted looking off to one side: turn it to look straight on from the neck (bending over
            # the first of it, so the neck isn't creased), and give it back the breadth it lacks.
            widen = float(argv[argv.index('--skull') + 1])
            r0 = float(np.median(np.hypot(up[(fs[fr] > .3) & (fs[fr] < .6)], aside[(fs[fr] > .3) & (fs[fr] < .6)])))
            hd = fr == hb
            HA_ = np.stack([along, up, aside], 1)
            hax_ = np.array([1.0, 0, 0])
            for _ in range(4):  # the line through the middle of it, slice by slice along itself
                hq_ = HA_ @ hax_; hqs_ = np.linspace(0.6 * r0, np.percentile(hq_[hd], 97), 9)
                HM_ = np.array([np.median(HA_[hd & (hq_ >= ha_) & (hq_ < hb_)], axis=0) for ha_, hb_ in zip(hqs_[:-1], hqs_[1:]) if (hd & (hq_ >= ha_) & (hq_ < hb_)).sum() > 6])
                _, _, HV_ = np.linalg.svd(HM_ - HM_.mean(0)); hax_ = HV_[0] * np.sign(HV_[0][0])
            print('SKULL looks', hax_)
            pitch = np.radians(-8)  # (its nose ha_ little down)
            e0 = hax_; e1 = np.array([0, 1.0, 0]) - e0 * e0[1]; e1 /= np.linalg.norm(e1); e2 = np.cross(e0, e1)
            e0, e1 = e0 * np.cos(pitch) - e1 * np.sin(pitch), e1 * np.cos(pitch) + e0 * np.sin(pitch)
            HR_ = np.stack([e0, e1, e2])  # turns the skull's way into the neck's
            from mathutils import Matrix, Quaternion
            HQ_ = Matrix(HR_.tolist()).to_quaternion()
            mid_ = HM_.mean(0) - hax_ * (HM_.mean(0) @ hax_)  # how far its own middle line passes from the neck's
            hk_ = np.clip((HA_ @ hax_) / (1.6 * r0), 0, 1); hk_ = hk_ * hk_ * (3 - 2 * hk_)
            nrm_rot = [None] * W
            for hi_ in np.where(hd & (hk_ > 0))[0]:
                HRk_ = np.array(Quaternion((1, 0, 0, 0)).slerp(HQ_, float(hk_[hi_])).to_matrix())
                hv_ = HRk_ @ (HA_[hi_] - mid_ * hk_[hi_])
                hv_[2] *= 1 + (widen - 1) * hk_[hi_]
                along[hi_], up[hi_], aside[hi_] = hv_
                nrm_rot[hi_] = HRk_
            hq_ = hd & (along > 1.5 * r0) & (np.abs(up) < 1.5 * r0)
            print('SKULL breadth', np.percentile(aside[hq_], [5, 95]) / r0, 'height', np.percentile(up[hq_], [5, 95]) / r0, 'long', along[hd].max() / r0)
        nn = FN[fr]; tt = FT[fr]
        # (Along it 0..1 from the tail to where the head begins.)
        LC = fs[hb] * LC; d = fs[fr] / fs[hb] * LC; L = LC
        print('LEN', LC, 'head from', HB, 'reach past', float(along[fr == hb].max()))
    # Body thickness, for scale: the median distance off the line in the middle of the body.
    mid = (d > 0.3 * L) & (d < 0.7 * L)
    rad = float(np.median(np.hypot(up[mid], aside[mid])))
    sv = (d / L)[weld]
    attr = mesh.attributes.new('_spine', 'FLOAT_VECTOR', 'POINT')
    attr.data.foreach_set('vector', np.stack([sv, up[weld] / rad, aside[weld] / rad], 1).ravel())
    attr2 = mesh.attributes.new('_along', 'FLOAT', 'POINT')
    attr2.data.foreach_set('value', (along[weld] / rad))
    # Normals the same way (so the light still falls right on it once it's bent).
    Nr = np.array([tuple((mw.to_3x3() @ v.normal).normalized()) for v in mesh.vertices])
    nn2 = nn[weld]; tt2 = tt[weld]
    attr3 = mesh.attributes.new('_nrm', 'FLOAT_VECTOR', 'POINT')
    NN = np.stack([(Nr * nn2).sum(1), Nr @ side, (Nr * tt2).sum(1)], 1)
    if '--project' in argv and nrm_rot:
        for vi, wi in enumerate(weld):
            if nrm_rot[wi] is not None:
                a_, u_, s_ = nrm_rot[wi] @ np.array([NN[vi, 2], NN[vi, 0], NN[vi, 1]])
                NN[vi] = (u_, s_, a_)
    attr3.data.foreach_set('vector', NN.ravel())
    print('SPINE length', L, 'radius', rad, 'L/rad', L / rad, 'head', WP[B], 'tail', WP[A])

bow = argv[argv.index('--bow') + 1] if '--bow' in argv else None
if bow and arm:
    # The bow: all of it on the hand that holds it (the rig smeared it over the arm and body, so it bent as they moved).
    side, cut, hand = bow.split(',')  # e.g. "-x,-0.45,RightHand"
    cut = float(cut)
    mw = me.matrix_world
    vg = me.vertex_groups.get(hand) or me.vertex_groups.new(name=hand)
    # (Only its dark wood and metal, not the robe's purple hem that flows out on that side too.)
    img = next(iter(bpy.data.images))
    w, h = img.size
    px = np.array(img.pixels[:]).reshape(h, w, 4)
    uv = me.data.uv_layers.active.data
    sat = np.zeros(len(me.data.vertices)); cnt = np.zeros(len(me.data.vertices))
    for loop in me.data.loops:
        u, v = uv[loop.index].uv
        r, g, b, _ = px[min(h - 1, max(0, int(v * h))), min(w - 1, max(0, int(u * w)))]
        sat[loop.vertex_index] += max(r, g, b) - min(r, g, b); cnt[loop.vertex_index] += 1
    sat /= np.maximum(cnt, 1)
    xs = np.array([(mw @ v.co).x for v in me.data.vertices])
    zs = np.array([(mw @ v.co).z for v in me.data.vertices])
    ys = np.array([(mw @ v.co).y for v in me.data.vertices])
    side_sel = xs < cut if side == '-x' else xs > cut
    print('SAT on that side', len(np.where(side_sel)[0]), [int((sat[side_sel] < q).sum()) for q in (0.08, 0.12, 0.16, 0.2, 0.25, 0.3, 0.4)])
    picked = [v.index for v in me.data.vertices if ((mw @ v.co).x < cut if side == '-x' else (mw @ v.co).x > cut) and sat[v.index] < 0.3]
    # ...by whole UV islands (the bow is painted as its own patches): those lying mostly out past the cut.
    import bmesh as _bm
    B = _bm.new(); B.from_mesh(me.data); B.faces.ensure_lookup_table()
    uvl = B.loops.layers.uv.active
    fid = [-1] * len(B.faces); isl = []
    for f0 in B.faces:
        if fid[f0.index] >= 0: continue
        fid[f0.index] = len(isl); st = [f0]; fs = []
        while st:
            f = st.pop(); fs.append(f)
            for l in f.loops:
                o = l.link_loop_radial_next
                if o is l: continue
                g = o.face
                if fid[g.index] >= 0: continue
                # the same edge, matching UVs at both ends: no seam
                if (l[uvl].uv - o.link_loop_next[uvl].uv).length < 1e-5 and (l.link_loop_next[uvl].uv - o[uvl].uv).length < 1e-5:
                    fid[g.index] = len(isl); st.append(g)
        isl.append(sorted({v.index for f in fs for v in f.verts}))
    hz = (arm.matrix_world @ arm.data.bones[hand].head_local).z
    pick = set()
    for vs in isl:
        a = np.array(vs)
        f4 = (xs[a] < cut).mean(); f3 = (xs[a] < cut + 0.1).mean(); d = sat[a].mean()
        if False:
            print('ISL n%d fx<cut %.2f fx<cut+.1 %.2f sat %.2f z[%.2f,%.2f] x[%.2f,%.2f]' % (len(a), f4, f3, d, zs[a].min(), zs[a].max(), xs[a].min(), xs[a].max()))
        near_hand = zs[a].max() > hz - 0.12 and zs[a].min() < hz + 0.12
        if d < 0.16 and (f4 >= 0.6 if near_hand else f3 >= 0.5): pick.update(vs)
    # ...and, patch or no, every dark face out past the cut or in front of the body there (its string, tips and inner
    # edge: the bow stands out in front, the body behind y -0.25 and the forearm by the hand).
    for f in me.data.polygons:
        vs = list(f.vertices)
        cx, cy = xs[vs].mean(), ys[vs].mean()
        if sat[vs].mean() < 0.2 and (cx < cut or (cx < -0.25 and cy < -0.26)):
            pick.update(vs)
    picked = sorted(pick)
    # Cut it out as its own piece, carried rigidly by the hand: skinned, any of it the rig gave to the arm or body
    # stretched as they moved.
    import bmesh
    bpy.context.view_layer.objects.active = me
    for o in bpy.context.selected_objects: o.select_set(False)
    me.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_mode(type='VERT')
    bm = bmesh.from_edit_mesh(me.data)
    bm.verts.ensure_lookup_table()
    pick = set(picked)
    for f in bm.faces: f.select = False
    for e in bm.edges: e.select = False
    for v in bm.verts: v.select = v.index in pick
    bm.select_flush(True)
    bmesh.update_edit_mesh(me.data)
    bpy.ops.mesh.separate(type='SELECTED')
    bpy.ops.object.mode_set(mode='OBJECT')
    bowobj = next(o for o in bpy.context.selected_objects if o.name != me.name)
    bowobj.name = 'Bow'
    for m in list(bowobj.modifiers): bowobj.modifiers.remove(m)
    bowobj.vertex_groups.clear()
    mwb = bowobj.matrix_world.copy()
    bowobj.parent = arm
    bowobj.parent_type = 'BONE'
    bowobj.parent_bone = hand
    bowobj.matrix_world = mwb
    print('BOW verts', len(picked))

if want_spine:
    spine(me)

bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_image_format='JPEG', export_jpeg_quality=82,
                          export_attributes=True, export_skins=True, export_animations=False, export_yup=True)
print('EXPORTED', dst)
