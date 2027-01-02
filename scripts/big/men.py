# What every soldier's put together from: paint, four faces, and the pieces of him, each as thick as it's asked for.
from kit import *
X,Y,Z=np.eye(3); one=lambda c:(lambda u,v:np.ones(u.shape+(3,))*np.asarray(c,float))
GOLD=np.array([1,.52,.10]); DARKSTEEL=np.array([.80,.92,1.0])
# ---------------- paint
def metal(u,v,hi=.47,lo=.20,edge=.05,lines=(),rivets=0,color=STEEL,least=.075,most=.50,rim=.50):
    l=hi+(lo-hi)*v**1.2; l=l*(1-.25*ss(np.abs(u-.5)*2,.75,1)); e=ss(v,1-edge,1-edge*.5); l=l*(1-e)+rim*e
    for a in lines: l=l*(1-.75*np.exp(-((v-a)/.012)**2)); l=l+.2*hi*np.exp(-((v-a-.03)/.012)**2)
    if rivets: q=(u*rivets)%1-.5; r=np.hypot(q*.9/rivets*6,(v-(1-edge*2.2))*6); l=l*(1-.5*(r<.10))+.25*(r<.06)
    return np.clip(l,least,most)[...,None]*color
def black(u,v,hi=.135,lo=.060,edge=.06,**k): return metal(u,v,hi,lo,edge,color=np.array([.36,.74,1.08]),least=.045,most=.26,rim=.22,**k)
def gold(u,v,hi=.66,lo=.40,edge=.05,**k): return metal(u,v,hi,lo,edge,color=GOLD,least=.34,most=.80,rim=.78,**k)
def leather(u,v,hi=.34,lo=.17,color=LEATHER): l=hi+(lo-hi)*v; l=l*(1-.35*ss(np.abs(v-.5)*2,.72,.95)); return l[...,None]*color
def mail(u,v,hi=.17,lo=.09,n=22,m=16,least=.072): q=np.sin(u*n*2*np.pi+np.pi*(np.floor(v*m)%2))*np.sin(v*m*2*np.pi); return np.clip((hi+(lo-hi)*v)*(1+.22*q),least,.4)[...,None]*STEEL
def cloth(color,hi=1.,lo=.6,folds=5,deep=.10,hem=None,at=.93):
    color=np.asarray(color,float)
    def f(u,v):
        c=((hi+(lo-hi)*v)*(1+deep*np.cos(u*folds*2*np.pi)*ss(v,.05,.5)))[...,None]*color
        if hem is not None: k=ss(v,at-.01,at+.01)[...,None]; c=c*(1-k)+np.asarray(hem)*k
        return c
    return f
_r=np.random.RandomState(4)
def fur(color,hi=1.1,lo=.55,n=26):
    """Locks of it, a row over a row."""
    color=np.asarray(color,float); ph=_r.rand(40)
    def f(u,v): m=v*9; r=np.floor(m).astype(int)%40; k=m%1; s=np.abs(((u*n+ph[r])%1)-.5)*2; tip=ss(k+.55*s,.55,1.15); return ((hi+(lo-hi)*v)*(1.12-.55*tip))[...,None]*color
    return f
DYE=BLUE*.62; dyed=lambda hi=.085,lo=.030,folds=5,deep=.10,**k:cloth(DYE,hi,lo,folds,deep,**k)
# ---------------- four faces, in the top left: each has a quarter of it, with a strip of bare skin along the foot
FB=(.172,2.06,2.40); FW,FH,SKIN=int(128*KX),216,40; ZF,(hh,ww),BASE=face((0,0,FW,FH),FB)
gy,gx=np.mgrid[0:FH,0:FW]; FX=((gx+.5)/FW*2-1)*FB[0]; FY=FB[2]-(gy+.5)/FH*(FB[2]-FB[1]); EYE=(.070,2.226)
def line(pts,w_,soft=1.):
    """How near each dot's to a line through these places, 0..1 (both sides of his face)."""
    d=np.full(FX.shape,9.); ax_=np.abs(FX)
    for (a,b),(c,e) in zip(pts[:-1],pts[1:]): q=np.clip(((ax_-a)*(c-a)+(FY-b)*(e-b))/max((c-a)**2+(e-b)**2,1e-9),0,1); d=np.minimum(d,np.hypot(ax_-a-q*(c-a),FY-b-q*(e-b)))
    return np.exp(-(d/w_)**2)
