import math,json,struct,numpy as np
from mathutils import Quaternion,Matrix,Vector
A='/home/user/LT-forms/assets/models/'
def glb(f):
    b=open(A+f,'rb').read(); n=struct.unpack('<I',b[12:16])[0]; return json.loads(b[20:20+n]),b[28+n:]
def acc(g,B,i):
    a=g['accessors'][i]; v=g['bufferViews'][a['bufferView']]; n={'SCALAR':1,'VEC3':3,'VEC4':4}[a['type']]; T={5126:np.float32,5122:np.int16,5120:np.int8,5123:np.uint16,5121:np.uint8}[a['componentType']]; o=v.get('byteOffset',0)+a.get('byteOffset',0); st=v.get('byteStride') or n*T().itemsize
    x=np.stack([np.frombuffer(B,T,n,o+k*st) for k in range(a['count'])]).astype(float)
    if a.get('normalized'): x=np.maximum(x/np.iinfo(T).max,-1)
    return x
G,B=glb('anims.glb'); R,_=glb('a_mage.glb')
par={c:i for i,n in enumerate(R['nodes']) for c in n.get('children',[])}; name={i:n.get('name') for i,n in enumerate(R['nodes'])}; idx={v:k for k,v in name.items()}
rest={n['name']:(Quaternion((n['rotation'][3],*n['rotation'][:3])) if 'rotation' in n else Quaternion(),Vector(n.get('translation',(0,0,0)))) for n in R['nodes'] if n.get('name')}
C=Quaternion((1,0,0),np.pi/2)
def closer(q,name):
    '''(the clips were made for somebody as wide as they're tall: arms and legs are held out to clear all that. Not here.)'''
    y=q@Vector((0,1,0)); side=1 if name.endswith('.l') else -1; out=y.x*side
    if name.startswith('upperarm'): w=1-min(max((y.z+.15)/.55,0),1); a=-math.asin(max(-1,min(1,out)))*.50*w
    else: a=-math.asin(max(-1,min(1,out)))*.62
    return Quaternion((0,1,0),-a*side)
def pose(rig,clip,frac,k,slim=False):
    a=[x for x in G['animations'] if x['name']==clip][0]; loc={}
    for c in a['channels']:
        n=G['nodes'][c['target']['node']].get('name'); s=a['samplers'][c['sampler']]; t=acc(G,B,s['input'])[:,0]; v=acc(G,B,s['output']); T=a.setdefault('len',max(acc(G,B,q['input'])[-1,0] for q in a['samplers']))*frac; i=max(0,min(int(np.searchsorted(t,T))-1,len(t)-1)); j=min(i+1,len(t)-1); f=0 if j==i else min(max((T-t[i])/(t[j]-t[i]),0),1); p=c['target']['path']
        if p=='rotation': q=lambda w:Quaternion((w[3],*w[:3])); loc.setdefault(n,{})['r']=q(v[i]).slerp(q(v[j]),f)
        elif p=='translation': loc.setdefault(n,{})['t']=Vector(v[i]*(1-f)+v[j]*f)
    def world(n,cl):
        p=par.get(idx[n]); r=loc.get(n,{}).get('r',rest[n][0]) if cl else rest[n][0]; return (world(name[p],cl)@r) if p is not None and name[p] in rest else r
    M={};K={}
    for b in rig.data.bones:      # (parents come first)
        D=C@(world(b.name,1)@world(b.name,0).inverted())@C.inverted(); p=b.parent; k0=K.get(p.name,Quaternion()) if p else Quaternion(); q=(k0@D@b.matrix_local.to_quaternion())
        if slim and b.name.startswith(('upperarm','upperleg')): c=closer(q,b.name); k0=c@k0; q=c@q
        if b.name.startswith('foot'): k0=Quaternion(); q=D@b.matrix_local.to_quaternion()
        K[b.name]=k0; q=q.to_matrix()
        at=(M[p.name]@(p.matrix_local.inverted()@b.matrix_local)).translation if p else b.matrix_local.translation
        if b.name=='hips' and 't' in loc.get('hips',{}): at=at+C@((loc['hips']['t']-rest['hips'][1])*k)
        m=q.to_4x4(); m.translation=at; M[b.name]=m
        L=(p.matrix_local.inverted()@b.matrix_local) if p else b.matrix_local; rig.pose.bones[b.name].matrix_basis=L.inverted()@((M[p.name].inverted()@m) if p else m)
