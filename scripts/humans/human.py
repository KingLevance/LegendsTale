import sys; sys.path.insert(0,'/tmp/claude-0/s/610534255255/scratchpad/hum')
from lib import *
SKIN=hexc('#f6cdb0'); WARM=hexc('#ee9d86'); UNDER=hexc('#3a3f5c'); UND2=hexc('#565d84')
GOLD=hexc('#f0b63e'); CLO1=hexc('#5a35a8'); CLO2=hexc('#3558b8'); LIN=hexc('#efe3cc'); LEA=hexc('#7a4a2c'); LEA2=hexc('#50301f'); INK=hexc('#2c2440'); LINE2=hexc('#d9a24a')*.75; CAPE=hexc('#f3e9f7')
SH={
 'fem':dict(tor=[(.84,.138,.080,.090),(.90,.147,.086,.106),(.96,.142,.085,.102),(1.03,.121,.077,.082),(1.10,.097,.068,.063),(1.16,.089,.069,.060),(1.23,.101,.080,.066),(1.30,.115,.094,.074),(1.37,.120,.096,.077),(1.44,.119,.072,.074),(1.485,.108,.056,.064),(1.512,.082,.050,.056),(1.532,.050,.040,.046),(1.552,.0385,.034,.038),(1.60,.0355,.032,.035),(1.69,.0350,.031,.034)],
  arm=[(.12,.043),(.18,.044),(.24,.041),(.33,.038),(.41,.0335),(.45,.034),(.51,.0345),(.58,.029),(.66,.0215),(.70,.021)],leg=[(1.04,.030),(1.00,.054),(.95,.071),(.90,.078),(.86,.078),(.78,.073),(.68,.0625),(.60,.050),(.552,.0455),(.50,.0435),(.42,.0480),(.34,.0415),(.24,.0295),(.15,.0255),(.10,.027)],hand=1.0,jaw=1.0),
 'masc':dict(tor=[(.84,.126,.084,.084),(.90,.129,.088,.091),(.96,.127,.088,.087),(1.03,.124,.085,.079),(1.10,.123,.082,.074),(1.16,.127,.084,.075),(1.23,.142,.093,.082),(1.30,.159,.103,.090),(1.37,.168,.103,.094),(1.44,.163,.083,.090),(1.485,.136,.063,.075),(1.512,.103,.058,.066),(1.532,.064,.047,.054),(1.552,.0490,.041,.046),(1.60,.0455,.039,.043),(1.69,.0445,.038,.042)],
  arm=[(.12,.050),(.18,.054),(.24,.053),(.33,.049),(.41,.0415),(.45,.043),(.51,.0445),(.58,.037),(.66,.0275),(.70,.027)],leg=[(1.04,.030),(1.00,.050),(.95,.064),(.90,.071),(.86,.075),(.78,.075),(.68,.071),(.60,.058),(.552,.0535),(.50,.051),(.42,.057),(.34,.049),(.24,.035),(.15,.031),(.10,.033)],hand=1.18,jaw=1.12)}
armY=curve([.12,.17,.435,.677,.90],[0,0,.012,.002,0]); legY=curve([0.0,.133,.30,.42,.552,.75,.961],[.052,.050,.030,.016,-.014,-.004,0])
def bodyf(sh,hands=True,feet=True,grow=0):
    T=sh['tor']; z=[t[0] for t in T]; A,Bn,Bp=(curve(z,[t[i] for t in T]) for i in (1,2,3)); ar=curve(*zip(*sh['arm'])); lr=curve(*zip(*sh['leg'])); H=sh['hand']
    def f(X,Y,Z):
        lean=lambda w:.010*ss(1.54,1.66,w); d=loft(X,Y,Z,.84,1.69,A,Bn,Bp,lean,2.25)
        # what a neck stands in: the slope off its back to each shoulder, a collarbone each side, and the dip between them
        d=smin(d,seg(X,Y,Z,(.012,.030,1.572 if H<1.1 else 1.584),(.125,.014,1.500),.020*H,.022*H),.030)
        d=smin(d,seg(X,Y,Z,(.015,-.046*(1+(H-1)*.6),1.506),(.115,-.022*H,1.520),.0085*H,.0070*H),.010); d=smax(d,-seg(X,Y,Z,(0,-.066*(1+(H-1)*.5),1.532),(0,-.062*(1+(H-1)*.5),1.522),.013,.011),.012); d=smax(d,-seg(X,Y,Z,(.040,-.052*H,1.537),(.085,-.040*H,1.541),.011,.009),.014)
        a=loft(Z-1.482,Y,X,.10,.70,ar,ar,ar,armY); d=smin(d,a,.045)
        l=loft(X-.089,Y,Z,.11,1.04,lr,lr,lambda w:lr(w)*(1+.20*np.exp(-((w-.42)/.07)**2)),legY); d=smin(d,l,.03)
        if feet:
            q=smin(seg(X,Y,Z,(.089,.066,.036),(.092,-.060,.026),.036,.035,(1,1,.9)),seg(X,Y,Z,(.088,.045,.10),(.090,-.045,.034),.030,.026),.03); q=smin(q,seg(X,Y,Z,(.094,-.06,.024),(.096,-.108,.019),.034,.024,(1.05,1,.8)),.02); d=smin(d,q,.025)
        if hands:
            p=seg(X,Y,Z,(.695,.002,1.482),(.752,.001,1.480),.024*H,.031*H,(1,1.05,.52)); d=smin(d,p,.018)
            for i,(y,L) in enumerate(((-.0265,.070),(-.0090,.080),(.0088,.075),(.0255,.060))):
                y*=H; r=.0095*H; m=(.782+L*.45*H-.008,y*1.08,1.476); g=smin(seg(X,Y,Z,(.755,y,1.481),m,r*1.08,r),seg(X,Y,Z,m,(.782+L*.95*H-.01,y*1.10,1.460),r,r*.78),.004); d=smin(d,g,.007)
            d=smin(d,smin(seg(X,Y,Z,(.705,-.018*H,1.476),(.738,-.050*H,1.468),.0125*H,.0115*H),seg(X,Y,Z,(.738,-.050*H,1.468),(.772,-.064*H,1.460),.0115*H,.0085*H),.006),.012)
        return np.maximum(d,-Z)-grow
    return f
