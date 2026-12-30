# the taller skeleton: same bones, same rest directions, other lengths. -> rig.blend, joints.json
import bpy, json, sys
from mathutils import Vector, Matrix
A='/home/user/LT-forms/assets/models/'
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=A+'a_mage.glb', bone_heuristic='BLENDER')
arm=[o for o in bpy.data.objects if o.type=='ARMATURE'][0]
for o in list(bpy.data.objects):
    if o.type!='ARMATURE': bpy.data.objects.remove(o,do_unlink=True)
print('WORLD',arm.matrix_world)
# scaled offsets from the parent: (glTF local) name -> absolute offset multiplier
K={'hips':2.27,'spine':0.72,'chest':0.62,'head':1.30,'upperarm':(0.80,1.42),'lowerarm':1.10,'wrist':0.93,'hand':0.75,'handslot':0.8,'upperleg':(0.52,0.35),'lowerleg':1.80,'foot':2.85,'toes':0.72}
bpy.context.view_layer.objects.active=arm; bpy.ops.object.mode_set(mode='EDIT')
eb=arm.data.edit_bones
old={b.name:(b.matrix.copy(),b.length,b.parent.name if b.parent else None) for b in eb}
new={}
def place(n):
    m,l,p=old[n]
    if not p: new[n]=m.copy(); return
    if p not in new: place(p)
    loc=(old[p][0].inverted()@m); t=loc.translation.copy(); base=n.split('.')[0]; k=K.get(base,1)
    if isinstance(k,tuple): t=Vector((t.x*k[0],t.y*k[1],t.z))
    else: t=t*k
    loc.translation=t; new[n]=new[p]@loc
for n in old: 
    if n not in new: place(n)
for b in eb: b.use_connect=False
for b in eb: b.matrix=new[b.name]
bpy.ops.object.mode_set(mode='OBJECT')
drop=[b.name for b in arm.data.bones if 'IK' in b.name or 'control' in b.name]
bpy.ops.object.mode_set(mode='EDIT')
for n in drop: eb.remove(eb[n])
KID={'upperarm':'lowerarm','lowerarm':'wrist','wrist':'hand','upperleg':'lowerleg','lowerleg':'foot','foot':'toes','hips':'spine','spine':'chest','chest':'head'}
for b in eb:
    a,_,s=b.name.partition('.'); c=KID.get(a); 
    if c: b.length=max(.02,(eb[c+('.'+s if s and c+'.'+s in eb else '')].head-b.head).length)
    elif a=='head': b.length=.3
    elif a=='hand': b.length=.12
    elif a=='toes': b.length=.07
    else: b.length=.05
bpy.ops.object.mode_set(mode='OBJECT')
J={b.name:[round(x,3) for x in (arm.matrix_world@b.head_local)] for b in arm.data.bones}
arm.name='Rig'; json.dump(J,open('joints.json','w'),indent=0)
for k,v in J.items(): print('J',k,v,[round(x,2) for x in (arm.matrix_world.to_3x3()@(arm.data.bones[k].tail_local-arm.data.bones[k].head_local)).normalized()])
bpy.ops.wm.save_as_mainfile(filepath='rig.blend')
