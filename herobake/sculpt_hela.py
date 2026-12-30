# Sculpt Hela from the measurements of Triune's design sheet (design-hela.jpg: front, back, both sides). Skeleton, hands and pixel space of sculpt_freya.py:
# front view x (axis 179), side view x (848 is z=0), height y. Hood and mantle are sculpted, the cloak below them is computed cloth (helahero.js),
# the hair is laid lock by lock as in sculpt_odin.py. 'seat' is the dress as it lies when she sits on her throne (rest space, floor at y=SEAT).
import numpy as np,sys
import sculpt as s, sculpt_freya as f, sculpt_vigilante as g
from sculpt import ball,cap,su,ss
from sculpt_vigilante import FX,FY,FZ,V,R,tube,poly,build,k
from sculpt_thor import O,sym,px,saw,join
from scipy.interpolate import PchipInterpolator as PC
SEAT=.425
# ---- trunk: a bodice with a heart-shaped edge, gathered at the waist ----
TOR=f.TOR
def torso(p):
    x,y,z=px(p);o=np.abs(p[0])/k;d=tube(p,sym(TOR),2.2)
    b=ball(p,O(25,224,883),R(27,29,24),.10);d=su(d,b,.011);d=su(d,cap(p,O(0,196,880),O(0,250,892),.013,.010),.018);d=su(d,ball(p,O(34,206,803),R(27,34,15)),.03)
    d=su(d,cap(p,O(8,166,868),O(52,158,846),.010,.012),.02)                                                    # collar bones
    e=edge(o,z);c=np.maximum(d-.0042,(e-y)*k*.8);d=su(d,c,.0015);rim=np.sqrt(np.maximum(d-.001,0)**2+((y-e-.8)*k*.8)**2)-.0040;d=su(d,np.maximum(rim,-(d+.02)),.0015)
    w=np.clip((y-250)/16,0,1)*np.clip((322-y)/14,0,1);return d-.0030*np.sin(y*.34+x*.045+1.3*np.sin(x*.055))*w                 # folds across the waist
def edge(o,z):
    """upper edge of the bodice; the sweetheart line in front, low behind"""
    return np.where(z>848,np.interp(o,[0,8,24,40,54],[226,216,201,194,186]),np.interp(o,[0,30,54],[205,198,186]))
def belts(p):
    x,y,z=px(p);d=tube(p,sym(TOR),2.3);t=(x-179);fr=np.clip((z-843)/50,0,1)
    a=np.maximum(np.maximum(d-.0100,-(d+.004)),(np.abs(y-(300+3*fr))-7.5)*k)
    c=np.interp(np.abs(t),[0,56],[312,336]);c=np.where(z>843,c,336+0*c);d2=tube(p,sym([[r[0],r[1],r[2]+2,r[3]-2] for r in TOR]),2.3);b=np.maximum(np.maximum(d2-.0070,-(d2+.004)),(np.abs(y-c)-5.2)*k)
    # the loose end of the low belt hangs over her left hip
    e=cap(p,V(196,318,903),V(238,366,884),.0065,.0065);q=np.stack([p[0],p[1],p[2]]);return np.minimum(a,b)
def tail(p):
    """not mirrored: the end of the belt on her left"""
    a=np.array(V(192,312,903));b=np.array(V(236,362,890));d=b-a;L=np.linalg.norm(d);d/=L;q=p-a.reshape((3,)+(1,)*(p.ndim-1));t=np.tensordot(d,q,1);n=np.array([.32,.12,-.94]);n-=d*(n@d);n/=np.linalg.norm(n);w=np.cross(d,n);u=np.tensordot(w,q,1);h=np.tensordot(n,q,1)-.010*np.sin(np.clip(t/L,0,1)*3.14);return np.maximum(np.maximum(np.abs(u)-5*k,np.abs(h)-.0032),np.maximum(-t,t-L))
def buckle(p):
    c=np.array(V(179,307,906)).reshape((3,)+(1,)*(p.ndim-1));q=p-c;r=np.hypot(q[0],q[1]);d=np.maximum(r-15*k,np.abs(q[2]-.35*r*r/.04)-.007);d=su(d,np.sqrt((r-14*k)**2+(q[2]+.006)**2)-.0052,.0015)
    an=np.arctan2(q[1],q[0]);arc=np.maximum(np.sqrt((r-7.5*k)**2+(q[2]+.0075)**2)-.0034,-1.);d=su(d,np.where(np.abs(an-.2)>.55,arc,1.),.001);return su(d,cap(q,(-7*k,-3*k,-.008),(7*k,3.5*k,-.008),.0030,.0030),.001)