LO=(0,-.18,-.01); HI=(.90,.18,1.72)
def skincol(P):
    x,y,z=P.T; ax=np.abs(x); w=np.zeros(len(P)); w+=.5*np.exp(-((ax-.435)/.03)**2)*(z>1.3)*(ss(-.01,.03,y)); w+=.45*np.exp(-((z-.552)/.05)**2)*ss(.0,-.05,y)*(ax<.25); w+=.55*ss(.79,.86,ax)+.35*ss(-.06,-.12,y)*(z<.08)
    c=mixc(SKIN,WARM,np.clip(w,0,.6)); k=ss(1.602,1.6055,z+.55*y)*ss(.09,.07,ax)+.75*np.exp(-((z-1.527)/.007)**2-(ax/.011)**2)*(y<0); return mixc(c,SKIN*WARM**.55*[.80,.72,.80],np.clip(k,0,1)*.62)
def strokes(shape):
    """the line drawn under each collarbone, and up the side of the throat"""
    f=bodyf(SH[shape],hands=False,feet=False); out=[]; g=np.linspace(-.12,.02,280); w=1 if shape=='fem' else 1.16
    for s in (1,-1):
        for pth in ([(.017,1.503),(.040,1.4985),(.058,1.5005),(.074,1.5035)],[(.012,1.531),(.019,1.546),(.0255,1.562)]):
            q=np.array(pth); u=np.linspace(0,1,9); X=np.interp(u,np.linspace(0,1,len(q)),q[:,0])*w; Z=np.interp(u,np.linspace(0,1,len(q)),q[:,1]); Y=[]
            for a,b in zip(X,Z): v=f(g*0+a,g,g*0+b); Y.append(g[np.argmax(v<0)])
            P=np.stack([X*s,np.array(Y),Z],1); k=np.sin(np.pi*np.clip(u*.86+.10,0,1)); o=tube('ink',P,.0021*k+.0003,.0011,mat('Painted'),SKIN*WARM*[.74,.60,.66],6,np.tile([0,-1.,.15],(9,1))); groups(o,bodyw(pts(o))); g2=o.vertex_groups.new(name='ink'); g2.add(range(len(o.data.vertices)),1,'REPLACE'); out.append(o)
    return out
def body(shape):
    V,Q=field(bodyf(SH[shape]),LO,HI,.0052); m=mat('Painted'); o=mesh('Body',V,Q,[m]); relax(o,3); fewer(o,8200); relax(o,1,.3)
    sx=.146 if shape=='fem' else .170
    cut(o,(0,0,.74),(0,0,1)); W=.088 if shape=='fem' else .102; NL=[(0,1.462),(.045,1.468),(.074,1.488),(W,1.522),(W+.004,1.60)]
    cut(o,(0,0,1.520),(0,0,1),only=lambda c:c.y>.004 and abs(c.x)<W+.02); cut(o,(0,0,1.602),(0,.55,1),only=lambda c:c.z>1.56 and abs(c.x)<.08); cut(o,(0,0,1.6055),(0,.55,1),only=lambda c:c.z>1.56 and abs(c.x)<.08); cut(o,(0,.004,0),(0,1,0),only=lambda c:c.z>1.45 and abs(c.x)<W+.03)
    for (x0,z0),(x1,z1) in zip(NL,NL[1:]):
        for s in (1,-1): cut(o,(s*x0,0,z0),(-s*(z1-z0),0,x1-x0),only=lambda c,a=x0,b=x1,s=s,e=z0:c.y<.06 and a-.012<c.x*s<b+.012 and c.z>e-.03)
    nl=lambda x,y,z:(z<1.520 or abs(x)>W+.004*(z-1.522)/.078) if y>.004 else z<np.interp(abs(x),[q[0] for q in NL],[q[1] for q in NL]) or abs(x)>W+.004*(z-1.522)/.078 and z>1.522
    for s in (1,-1): cut(o,(s*sx,0,0),(s,0,0),only=lambda c:c.z>1.38 and c.x*s>.08)
    me=o.data; me.materials.append(mat('Under')); u=[]
    for p in me.polygons:
        x,y,z=p.center; u.append(1 if z>.74 and nl(x,y,z) and (abs(x)<sx or (z<1.40 and abs(x)<.2)) else 0)
    me.polygons.foreach_set('material_index',u); split(o)
    ui=np.zeros(len(me.vertices)); 
    for p in o.data.polygons:
        if p.material_index==1:
            for v in p.vertices: ui[v]=1
    paint(o,lambda P:np.where(ui[:,None]>0,mixc(UNDER,UND2,ss(.75,1.5,P[:,2])),skincol(P)))
    groups(o,bodyw(pts(o))); return join('Body',[o]+strokes(shape))
def split(o):
    """apart along where two paints meet, so that neither runs into the other"""
    b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.split_edges(b,edges=[e for e in b.edges if len(e.link_faces)==2 and e.link_faces[0].material_index!=e.link_faces[1].material_index]); b.to_mesh(o.data); b.free()
# ------------------------------------------------------------------ the head
HZ=[(1.652,.012,-.088,-.062),(1.662,.030,-.0955,-.040),(1.680,.050,-.0995,-.010),(1.705,.069,-.1020,.030),(1.735,.0855,-.1035,.066),(1.765,.0975,-.1040,.096),(1.80,.1055,-.1055,.118),(1.835,.1085,-.1060,.127),(1.87,.1055,-.101,.126),(1.90,.0955,-.089,.115),(1.928,.076,-.067,.093),(1.950,.045,-.035,.058),(1.960,.014,-.005,.022)]
def headf(jaw,grow=0):
    nk=.0290 if jaw<1.05 else .0375
    z=[t[0] for t in HZ]; j=[1+(jaw-1)*(1 if t[0]<1.74 else .35 if t[0]<1.8 else .1) for t in HZ]; A=curve(z,[t[1]*k for t,k in zip(HZ,j)]); yf=curve(z,[t[2] for t in HZ]); yb=curve(z,[t[3] for t in HZ]); c=lambda w:yf(w)*.45+yb(w)*.55; Bn=lambda w:np.maximum(c(w)-yf(w),.004); Bp=lambda w:np.maximum(yb(w)-c(w),.004)
    def f(X,Y,Z):
        d=loft(X,Y,Z,1.652,1.960,A,Bn,Bp,c,2.15)
        d=smin(d,seg(X,Y,Z,(0,.003,1.555),(0,.012,1.72),nk,nk),.02)
        d=smin(d,seg(X,Y,Z,(0,-.100,1.762),(0,-.1115,1.7415),.003,.0062),.012)       # nose
        d=smax(d,-seg(X,Y,Z,(.030,-.122,1.774),(.064,-.114,1.774),.0135,.0135),.014)     # where the eyes sit
        e=seg(X,Y,Z,(.100,.016,1.752),(.113,.028,1.790),.011,.017,(.55,1,1)); d=smin(d,e,.006)
        return d-grow
    return f
