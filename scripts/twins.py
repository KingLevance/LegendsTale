"""How his clothes are cut for her, and hers for him: makes assets/models/twins.glb, which src/world/twin.ts reads.

    python3 scripts/twins.py <the sample man>.glb <the sample woman>.glb [out.glb]

The two are the VRoid Studio sample models our bodies were made from (CC0: see assets/models/CREDITS.md). They share one layout
for their skin, so each place on his body is a place on hers. From those pairs comes a grid of places, out past any skirt or horn,
with how far each of them moves. It wants numpy and scipy."""
import json, struct, sys
import numpy as np
from scipy.spatial import ConvexHull, cKDTree

AS_MADE = {  # Shorter in the leg, and a bigger head and hands: by how much, and where each begins (as the bodies themselves were).
    False: dict(leg=.90, head=1.16, hand=1.1, hip=.964, ankle=.121, neck=(1.462, 1.56, 1.50), wrist=(.615, 1.394, .026)),
    True: dict(leg=.91, head=1.15, hand=1.06, hip=.870, ankle=.103, neck=(1.322, 1.405, 1.355), wrist=(.541, 1.262, .014)),
}


def ease(x, a, b):
    q = np.clip((x - a) / (b - a), 0, 1)
    return q * q * (3 - 2 * q)


def built(X, her):
    m = AS_MADE[her]
    x, y, z = np.array(X, float).T
    low = np.where(y < m['ankle'], y, np.where(y < m['hip'], m['ankle'] + (y - m['ankle']) * m['leg'], y - (m['hip'] - m['ankle']) * (1 - m['leg'])))
    h = 1 + (m['head'] - 1) * ease(y, *m['neck'][:2]) * (np.abs(x) < .2)
    wx, wy, wz = m['wrist']
    k = 1 + (m['hand'] - 1) * ease(np.abs(x), wx - .015, wx + .03) * (y > wy - .094)
    up = low + np.where(y > m['neck'][0], (y - m['neck'][2]) * (h - 1), 0)
    on = k > 1
    return np.stack([x * h + np.where(on, np.sign(x) * (np.abs(x) - wx) * (k - 1), 0), up + np.where(on, (y - wy) * (k - 1), 0), z * h + np.where(on, (z - wz) * (k - 1), 0)], -1)


def skin(path, her, part):
    """One sort of skin there is on a body: where its corners are, where they are in the picture, and its faces."""
    b = open(path, 'rb').read()
    n = struct.unpack('<I', b[12:16])[0]
    j, B = json.loads(b[20:20 + n]), b[28 + n:]
    N = j['nodes']
    above = {c: i for i, x in enumerate(N) for c in x.get('children', [])}
    at = lambda i: np.array(N[i].get('translation', [0, 0, 0])) + (at(above[i]) if i in above else 0)

    def read(i):
        a = j['accessors'][i]
        v = j['bufferViews'][a['bufferView']]
        c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4}[a['type']]
        return np.frombuffer(B, {5126: '<f4', 5125: '<u4', 5123: '<u2', 5121: 'u1'}[a['componentType']], a['count'] * c, v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)

    P, U, T, n = [], [], [], 0
    for k, node in enumerate(N):
        for p in j['meshes'][node['mesh']]['primitives'] if 'mesh' in node else []:
            if part not in j['materials'][p['material']]['name']:
                continue
            used, face = np.unique(read(p['indices']), return_inverse=True)
            P.append(built((read(p['attributes']['POSITION'])[used] + at(k)) * [-1, 1, -1], her))
            U.append(read(p['attributes']['TEXCOORD_0'])[used].astype(float))
            T.append(face.reshape(-1, 3) + n)
            n += len(used)
    size = 1.4510 if her else 2.512 / built([[0, 1.772, 0]], False)[0, 1]
    return np.concatenate(P) * size, np.concatenate(U), np.concatenate(T)