# ---- arms: bare above, wound with thongs; long gloves with a guard on the forearm ----
def arm(p):
    u,_=f.arm(p);x,y,z=px(p);b=tube(p,[[286,84,17.5,848,802],[300,82,18.5,849,803],[315,79,18.5,851,804],[335,72.5,17.5,853,808],[355,66.5,15.5,857,817],[372,62.5,13.5,860,827],[388,60,12.5,864,836]],2.2);b=np.maximum(b,(286+(z-826)*-.12-y)*k)
    b=su(b,np.sqrt(np.maximum(b,0)**2+((y-289+(z-826)*.12)*k)**2)-.0045,.002);b=b+.0012*np.sin(y*.55-z*.18)
    pl=np.maximum(np.maximum(b-.0062,poly(z,y,[(806,300),(826,282),(846,300),(852,335),(862,372),(866,390),(842,396),(834,380),(818,350)])*k),(x-(82-(y-300)*.20))*k);b=su(b,pl,.0015)
    for q in(312,330,348,366):b=su(b,np.maximum(pl-.0022,(np.abs(y-q-(z-835)*-.35)-1.6)*k),.001)
    st=1.
    for c,sl in((214,.45),(224,.45),(222,-.4),(234,-.4),(247,.10),(251,.10)):st=np.minimum(st,np.maximum(u-.0026,(np.abs(y-(c+(x-100)*sl+(z-820)*sl*.5))-1.25)*k))
    return u,b,st
handf=f.handf
# ---- legs ----
def leg(p):
    d=tube(p,[[372,143,28,886,808],[395,137,31.5,886,806],[420,130,31,885,807],[450,126,28.5,884,809],[480,126,25.5,883,812],[505,127,24.5,879,814],[530,126,23.5,875,815],[550,125,23.5,868,809],[575,124,25,860,801],[600,122.5,24,857,800],[620,119.5,20,856,803],[650,117,17,856,805],[685,115.5,17,858,805]],2.1);return su(d,ball(p,V(125,527,866),R(15,20,14)),.012)
def boot(p):
    x,y,z=px(p);d=leg(p)-.0055;top=548+(z-835)*-.10;b=np.maximum(d,(top-y)*k);b=su(b,np.sqrt(np.maximum(b,0)**2+((y-top-3)*k)**2)-.0052,.002);b=b+.0022*np.sin(y*.30+z*.10)*np.clip((y-590)/40,0,1)*np.clip((700-y)/20,0,1)
    b=su(b,np.maximum(b-.0030,(np.abs(y-566-(x-120)*.5)-2.6)*k),.0015);q=f.boot(p);return su(b,q,.006)
# ---- skirt ----
KI=[[318,55,899,798],[332,62,901,794],[350,71,903,790],[370,79,905,787],[400,86,907,783],[440,92,909,780],[500,100,911,776],[560,108,913,771],[620,116,915,766],[680,122,917,762]]
def skirt(p):
    x,y,z=px(p);o=np.abs(p[0])/k;an=np.arctan2(p[0],-(p[2]-FZ(845)));a=np.abs(an);w=np.clip((y-325)/110,0,1);d=tube(p,sym(KI),2.25)
    fo=(.0100*np.sin(a*13+.7*np.sin(a*4+y*.006)+.15)+.0036*np.sin(a*31+1.7*np.sin(a*7)))*w
    # open over both thighs; the edges swing outwards a little
    sl=np.interp(y,[372,420,480,560,680],[0,7,12,17,24]);c=np.interp(y,[372,480,680],[60,62,70]);op=np.where(z>842,sl-np.abs(o-c),-9.)
    hem=np.interp(a,[0,.5,1.0,1.7,3.15],[634,640,618,642,656])-14*np.maximum(saw(a,2.3,.3),0)-7*saw(a,5.1,.2);curl=.010*np.exp(-np.maximum(-op,0)/7)*w
    return np.maximum(np.maximum(np.abs(d-fo-curl-.006)-.0052,(y-hem)*k*.75),np.maximum(op*k*.85,(320-y)*k))
