# A soldier, made from nothing but rings and sheets: few corners, few joints, one small picture. Feet on the ground, arms straight out, +z ahead, his left +x.
import numpy as np, json, struct, io
from PIL import Image
from base import load
import os; A=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/models/')
J,NAMES,BIND,MESH,ATLAS,PAR=load(A+'o_ranger.glb'); NODE={x.get('name'):x for x in J['nodes']}; PARENT={J['nodes'][c]['name']:J['nodes'][p]['name'] for c,p in PAR.items() if 'name' in J['nodes'][c]}
KEEP=[n for n in NAMES if not n.startswith(('finger','thumb','tail'))]
PW,PH=768,768; KX=PW/512; page=np.full((PH,PW,3),.5)      # (told in light, and not in the numbers a screen takes)
srgb=lambda c:np.where(c<=.0031308,c*12.92,1.055*np.clip(c,1e-9,1)**(1/2.4)-.055); lin=lambda c:np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
ss=lambda x,a,b:(lambda q:q*q*(3-2*q))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))
STEEL=np.array([.78,.90,1.0]); LEATHER=np.array([1,.30,.185]); BLUE=np.array([.25,.31,1.35])/1.0
def paint(t,f):
    """t: x0,y0,x1,y1 in the picture's own dots; f(u,v) says how it's colored (light)."""
    x0,y0,x1,y1=t; x0,x1=int(round(x0*KX)),int(round(x1*KX)); v,u=np.mgrid[0:y1-y0,0:x1-x0]; c=f((u+.5)/(x1-x0),(v+.5)/(y1-y0)); page[y0:y1,x0:x1]=c; return t
def uv(t,u,v,m=3):
    x0,y0,x1,y1=t; x0,x1=x0*KX,x1*KX; return np.stack([(x0+m+np.clip(u,0,1)*(x1-x0-2*m))/PW,(y0+m+np.clip(v,0,1)*(y1-y0-2*m))/PH],-1)
def w(**k):
    a=np.zeros(len(KEEP)); 
    for n,x in k.items(): a[KEEP.index(n.replace('_','.'))]=x
    return a
def chain(s,stops):
    """So far along, which bones have it: stops of (place, weights)."""
    s=np.asarray(s,float); out=np.zeros(s.shape+(len(KEEP),)); pl=[p for p,_ in stops]; W=np.array([x for _,x in stops])
    i=np.clip(np.searchsorted(pl,s)-1,0,len(pl)-2); a=np.array(pl)[i]; b=np.array(pl)[i+1]; k=np.clip((s-a)/(b-a),0,1); k=(k*k*(3-2*k))[...,None]; return W[i]*(1-k)+W[i+1]*k
parts={}
def add(part,P,U,W,T,out=None):
    """out: a place inside it, or a way it faces: its faces are turned from the one, or to the other."""
    P,U,W,T=np.asarray(P,float).reshape(-1,3),np.asarray(U,float).reshape(-1,2),np.asarray(W,float).reshape(-1,len(KEEP)),np.asarray(T,int).reshape(-1,3)
    f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]); T=T[np.linalg.norm(f,axis=1)>1e-9]
    parts.setdefault(part,[]).append((P,U,W,T))
