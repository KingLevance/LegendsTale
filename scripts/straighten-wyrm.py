"""The Tidewyrm's model, once scripts/meshy-prep.py has mapped it onto its spine: puts the spine down the middle of its body
   (the fin along its back had pulled it off, by turns one way and the other), gives the body one even thickness, and draws
   the cut end of its tail out to a point. Writes over the file, once:  python3 scripts/straighten-wyrm.py in.glb out.glb"""
import json, struct, sys
import numpy as np

raw = bytearray(open(sys.argv[1], 'rb').read())
n = struct.unpack('<I', raw[12:16])[0]
j = json.loads(raw[20:20 + n])
start = 28 + n


def view(i):
    a = j['accessors'][i]; v = j['bufferViews'][a['bufferView']]
    c = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3}[a['type']]
    return np.frombuffer(raw, '<f4', a['count'] * c, start + v.get('byteOffset', 0) + a.get('byteOffset', 0)).reshape(-1, c)


at = j['meshes'][0]['primitives'][0]['attributes']
SP, AL, NR = view(at['_SPINE']), view(at['_ALONG']), view(at['_NRM'])
s, up, side = SP[:, 0].copy(), SP[:, 1].copy(), SP[:, 2].copy()
if s.min() < 0:
    sys.exit('done already')
# Slice by slice: how broad it is, and where its belly is; so, where its middle is.
B = np.linspace(0.1, 0.985, 46)
mid_u, mid_s, rad = [], [], []
for b in B:
    # (How strongly a point faces down or aside tells the body from the fin.)
    q = (np.abs(s - b) < 0.02) & (s < 0.999)
    lo, hi = np.percentile(side[q], [3, 97])
    r = (hi - lo) / 2
    mid_s.append((lo + hi) / 2); rad.append(r); mid_u.append(np.percentile(up[q], 2) + r)
soft = np.hanning(11); soft /= soft.sum()
smooth = lambda a: np.convolve(np.pad(a, 5, mode='edge'), soft, mode='valid')
mid_u, mid_s, rad = smooth(mid_u), smooth(mid_s), smooth(rad)
print('middle up', mid_u.round(2)[::5], 'aside', mid_s.round(2)[::5], 'radius', rad.round(2)[::5])
cu, cs, cr = np.interp(s, B, mid_u), np.interp(s, B, mid_s), np.interp(s, B, rad)
k = 1 / cr
# (Its tail, from here back, down to a point.)
t = np.clip(s / 0.24, 0, 1); taper = 0.04 + 0.96 * np.sin(t * np.pi / 2) ** 0.9
u2, s2, a2 = (up - cu) * k * taper, (side - cs) * k * taper, AL[:, 0] * k * taper
# (What was round the cut end of it, water it stood in, drawn in.)
end = s < 0.12
far = np.hypot(u2, s2); lim = 1.5 * taper
u2 = np.where(end & (far > lim), u2 * lim / np.maximum(far, 1e-6), u2); s2 = np.where(end & (far > lim), s2 * lim / np.maximum(far, 1e-6), s2)
SP[:, 1], SP[:, 2], AL[:, 0] = u2, s2, a2
open(sys.argv[2], 'wb').write(raw)
