"""The judge, cut down to what's carved of it: its head and neck, its breast down to its belt, and its two fists. (Its wings, its
robe, its sleeves, the ring behind its head and the ends of its blindfold are all made and moved in the game: plumage.ts, robe.ts and
props17.ts.) Given a small skeleton: waist, chest, neck and head, and a bone for each fist, which goes where it's put.
   blender -b -P scripts/rig-judge.py -- <the whole model>.glb assets/models/m_judge.glb"""
import bpy, bmesh, math, sys
import numpy as np
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0])
o=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.polygons))
o.modifiers.clear();o.vertex_groups.clear()
bpy.context.view_layer.objects.active=o;o.select_set(True)
mw=o.matrix_world.copy();o.parent=None;o.matrix_world=mw
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for e in [e for e in bpy.data.objects if e is not o]: bpy.data.objects.remove(e,do_unlink=True)
def at():
    P=np.array([tuple(v.co) for v in o.data.vertices]);return np.stack([P[:,0],P[:,2],-P[:,1]],1)
G=at();x,y,z=G.T
near=lambda p,r:np.linalg.norm(G-np.array(p),axis=1)<r
FISTS=dict(handS=(-.395,.09,.25),handH=(.487,.505,.30))
fist={n:near(p,.1) for n,p in FISTS.items()}
ax=np.abs(x)
ring=(y>.66)&(np.abs(z+.095)<.035)&(np.hypot(x,y-.81)>.105)
# (the ends of its blindfold go down behind it to its shoulders)
tails=(y>.44)&(y<.72)&((ax>.085)|(z<-.055))&~((y<.52)&(z>-.1)&(ax<.19))
wide=np.where(y<.40,.150,.185)
keep=(y>.165)&(ax<wide)&((z>np.where(y<.36,-.01,-.045))|(y>.52))&~ring&~tails
for m in fist.values(): keep=keep|m
bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm,geom=[f for f in bm.faces if not all(keep[v.index] for v in f.verts)],context='FACES')
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
# (what's left hanging in the air by itself: scraps of wing and sleeve)
bm.verts.ensure_lookup_table();spot={}
for v in bm.verts: spot.setdefault(tuple(round(c,4) for c in v.co),[]).append(v)
seen=set();lumps=[]
for v in bm.verts:
    if v in seen: continue
    lump=[];todo=[v];seen.add(v)
    while todo:
        u=todo.pop();lump.append(u)
        for w in [e.other_vert(u) for e in u.link_edges]+spot[tuple(round(c,4) for c in u.co)]:
            if w not in seen: seen.add(w);todo.append(w)
    lumps.append(lump)
lumps.sort(key=len,reverse=True);print('LUMPS',[len(l) for l in lumps][:12])
bmesh.ops.delete(bm,geom=[v for l in lumps if len(l)<60 for v in l],context='VERTS')
# (Within, where its sleeves and its wings came off it: a plain dark back to it, a little inside the rest.)
uv=bm.loops.layers.uv.active;dark=None
for f in bm.faces:
    c=f.calc_center_median()
    if .3<c.z<.34 and .08<abs(c.x)<.11 and c.y<-.15: dark=f.loops[0][uv].uv.copy();break
print('DARK',dark)
rings=[(.166,.128,.135,.08),(.25,.114,.128,.08),(.36,.14,.13,.08),(.44,.158,.105,.07),(.49,.105,.075,.055),(.53,.05,.045,.045)];N=18;last=None
for h,rx,rz,cz in rings:
    row=[bm.verts.new((math.sin(i/N*math.tau)*rx,-(cz+(lambda c:c*(.72 if c>0 else 1))(math.cos(i/N*math.tau))*rz),h)) for i in range(N)]
    if last:
        for i in range(N):
            f=bm.faces.new((last[i],last[(i+1)%N],row[(i+1)%N],row[i]));f.smooth=True
            for l in f.loops: l[uv].uv=dark
    last=row
bm.normal_update();bm.to_mesh(o.data);bm.free()
G=at();x,y,z=G.T
fist={n:near(p,.12) for n,p in FISTS.items()}
ss=lambda e0,e1,v:(lambda t:t*t*(3-2*t))(np.clip((v-e0)/(e1-e0),0,1))
chest,neck,head=ss(.19,.36,y),ss(.47,.56,y),ss(.55,.64,y)
bones=dict(waist=1-chest,chest=chest*(1-neck),neck=neck*(1-head),head=head)
for n,m in fist.items():
    for k in bones: bones[k]=np.where(m,0,bones[k])
    bones[n]=m*1.0
places=dict(waist=((0,.17,0),None),chest=((0,.28,-.01),'waist'),neck=((0,.5,0),'chest'),head=((0,.6,.02),'neck'),handS=((-.395,.09,.255),'waist'),handH=((.487,.505,.30),'waist'))
arm=bpy.data.armatures.new('judge');ao=bpy.data.objects.new('judge_rig',arm);bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active=ao;bpy.ops.object.mode_set(mode='EDIT')
for n,(p,par) in places.items():
    b=arm.edit_bones.new(n);b.head=(p[0],-p[2],p[1]);b.tail=b.head+Vector((0,0,.08))
    if par:b.parent=arm.edit_bones[par]
bpy.ops.object.mode_set(mode='OBJECT')
for n,v in bones.items():
    g=o.vertex_groups.new(name=n)
    for i in np.where(v>.02)[0]: g.add([int(i)],float(v[i]),'REPLACE')
o.parent=ao;m=o.modifiers.new('a','ARMATURE');m.object=ao
print('KEPT',len(o.data.vertices),len(o.data.polygons),{n:round(float(v.sum())) for n,v in bones.items()})
bpy.ops.export_scene.gltf(filepath=a[1],export_format='GLB',export_image_format='JPEG',export_jpeg_quality=85,export_animations=False,export_skins=True)
