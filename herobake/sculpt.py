# Sculpt the powerhouse from the measurements of the design sheet. Units: metres, front is -z, his right is +x.
# Numbers in the tables are pixels of the 2x cutout (front axis X=340, side X, height Y); K turns them into metres.
import numpy as np,json,base64,sys
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.interpolate import PchipInterpolator as PC
K=.002775/2;FY=1416;ZC=936   # 2x pixels per metre, sole line, side view x of z=0
Xf=lambda X:(340-X)*K
Yf=lambda Y:(FY-Y)*K
Zs=lambda X:(ZC-X)*K
def tube(p,rows,n=2.0,cap=.03):
    """rows: Y, front centre X, front half width, side front X, side back X"""
    r=np.array(rows,float);yy=np.linspace(r[0,0],r[-1,0],160);r=np.stack([yy]+[PC(r[:,0],r[:,i])(yy) for i in range(1,5)],1);y=Yf(r[:,0])[::-1];cx=Xf(r[:,1])[::-1];hw=(r[:,2]*K)[::-1];zf=Zs(r[:,3])[::-1];zb=Zs(r[:,4])[::-1]
    Y=np.clip(p[1],y[0],y[-1]);X=p[0]-np.interp(Y,y,cx);zfr=np.interp(Y,y,zf);zba=np.interp(Y,y,zb);Z=p[2]-(zfr+zba)/2;W=np.interp(Y,y,hw);D=(zba-zfr)/2
    q=(np.abs(X/W)**n+np.abs(Z/D)**n)**(1/n);m=np.minimum(W,D);L=np.sqrt(X*X+Z*Z)+1e-6
    d=np.where(q>1e-3,L*(1-1/np.maximum(q,1e-3)),-m);d=np.maximum(d,-m);e=np.abs(p[1]-Y);return np.where(e>0,np.where(d>0,np.sqrt(d*d+e*e),np.maximum(d,e-0)),d)
def ball(p,c,r,rot=0,axis='z'):
    x,y,z=p[0]-c[0],p[1]-c[1],p[2]-c[2]
    if rot:
        s,co=np.sin(rot),np.cos(rot)
        if axis=='z':x,y=x*co+y*s,-x*s+y*co
        elif axis=='x':y,z=y*co+z*s,-y*s+z*co
        else:x,z=x*co+z*s,-x*s+z*co
    k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2);k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-9;return k0*(k0-1)/k1