def grid(nr,nc): i=np.arange(nr*nc).reshape(nr,nc); a,b,c,d=i[:-1,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel(),i[1:,:-1].ravel(); return np.concatenate([np.stack([a,b,c],1),np.stack([a,c,d],1)])
RF=[1,1]
def finer(P,W,u=None,v=None,closed=False):
    """The same net with so many times the corners, and round where it was straight from one to the next."""
    from scipy.interpolate import PchipInterpolator,CubicSpline
    fr,fc=RF; nr,nc=P.shape[:2]; W=np.asarray(W,float); W=np.repeat(W[:,None],nc,1) if W.ndim==2 else W
    def lin(a,ax,f): n=a.shape[ax]; q=np.linspace(0,n-1,(n-1)*f+1); i=np.minimum(q.astype(int),n-2); k=(q-i).reshape([-1 if j==ax else 1 for j in range(a.ndim)]); return np.take(a,i,ax)*(1-k)+np.take(a,i+1,ax)*k
    if fc>1 and nc>2:
        q=np.linspace(0,nc-1,(nc-1)*fc+1); P=CubicSpline(np.arange(nc),np.concatenate([P[:,:-1],P[:,:1]],1),axis=1,bc_type='periodic')(q) if closed else PchipInterpolator(np.arange(nc),P,axis=1)(q); W=lin(W,1,fc); u,v=[None if x is None else lin(x,1,fc) for x in(u,v)]
    if fr>1 and nr>2: P=PchipInterpolator(np.arange(nr),P,axis=0)(np.linspace(0,nr-1,(nr-1)*fr+1)); W=lin(W,0,fr); u,v=[None if x is None else lin(x,0,fr) for x in(u,v)]
    return P,W,u,v
def sheet(part,P,t,W,flip=False,u=None,v=None,keep=None,mid=None,fine=True):
    """A net of corners P[row,column]. mid: what it goes round (a place, or one for each row), to be seen from outside of."""
    if fine and RF!=[1,1] and keep is None:
        n0=P.shape[0]; W=np.asarray(W,float); W=np.broadcast_to(W[:,None] if W.ndim==2 else W,P.shape[:2]+(W.shape[-1],)) if W.shape[:2]!=P.shape[:2] else W
        u,v=[None if x is None else np.broadcast_to(np.asarray(x,float),P.shape[:2]) for x in(u,v)]; P,W,u,v=finer(P,W,u,v,np.allclose(P[:,0],P[:,-1]) and P.shape[1]>4)
        if mid is not None and np.ndim(mid)==2: mid=np.array([np.interp(np.linspace(0,n0-1,len(P)),np.arange(n0),np.asarray(mid,float)[:,c]) for c in range(3)]).T
    nr,nc=P.shape[:2]; T=grid(nr,nc)
    if mid is not None: q=P.reshape(-1,3); m=np.broadcast_to(np.asarray(mid,float).reshape(-1,1,3),(nr,nc,3)).reshape(-1,3); f=np.cross(q[T[:,1]]-q[T[:,0]],q[T[:,2]]-q[T[:,0]]); flip=(f*(q[T].mean(1)-m[T].mean(1))).sum()<0
    if keep is not None: k=np.asarray(keep).reshape(-1); T=T[k[T].all(1)]
    if flip: T=T[:,::-1]
    if u is None: u=np.broadcast_to(np.linspace(0,1,nc)[None],(nr,nc))
    if v is None: l=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=2).mean(1))]; v=np.broadcast_to((l/l[-1])[:,None],(nr,nc))
    add(part,P,uv(t,u,v),W,T); return P
def ring(c,X,Z,rx,rz,n,e=2.,a0=0,bump=None):
    """Once round c: from the way Z, toward the way X. e: how square (2's round)."""
    a=np.linspace(0,2*np.pi,n+1)+a0; cs,sn=np.cos(a),np.sin(a); f=lambda q:np.sign(q)*np.abs(q)**(2/e); k=1 if bump is None else bump(a)
    return np.asarray(c)+np.outer(f(sn)*rx*k,X)+np.outer(f(cs)*rz*k,Z)
def tube(part,rings,W,t,flip=False,cap=(None,None)):
    """Rings one after another, W to each; cap: how far out the middle of an end is (None: open)."""
    P=np.stack(rings); W=np.asarray(W,float)
    if RF!=[1,1]: P,W,_,_=finer(P,W,closed=True)
    nr,nc=P.shape[:2]; W=np.repeat(W[:,None],nc,1) if W.ndim==2 else W; mid=P[:,:-1].mean(1); q=P.reshape(-1,3); T=grid(nr,nc); m=np.repeat(mid,nc,0); f=np.cross(q[T[:,1]]-q[T[:,0]],q[T[:,2]]-q[T[:,0]]); flip=(f*(q[T].mean(1)-m[T].mean(1))).sum()<0; sheet(part,P,t,W,flip,fine=False)
    for end,i,j in((cap[0],0,1),(cap[1],nr-1,nr-2)):
        if end is None: continue
        c=P[i,:-1].mean(0); d=c-P[j,:-1].mean(0); d/=max(np.linalg.norm(d),1e-9); q=np.concatenate([P[i,:-1],[c+d*end]]); m=nc-1; T=np.array([[k,(k+1)%m,m] for k in range(m)]); 
        if (i==0)!=flip: T=T[:,::-1]
        a=np.linspace(0,2*np.pi,nc)[:-1]; U=np.concatenate([np.stack([.5+.45*np.sin(a),.5+.45*np.cos(a)],1),[[.5,.5]]]); add(part,q,uv(t,U[:,0]*.3+.1,(0.02 if i==0 else .93)+U[:,1]*.05),np.concatenate([W[i,:-1],[W[i,:-1].mean(0)]]),T)
