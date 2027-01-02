# python3 scripts/big/make.py [light|brute|warchief|snowchief|karrow] : Drakmoor's brute, an orc in hide and hammered iron (`light`: one of an army of them);
# and the big ones the hero can be: a chieftain, one from the snow under a white bear, and what ate Karrow.
import sys; from bigkit import *; import kit
WHO=next((a for a in sys.argv[1:] if a in('light','brute','warchief','snowchief','karrow')),'brute'); FULL=WHO!='light'; ORCS=WHO!='karrow'; ICE=WHO=='snowchief'; CHIEF=WHO=='warchief'; EATER=WHO=='karrow'; BRUTES=WHO in('light','brute'); hi=lambda r,c:RF.__setitem__(slice(None),[r,c] if FULL else [1,1])
C=lambda *a:np.array(a,float)
LOOK=dict(
  brute=dict(bone=C(.86,.70,.44),hide=C(.38,.24,.125),tone=(.235,.53,.135),pelt=C(.60,.52,.40),legs=C(.13,.108,.092),strap=C(.32,.135,.064),wrap=C(.215,.17,.125),boot=C(.115,.072,.049),iron=1.28),
  warchief=dict(bone=C(.90,.74,.48),hide=C(.50,.225,.070),tone=(.235,.56,.110),pelt=C(.50,.32,.17),legs=C(.17,.095,.060),strap=C(.44,.085,.040),wrap=C(.36,.25,.15),boot=C(.13,.070,.042),iron=1.9),
  snowchief=dict(bone=C(.92,.86,.72),hide=C(.17,.26,.54),tone=(.24,.48,.76),pelt=C(.93,.87,.74),legs=C(.070,.090,.20),strap=C(.36,.20,.11),wrap=C(.60,.54,.44),boot=C(.24,.19,.155),iron=1.7),
  karrow=dict(bone=C(.84,.70,.48),hide=C(.115,.055,.20),tone=(.86,.68,.44),pelt=C(.16,.070,.30),legs=C(.10,.050,.135),strap=C(.42,.035,.045),wrap=C(.70,.58,.40),boot=C(.085,.040,.105),iron=1.))[WHO if WHO!='light' else 'brute']
BONE,HIDE,TONE,ASH,SLATE,IR=[LOOK[k] for k in('bone','hide','tone','pelt','legs','iron')]
HAIRS=[(.030,.022,.020) if BRUTES else (.115,.058,.022) if CHIEF else (.50,.52,.56) if ICE else (.085,.040,.13),(.16,.045,.020),(.24,.22,.20),(.065,.036,.022)]
RED=(.55,.030,.016)
orc_face(0,TONE,(.05,.03,.02) if CHIEF else (.10,.13,.20) if ICE else HAIRS[0],scar=1 if BRUTES else 0,war=4 if CHIEF or ICE else 0,paintc=RED) if ORCS else skull_face(0,BONE)
if BRUTES: orc_face(1,(.150,.34,.165),HAIRS[1],paintc=(.42,.030,.020),war=3,lid=.66); orc_face(2,(.24,.43,.21),HAIRS[2],old=1.,lid=.62,iris=(1.6,1.5,1.0),scar=-1); orc_face(3,(.215,.44,.115),HAIRS[3],paintc=(.42,.030,.020),war=1)
for i,c in enumerate(HAIRS): paint((256+64*i,0,320+64*i,32),lambda u,v,c=c:((1.35-.8*v)*(1+.22*np.sin(u*60)))[...,None]*np.asarray(c))
HR=(256,0,320,32)
TC=paint((0,512,128,768),dyed(.088,.040,3,.12)); TB=paint((128,512,256,768),lambda u,v:(.085-.030*v)[...,None]*DYE)          # his side's: in the bottom left
def iron(u,v,hi=.27,lo=.13,edge=.07,dents=6,**k):
    hi,lo=hi*IR,lo*IR
    """Beaten out by hand: dented all over, dark in the corners, and its edge worn bright."""
    c=metal(u,v,hi,lo,edge,color=np.array([1,1,1.]),least=.062,most=.34*IR,rim=.34*IR**.5,**k); d=np.sin(u*dents*7+2*np.sin(v*9))*np.sin(v*dents*5+2*np.sin(u*11+1)); r=ss(np.abs(u-.5)*2+.25*np.sin(v*17),.80,1.05)*.40
    return np.clip(c*(1+.13*d)[...,None]*(1-r[...,None]),.062,1)*STEEL
