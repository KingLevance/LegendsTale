# The soldiers' own kit, and a big man made of what it makes (see ../big-man.py); and an orc's face and head.
import men; from men import *; import importlib.util as _iu, os
_sp=_iu.spec_from_file_location('bigman',os.path.join(os.path.dirname(os.path.abspath(__file__)),'../big-man.py')); _bm=_iu.module_from_spec(_sp); _sp.loader.exec_module(_bm); warp,BRUTE,MAN,warpN,binds=_bm.warp,_bm.BRUTE,_bm.MAN,_bm.warpN,_bm.binds
def enlarge(k=MAN):
    for part,ls in parts.items(): parts[part]=[(warp(P,k,1. if part=='Head' else None),U,W,T) for P,U,W,T in ls]
    new=binds({n:BIND[n] for n in NAMES},k)
    for n in KEEP:
        p=PARENT.get(n)
        if p in new: NODE[n]['translation']=(np.linalg.inv(new[p])@new[n])[:3,3].tolist()
    BIND.update(new)
def only(side,f):
    """f's pieces of an arm (told for his left), on one side of him only."""
    was=parts.get('ArmLeft',[]); parts['ArmLeft']=[]; f(); mine=parts['ArmLeft']; parts['ArmLeft']=was
    if side=='l': parts['ArmLeft']=was+mine
    else:
        keepr=parts.get('ArmRight',[]); parts['ArmLeft']=mine; mirror('ArmLeft','ArmRight'); parts['ArmLeft']=was
def spike(part,c,d,r,l,t,W,n=6,rows=3):
    d=np.asarray(d,float); d/=np.linalg.norm(d); a=np.cross(d,Y if abs(d[1])<.9 else X); a/=np.linalg.norm(a); b=np.cross(d,a); tube(part,[ring(np.asarray(c)+d*l*q,a,b,r*(1-q)**.7+.001,r*(1-q)**.7+.001,n) for q in np.linspace(0,1,rows)],[W]*rows,t)
def horn(part,path,rad,t,W,n=6,flat=1.):
    path=np.asarray(path,float); rr=[]; m=len(path)
    for i,(p,r) in enumerate(zip(path,rad)): d=path[min(i+1,m-1)]-path[max(i-1,0)]; d/=np.linalg.norm(d); a=np.cross(d,Z if abs(d[2])<.9 else Y); a/=np.linalg.norm(a); rr.append(ring(p,a,np.cross(d,a),r,r*flat,n))
    tube(part,rr,[W]*m,t)
