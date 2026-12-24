"""Every bare head in the character collection, out of its figure and into one small file (assets/models/h_heads.glb), so
any figure can wear any of them: that's how hair comes in styles (src/world/hair.ts). They're all painted from the same
corner of the same palette (skin, hair and eyes are in the same place in every figure's texture), so a head needs no
texture of its own: it takes the body's.

    python3 scripts/pack-heads.py
"""
import json, struct
import numpy as np

HEADS = {'mage': 'a_mage', 'knight': 'a_knight', 'barbarian': 'a_barbarian', 'rogue': 'a_rogue', 'ranger': 'a_ranger', 'witch': 'a_witch', 'vampire': 'a_vampire', 'ninja': 'a_ninja'}
KIND = {5120: np.int8, 5121: np.uint8, 5122: np.int16, 5123: np.uint16, 5125: np.uint32, 5126: np.float32}
WIDE = {'SCALAR': 1, 'VEC2': 2, 'VEC3': 3, 'VEC4': 4, 'MAT4': 16}


class Glb:
    def __init__(self, path):
        d = open(path, 'rb').read()
        n = struct.unpack('<I', d[12:16])[0]
        self.j = json.loads(d[20:20 + n])
        self.b = d[28 + n:]

    def read(self, i):
        a = self.j['accessors'][i]
        v = self.j['bufferViews'][a['bufferView']]
        t = np.dtype(KIND[a['componentType']])
        k = WIDE[a['type']]
        at = v.get('byteOffset', 0) + a.get('byteOffset', 0)
        step = v.get('byteStride', t.itemsize * k)
        out = np.array([np.frombuffer(self.b, t, k, at + q * step) for q in range(a['count'])])
        return np.maximum(out / np.iinfo(t).max, -1) if a.get('normalized') else out


blob = b''
views, accessors, meshes, nodes = [], [], [], []


def put(arr, kind, comp, target, bounds=False, step=0):
    global blob
    raw = arr.tobytes()
    views.append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(raw), 'target': target})
    blob += raw + b'\0' * (-len(raw) % 4)
    a = {'bufferView': len(views) - 1, 'componentType': comp, 'count': len(arr), 'type': kind}
    if step:
        views[-1]['byteStride'] = step
        a['normalized'] = True
    if bounds:
        a['min'], a['max'] = arr.min(0).tolist(), arr.max(0).tolist()
    accessors.append(a)
    return len(accessors) - 1


def add(name, P, N, T, I):
    meshes.append({'name': name, 'primitives': [{'attributes': {
        'POSITION': put(P.astype('<f4'), 'VEC3', 5126, 34962, True), 'NORMAL': put(np.c_[np.round(N * 127), np.zeros(len(N))].astype('<i1'), 'VEC3', 5120, 34962, step=4), 'TEXCOORD_0': put(np.round(np.clip(T, 0, 1) * 65535).astype('<u2'), 'VEC2', 5123, 34962, step=4)},
        'indices': put(I.astype('<u2').reshape(-1), 'SCALAR', 5123, 34963)}]})
    nodes.append({'name': name, 'mesh': len(meshes) - 1})


for name, file in HEADS.items():
    g = Glb(f'assets/models/{file}.glb')
    for node in g.j['nodes']:
        if 'mesh' not in node or not node['name'].endswith('_Head'):
            continue
        p = g.j['meshes'][node['mesh']]['primitives'][0]
        P, N, T = (g.read(p['attributes'][k]).astype(float) for k in ('POSITION', 'NORMAL', 'TEXCOORD_0'))
        I = g.read(p['indices']).astype(int).reshape(-1, 3)
        if 'skin' in node:
            # Into the head bone's own space, by the inverse of where the bone was when it was bound.
            skin = g.j['skins'][node['skin']]
            k = next(i for i, q in enumerate(skin['joints']) if g.j['nodes'][q]['name'] == 'head')
            M = g.read(skin['inverseBindMatrices'])[k].reshape(4, 4).T
            P = (np.c_[P, np.ones(len(P))] @ M.T)[:, :3]
        else:
            P = P * np.array(node.get('scale', [1, 1, 1])) + np.array(node.get('translation', [0, 0, 0]))
        N = N / np.maximum(np.linalg.norm(N, axis=1, keepdims=True), 1e-9)
        # (Not the vampire's teeth.)
        keep = np.array([not any(int(T[v][0] * 8) == 2 and T[v][1] * 4 >= 1 for v in tri) for tri in I]) if name == 'vampire' else np.ones(len(I), bool)
        I = I[keep]
        used = np.unique(I)
        where = np.zeros(len(P), int)
        where[used] = np.arange(len(used))
        add(name, P[used], N[used], T[used], where[I])
        print(name, len(used), P[used].min(0).round(2), P[used].max(0).round(2))

doc = {'asset': {'version': '2.0', 'generator': 'scripts/pack-heads.py'}, 'extensionsUsed': ['KHR_mesh_quantization'], 'extensionsRequired': ['KHR_mesh_quantization'], 'scene': 0, 'scenes': [{'nodes': list(range(len(nodes)))}], 'nodes': nodes, 'meshes': meshes, 'accessors': accessors, 'bufferViews': views, 'buffers': [{'byteLength': len(blob)}]}
text = json.dumps(doc, separators=(',', ':')).encode()
text += b' ' * (-len(text) % 4)
out = struct.pack('<4sII', b'glTF', 2, 12 + 8 + len(text) + 8 + len(blob)) + struct.pack('<I4s', len(text), b'JSON') + text + struct.pack('<I4s', len(blob), b'BIN\0') + blob
open('assets/models/h_heads.glb', 'wb').write(out)
print(len(out))
