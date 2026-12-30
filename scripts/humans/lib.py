import bpy, bmesh, math, numpy as np
from mathutils import Vector
F=np.float32
def ss(a,b,x):
    t=np.clip((x-a)/(b-a),0,1); return t*t*(3-2*t)
def smin(a,b,k):
    h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def curve(xs,ys):
    """a smooth curve through stations (monotone cubic)"""
    xs=np.array(xs,float); ys=np.array(ys,float)
    if xs[0]>xs[-1]: xs,ys=xs[::-1],ys[::-1]
    h=np.diff(xs); d=np.diff(ys)/h; m=np.zeros_like(ys); m[0],m[-1]=d[0],d[-1]
    for i in range(1,len(xs)-1): m[i]=0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i])
    def f(x):
        x=np.clip(x,xs[0],xs[-1]); i=np.clip(np.searchsorted(xs,x)-1,0,len(h)-1); t=(x-xs[i])/h[i]
        return ((2*t**3-3*t**2+1)*ys[i]+(t**3-2*t**2+t)*h[i]*m[i]+(-2*t**3+3*t**2)*ys[i+1]+(t**3-t**2)*h[i]*m[i+1])
    return f
def seg(X,Y,Z,a,b,ra,rb,s=(1,1,1)):
    a=np.array(a,float); b=np.array(b,float); d=b-a; q=(X-a[0],Y-a[1],Z-a[2]); t=np.clip((q[0]*d[0]+q[1]*d[1]+q[2]*d[2])/(d@d),0,1)
    v=[(q[i]-t*d[i])/s[i] for i in range(3)]; return (np.sqrt(v[0]**2+v[1]**2+v[2]**2)-(ra+(rb-ra)*t))*min(s)
def loft(u,v,w,lo,hi,A,Bn,Bp,cv,n=2.0):
    """along w from lo to hi: half width A(w) in u; in v from the middle cv(w), Bn the one way and Bp the other"""
    wc=np.clip(w,lo,hi); a=A(wc); q=v-cv(wc); b=np.where(q<0,Bn(wc),Bp(wc))
    r=(np.abs(u/a)**n+np.abs(q/b)**n)**(1/n); d=(r-1)*np.minimum(a,b); e=np.abs(w-wc); return np.where(e>0,np.sqrt(np.maximum(d,0)**2+e**2)+np.minimum(d,0)*0,d)
def nets(f,o,h):
    """a surface out of a field on a grid (surface nets)"""
    s=f<0; c=np.zeros(tuple(n-1 for n in f.shape),np.uint8)
    for i in (0,1):
        for j in (0,1):
            for k in (0,1): c+=s[i:f.shape[0]-1+i,j:f.shape[1]-1+j,k:f.shape[2]-1+k]
    idx=np.argwhere((c>0)&(c<8)); ids=-np.ones(c.shape,np.int64); ids[tuple(idx.T)]=np.arange(len(idx))
    acc=np.zeros((len(idx),3)); num=np.zeros(len(idx)); C=[(i,j,k) for i in (0,1) for j in (0,1) for k in (0,1)]
    for a in C:
        for ax in range(3):
            if a[ax]: continue
            b=list(a); b[ax]=1; fa=f[tuple((idx+a).T)]; fb=f[tuple((idx+b).T)]; m=(fa<0)!=(fb<0); t=np.where(m,fa/np.where(m,fa-fb,1),0)
            p=np.array(a,float)+np.outer(t,np.eye(3)[ax]); acc[m]+=p[m]; num[m]+=1
    V=(idx+acc/num[:,None])*h+np.array(o); Q=[]
    for ax in range(3):
        sl=[slice(1,-1)]*3; u,v=(ax+1)%3,(ax+2)%3; lo=[slice(1,-1)]*3; lo[ax]=slice(0,-1); hi=list(lo); hi[ax]=slice(1,None)
        A=s[tuple(lo)]; B=s[tuple(hi)]; e=np.argwhere(A!=B); fl=A[tuple(e.T)]; e=e+1; e[:,ax]-=1
        du=np.eye(3,dtype=int)[u]; dv=np.eye(3,dtype=int)[v]; q=np.stack([ids[tuple((e-du-dv).T)],ids[tuple((e-dv).T)],ids[tuple(e.T)],ids[tuple((e-du).T)]],1); q[~fl]=q[~fl][:,::-1]; Q.append(q)
    return V,np.concatenate(Q)
def field(fn,lo,hi,h):
    """fn(X,Y,Z), the same on both sides, worked out for one"""
    x=np.arange(0,hi[0]+h,h); y=np.arange(lo[1],hi[1]+h,h); z=np.arange(lo[2],hi[2]+h,h); X,Y,Z=np.meshgrid(x,y,z,indexing='ij'); f=fn(X,Y,Z)
    f=np.concatenate([f[:0:-1],f]); return nets(f,(-x[-1],y[0],z[0]),h)
