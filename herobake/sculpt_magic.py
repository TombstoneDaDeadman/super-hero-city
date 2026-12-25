# Sculpt the magic wielder from the measurements of the design sheet. Plain sheet pixels, as in sculpt_vigilante.py:
# front view x (axis 179), side view x (848 is z=0), height y.
import numpy as np,sys
import sculpt as s
import sculpt_vigilante as g
from sculpt_vigilante import FX,FY,FZ,V,R,tube,box,poly,rope,build,k,PC
from sculpt import ball,cap,su,ss
OZ=lambda o,q,y:V(179-o,y,q)
O=lambda o,y,q:V(179-o,y,q)          # o: pixels sideways from the middle
sym=lambda rows:[[y,179,w,f,b] for y,w,f,b in rows]
def px(p):return 179-p[0]/k,728-p[1]/k,848-p[2]/k
# ---- suit ----
TOR=[[150,20,862,820],[158,37,864,812],[167,51,868,806],[180,57,874,800],[200,58,882,798],[220,56,887,799],[240,54,889,801],[260,52,892,804],[280,50,893,806],[300,50.5,893,806],[320,54,893,802],[340,61,893,797],[360,68,892,792],[380,72,889,791],[396,70,884,793],[408,48,878,800]]
def torso(p):
    d=tube(p,sym(TOR),2.3);d=su(d,ball(p,O(0,222,868),R(46,30,30)),.03);d=su(d,ball(p,O(25,225,877),R(25,25,23)),.03);d=su(d,ball(p,O(33,386,806),R(31,30,19)),.02)
    d=su(d,tube(p,sym([[141,21.5,868,824],[150,22.5,869,822],[164,27,871,817]]),2.1),.008);return d
def arm(p):
    u=tube(p,[[166,106,13,842,810],[176,103,17,849,803],[190,101,18.5,850,800],[215,100,18,846,799],[240,97.5,17.5,843,800],[262,92.5,16.5,840,801],[280,87.5,16.5,839,799],[295,84,16,841,801],[312,80,14.5,845,807],[332,75,12.5,850,813],[352,68,11,856,823],[366,62,10.5,860,830],[376,60,11,862,833]],2.05)
    q=p.copy();q[1]=p[1]+((179-p[0]/k)-99)*.30*k
    b=tube(q,[[236,98,19.8,846,797],[251,95,19.6,845,797]],2.1);b=np.minimum(b,tube(q,[[240.5,98,20.8,847,796],[246.5,96,20.8,847,796]],2.1));b=np.minimum(b,tube(p,[[325,76.5,14.4,851,810],[331,75,14.2,852,812]],2.1))
    e=su(u,ball(p,V(84,288,803),R(9,12,5)),.008)
    a=tube(p,[[288,64,2.5,825,814],[300,64,8,838,809],[318,64,12,848,806],[340,60,12.5,855,811],[358,56,12,861,822],[368,54,12,863,828]],3.4)
    c=tube(p,[[342,50,4,852,834],[352,52,10,860,826],[363,57,17.5,866,827],[375,56,17,866,831],[382,50,10,861,835]],3.2);return e,b,np.minimum(a,c)
def handf(p):return s.handf(np.stack([p[0]*1.0-.0015,p[1]+.003,p[2]]))
def leg(p):
    d=tube(p,[[345,152,17,874,812],[372,143,30,888,802],[395,140,36.5,892,803],[418,138.5,36.5,891,807],[440,137,35,888,812],[470,134.5,30,881,817],[500,133,24.5,875,820],[520,131.5,22,872,820],[535,129.5,22,868,814],[545,128,23,865,807],[560,125.8,25,861,802],[580,124.5,25.3,857,800.5],[600,123,22,853,801],[620,121.5,18,849,804],[640,120.5,15.8,846,808],[660,119.5,15,845,809],[672,119,15,846,808]],2.1)
    c=tube(p,[[545,128,24.6,867,805],[562,125.8,26.6,863,800.5],[580,124.5,26.6,859,799.2]],2.1);y=728-p[1]/k;x=179-p[0]/k;c=np.maximum(c,((548+np.maximum(0,27-np.abs(x-122))*1.0*np.clip((848-p[2]/k-835)/10,0,1))-y)*.7*k);c=np.maximum(c,(y-(561+np.maximum(0,28-np.abs(x-121))*1.15*np.clip((848-p[2]/k-835)/10,0,1)))*.66*k);d=su(d,c,.002)
    d=su(d,ball(p,V(130.5,519,866),R(11,14,9)),.006);r=tube(p,[[663,119.5,17,849,806.5],[670,119,17.4,850,806]],2.1);return su(d,r,.006)
