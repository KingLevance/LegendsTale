# python3 scripts/big-man.py in.glb out.glb [MAN|BRUTE|HER] : clothes made for a man (or a woman: HER), made for a big one (the same corners, the same joints, all of them moved).
# A big man out of a man: every place on him, as he stands with his arms straight out, told where it goes. Joints go by it as well as skin.
import sys,json,struct
import numpy as np
def _s(x,a,b): q=np.clip((np.asarray(x,float)-a)/(b-a),0,1); return q*q*(3-2*q)
def _i(x,pts): a=np.array(pts,float); return np.interp(x,a[:,0],a[:,1])
MAN=dict(
  out=.122, drop=-.012, long=1.03, hand=1.30, legs=.062, foot=1.26, head=.95, headat=(0,-.030,.050), jaw=1.0,
  arm=[(.12,1.46),(.27,1.60),(.38,1.58),(.52,1.36),(.62,1.54),(.72,1.40),(.84,1.22),(.90,1.28)],
  tx=[(1.05,1.30),(1.28,1.42),(1.49,1.60),(1.62,1.60),(1.80,1.56),(1.92,1.56),(1.99,1.62),(2.06,1.50),(2.12,1.2)],
  tz=[(1.05,1.30),(1.28,1.42),(1.46,1.70),(1.60,1.64),(1.80,1.42),(1.92,1.48),(2.00,1.52),(2.06,1.42),(2.12,1.2)],
  leg=[(.0,1.26),(.12,1.28),(.25,1.34),(.50,1.56),(.66,1.46),(.77,1.44),(.95,1.58),(1.20,1.56)])
# ...and one who's twice across the shoulders what a man is, with arms to go with them and his head hung forward between them.
BRUTE=dict(
  short=.78, out=.265, drop=.020, long=1.07, hand=1.62, legs=.140, foot=1.46, skirt=1.66, feet=.90, head=1.12, headat=(0,-.050,.115), jaw=1.0,
  arm=[(.12,1.75),(.27,1.85),(.38,1.78),(.52,1.62),(.60,2.0),(.68,2.05),(.76,1.9),(.84,1.68),(.90,1.64)],
  tx=[(1.05,1.55),(1.28,1.58),(1.42,1.62),(1.52,1.68),(1.66,1.86),(1.80,2.02),(1.92,2.08),(1.99,1.98),(2.06,1.62),(2.12,1.3)],
  tz=[(1.05,1.55),(1.28,1.58),(1.44,1.78),(1.58,1.80),(1.80,1.78),(1.92,1.78),(2.00,1.70),(2.06,1.50),(2.12,1.3)],
  leg=[(.0,1.55),(.12,1.58),(.25,1.60),(.50,1.86),(.66,1.72),(.77,1.68),(.95,1.90),(1.20,1.86)])
# ...and a big woman, out of a woman: sturdy, as broad in the hip as in the shoulder, and soft with it. All of these are told by where a
# man's joints are, so where hers are (`joints`, `reach`: hers, his) she's taken there first, and brought back.
HER=dict(
  out=.075, drop=-.004, long=1.01, hand=1.16, legs=.045, foot=1.16, skirt=1.34, head=1.0, headat=(0,-.016,.022), jaw=1.07,
  arm=[(.12,1.42),(.27,1.55),(.38,1.52),(.52,1.34),(.62,1.40),(.72,1.28),(.84,1.14),(.90,1.14)],
  tx=[(1.05,1.46),(1.28,1.50),(1.42,1.54),(1.56,1.62),(1.72,1.46),(1.84,1.38),(1.92,1.36),(1.99,1.38),(2.06,1.30),(2.12,1.1)],
  tz=[(1.05,1.46),(1.28,1.50),(1.44,1.62),(1.58,1.68),(1.72,1.34),(1.84,1.26),(1.92,1.34),(2.00,1.38),(2.06,1.30),(2.12,1.1)],
  leg=[(.0,1.16),(.12,1.20),(.25,1.30),(.50,1.50),(.66,1.44),(.77,1.46),(.95,1.58),(1.20,1.56)],
  joints=[(-1.,-1.),(0.,0.),(.149,.176),(.697,.771),(1.162,1.277),(1.22,1.341),(1.613,1.742),(1.747,1.916),(1.808,1.991),(1.919,2.13),(2.25,2.47),(3.25,3.47)],
  reach=[(0,0),(.06,.06),(.157,.214),(.475,.532),(.785,.892),(.876,.996),(1.876,1.996)])
