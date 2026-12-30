# blender -b rig.blend -P made.py -- human.py <outdir>    the made figure, set on the game's skeleton
import sys
b=open('build.py').read(); exec(b[:b.index("for shape in SHAPES:")].replace("\nrefit()\n","\n"))
import numpy as np,bmesh
from lib import ss,groups,pts,put
A3=lambda *v:np.array(v,float)
bpy.ops.import_scene.gltf(filepath=H+'/ref/body.glb'); src=[o for o in bpy.context.selected_objects if o.type=='MESH'][0]; src.parent=None
bm=bmesh.new(); bm.from_mesh(src.data); bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=1e-5); bm.to_mesh(src.data); bm.free(); src.data.validate()
P=pts(src).astype(float); P=np.array([tuple(src.matrix_world@Vector(p)) for p in P]) if src.matrix_world!=Matrix() else P; P[:,2]+=.95; src.matrix_world=Matrix()
# where the joints are in it, as it stands (its arms down and out)
SH0,EL,WR,HA=A3(.160,.040,1.452),A3(.308,.047,1.268),A3(.450,.012,1.118),A3(.492,-.012,1.060)
def legs(P):
    """slimmer, and a little longer, from the hip down"""
    P=P.copy(); z=P[:,2]; k=1-.10*ss(.97,.78,z)*ss(.02,.16,z); s=np.sign(P[:,0]); low=(z<1.0)&(np.abs(P[:,0])<.23)&~((np.abs(P[:,0])>.19)&(z>.80)); cx=np.interp(z,[.0,.10,.26,.42,.55,.75,.98],[.106,.103,.108,.109,.100,.100,.095]); cy=np.interp(z,[.0,.10,.26,.42,.55,.75,.98],[.03,.030,.050,.050,.004,-.006,-.004])
    x=s*(cx+(np.abs(P[:,0])-cx)*k); y=cy+(P[:,1]-cy)*k; P[low,0]=x[low]; P[low,1]=y[low]; P[:,2]=np.interp(z,[0,.10,.95,3],[0,.10,.95*1.065-.0065,3+.95*.065-.0065]); return P
up=.95*.065-.0065
P=legs(P); SH0,EL,WR,HA=[q+A3(0,0,up) for q in (SH0,EL,WR,HA)]
def turn(a,b):
    a=a/np.linalg.norm(a); return np.array(Vector(a).rotation_difference(Vector(b)).to_matrix())
la,lf,lh=np.linalg.norm(EL-SH0),np.linalg.norm(WR-EL),np.linalg.norm(HA-WR); X=A3(1,0,0)
Tj={'SH':SH0,'EL':SH0+X*la,'WR':SH0+X*(la+lf),'HA':SH0+X*(la+lf+lh)}
R1,R2,R3=turn(EL-SH0,X),turn(WR-EL,X),turn(HA-WR,X)
def weigh(P):
    """which bones each point goes with, from where it is in the figure as it stands"""
    Q=P.copy(); Q[:,0]=np.abs(Q[:,0]); x,y,z=P.T; ax=Q[:,0]; W={}
    s=[(Q-a)@((b-a)/np.linalg.norm(b-a)) for a,b in ((SH0,EL),(EL,WR),(WR,HA))]; d=(EL-SH0)/la; r=Q-SH0; t=np.clip(r@d,0,la+.6); off=np.linalg.norm((r-t[:,None]*d)[:,[0,2]],axis=1); near=np.where(ax>.205,1,ss(.112,.066,off))
    arm=ss(-.050,.062,s[0])*near*(z>.85)*(ax>.05); leg=ss(1.075,.955,z)*(1-arm)*(ax<.24); tor=1-arm-leg
    a=ss(1.06,1.17,z); b=ss(1.25,1.37,z); c=ss(1.585,1.655,z); W['hips']=tor*(1-a); W['spine']=tor*a*(1-b); W['chest']=tor*b*(1-c); W['head']=tor*c
    e=ss(-.040,.040,s[1]); w=ss(-.026,.026,s[2]); h=ss(-.012,.03,s[2]-lh); kn=J['lowerleg.l'][2]; k=ss(kn+.065,kn-.065,z); f=ss(.155,.085,z); g=ss(-.045,-.080,y)*f
    for S,m in (('.l',x>=0),('.r',x<0)):
        A=arm*m; W['upperarm'+S]=A*(1-e); W['lowerarm'+S]=A*e*(1-w); W['wrist'+S]=A*w*(1-h); W['hand'+S]=A*h
        L=leg*(ss(-.012,.012,x) if S=='.l' else ss(.012,-.012,x)); W['upperleg'+S]=L*(1-k); W['lowerleg'+S]=L*k*(1-f); W['foot'+S]=L*k*f*(1-g); W['toes'+S]=L*k*f*g
    n=sum(W.values()); return {k:v/np.maximum(n,1e-6) for k,v in W.items()}