def head(shape):
    V,Q=field(headf(SH[shape]['jaw']),(0,-.15,1.545),(.15,.17,1.98),.0045); img=face(shape); o=mesh('Head',V,Q,[mat('Painted'),mat('Face_'+shape,img=img)]); relax(o,3); fewer(o,4200)
    P=pts(o); me=o.data; uv=me.uv_layers.new(name='UVMap'); fr=[]
    for p in me.polygons:
        x,y,z=p.center; f=y<-.035 and p.normal.y<.05 and z>1.655; fr.append(1 if f else 0)
        for l in p.loop_indices: v=P[me.loops[l].vertex_index]; uv.data[l].uv=((v[0]+.12)/.24,(v[2]-1.64)/.24)
    me.polygons.foreach_set('material_index',fr)
    paint(o,lambda P:mixc(SKIN,WARM,.45*np.exp(-(((np.abs(P[:,0])-.112)/.012)**2)))); o['bone']='head'; return o
def lin2s(c): return np.where(c<=.0031308,c*12.92,1.055*np.maximum(c,0)**(1/2.4)-.055)
def face(shape,N=1024):
    s=np.linspace(-.12,.12,N); X,Z=np.meshgrid(s,1.64+np.linspace(0,.24,N)); px=.24/N; fem=shape=='fem'; I=np.tile(SKIN,(N,N,1)).astype(float)
    cov=lambda d:np.clip(.5-d/px/1.4,0,1)
    def lay(col,a): 
        nonlocal I
        I=mixc(I,col,a) if not isinstance(a,tuple) else I
    ax=np.abs(X); lay(WARM,.42*np.exp(-(((ax-.058)/.021)**2+((Z-1.738)/.012)**2))); lay(WARM,.30*np.exp(-((X/.012)**2+((Z-1.742)/.008)**2)))
    ex,ez=.0465,1.7745; hw=.0262 if fem else .0245; hu=.0232 if fem else .0168; hl=.0182 if fem else .0136
    t=(ax-ex)/hw; tc=np.clip(t,-1,1)                                          # -1 by the nose, 1 at the outer corner
    up=ez+hu*(1-np.abs(tc+.10)**2.6*.80)*(1-ss(.55,1.0,np.abs(tc))*.75)+.0025*tc; lo=ez-hl*(1-np.abs(tc-.12)**2.4*.85)*(1-ss(.60,1.0,np.abs(tc))*.7)+.0025*tc
    up=np.maximum(up,lo); ins=np.maximum(np.maximum(Z-up,lo-Z),(np.abs(t)-1)*hw)
    white=hexc('#fffaf4'); eye=cov(ins); lay(white,eye); lay(hexc('#b9a9c8'),eye*ss(.012,.0,up-Z)*.75)
    ix=(ax-(ex-.0015)); rx,rz=(.0172,.0225) if fem else (.0150,.0182); iz=Z-(ez+.0012); r=np.sqrt((ix/rx)**2+(iz/rz)**2); ir=cov((r-1)*rx)*eye
    A=hexc('#2b2f78' if fem else '#2a4a34'); B=hexc('#5fa8ee' if fem else '#7ac07a'); C=hexc('#c8f0ff' if fem else '#e4f3b8'); g=ss(.7,-1.0,iz/rz); col=mixc(mixc(A,B,ss(.12,.62,g)),C,ss(.72,1.0,g)*.85); I=mixc(I,col,ir)
    lay(A*.55,ir*ss(.80,.97,r)); lay(INK*.6,cov((np.sqrt((ix/(rx*.40))**2+((iz-.0005)/(rz*.44))**2)-1)*rx*.4)*eye); lay(A*.4,ir*ss(.010,.002,up-Z)*.8)
    sg=np.sign(X); hx=X-sg*(ex-.0015)                                           # (the light's from one side, for both of them)
    lay(np.ones(3),cov((np.sqrt(((hx+.0055)/.0042)**2+((iz-.0085*rz/.0205)/.0056)**2)-1)*.0045)*eye); lay(np.ones(3),.85*cov((np.sqrt(((hx-.0062)/.0022)**2+((iz+.0095*rz/.0205)/.0026)**2)-1)*.002)*eye)
    # lashes: thin by the nose, thick outside, with a flick
    tt=np.clip(t,-1.02,1.22); th=(.0016+.0034*ss(-1,.9,tt)) if fem else (.0016+.0020*ss(-1,.7,tt)); wing=np.where(t>.8,(tt-.8)*(.016 if fem else .004),0); u2=np.where(t>1,ez+.0025+wing+hu*.2*0,up+wing); d=np.maximum(np.maximum(u2-.0006-Z,Z-(u2+th*(1-ss(.98,1.22,tt)))),(np.abs(t+.0-.1)-1.12)*hw); lay(INK,cov(d))
    d=np.maximum(np.abs(Z-lo)-.0007*(ss(-.2,.8,t)),(np.abs(t-.35)-.55)*hw); lay(hexc('#8a4a52'),cov(d)*.9)
    cr=up+.0062; d=np.maximum(np.abs(Z-cr)-.0006*(1-np.abs(tc)**2),(np.abs(t-.05)-.72)*hw); lay(hexc('#c9786a'),cov(d)*.8)
    bt=np.clip((ax-.018)/(.056 if fem else .058),0,1); bz=(1.8205 if fem else 1.8055)+(.0052*np.sin(bt*2.7)-.0036*bt if fem else .0060*np.sin(bt*2.3)-.001*bt); bh=(.0024 if fem else .0036)*(1-ss(.35,1,bt)*.85)*(ss(-.02,.1,bt)); d=np.maximum(np.abs(Z-bz)-bh,np.maximum(.018-ax,ax-(.074 if fem else .076))); lay(BROW[shape],cov(d))
    d=np.abs(Z-(1.7355-.0008*np.cos(X/.004)))-.0007*(1-(X/.0065)**2); lay(hexc('#cf7f6c'),cov(np.maximum(d,ax-.0065))*.85)
    mw=.0165 if fem else .0185; mz=1.7055+.0035*(ax/mw)**2-.0008*np.cos(X/mw*4); d=np.maximum(np.abs(Z-mz)-.00095*(1-.55*(ax/mw)**2),ax-mw); lay(hexc('#9c4348'),cov(d)); lay(hexc('#ee8f86'),(.55 if fem else .25)*np.exp(-((X/.0095)**2+((Z-1.7000)/.0028)**2)))
    im=bpy.data.images.new('Face_'+shape,N,N); im.pixels.foreach_set(np.concatenate([lin2s(I),np.ones((N,N,1))],2).astype(F).ravel()); im.pack(); return im