def mesh(name,V,Q,mats,mi=None,smooth=True):
    me=bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in V],[],[tuple(int(i) for i in q) for q in Q]); o=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(o)
    for m in mats: me.materials.append(m)
    if mi is not None: me.polygons.foreach_set('material_index',np.asarray(mi,np.int32))
    me.polygons.foreach_set('use_smooth',[smooth]*len(me.polygons)); me.update(); return o
def pts(o):
    a=np.zeros(len(o.data.vertices)*3); o.data.vertices.foreach_get('co',a); return a.reshape(-1,3)
def put(o,P): o.data.vertices.foreach_set('co',P.ravel()); o.data.update()
def relax(o,n=2,k=.5):
    E=np.zeros(len(o.data.edges)*2,np.int64); o.data.edges.foreach_get('vertices',E); E=E.reshape(-1,2); P=pts(o); N=len(P); d=np.bincount(E.ravel(),minlength=N)
    for i in range(n):
        for s in (k,-k*1.03):
            S=np.stack([np.bincount(E[:,0],P[E[:,1],j],N)+np.bincount(E[:,1],P[E[:,0],j],N) for j in range(3)],1)/np.maximum(d,1)[:,None]; P=P+s*(S-P)
    put(o,P)
def fewer(o,tris):
    n=sum(len(p.vertices)-2 for p in o.data.polygons)
    if n<=tris: return
    m=o.modifiers.new('d','DECIMATE'); m.ratio=tris/n; apply(o); b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.dissolve_degenerate(b,edges=b.edges[:],dist=.0006); bmesh.ops.triangulate(b,faces=[f for f in b.faces if len(f.verts)>4]); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free()
def apply(o):
    dg=bpy.context.evaluated_depsgraph_get(); me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); old=o.data; n=old.name; o.modifiers.clear(); o.data=me; bpy.data.meshes.remove(old); me.name=n
def cut(o,co,no,keep=None,only=None):
    """a clean edge along a plane (keep: throw away what's on the far side of it, or not)"""
    b=bmesh.new(); b.from_mesh(o.data); g=[f for f in b.faces if not only or only(f.calc_center_median())]; g=g+list({e for f in g for e in f.edges})+list({v for f in g for v in f.verts}); bmesh.ops.bisect_plane(b,geom=g,plane_co=co,plane_no=no,clear_outer=keep is True,clear_inner=False); b.to_mesh(o.data); b.free(); o.data.update()
def drop(o,bad):
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.delete(b,geom=[f for f in b.faces if bad(f.calc_center_median())],context='FACES'); b.to_mesh(o.data); b.free(); o.data.update()
def paint(o,fn):
    """vertex colours, given linear rgb by fn(P) (n,3)"""
    P=pts(o); c=np.clip(fn(P),0,1); a=o.data.color_attributes.get('Col') or o.data.color_attributes.new('Col','FLOAT_COLOR','POINT'); a.data.foreach_set('color',np.concatenate([c,np.ones((len(P),1))],1).ravel().astype(F)); o.data.color_attributes.active_color=a
def hexc(h):
    c=np.array([int(h[i:i+2],16)/255 for i in (1,3,5)]); return np.where(c<=.04045,c/12.92,((c+.055)/1.055)**2.4)
def mixc(a,b,t): t=np.asarray(t)[...,None]; return a*(1-t)+b*t
MATS={}
def mat(name,rough=.75,metal=0,img=None):
    if name in MATS: return MATS[name]
    m=bpy.data.materials.new(name); m.use_nodes=True; n=m.node_tree.nodes; p=n['Principled BSDF']; p.inputs['Roughness'].default_value=rough; p.inputs['Metallic'].default_value=metal
    if img: t=n.new('ShaderNodeTexImage'); t.image=img; m.node_tree.links.new(t.outputs['Color'],p.inputs['Base Color'])
    else: t=n.new('ShaderNodeVertexColor'); t.layer_name='Col'; m.node_tree.links.new(t.outputs['Color'],p.inputs['Base Color'])
    MATS[name]=m; return m
def groups(o,W):
    for n,w in W.items():
        i=np.nonzero(w>.004)[0]
        if not len(i): continue
        g=o.vertex_groups.new(name=n)
        for j in i: g.add([int(j)],float(w[j]),'REPLACE')
def norm(W):
    s=sum(W.values()); return {k:v/np.maximum(s,1e-6) for k,v in W.items()}
def bodyw(P):
    x,y,z=P.T; ax=np.abs(x); W={}
    arm=ss(.085,.225,ax)*ss(1.30,1.43,z); leg=ss(1.0,.87,z)*(1-arm); tor=1-arm-leg
    a=ss(1.0,1.12,z); b=ss(1.23,1.35,z); c=ss(1.595,1.675,z); W['hips']=tor*(1-a); W['spine']=tor*a*(1-b); W['chest']=tor*b*(1-c); W['head']=tor*c
    e=ss(.39,.48,ax); w=ss(.645,.705,ax); h=ss(.712,.75,ax); k=ss(.61,.49,z); f=ss(.175,.10,z); t=ss(-.005,-.045,y)*f
    for s,m in (('.l',x>=0),('.r',x<0)):
        A=arm*m; W['upperarm'+s]=A*(1-e); W['lowerarm'+s]=A*e*(1-w); W['wrist'+s]=A*w*(1-h); W['hand'+s]=A*h
        L=leg*(ss(-.03,.03,x) if s=='.l' else ss(.03,-.03,x)); W['upperleg'+s]=L*(1-k); W['lowerleg'+s]=L*k*(1-f); W['foot'+s]=L*k*f*(1-t); W['toes'+s]=L*k*f*t
    return norm(W)