# ---- hood, and the mantle over the shoulders ----
HO=[[36,24,890,818],[44,31,899,804],[58,38,904,794],[78,45,902,787],[98,53,898,782],[114,60,893,780],[127,65,889,779],[139,66,886,778],[151,62,883,779],[168,56,879,782]]
def rimz(y,o):return np.interp(y,[30,50,60,80,100,120,140,170],[903,901,898,888,876,865,856,852])-.0045*np.maximum(o-14,0)**2*.55
def hoodsolid(p):
    x,y,z=px(p);o=np.abs(p[0])/k;d=np.minimum(tube(p,sym(HO),2.15),9.);d=np.maximum(d,(38-y)*k);d=su(d,ball(p,O(0,45,857),R(25,17,40),.06),.022)
    return d-.0042*np.sin((y*.9+z*.55)*.17+o*.03)*np.clip((z-800)/30,0,1)*np.clip((y-36)/14,0,1)-.004*np.sin(y*.16+o*.10)*np.clip((y-105)/20,0,1)
def hood(p):
    x,y,z=px(p);o=np.abs(p[0])/k;d=hoodsolid(p);e=rimz(y,o);m=np.maximum(np.maximum(d,-(d+.0085)),(z-e)*k*.8)
    r=np.sqrt((d+.004)**2+((z-e+1)*k*.8)**2)-.0072;m=su(m,r,.003);return np.maximum(m,(y-164)*k)
def base(p):
    b=su(torso(p),f.arm(p)[0],.03);b=su(b,ball(p,O(50,170,826),R(38,20,32),.38),.035);b=su(b,ball(p,O(20,160,800),R(38,24,17)),.03);return su(b,tube(p,sym([[126,36,872,790],[150,40,878,786],[170,48,880,784]]),2.1),.02)
def drape(p):
    x,y,z=px(p);o=np.abs(p[0])/k;b=base(p);a=np.arctan2(o-30,150-np.minimum(y,240)*0+0*y-(150-y)*0-(z-835)*0+.001);an=np.arctan2(z-832,o-20+1e-3);r=np.hypot(z-832,o-20)
    w=np.clip((y-146)/22,0,1);fo=.0075*np.sin(an*7.5+y*.030+.6*np.sin(an*3))*w+.0025*np.sin(an*17+y*.05)*w
    hem=np.where(z>850,np.interp(o,[28,45,62,78,96,112],[180,188,199,211,221,224]),np.interp(z,[770,800,825,850],[240,240,234,226]));open_=np.interp(y,[140,160,185,215,235],[31,33,43,56,64])
    m=np.maximum(np.maximum(b-.0125-fo,-(b-.0035-fo)),(y-hem-2*np.sin(an*9))*k*.8);m=np.maximum(m,np.where(z>846,(open_-o)*k,-1.));rl=np.where(z>850,np.sqrt((b-.012-fo)**2+((o-open_-1)*k)**2)-.0070,1.);m=su(m,np.maximum(rl,(y-hem)*k),.004)
    return np.maximum(m,(138-y)*k)
def choker(p):
    x,y,z=px(p);n=neck(p);d=1.
    for c,sl in((156,.10),(161,.16)):d=np.minimum(d,np.maximum(n-.0036,(np.abs(y-c-(z-850)*sl)-2.0)*k))
    t=torso(p);o=np.abs(p[0])/k;l=np.abs(o-np.interp(y,[164,200],[5,30]));return np.minimum(d,np.maximum(np.maximum(t-.0030,(l-1.5)*k),np.maximum(164-y,y-200)*k)+np.where(z<850,1.,0))
def trunk(p):
    u,b,st=arm(p);d=su(torso(p),u,.018);d=su(d,neck(p),.010);d=su(d,leg(p),.02);d=np.minimum(d,np.minimum(b,st));d=su(d,handf(p),.004);d=np.minimum(d,boot(p));d=np.minimum(d,belts(p));d=np.minimum(d,choker(p));return np.minimum(d,buckle(p))
# ---- head: the bones of sculpt_freya.py, longer, harder in the cheek ----
def neck(p):return tube(p,sym([[110,17,858,824],[128,16.5,862,822],[145,16.5,861,820],[160,19,864,814],[176,27,868,808]]),2.05)
def face(p):
    q=p.copy();q[0]=p[0]/.965;d=f.face(q)*.97;d=su(d,ball(p,O(18.5,107,873),R(9,5.5,11),.25),.010);d=ss(d,ball(p,O(20,121,884),R(6,9,6)),.010);d=su(d,ball(p,O(12,91.5,881),R(12,3.0,10),-.22),.006);return su(d,ball(p,O(0,141,882),R(6,5,6)),.010)