gilt=lambda u,v,**k:gold(u,v,.62,.36,.07,**k)
def framed(u,v):
    """Hide, in a frame of iron, with studs along it."""
    m=(gilt if EATER else iron)(u,v,rivets=9); k=ss(np.maximum(np.abs(u-.5)*2*1.02,np.abs(v-.5)*2),.74,.77)[...,None]; q=np.hypot(((u*6)%1-.5)/6*2,((v*3)%1-.5)/3)*12; s=(ss(.30-q,0,.06)*(1-ss(np.abs(v-.5),.30,.32)))[...,None]; l=(HIDE*1.15 if CHIEF else HIDE*1.9 if EATER else C(.74,.72,.68))*((1.1-.4*v)*(1+.08*np.sin(u*37+4*np.sin(v*9))))[...,None]; l=l*(1-.35*ss(q,.3,.2)[...,None]*(1-s)); return np.where(k>.5,m,l*(1-s)+s*(GOLD*.6 if EATER else STEEL*.55))
TI=paint((256,32,512,160),(lambda u,v:iron(u,v,rivets=9)) if BRUTES else framed); TP=paint((256,160,384,256),(lambda u,v:gilt(u,v,rivets=5)) if EATER else lambda u,v:iron(u,v,.30,.14,.10,rivets=5)); TW=paint((384,160,512,256),(lambda u,v:gilt(u,v,lines=(.33,.66))) if EATER else lambda u,v:iron(u,v,.28,.13,.08,lines=(.33,.66)))
def quilt(u,v): q=np.minimum(np.abs(((u*9+v*5)%1)-.5),np.abs(((u*9-v*5)%1)-.5)); return ((1.10-.45*v)*(1-.45*np.exp(-((.5-q)/.05)**2)))[...,None]*HIDE*.80
def hide(u,v): n=.5+.5*np.sin(u*31+3*np.sin(v*7))*np.sin(v*19+2*np.sin(u*13)); e=ss(v,.90,.96); return ((1.15-.45*v)*(.88+.16*n)*(1+.35*e))[...,None]*HIDE
_q=np.random.RandomState(9).rand(3,64)*6.28
def pelted(u,v):
    """Long hair, lying down the way it grows, in tufts: pale at the ends of it."""
    a=u*6.283; n=sum(np.sin(a*f+_q[0,i]+1.3*np.sin(v*(3+i%4)*2+_q[1,i])) for i,f in enumerate((7,11,17,23,31,43,59)))/7; t=(v*4.2+.55*np.sin(a*5+2*n)+.35*np.sin(a*9+1))%1; return ((1.15-.35*v)*(.86+.44*n)*(.66+.50*ss(t,.15,.8)-.30*ss(t,.86,1)))[...,None]*ASH
TQ=paint((256,256,512,384),quilt); TH=paint((256,384,384,512),hide); TF=paint((384,384,512,512),pelted); TL=paint((256,512,384,576),lambda u,v:((1.1-.45*v)*(1-.35*ss(np.abs(v-.5)*2,.72,.95)))[...,None]*LOOK['strap'])
BLACK=(448,688,512,716)
TT=paint((384,512,512,640),lambda u,v:((1.15-.5*v)*(1-.50*(np.abs((v*7+.25*np.sin(u*6.28))%1-.5)>.43)))[...,None]*LOOK['wrap'])    # leg wraps
TD=paint((448,640,512,688),lambda u,v:((1.1-.5*v))[...,None]*LOOK['boot']); TR=paint((256,576,384,640),lambda u,v:((1.0-.3*v)*(.75+.25*np.sin((u*16+v*3)*6.28)))[...,None]*np.array([.36,.27,.16]))          # boots; rope
TO=paint((256,640,384,704),lambda u,v:(1.05-.45*v)[...,None]*BONE); TN=paint((384,640,448,720),lambda u,v:((1.1-.4*v)*(1-.3*((u*5)%1>.9)))[...,None]*SLATE); WHITE=(448,716,512,768); paint(WHITE,one([1,1,1])); paint(BLACK,one([.016,.016,.022] if not EATER else [.012,.006,.016]))
_t=page[int(FH+12):250,8:int(FW)-8].reshape(-1,3).mean(0); TS=paint((384,720,448,768),lambda u,v:(.42+.38*v)[...,None]*_t)   # his throat, in the shade of his jaw
# ---------------- head
f=2 if FULL else 1; orc_head(f,ORC if ORCS else BEAST)
if ORCS: ear(f)
hi(2,1)
for s in(1,-1)*ORCS:   # (out of the corners of his lower lip, and up)
    horn('Head',[[s*.058,2.088,.168],[s*.062,2.112,.190],[s*.070,2.146,.198],[s*.077,2.180,.188],[s*.079,2.204,.172]],(.019,.0195,.0165,.010,.0015),TO,hw,8 if FULL else 6)
    hi(1,1); q=np.array([.196,2.214,-.078])*[s,1,1]; tube('Head',[ring(q+[0,-.014,0],X,np.array([0,.8,.6]),.020,.020,6),ring(q+[s*.010,-.014,.004],X,np.array([0,.8,.6]),.013,.013,6)],[hw]*2,TP); hi(2,1)
