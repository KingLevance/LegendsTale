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
waist=ss(-.22,.04,y);chest=ss(.04,.27,y);robe=[1-ss(a,b,y) for a,b in ((-.42,-.16),(-.68,-.42),(-.92,-.68))];head=ss(.5,.6,y)*(np.abs(x)<.2)
hd=np.where(halo,1,head);
# (its robe's a chain hung from its hips, so it trails behind it)
low=B*(1-waist)*(1-hd)
add('root',low*(1-robe[0]));add('robe1',low*robe[0]*(1-robe[1]));add('robe2',low*robe[1]*(1-robe[2]));add('robe3',low*robe[2])
add('waist',B*waist*(1-chest)*(1-hd));add('chest',B*chest*(1-hd));add('head',B*hd)
for n,s,sg in(('wingS',WL,-1),('wingH',WR,1)):
    out=ss(.3,.55,x*sg);end=ss(.58,.86,x*sg+.12*np.maximum(0,-y));add(n,s*(1-out));add(n+'2',s*out*(1-end));add(n+'3',s*out*end)
# the sword's arm: upper, fore, and what hangs from it
fore=ss(-.2,-.33,x)*ss(.40,.22,y)
hang=ss(.13,-.12,y)*(1-near((-.395,.09,.25),.12))
add('armS',AL*(1-fore)*(1-hang));add('foreS',AL*fore*(1-hang));deep=ss(-.12,-.42,y);add('sleeveS',AL*hang*(1-deep));add('sleeveS2',AL*hang*deep)
hangH=ss(.25,-.05,y)
foreH=ss(.30,.41,x);add('armH',AR*(1-hangH)*(1-foreH));add('foreH',AR*(1-hangH)*foreH);add('sleeveH',AR*hangH*(1-deep));add('sleeveH2',AR*hangH*deep)
if halo.sum(): 
    for n in bones: bones[n]=np.where(halo,1.0 if n=='head' else 0.0,bones[n])
at=dict(root=((0,-.12,0),None),robe1=((0,-.28,0),'root'),robe2=((0,-.55,0),'robe1'),robe3=((0,-.78,-.02),'robe2'),waist=((0,-.08,0),'root'),chest=((0,.15,-.01),'waist'),head=((0,.55,.02),'chest'),
 wingS=((-.09,.36,-.13),'chest'),wingS2=((-.4,.45,-.12),'wingS'),wingS3=((-.7,.36,-.12),'wingS2'),wingH=((.09,.36,-.13),'chest'),wingH2=((.4,.45,-.12),'wingH'),wingH3=((.7,.36,-.12),'wingH2'),
 armS=((-.16,.45,.02),'chest'),foreS=((-.29,.235,.12),'armS'),sleeveS=((-.31,.17,.13),'foreS'),sleeveS2=((-.32,-.2,.12),'sleeveS'),
 armH=((.16,.45,.02),'chest'),foreH=((.355,.33,.13),'armH'),sleeveH=((.34,.27,.12),'foreH'),sleeveH2=((.35,-.2,.1),'sleeveH'),
 handS=((-.395,.09,.255),'foreS'),handH=((.487,.505,.30),'foreH'))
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
