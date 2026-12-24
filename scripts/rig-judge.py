"""The judge: which of its vertices go with which bone, by how far each is from the parts along its own surface; and a small skeleton to move them."""
import bpy, sys, heapq, math
import numpy as np
from mathutils import Vector, Matrix
a=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
o=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.polygons))
bpy.context.view_layer.objects.active=o;o.select_set(True)
if o.parent:
    mw=o.matrix_world.copy();o.parent=None;o.matrix_world=mw
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for e in [e for e in bpy.data.objects if e is not o]: bpy.data.objects.remove(e,do_unlink=True)
P=np.array([tuple(v.co) for v in o.data.vertices]);G=np.stack([P[:,0],P[:,2],-P[:,1]],1)
key={};w=np.array([key.setdefault(tuple(np.round(p,4)),len(key)) for p in G]);W=len(key)
Q=np.zeros((W,3));Q[w]=G
adj=[set() for _ in range(W)]
for f in o.data.polygons:
    vs=[w[i] for i in f.vertices]
    for i in range(len(vs)):
        for j in range(i): 
            if vs[i]!=vs[j]: adj[vs[i]].add(vs[j]);adj[vs[j]].add(vs[i])
def geo(mask):
    d=np.full(W,9.0);h=[]
    for i in np.where(mask)[0]: d[i]=0;h.append((0.0,i))
    heapq.heapify(h)
    while h:
        dd,u=heapq.heappop(h)
        if dd>d[u]: continue
        for v in adj[u]:
            nd=dd+np.linalg.norm(Q[u]-Q[v])
            if nd<d[v]: d[v]=nd;heapq.heappush(h,(nd,v))
    return d
x,y,z=Q.T
near=lambda p,r:np.linalg.norm(Q-np.array(p),axis=1)<r
halo=(y>.66)&(np.abs(z+.095)<.03)&(np.hypot(x,y-.81)>.11)
lo=np.maximum(0,-.15-y)
body=(y<-.72)|((y<0)&(np.abs(x)<.15+.24*lo)&(z>-.02))|((np.abs(x)<.12)&(z>.02)&(y<.5))|((np.abs(x)<.13)&(y>.52)&~halo)
hs=near((-.395,.09,.25),.09);hh=near((.487,.505,.30),.09)
sl=hs|((x<-.235-.3*lo)&(x>-.42)&(y<-.12)&(y>-.6)&(z>.05));sr=hh|((x>.25+.3*lo)&(x<.45)&(y<-.12)&(y>-.6)&(z>.05))
wl=(x<-.5)&~hs&(y>-.7);wr=(x>.52)&(z<.18)&(y>-.7)
D={k:geo(m) for k,m in dict(b=body,wl=wl,wr=wr,al=sl,ar=sr).items()}
ss=lambda e0,e1,v:(lambda t:t*t*(3-2*t))(np.clip((v-e0)/(e1-e0),0,1))
# softest first: each part's share against whichever other is nearest
names=['b','wl','wr','al','ar'];M=np.stack([D[k] for k in names],1)
S=np.exp(-(M-M.min(1,keepdims=True))/0.035);S/=S.sum(1,keepdims=True)
B,WL,WR,AL,AR=S.T
bones={}
def add(n,v): bones[n]=v
chest=ss(-.05,.25,y);head=ss(.5,.6,y)*(np.abs(x)<.2)
hd=np.where(halo,1,head);
add('root',B*(1-chest)*(1-hd));add('chest',B*chest*(1-hd));add('head',B*hd)
for n,s,sg in(('wingS',WL,-1),('wingH',WR,1)):
    out=ss(.34,.66,x*sg);add(n,s*(1-out));add(n+'2',s*out)
# the sword's arm: upper, fore, and what hangs from it
fore=ss(-.2,-.33,x)*ss(.40,.22,y)
hang=ss(.13,-.12,y)*(1-near((-.395,.09,.25),.12))
add('armS',AL*(1-fore)*(1-hang));add('foreS',AL*fore*(1-hang));add('sleeveS',AL*hang)
hangH=ss(.25,-.05,y)
add('armH',AR*(1-hangH));add('sleeveH',AR*hangH)
if halo.sum(): 
    for n in bones: bones[n]=np.where(halo,1.0 if n=='head' else 0.0,bones[n])
at=dict(root=((0,-.95,0),None),chest=((0,0,0),'root'),head=((0,.55,.02),'chest'),wingS=((-.09,.36,-.13),'chest'),wingS2=((-.45,.45,-.12),'wingS'),wingH=((.09,.36,-.13),'chest'),wingH2=((.45,.45,-.12),'wingH'),
 armS=((-.16,.45,.02),'chest'),foreS=((-.29,.235,.12),'armS'),sleeveS=((-.31,.17,.13),'foreS'),armH=((.16,.45,.02),'chest'),sleeveH=((.36,.3,.12),'armH'),
 handS=((-.395,.09,.255),'foreS'),handH=((.487,.505,.30),'armH'))
arm=bpy.data.armatures.new('judge');ao=bpy.data.objects.new('judge_rig',arm);bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active=ao;bpy.ops.object.mode_set(mode='EDIT')
for n,(p,par) in at.items():
    b=arm.edit_bones.new(n);b.head=(p[0],-p[2],p[1]);b.tail=b.head+Vector((0,0,.08))
    if par:b.parent=arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
for n,v in bones.items():
    g=o.vertex_groups.new(name=n);vv=v[w]
    for i in np.where(vv>.02)[0]: g.add([int(i)],float(vv[i]),'REPLACE')
o.parent=ao;m=o.modifiers.new('a','ARMATURE');m.object=ao
print('SHARE',{n:round(float(v.sum())) for n,v in bones.items()},'halo',int(halo.sum()))
bpy.ops.export_scene.gltf(filepath=a[1],export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_animations=False,export_skins=True)
