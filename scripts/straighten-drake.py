"""The storm drake's model, once scripts/meshy-prep.py has made it: maps every point of it onto its spine afresh, from the
   shape it was sculpted in. The prep put the spine off to one side, let the back wander round the body, tore the legs and
   mane where one part of them rode on one place and the next on another, and had the crest under its tail.
   Here: a line is fitted down the middle of its body, slice by slice; its back is where its crest is (blue) and its belly
   isn't (white), so it's untwisted; it's laid out straight along that, its skull straight on from its neck, and let settle
   to its own lengths; and each leg, and the skull with all its mane, horns and whiskers, is given one place on the spine to
   ride on. Writes over the numbers in the file, once:  python3 scripts/straighten-drake.py in.glb out.glb"""
import heapq, io, json, struct, sys
import numpy as np
from PIL import Image

raw = bytearray(open(sys.argv[1], 'rb').read())
n = struct.unpack('<I', raw[12:16])[0]
j = json.loads(raw[20:20 + n])
start = 28 + n
if j['asset'].get('extras', {}).get('straight'):
    sys.exit('done already')


def view(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
    c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]; t = {5126: '<f4', 5123: '<u2', 5125: '<u4'}[a['componentType']]
    return np.frombuffer(raw, t, a['count'] * c, start + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)


pr = j['meshes'][0]['primitives'][0]
at = pr['attributes']
SP, AL, NR = view(at['_SPINE']), view(at['_ALONG']), view(at['_NRM'])
P0, N0, UV = view(at['POSITION']).astype(float), view(at['NORMAL']).astype(float), view(at['TEXCOORD_0']).astype(float)
I = view(pr['indices']).reshape(-1, 3).astype(int)
bv = j['bufferViews'][j['images'][0]['bufferView']]
tex = np.asarray(Image.open(io.BytesIO(bytes(raw[start + bv.get('byteOffset', 0):start + bv.get('byteOffset', 0) + bv['byteLength']]))).convert('RGB')) / 255.0

unit = lambda a: a / np.linalg.norm(a, axis=-1, keepdims=True)
smooth = lambda x: np.clip(x, 0, 1) ** 2 * (3 - 2 * np.clip(x, 0, 1))
turn = lambda a: (a + np.pi) % (2 * np.pi) - np.pi

# Welded where the seams split it; how strong its colour is at each point (the crest and mane 1, the scales a third, belly
# and horns 0); and what's joined to what.
key = {}
weld = np.array([key.setdefault(tuple(np.round(p, 4)), len(key)) for p in P0])
W = len(key)
P = np.zeros((W, 3)); P[weld] = P0
s0 = np.zeros(W); s0[weld] = SP[:, 0]
FA = weld[I]
face = np.zeros((len(I), 3))
for b in ([1 / 3] * 3, [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]):
    q = np.einsum('i,fij->fj', np.array(b), UV[I]) * tex.shape[0]
    face += tex[np.clip(q[:, 1].astype(int), 0, tex.shape[0] - 1), np.clip(q[:, 0].astype(int), 0, tex.shape[1] - 1)] / 4
tint = np.zeros((W, 3)); cnt = np.zeros(W)
for k in range(3):
    np.add.at(tint, FA[:, k], face); np.add.at(cnt, FA[:, k], 1)
tint /= np.maximum(cnt, 1)[:, None]
sat = (tint.max(1) - tint.min(1)) / np.maximum(tint.max(1), .01)
E = np.sort(np.concatenate([FA[:, [0, 1]], FA[:, [1, 2]], FA[:, [2, 0]]]), 1)
E = np.unique(E[E[:, 0] != E[:, 1]], axis=0)
adj = [[] for _ in range(W)]
for a, b in E:
    adj[a].append(b); adj[b].append(a)


def walk(src):
    """How far each point is over the skin from the nearest of `src`, and which that is."""
    d = np.full(W, np.inf); who = -np.ones(W, int); h = []
    for u in src:
        d[u] = 0; who[u] = u; h.append((0.0, int(u)))
    heapq.heapify(h)
    while h:
        dd, u = heapq.heappop(h)
        if dd > d[u]:
            continue
        for v in adj[u]:
            nd = dd + np.linalg.norm(P[u] - P[v])
            if nd < d[v]:
                d[v] = nd; who[v] = who[u]; heapq.heappush(h, (nd, v))
    return d, who


def cut(c, t, reach):
    """Where its skin crosses the plane at `c` square to `t`, and the most and least colour there."""
    d = (P - c) @ t; a, b = E[:, 0], E[:, 1]; q = d[a] * d[b] < 0; a, b = a[q], b[q]
    X = P[a] + (P[b] - P[a]) * (d[a] / (d[a] - d[b]))[:, None]
    m = np.linalg.norm(X - c, axis=1) < reach
    return X[m], np.maximum(sat[a], sat[b])[m], np.minimum(sat[a], sat[b])[m]