def cap(p,a,b,ra,rb):
    a=np.array(a,float);b=np.array(b,float);d=b-a;t=np.clip(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/(d@d),0,1);return np.sqrt((p[0]-a[0]-t*d[0])**2+(p[1]-a[1]-t*d[1])**2+(p[2]-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
def su(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def ss(a,b,k):return -su(-a,b,k)
def F(X,Y,S):return (Xf(X),Yf(Y),Zs(S))
def R(a,b,c):return (a*K,b*K,c*K)
def grid(lo,hi,h):
    ax=[np.arange(l,u+h,h,dtype=np.float32) for l,u in zip(lo,hi)];return np.stack(np.meshgrid(*ax,indexing='ij')),ax
def torso(p):
    d=tube(p,[[258,340,40,966,884],[285,340,50,975,868],[305,340,80,985,852],[325,340,104,1000,845],[360,340,134,1024,838],[400,340,146,1036,838],[440,340,137,1036,842],[480,340,126,1030,850],[520,340,116,1026,858],[560,340,111,1024,862],[600,340,110,1022,862],[640,340,115,1020,854],[680,340,124,1015,842],[710,340,122,1010,838],[740,340,100,1005,842],[765,340,60,985,860]],2.35)
    d=su(d,ball(p,F(278,385,992),R(66,44,46),-.12),.02)                       # chest
    d=ss(d,cap(p,F(340,360,1052),F(340,650,1036),.008,.006),.012)              # middle line
    for y,w in((455,26),(505,27),(555,27),(605,24)):d=su(d,ball(p,F(312,y,1008),R(27,w*.95,18)),.012)   # abdominals
    d=su(d,ball(p,F(238,450,930),R(32,62,62),.12),.02)                        # lats
    d=su(d,ball(p,F(290,350,850),R(56,60,26)),.02)                              # shoulder blade
    d=su(d,ball(p,F(290,712,862),R(50,54,36)),.02)                              # seat
    d=su(d,ball(p,F(262,310,905),R(66,24,38),.42),.025)                        # trapezius
    return d
def collar(p):
    a=tube(p,[[226,340,51,952,872],[262,340,57,968,866],[284,340,60,968,862],[306,340,50,950,868]],2.1);b=tube(p,[[200,340,44,943,880],[300,340,50,962,872]],2.1);return np.maximum(a,-b)
def leg(p):
    d=tube(p,[[630,292,38,990,868],[690,270,61,1008,850],[735,266,71,1016,848],[780,260,71,1014,856],[840,250,68,1008,864],[900,244,60,1000,876],[940,242,50,990,884],[975,239,40,982,884],[1005,238,38,976,878],[1040,238,43,962,862],[1075,236,53,957,842],[1110,232,53,951,836],[1140,230,48,947,836],[1180,227,40,939,844],[1220,225,34,932,852],[1250,224,31,930,858]],2.1)
    d=su(d,ball(p,F(232,850,960),R(34,95,44),.03),.02);d=su(d,ball(p,F(264,905,958),R(22,44,32),-.1),.02);d=su(d,ball(p,F(214,1095,862),R(26,58,26)),.02);d=su(d,ball(p,F(252,1088,866),R(24,52,28)),.02)
    # knee plate
    k=ball(p,F(232,1005,972),R(27,42,17));d=su(d,k,.006);return d
def boot(p):
    d=tube(p,[[1218,226,33,944,850],[1245,224,37,948,846],[1285,221,38,955,845],[1320,220,40,968,843],[1350,219,40,985,842]],2.2)
    q=turn(p);t=ball(q,(0,.062,-.112),(.06,.056,.105));t=su(t,ball(q,(0,.075,-.03),(.052,.075,.10)),.04);t=su(t,ball(q,(0,.055,.045),(.049,.055,.05)),.03);d=su(d,t,.03)
    x,y,z=q;s=(np.abs(x/.064)**2.6+np.abs((z+.066)/.158)**2.6)**(1/2.6);sole=np.maximum((s-1)*.06,np.abs(y-.017)-.017);d=su(np.maximum(d,.012-y),sole,.004);return d
FOOT=(Xf(221),Zs(905))
def turn(p,a=.2):
    x,z=p[0]-FOOT[0],p[2]-FOOT[1];s,c=np.sin(a),np.cos(a);return np.stack([x*c+z*s,p[1],-x*s+z*c])
def arm(p):
    u=tube(p,[[318,196,36,940,852],[345,180,44,955,838],[380,170,46,960,836],[430,158,41,950,832],[480,148,38,936,834],[515,132,36,922,842],[545,118,36,925,850]],2.05)
    u=su(u,ball(p,F(168,356,898),R(43,58,60),.22),.02);u=su(u,ball(p,F(152,450,918),R(32,52,34),.2),.015);u=su(u,ball(p,F(150,440,858),R(32,58,28),.2),.015)
    g=tube(p,[[538,117,47,942,848],[552,113,48,950,846],[600,105,46,956,852],[650,95,38,966,870],[690,88,32,972,888],[702,88,30,972,892]],2.5)
    w=tube(p,[[696,86,24,966,900],[720,90,27,975,908],[748,94,29,986,918]],2.3)
    return u,g,w
def handf(p):
    d=ball(p,F(98,762,955),R(26,40,34),.15)
    for i,(s,l) in enumerate(((990,.9),(972,1),(953,.97),(934,.82))):
        a=F(92,782,s-4);b=F(98,782+36*l,s+4);c=F(112,782+58*l,s+6);d=su(d,cap(p,a,b,.0125,.0115),.006);d=su(d,cap(p,b,c,.0115,.0095),.004);d=su(d,ball(p,F(78,776,s-2),R(9,9,8)),.003)
    a=F(116,738,972);b=F(134,768,984);c=F(133,798,990);d=su(d,cap(p,a,b,.0165,.0135),.008);d=su(d,cap(p,b,c,.0135,.0105),.004);return d
def drape(p):
    # gathered cloth over the shoulders: folds that fan out from the clasp and hang round the back
    IN=np.array([(252,288,1003),(262,268,965),(268,261,915),(282,268,872),(318,280,850),(340,282,848)],float);OUT=np.array([(250,303,1003),(198,290,955),(172,284,900),(182,312,842),(262,350,814),(340,370,812)],float);RR=(.0055,.0115,.013,.0135,.014,.014)
    t0=np.arange(6);t=np.linspace(0,5,16);d=np.full(p.shape[1:],1.)
    m=(p[1]>1.38)&(p[1]<1.66)&(p[0]<.27);q=p[:,m];e=np.full(q.shape[1],1.)
    for i in range(7):
        o=i/6;w=IN+(OUT-IN)*o;c=np.stack([PC(t0,w[:,k])(t) for k in range(3)],1);r=np.interp(t,t0,RR)*(1.12 if i%2 else .92);pt=[F(*a) for a in c];g=np.full(q.shape[1],1.)
        for a,b,ra,rb in zip(pt,pt[1:],r,r[1:]):g=np.minimum(g,cap(q,a,b,ra,rb))
        e=su(e,g,.009)
    d[m]=e;return d
def clasp(p):return ball(p,F(246,301,1005),R(20,18.5,9),.5,'x')
def body(p):
    u,g,w=arm(p);t=torso(p);d=su(t,u,.022);dr=drape(p);l=leg(p);d=su(d,l,.035);d=np.minimum(d,g);d=np.minimum(d,w);d=su(d,handf(p),.004);d=np.minimum(d,boot(p));d=su(d,collar(p),.004);d=np.minimum(d,dr);return d
MASK=[(270,106),(300,110),(329,122),(340,124),(340,156),(322,167),(302,181),(284,160)]
def poly(x,y,pts):
    d=np.full(x.shape,1e9);ins=np.zeros(x.shape,bool);n=len(pts)
    for i in range(n):
        ax,ay=pts[i];bx,by=pts[(i+1)%n];ex,ey=bx-ax,by-ay;t=np.clip(((x-ax)*ex+(y-ay)*ey)/(ex*ex+ey*ey),0,1);d=np.minimum(d,(x-ax-t*ex)**2+(y-ay-t*ey)**2);c=((ay>y)!=(by>y));ins^=c&(x<(ex*(y-ay)/(ey if ey else 1e-9)+ax))
    return np.where(ins,-1,1)*np.sqrt(d)
def face(p):
    f=F;d=tube(p,[[40,340,20,965,905],[52,340,38,992,882],[70,340,50,1008,868],[90,340,55,1015,863],[110,340,57,1019,863],[127,340,57.5,1021,868],[145,340,56,1019,875],[165,340,55,1019,882],[185,340,53,1021,892],[200,340,50.5,1021,905],[212,340,46,1020,918],[224,340,36,1017,932],[234,340,25,1012,946],[241,340,11,1000,962]],2.25)
    d=ss(d,ball(p,f(309,146,1019),R(18,10,10)),.014);d=su(d,ball(p,f(309,147,995),R(17,12,15)),.004)      # eye socket and lid
    d=su(d,ball(p,f(305,170,994),R(18,12,18),.2),.02)                    # cheekbone
    d=ss(d,ball(p,f(297,192,1016),R(10,14,7)),.016)                      # hollow under it
    d=su(d,cap(p,f(340,136,1014),f(340,166,1026),.0055,.0085),.012);d=su(d,ball(p,f(329,171,1018),R(9,6.5,10)),.006)   # nose
    d=su(d,cap(p,f(340,191.5,1022),f(318,196,1016),.005,.0035),.005);d=su(d,cap(p,f(340,201,1019),f(320,199.5,1015),.0068,.0045),.006)      # lips
    d=su(d,ball(p,f(340,226,1006),R(17,11,12)),.014)                     # chin
    e=ball(p,f(281,155,930),R(7,24,15),-.16);e=ss(e,ball(p,f(272,152,933),R(5,15,9)),.004);d=su(d,e,.008)
    return d
def head(p):
    d=face(p);x=340-np.abs(p[0])/K;y=FY-p[1]/K;m=poly(x,y,MASK);h=poly(x,y,[(295,146),(302,140),(314,140),(324,149),(312,153),(301,152)])
    shell=np.maximum(np.maximum(d-.0028,m*K),np.maximum(-h*K,(960-(ZC-p[2]/K))*K));d=su(d,shell,.0025)
    return su(d,tube(p,[[185,340,40,952,884],[290,340,45,955,880]],2.05),.02)
HL=([Zs(a) for a in(1030,1000,985,965,935,905,880,860)],[Yf(a) for a in(92,93,97,108,118,124,134,142)])
CURL=None
def curls():
    # little clumps of curls sitting on the skull above the hairline
    global CURL
    if CURL is not None:return CURL
    rng=np.random.default_rng(7);n=1500;i=np.arange(n)+.5;ph=np.arccos(1-1.5*i/n);th=np.pi*(1+5**.5)*i;v=np.stack([np.sin(ph)*np.cos(th),np.cos(ph),np.sin(ph)*np.sin(th)]);c0=np.array(F(340,112,940))[:,None];lo,hi=np.zeros(n),np.full(n,.2)
    for _ in range(22):
        mid=(lo+hi)/2;q=c0+v*mid;q[0]=np.abs(q[0]);ins=face(q)<.007;lo=np.where(ins,mid,lo);hi=np.where(ins,hi,mid)
    c=(c0+v*lo).T;top=np.clip((c[:,1]-Yf(100))/.07,0,1);c+=v.T*(top*.010+rng.uniform(-.002,.004,n))[:,None];r=rng.uniform(.0058,.0088,n)*(.8+.35*top);c+=rng.normal(0,.0015,c.shape);k=c[:,1]>np.interp(c[:,2],HL[0][::-1] if HL[0][0]>HL[0][-1] else HL[0],HL[1][::-1] if HL[0][0]>HL[0][-1] else HL[1])+.002
    CURL=(c[k],r[k]);return CURL
def hair(p):
    zz=np.array(HL[0]);yy=np.array(HL[1]);o=np.argsort(zz);lim=np.interp(p[2],zz[o],yy[o]);top=np.clip((p[1]-Yf(100))/.07,0,1);a=p.copy();a[0]=np.abs(a[0]);d=np.maximum(face(a)-.004-.010*top,lim-p[1])
    for c,r in zip(*curls()):
        x0=c-r-.006;x1=c+r+.006;s=tuple(slice(max(0,int((x0[i]-GR[0][i])/GR[1])),int((x1[i]-GR[0][i])/GR[1])+2) for i in range(3)) if p.ndim==4 else None
        if s is None:
            m=np.abs(p-c[:,None]).max(0)<r+.006
            if m.any():d[m]=su(d[m],np.sqrt(((p[:,m]-c[:,None])**2).sum(0))-r,.0016)
        else:
            q=p[(slice(None),)+s];d[s]=su(d[s],np.sqrt(((q-c[:,None,None,None])**2).sum(0))-r,.0016)
    return d
GR=None
def normals(fn,v,e=.0025):
    p=v.T.astype(np.float64);g=np.stack([fn(p+np.array(o)[:,None]*e)-fn(p-np.array(o)[:,None]*e) for o in np.eye(3)],1);return g/np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
def build(fn,lo,hi,h,target):
    global GR
    GR=(lo,h);p,ax=grid(lo,hi,h);q=p.copy()
    if fn is not hair:q[0]=np.abs(q[0])
    d=fn(q).astype(np.float32);v,t,_,_=marching_cubes(d,0,spacing=(h,)*3);v=(v+np.array(lo)).astype(np.float32)
    v,t=fs.simplify(v,t.astype(np.int32),target_count=int(target));a=v.copy()
    if fn is hair:N=normals(fn,a,.0012)
    else:a[:,0]=np.abs(a[:,0]);N=normals(fn,a);N[v[:,0]<0,0]*=-1;N[np.abs(v[:,0])<.004,0]*=.5
    N/=np.linalg.norm(N,axis=1,keepdims=True)
    f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (f*N[t[:,0]]).sum()<0:t=t[:,::-1]
    return v,N,t
if __name__=='__main__':
    q=float(sys.argv[1]) if len(sys.argv)>1 else 1
    B=build(body,(-.44,-.01,-.26),(.44,1.68,.2),.0055*q,38000);print('body',len(B[0]),len(B[2]))
    H=build(head,(-.12,1.55,-.16),(.12,1.96,.13),.002*q,22000);print('head',len(H[0]),len(H[2]))
    G=build(hair,(-.13,1.70,-.17),(.13,1.98,.16),.0022*q,20000);print('hair',len(G[0]),len(G[2]))
    np.savez('/tmp/ref/mesh.npz',**{k+s:a for k,m in(('b',B),('h',H),('r',G)) for s,a in zip('vnt',m)})