def across(his, hers):
    """Where each of his corners is on her: the same place in the picture (and of those there are, the one that's likeliest)."""
    Pa, Ua, _ = his
    Pb, Ub, Tb = hers
    tri = Ub[Tb]
    guess = Pa * [.9, .915, .95]
    _, near = cKDTree(tri.mean(1)).query(Ua, k=40)
    e1, e2 = tri[:, 1] - tri[:, 0], tri[:, 2] - tri[:, 0]
    det = e1[:, 0] * e2[:, 1] - e1[:, 1] * e2[:, 0]
    det = np.where(abs(det) < 1e-12, 1e-12, det)
    to, best = np.zeros_like(Pa), np.full(len(Pa), 9.)
    for k in range(40):
        t = near[:, k]
        q = Ua - tri[t, 0]
        u, v = (q[:, 0] * e2[t, 1] - q[:, 1] * e2[t, 0]) / det[t], (e1[t, 0] * q[:, 1] - e1[t, 1] * q[:, 0]) / det[t]
        w = np.stack([1 - u - v, u, v], 1)
        out = np.maximum(-w.min(1), 0)
        w = np.clip(w, 0, 1)
        w /= w.sum(1, keepdims=True)
        p = (Pb[Tb[t]] * w[..., None]).sum(1)
        s = np.linalg.norm(p - guess, axis=1) + np.minimum(out, 3) * .05 + k * 1e-5
        on = s < best
        best[on], to[on] = s[on], p[on]
    return Pa[best < .12], to[best < .12]


def face(his, hers):
    """And of his face, on hers. (The two are painted each in its own way, so a place in the picture won't do: the one's let out to the size of the other, and laid on it.)"""
    P, (Q, _, T) = his[0], hers
    on = P - P.min(0)
    on = Q.min(0) + on * (Q.max(0) - Q.min(0)) / (P.max(0) - P.min(0))
    w = np.array([(a, b, 6 - a - b) for a in range(7) for b in range(7 - a)]) / 6
    every = np.einsum('wc,tcx->wtx', w, Q[T]).reshape(-1, 3)
    return P, every[cKDTree(every).query(on)[1]]


def draped(B):
    """Her front as cloth lies over it, and not as skin does: straight across from one side to the other."""
    H, trunk = B.copy(), np.abs(B[:, 0]) < .2
    for y in np.arange(1.36, 1.72, .008):
        q = B[trunk & (abs(B[:, 1] - y) < .016) & (B[:, 2] > -.05)][:, [0, 2]]
        if len(q) < 8:
            continue
        h, xs, z = q[ConvexHull(q).vertices], np.linspace(-.2, .2, 81), np.full(81, -9.)
        for i in range(len(h)):
            for k in range(i):
                a, b = sorted([h[i], h[k]], key=lambda p: p[0])
                if b[0] - a[0] > 1e-6:
                    on = (xs >= a[0]) & (xs <= b[0])
                    z[on] = np.maximum(z[on], a[1] + (b[1] - a[1]) * (xs[on] - a[0]) / (b[0] - a[0]))
        me = trunk & (abs(B[:, 1] - y) <= .0041) & (B[:, 2] > .03)
        H[me, 2] = np.maximum(H[me, 2], np.interp(B[me, 0], xs, z))
    return H


def softened(P, Q, wide=.055):
    """A waist taken in all at once puts a shirt through the belt on it: round the trunk, the change is spread up and down a little."""
    D = Q - P
    out = D.copy()
    arm = P[np.abs(P[:, 0]) > .5][:, 1].mean()
    on = ease(P[:, 1], arm - .78, arm - .66) * (1 - ease(P[:, 1], arm - .12, arm - .02)) * (1 - ease(np.abs(P[:, 0]), .2, .27))
    i = np.flatnonzero(on > 0)
    for k, near in zip(i, cKDTree(P).query_ball_point(P[i], 3 * wide)):
        near = [n for n in near if abs(P[n, 0]) < .27]
        w = np.exp(-((P[near] - P[k]) ** 2).sum(1) / (2 * wide ** 2))
        out[k] = D[k] * (1 - on[k]) + (D[near] * w[:, None]).sum(0) / w.sum() * on[k]
    return P + out


def steps(*p):
    return np.array([x for a, b, n in p for x in np.linspace(a, b, n, endpoint=False)] + [p[-1][1]])


# (Close together where there's a body, and not where there's only the end of a cape.)
XS = steps((0, .24, 8), (.24, 1.28, 13))
YS = steps((0, .24, 5), (.24, 1.2, 10), (1.2, 2.04, 22), (2.04, 2.6, 10), (2.6, 3., 2))
ZS = steps((-.65, -.25, 4), (-.25, .33, 15), (.33, .7, 4))
SHAPE = (len(XS), len(YS), len(ZS))
GRID = np.stack(np.meshgrid(XS, YS, ZS, indexing='ij'), -1).reshape(-1, 3)