# ---- The line down its middle: a circle fitted to each slice of its body (not the crest), over and over.
K = 60
B = np.linspace(.02, .99, K)
C = np.array([P[(np.abs(s0 - b) < .02) & (sat < .6)].mean(0) for b in B])
R = np.full(K, .11)
for it in range(25):
    for _ in range(2 if it < 20 else 1):
        C[1:-1] = (C[:-2] + 2 * C[1:-1] + C[2:]) / 4
    L = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(C, axis=0), axis=1))]); u = np.linspace(0, L[-1], K)
    C = np.stack([np.interp(u, L, C[:, i]) for i in range(3)], 1); R = np.interp(u, L, R)
    T = unit(np.gradient(C, axis=0)); N = C.copy()
    for k in range(K):
        X, most, _ = cut(C[k], T[k], R[k] * 1.7); X = X[most < .6]
        if len(X) < 8:
            continue
        x = unit(np.cross(T[k], [0, 0, 1.])); y = np.cross(T[k], x); q = np.stack([(X - C[k]) @ x, (X - C[k]) @ y], 1)
        w = np.ones(len(q)); c0 = np.zeros(2); r = R[k]
        for _ in range(8):
            # (Each way round it counts the same, however many points it has; those off the circle, less and less.)
            h = ((np.arctan2(q[:, 1] - c0[1], q[:, 0] - c0[0]) + np.pi) / (2 * np.pi) * 16).astype(int) % 16
            ww = (w / np.bincount(h, minlength=16)[h]) ** .5
            sol = np.linalg.lstsq(np.stack([q[:, 0], q[:, 1], np.ones(len(q))], 1) * ww[:, None], (q ** 2).sum(1) * ww, rcond=None)[0]
            c0 = sol[:2] / 2; r = np.sqrt(max(1e-6, sol[2] + c0 @ c0))
            e = np.abs(np.hypot(*(q - c0).T) - r) / r; w = np.where(e < .08, 1, .08 / np.maximum(e, 1e-6)) ** 2
        c0 = np.clip(c0, -.04, .04) * .7
        N[k] = C[k] + c0[0] * x + c0[1] * y; R[k] = .5 * R[k] + .5 * np.clip(r, .02, .16)
    C = N; R = np.convolve(np.pad(R, 2, mode='edge'), [.1, .2, .4, .2, .1], mode='valid')

# ---- Its skull: which way it looks, found by its two halves matching: aside of it, and up.
aside = unit(np.array([.908, -.049, .416])); cheek = -.575
nose = int(np.argmin(np.where(s0 > .999, P @ np.array([1, .6, -.6]), 9)))
from_nose, _ = walk([nose])
ahead = P[nose] - P[from_nose < .62].mean(0); ahead = unit(ahead - aside * (ahead @ aside))
top = np.cross(aside, ahead); top *= np.sign(top[1]); aside = np.cross(ahead, top)
cheek *= np.sign(aside[0])
# (Its neck ends at the back of the skull, so far behind its nose.)
back = (C - P[nose]) @ ahead
kn = max(k for k in range(45, K) if back[k] < -.5) + 1
print('neck ends at', kn, 'of', K, 'looking', unit(np.gradient(C, axis=0))[kn].round(2), 'skull', ahead.round(2), 'off its middle', round(float(C[kn] @ aside - cheek), 3))

# ---- Fine steps along that line, a frame carried along it, and which way its back is.
F = 12
kf = np.linspace(0, kn, kn * F + 1)
soft = np.hanning(F * 2 + 1); soft /= soft.sum()
fine = lambda A: np.stack([np.convolve(np.pad(np.interp(kf, np.arange(K), A[:, i]), F, mode='reflect', reflect_type='odd'), soft, mode='valid') for i in range(A.shape[1])], 1)
FC = fine(C)
FT = unit(np.gradient(FC, axis=0)); FR = np.interp(kf, np.arange(K), R)
arc = np.concatenate([[0], np.cumsum(np.linalg.norm(np.diff(FC, axis=0), axis=1))])
M = len(kf)
FU = np.zeros((M, 3)); mid = 30 * F; FU[mid] = unit(np.array([0, 1., 0]) - FT[mid] * FT[mid][1])
for way in (1, -1):
    k = mid + way
    while 0 <= k < M:
        q = FU[k - way]; FU[k] = unit(q - FT[k] * (q @ FT[k])); k += way