# ------------------------------------------------------------------ hair
C0=np.array([0,.012,1.815]); R0=np.array([.119,.130,.152])
def skull(phi,th,off=0):
    """a point over the head: phi round from the face, th down from the crown (past the widest, it hangs)"""
    phi,th=np.asarray(phi,float),np.asarray(th,float); q=np.minimum(th,1.45); s,c=np.sin(q),np.cos(q); x=np.sin(phi)*s; y=-np.cos(phi)*s; ext=np.maximum(th-1.45,0)
    n=np.stack([x/R0[0],y/R0[1],c/R0[2]],-1); n/=np.linalg.norm(n,axis=-1)[...,None]; n=np.where((ext>0)[...,None],np.stack([np.sin(phi),-np.cos(phi),0*phi],-1),n)
    p=C0+np.stack([x*R0[0],y*R0[1],c*R0[2]-ext*R0[2]],-1)+n*np.asarray(off)[...,None]; return p,n
def lock(ph0,ph1,t0,t1,w,o0=.006,o1=.012,flick=0,th=.014,pal=None,n=11,bend=0,root=.45,tipin=0):
    s=np.linspace(0,1,n); phi=ph0+(ph1-ph0)*s**1.3+bend*np.sin(s*np.pi); t=t0+(t1-t0)*s; off=o0+(o1-o0)*np.sin(np.clip(s*1.2,0,1)*np.pi*.5)+flick*np.maximum(s-.7,0)**2/.09-tipin*np.maximum(s-.6,0)**2/.16
    P,N=skull(phi,t,off); ww=w*(root+(1-root)*ss(0,.42,s))*(1-ss(.58,1.0,s)**1.5*.985); return ribbon(P,N,ww,th*(.5+.5*ss(0,.3,s))*(1-.93*ss(.6,1,s)),pal,s,t)
def ribbon(P,N,ww,hh,pal,s,shine=None):
    """a lock: flat below, a ridge along the top"""
    T=np.gradient(P,axis=0); T/=np.linalg.norm(T,axis=1)[:,None]; S=np.cross(T,N); S/=np.linalg.norm(S,axis=1)[:,None]; U=np.cross(S,T); K=[(-1,0),(-.55,.62),(0,1),(.55,.62),(1,0),(0,-.45)]; k=len(K)
    V=np.concatenate([[P[i]+S[i]*a*ww[i]/2+U[i]*b*hh[i] for a,b in K] for i in range(len(P))]); Q=[(i*k+j,i*k+(j+1)%k,(i+1)*k+(j+1)%k,(i+1)*k+j) for i in range(len(P)-1) for j in range(k)]; Q+=[tuple(range(k))[::-1],tuple((len(P)-1)*k+j for j in range(k))]
    c=mixc(mixc(pal[0],pal[1],ss(0,.55,s)),pal[2],ss(.55,1,s)); c=np.repeat(c,k,0); side=np.tile([.80,.95,1.0,1.08,.86,.62],len(P)); c=c*side[:,None]
    if shine is not None: g=np.repeat(np.exp(-((np.asarray(shine)-.82)/.10)**2),k)*np.tile([.15,.8,1,.8,.15,0],len(P)); c=mixc(c,pal[3],.75*g)
    return V,Q,c
def heap(name,L):
    V=[];Q=[];c=[];n=0
    for v,q,k in L: V.append(v); Q+=[tuple(i+n for i in f) for f in q]; c.append(k); n+=len(v)
    o=mesh(name,np.concatenate(V),Q,[mat('Painted')]); c=np.concatenate(c); paint(o,lambda P:c); b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free(); o['bone']='head'; return o
def cap(pal,line,off=.004):
    """what's under the locks, down to where it grows"""
    ph=np.linspace(0,2*np.pi,33)[:-1]; T=np.linspace(0.02,1,9); V=[];c=[]
    for t in T:
        p,n=skull(ph,t*line(ph),np.full(32,off)); V.append(p); c.append(mixc(pal[0]*.8,pal[0],np.full(32,1-t)))
    Q=[(i*32+j,(i+1)*32+j,(i+1)*32+(j+1)%32,i*32+(j+1)%32) for i in range(8) for j in range(32)]+[tuple(range(32))]; return np.concatenate(V),Q,np.concatenate(c)
