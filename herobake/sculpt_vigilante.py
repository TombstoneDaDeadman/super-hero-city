# Sculpt the vigilante from the measurements of his design sheet. He shares the skeleton, hands and muscles of sculpt.py.
# Numbers here are plain pixels of the sheet: front view x (axis 179), side view x (848 is z=0), height y.
import numpy as np,sys
import sculpt as s
from sculpt import ball,cap,su,ss,K,normals,grid
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.interpolate import PchipInterpolator as PC
k=K*2;FX=lambda x:(179-x)*k;FY=lambda y:(728-y)*k;FZ=lambda q:(848-q)*k
V=lambda x,y,q:(FX(x),FY(y),FZ(q));R=lambda *a:tuple(v*k for v in a)
def tube(p,rows,n=2.):return s.tube(p,[[(y-20)*2,(cx-9)*2,hw*2,680+(f-720)*2,680+(b-720)*2] for y,cx,hw,f,b in rows],n)
def box(p,c,r,e=.004,rot=0):
    x,y,z=p[0]-c[0],p[1]-c[1],p[2]-c[2]
    if rot:q,o=np.sin(rot),np.cos(rot);y,z=y*o+z*q,-y*q+z*o
    a=np.stack([np.abs(x)-r[0]+e,np.abs(y)-r[1]+e,np.abs(z)-r[2]+e]);return np.sqrt((np.maximum(a,0)**2).sum(0))+np.minimum(a.max(0),0)-e
def poly(x,y,pts):return s.poly(x,y,pts)
# ---- suit ----
def torso(p):
    d=s.torso(p);yy=728-p[1]/k
    d=su(d,np.maximum(d-.009,(np.abs(yy-338)-8)*k),.003);return su(d,box(p,V(179,341,891),R(17,10,6),.004),.003)
def arm(p):
    u,_,w=s.arm(p);x=179-p[0]/k;y=728-p[1]/k;z=848-p[2]/k
    q=su(u,ball(p,V(92,204,824),R(25,35,35),.12),.02)-.0095;pa=np.maximum(np.maximum(q,(y-(238-.42*(x-66)-np.maximum(np.abs(z-824)-13,0)*.7))*k),(166-y)*k)
    u=su(u,tube(p,[[272,73,16,847,801],[290,71,16,847,800],[310,69,15,850,804],[335,66,13,853,812]],2.1),.012)
    o=tube(p,[[283,53,9,838,812],[290,53,13,845,808],[302,53,15,851,806],[322,52,15,857,806],[345,49,13,862,815],[365,47,11,865,828],[377,46,9,865,834]],3.2)
    i=tube(p,[[306,72,19,851,803],[322,71,18,854,804],[342,67,16,857,812],[362,61,13,860,826],[374,60,12,862,832]],2.3)
    e=box(p,V(71,286,803),R(9.5,16,7),.008,.12);u=su(u,e,.012);return u,pa,su(o,i,.003),w
def handf(p):return su(s.handf(p),box(p,V(46,393,856),R(4.5,10.5,13),.004),.003)
def leg(p):
    d=tube(p,[[335,155,19,875,814],[365,144,30.5,884,805],[388,142,35,888,804],[410,139,35,887,808],[440,134.5,33.5,884,812],[470,131,29.5,880,818],[490,130,25,875,822],[507,128,21,871,822],[523,128,20,868,820],[540,128,22,862,811],[558,127.5,26,858,802],[575,126.5,27,856,799],[590,125,25,853,799],[610,123,20.5,850,804],[632,121,17,846,806],[650,120.5,16,845,808]],2.1)
    d=su(d,ball(p,s.F(232,850,960),s.R(34,95,44),.03),.02);d=su(d,ball(p,s.F(264,905,958),s.R(22,44,32),-.1),.02)
    a=box(p,V(125,526,868),R(13,25,9),.012,-.05);a=np.maximum(a,(np.abs(p[0]-FX(125))+np.abs(p[1]-FY(526))*.42-.0425)*.92);d=su(d,a,.004)
    sh=cap(p,V(123,566,846),V(120.5,656,836),.034,.031);sh=np.maximum(sh,(np.abs(p[0]-FX(121.5))-.022));sh=np.maximum(sh,-(p[1]-FY(658)));d=su(d,sh,.006);return d