def edges(o):
    """its open edges, each as a loop of points and which way's outward there"""
    b=bmesh.new(); b.from_mesh(o.data); b.normal_update(); left={e for e in b.edges if len(e.link_faces)==1}; out=[]
    while left:
        e=left.pop(); s,v=e.verts; L=[s,v]
        while v is not s:
            n=[q for q in v.link_edges if q in left]
            if not n: break
            left.discard(n[0]); v=n[0].other_vert(v)
            if v is not s: L.append(v)
        if len(L)>8: out.append((np.array([tuple(q.co) for q in L]),np.array([tuple(q.normal) for q in L])))
    b.free(); return out
def even(P,N,step):
    """a loop of points at even steps, smoothed"""
    Q=np.vstack([P,P[:1]]); M=np.vstack([N,N[:1]]); d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(Q,axis=0),axis=1))]; n=max(12,int(d[-1]/step)); t=np.linspace(0,d[-1],n,endpoint=False); P=np.stack([np.interp(t,d,Q[:,i]) for i in range(3)],1); N=np.stack([np.interp(t,d,M[:,i]) for i in range(3)],1)
    for _ in range(2): P=.5*P+.25*(np.roll(P,1,0)+np.roll(P,-1,0))
    return P,N
def join(name,obs):
    """several made into one (their weights and colours with them)"""
    b=obs[0]
    with bpy.context.temp_override(active_object=b,object=b,selected_objects=obs,selected_editable_objects=obs): bpy.ops.object.join()
    b.name=name; b.data.name=name; return b
def tube(name,path,rx,ry,m,col,n=8,up=None,closed=False,taper=None):
    """something swept along a path: rx across it and ry off the surface (the way `up` says), at each of its points"""
    P=np.array(path,float); N=len(P); T=np.gradient(P,axis=0) if not closed else np.roll(P,-1,0)-np.roll(P,1,0); T/=np.linalg.norm(T,axis=1)[:,None]
    U=np.array(up,float) if up is not None else np.tile([0,0,1.],(N,1)); U=U-(U*T).sum(1)[:,None]*T; U/=np.maximum(np.linalg.norm(U,axis=1),1e-6)[:,None]; S=np.cross(T,U)
    rx=np.broadcast_to(rx,N); ry=np.broadcast_to(ry,N); a=np.arange(n)/n*2*np.pi
    V=(P[:,None]+S[:,None]*(rx[:,None]*np.cos(a))[...,None]+U[:,None]*(ry[:,None]*np.sin(a))[...,None]).reshape(-1,3); Q=[]
    for i in range(N if closed else N-1):
        j=(i+1)%N
        for k in range(n): l=(k+1)%n; Q.append((i*n+k,i*n+l,j*n+l,j*n+k))
    if not closed: Q.append(tuple(range(n))[::-1]); Q.append(tuple((N-1)*n+k for k in range(n)))
    o=mesh(name,V,Q,[m]); t=np.repeat(np.linspace(0,1,N),n); c=col(V,t) if callable(col) else np.tile(col,(len(V),1)); paint(o,lambda P:c); return o
def sheet(name,G,m,col,thick=.006,wrap=False,lining=None):
    """a cloth out of a grid of points (rows, columns), given some thickness"""
    R,C,_=G.shape; Q=[(i*C+j,i*C+(j+1)%C,(i+1)*C+(j+1)%C,(i+1)*C+j) for i in range(R-1) for j in range(C if wrap else C-1)]
    o=mesh(name,G.reshape(-1,3),Q,[m]); t=np.repeat(np.linspace(0,1,R),C); c=col(G.reshape(-1,3),t) if callable(col) else np.tile(col,(R*C,1)); paint(o,lambda P:c)
    if thick:
        s=o.modifiers.new('s','SOLIDIFY'); s.thickness=thick; s.offset=0; apply(o)
        if lining is not None:
            N=R*C; P=pts(o); q=P[:N]-P[N:2*N]; mid=G.reshape(-1,3); flip=((q*(mid-mid.mean(0)*[1,1,0]-mid*[0,0,1])).sum(1)).mean()>0; inn=np.arange(len(P))>=N if flip else np.arange(len(P))<N; a=o.data.color_attributes['Col']; k=np.zeros(len(P)*4,F); a.data.foreach_get('color',k); k=k.reshape(-1,4); k[inn,:3]=lining; a.data.foreach_set('color',k.ravel())
    return o