def mirror(part,to):
    """His right, as his left."""
    i=[KEEP.index(n[:-2]+('.r' if n.endswith('.l') else '.l')) if n.endswith(('.l','.r')) else k for k,n in enumerate(KEEP)]
    for P,U,W,T in parts[part]: add(to,P*[-1,1,1],U,W[:,i],T[:,::-1])
def save(f,name,q=88,stuff=None,both=True):
    im=Image.fromarray((srgb(np.clip(page,0,1))*255+.5).astype(np.uint8)); b=io.BytesIO(); im.save(b,'JPEG',quality=q,subsampling=0); jpg=b.getvalue()
    B=bytearray(); views=[]; acc=[]; 
    def view(x,target=None,stride=None):
        while len(B)%4: B.append(0)
        v=dict(buffer=0,byteOffset=len(B),byteLength=len(x)); 
        if target: v['target']=target
        if stride: v['byteStride']=stride
        B.extend(x); views.append(v); return len(views)-1
    nodes=[dict(name=n,translation=NODE[n]['translation'],rotation=NODE[n]['rotation']) for n in KEEP]; 
    for i,n in enumerate(KEEP):
        ch=[KEEP.index(m) for m in KEEP if PARENT.get(m)==n]
        if ch: nodes[i]['children']=ch
    ib=np.stack([np.linalg.inv(BIND[n]).T for n in KEEP]).astype('<f4'); acc.append(dict(bufferView=view(ib.tobytes()),componentType=5126,count=len(KEEP),type='MAT4')); meshes=[]; top=[0]; say=[]; total=0; stat={}
    for part,ls in parts.items():
        o=np.cumsum([0]+[len(x[0]) for x in ls]); P=np.concatenate([x[0] for x in ls]); U=np.concatenate([x[1] for x in ls]); W=np.concatenate([x[2] for x in ls]); T=np.concatenate([x[3]+o[i] for i,x in enumerate(ls)])
        used=np.unique(T); re=np.full(len(P),-1); re[used]=np.arange(len(used)); P,U,W,T=P[used],U[used],W[used],re[T]; N=np.zeros_like(P); g=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]])
        # (lit as one where they're in one place and of one piece: each piece's own)
        for k in range(3): np.add.at(N,T[:,k],g)
        pc=np.concatenate([np.full(len(x[0]),i) for i,x in enumerate(ls)])[used]; key=np.round(np.column_stack([P*5e3,pc*1e3])).astype(np.int64); _,inv=np.unique(key,axis=0,return_inverse=True); inv=inv.ravel(); S=np.zeros((inv.max()+1,3)); np.add.at(S,inv,N); M=S[inv]; l=np.linalg.norm(M,axis=1,keepdims=True); N=np.where(l>1e-9,M/np.maximum(l,1e-9),[0,1,0])
        ix=np.argsort(-W,1)[:,:4]; ww=np.take_along_axis(W,ix,1); ww[ww<.02]=0; ww/=ww.sum(1,keepdims=True); wi=np.floor(ww*255).astype(int); wi[:,0]+=255-wi.sum(1); ix=np.where(wi>0,ix,0)
        n=len(P); a={}
        def put(x,ct,ty,norm=False,stride=None,**k): acc.append(dict(bufferView=view(x.tobytes(),34962,stride),componentType=ct,count=n,type=ty,**({'normalized':True} if norm else {}),**k)); return len(acc)-1
        a['POSITION']=put(P.astype('<f4'),5126,'VEC3',min=P.min(0).astype(float).round(6).tolist(),max=P.max(0).astype(float).round(6).tolist()); a['NORMAL']=put(np.column_stack([np.round(N*127),np.zeros(n)]).astype(np.int8),5120,'VEC3',True,4); a['TEXCOORD_0']=put(np.round(np.clip(U,0,1)*65535).astype('<u2'),5123,'VEC2',True); a['JOINTS_0']=put(ix.astype(np.uint8),5121,'VEC4'); a['WEIGHTS_0']=put(wi.astype(np.uint8),5121,'VEC4',True)
        acc.append(dict(bufferView=view(T.astype('<u2').tobytes(),34963),componentType=5123,count=T.size,type='SCALAR')); meshes.append(dict(name=name+'_'+part,primitives=[dict(attributes=a,indices=len(acc)-1,material=0)])); nodes.append(dict(name=name+'_'+part,mesh=len(meshes)-1,skin=0)); top.append(len(nodes)-1); say.append(f'{part} {len(T)}'); total+=len(T)
    nodes.append(dict(name='Rig',children=top)); iv=view(jpg)
    j=dict(asset=dict(version='2.0',generator='soldiers'),extensionsUsed=['KHR_mesh_quantization'],extensionsRequired=['KHR_mesh_quantization'],scene=0,scenes=[dict(nodes=[len(nodes)-1])],nodes=nodes,skins=[dict(joints=list(range(len(KEEP))),inverseBindMatrices=0,skeleton=0)],meshes=meshes,materials=[dict(name=stuff or name.lower(),doubleSided=both,pbrMetallicRoughness=dict(baseColorTexture=dict(index=0),metallicFactor=0,roughnessFactor=.9))],textures=[dict(source=0,sampler=0)],samplers=[dict(magFilter=9729,minFilter=9987,wrapS=33071,wrapT=33071)],images=[dict(bufferView=iv,mimeType='image/jpeg')],accessors=acc,bufferViews=views,buffers=[dict(byteLength=0)])
    while len(B)%4: B.append(0)
    j['buffers'][0]['byteLength']=len(B); s=json.dumps(j,separators=(',',':')).encode(); s+=b' '*(-len(s)%4)
    open(f,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(s)+len(B))+struct.pack('<I4s',len(s),b'JSON')+s+struct.pack('<I4s',len(B),b'BIN\0')+bytes(B))
    print(f,'tris',total,'|',', '.join(say),'| KB',(28+len(s)+len(B))//1024,'picture',len(jpg)//1024,'joints',len(KEEP))
def face(t,box,n=(9,11),src='o_ranger.glb'):
    """The man's own face, seen from straight ahead: how deep it is, in a net, and what's on it, in the picture at t. box: x across (either side), y from, to."""
    _,_,_,M,im,_=load(A+src); H=M['Mannequin_Head']; P,U,T=H['P'],H['U'],H['T']; im=lin(np.asarray(im,float)/255); bx,y0,y1=box; x0,yy0,x1,yy1=t; K=3; w_,h_=(x1-x0)*K,(yy1-yy0)*K
    zb=np.full((h_,w_),-9.); col=np.zeros((h_,w_,3)); sx=(P[:,0]+bx)/(2*bx)*w_; sy=(y1-P[:,1])/(y1-y0)*h_; ih,iw=im.shape[:2]; skin=np.full((h_,w_),-9.)
    for a,b,c in T:
        X=sx[[a,b,c]]; Y=sy[[a,b,c]]; l,r=int(max(0,np.floor(X.min()))),int(min(w_,np.ceil(X.max())+1)); u_,d_=int(max(0,np.floor(Y.min()))),int(min(h_,np.ceil(Y.max())+1))
        if l>=r or u_>=d_: continue
        det=(Y[1]-Y[2])*(X[0]-X[2])+(X[2]-X[1])*(Y[0]-Y[2])
        if abs(det)<1e-9: continue
        gy,gx=np.mgrid[u_:d_,l:r]+.5; g=((Y[1]-Y[2])*(gx-X[2])+(X[2]-X[1])*(gy-Y[2]))/det; h=((Y[2]-Y[0])*(gx-X[2])+(X[0]-X[2])*(gy-Y[2]))/det; k=1-g-h; on=(g>=-1e-6)&(h>=-1e-6)&(k>=-1e-6); z=g*P[a,2]+h*P[b,2]+k*P[c,2]; on&=z>zb[u_:d_,l:r]+(-1e-5)
        if not on.any(): continue
        q=g[...,None]*U[a]+h[...,None]*U[b]+k[...,None]*U[c]; px=np.clip((q[...,0]*iw).astype(int),0,iw-1); py=np.clip((q[...,1]*ih).astype(int),0,ih-1); zb[u_:d_,l:r][on]=z[on]; col[u_:d_,l:r][on]=im[py,px][on]
        if U[a,0]<.5 and U[a,1]<.6667: s=skin[u_:d_,l:r]; s[on]=np.maximum(s[on],z[on])
    bad=zb<-5; near=col[~bad].reshape(-1,3); col[bad]=np.median(near,0); pic=col.reshape(yy1-yy0,K,x1-x0,K,3).mean((1,3)); from scipy.ndimage import maximum_filter,gaussian_filter
    z=np.where(skin>-5,skin,-.02); z=maximum_filter(z,(h_//16,w_//7)); z=gaussian_filter(z,h_/40); return z,(h_,w_),pic
