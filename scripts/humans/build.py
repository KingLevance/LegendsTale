# blender -b rig.blend -P build.py -- <astra script> <outdir> [shapes]
import bpy,sys,os,math,json,traceback
from mathutils import Vector,Matrix
src,out=sys.argv[sys.argv.index('--')+1:][:2]; os.makedirs(out,exist_ok=True)
SHAPES=(sys.argv[sys.argv.index('--')+3:] or ['fem','masc'])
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
for shape in SHAPES:
    before=set(bpy.data.objects); rest(); ns['build'](shape)
    made=[o for o in bpy.data.objects if o not in before and o.type=='MESH']
    for o in made: bind(o)
    kinds={o.name.split('.')[0]:o for o in made}
    for n,o in kinds.items(): o.data.calc_loop_triangles(); print('PIECE',shape,n,len(o.data.loop_triangles),'tris',[m.name for m in o.data.materials])
    ln=toon()
    for o in made: outline(o,ln)
    sets={'base':lambda n:n.startswith(('Body','Head','Hair_A')),'worn':lambda n:not n.startswith(('Hair_B','Hair_C')) }
    def show(k):
        for n,o in kinds.items(): o.hide_render=not sets[k](n)
    show('base')
    for i,y in enumerate((0,35,90,180)): shot(f'{out}/{shape}_1base{i}.png',y)
    shot(f'{out}/{shape}_2face.png',18,(0,0,J['head'][2]+.14),1.5,75,(420,640),0)
    pose('Running_A',.3); shot(f'{out}/{shape}_3run.png',60); pose('Unarmed_Idle',.2); shot(f'{out}/{shape}_3stand.png',25)
    if any(n.startswith('Wear') for n in kinds):
        show('worn'); pose('Idle',.2); shot(f'{out}/{shape}_4worn0.png',20); shot(f'{out}/{shape}_4worn1.png',160)
        pose('Running_A',.3); shot(f'{out}/{shape}_5run.png',60); pose('2H_Melee_Attack_Chop',.45); shot(f'{out}/{shape}_6atk.png',40); pose('Spellcast_Raise',.5); shot(f'{out}/{shape}_7cast.png',0)
    rest()
    for tag,h in (('B','Hair_B'),('C','Hair_C')):
        if h in kinds:
            for n,o in kinds.items(): o.hide_render=not n.startswith(('Body','Head',h))
            shot(f'{out}/{shape}_8{tag}.png',30,(0,0,J['head'][2]+.10),2.1,75)
            shot(f'{out}/{shape}_9{tag}.png',200,(0,0,J['head'][2]+.10),2.1,75)
    for o in made: bpy.data.objects.remove(o,do_unlink=True)
print('DONE')