FOOT=(FX(119),FZ(829))
def boot(p):
    a=.2;x=p[0]-FOOT[0];z=p[2]-FOOT[1];q=np.stack([x*np.cos(a)+z*np.sin(a),p[1],-x*np.sin(a)+z*np.cos(a)]);d=tube(p,[[668,119,15,849,808],[684,118.5,16,856,806],[698,118,16.5,862,806]],2.1)
    t=ball(q,(0,.052,-.122),(.049,.043,.098));t=su(t,ball(q,(0,.072,-.035),(.043,.062,.085)),.035);t=su(t,ball(q,(0,.055,.032),(.040,.055,.044)),.025);d=su(d,t,.025)
    x,y,z=q;w=.052-.008*np.clip((z+.02)/.06,0,1);e=(np.abs(x/w)**2.5+np.abs((z+.074)/.148)**2.4)**(1/2.45);so=np.maximum((e-1)*.05,np.abs(y-.012)-.010);h=np.maximum(np.maximum((e-1)*.05,np.abs(y-.017)-.017),-(z-.008));d=np.maximum(d,.014-y);return su(d,np.minimum(so,h),.003)
def body(p):
    u,b,a=arm(p);d=su(torso(p),u,.03);d=su(d,leg(p),.02);d=np.minimum(d,np.minimum(b,a));d=su(d,handf(p),.004);d=su(d,boot(p),.004);x,y,z=px(p);return np.minimum(d,np.maximum(ball(p,V(99,193,824),R(20.5,25,25.5)),(y-198)*k))
# ---- top of the coat, open in front ----
CO=[[151,34,862,811],[157,46,868,808],[164,57,872,803],[178,62,878,797],[200,63,888,794],[222,62,895,795],[245,60,896,798],[265,58,896,801],[290,56.5,893,803],[308,58.5,892,803],[325,64,892,799],[352,74,890,789]]
EDGE=[(145,176),(142.5,198),(139.5,230),(137.5,258),(135.5,285),(132,312),(127,333),(121,354)]
LAP=[(145,176),(112,197),(119,214),(125,230),(130,252),(133.5,275),(137,275),(139,240),(142.5,205)]
shell=lambda p:su(tube(p,sym(CO),2.4),torso(p)-.007,.012)
def surf(x,y,f=None):
    lo,hi=-.35,.0;q=np.array([[FX(x)],[FY(y)],[0.]])
    for _ in range(24):
        m=(lo+hi)/2;q[2]=m;a=q.copy();a[0]=np.abs(a[0]);lo,hi=(lo,m) if shell(a)[0]<0 else (m,hi)
    return np.array((FX(x),FY(y),lo))
def coat(p):
    d=shell(p);x,y,z=px(p);d=np.where(z>850,d-.0045*np.clip(.5-poly(x,y,LAP)*k/.002,0,1),d)          # lapels
    d=np.maximum(d,np.minimum(116-x,226-y)*k);d=np.maximum(d,(y-350)*k);d=np.maximum(d,(152-y)*k)   # sleeveless
    o=poly(x,y,EDGE+[(181,354),(181,150),(150,150)])*k;return np.maximum(np.maximum(d,-np.maximum(o,(858-z)*k)),(y-350)*k)