FS = np.cross(FT, FU)
# (The crest's middle, and opposite the belly's. Under the tail the crest is on the wrong side: brought round to the top.)
seen, where = [], []
for k in range(9, kn + 1):
    f = k * F; X, most, least = cut(FC[f], FT[f], FR[f] * 2.6); d = X - FC[f]; an = np.arctan2(d @ FS[f], d @ FU[f]); r = np.linalg.norm(d, axis=1)
    c1 = least > .62; b1 = (most < .16) & (r < 1.3 * FR[f]) & (k > 18)
    z = (np.exp(1j * an[c1]).mean() if c1.sum() > 4 and k <= 53 else 0) - (np.exp(1j * an[b1]).mean() if b1.sum() > 3 else 0)
    if abs(z) > .8 and k not in (15, 16, 17, 18):
        a = np.angle(z); seen.append(a % (2 * np.pi) if k < 16 else a); where.append(k)
seen.append(float(np.arctan2(top @ FS[-1], top @ FU[-1]))); where.append(kn)
phi = np.interp(kf, where, seen)
wide = np.hanning(F * 7 + 1); wide /= wide.sum()
half = len(wide) // 2
phi = np.convolve(np.pad(phi, half, mode='edge'), wide, mode='valid')
print('back turned', np.degrees(phi[::F * 4]).round(0))
UU = np.cos(phi)[:, None] * FU + np.sin(phi)[:, None] * FS
SS = np.cross(FT, UU)
FRAME = np.stack([FT, UU, SS], 1)  # (rows: along, up, aside)

# ---- Each point: how far along it is, by the nearest place on the line (near where the prep had it).
kin = np.interp(s0, B, np.arange(K))
fr = np.zeros(W, int)
for i in range(W):
    D = ((FC - P[i]) ** 2).sum(1); fr[i] = int(np.argmin(np.where(np.abs(kf - min(kin[i], kn)) < 7, D, np.inf)))
O = P - FC[fr]
near = np.linalg.norm(O, axis=1) / FR[fr]
angle = np.arctan2(np.einsum('ij,ij->i', O, SS[fr]), np.einsum('ij,ij->i', O, UU[fr]))  # from its back
kv = kf[fr]
one = float(np.median(FR[(kf > 20) & (kf < 45)]))  # its thickness, which everything is measured in
LEN = arc[-1] / one


def lay(f):
    """All of it, as if it all stood square on the line at `f`."""
    return np.stack([np.full(W, arc[f]), np.zeros(W), np.zeros(W)], 1) / one + np.einsum('ij,kj->ki', FRAME[f], P - FC[f]) / one


Q = np.stack([arc[fr] + np.einsum('ij,ij->i', O, FT[fr]), np.einsum('ij,ij->i', O, UU[fr]), np.einsum('ij,ij->i', O, SS[fr])], 1) / one
hold = np.where(near < 1.25, 1.0, .1); hold[sat > .6] = .06  # (how firmly it's kept there: the body, most)
place = Q[:, 0] / LEN
# (Where the crest changes sides, along the tail: brought up onto its back, and low.)
swap = smooth(1 - np.abs(kv - 16.5) / 4.5) * (sat > .55) * (kv < 22)
r2 = np.hypot(Q[:, 1], Q[:, 2]); a2 = angle * (1 - smooth(swap * 1.6)); r2 = r2 * (1 - .22 * swap)
Q[:, 1] = np.where(swap > 0, np.cos(a2) * r2, Q[:, 1]); Q[:, 2] = np.where(swap > 0, np.sin(a2) * r2, Q[:, 2])
hold[swap > .1] = .3

# ---- Its legs: what stands off the body, not on its back. All of each rides where it joins.
crest = (sat > .5) & (np.abs(angle) < np.radians(55))
limb = (near > 1.32) & ~crest & (((kv > 18) & (kv < 34)) | ((kv > 37) & (kv < 51)))
left = set(np.where(limb)[0]); legs = []
while left:
    st = [left.pop()]; got = list(st)
    while st:
        for v in adj[st.pop()]:
            if v in left:
                left.remove(v); st.append(v); got.append(v)
    if len(got) > 60:
        legs.append(np.array(got))
print('legs', [(len(g), round(float(kv[g].mean()), 1), round(float(np.degrees(angle[g].mean())))) for g in legs])
rigid = np.zeros(W)
for g in legs:
    out, _ = walk(g)
    foot = g[near[g] < 1.5]
    f = int(np.median(fr[foot])); w = smooth(1 - out / (.95 * one)) * ~crest
    Q = Q * (1 - w[:, None]) + lay(f) * w[:, None]
    place = place * (1 - w) + arc[f] / one / LEN * w
    hold = hold * (1 - w) + .02 * w; rigid = np.maximum(rigid, w)