def boot(p):
    d=tube(p,[[646,120.5,17.5,849,805],[662,120,19,853,803],[680,119,20,866,800],[696,119,20,876,800]],2.2);q=s.turn(p);t=ball(q,(0,.066,-.112),(.062,.06,.112));t=su(t,ball(q,(0,.08,-.03),(.055,.078,.10)),.04);t=su(t,ball(q,(0,.06,.045),(.052,.06,.056)),.03);d=su(d,t,.03)
    x,y,z=q;e=(np.abs(x/.068)**2.8+np.abs((z+.066)/.168)**2.6)**(1/2.7);sole=np.maximum((e-1)*.062,np.abs(y-.02)-.02);d=su(np.maximum(d,.016-y),sole,.003)
    st=box(p,V(113,679,868),R(17,12,14),.01,-.72);return su(d,np.maximum(st,d-.007),.003)
def body(p):
    u,pa,g,w=arm(p);d=su(torso(p),u,.022);d=su(d,leg(p),.02);d=np.minimum(d,np.minimum(pa,g));d=np.minimum(d,w);d=su(d,handf(p),.004);return np.minimum(d,boot(p))
# ---- fitted top of the coat: a solid around the torso with the slanted opening cut out ----
ROW=[[146,28,858,808],[151,46,866,802],[157,74,871,794],[164,97,876,788],[180,100,886,782],[200,98,894,779],[214,85,899,779],[224,75,901,780],[234,73,902,782],[245,76,903,786],[262,72.5,903,791],[282,68,902,795],[300,65,900,797],[320,66,898,797],[335,69,897,795],[352,74,896,791]]
def shell(p):return tube(p,[[y,179,w,f,b] for y,w,f,b in ROW],2.45)
OPEN_R=[(153,189),(148,212),(146,240),(145,270),(143,300),(139,330),(134,356)];OPEN_L=[(154,189),(165,207),(180,232),(195,258),(207,282),(218,302),(225,322),(233,356)]
def surf(x,y):
    """front face of the coat at a place of the front view"""
    lo,hi=-.35,.0;q=np.array([[FX(x)],[FY(y)],[0.]])
    for _ in range(24):
        m=(lo+hi)/2;q[2]=m;a=q.copy();a[0]=np.abs(a[0]);inside=under(a)[0]<0;lo,hi=(lo,m) if inside else (m,hi)
    return (FX(x),FY(y),lo)
def under(a):return su(shell(a),np.maximum(s.torso(a)-.009,(728-a[1]/k-347)*k),.02)
def coat(p):
    a=p.copy();a[0]=np.abs(a[0]);d=under(a);x=179-p[0]/k;ax=179-a[0]/k;y=728-p[1]/k;z=848-p[2]/k
    yo=np.where(z<835,(242-.40*(179-ax)-y),-9);d=d-.005*np.clip(yo/2.2+.5,0,1)              # the yoke lies over the back
    ep=np.maximum(np.maximum(np.abs(ax-122)-10,np.abs(z-836)-20)*k,-.0+0*d);d=np.where(y<175,d-.0035*np.clip(.5-ep/.003,0,1),d)          # shoulder tabs
    d=np.maximum(d,np.minimum(((82-ax)+(y-165)*.455)*.9,222-y)*k)                                   # armholes
    d=np.maximum(d,(y-347)*k)
    o=poly(x,y,OPEN_R[::-1]+[(153.5,187.5)]+OPEN_L)*k;d=np.maximum(d,-np.maximum(o,(862-z)*k))
    return np.maximum(d,(y-347)*k)
def rope(path,r,n=72,closed=False):
    """a clean round cord along a path: the piping of the coat"""
    P=np.array(path,float);t=np.r_[0,np.cumsum(np.linalg.norm(np.diff(P,axis=0),axis=1))];c=PC(t,P)(np.linspace(0,t[-1],n));T=np.gradient(c,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);a=np.tile([0.,0,1],(n,1));a-=T*(a*T).sum(1,keepdims=True);l=np.linalg.norm(a,axis=1,keepdims=True);a=np.where(l>.15,a/np.maximum(l,1e-9),np.cross(T,[1,0,0]));b=np.cross(T,a);m=8;g=np.arange(m)/m*2*np.pi
    N=np.cos(g)[None,:,None]*a[:,None]+np.sin(g)[None,:,None]*b[:,None];V_=(c[:,None]+N*r).reshape(-1,3);i=np.arange(n*m).reshape(n,m);j=np.roll(i,-1,1);q=np.concatenate([np.stack([i[:-1],j[:-1],i[1:]],-1).reshape(-1,3),np.stack([j[:-1],j[1:],i[1:]],-1).reshape(-1,3)]);N=N.reshape(-1,3);f=np.cross(V_[q[:,1]]-V_[q[:,0]],V_[q[:,2]]-V_[q[:,0]]);q=np.where(((f*N[q[:,0]]).sum(1)<0)[:,None],q[:,::-1],q);return V_,N,q