# hair: cropped, over the top of him and down behind; and what there is at the crown in a knot, and out of that
k=19 if not FULL else 37; th=np.linspace(-1,1,k); line=np.interp(np.abs(th),[0,.14,.26,.34,.40,.47,.62,1.],[2.392,2.402,2.356,2.318,2.262,2.296,2.190,2.165]); R=np.linspace(0,15,121); SK3=skin_at(R[:,None],th[None]); rows=[]
for q in np.linspace(0,1,6 if not FULL else 8):
    r=[]
    for j in range(k): y=2.466+(line[j]-2.466)*q; col=SK3[:,j]; i=np.argsort(col[:,1],kind='stable'); p=np.array([np.interp(y,col[i,1],col[i,c]) for c in range(3)]); d=p-[0,2.27,-.03]; d/=np.linalg.norm(d); g=(1 if k<20 else np.cos(np.pi*j)); r.append(p+d*(.017 if q<.99 else -.003)*(1+.22*np.cos(np.pi*j)*(q>.4)))
    rows.append(r)
hi(1,1)
if BRUTES or ICE: sheet('Head',np.array(rows),HR,np.tile(hw,(len(rows),k,1)),mid=[0,2.25,-.03])
hi(2,2)
if CHIEF: crest(SK3,HR,TR)
if ICE: bear(SK3,TF,BLACK,TO,WHITE)
if EATER: horned(TO,HR,TP,f); cowl(SK3,TC)
if BRUTES: tube('Head',[ring([0,y,z],X,Z,r,r,8) for y,z,r in((2.455,-.085,.054),(2.480,-.090,.053),(2.508,-.100,.049),(2.536,-.112,.040))],[hw]*4,TR); hi(2,1)
for path,rad in() if not BRUTES else (([[0,2.520,-.108],[0,2.585,-.150],[0,2.575,-.235],[0,2.490,-.290],[0,2.400,-.295]],(.036,.066,.070,.048,.004)),([[.02,2.530,-.110],[.060,2.580,-.120],[.100,2.560,-.190],[.110,2.480,-.225]],(.030,.044,.036,.003)),([[-.02,2.530,-.110],[-.055,2.590,-.140],[-.090,2.570,-.215],[-.095,2.490,-.265]],(.030,.044,.036,.003))): horn('Head',path,rad,HR,hw,7 if FULL else 6)
# ---------------- throat, and the hide about it, lying out along his shoulders
hi(1,2); tube('Body',[ring([0,y,z],X,Z,a,b,12) for y,a,b,z in((1.93,.112,.120,-.010),(1.985,.108,.116,-.004),(2.035,.096,.110,.000),(2.10,.092,.108,.010))],[w(chest=1),w(chest=.7,neck=.3),w(neck=.75,head=.25),w(head=1)],TS)
P=[]
for y,dy,a,b,dz in((1.868,-.004,.268,.208,.004),(1.912,-.004,.270,.210,.004),(1.966,-.010,.226,.184,-.002),(1.996,-.030,.160,.150,-.010),(1.976,-.030,.120,.122,-.012)):
    r=ring([0,y,dz],X,Z,a,b,16 if FULL else 12,2.,bump=lambda q:1+(.05*np.cos((8 if FULL else 6)*q) if y<1.9 else 0)); c=(r[:,2]-dz)/b; r[:,1]+=dy*(c+1)/2; P.append(r)