D=math.radians
PAL={'fem':[hexc(h) for h in ('#7c3f8f','#b266c4','#f0a8d0','#ffe3f4')],'masc':[hexc(h) for h in ('#4a2c22','#83503a','#c98a55','#ffd9a0')]}; BROW={'fem':hexc('#6b3a7a'),'masc':hexc('#4a2c22')}
LINE=lambda ph:np.where(np.cos(ph)>0,1.12+.45*(1-np.cos(ph)),1.57+.62*(-np.cos(ph)))
def hairA(p):
    L=[cap(p,LINE)]
    for a in range(-150,181,30): 
        if abs(a)>=85: L.append(lock(D(a+15),D(a+17),.2,2.34,.092,.004,.010,.006,.014,pal=p))
    for i,a in enumerate((-172,-146,-120,-97,97,120,146,172)): L.append(lock(D(a),D(a*(1.02 if i%2 else .97)),.08,2.62-.20*(i%2)-.12*(abs(a)<110),.098,.014,.026,.030 if i%2 else -.006,.020,p,13,root=.35))
    L.append(lock(D(180),D(184),.08,2.50,.100,.018,.030,.012,.022,p,13,root=.35))
    for sg in (-1,1):
        L.append(lock(D(76*sg),D(66*sg),.10,2.66,.078,.014,.022,-.006,.018,p,14,root=.4,tipin=.010)); L.append(lock(D(60*sg),D(57*sg),.12,2.20,.040,.018,.024,.004,.013,p,12))
    for a0,a1,t1,w,o in ((-24,-60,1.86,.076,.0165),(-44,-70,2.05,.070,.015),(26,-46,1.70,.074,.018),(10,-20,1.62,.076,.022),(22,8,1.58,.062,.018),(26,36,1.68,.074,.021),(34,56,1.80,.060,.017)): L.append(lock(D(a0),D(a1),.10,t1,w,.014,o,.004,.019,p,13,root=.5))
    L.append(lock(D(150),D(95),.05,.50,.026,.022,.045,.035,.008,p,9)); return heap('Hair_A',L)
def hairB(p):
    L=[cap(p,LINE)]; tie=np.array([0,.150,1.905])
    for a in range(-150,181,20):       # drawn back to where it's tied
        s=np.linspace(0,1,10); t0=float(LINE(np.array([D(a)]))[0])*.98; a1=180 if a>0 else -180; ph=D(a)+(D(a1)-D(a))*ss(0,1,s)*.93; t=t0+(.98-t0)*s; P,N=skull(ph,t,.007+.010*np.sin(s*np.pi)); w=.070*(.55+.45*np.sin(np.clip(s*1.3,0,1)*np.pi*.5))*(1-.35*s); L.append(ribbon(P,N,w,np.full(10,.012),p,s*.6,t))
    for k,(dx,dy,L0,w) in enumerate(((0,.055,.52,.075),(-.045,.045,.46,.062),(.045,.045,.46,.062),(-.022,.075,.56,.058),(.024,.080,.50,.058),(0,.020,.42,.055))):
        s=np.linspace(0,1,14); P=tie+np.stack([dx*np.sin(np.minimum(s*2.2,1.57))+.02*np.sin(s*5+k)*s,.03+dy*np.sin(np.minimum(s*3,1.57))+.035*np.sin(s*4.4)*s,.035*np.sin(np.minimum(s*6,3.14))-L0*s**1.25],1); N=np.tile([dx*6,1,.1],(14,1)); N/=np.linalg.norm(N,axis=1)[:,None]; L.append(ribbon(P,N,w*(.45+.55*ss(0,.3,s))*(1-ss(.55,1,s)*.96),.020*(1-.7*ss(.6,1,s)),p,s))
    a=np.linspace(0,2*np.pi,13)[:-1]
    for sg in (-1,1): L.append(lock(D(44*sg),D(60*sg),.40,2.80,.054,.012,.018,.002,.015,p,14,bend=.10*sg)); L.append(lock(D(14*sg),D(46*sg),.30,1.84,.064,.014,.022,.006,.016,p,13))
    L.append(lock(D(6),D(-16),.30,1.64,.052,.016,.024,.006,.015,p,12)); o=heap('Hair_B',L)
    t=tube('tie',[tie+[.028*math.cos(q),.012,.028*math.sin(q)] for q in a],.010,.010,mat('Painted'),GOLD,6,up=[[math.cos(q),0,math.sin(q)] for q in a],closed=True); o=join('Hair_B',[o,t]); o['bone']='head'; return o
def hairC(p):
    L=[cap(p,LINE)]
    for r,(t0,t1,n,w,fl,off) in enumerate(((.80,2.02,12,.086,.022,.010),(.45,1.62,11,.092,.036,.016),(.08,1.12,8,.092,.046,.022))):
        for i in range(n):
            a=-180+360*(i+.5*(r%2))/n; f=abs(a)<62
            if f and r==0: continue
            L.append(lock(D(a),D(a+14),t0,min(t1,1.42) if f else t1,w,.006,off,fl*(.5 if f else 1),.022,p,11,root=.4))
    for a0,a1,t1,w in ((-18,-50,1.68,.070),(-4,-22,1.62,.074),(10,10,1.60,.066),(24,42,1.68,.074)): L.append(lock(D(a0),D(a1),.25,t1,w,.018,.026,.012,.020,p,12,root=.5))
    for sg in (-1,1): L.append(lock(D(78*sg),D(70*sg),.45,2.20,.058,.012,.016,0,.015,p,12))
    return heap('Hair_C',L)
# ------------------------------------------------------------------ clothes
def off(shape,g,lo,hi,h,tris,name,**k):
    V,Q=field(bodyf(SH[shape],grow=g,**k),lo,hi,h); o=mesh(name,V,Q,[mat('Painted')]); relax(o,4); fewer(o,tris); return o
def cloth(P,t=None): z=P[:,2]; return mixc(CLO2,CLO1,ss(.45,1.25,z))*(1+.10*np.sin(P[:,0]*40)*0)[:,None]
def thick(o,t): s=o.modifiers.new('s','SOLIDIFY'); s.thickness=t; s.offset=1; apply(o)
def ringpts(z,a,bn,bp,ph,cy=0): return np.stack([a*np.sin(ph),np.where(np.cos(ph)>0,-bn*np.cos(ph),-bp*np.cos(ph))+cy,np.full_like(ph,z)],1)
def trim(path,up,w=.007,h=.004,closed=False,col=GOLD): return tube('trim',path,w,h,mat('Gold',.35,.6),col,5,up=up,closed=closed)
def skirtw(P):
    x,y,z=P.T; W=bodyw(np.stack([x*0,y*0,np.full_like(x,1.06)],1)); W={k:v*0 for k,v in W.items()}; leg=ss(1.07,.82,z)*.92; low=ss(.60,.42,z)*.55
    s=ss(-.05,.05,x); W['hips']=1-leg
    for n,m in (('.l',s),('.r',1-s)): W['upperleg'+n]=leg*m*(1-low); W['lowerleg'+n]=leg*m*low
    return norm(W)