def joints():
    hz=1.005+up*.0; J.update({'hips':[0,.0,1.02],'spine':[0,.0,1.15],'chest':[0,.005,1.335],'head':[0,.02,1.60+up*.6]})
    for S,s in (('.l',1),('.r',-1)):
        for n,k in (('upperarm','SH'),('lowerarm','EL'),('wrist','WR'),('hand','HA')): q=Tj[k]; J[n+S]=[q[0]*s,q[1],q[2]]
        q=Tj['HA']; J['handslot'+S]=[(q[0]+.055)*s,q[1],q[2]-.040]
        for n,q in (('upperleg',(.095,.0,1.03)),('lowerleg',(.104,.0,.572)),('foot',(.104,.040,.105)),('toes',(.106,-.055,.035))): J[n+S]=[q[0]*s,q[1],q[2]]
joints()
bpy.context.view_layer.objects.active=rig; bpy.ops.object.mode_set(mode='EDIT'); eb=rig.data.edit_bones; M={b.name:b.matrix.copy() for b in eb}
for b in eb: m=M[b.name]; m.translation=Vector(J[b.name]); b.matrix=m
bpy.ops.object.mode_set(mode='OBJECT')
W=weigh(P); near=lambda q,s:q*[s,1,1]
V=np.zeros_like(P); flip=A3(-1,1,1)
for n,w in W.items():       # stood with its arms straight out, which is how the skeleton is at rest
    s=-1 if n.endswith('.r') else 1; q=P*[s,1,1]; k=n.split('.')[0]
    if k=='upperarm': q=(q-SH0)@R1.T+Tj['SH']
    elif k=='lowerarm': q=(q-EL)@R2.T+Tj['EL']
    elif k in ('wrist','hand'): q=(q-WR)@R3.T+Tj['WR']
    V+=w[:,None]*(q*[s,1,1])
put(src,V); groups(src,W); src.name='Figure'
im=[n.image for m in src.data.materials for n in m.node_tree.nodes if n.type=='TEX_IMAGE'][0]
def fewer(o,t):
    o.data.calc_loop_triangles(); m=o.modifiers.new('d','DECIMATE'); m.ratio=t/len(o.data.loop_triangles); bpy.context.view_layer.objects.active=o; bpy.ops.object.modifier_apply(modifier=m.name)
import os; exec(open('parts.py').read()) if os.path.exists('parts.py') and '--parts' in sys.argv else fewer(src,18000)
show=[o for o in bpy.data.objects if o.type=='MESH' and o.vertex_groups]
for o in show:
    o.modifiers.new('a','ARMATURE').object=rig; o.data.calc_loop_triangles(); print('PIECE',o.name,len(o.data.loop_triangles))
    for p in o.data.polygons: p.use_smooth=True
ln=toon(); [outline(o,ln) for o in show]
if '--save' in sys.argv: bpy.ops.wm.save_as_mainfile(filepath=out+'/made.blend')
rest(); shot(out+'/0.png',0,(0,0,1.0),4.9); 
for i,(c,f,y) in enumerate((('Idle',.2,20),('Idle',.2,160),('Running_A',.3,60),('2H_Melee_Attack_Chop',.45,40),('Spellcast_Raise',.5,0),('Unarmed_Idle',.2,25))): pose(c,f); shot(out+f'/{i+1}.png',y,(0,0,1.0))
print('DONE')