def head(p):
    d=su(face(p),f.ear(p),.004);return su(d,neck(p),.010)
def skull(p):
    """dark hair close to the head, under the hood"""
    x,y,z=px(p);lo=np.interp(z,[806,850,862,872,884,892],[150,150,108,86,72,66]);return np.maximum(tube(p,sym(f.HR),2.15)+.004,(y-lo)*k*.75)
def headall(p):return np.minimum(np.minimum(head(p),skull(p)),hood(p))
# ---- hair ----
rng=np.random.default_rng(5)
class Bag:
    def __init__(b):b.v=[];b.n=[];b.u=[];b.t=[];b.c=0
    def add(b,P,N,w,th,seg=30):
        t=np.linspace(0,1,len(P));u=np.linspace(0,1,seg);C=PC(t,P)(u);n=PC(t,N)(u);T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);n-=T*(n*T).sum(1,keepdims=True);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);B=np.cross(T,n)
        W=w*k*np.interp(u,[0,.1,.4,.75,1],[.5,.85,1,.75,.03])[:,None];v=[];nn=[];uu=[];r=rng.uniform();A=np.linspace(-1,1,5)
        for a in A:h=th*k*(1-a*a)*np.interp(u,[0,.6,1],[1,.8,.05])[:,None];v.append(C+B*W*a+n*(h-.0012));q=n+B*a*1.1;nn.append(q/np.linalg.norm(q,axis=1,keepdims=True));uu.append(np.stack([np.full(seg,a),u,np.full(seg,r),np.zeros(seg)],1))
        v=np.stack(v,1).reshape(-1,3);nn=np.stack(nn,1).reshape(-1,3);uu=np.stack(uu,1).reshape(-1,4);i=np.arange(seg*5).reshape(seg,5);q=np.concatenate([np.stack([i[:-1,:-1],i[:-1,1:],i[1:,:-1]],-1).reshape(-1,3),np.stack([i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3)]);fn=np.cross(v[q[:,1]]-v[q[:,0]],v[q[:,2]]-v[q[:,0]])
        if (fn*nn[q[:,0]]).sum()<0:q=q[:,::-1]
        b.v.append(v);b.n.append(nn);b.u.append(uu);b.t.append(q+b.c);b.c+=len(v)
    def out(b):return np.concatenate(b.v).astype(np.float32),np.concatenate(b.n),np.concatenate(b.t),np.concatenate(b.u)
def under(p):a=p.copy();a[0]=np.abs(a[0]);return np.minimum(np.minimum(np.minimum(face(a),base(a)-.012),torso(a)),neck(a))
def pushed(P,m):
    """nothing goes into the face, the breast or the mantle"""
    P=P.copy()
    for _ in range(5):
        q=P.T;d=under(q);G=np.stack([under(q+e[:,None])-under(q-e[:,None]) for e in np.eye(3)*.003],1);G/=np.maximum(np.linalg.norm(G,axis=1,keepdims=True),1e-9);P+=G*np.maximum(m-d,0)[:,None]
    return P,G
def hair():
    b=Bag();U=rng.uniform
    for s_ in(1,-1):
        L=[]
        # layers: 0 behind, against the hood; 1 the broad fall beside the face; 2 the strands that frame it
        for lay,n in((0,15),(1,17),(2,9)):
            for i in range(n):
                t=(i+.5)/n+U(-.03,.03);w=U(-1,1)
                if lay==0:Q=[(22+18*t,70+16*t,882-24*t),(32+15*t,98,880-20*t),(40+13*t,124,878-14*t),(42+12*t,150,878-6*t),(40+13*t,178,886),(36+16*t+4*w,206+U(-8,12),894),(35+18*t+7*w,226+U(-8,22),898)];wd=U(5,7.5)
                elif lay==1:Q=[(10+16*t,62+12*t,894-7*t),(24+9*t,86,888-5*t),(30+12*t,110,885-4*t),(33+13*t,136,886-3*t),(31+15*t,164,892),(26+20*t+4*w,194,898),(20+26*t+7*w,218+U(-10,18),903),(17+28*t+11*w,238+U(-14,24),905)];wd=U(4.4,6.8)
                else:Q=[(2+8*t,62+2*t,898),(17+6*t,76+3*t,894),(24+5*t,100,889),(27+5*t,126,889),(24+9*t,154,894),(19+12*t+3*w,186,900),(13+17*t+8*w,210+U(-6,18),905)];wd=U(2.6,4.4)
                Q=np.array(Q,float);ph=U(0,6.28);am=np.linspace(.1,1,len(Q))*U(5,9);ph=ph*.25+lay*1.3;Q[:,0]+=am*np.sin(np.arange(len(Q))*1.65+ph);Q[:,2]+=.6*am*np.cos(np.arange(len(Q))*1.65+ph)
                P=np.stack([s_*Q[:,0]*k,FY(Q[:,1]),FZ(Q[:,2])],1);P=PC(np.linspace(0,1,len(P)),P)(np.linspace(0,1,17));P,G=pushed(P,.004+.0045*lay+U(0,.004))
                for _ in range(2):P[1:-1]=.25*P[:-2]+.5*P[1:-1]+.25*P[2:]
                N=G*.6+np.array([s_*.35,.05,-.6]);N/=np.linalg.norm(N,axis=1,keepdims=True);b.add(P,N,wd,U(2.0,3.2))
    return b.out()
# ---- the dress of the seated queen: lap, knees, folds that fall to the floor and spread ----
def seat(p):
    x,y,z=p;X=np.abs(x);hy=.955;kz=-.455
    a=np.stack([X,y,z]);d=ball(a,(0,.985,.02),(.205,.175,.175));d=su(d,cap(a,(.09,hy,.0),(.135,hy+.015,kz),.112,.092),.05);d=su(d,cap(a,(0,hy+.018,-.1),(.05,hy+.020,kz-.005),.10,.092),.07)                                     # the lap, cloth hangs between the knees
    # the fall from the knees: a wide bell that spreads on the floor
    t=np.clip((hy-y)/(hy-SEAT),0,1);w=.205+.12*t**1.3+.15*np.clip((t-.86)/.14,0,1)**2;zf=kz-.075-.06*t-.16*np.clip((t-.84)/.16,0,1)**2;zb=-.24-.02*t;zc=(zf+zb)/2;hz=(zb-zf)/2
    fo=.016*np.sin(x*34+1.6*np.sin(x*9+y*3)+z*9)*np.clip(t*2.2,0,1)*np.clip((.92-t)*6,.10,1)+.005*np.sin(x*71+z*21+y*4)*np.clip(t*2,0,1)*np.clip((.95-t)*6,.1,1);q=((X/w)**3.2+(np.abs(z-zc)/hz)**3.2)**(1/3.2);bell=np.maximum((q-1)*np.minimum(w,hz)-fo,np.maximum(y-hy+.055,SEAT-y))
    d=su(d,bell,.10);d=np.maximum(d,SEAT-.004-y)
    d=d-.0075*np.sin(z*20+X*13+1.8*np.sin(X*11))*np.clip((y-hy+.08)/.06,0,1)*np.clip((-z-.02)/.1,0,1)
    # in front it opens over the boots
    hem=SEAT+.235-6.*np.maximum(X-.085,0)**1.35*1.2+.012*np.sin(x*41);d=np.maximum(d,-np.maximum(np.maximum(y-hem,X-.23),np.maximum(z+.41,-1.)))
    return d
if __name__=='__main__':
    w=sys.argv[1]
    if w=='body':m=build(trunk,(-.44,-.01,-.26),(.44,1.68,.22),.0045,34000)
    if w=='skirt':m=build(skirt,(-.40,.14,-.30),(.40,1.16,.30),.0044,16000)
    if w=='drape':m=build(drape,(-.40,1.28,-.18),(.40,1.68,.26),.0036,13000)
    if w=='head':m=build(headall,(-.20,1.50,-.20),(.20,1.96,.21),.0021,26000)
    if w=='tail':m=build(tail,(-.20,.98,-.24),(-.0,1.18,-.05),.0022,500,False) if 0 else None
    if w=='locks':a=hair();m=a[:3];np.save('/tmp/ref/he_lu.npy',a[3])
    if w=='seat':
        import foelib as F
        v,t=F.net(lambda q:seat(q),(-.52,SEAT-.02,-.80),(.52,1.16,.22),.007);v,t=F.simplify(v,t,15000);n=F.grad(seat,v,.004);c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
        if (c*n[t[:,0]]).sum()<0:t=t[:,::-1]
        m=(v,n,t)
    print(w,len(m[0]),len(m[2]));np.savez(f'/tmp/ref/he_{w}.npz',v=m[0],n=m[1],t=m[2])