def warp(P,k=MAN,head=None):
    """head: whatever's on his head (all of it, or how much of each corner is)."""
    if 'joints' in k:
        P=np.asarray(P,float); q=P.reshape(-1,3).copy(); J,R=np.array(k['joints']),np.array(k['reach']);
        def go(q,i,o,m): y=np.interp(q[:,1],J[:,i],J[:,o]); x=np.sign(q[:,0])*np.interp(np.abs(q[:,0]),R[:,i],R[:,o]); c=_s(m(y),1.50,1.66); return np.column_stack([q[:,0]*(1-c)+x*c,y,q[:,2]])
        hers={n:v for n,v in k.items() if n not in('joints','reach')}; was=go(q,0,1,lambda y:y); w_=warp(was,hers,head); return go(w_,1,0,lambda y:was[:,1]).reshape(P.shape)
    P=np.asarray(P,float); q=P.reshape(-1,3); s=np.where(q[:,0]<0,-1.,1.); x=np.abs(q[:,0]); y=q[:,1]; z=q[:,2]
    # trunk, and the neck
    T=np.column_stack([x*_i(y,k['tx']),y+k['drop']*_s(y,1.75,1.95),z*_i(y,k['tz'])+.018*_s(y,1.42,1.60)*(1-_s(y,1.80,1.98))])
    # head: a size down, and carried forward of him
    h=_s(y,2.02,2.13) if head is None else np.maximum(0,np.broadcast_to(np.asarray(head,float),y.shape)); c=np.array([0,2.06,0.]); f=k['head']; jaw=1+(k['jaw']-1)*(1-_s(y,2.14,2.27))
    H=np.column_stack([x*f*jaw,(y-c[1])*f+c[1],z*f*(1+(jaw-1)*.5*(z>0))])+np.array(k['headat']); T=T*(1-h[:,None])+H*h[:,None]
    # arms
    yc=_i(x,[(.214,1.916),(.532,1.901),(.892,1.900)]); zc=_i(x,[(.214,.006),(.532,.008),(.892,.036)]); r=_i(x,k['arm']); xe=.214+(np.minimum(x,.89)-.214)*k['long']+k['out']+np.maximum(x-.89,0)*k['hand']; xe=np.where(x<.214,x+k['out']*_s(x,.0,.214),xe)
    A=np.column_stack([xe,yc+k['drop']+(y-yc)*r,zc+(z-zc)*r]); t=_s(x,.13,.28)*_s(y,1.58,1.72)*(1-_s(y,2.10,2.18)*(1-_s(x,.3,.42))*(head is None and 'short' not in k)); t=np.maximum(t,_s(x,.42,.52)*_s(y,1.3,1.5))*(1-(0 if head is None else h))
    # legs
    xl=_i(y,[(.176,.071),(.771,.090),(1.277,.118)]); far=_s(np.hypot(x-xl,z),.17,.25); g=_i(y,k['leg'])*(1-far)+k.get('skirt',1.40)*far; ft=1-_s(y,.10,.26)
    L=np.column_stack([xl+k['legs']*(k.get('feet',.75)+(1-k.get('feet',.75))*_s(y,.2,1.2))+(x-xl)*g,y,(z*g)*(1-ft)+ft*(-.047+(z+.047)*k['foot'])]); l=1-_s(y,1.08,1.30)
    o=T*(1-t[:,None])+A*t[:,None]; o=o*(1-l[:,None])+L*l[:,None]
    # shorter in the leg, from the ankle to the hip (and everything over that comes down with it)
    if 'short' in k: o[:,1]-=(1-k['short'])*np.clip(o[:,1]-.19,0,1.09)
    o[:,0]=np.maximum(o[:,0],0)*s; return o.reshape(P.shape)
def warpN(P,N,k=MAN,e=1e-3):
    """Which way it faces there, afterward."""
    P=P.reshape(-1,3); J=np.stack([(warp(P+e*a,k)-warp(P-e*a,k))/(2*e) for a in np.eye(3)],-1); J=J+np.eye(3)*1e-6; n=np.einsum('nji,nj->ni',np.linalg.pinv(J),N.reshape(-1,3)); n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9); return n
def binds(B,k=MAN):
    out={}
    for n,m in B.items(): m=np.array(m,float); m[:3,3]=warp(m[:3,3][None],k)[0] if n not in('root',) else m[:3,3]; out[n]=m
    return out
CT={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32}; NC={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
def run(f,out,k=MAN):
    d=open(f,'rb').read(); n=struct.unpack('<I',d[12:16])[0]; j=json.loads(d[20:20+n]); B=bytearray(d[28+n:]); N=j['nodes']
    def at(i): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; t=CT[a['componentType']]; c=NC[a['type']]; sz=np.dtype(t).itemsize*c; return a,v.get('byteOffset',0)+a.get('byteOffset',0),v.get('byteStride') or sz,t,c
    def get(i): a,o,st,t,c=at(i); x=np.stack([np.frombuffer(B,t,c,o+q*st) for q in range(a['count'])]); return x/np.iinfo(t).max if a.get('normalized') else x.astype(float)
    def put(i,x):
        a,o,st,t,c=at(i); x=np.round(x*np.iinfo(t).max).astype(t) if a.get('normalized') else x.astype(t)
        for q in range(a['count']): B[o+q*st:o+q*st+np.dtype(t).itemsize*c]=x[q].tobytes()
    s=j['skins'][0]; names=[N[i]['name'] for i in s['joints']]; ib=get(s['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1); bind={m:np.linalg.inv(ib[q]) for q,m in enumerate(names)}; new=binds(bind,k); put(s['inverseBindMatrices'],np.stack([np.linalg.inv(new[m]).T.reshape(16) for m in names]))
    par={c:i for i,x in enumerate(N) for c in x.get('children',[])}; byn={x.get('name'):i for i,x in enumerate(N)}
    for m in names:
        p=N[par[byn[m]]].get('name') if byn[m] in par else None
        if p in new: N[byn[m]]['translation']=(np.linalg.inv(new[p])@new[m])[:3,3].tolist()
    done=set()
    for m in j['meshes']:
        for p in m['primitives']:
            a=p['attributes']; i=a['POSITION']
            if i in done: continue
            done.add(i); A=j['accessors'][i]; assert A['componentType']==5126,A; P=get(i); put(a['NORMAL'],warpN(P,get(a['NORMAL']),k)) ; Q=warp(P,k); put(i,Q); A['min']=Q.astype('<f4').min(0).astype(float).tolist(); A['max']=Q.astype('<f4').max(0).astype(float).tolist()
    s=json.dumps(j,separators=(',',':')).encode(); s+=b' '*(-len(s)%4); open(out,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(s)+len(B))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B)); print(out,len(d))
if __name__=='__main__': run(*sys.argv[1:3],globals()[sys.argv[3] if len(sys.argv)>3 else 'MAN'])
