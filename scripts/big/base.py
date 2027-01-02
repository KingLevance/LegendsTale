import json,struct,numpy as np,io
from PIL import Image
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def load(f):
    d=open(f,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); B=d[28+n:]
    def acc(i):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; c=NC[a['type']]; t=CT[a['componentType']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); sz=np.dtype(t).itemsize*c; st=v.get('byteStride') or sz
        x=np.stack([np.frombuffer(B,t,c,o+k*st) for k in range(a['count'])]) if st!=sz else np.frombuffer(B,t,c*a['count'],o).reshape(-1,c)
        return x/np.iinfo(t).max if a.get('normalized') else x
    nodes=j['nodes']; s=j['skins'][0]; ib=acc(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)
    names=[nodes[i]['name'] for i in s['joints']]; par={c:i for i,x in enumerate(nodes) for c in x.get('children',[])}
    bind={nm:np.linalg.inv(ib[k]) for k,nm in enumerate(names)}
    M={}
    for x in nodes:
        if 'mesh' in x:
            p=j['meshes'][x['mesh']]['primitives'][0]; a=p['attributes']; M[x['name']]=dict(P=acc(a['POSITION']).astype(float),N=acc(a['NORMAL']).astype(float),U=acc(a['TEXCOORD_0']).astype(float),J=acc(a['JOINTS_0']).astype(int) if 'JOINTS_0' in a else None,W=acc(a['WEIGHTS_0']).astype(float) if 'WEIGHTS_0' in a else None,T=acc(p['indices']).reshape(-1,3).astype(int))
    v=j['bufferViews'][j['images'][0]['bufferView']]; im=Image.open(io.BytesIO(B[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
    return j,names,bind,M,im,par