def sleevew(P):
    W=bodyw(np.stack([P[:,0],P[:,1]*.3,np.full(len(P),1.482)],1)); return W
def robe(shape):
    sh=SH[shape]; T=sh['tor']; z=[t[0] for t in T]; A,Bn,Bp=(curve(z,[t[i] for t in T]) for i in (1,2,3)); parts=[]
    o=off(shape,.013,(0,-.18,.98),(.48,.18,1.70),.006,2300,'bod',hands=False,feet=False)
    v0,z0=.052,1.335; nn=np.array([1.545-z0,0,-v0]); nn/=np.linalg.norm(nn)
    cut(o,(0,0,1.075),(0,0,1)); cut(o,(.40,0,0),(1,0,0)); cut(o,(-.40,0,0),(1,0,0)); cut(o,(0,0,1.552),(0,0,1),only=lambda c:abs(c.x)<.10); cut(o,(0,0,z0),tuple(nn)); cut(o,(0,0,z0),(-nn[0],0,nn[2]))
    drop(o,lambda c:c.z<1.075 or (c.z>1.552 and abs(c.x)<.10) or abs(c.x)>.40 or (c.y<0 and c.z>z0 and abs(c.x)/v0<(c.z-z0)/(1.545-z0))); drop(o,lambda c:abs(c.x)<.280 and c.z>max(1.33+.62*abs(c.x) if c.z<1.42 else 0,1.32) and not (c.y<.02 and abs(c.x)<.115) and not (c.z>1.50 and abs(c.x)<.125)); thick(o,.005); paint(o,cloth); groups(o,bodyw(pts(o))); parts.append(o)
    g=.020; a0,bn0,bp0=A(1.09)+g,Bn(1.09)+g,Bp(1.09)+g; hem=.33
    R,Cn=12,55; rows=[]; zs=np.linspace(1.100,hem,R)
    for zz in zs:
        t=(1.100-zz)/(1.100-hem); op=.10+.42*t**1.1; ph=np.linspace(op,2*np.pi-op,Cn); fold=1+.15*t**1.3*(np.abs(np.cos(4.5*(ph-np.pi)))**.8-.55); hipa=max(A(zz) if zz>.86 else 0,0)+.03
        lg=(.089+SH[shape]['leg'][4][1]+.026)*(.62+.38*ss(1.100,.93,zz)); a=a0+(.300-a0)*t**.85; a=float(np.logaddexp(a*90,lg*90)/90)-.006*(1-t)*ss(0,.1,t); bn=bn0+(.235-bn0)*t**.8+.012*ss(0,.12,t); bp=bp0+(.275-bp0)*t**.8+.020*ss(0,.12,t); q=ringpts(zz,a*fold,bn*fold,bp*fold,ph); q[:,2]+=.030*t*np.cos(ph)*-1*.6; rows.append(q)
    G=np.array(rows); o=sheet('skirt',G,mat('Painted'),lambda P,t:cloth(P)*np.tile(.74+.26*np.abs(np.cos(4.5*(np.linspace(0,1,Cn)*5.6-2.8)))**.6,R)[:,None],.007,lining=LINE2); groups(o,skirtw(pts(o))); parts.append(o)
    out=lambda q:q*[1,1,0]/np.linalg.norm(q*[1,1,0],axis=1)[:,None]
    for path in (G[-1],G[:,0],G[:,-1]): t=trim(path,out(path),.010,.0065); groups(t,skirtw(pts(t))); parts.append(t)
    band=G[-2]; t=trim(band,out(band),.0050,.0085); groups(t,skirtw(pts(t))); parts.append(t)
    for sg in (1,-1):       # sleeves
        xs=np.linspace(.36,.700,9); ph=np.linspace(0,2*np.pi,21)[:-1]; ar=curve(*zip(*sh['arm'])); rows=[]
        for x in xs:
            t=(x-.36)/.34; r=ar(x)+.018; ry=r+(.066-r)*t**1.3; ru=r+(.046-r)*t; rd=r+(.128-r)*t**1.6; c,s=np.cos(ph),np.sin(ph); rows.append(np.stack([np.full(20,x)+.035*t*(-s)*.5,armY(x)+ry*c,1.482+np.where(s>0,ru,rd)*s],1)*[sg,1,1])
        G2=np.array(rows)[:, ::sg]; o=sheet('sleeve',G2,mat('Painted'),lambda P,t:mixc(CLO1,CLO2,t),.006,True,lining=LINE2*.8); groups(o,sleevew(pts(o))); parts.append(o)
        c0=np.array([0,armY(.7),1.47]); up=(G2[-1]-c0)*[0,1,1]; t=trim(G2[-1],up/np.linalg.norm(up,axis=1)[:,None],.010,.0065,True); groups(t,sleevew(pts(t))); parts.append(t); up=(G2[0]-c0)*[0,1,1]; t=trim(G2[0]+up*.05,up/np.linalg.norm(up,axis=1)[:,None],.009,.005,True); groups(t,sleevew(pts(t))); parts.append(t)
    # a short cape over the shoulders
    o=off(shape,.0235,(0,-.18,1.20),(.40,.18,1.70),.006,1900,'cape',hands=False,feet=False); ct=lambda c:1.372+.055*min(abs(c.x)/.2,1)**2
    [cut(o,(0,0,1.285),(-.62*s,0,1),only=lambda c:c.x*s>-.002 and c.z<1.42) for s in (1,-1)]; cut(o,(.318,0,0),(1,0,0)); cut(o,(-.318,0,0),(1,0,0)); cut(o,(0,0,1.556),(0,0,1),only=lambda c:abs(c.x)<.10); m2=np.array([1.545-z0+.02,0,-v0-.012]); m2/=np.linalg.norm(m2)
    for s in (1,-1): cut(o,(0,0,z0-.02),(s*m2[0],0,m2[2]),only=lambda c:c.y<0 and abs(c.x)<.14)
    drop(o,lambda c:c.z<1.285+.62*abs(c.x) and c.z<1.42 or abs(c.x)>.318 or (c.z>1.556 and abs(c.x)<.10) or (c.y<0 and abs(c.x)/(v0+.012)<(c.z-z0+.02)/(1.545-z0+.02)))
    for P0,N0 in edges(o):
        P0,N0=even(P0,N0,.016); low=(P0[:,2]<1.44)&(np.abs(P0[:,0])<.20)&((np.abs(P0[:,0])>.03)|(P0[:,1]>0)|(P0[:,2]<1.31)); shut=P0[:,2].max()<1.53 and np.abs(P0[:,0]).min()>.2
        if not shut:
            if not (~low).any(): continue
            k=int(np.nonzero(~low)[0][0]); P0,N0,low=[np.roll(q,-k,0) for q in (P0,N0,low)]; run=[];runs=[]
            for q in range(len(low)+1):
                if q<len(low) and low[q]: run.append(q)
                elif run: runs.append(run); run=[]
            for q in runs:
                if len(q)>4: t=trim(P0[q],N0[q],.0065,.0045); groups(t,bodyw(pts(t))); parts.append(t)
            continue
        t=trim(P0,N0,.0065,.0045,True); groups(t,bodyw(pts(t))); parts.append(t)
    thick(o,.004); paint(o,lambda P:mixc(CAPE,CAPE*.82,ss(1.52,1.38,P[:,2]))); groups(o,bodyw(pts(o))); parts.append(o)
    ph=np.linspace(0,2*np.pi,41)[:-1]; bl=ringpts(1.100,a0+.006,bn0+.006,bp0+.006,ph); t=tube('belt',bl,.022,.008,mat('Painted'),LEA,8,up=out(bl),closed=True); parts.append(t); groups(t,bodyw(pts(t)))
    y=-bn0-.018; bk=[(x*.026,y,1.100+q*.026) for x,q in ((0,1.25),(1.15,0),(0,-1.25),(-1.15,0))]; t=trim(bk,[[0,-1,0]]*4,.006,.007,True); groups(t,bodyw(pts(t))); parts.append(t)
    gem=tube('gem',[(0,y0-.012,z0-.022),(0,y0-.018,z0-.004),(0,y0-.012,z0+.014)] if (y0:=-Bn(z0)-.022) else 0,[.006,.017,.006],[.004,.010,.004],mat('Painted'),hexc('#46d3e6'),8,up=[[0,-1,0]]*3); groups(gem,bodyw(pts(gem))); parts.append(gem); t=trim([(.022*math.sin(a),y0-.010,z0-.004+.026*math.cos(a)) for a in np.linspace(0,2*np.pi,13)[:-1]],[[0,-1,0]]*12,.006,.006,True); groups(t,bodyw(pts(t))); parts.append(t)
    # a collar that stands
    ph=np.linspace(.62,2*np.pi-.62,25); rows=[]
    for k in range(5): s=k/4; aa=A(1.545)+.013+.004*s; rows.append(ringpts(1.530+.062*s,aa+.018*s*s,Bn(1.545)+.016+.02*s,Bp(1.545)+.014+.014*s*s,ph)+[0,0,0])
    G3=np.array(rows); G3[:,:,2]+=.018*(-np.cos(ph))[None]*np.linspace(0,1,5)[:,None]; o=sheet('collar',G3,mat('Painted'),lambda P,t:CLO1*np.ones((len(P),1)),.006); groups(o,bodyw(pts(o)*[1,1,0]+[0,0,1.55])); parts.append(o)
    t=trim(G3[-1],out(G3[-1]),.006,.005); groups(t,bodyw(pts(t)*[1,1,0]+[0,0,1.55])); parts.append(t)
    f=bodyf(sh,grow=.020,hands=False,feet=False)     # the edge of its neck, laid on the front of it
    for sg in (1,-1):
        zz=np.linspace(z0-.004,1.548,12); xx=sg*v0*np.clip((zz-z0)/(1.545-z0),0,1); ys=np.linspace(-.18,0,181); path=[]
        for x,q in zip(xx,zz): d=f(np.full(181,abs(x)),ys,np.full(181,q)); i=int(np.argmax(d<0)); path.append((x,ys[i],q))
        t=trim(path,[[0,-1,.2]]*12,.008,.005); groups(t,bodyw(pts(t))); parts.append(t)
    return join('Wear_Robe',parts)