# ---------------- an orc's face: the eyes are the man's, and nothing else is
_sk=np.median(BASE[int(FH*.60):int(FH*.72),int(FW*.3):int(FW*.38)],(0,1)); _ax=np.abs(FX)
_eye=ss(_ax,.010,.022)*(1-ss(_ax,.118,.134))*ss(FY,2.172,2.186)*(1-ss(FY,2.258,2.272)); BASE[:]=BASE*_eye[...,None]+_sk*(1-_eye[...,None])
def orc_face(i,tone,hair,paintc=None,war=0,scar=0,old=0.,lid=.70,iris=(2.6,1.25,.20)):
    tone=np.asarray(tone,float); a_face(i,tone,2.258,np.asarray(hair)*.5,lid=lid,iris=iris,thick=2.5,angle=.40)
    x0,y0=(i%2)*FW,(i//2)*256; f=page[y0:y0+FH,x0:x0+FW]
    def shade(m,a,c=(.80,1,1.0)): f[:]=f*(1-np.clip(a*m,0,.95)[...,None]*np.asarray(c))
    def over(m,c,a=.92): f[:]=f*(1-a*m[...,None])+np.asarray(c)*a*m[...,None]
    g=lambda x,y,a,b:np.exp(-((_ax-x)/a)**2-((FY-y)/b)**2)
    shade(g(.066,2.243,.066,.013),.42); shade(g(0,2.256,.013,.030),.38)                       # under the brow, and between
    over(g(.066,2.282,.060,.010),tone*_sk*1.30,.5)                                             # its ridge
    over(g(0,2.196,.016,.030)+g(.028,2.172,.012,.008)*.6,tone*_sk*1.28,.45); shade(g(.050,2.172,.008,.016),.42); shade(g(0,2.150,.046,.0065),.55); shade(g(.026,2.158,.0115,.0062)**1.4,.9)   # nose
    shade(line([(.050,2.178),(.078,2.150),(.094,2.122)],.0045),.45); shade(g(.118,2.166,.022,.020),.25)
    mouth=line([(0,2.1225),(.045,2.1245),(.082,2.114),(.098,2.100)],.0046); shade(mouth,.92); over(g(0,2.106,.062,.0085),tone*_sk*np.array([1.5,1.12,1.3]),.50); shade(line([(0,2.0905),(.050,2.0925),(.078,2.100)],.0042),.55)
    shade(line([(0,2.318),(.060,2.322)],.004)+line([(0,2.342),(.050,2.345)],.004),.22+.3*old)
    if old: shade(line([(.112,2.232),(.136,2.246)],.0035)+line([(.114,2.218),(.140,2.215)],.0035)+line([(.040,2.196),(.070,2.180),(.100,2.186)],.0035),.45*old)
    dull=np.clip(1+.05*np.sin(FX*210+FY*70)*np.sin(FY*160),.9,1.1); f[:]*=dull[...,None]
    if war:
        P=np.asarray(paintc)
        if war==1: m=(np.abs(FY-2.222)<.030)*(_ax<.165)
        elif war==2: m=((np.abs(FX-.070)<.017)*(FY>2.135)).astype(float)
        else: m=((_ax>.060)*(np.abs((FY-2.160)+.25*(_ax-.06))<.0085)+(_ax>.060)*(np.abs((FY-2.136)+.25*(_ax-.06))<.0085)).astype(float)
        if war==4: m=np.maximum((np.abs(_ax-.072)<.013+.10*np.clip(FY-2.27,0,.1))*(FY>2.262),np.maximum((np.abs((_ax-.088)+.55*(FY-2.170))<np.clip((FY-2.095)*.28,0,.019))*(FY<2.196)*(FY>2.095),(_ax+np.abs(FY-2.072)*.8<.020)*1.)).astype(float)
        m=m*(1-_eye*(np.abs(FY-2.222)<.030)*(np.abs(_ax-.070)<.046)); edge=1-.30*ss(np.sin(FX*95+2*np.sin(FY*31))*np.sin(FY*23+3*np.sin(FX*40)),.45,.95); over(np.clip(m*edge,0,1),P,.94)
    if scar: q=np.exp(-(((FX*scar+.082)*.92+(FY-2.220)*.40)/.0042)**2)*ss(FY,2.130,2.150)*(1-ss(FY,2.305,2.325))*(1-np.exp(-((FY-2.226)/.020)**4)); over(q,tone*_sk*np.array([1.7,1.15,1.6]),.8)
# ---------------- his head: rows of it from the crown down, each (height before, at the side, behind), breadth, how far before and behind, and how square
ROWS=[((2.470,2.470,2.470),.006,.006,-.014,1.),((2.460,2.460,2.460),.062,.056,-.088,1.),((2.428,2.428,2.428),.110,.096,-.150,1.),((2.375,2.375,2.375),.142,.142,-.188,.95),((2.318,2.318,2.318),.154,.168,-.204,.92),
  ((2.276,2.274,2.272),.157,.180,-.206,.86),((2.248,2.248,2.246),.155,.160,-.204,.86),((2.220,2.222,2.222),.155,.150,-.200,.86),((2.190,2.196,2.198),.161,.160,-.194,.84),((2.158,2.170,2.178),.161,.168,-.186,.82),
  ((2.126,2.140,2.156),.164,.172,-.176,.74),((2.100,2.114,2.138),.166,.188,-.164,.64),((2.068,2.086,2.122),.160,.196,-.152,.58),((2.032,2.060,2.110),.140,.190,-.140,.56),((2.016,2.050,2.104),.112,.150,-.115,.70),((2.030,2.056,2.100),.060,.080,-.080,1.)]
ORC=dict(rows=ROWS,nose=1.)
def skin_at(s,t,shape=ORC):
    """Where his skin is: s, which row (and between them); t, how far round from straight ahead (-1..1)."""
    from scipy.interpolate import PchipInterpolator as Pc
    R=shape['rows']; q=np.array([[*h,a,f,b,e] for h,a,f,b,e in R]); v=Pc(np.arange(len(R)),q)(np.clip(s,0,len(R)-1)); hf,hs,hb,a,f,b,e=[v[...,i] for i in range(7)]
    th=np.asarray(t)*np.pi; c,si=np.cos(th),np.sin(th); x=a*np.sign(si)*np.abs(si)**e; z=np.where(c>0,f*np.abs(c)**e,b*np.abs(c)); c2=c*c; y=np.where(c>0,hs+(hf-hs)*c2,hs+(hb-hs)*c2)
    ax_=np.abs(x); fr=ss(z,.03,.10); n=shape['nose']; G=lambda u,w_,p=2.:np.exp(-np.abs(u/w_)**p)
    nose=G(ax_,.037+.022*ss(2.20-y,0,.03),2.8)*(.052*ss(2.262-y,0,.085)*(1-ss(2.156-y,0,.014)))*n
    brow=.015*G(ax_-.060,.078,3.)*G(y-2.276,.022)-.022*shape.get('sock',1.)*G(ax_-.070,.036,2.4)*G(y-2.228,.021)
    lip=.022*G(ax_,.074,4.)*G(y-2.104,.013)-.014*G(ax_,.080,4.)*G(y-2.124,.006)-.012*G(ax_,.062,4.)*G(y-2.084,.007)+.008*G(ax_,.060,4.)*G(y-2.066,.014)
    cheek=.011*G(ax_-.112,.030)*G(y-2.192,.018)-.010*G(ax_-.118,.026)*G(y-2.152,.016); z=z+fr*(nose+brow+lip+cheek); return np.stack([x,y,z],-1)
SK=(4,int(FH+6),int(FW/KX)-4,252)
def orc_head(fine=1,shape=ORC):
    R=len(shape['rows'])-1; s=np.linspace(0,R,R*fine+1) if fine>1 else np.array([0,1,2,3,4,5,6.2,7.2,8.2,9.2,9.9,10.6,11.4,12.4,13.3,14.2]); nc=18 if fine<2 else 36
    th=np.linspace(-1,1,nc+1); th=np.sign(th)*np.abs(th)**1.25; P=skin_at(s[:,None],th[None],shape); F=np.abs(th)<=.56; i=np.flatnonzero(F); i=np.r_[i[0]-1,i,i[-1]+1]; C=[0,2.24,0.]
    Q=P[:,i]; rf=RF[:]; RF[:]=[1,1]; sheet('Head',Q,(0,0,1,1),np.tile(hw,Q.shape[:2]+(1,)),mid=C); q=parts['Head'][-1]; parts['Head'][-1]=(q[0],face_uv(Q).reshape(-1,2),q[2],q[3])
    j=np.r_[np.arange(i[-1],nc+1),np.arange(1,i[0]+1)]; G=P[:,j]; sheet('Head',G,SK,np.tile(hw,G.shape[:2]+(1,)),mid=C,v=np.broadcast_to(np.linspace(.0,1,len(G))[:,None],G.shape[:2])); RF[:]=rf
def ear(fine=1,t=None):
    """A long one, laid back: a cupped leaf of it."""
    t=t or SK; m=7 if fine>1 else 5; k=np.linspace(0,1,6 if fine>1 else 4)
    for s in(1,-1):
        B=np.array([.150,2.232,-.030]); D=np.array([.110,.034,-.150]); out=[]; inn=[]
        for q in k:
            c=B+D*q+[.018*np.sin(q*3.1),0,0]; r=.046*(1-q**2.2)*(.75+.5*np.sin(np.pi*min(q*1.25,1)))+.002; a=np.linspace(-1,1,m); up=np.array([0,1,.15]); w_=np.array([.60,0,.80]); out.append(c+np.outer(a*r,up)+np.outer(r*.34*(1-a*a)+.004,-w_+[1.2,0,0])*[1,1,1]); inn.append(c+np.outer(a*r*.92,up)+np.outer(-r*.10*(1-a*a),[1,0,-.2]))
        o=np.stack(out)*[s,1,1]; n=np.stack(inn)*[s,1,1]; W_=np.tile(hw,o.shape[:2]+(1,)); rf=RF[:]; RF[:]=[1,1]; sheet('Head',o,t,W_,mid=np.array([.15*s,2.24,-.06])-[.05*s,0,0]); sheet('Head',n,t,W_,mid=np.array([.40*s,2.24,.05])); fine>1 and(turned('Head'),turned('Head',-3)); RF[:]=rf
# ---------------- a hand shut on something: a palm, and a thumb and four fingers round it, each with its knuckles
def bent(part,p,rad,t,W,n=6,flat=1.):
    """A finger: along p, so thick at each, and round at the end."""
    p=np.asarray(p,float); m=len(p); rr=[]
    for i,r in enumerate(rad): d=p[min(i+1,m-1)]-p[max(i-1,0)]; d/=np.linalg.norm(d); a=np.cross(d,X); a=Z if np.linalg.norm(a)<.5 else a/np.linalg.norm(a); b=np.cross(d,a); rr.append(ring(p[i],a,b,r,r*flat,n))
    d=p[-1]-p[-2]; d/=np.linalg.norm(d); a=np.cross(d,Z); a/=np.linalg.norm(a); r=rad[-1]; rr.append(ring(p[-1]+d*r*.62,rr[-1][0]*0+(rr[-1][int(n/4)]-p[-1])/max(np.linalg.norm(rr[-1][int(n/4)]-p[-1]),1e-9),(rr[-1][0]-p[-1])/max(np.linalg.norm(rr[-1][0]-p[-1]),1e-9),r*.62,r*.62,n)); tube(part,rr,[W]*len(rr),t,cap=(None,r*.25))
def fist(t,cufft,cuff=1.,n=6):
    tube('ArmLeft',[ring(H(x),Y,Z,a*cuff,b*cuff,9) for x,a,b in((.795,.086,.092),(.790,.096,.102),(.875,.066,.074))]+[ring(H(.915),Y,Z,.050,.062,9)],[armW(.80),armW(.80),armW(.885),hW],cufft,flip=True)
    tube('ArmLeft',[ring(H(x,y),Y,Z,a,b,9,e) for x,y,a,b,e in((.900,-.002,.046,.056,2.2),(.935,.002,.044,.064,2.5),(.975,.008,.040,.070,2.8),(1.002,.014,.032,.066,2.8),(1.014,.014,.018,.050,2.4))],[hW]*5,t,flip=True,cap=(None,.004))
    for z,k in((.050,.98),(.0175,1.05),(-.0155,1.02),(-.046,.90)):
        p=np.array([[.985,1.910],[1.028,1.916],[1.064,1.898],[1.076,1.862],[1.058,1.830],[1.026,1.822]]); q=np.column_stack([.985+(p[:,0]-.985)*(1+(k-1)*.8),p[:,1],np.full(6,.036+z)]); q[:,2]=.036+z*np.array([1,1,.98,.95,.91,.88]); bent('ArmLeft',q,np.array([.0190,.0225,.0200,.0205,.0190,.0170])*k,t,hW,n)
    bent('ArmLeft',[[.912,1.882,.082],[.948,1.870,.112],[.992,1.846,.116],[1.026,1.830,.098]],[.030,.029,.026,.022],t,hW,n)
# ---------------- a plate, or a hide, over a shoulder: shut all round, and padded where the arm goes in
def shoulder(x0,x1,r,t,pad,reach=2.15,n=11,m=5,tall=1.08,lift=.006,shut=.26,arm_r=.094,lip=.016,wrap=None,bumps=None):
    a=np.linspace(-reach,reach,n); rows=[]; W=[]; A=w(chest=.55,clav_l=.25,upperarm_l=.20); B=w(upperarm_l=1)
    at=lambda x,rr,f=1.: ax(max(x,.214))*[0,1,1]+[x,0,0]+np.column_stack([0*a,rr*np.cos(a)*f+lift*(np.cos(a)>-.2),rr*np.sin(a)*(tall if f==1. else 1.)])
    ks=np.linspace(0,1,m); rad=[r*np.sin(np.pi*(.03+k*(.97-shut)))**.62 for k in ks]
    for k,q in zip(ks,rad): P=at(x0+(x1-x0)*k,q); P=P if bumps is None else P+bumps(a,k)*(P-ax(.25)); rows.append(P); W.append(np.tile(A*(1-ss(k,.05,.75))+B*ss(k,.05,.75),(n,1)))
    rows.append(at(x1+.012,rad[-1]-lip*.2)); rows.append(at(x1+.006,rad[-1]-lip*1.3)); W+=[np.tile(B,(n,1))]*2
    P=np.stack(rows); mid=ax((x0+x1)/2); sheet('ArmLeft',P,t,np.stack(W),mid=mid)
    # (in from its edge, down on to his arm, and a little way up it; and in from each side of it, below)
    j=[at(x1+.002,rad[-1]-lip*1.3),at(x1-.030,(rad[-1]+arm_r)/2),at(x1-.046,arm_r)]; rf=RF[:]; RF[0]=1; sheet('ArmLeft',np.stack(j),pad,np.tile(B,(3,n,1)),mid=[x1+.5,1.905,.01],flip=False); q_=parts['ArmLeft'][-1]; f=np.cross(q_[0][q_[3][:,1]]-q_[0][q_[3][:,0]],q_[0][q_[3][:,2]]-q_[0][q_[3][:,0]]); 
    if f[:,0].sum()<0: parts['ArmLeft'][-1]=(q_[0],q_[1],q_[2],q_[3][:,::-1])
    RF[:]=[1,1]
    for c in(0,-1): o=P[:-2,c]; i=ax(.25)*[0,1,1]+np.column_stack([o[:,0],(o[:,1]-1.91)*.62,(o[:,2]-.007)*.62]); sheet('ArmLeft',np.stack([o,i],1),pad,np.stack([np.stack(W[:-2])[:,c]]*2,1),mid=[.30,2.02,.007])
    RF[:]=rf; return P
def slab2(sec,pts,t,nx,lift=.020,back=False,bulge=.0,edge=.016,under=None):
    """A plate lying on him: rows of (height, how far across from, to); beaten out in the middle; and its edge turned in on him."""
    rows=[]; ws=[]; s=-1 if back else 1
    for i,(y,x0,x1) in enumerate(pts):
        q=np.linspace(-1,1,nx); x=x0+(x1-x0)*(q+1)/2; z=front_of(sec,np.clip(x,-.235,.235),y,back)+s*(lift+bulge*np.cos(q*1.45)*np.sin(np.pi*(i+.6)/(len(pts)+.2))); rows.append(np.column_stack([x,np.full(nx,y),z])); ws.append(np.tile(bodyW(y),(nx,1)))
    P=np.stack(rows); W=np.stack(ws); sheet('Body',P,t,W,mid=[0,1.72,0]); e=np.concatenate([P[0],P[1:-1,-1],P[-1][::-1],P[1:-1,0][::-1],P[:1,0]]); ew=np.concatenate([W[0],W[1:-1,-1],W[-1],W[1:-1,0],W[:1,0]]); c=e.mean(0)*[1,1,0]; d=(e-c)*[1,1,0]; d/=np.linalg.norm(d,axis=1)[:,None]
    rf=RF[:]; RF[0]=1; RF[1]=rf[1]; L=[e,e+d*edge*.55+[0,0,-s*edge*.35],e+d*edge*.5+[0,0,-s*edge*1.1],e-d*edge*.2+[0,0,-s*(lift+.014)]]; rf1=RF[1]; RF[1]=1; sheet('Body',np.stack(L),under or t,np.stack([ew]*4),mid=c+[0,0,e[:,2].mean()-s*.02],v=np.array([[.97]*len(e),[.99]*len(e),[.90]*len(e),[.80]*len(e)])); RF[:]=rf; return P
def hip(s,rows,t,W,reach=.85,n=5,thick=.018):
    """Plates over his hip, one below another: rows (top, foot) of (height, how far out); each has an edge, and a back to it."""
    a=np.linspace(-reach,reach,n)
    for (y0,r0),(y1,r1) in rows:
        at=lambda y,r:np.column_stack([s*r*np.cos(a),np.full(n,y)-.014*(a/reach)**2,r*np.sin(a)*.98]); ym=(y0+y1)/2; P=np.stack([at(y0,r0),at(ym,(r0+r1)/2+.012),at(y1,r1),at(y1-.006,r1-thick*.4),at(y1,r1-thick)]); sheet('Body',P,t,np.tile(W,(5,n,1)),mid=[0,1.3,0],v=np.array([[0]*n,[.5]*n,[.94]*n,[.98]*n,[.9]*n]))
        rf=RF[:]; RF[:]=[1,1]
        for c in(0,-1): o=P[:3,c]; i=o*[1,1,1]-np.array([s*thick*np.cos(a[c]),0,thick*np.sin(a[c])]); sheet('Body',np.stack([o,i],1),t,np.tile(W,(3,2,1)),mid=[s*.25,1.3,0],u=np.array([[.9,.98]]*3))
        RF[:]=rf
# ---------------- what the big ones have on that the rest of them haven't
BEAST=dict(rows=[((2.470,2.470,2.470),.006,.006,-.014,1.),((2.460,2.460,2.460),.062,.056,-.088,1.),((2.428,2.428,2.428),.114,.100,-.146,1.),((2.375,2.375,2.375),.150,.146,-.180,.95),((2.318,2.318,2.318),.164,.176,-.194,.92),
  ((2.276,2.274,2.272),.168,.196,-.196,.84),((2.248,2.248,2.246),.166,.182,-.194,.84),((2.220,2.222,2.222),.166,.184,-.190,.82),((2.190,2.196,2.198),.160,.212,-.180,.78),((2.158,2.170,2.178),.142,.240,-.166,.74),
  ((2.126,2.146,2.160),.126,.254,-.146,.68),((2.104,2.126,2.146),.118,.256,-.126,.64),((2.076,2.104,2.134),.108,.246,-.110,.62),((2.050,2.084,2.124),.092,.222,-.100,.62),((2.040,2.076,2.118),.072,.170,-.080,.8),((2.046,2.070,2.110),.040,.090,-.060,1.)],nose=0.,sock=2.4)
def skull_face(i,bone):
    """An old beast's, and nobody in it: bone, two holes with a light a good way down them, and teeth."""
    x0,y0=(i%2)*FW,(i//2)*256; f=np.ones((FH,FW,3))*bone*(.80+.35*ss(FY,2.08,2.36))[...,None]; f*=(1+.07*np.sin(FX*70+3*np.sin(FY*55))*np.sin(FY*90+2*np.sin(FX*40)))[...,None]
    def over(m,c,a=.96): m=np.clip(m,0,1)*a; f[:]=f*(1-m[...,None])+np.asarray(c)*m[...,None]
    d=C4(.030,.010,.030); r=np.hypot((_ax-.073)/.050,((FY-2.226)+.28*(_ax-.073))/.036); over(ss(r,1.45,.95)*.55,bone*.30); over(ss(r,1.06,.90),d)
    e=np.hypot((_ax-.070)/.016,(FY-2.222)/.016); over(np.exp(-(e/1.35)**2),[.62,.06,.50],.75); over(ss(e,.92,.66),[1.,.62,1.],1.)
    n=np.hypot((_ax-.014-.20*(2.190-FY))/.013,(FY-2.168)/.024); over(ss(n,1.15,.85),d)
    saw=np.abs(((_ax*26)%1)-.5)*2; dn=.42*np.maximum(_ax-.045,0)**1.0; mouth=(FY<2.116+.016*saw-dn)*(FY>2.076-.012*saw-.5*dn)*(_ax<.112); over(mouth.astype(float),[.30,.010,.022])
    for p in([(.012,2.34),(.022,2.31),(.014,2.288),(.030,2.266)],[(-.115,2.33),(-.100,2.30),(-.118,2.282)],[(.125,2.17),(.100,2.155),(.108,2.135)]): q=np.array(p); m=sum(np.exp(-(seg(q[k],q[k+1])/.0022)**2) for k in range(len(q)-1)); over(m,bone*.28,.8)
    page[y0:y0+FH,x0:x0+FW]=f; page[y0+FH:y0+256,x0:x0+FW]=bone*.92
C4=lambda *a:np.array(a,float)
def seg(a,b): p=np.stack([FX-a[0],FY-a[1]],-1); d=b-a; t=np.clip((p@d)/(d@d),0,1); return np.linalg.norm(p-t[...,None]*d,axis=-1)
def band(c,d,r,wide,t,W=None,n=10):
    d=np.asarray(d,float); d/=np.linalg.norm(d); a=np.cross(d,Z); a/=np.linalg.norm(a); b=np.cross(d,a); c=np.asarray(c,float); W=hw if W is None else W; tube('Head',[ring(c+d*k*wide,a,b,q,q,n) for k,q in((-1,r*.9),(-.85,r*1.16),(.85,r*1.14),(1,r*.86))],[W]*4,t)
def horned(bone,dark,gold_,f):
    rf=RF[:]; RF[:]=[2,1]; n=9
    for s in(1,-1):
        horn('Head',[[s*.100,2.345,-.03],[s*.205,2.375,-.055],[s*.300,2.450,-.035],[s*.335,2.570,.020],[s*.295,2.690,.085]],(.066,.064,.052,.032,.002),bone,hw,n); horn('Head',[[s*.135,2.200,-.01],[s*.220,2.160,.025],[s*.245,2.080,.100],[s*.200,2.015,.175]],(.040,.038,.026,.002),bone,hw,8)
        RF[:]=[1,1]; band([s*.172,2.362,-.048],[s*.95,.32,-.15],.067,.022,dark); band([s*.222,2.388,-.052],[s*.85,.55,-.02],.065,.014,gold_); band([s*.300,2.452,-.034],[s*.6,.8,.15],.054,.017,dark); RF[:]=[2,1]
        horn('Head',[[s*.062,2.395,.118],[s*.070,2.450,.118],[s*.072,2.500,.090]],(.024,.017,.002),dark,hw,6)
    horn('Head',[[0,2.400,.135],[0,2.462,.135],[0,2.520,.105]],(.026,.019,.002),dark,hw,6); RF[:]=[1,1]
    m=20; c=np.array([0,2.462,-.045]); R=[ring(c+[0,y,0],X,Z,r,r,m) for y,r in((-.030,.088),(-.028,.096),(.012,.098),(.016,.099),(.014,.090),(-.020,.086))]; k=np.arange(m+1)%4; R[3][:,1]+=np.array([.062,.022,0,.022])[k]; R[4][:,1]+=np.array([.058,.020,0,.020])[k]; tube('Head',R,[hw]*6,gold_); RF[:]=rf
def crest(SK3,t,rope):
    """What's left down the middle of his head, stood up; and a tail of it behind."""
    rf=RF[:]; RF[:]=[2,1]; c=np.array([0,2.27,-.03])
    for i,a in enumerate(np.linspace(.62,-1.75,10)):
        d=np.array([0,np.cos(a),np.sin(a)]); col=SK3[:,SK3.shape[1]//2 if a>0 else 0]; q=col-c; q=q/np.linalg.norm(q,axis=1)[:,None]; p=col[np.argmax(q@d)]; l=.085+.075*np.sin(np.pi*(i+1.5)/11); up=d+[0,.25,-.35]; up/=np.linalg.norm(up); x=.012*(-1)**i
        horn('Head',[p-d*.025,p+d*l*.35+[x*.4,0,0],p+(d+up)/2*l*.75+[x,0,0],p+up*l*1.15+[x*1.4,0,0]],(.030,.034,.024,.002),t,hw,7,1.55)
    horn('Head',[[0,2.235,-.205],[0,2.170,-.262],[0,2.060,-.275],[0,1.985,-.262]],(.034,.036,.030,.003),t,hw,8); RF[:]=[1,1]; band([0,2.100,-.272],[0,1,.06],.036,.016,rope,n=8); RF[:]=rf
def bear(SK3,t,black,bone,white):
    """A white bear, as far as its shoulders, and him looking out from under it."""
    k=SK3.shape[1]; th=np.linspace(-1,1,k); line=np.interp(np.abs(th),[0,.14,.30,.40,.50,.62,1.],[2.318,2.314,2.270,2.190,2.110,2.085,2.060]); rows=[]; rf=RF[:]
    for q in np.linspace(0,1,9):
        r=[]
        for j in range(k): y=2.468+(line[j]-2.468)*q; col=SK3[:,j]; i=np.argsort(col[:,1],kind='stable'); p=np.array([np.interp(y,col[i,1],col[i,c]) for c in range(3)]); d=p-[0,2.25,-.03]; d/=np.linalg.norm(d); r.append(p+d*(.050+.012*np.cos(np.pi*j*.5)*(q>.5) if q<.99 else .012)+[0,(.014*np.cos(np.pi*j*.5) if q>.99 else 0),0])
        rows.append(r)
    RF[:]=[1,1]; sheet('Head',np.array(rows),t,np.tile(hw,(9,k,1)),mid=[0,2.25,-.03]); turned('Head'); n=12
    tube('Head',[ring([0,y,z],X,Y,a,b,n,2.4) for z,y,a,b in((.060,2.424,.134,.072),(.140,2.408,.118,.070),(.205,2.390,.096,.060),(.265,2.380,.084,.054),(.298,2.378,.062,.040))],[hw]*5,t,cap=(None,.008))
    tube('Head',[ring([0,y,z],X,Y,a,b,8) for z,y,a,b in((.284,2.404,.022,.012),(.300,2.406,.040,.026),(.322,2.404,.034,.022))],[hw]*3,black,cap=(None,.006))
    for s in(1,-1):
        tube('Head',[ring([s*.128,y,-.035+z],X,Z,a,b,9) for y,z,a,b in((2.440,0,.056,.036),(2.500,0,.068,.040),(2.545,.002,.058,.032),(2.570,.004,.028,.017))],[hw]*4,t,cap=(None,.004)); tube('Head',[ring([s*.066,2.442,z],X,Y,r,r*.8,7) for z,r in((.104,.020),(.142,.018))],[hw]*2,black,cap=(None,.005))
        for x,z,l in((.040,.282,.046),(.062,.215,.030),(.070,.165,.026)): horn('Head',[[s*x,2.352,z],[s*x,2.340-l*.5,z+.004],[s*x,2.340-l,z]],(.013,.010,.001),bone,hw,6)
    RF[:]=rf
def turned(part,i=-1):
    """The same again, seen from its other side."""
    o=parts[part][i]; parts[part].append((o[0],o[1],o[2],o[3][:,::-1]))
def mantle(t,foot=.98):
    """Down his back from his shoulders: what his outfit has for a cloak."""
    rf=RF[:]; RF[:]=[1,1]; ys=np.array([1.975,1.935,1.86,1.74,1.58,1.44,1.28,1.12,foot]); wd=np.interp(ys,[.98,1.44,1.86,1.94,1.98],[.300,.262,.238,.205,.13]); z=-np.interp(ys,[.98,1.12,1.28,1.44,1.58,1.74,1.86,1.94,1.98],[.345,.330,.300,.262,.256,.262,.246,.205,.150]); a=np.linspace(-1,1,17); P=[]
    for y,b,d in zip(ys,wd,z): k=(1.97-y)/(1.97-foot); P.append(np.column_stack([a*b,y+(.034*(np.arange(17)%2)-.03*a*a if y==foot else 0)+0*a,d*(1-.42*np.abs(a)**2.6)+.013*np.cos(a*3*np.pi)*ss(k,.25,.9)]))
    P=np.stack(P); W=np.repeat(chain(ys,[(1.30,w(hips=1)),(1.56,w(spine=.6,hips=.4)),(1.80,w(chest=1))])[:,None],17,1); sheet('Body',P,t,W,mid=[0,1.5,.1]); q=(P+np.array([0,0,.014])*(1-np.abs(a)**6)[:,None]); sheet('Body',q,t,W,mid=[0,1.5,-3.])
    RF[:]=rf
def cowl(SK3,t):
    """Up over the back of his skull and close down either side of it, and lying out over his shoulders into his cloak."""
    rf=RF[:]; RF[:]=[1,1]; k=SK3.shape[1]; th=np.linspace(-1,1,k); a=np.abs(th); top=np.array([0,2.27,-.04]); line=np.interp(a,[0,.16,.30,.40,.47,.56,.70,1.],[2.440,2.432,2.392,2.300,2.180,2.060,2.030,2.015]); rows=[]; m=11
    for q in np.linspace(0,1,m):
        r=[]
        for j in range(k): y=2.470+(line[j]-2.470)*q; col=SK3[:,j]; i=np.argsort(col[:,1],kind='stable'); p=np.array([np.interp(y,col[i,1],col[i,c]) for c in range(3)]); d=p-top; d[1]*=.5; d/=np.linalg.norm(d); r.append(p+d*(.030+.020*ss(a[j],.3,.7)*np.sin(np.pi*q)+(.012 if q>.95 else 0)))
        rows.append(r)
    H=np.array(rows); n=H-top; n/=np.linalg.norm(n,axis=-1,keepdims=True); W=np.tile(hw,(m,k,1)); sheet('Head',H,t,W,mid=top); sheet('Head',H-n*.014,t,W,mid=top); o=parts['Head'][-1]; parts['Head'][-1]=(o[0],o[1],o[2],o[3][:,::-1]); sheet('Head',np.stack([H[-1],H[-1]-n[-1]*.014]),t,np.stack([W[-1]]*2),mid=top); turned('Head')
    # (and what lies about his neck, open before)
    q=np.linspace(-2.30,2.30,31); R=[]
    for y,r,b,dz in((2.130,.150,.165,-.035),(2.070,.172,.185,-.030),(2.010,.215,.195,-.014),(1.960,.270,.205,.000),(1.915,.300,.222,.002)): f=np.cos(5*q)*.010*ss(y,2.10,1.95); R.append(np.column_stack([(r+f)*np.sin(q),y-.045*ss(np.abs(q),1.2,2.3),dz-(b+f)*np.cos(q)]))
    R=np.stack(R); V=np.repeat(np.stack([w(neck=.4,head=.6),w(chest=.35,neck=.65),w(chest=.8,neck=.2),w(chest=1),w(chest=1)])[:,None],31,1); sheet('Body',R,t,V,mid=[0,1.9,0]); turned('Body'); RF[:]=rf
def teeth(sec,t):
    rf=RF[:]; RF[:]=[1,1]
    for i,q in enumerate(np.linspace(-.95,.95,9)): p=np.array([.268*np.sin(q),1.868-.030*np.cos(q),.004+.222*np.cos(q)]); l=.075 if i%2==0 else .052; n=np.array([np.sin(q),0,np.cos(q)]); horn('Body',[p+[0,.012,0],p-[0,l*.5,0]+n*.012,p-[0,l,0]],(.016,.013,.001),t,w(chest=1),6)
    RF[:]=rf