tube('Body',P,[w(chest=1)]*5,TF)
# ---------------- trunk
n=16; sec=[(1.950,.110,.104,.0,2.),(1.928,.232,.158,.004,2.3),(1.880,.255,.196,.012,2.5),(1.78,.252,.212,.018,2.5),(1.67,.238,.206,.018,2.4),(1.56,.228,.190,.016,2.2),(1.46,.226,.180,.010,2.2)]
trunk(sec,TQ,n if FULL else 14); hi(2,2) 
slab2(sec,[(1.895,-.105,.105),(1.850,-.165,.165),(1.77,-.182,.182),(1.690,-.160,.160),(1.650,-.100,.100)],TI,9,.020,bulge=.016)
slab2(sec,[(1.628,-.100,.100),(1.580,-.142,.142),(1.530,-.126,.126)],TP,7,.016,bulge=.010)
slab2(sec,[(1.880,-.110,.110),(1.820,-.162,.162),(1.74,-.166,.166),(1.665,-.130,.130),(1.620,-.070,.070)],TI,9,.018,back=True,bulge=.018)
# (a hand, in his side's colour, pressed on the iron)
TOP=None
def dab(c,r,l,ang,m=7):
    d=np.array([np.sin(ang),np.cos(ang)]); q=np.linspace(0,2*np.pi,m+1)[:-1]; p=np.array(c)+np.outer(np.cos(q)*l,d)+np.outer(np.sin(q)*r,[d[1],-d[0]]); p=np.concatenate([p,[c]]); z=front_of(sec,p[:,0],p[:,1])+.020+.016*np.cos(1.45*p[:,0]/.178)*np.interp(p[:,1],[1.69,1.77,1.85],[.68,.95,.84])+.0065; add('Body',np.column_stack([p,z]),uv(TB,.5+0*p[:,0],.3+0*p[:,0]),np.tile(bodyW(p[:,1].mean()),(m+1,1)),[[m,(i+1)%m,i] for i in range(m)])
m=11 if FULL else 6
if BRUTES: dab((.0,1.752),.040,.036,0,m)
for x,y,l,a in() if not BRUTES else ((-.042,1.802,.026,-.42),(-.015,1.818,.030,-.12),(.015,1.816,.029,.14),(.040,1.800,.025,.42),(.056,1.756,.024,1.15)): dab((x,y),.0105,l,a,m-1)
hi(1,2); belt(.229,.190,TL,half=.050,fat=.020,n=n)
q=ring([0,1.49,0],X,Y,.060,.072,6 if not FULL else 16); mm=[0,1.49,0]; P=np.stack([(q-mm)*a+mm+[0,0,z] for a,z in((1.,.208),(.94,.228),(.80,.234),(.62,.228),(.56,.208))]); hi(1,1); sheet('Body',P,TP,np.tile(bodyW(1.49),(5,P.shape[1],1)),mid=[0,1.49,0],v=np.array([[c]*P.shape[1] for c in(.05,.97,.5,.97,.9)]))
# hide to his knees, in points; iron at the hips; cloth before and behind
hi(2,1); skirt([(1.462,.234,.194),(1.33,.262,.222),(1.20,.290,.250),(1.07,.300,.262)],TH,n=20 if FULL else 14,zig=.055)
# (Only his outside's drawn: so what can be seen up into, or round behind, has an inside of its own.)
hi(1,1); nh=20 if FULL else 14; P=[ring([0,y,0],X,Z,a,b,nh,2.2) for y,a,b in((1.072,.296,.258),(1.24,.262,.222),(1.34,.05,.05))]; P[0][1::2,1]-=.053; P=np.stack(P); sheet('Body',P,TH,np.tile(w(hips=1),(3,nh+1,1)),mid=np.array([0,1.2,0])); q_=parts['Body'][-1]; parts['Body'][-1]=(q_[0],q_[1],q_[2],q_[3][:,::-1]); hi(2,1)
hi(1,2)
for s in(1,-1): hip(s,[((1.462,.252),(1.345,.286)),((1.362,.276),(1.235,.312))],TD,w(hips=.8,**{('upperleg_l' if s>0 else 'upperleg_r'):.2}),reach=.80)
hi(1,1)
for s in(1,-1):
    for y,r in((1.370,.286),(1.262,.312)):
        for a in((-.62,-.2,.2,.62) if FULL else (-.45,.45)): d=np.array([s*np.cos(a),0,np.sin(a)]); spike('Body',np.array([0,y,0])+d*(r-.002),d,.017,.014,TP,w(hips=.8,**{('upperleg_l' if s>0 else 'upperleg_r'):.2}),6 if FULL else 4,3 if FULL else 2)
hi(2,2)
for s,foot in((1,.94),(-1,.98)):
    rows=[]
    for y,wd,z in((1.470,.085,.202),(1.33,.096,.242),(1.18,.104,.276),(1.05,.110,.290),(foot,.100,.296)): x=np.linspace(-1,1,5)*wd; rows.append(np.column_stack([x,np.full(5,y)+(.030*np.array([0,1,-.3,1.2,.1]) if y==foot else 0),s*(z-.10*(x/.30)**2+.004)]))
    sheet('Body',np.stack(rows),TC,np.tile(w(hips=1),(5,5,1)),mid=[0,1.2,0]); rf=RF[:]; RF[:]=[1,1]; sheet('Body',np.stack(rows)[:,[0,2,4] if FULL else [0,4]]-[0,0,s*.012],TC,np.tile(w(hips=1),(5,3 if FULL else 2,1)),mid=[0,1.2,s*3.]); RF[:]=rf