def piping():
    o=[]
    for L,e in((OPEN_R,[]),(OPEN_L,[])):
        c=np.array([surf(*q) for q in L]);c[:,2]+=.002;o.append(rope(c,.0062))
    for s_ in(1,-1):
        pts=[]
        for f in np.linspace(-.5*np.pi-1.02,1.5*np.pi-1.02-.0,44):
            lo,hi=0,.2
            for _ in range(24):
                m=(lo+hi)/2;y=196-np.sin(f)*m/k;z=FZ(824)+np.cos(f)*m;x=min(82+(y-165)*.455,107);q=np.array([[(179-x)*k],[FY(y)],[z]]);ins=under(q)[0]<0 and y<221;lo,hi=(m,hi) if ins else (lo,m)
            pts.append(((179-x)*k*s_,FY(y),z))
        P=np.array(pts);P[1:-1]=(P[:-2]+2*P[1:-1]+P[2:])/4;o.append(rope(P,.0062,96))
    return o
# ---- collar: a lofted sheet with a blue inside ----
RIM=[(0,810,112),(22,812,113.5),(37,826,118),(44,848,126),(42,866,136),(34,879,145),(21,889,154),(4,895,163)];BASE=[(0,806,143),(26,806,145),(39,822,149),(43,846,156),(40,864,164),(32,878,171),(20,889,177),(3,896,182)]
def collar():
    tn=lambda a:np.array([(FX(179-o),FY(y),FZ(q)) for o,q,y in a])
    VV,NN,TT,PP=[],[],[],[];nv=0
    for side in(1,-1):
        r,b=list(RIM),list(BASE)
        if side<0:r+=[(-14,897,170),(-30,895,178)];b+=[(-12,898,187),(-27,896,192)]
        r,b=tn(r),tn(b);t=np.arange(len(r));u=np.linspace(0,len(r)-1,64);r=PC(t,r)(u);b=PC(t,b)(u);h=np.linspace(0,1,12)[:,None,None];m=b+(r-b)*h;out=m-np.array([0,0,FZ(848)]);bulge=np.sin(np.pi*h)*.004
        du=np.gradient(m,axis=1);dh=np.gradient(m,axis=0);n=np.cross(dh,du);n/=np.linalg.norm(n,axis=2,keepdims=True);c=m-np.array([0,0,.02])
        if (n[6]*c[6]).sum()<0:n=-n
        lift=.004 if side<0 else 0;m=m+n*(bulge+lift*np.clip((u-5)/2,0,1)[None,:,None]);th=.0045
        rim=[(m[-1]+n[-1]*np.cos(a)*(th+.0012)+(m[-1]-m[-2])/np.linalg.norm(m[-1]-m[-2],axis=1,keepdims=True)*np.sin(a)*.006,a) for a in np.linspace(0,np.pi,6)]
        for M,N,part in((m+n*th,n,9),(m-n*th,-n,8),(np.stack([e for e,_ in rim]),np.stack([n[-1]*np.cos(a)+np.array([0,1,0])*np.sin(a) for _,a in rim]),9)):
            P=M.copy();Q=N.copy();P[:,:,0]*=side;Q[:,:,0]*=side;A,B=P.shape[:2];i=np.arange(A*B).reshape(A,B);q=np.concatenate([np.stack([i[:-1,:-1],i[:-1,1:],i[1:,:-1]],-1).reshape(-1,3),np.stack([i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3)]);P=P.reshape(-1,3);Q=Q.reshape(-1,3);f=np.cross(P[q[:,1]]-P[q[:,0]],P[q[:,2]]-P[q[:,0]])
            if (f*Q[q[:,0]]).sum()<0:q=q[:,::-1]
            VV.append(P);NN.append(Q);TT.append(q+nv);PP.append(np.full(len(P),part));nv+=len(P)
        # close the front end of the sheet
        e=np.stack([m[:,-1]+n[:,-1]*th,m[:,-1]-n[:,-1]*th],1).reshape(-1,3);e[:,0]*=side;i=np.arange(0,len(e)-2,2);q=np.concatenate([np.stack([i,i+1,i+2],1),np.stack([i+1,i+3,i+2],1)]);q=np.concatenate([q,q[:,::-1]]);VV.append(e);NN.append(np.tile([0,0,-1.],(len(e),1)));TT.append(q+nv);PP.append(np.full(len(e),9));nv+=len(e)
    return np.concatenate(VV).astype(np.float32),np.concatenate(NN),np.concatenate(TT),np.concatenate(PP)
# ---- helmet ----
def head(p):
    z=848-p[2]/k;y=728-p[1]/k;x=179-p[0]/k
    d=tube(p,[[43.4,179,3,852,847],[43.9,179,8,858,841],[45,179,13,863,836.5],[47,179,18,868,832],[51,179,24,875,827],[57,179,28.5,882,821],[66,179,31.5,888,816],[78,179,32.5,892,813.5],[90,179,32.5,893,814],[100,179,31.5,894,817],[110,179,29.5,895.5,824],[118,179,27,892.5,834],[126,179,23.5,890,846],[132,179,19.5,889,856],[137,179,15,888,865],[141,179,10,885,874]],2.25)
    d=ss(d,-((y-108)-(z-836)*.80)*.78*k,.004)                                    # under the jaw
    f=np.maximum(np.abs(p[0])*.62+(-p[2])*.80-(.1085+np.clip((112-y)/60,-.35,1)*.012),-9);d=-su(-d,-f,.006)       # planes of the mask left and right of the nose
    r=poly(x,y,[(151,89.5),(158,86.5),(166,90),(174,95.5),(171,98.5),(161,99.5),(153,95)])*k;d=ss(d,np.maximum(np.maximum(r,d-.002),-(d+.0045)),.004) # eyes lie deep
    c=(z-843)**2+((y-93)*.86)**2;e=np.maximum((np.sqrt(c)-10)*k,np.abs(p[0])-35.6*k);e=np.maximum(e,.05-np.abs(p[0]));d=su(d,e,.004)
    return su(d,tube(p,[[104,179,19,866,824],[124,179,20,870,822],[165,179,22,874,816]],2.05),.004)
def build(fn,lo,hi,h,target,sym=True):
    p,ax=grid(lo,hi,h);q=p.copy()
    if sym:q[0]=np.abs(q[0])
    d=fn(q).astype(np.float32);v,t,_,_=marching_cubes(d,0,spacing=(h,)*3);v=(v+np.array(lo)).astype(np.float32);v,t=fs.simplify(v,t.astype(np.int32),target_count=target);a=v.copy()
    if sym:a[:,0]=np.abs(a[:,0])
    N=normals(fn,a,.0018 if fn is head else .0025)
    if sym:N[v[:,0]<0,0]*=-1;N[np.abs(v[:,0])<.003,0]*=.5
    N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (f*N[t[:,0]]).sum()<0:t=t[:,::-1]
    return v,N,t
if __name__=='__main__':
    w=sys.argv[1]
    if w=='body':m=build(body,(-.44,-.01,-.26),(.44,1.62,.2),.0055,36000)
    if w=='coat':
        a=build(coat,(-.32,1.03,-.2),(.32,1.64,.23),.0036,24000,False);c=collar();L=[(a[0],a[1],a[2],np.full(len(a[0]),7)),c]+[(*q,np.full(len(q[0]),10)) for q in piping()];n=np.cumsum([0]+[len(q[0]) for q in L]);m=(np.concatenate([q[0] for q in L]).astype(np.float32),np.concatenate([q[1] for q in L]),np.concatenate([q[2]+o for q,o in zip(L,n)]));np.save('/tmp/ref/v_ck.npy',np.concatenate([q[3] for q in L]))
    if w=='head':m=build(head,(-.115,1.55,-.15),(.115,1.92,.12),.0017,24000)
    print(w,len(m[0]),len(m[2]));np.savez(f'/tmp/ref/v_{w}.npz',v=m[0],n=m[1],t=m[2])