def trousers(shape):
    o=off(shape,.0065,(0,-.18,.20),(.26,.18,1.18),.0062,2600,'Wear_Trousers',hands=False,feet=False); cut(o,(0,0,1.10),(0,0,1)); cut(o,(0,0,.27),(0,0,1)); drop(o,lambda c:c.z>1.10 or c.z<.27); paint(o,lambda P:mixc(INK*1.3,hexc('#4a4878'),ss(.3,1.0,P[:,2]))); groups(o,bodyw(pts(o))); return o
def boots(shape):
    o=off(shape,.0135,(0,-.19,-.02),(.26,.18,.60),.0058,2600,'b',hands=False); cut(o,(0,0,.405),(0,0,1)); drop(o,lambda c:c.z>.405); P=pts(o); P[:,2]=np.where(P[:,2]<.012,.004+P[:,2]*.2,P[:,2]); put(o,P); paint(o,lambda P:mixc(LEA2,LEA,ss(.0,.10,P[:,2])*.6+ss(.1,.4,P[:,2])*.4)); groups(o,bodyw(pts(o))); parts=[o]; lr=curve(*zip(*SH[shape]['leg']))
    ph=np.linspace(0,2*np.pi,25)[:-1]
    for sg in (1,-1):
        rows=[]
        for k,(z,g) in enumerate(((.335,.016),(.350,.022),(.395,.024),(.432,.0265),(.440,.021))): r=lr(min(z,.42))+g; c=np.stack([.089*sg+r*np.cos(ph),legY(z)+.004+r*np.sin(ph),np.full(24,z)-.016*np.where(np.sin(ph)<0,-np.sin(ph),0)*(k>1)*-1],1); rows.append(c)
        G=np.array(rows); t=sheet('cuff',G,mat('Painted'),lambda P,t:np.tile(LEA*1.25,(len(P),1)),.006,True); groups(t,bodyw(pts(t))); parts.append(t); c=G[3].mean(0); u=(G[3]-c)*[1,1,0]; t=trim(G[3],u/np.linalg.norm(u,axis=1)[:,None],.006,.005,True); groups(t,bodyw(pts(t))); parts.append(t)
    return join('Wear_Boots',parts)
def gloves(shape):
    o=off(shape,.0035,(.5,-.10,1.40),(.90,.10,1.54),.0042,2400,'g'); return o
