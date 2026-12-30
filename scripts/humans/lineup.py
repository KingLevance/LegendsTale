# blender -b rig.blend -P build.py -- <astra script> <outdir> [shapes]
import bpy,sys,os,math,json,traceback
from mathutils import Vector,Matrix
src,out=sys.argv[sys.argv.index('--')+1:][:2]; os.makedirs(out,exist_ok=True)
SHAPES=(None or sys.argv[sys.argv.index('--')+3:] or ['fem','masc'])
H=os.path.dirname(os.path.abspath(__file__)); rig=bpy.data.objects['Rig']; J=json.load(open(H+'/joints.json'))
ns={'bpy':bpy,'JOINTS':J,'__name__':'pieces'}
exec(compile(open(src).read(),src,'exec'),ns)
sys.path.insert(0,H); import clips
def refit():
    bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT'); eb=rig.data.edit_bones; M={b.name:b.matrix.copy() for b in eb}; at={b.name:ns['warp']([tuple(b.head)])[0] for b in eb}
    for b in eb: m=M[b.name]; m.translation=Vector(at[b.name]); b.matrix=m
    bpy.ops.object.mode_set(mode='OBJECT')
    for k in J: J[k]=[float(x) for x in at[k]]
refit()
sc=bpy.context.scene; sc.render.engine='CYCLES'; sc.cycles.samples=14; sc.cycles.use_denoising=False; sc.cycles.max_bounces=3
sc.view_settings.view_transform='Standard'; sc.render.threads_mode='FIXED'; sc.render.threads=2
w=bpy.data.worlds.new('w'); sc.world=w; w.use_nodes=True; w.node_tree.nodes['Background'].inputs[0].default_value=(.62,.68,.8,1); w.node_tree.nodes['Background'].inputs[1].default_value=.75
sc.cycles.transparent_max_bounces=6
def toon():
    ln=bpy.data.materials.new('Line'); ln.use_nodes=True; n=ln.node_tree.nodes; n.clear(); L=ln.node_tree.links.new; g=n.new('ShaderNodeNewGeometry'); e=n.new('ShaderNodeEmission'); e.inputs[0].default_value=(.035,.018,.05,1); tr=n.new('ShaderNodeBsdfTransparent'); mx=n.new('ShaderNodeMixShader'); ou=n.new('ShaderNodeOutputMaterial'); L(g.outputs['Backfacing'],mx.inputs[0]); L(e.outputs[0],mx.inputs[1]); L(tr.outputs[0],mx.inputs[2]); L(mx.outputs[0],ou.inputs[0])
    for m in list(bpy.data.materials):
        if m.name=='Line' or not m.use_nodes or 'Principled BSDF' not in m.node_tree.nodes or m.get('toon'): continue
        m['toon']=1; n=m.node_tree.nodes; L=m.node_tree.links.new; p=n['Principled BSDF']; src=p.inputs['Base Color'].links[0].from_socket; g=n.new('ShaderNodeNewGeometry'); d=n.new('ShaderNodeVectorMath'); d.operation='DOT_PRODUCT'; d.inputs[1].default_value=(-.44,-.62,.65); L(g.outputs['Normal'],d.inputs[0]); r=n.new('ShaderNodeValToRGB'); r.color_ramp.elements[0].position=.02; r.color_ramp.elements[0].color=(.60,.50,.74,1); r.color_ramp.elements[1].position=.16; r.color_ramp.elements[1].color=(1,1,1,1); L(d.outputs['Value'],r.inputs[0]); x=n.new('ShaderNodeMix'); x.data_type='RGBA'; x.blend_type='MULTIPLY'; x.inputs['Factor'].default_value=1; L(src,x.inputs['A']); L(r.outputs[0],x.inputs['B']); e=n.new('ShaderNodeEmission'); L([o for o in x.outputs if o.type=='RGBA'][0],e.inputs[0]); L(e.outputs[0],[q for q in n if q.type=='OUTPUT_MATERIAL'][0].inputs[0])
    return ln
def outline(o,ln):
    o.data.materials.append(ln); m=o.modifiers.new('ln','SOLIDIFY'); m.thickness=.0034 if not o.name.startswith('Head') else .0024; m.offset=1; m.use_rim=False; m.use_flip_normals=True; m.material_offset=20
    if 'ink' in o.vertex_groups: m.vertex_group='ink'; m.invert_vertex_group=True
