"""The reaper of Quiet Harvest, given what moves it: two arms (upper arm, forearm, hand, three joints to the fingers and two to the
thumb) and a jaw. (How it's bent over, and where its hands go, are worked out in the game: src/world/reaperprops.ts, which has the same
places for the joints as JOINTS here.) Its hood and its shoulders are rounded off, being cut coarse; and its mouth's cut open.
   blender -b -P scripts/rig-reaper.py -- <the whole model>.glb <out>.glb"""
import bpy, bmesh, math, sys
import numpy as np
from mathutils import Vector
a=sys.argv[sys.argv.index('--')+1:]
BACK=.06 # (how far it's put back, so that it's its shoulders that are over where it stands)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=a[0],merge_vertices=True)
o=max((o for o in bpy.data.objects if o.type=='MESH'),key=lambda o:len(o.data.polygons))
bpy.context.view_layer.objects.active=o;o.select_set(True)
mw=o.matrix_world.copy();o.parent=None;o.matrix_world=mw
bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
for e in [e for e in bpy.data.objects if e is not o]: bpy.data.objects.remove(e,do_unlink=True)
lo=min(v.co.z for v in o.data.vertices);hi=max(v.co.z for v in o.data.vertices)
for v in o.data.vertices: v.co=Vector((v.co.x,v.co.y+BACK*(hi-lo),v.co.z-lo))/(hi-lo)
# How light its picture is, at each corner of it: what's bone, and what's cloth.
nt=o.material_slots[0].material.node_tree
img=[n.image for n in nt.nodes if n.type=='TEX_IMAGE' and any(l.to_socket.name=='Base Color' for l in n.outputs[0].links)][0]
W,H=img.size;px=np.array(img.pixels[:]).reshape(H,W,4)[:,:,:3].mean(2)
bm=bmesh.new();bm.from_mesh(o.data);uv=bm.loops.layers.uv.active
light=lambda l:px[int(l[uv].uv.y%1*(H-1)),int(l[uv].uv.x%1*(W-1))]
pale=lambda v:sum(light(l) for l in v.link_loops)/max(1,len(v.link_loops))
# Its hood and its shoulders: every long edge of them in two, on the curve it's a chord of.
for long in (.022,.016):
    bm.normal_update()
    E=[e for e in bm.edges if e.calc_length()>long and all(v.co.z>.70 and abs(v.co.x)<.2 for v in e.verts) and not any(pale(v)>.36 for v in e.verts) and (len(e.link_faces)<2 or e.calc_face_angle(0)<1.1)]
    bmesh.ops.subdivide_edges(bm,edges=E,cuts=1,smooth=.8,use_only_quads=False)
    bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
# Its mouth: cut through between its teeth, and what's below that let go.
MOUTH=.857
skull=lambda v:pale(v)>.33 and abs(v.co.x)<.046 and .826<v.co.z<.9 and v.co.y<-.045
F=[f for f in bm.faces if any(skull(v) for v in f.verts)]
r=bmesh.ops.bisect_plane(bm,geom=F+list({e for f in F for e in f.edges})+list({v for f in F for v in f.verts}),plane_co=(0,0,MOUTH),plane_no=(0,0,1),dist=1e-5)
line=[e for e in r['geom_cut'] if isinstance(e,bmesh.types.BMEdge)]
bmesh.ops.split_edges(bm,edges=line)
bmesh.ops.triangulate(bm,faces=[f for f in bm.faces if len(f.verts)>3])
bm.verts.ensure_lookup_table();bm.verts.index_update()
# (below it: whatever's joined on under the cut)
jaw=set();todo=[v for v in bm.verts if abs(v.co.z-MOUTH)<1e-4 and v.co.y<-.045 and abs(v.co.x)<.046 and any(f.calc_center_median().z<MOUTH for f in v.link_faces) and all(f.calc_center_median().z<MOUTH for f in v.link_faces)]
while todo:
    v=todo.pop()
    if v in jaw or not(.822<v.co.z<MOUTH+1e-4 and v.co.y<-.04 and abs(v.co.x)<.05): continue
    if v.co.z<MOUTH-1e-4 and pale(v)<.25: continue
    jaw.add(v);todo+=[e.other_vert(v) for e in v.link_edges]