def hat():
    parts=[]; base=np.array([0,.016,1.905]); ph=np.linspace(0,2*np.pi,37)[:-1]; m=mat('Painted'); tilt=.13
    def T(q): c,s=math.cos(tilt),math.sin(tilt); d=q-base; return np.stack([d[:,0],d[:,1]*c+d[:,2]*s*1,-d[:,1]*s*-1*-1+d[:,2]*c],1)+base
    rows=[]
    for k in range(7): t=k/6; r=1+1.02*t**.9; rows.append(np.stack([.143*r*np.sin(ph),.016-.153*r*np.cos(ph),1.905-.030*t**1.6+.022*np.sin(2*ph+.6)*t**2+.012*np.sin(3*ph)*t**2],1))
    br=np.array(rows); o=sheet('brim',np.array([T(r) for r in br]),m,lambda P,t:mixc(CLO1,CLO2,t*.8),.010,True); parts.append(o); e=T(br[-1]); u=e-base; parts.append(trim(e,u/np.linalg.norm(u,axis=1)[:,None],.009,.009,True))
    st=[(0,0,0,.146),(0,0,.03,.146),(0,.004,.08,.128),(.004,.012,.14,.104),(.012,.026,.20,.080),(.026,.050,.255,.060),(.048,.086,.295,.044),(.078,.124,.312,.031),(.110,.152,.300,.020),(.135,.168,.272,.010),(.146,.174,.250,.002)]
    cs=np.array([s[:3] for s in st]); tg=np.gradient(cs,axis=0); tg/=np.linalg.norm(tg,axis=1)[:,None]; rows=[]
    for i,(x,y,z,r) in enumerate(st):
        s=np.cross(tg[i],[0,1,0.001]); s=np.array([1,0,0]) if i<3 else np.cross([0,1,0],tg[i])/np.linalg.norm(np.cross([0,1,0],tg[i])); f=np.cross(tg[i],s); rr=r*(1+(.05*np.sin(3*ph+i) if 2<i<9 else 0)); rows.append(T(base+cs[i]+np.outer(np.sin(ph)*rr,s)-np.outer(np.cos(ph)*rr*1.06,f)))
    o=sheet('cone',np.array(rows),m,lambda P,t:mixc(CLO1*1.05,CLO2,ss(.3,1,t)),0,True); b=bmesh.new(); b.from_mesh(o.data); bmesh.ops.recalc_face_normals(b,faces=b.faces); b.to_mesh(o.data); b.free(); parts.append(o)
    r=(rows[1]*.75+rows[2]*.25); c=r.mean(0); u=r-c; u/=np.linalg.norm(u,axis=1)[:,None]; parts.append(tube('band',r,.017,.007,mat('Gold',.35,.6),GOLD,6,up=u,closed=True)); o=join('Wear_Hat',parts); o['bone']='head'; return o
ZM=([0,.133,.552,.921,1.059,1.292,1.40,1.56,1.655],[0,.135,.612,1.030,1.150,1.327,1.414,1.570,1.634]); HEAD=-.021
def warp(P,rigid=False):
    P=np.array(P,float); 
    if rigid: P[:,2]+=HEAD; return P
    z=P[:,2]; P[:,2]=np.where(z>1.655,z+HEAD,np.interp(z,*ZM)); ax=np.abs(P[:,0]); hi=ss(1.05,1.30,z); P[:,0]=np.sign(P[:,0])*(ax-.018*np.minimum(ax/.17,1)*hi); return P
def build(shape):
    p=PAL[shape]; body(shape); H=[head(shape),hairA(p),hairB(p),hairC(p),hat()]; robe(shape); trousers(shape); boots(shape)
    for o in H:
        P=pts(o); k=ss(1.60,1.66,P[:,2]) if o.name.startswith('Head') else np.ones(len(P)); s=np.array([1.09,1.07,1.07]); f=ss(-.02,-.08,P[:,1])*o.name.startswith('Head'); P2=P.copy(); P2[:,2]+=np.maximum(1.765-P[:,2],0)*.11*np.maximum(f,o.name.startswith('Head')*.6); q=(P2-[0,.012,1.94])*s+[0,.004,1.930]; put(o,P*(1-k[:,None])+q*k[:,None])
    for o in bpy.context.scene.collection.objects:
        if o.type=='MESH' and o.name.split('.')[0] in ('Body','Head','Hair_A','Hair_B','Hair_C','Wear_Robe','Wear_Hat','Wear_Trousers','Wear_Boots') and not o.get('done'): o['done']=1; put(o,warp(pts(o),o.name.startswith(('Hair','Wear_Hat'))))

LOOKS={'violet':('#5a35a8','#3558b8','#f3e9f7','#d9a24a'),'ember':('#a3242e','#d8571f','#3a2230','#f2b84a'),'frost':('#e8f2fb','#6fb6e6','#2f5f9e','#9fd8f2'),'grove':('#2f6b45','#7fae3c','#f0e4bd','#c98a3c'),'night':('#23233f','#4b3f86','#8d1f3c','#b04060')}
SKINS={'rose':('#f6cdb0','#ee9d86'),'tan':('#dca27a','#c4785a'),'deep':('#8a5638','#6e3b28'),'pale':('#fbe3d6','#f2ab9e')}
HAIRS={'plum':('#7c3f8f','#b266c4','#f0a8d0','#ffe3f4'),'chestnut':('#4a2c22','#83503a','#c98a55','#ffd9a0'),'gold':('#a8661f','#e8b04a','#fff0b0','#fffbe6'),'ink':('#17182b','#2c3155','#5a68a8','#b9c8ff'),'silver':('#7f8fb0','#c3cfe6','#ffffff','#ffffff'),'flame':('#7c1c14','#d2451f','#ffb14a','#ffe9b0')}
def wear(shape,look,skin,hair):
    global CLO1,CLO2,CAPE,LINE2,SKIN,WARM
    CLO1,CLO2,CAPE,LINE2=[hexc(h) for h in LOOKS[look]]; LINE2=LINE2*.75; SKIN,WARM=[hexc(h) for h in SKINS[skin]]; PAL[shape]=[hexc(h) for h in HAIRS[hair]]; BROW[shape]=PAL[shape][0]*.8