# ---------------- arms: bare to the elbow; iron and rope below
RF[0]=1; arm([(.12,.058,.064)]+([(.20,.088,.094)] if FULL else [])+[(.285,.106,.106),(.37,.101,.101),(.46,.086,.088),(.535,.080,.084),(.60,.092,.094),(.66,.088,.090),(.72,.076,.080)],SK if ORCS else TQ,n=10)
hi(1,2); arm([(.438,.090,.092),(.442,.100,.102),(.474,.097,.099),(.478,.084,.086)],TR,n=8 if FULL else 6)
arm([(.572,.088,.092),(.576,.106,.110),(.592,.106,.110),(.68,.102,.107),(.765,.088,.094),(.780,.090,.096),(.786,.068,.072)],TW,n=10)
hi(1,1)
for x in(.632,.712):
    for a in((.0,1.1,-1.1) if FULL else (.6,-.6)): d=np.array([0,np.sin(a+.9),np.cos(a+.9)*-1]); spike('ArmLeft',ax(x)+d*.096,d,.019,.036,TP,w(lowerarm_l=.8,roll_l=.2),6 if FULL else 5,3 if FULL else 2)
hi(1,2); fist(SK,TL,.96,n=6 if FULL else 5)
# ---------------- legs
hi(2,1); leg([(1.33,.104,.128,0),(1.18,.112,.126,0),(1.0,.104,.116,.004)]+([(.86,.090,.098,.006)] if FULL else [])+[(.74,.080,.088,.006),(.64,.084,.092,-.006)],TN,out=.006)
hi(1,2); leg([(.800,.084,.096,.006),(.792,.092,.110,.012),(.740,.096,.124,.022),(.688,.087,.104,.010),(.680,.080,.092,.006)],TW,n=8,out=.006)
hi(2,1); leg([(.690,.084,.092,0),(.55,.094,.112,-.012)]+([(.40,.088,.106,-.012)] if FULL else [])+[(.28,.080,.094,-.006)],TT,out=.006)
leg([(.360,.088,.102,-.008),(.335,.106,.122,-.008),(.250,.102,.116,-.004),(.150,.092,.108,.004)],TF,out=.004); leg([(.260,.070,.084,-.004),(.150,.074,.092,.004),(.050,.072,.086,.006)],TD,n=8,out=.004); hi(1,2); boot(TD,1.12,1.0,.004)
hi(1,2); nt=7 if FULL else 5; a=np.linspace(-1.5,1.5,nt); P=np.stack([np.column_stack([.0825+r*np.sin(a),np.full(nt,y),z+f_*np.cos(a)]) for y,r,z,f_ in((.004,.086,.165,.138),(.060,.088,.165,.134),(.100,.064,.160,.100),(.114,.006,.160,.012))]); sheet('LegLeft',P,TP,np.tile(w(toes_l=1),(4,nt,1)),mid=[.0825,.04,.15])
both()
# ---------------- his left shoulder's a slab of iron; the other's a hide
def plate():
    hi(2,2); P=shoulder(.100,.430,.205,TI,TQ,n=11 if FULL else 8,m=5,tall=1.08,lift=.010,shut=.27); hi(1,1)
    for a,x,r in((-.80,.235,.182),(.05,.235,.184),(.90,.235,.182),(.05,.345,.196))[:4 if FULL else 3]: d=np.array([.18,np.cos(a),np.sin(a)]); spike('ArmLeft',ax(x)+[0,.006,0]+d*[0,r-.006,r+.004],d,.027,.052,TP,w(chest=.3,clav_l=.15,upperarm_l=.55) if x<.3 else w(upperarm_l=1),8 if FULL else 6,3)
def pelt(): hi(2,2); shoulder(.095,.415,.165,TF,TQ,n=11 if FULL else 8,m=5,tall=1.10,lift=.004,shut=.24,bumps=lambda a,k:(.035*np.cos(5*a)*ss(k,.5,1))[:,None]); hi(1,1)
only('l',plate); only('r',plate if EATER else pelt)
if not BRUTES: mantle(TF if not EATER else TC)
if CHIEF or ICE: teeth(sec,TO)
enlarge(BRUTE); save(kit.A+{'light':'s_orc.glb','brute':'big_orc.glb'}.get(WHO,'big_'+WHO+'.glb'),'Soldier',stuff='orc',both=False)