# ---- Its skull, and what stands on it, by the way over the skin: straight on from the neck, and all of it one hard piece.
# (White, and not under it: a horn, lying along its neck.)
skin = np.where((from_nose < .45) | ((near < 1.2) & (sat < .6) & ~((sat < .27) & (np.abs(angle) < np.radians(115)) & (kv > kn - 9))))[0]
_, who = walk(skin)
root = np.where(from_nose < .45, kn + 1, kv)[who]
root = np.where((from_nose < .45), kn + 1, root)
w = smooth((root - (kn - 3.2)) / 3.0)
HF = np.stack([ahead, top, aside]); base = FC[-1] - aside * (FC[-1] @ aside - cheek)
H = np.array([LEN, 0, 0]) + (P - base) @ HF.T / one
Q = Q * (1 - w[:, None]) + H * w[:, None]
place = place * (1 - w) + w
hold = hold * (1 - w) + 3 * w
place = np.clip(place, 0, 1)
print('long', round(LEN, 2), 'thick', round(one, 4), 'on the skull', int((w > .999).sum()), 'to', H[w > .9].max(0).round(2))

# ---- Settled: each part of it turned as a whole, at its own lengths, and only the body held to the line.
sides, times = np.unique(np.sort(np.concatenate([FA[:, [0, 1]], FA[:, [1, 2]], FA[:, [2, 0]]]), 1), axis=0, return_counts=True)
rim = np.unique(sides[(times == 1) & (sides[:, 0] != sides[:, 1])])
rim = rim[(near[rim] < 1.25) & (sat[rim] < .35) & (w[rim] < .01)]
gap = np.linalg.norm(P[rim][:, None] - P[rim][None], axis=2)
ties = np.array([(rim[x], rim[y]) for x, y in zip(*np.where(gap < .22 * one)) if x < y and rim[y] not in adj[rim[x]]]).reshape(-1, 2)
E = np.concatenate([E, ties]); print('rim', len(rim), 'ties', len(ties))
kk = np.exp(-np.linalg.norm(P[E[:, 0]] - P[E[:, 1]], axis=1) / one) * np.where(np.arange(len(E)) >= len(E) - len(ties), 6, 1)
A = np.zeros((W, W)); a, b = E.T
# (It has cracks in its belly, shut as it was sculpted: what faces across them is tied together, or they'd gape.)
A[a, b] -= kk; A[b, a] -= kk; np.add.at(A, (a, a), kk); np.add.at(A, (b, b), kk)
A[np.arange(W), np.arange(W)] += hold * .6
inv = np.linalg.inv(A)
Pn = P / one; ea = Pn[a] - Pn[b]; Q0 = Q.copy()


def turned(Q):
    e = Q[a] - Q[b]; S = np.zeros((W, 3, 3)); m = np.einsum('i,ij,ik->ijk', kk, ea, e)
    np.add.at(S, a, m); np.add.at(S, b, m)
    U, _, Vt = np.linalg.svd(S); d = np.sign(np.linalg.det(np.einsum('nji,nkj->nik', Vt, U)))
    Vt = Vt.copy(); Vt[:, 2] *= d[:, None]
    return np.einsum('nji,nkj->nik', Vt, U)


for _ in range(40):
    G = turned(Q); e = np.einsum('i,ijk,ik->ij', kk / 2, G[a] + G[b], ea)
    rhs = Q0 * (hold * .6)[:, None]; np.add.at(rhs, a, e); np.add.at(rhs, b, -e)
    Q = inv @ rhs
G = turned(Q)
lq = np.linalg.norm(Q[a] - Q[b], axis=1) / np.maximum(np.linalg.norm(ea, axis=1), 1e-6)
print('stretched: 1%, half, 99%, most', np.percentile(lq, [1, 50, 99, 100]).round(2), 'past 1.6:', int((lq > 1.6).sum()))
loose = (rigid < .001) & (w < .001)
place = np.where(loose, np.clip(Q[:, 0] / LEN, 0, 1), place)

NN = np.einsum('nij,nj->ni', G[weld], N0)
SP[:] = np.stack([place, Q[:, 1], Q[:, 2]], 1)[weld]
AL[:, 0] = (Q[:, 0] - place * LEN)[weld]
NR[:] = unit(NN)[:, [1, 2, 0]]
# (Marked as done, in the room the header has for it.)
head = json.loads(raw[20:20 + n]); head['asset'].setdefault('extras', {})['straight'] = round(LEN, 2)
txt = json.dumps(head, separators=(',', ':')).encode(); txt += b' ' * (-len(txt) % 4)
body = bytes(raw[20 + n:])
open(sys.argv[2], 'wb').write(raw[:8] + struct.pack('<I', 20 + len(txt) + len(body)) + struct.pack('<I', len(txt)) + raw[16:20] + txt + body)