jaw={v.index for v in jaw}
bm.normal_update();bm.to_mesh(o.data);bm.free()
o.data.polygons.foreach_set('use_smooth',[True]*len(o.data.polygons))
P=np.array([tuple(v.co) for v in o.data.vertices]);G=np.stack([P[:,0],P[:,2],-P[:,1]],1)
ss=lambda e0,e1,v:(lambda t:t*t*(3-2*t))(np.clip((v-e0)/(e1-e0),0,1))
# The joints of its left arm (+x); the other's the same, over the other way.
J=dict(arm=(.13,.735,.0),fore=(.245,.605,-.018),hand=(.345,.484,.026),f1=(.404,.409,.044),f2=(.406,.367,.042),f3=(.397,.341,.035),t1=(.337,.450,.047),t2=(.328,.408,.060))
# Down the middle of each finger: from its knuckle to its end, joint by joint; and the bone back to the wrist.
FINGERS=[[(.36,.455,.052),(.39,.404,.083),(.388,.363,.081),(.381,.341,.075),(.373,.322,.068)],[(.37,.462,.043),(.395,.404,.062),(.402,.363,.057),(.395,.336,.048),(.383,.318,.038)],[(.38,.463,.025),(.41,.411,.033),(.412,.366,.029),(.402,.346,.023),(.39,.334,.012)],[(.385,.46,.008),(.42,.414,.004),(.418,.376,0),(.40,.362,-.007),(.385,.355,-.013)]]
THUMB=[(.345,.462,.045),(.334,.445,.048),(.329,.408,.06),(.333,.37,.065)]
def far(q,p0,p1):
    p0,p1=np.array(p0),np.array(p1);d=p1-p0;k=np.clip(((q-p0)@d)/(d@d),0,1);return np.linalg.norm(q-p0-k[:,None]*d,axis=1)
W0={}
for side,s in (('l',1),('r',-1)):
    q=G*[s,1,1];S0,E0,H0=(np.array(J[n]) for n in('arm','fore','hand'))
    d=(H0-S0)[:2];L=np.hypot(*d);d/=L;t=(q[:,:2]-S0[:2])@d;U=(E0-S0)[:2]@d
    inner=np.interp(q[:,1],[.30,.39,.45,.55,.65,.70,.76],[.26,.19,.17,.152,.132,.12,.12])
    into=ss(0,.02,q[:,0]-inner)*(q[:,1]>.30)
    up=into*ss(.02,.10,t);fo=ss(U-.045,U+.045,t)*into
    ha=((t>L+.004)&(q[:,0]>.3)&(q[:,1]<.505)&(q[:,1]>.3))*1.
    w=dict(arm=up*(1-fo),fore=up*fo*(1-ha),hand=ha)
    # Which bone of the hand it is.
    segs=[('hand',f[0],f[1]) for f in FINGERS]+[(f'f{j}',f[j],f[j+1]) for f in FINGERS for j in(1,2,3)]+[('hand',THUMB[0],THUMB[1]),('t1',THUMB[1],THUMB[2]),('t2',THUMB[2],THUMB[3]),('hand',(.335,.475,.045),(.375,.475,.02))]
    D=np.stack([far(q,p0,p1) for _,p0,p1 in segs],1);best=D.argmin(1)
    for n in('f1','f2','f3','t1','t2'): w[n]=np.zeros(len(q))
    for k,(n,_,_) in enumerate(segs):
        if n=='hand': continue
        m=(best==k)&(ha>0);w[n][m]=1;w['hand'][m]=0
    for n,v in w.items(): W0[n+'_'+side]=v
W0['jaw']=np.array([1. if i in jaw else 0. for i in range(len(G))])
W0['body']=np.clip(1-sum(W0.values()),0,1)
arm=bpy.data.armatures.new('reaper');ao=bpy.data.objects.new('reaper_rig',arm);bpy.context.scene.collection.objects.link(ao)
bpy.context.view_layer.objects.active=ao;bpy.ops.object.mode_set(mode='EDIT')
for n in W0:
    p=(0,0,0) if n=='body' else (0,.878,.06) if n=='jaw' else tuple(np.array(J[n[:-2]])*[1 if n[-1]=='l' else -1,1,1])
    b=arm.edit_bones.new(n);b.head=(p[0],-p[2],p[1]);b.tail=b.head+Vector((0,0,.05))
bpy.ops.object.mode_set(mode='OBJECT')
for n,v in W0.items():
    g=o.vertex_groups.new(name=n)
    for i in np.where(v>.02)[0]: g.add([int(i)],float(v[i]),'REPLACE')
o.parent=ao;m=o.modifiers.new('a','ARMATURE');m.object=ao
# (Only its colours: the rest of its material isn't used.)
mat=o.material_slots[0].material;bs=[n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'][0]
for l in list(mat.node_tree.links):
    if l.to_node==bs and l.to_socket.name!='Base Color': mat.node_tree.links.remove(l)
    elif l.to_node!=bs and l.to_node.type!='OUTPUT_MATERIAL' and l.from_node.type=='TEX_IMAGE' and l.from_node.image!=img: mat.node_tree.links.remove(l)
print('KEPT',len(o.data.vertices),len(o.data.polygons),{n:round(float(v.sum())) for n,v in W0.items()})
bpy.ops.export_scene.gltf(filepath=a[1],export_format='GLB',export_image_format='JPEG',export_jpeg_quality=90,export_animations=False,export_skins=True)