def a_face(i,tone,brow,browc,lid=1.,iris=None,beard=None,beardc=None,old=0.,scar=False,thick=1.,angle=0.):
    from scipy.ndimage import map_coordinates
    # (an eye half shut's a harder eye: the picture's drawn in toward the line of it, above)
    k=np.exp(-((np.abs(FX)-EYE[0])/.050)**4)*np.exp(-((FY-EYE[1])/.045)**4); sy=FY+(FY-EYE[1])*(1/lid-1)*k; r=(FB[2]-sy)/(FB[2]-FB[1])*FH-.5; c=((FX/FB[0]+1)/2*FW-.5); f=np.stack([map_coordinates(BASE[...,q],[r,c],order=1,mode='nearest') for q in range(3)],-1)
    if iris is not None: l=f.mean(-1,keepdims=True); q=ss(f[...,2]/np.maximum(f[...,0],1e-4),1.0,1.25)[...,None]*(l<.6); f=f*(1-q)+l*np.asarray(iris)*q
    lum=f.mean(-1,keepdims=True); f=f*(1-(1-np.asarray(tone))*ss(lum,.10,.45)); ax_=np.abs(FX)
    def over(m,c_,a=.9): f[:]=f*(1-a*m[...,None])+np.asarray(c_)*a*m[...,None]
    def shade(m,a): f[:]=f*(1-a*m[...,None]*np.array([.75,1,1.05]))
    if old: shade(line([(.030,2.176),(.050,2.146),(.056,2.116)],.0042),.5*old); shade(line([(.044,2.190),(.070,2.181),(.098,2.190)],.0038),.5*old); shade(line([(.116,2.236),(.136,2.248)],.003)+line([(.119,2.224),(.140,2.223)],.003)+line([(.116,2.210),(.134,2.199)],.003),.45*old); shade(line([(0,2.334),(.07,2.338)],.0035)+line([(0,2.356),(.06,2.359)],.0035),.4*old); shade(line([(.013,2.262),(.011,2.284)],.003),.5*old); shade(np.exp(-((ax_-.100)/.022)**2-((FY-2.150)/.03)**2),.22*old)
    if beard:
        top=np.interp(ax_,[0,.045,.060,.085,.115,.150],[2.100,2.118,2.126,2.140,2.172,2.240]); full=ss(top-FY,-.004,.006); tache=np.exp(-((FY-(2.137-.20*np.maximum(ax_-.012,0)))/(.0085*(1-.35*ss(ax_,.03,.05))))**4)*(1-ss(ax_,.046,.056)); lips=np.exp(-(ax_/.034)**4-((FY-2.110)/.011)**4); m=np.maximum(full*(1-lips),tache)
        if beard=='goatee': m=np.maximum(np.exp(-(ax_/.026)**4)*ss(2.096-FY,0,.006),tache)
        g=1+.16*np.sin(ax_*520+FY*260+2*np.sin(FY*90)); over(np.clip(m,0,1)*(1 if beard!='stubble' else .38),np.asarray(beardc)*g[...,None] if beard!='stubble' else np.asarray(tone)*.10,.96)
    by=brow+.010*ss(ax_,.03,.085)-.014*ss(ax_,.085,.125)+angle*(ax_-.07); b=np.exp(-((FY-by)/(.0068*thick*(1-.5*ss(ax_,.07,.125))))**4)*ss(ax_,.022,.032)*(1-ss(ax_,.112,.125)); over(b,browc)
    if scar: q=np.exp(-(((FX+.088)*.94+(FY-2.215)*.34)/.0032)**2)*ss(FY,2.150,2.165)*(1-ss(FY,2.290,2.305)); over(q*(1-np.exp(-((FY-EYE[1])/.022)**4)),np.asarray(tone)*[.95,.62,.52],.8)
    x0,y0=(i%2)*FW,(i//2)*256; skin=np.asarray(tone)*np.median(BASE[int(FH*.60):int(FH*.72),int(FW*.3):int(FW*.38)],(0,1)); page[y0:y0+FH,x0:x0+FW]=f; page[y0+FH:y0+256,x0:x0+FW]=skin*.92
def four_faces(hair,beards=('','','full','stubble')):
    """Young; darker; old; and one who's been about. hair: what color each of them has."""
    dark=lambda c:np.asarray(c)*.55
    a_face(0,(.97,.84,.72),2.266,dark(hair[0]),beard=beards[0],beardc=hair[0]); a_face(1,(.50,.285,.165),2.266,dark(hair[1]),lid=.88,iris=(1.25,.75,.45),beard=beards[1],beardc=hair[1],thick=1.15)
    a_face(2,(.93,.76,.64),2.264,np.asarray(hair[2])*.85,lid=.74,iris=(.85,1.0,1.1),beard=beards[2],beardc=hair[2],old=1.,thick=1.5,angle=-.10); a_face(3,(.86,.60,.42),2.262,dark(hair[3]),lid=.74,iris=(.7,1.1,.7),beard=beards[3],beardc=hair[3],old=.35,scar=True,thick=1.6,angle=.16)
hw=w(head=1); SKINT=(0,FH,128,256)
def face_uv(P,m=1.5): u=(P[...,0]/FB[0]+1)/2*FW; v=(FB[2]-P[...,1])/(FB[2]-FB[1])*FH; return np.stack([np.clip(u,m,FW-m)/PW,np.clip(v,m,FH-m)/PH],-1)
def face_net(wide=.150,top=2.375,foot=2.075,n=(10,13),dark=None):
    nr,nc=n; xs=np.linspace(-1,1,nc); xs=np.sign(xs)*np.abs(xs)**.9*wide; ys=np.linspace(top,foot,nr); gx,gy=np.meshgrid(xs,ys); ix=np.clip(((gx+FB[0])/(2*FB[0])*(ww-1)).astype(int),0,ww-1); iy=np.clip(((FB[2]-gy)/(FB[2]-FB[1])*(hh-1)).astype(int),0,hh-1)
    P=np.stack([gx,gy,ZF[iy,ix]],-1); add('Head',P,face_uv(P),np.tile(hw,(nr*nc,1)),grid(nr,nc)[:,::-1])
    if dark is not None:
        for s,c in((1,-1),(-1,0)): e=P[1:-1,c]; o=np.column_stack([np.full(nr-2,s*(wide+.032)),ys[1:-1],np.full(nr-2,-.02)]); sheet('Head',np.stack([e,o]),dark,np.tile(hw,(2,nr-2,1)),mid=[0,2.25,-.1])
    return P
# ---------------- trunk
def bodyW(y): return chain(y,[(1.36,w(hips=1)),(1.56,w(hips=.35,spine=.65)),(1.72,w(spine=.45,chest=.55)),(1.84,w(chest=1))])
def trunk(sec,t,n=18,part='Body'): tube(part,[ring([0,y,dz],X,Z,a,b,n,e) for y,a,b,dz,e in sec],[bodyW(y) for y,*_ in sec],t)
def front_of(sec,x,y,back=False):
    ys=[s[0] for s in sec][::-1]; f=lambda k:np.interp(y,ys,[s[k] for s in sec][::-1]); a,b,dz,e=f(1),f(2),f(3),f(4); return dz+(-1 if back else 1)*b*np.maximum(1-np.abs(x/a)**e,0)**(1/e)
def belt(a,b,t,y=1.49,half=.045,n=18,fat=.016): tube('Body',[ring([0,y+h,.006],X,Z,a+f,b+f,n,2.2) for h,f in((half,0),(half*.78,fat),(-half*.78,fat+.004),(-half,0))],[bodyW(y)]*4,t)
def buckle(z0,t,y=1.49,s=1.,wide=1.): q=np.array([[-1,1],[1,1],[1,-1],[-1,-1],[-1,1]],float)*[wide,1]*np.array([s,s]); P=np.stack([np.column_stack([q*a,np.full(5,z0+d)]) for a,d in((.056,0),(.050,.016),(.031,.016),(.031,0))])+[0,y,0]; sheet('Body',P,t,np.tile(bodyW(y),(4,5,1)),flip=True,v=np.array([[.05]*5,[.1]*5,[.4]*5,[.5]*5]))
def skirt(rs,t,n=18,zig=0.,e=2.2,W=None):
    P=[ring([0,y,0],X,Z,a,b,n,e) for y,a,b in rs]
    if zig: P[-1][1::2,1]-=zig; 
    tube('Body',P,[w(hips=1) if W is None else W]*len(P),t)
def box(part,c,h,t,W,taper=1.,R=None):
    """A block: its middle, its half sizes."""
    R=np.eye(3) if R is None else R; q=np.array([[-1,1],[1,1],[1,-1],[-1,-1],[-1,1]],float); P=np.stack([np.column_stack([q[:,0]*h[0]*k,q[:,1]*h[1]*k,np.full(5,z*h[2])]) for z,k in((-1,1),(.6,1),(1,.8*taper))]); P=np.concatenate([P,np.zeros((1,5,3))+[0,0,h[2]]]); sheet(part,P@R.T+c,t,np.tile(W,(4,5,1)),mid=c)
# ---------------- arms (his left)
def armW(x): return chain(x,[(.10,w(chest=1)),(.17,w(chest=.55,clav_l=.25,upperarm_l=.2)),(.26,w(upperarm_l=1)),(.475,w(upperarm_l=1)),(.59,w(lowerarm_l=1)),(.68,w(lowerarm_l=.75,roll_l=.25)),(.84,w(roll_l=1)),(.89,w(roll_l=.5,hand_l=.5)),(.925,w(hand_l=1))])
ax=lambda x:np.array([x,np.interp(x,[.214,.532,.892],[1.916,1.901,1.900]),np.interp(x,[.214,.532,.892],[.006,.008,.036])])
def arm(rs,t,cap=(None,None),n=9,zig=0.):
    P=[ring(ax(x),Y,Z,a,b,n) for x,a,b in rs]
    if zig: P[-1][1::2,0]+=zig
    tube('ArmLeft',P,[armW(x) for x,*_ in rs],t,flip=True,cap=cap)
def lame(x0,x1,r0,r1,ws,t,reach=2.15,n=10,lip=.014,tall=1.06,lift=0.):
    a=np.linspace(-reach,reach,n); rows=[]
    for x,r in((x0,r0),(x0+(x1-x0)*.45,r0*.3+r1*.75),(x1,r1),(x1+.004,r1-lip)): c=ax(max(x,.214))*[0,1,1]+[x,lift,0]; rows.append(c+np.column_stack([0*a,r*np.cos(a),r*np.sin(a)*tall]))
    sheet('ArmLeft',np.stack(rows),t,np.tile(ws,(4,n,1)),mid=ax((x0+x1)/2))
def dome(x0,x1,r,ws,t,reach=2.0,n=11,m=5,tall=1.1,lift=0.,fat=1.,shut=.25):
    """A round shoulder piece, swelling out from his neck and shut again over his arm."""
    a=np.linspace(-reach,reach,n); rows=[]
    for k in np.linspace(0,1,m): s=np.sin(np.pi*(.10+k*(.90-shut)))**.6; x=x0+(x1-x0)*k; c=ax(max(x,.214))*[0,1,1]+[x,lift,0]; rows.append(c+np.column_stack([0*a,r*s*np.cos(a)*fat,r*s*np.sin(a)*tall]))
    sheet('ArmLeft',np.stack(rows),t,np.tile(ws,(m,n,1)),mid=ax((x0+x1)/2)); return np.stack(rows)
H=lambda x,y=0,z=0:np.array([x,1.893+y,.036+z]); hW=w(hand_l=1)
def glove(t,fat=1.,cuff=1.,cufft=None,long=0.):
    tube('ArmLeft',[ring(H(x),Y,Z,a*cuff,b*cuff,9) for x,a,b in((.795-long,.086,.092),(.790-long,.098,.104),(.875,.066,.074))]+[ring(H(.915),Y,Z,.048*fat,.060*fat,9)],[armW(.80),armW(.80),armW(.885),hW],cufft or t,flip=True)
    f=[(.905,-.004,.044,.056,2.4),(.955,-.010,.052,.066,2.8),(1.01,-.026,.060,.068,3.),(1.052,-.040,.050,.062,3.),(1.068,-.050,.030,.046,2.6)]
    tube('ArmLeft',[ring(H(x,y),Y,Z,a*fat,b*fat,10,e) for x,y,a,b,e in f],[hW]*5,t,flip=True,cap=(None,.006))
    tube('ArmLeft',[ring(H(*c),q1,q2,r*fat,r*fat,6) for c,r,q1,q2 in(((.945,-.01,.066*fat),.026,X,Y),((.975,-.045,.092*fat),.026,X,Y),((1.000,-.075,.080*fat),.020,X,Y))],[hW]*3,t,flip=False,cap=(None,.012))
# ---------------- legs (his left)
lg=lambda y:np.array([np.interp(y,[.176,.771,1.277],[.071,.090,.118]),y,np.interp(y,[.176,.771,1.277],[-.047,-.001,.009])])
def legW(y): return chain(-y,[(-1.30,w(hips=.5,upperleg_l=.5)),(-1.20,w(upperleg_l=1)),(-.85,w(upperleg_l=1)),(-.69,w(lowerleg_l=1)),(-.22,w(lowerleg_l=1)),(-.12,w(lowerleg_l=.35,foot_l=.65)),(-.08,w(foot_l=1))])
def leg(rs,t,cap=(None,None),n=10,out=0.,zig=0.):
    P=[ring(lg(y)+[out*ss(1.25-y,0,.3),0,z],X,Z,a,b,n) for y,a,b,z in rs]
    if zig: P[-1][1::2,1]-=zig
    tube('LegLeft',P,[legW(y) for y,*_ in rs],t,cap=cap)
def boot(t,fat=1.,toe=1.,out=0.):
    ft=lambda z,y,a,b:ring([.0715+out+.012*ss(z,0,.25),y,z],X,Y,a,b,10,2.5); bt=[(-.140,.060,.034,.050),(-.125,.066,.056,.066),(-.05,.082,.066,.082),(.05,.070,.072,.070),(.15,.050,.076,.050),(.225,.036,.060,.036),(.272,.024,.022,.022)]
    bt=[(z*(1 if z<.1 else toe),y*(1+(fat-1)*.6),a*fat,b*(1+(fat-1)*.6)) for z,y,a,b in bt]; fw=lambda z:chain(z,[(.09,w(foot_l=1)),(.20,w(toes_l=1))]); tube('LegLeft',[ft(z,y,a,b) for z,y,a,b in bt],[fw(z) for z,*_ in bt],t,flip=False,cap=(.01,.006))
def both(): mirror('ArmLeft','ArmRight'); mirror('LegLeft','LegRight')
# ---------------- cape
def cape(t,wide=(.225,.213,.233),top=1.935,foot=.80,neck=.150,d0=.190,d1=.070,d2=.15,nc=9,ks=(-.05,0,.10,.28,.5,.75,1),zig=0.,wave=3,deep=.016):
    a=np.linspace(-1,1,nc); rows=[]; Ws=[]
    for k in ks:
        y=top-(top-foot)*k; wd=neck if k<0 else wide[0]+(wide[1]-wide[0])*ss(k,.3,.7)+(wide[2]-wide[1])*ss(k,.7,1); d=-.150 if k<0 else -(d0+d1*ss(k,0,.25)+d2*k); z=d*(1-.22*a**2*ss(k,.05,.3)*(1-.75*ss(k,.35,.8)))+deep*np.cos(a*wave*np.pi)*ss(k,.05,.8)
        if k<0: z=d+.10*a**2
        rows.append(np.column_stack([a*wd,y-.045*a**2*(1-ss(k,-.02,.35))-.02*a**2*(k==1)+(zig*(np.arange(nc)%2) if k==1 else 0),z])); Ws.append(np.tile(chain(y,[(1.30,w(hips=1)),(1.60,w(spine=.6,hips=.4)),(1.80,w(chest=1))]),(nc,1)))
    sheet('Cape',np.stack(rows),t,np.stack(Ws),mid=[0,1.4,0])
def light(part,V,T,n,uvf,W):
    """Somebody else's mesh, with only so many corners left."""
    import fast_simplification as fs
    _,i=np.unique(np.round(V*2e4).astype(int),axis=0,return_index=True); _,inv=np.unique(np.round(V*2e4).astype(int),axis=0,return_inverse=True); v=V[i]; t=inv.ravel()[T]; t=t[(t[:,0]!=t[:,1])&(t[:,1]!=t[:,2])&(t[:,0]!=t[:,2])]
    p,f=fs.simplify(v.astype(np.float32),t.astype(np.int32),1-n/len(t),agg=4); p=p.astype(float); add(part,p,uvf(p),np.tile(W,(len(p),1)),f); return len(f)