# ---- thin gold sheets ----
def sheet(A,B,th,part,n=60,m=9,flat=0,close=True):
    """a sheet between two curves with thickness; flat: number of facets along it"""
    A=np.array([OZ(*a) for a in A]);B=np.array([OZ(*a) for a in B]);t=np.arange(len(A));u=np.linspace(0,len(A)-1,n)
    f=(lambda P:np.stack([np.interp(u,t,P[:,i]) for i in range(3)],1)) if flat else (lambda P:PC(t,P)(u))
    A,B=f(A),f(B);h=np.linspace(0,1,m)[:,None,None];M=A+(B-A)*h;N=np.cross(np.gradient(M,axis=0),np.gradient(M,axis=1));N/=np.maximum(np.linalg.norm(N,axis=2,keepdims=True),1e-9)
    VV,NN,TT,nv=[],[],[],0
    def add(P,Q):
        nonlocal nv
        a,b=P.shape[:2];i=np.arange(a*b).reshape(a,b);q=np.concatenate([np.stack([i[:-1,:-1],i[:-1,1:],i[1:,:-1]],-1).reshape(-1,3),np.stack([i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3)]);P=P.reshape(-1,3);Q=Q.reshape(-1,3);f=np.cross(P[q[:,1]]-P[q[:,0]],P[q[:,2]]-P[q[:,0]]);q=np.where(((f*Q[q[:,0]]).sum(1)<0)[:,None],q[:,::-1],q);VV.append(P);NN.append(Q);TT.append(q+nv);nv+=len(P)
    a,b=M+N*th,M-N*th;add(a,N);add(b,-N)
    for e,o in((np.stack([a[-1],b[-1]]),M[-1]-M[-2]),(np.stack([a[0],b[0]]),M[0]-M[1]),(np.stack([a[:,0],b[:,0]]),M[:,0]-M[:,1]),(np.stack([a[:,-1],b[:,-1]]),M[:,-1]-M[:,-2])):
        o=o/np.maximum(np.linalg.norm(o,axis=1,keepdims=True),1e-9);add(e,np.stack([o,o]))
    P=np.concatenate(VV);Q=np.concatenate(NN);T=np.concatenate(TT);W=np.array([-1,1,1.]);return np.concatenate([P,P*W]),np.concatenate([Q,Q*W]),np.concatenate([T,T[:,::-1]+len(P)]),np.full(2*len(P),part)
def gold():
    o=[sheet([(0,807,154),(18,809,154),(32,815,155),(39.5,831,158),(41,850,166),(34.5,869,178)],[(0,812,126),(15,814,126),(28,821,127.5),(38,840,132),(46,858,138),(54,876,145)],.0032,8,56,10)]
    IN=[(64,862,212),(61,866,196),(59,860,176),(58,843,160),(58,824,155),(57,806,163),(56,797,182),(57,794,214)];OUT=[(66,863,213),(80,868,193),(95,863,174),(102,846,164),(102,824,161),(98,804,168),(84,793,190),(60,791,216)]
    o.append(sheet(IN,OUT,.0036,11,57,7,flat=1))
    I=[(66,846,184),(86,845,182),(97,837,180),(100.5,823,179),(97,811,180),(86,802,183),(66,800,186)]
    o.append(sheet(I,[(64,852,204),(90,853,201),(106,840,203),(119,820,201),(105,806,204),(90,793,202),(64,792,206)],.0026,4,49,6,flat=1));o.append(sheet([(a-1,b,c+20) for a,b,c in I],[(64,847,223),(88,848,220),(102,836,225),(118,818,226),(102,806,225),(88,796,220),(64,797,222)],.0026,4,49,6,flat=1))
    for a,b,w in(((60,808,166),(74,800,148),.016),):
        A=np.array(OZ(*a));B=np.array(OZ(*b))
        for sg in(1,-1):
            ax=(B-A);e1=np.cross(ax,[0,0,1.]);e1/=np.linalg.norm(e1);e2=np.cross(ax,e1);e2/=np.linalg.norm(e2);c=[A+e1*w*.5,A+e2*w,A-e1*w*.5,A-e2*w];P=[];N=[]
            for i in range(4):
                t=np.array([c[i],c[(i+1)%4],B]);n=np.cross(t[1]-t[0],t[2]-t[0]);n/=np.linalg.norm(n);n=n if n@(t.mean(0)-(A+B)/2)>0 else -n;P+=list(t);N+=[n]*3
            P=np.array(P);N=np.array(N);T=np.arange(12).reshape(4,3);f=np.cross(P[T[:,1]]-P[T[:,0]],P[T[:,2]]-P[T[:,0]]);T=np.where(((f*N[T[:,0]]).sum(1)<0)[:,None],T[:,::-1],T);W=np.array([sg,1,1.]);T=T if sg>0 else T[:,::-1];o.append((P*W,N*W,T,np.full(12,11)))
    for sg in(1,-1):
        c=np.array([surf(*q) for q in EDGE]);c[:,2]-=.001;c[:,0]*=sg;q=rope(c,.0042,80);o.append((*q,np.full(len(q[0]),10)))
    return o
# ---- head ----
SK=[[44,6,856,840],[47,15,864,832],[52,21.5,873,824],[60,27.5,882.5,817],[72,30.5,888.3,813],[84,31,889.6,812],[95,30.3,888.6,813],[106,28.6,887.3,820],[115,26,887,832],[122,23.6,887,843],[128,20.6,886.6,852],[133,16.6,886,858],[137,12,884.4,862],[140.5,5.5,880,866]]
def face(p):
    f=O;d=tube(p,sym(SK),2.2);d=su(d,ball(p,f(14,90,870),R(12,5.5,15)),.015)                              # brow
    d=ss(d,ball(p,f(15,95.8,890.5),R(9.5,4.6,5)),.010);d=su(d,ball(p,f(14.8,96,877.2),R(9,6.6,8.4)),.0025)          # socket, eye
    d=su(d,ball(p,f(17,107,871),R(12.5,12,11)),.022)                                              # cheek
    d=su(d,cap(p,f(0,92,887.3),f(0,109.5,892),.0040,.0068),.010);d=su(d,ball(p,f(0,111,892.6),R(3.6,3,3.4)),.007);d=su(d,ball(p,f(4.9,113,888.8),R(2.6,2.4,4)),.006)  # nose
    d=ss(d,ball(p,f(2.6,115.4,890.6),R(1.4,.9,1.6)),.0012)
    d=su(d,cap(p,f(1.6,122.6,888.6),f(9.2,124.8,884.2),.0044,.0022),.005);d=su(d,cap(p,f(0,127.2,887.3),f(7.4,126.2,884.6),.0058,.0034),.005);d=ss(d,cap(p,f(0,124.6,891.2),f(9.2,124.9,886),.0012,.0010),.0016)  # lips
    d=su(d,ball(p,f(0,134.6,880.5),R(8.5,5.6,7)),.010);return d
def ear(p):
    e=ball(p,O(32.5,99.5,843.5),R(2.6,12,7.6),-.12,'x');q=ball(p,O(34.5,98,844.5),R(2.2,8,4.6),-.12,'x');e=ss(e,q,.002);return su(e,ball(p,O(32.8,99,848.5),R(1.8,3,2)),.002)
def head(p):
    d=su(face(p),ear(p),.004);return su(d,tube(p,sym([[112,17,861,829],[130,18,862,826],[146,20.5,867,821],[166,24,868,818]]),2.05),.012)
HR=[[40.3,4,853,843],[42,12,863,833],[45,18.5,871,826],[50,25.5,879.5,819],[56,30.5,886,814],[63,34,890.8,810],[72,36,892.2,807.3],[84,37,891.5,806],[93,36.5,890,806.5],[102,33.5,884,809],[110,28,870,814],[118,20,850,820],[123,12,842,824]]
WIN=[(187,62.5),(178,66.5),(167,75.5),(158,85),(151,91),(146,97),(138,102),(136,160),(222,160),(222,102),(212,97),(207,91),(204,85),(199.5,76),(194,68)]
EAR=[(853,93),(849,88.5),(843,86.5),(837,90),(835.5,98),(834,108),(829.5,120),(827,130),(900,130),(900,74),(884,78),(872,86),(862,95)]
TIE=np.array(O(0,103,808));CEN=np.array(O(0,84,850))
def hair(p):
    a=p.copy();a[0]=np.abs(a[0]);x,y,z=px(p);d=tube(a,sym(HR),2.15);ax=(TIE-CEN)/np.linalg.norm(TIE-CEN);sh=(3,)+(1,)*(p.ndim-1);q=p-CEN.reshape(sh);e1=np.array([1.,0,0]);e2=np.cross(ax,e1);an=np.arctan2((q*e1.reshape(sh)).sum(0),(q*e2.reshape(sh)).sum(0)+1e-9);cz=(q*ax.reshape(sh)).sum(0)/np.maximum(np.sqrt((q**2).sum(0)),1e-6)
    d=d+(.0011*np.sin(an*33+3*np.sin(an*3))+.0006*np.sin(an*77+1))*np.clip((1-np.abs(cz))*5,0,1)
    d=su(d,ball(p,O(0,104,812),R(8,9,9)),.012);d=ss(d,cap(p,O(-8.3,41,868),O(-8.3,64,893),.0015,.0020),.004)      # gathered to the tie, and the parting
    w=np.maximum(poly(x,y,WIN)*k,(852-z)*k);e=np.maximum(poly(z,y,EAR)*k,-(np.abs(p[0])-.02));d=ss(d,w,.004);d=ss(d,e,.004);return np.maximum(d,-(face(a)+.004))
def strands():
    o=[]
    for sg,L in((1,[[(29,870,86),(31.5,862,98),(32,858,112),(30,858.5,124),(28.5,860,133)],[(26,877,84),(29.5,868,95),(30.5,864,106),(29.5,864.5,118)],[(35,855,92),(36.5,853,104),(38,853,112),(37.8,854,121)],[(33,860,90),(33.5,857,104),(32,856,118),(30.5,857,127)]]),(-1,[[(27,871,84),(30,862,97),(31.5,858,112),(30.3,858.5,124),(28.5,860,132)],[(35,855,93),(36.8,853,104),(38.5,853,113),(38,854,122)],[(32,861,90),(33,857,105),(31.5,856,119),(29.5,857.5,129)]])):
        for i,c in enumerate(L):
            q=rope([OZ(*a) for a in c],.003,26);P,N,T=q;n=26;w=np.repeat(np.sin(np.linspace(.35,np.pi*.985,n))**.7,8)[:,None]*(.0036 if i==0 else .0022);P=P-N*.003+N*w*np.array([.55,1,1.5]);W=np.array([sg,1,1.]);o.append((P*W,N*W,T if sg>0 else T[:,::-1]))
    return o
def join(L):
    n=np.cumsum([0]+[len(q[0]) for q in L]);return np.concatenate([q[0] for q in L]).astype(np.float32),np.concatenate([q[1] for q in L]),np.concatenate([q[2]+o for q,o in zip(L,n)])
if __name__=='__main__':
    w=sys.argv[1]
    if w=='body':m=build(body,(-.38,-.01,-.26),(.38,1.62,.2),.0052,32000)
    if w=='coat':a=build(coat,(-.25,1.03,-.2),(.25,1.64,.2),.0038,16000);L=[(*a,np.full(len(a[0]),7))]+gold();m=join(L);np.save('/tmp/ref/m_ck.npy',np.concatenate([q[3] for q in L]))
    if w=='head':m=build(head,(-.11,1.55,-.15),(.11,1.92,.11),.0017,24000)
    if w=='hair':m=join([build(hair,(-.115,1.64,-.14),(.115,1.93,.14),.0017,14000,False)]+strands())
    print(w,len(m[0]),len(m[2]));np.savez(f'/tmp/ref/m_{w}.npz',v=m[0],n=m[1],t=m[2])