s=bpy.data.lights.new('s','SUN'); s.energy=2.6; s.angle=.05; so=bpy.data.objects.new('s',s); so.rotation_euler=(math.radians(50),0,math.radians(-35)); sc.collection.objects.link(so)
cam=bpy.data.objects.new('c',bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera=cam
def shot(path,yaw,at=(0,0,.98),d=4.6,lens=62,res=(420,640),pitch=4):
    y=math.radians(yaw); p=math.radians(pitch); v=Vector((math.sin(y)*math.cos(p),-math.cos(y)*math.cos(p),math.sin(p)))*d
    cam.location=Vector(at)+v; cam.rotation_euler=(-v).to_track_quat('-Z','Y').to_euler(); cam.data.lens=lens
    sc.render.resolution_x,sc.render.resolution_y=res; sc.render.filepath=path; bpy.ops.render.render(write_still=True)
def bind(o):
    for m in list(o.modifiers):
        bpy.context.view_layer.objects.active=o
        try: bpy.ops.object.modifier_apply(modifier=m.name)
        except Exception as e: print('MOD',o.name,e)
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    b=o.get('bone')
    if o.vertex_groups and not b: o.modifiers.new('a','ARMATURE').object=rig; o.parent=rig; return
    if b:
        g=o.vertex_groups.new(name=b); g.add(range(len(o.data.vertices)),1,'REPLACE'); o.modifiers.new('a','ARMATURE').object=rig; o.parent=rig; return
    rig.select_set(True); bpy.context.view_layer.objects.active=rig
    bpy.ops.object.parent_set(type='ARMATURE_AUTO')
    bare=sum(1 for v in o.data.vertices if not v.groups); 
    if bare: print('BARE',o.name,bare,'of',len(o.data.vertices))
def pose(clip,frac): rest(); clips.pose(rig,clip,frac,J['hips'][2]/.406,True); bpy.context.view_layer.update()
def rest():
    if rig.animation_data: rig.animation_data.action=None
    for b in rig.pose.bones: b.matrix_basis=Matrix()

import lib
OLD=True
def clips_loc(c,f):
    import types; class_=[o for o in bpy.data.objects if o.type=='ARMATURE' and o is not rig][-1]; clips.pose(class_,c,f,1); return {}
WHO=[('fem','violet','rose','plum','A',1,'Idle',.2,1),('masc','ember','tan','flame','C',0,'Spellcast_Raise',.45,1),('fem','frost','pale','silver','B',0,'Cheer',.35,1),('masc','grove','deep','ink','C',1,'Idle_B',.3,1),('fem','night','tan','gold','A',0,'2H_Melee_Idle',.3,1),('masc','violet','pale','chestnut','A',0,'Unarmed_Idle',.3,0)]
ln=None
for i,(shape,look,skin,hair,h,hatted,clip,fr,robed) in enumerate(WHO):
    lib.MATS.clear(); before=set(bpy.data.objects); rest(); ns['wear'](shape,look,skin,hair); ns['build'](shape); made=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
    for o in list(made):
        n=o.name.split('.')[0]
        if (n.startswith('Hair_') and n!='Hair_'+h) or (n=='Wear_Hat' and not hatted) or (n=='Wear_Robe' and not robed): made.remove(o); bpy.data.objects.remove(o,do_unlink=True); continue
        bind(o)
    ln=toon()
    for o in made: outline(o,ln)
    pose(clip,fr); dg=bpy.context.evaluated_depsgraph_get()
    for o in made:
        me=bpy.data.meshes.new_from_object(o.evaluated_get(dg)); q=bpy.data.objects.new('L',me); q.location=((i-1.95)*.95,0,0); q.rotation_euler=(0,0,math.radians((2.5-i)*-7)); sc.collection.objects.link(q)
    for o in made: bpy.data.objects.remove(o,do_unlink=True)
bpy.data.worlds['w'].node_tree.nodes['Background'].inputs[0].default_value=(.50,.62,.74,1)
if OLD:
    before=set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath='/home/user/LT-forms/assets/models/a_mage.glb'); new=[o for o in bpy.data.objects if o not in before]; r2=[o for o in new if o.type=='ARMATURE'][0]; ln=toon(); r2.location=(-3.0,0,0); r2.rotation_mode='XYZ'; r2.rotation_euler=(0,0,math.radians(14))
    for n,q in clips_loc('Idle',.2).items():
        if n in r2.pose.bones: r2.pose.bones[n].matrix_basis=q
sc.cycles.samples=24; sc.render.threads=4
shot(out+'/lineup.png',0,(-.2,0,1.12),15.2,70,(2100,740),3)
print('DONE')