def moved(P, Q):
    """How far each place goes: as the nearest of the body does, and the further off it is the more of it has a say."""
    arm = P[abs(P[:, 0]) > .5][:, 1].mean()
    out, tree = np.zeros_like(GRID), cKDTree(P)
    for s in range(0, len(GRID), 2000):
        x = GRID[s:s + 2000]
        d, i = tree.query(x, k=500)
        d = d + 3 * np.clip((np.abs(P[i][..., 0]) - .27) / .12, 0, 1) * np.clip((np.abs(x[:, 1] - arm)[:, None] - .1) / .14, 0, 1)
        near = d.min(1, keepdims=True)
        w = 1 / (d * d + (.012 + .45 * near) ** 2) ** 2.5 * np.clip(1 - (d / (near + np.maximum(.06, 1.6 * near) + .02)) ** 2, 0, 1) ** 2 + 1e-12
        out[s:s + 2000] = ((Q - P)[i] * w[..., None]).sum(1) / w.sum(1)[:, None]
    out[GRID[:, 0] == 0, 0] = 0
    out[GRID[:, 1] == 0, 1] = 0
    return out.reshape(*SHAPE, 3)


def evened(G, fast):
    """Away from the body, the change goes over from one part of it to the next as evenly as it can."""
    G, ws = G.copy(), []
    for ax, v in enumerate((XS, YS, ZS)):
        h = np.diff(v)
        lo, hi = np.concatenate([[1e9], h]), np.concatenate([h, [1e9]])
        m = (np.minimum(lo, 1e3) + np.minimum(hi, 1e3)) / 2
        m = np.where(m > 100, np.minimum(lo, hi), m)
        sh = [1] * 4
        sh[ax] = -1
        ws.append(((1 / (lo * m)).reshape(sh), (1 / (hi * m)).reshape(sh)))
    of = sum(a + b for a, b in ws)
    for _ in range(3000):
        n = sum(np.roll(G, 1, ax) * lo + np.roll(G, -1, ax) * hi for ax, (lo, hi) in enumerate(ws)) / of
        n[0, ..., 0] = 0
        n[:, 0, :, 1] = 0
        G = np.where(fast[..., None], G, n)
    return G


def change(P, Q):
    V = moved(P, Q)
    beside = lambda S: cKDTree(S).query(GRID)[0].reshape(SHAPE) < .075
    every = evened(V, beside(P))
    # (An arm held out has no say in a skirt, or in the brim of a hat.)
    trunk = evened(V, beside(P[np.abs(P[:, 0]) <= .3]) & (GRID[:, 0].reshape(SHAPE) < .3))
    arm = P[np.abs(P[:, 0]) > .5][:, 1].mean()
    t = ease(np.abs(YS - arm), .12, .28)[None, :, None, None]
    return every * (1 - t) + trunk * t


def main(man, woman, out='assets/models/twins.glb'):
    A, B = (np.concatenate(x) for x in zip(*(way(skin(man, False, s), skin(woman, True, s)) for s, way in (('Body_00', across), ('Face_00_SKIN', face)))))
    _, u = np.unique(A.round(4), axis=0, return_index=True)
    A, B = (np.concatenate([x[u], x[u] * [-1, 1, 1]]) for x in (A, B))  # (both sides of them alike)
    B = draped(B)
    far = .25
    data, views, lists, meshes, nodes = b'', [], [], [], []
    line = lambda v: [round(float(x), 4) for x in v]
    for i, (name, P, Q) in enumerate((('hers', A, B), ('his', B, A))):
        q = np.clip(np.round(change(P, softened(P, Q)) / far * 32767), -32767, 32767).astype('<i2').tobytes()
        views.append(dict(buffer=0, byteOffset=len(data), byteLength=len(q)))
        lists.append(dict(bufferView=i, componentType=5122, normalized=True, count=len(q) // 2, type='SCALAR'))
        data += q + b'\0' * (-len(q) % 4)
        meshes.append(dict(name=name, primitives=[dict(attributes={'_MOVE': i}, mode=0)]))
        nodes.append(dict(name=name, mesh=i, extras=dict(x=line(XS), y=line(YS), z=line(ZS), by=far)))
    j = json.dumps(dict(asset=dict(version='2.0'), scene=0, scenes=[dict(nodes=[0, 1])], nodes=nodes, meshes=meshes, accessors=lists, bufferViews=views, buffers=[dict(byteLength=len(data))]), separators=(',', ':')).encode()
    j += b' ' * (-len(j) % 4)
    open(out, 'wb').write(b'glTF' + struct.pack('<II', 2, 28 + len(j) + len(data)) + struct.pack('<II', len(j), 0x4E4F534A) + j + struct.pack('<II', len(data), 0x004E4942) + data)


if __name__ == '__main__':
    main(*sys.argv[1:])
