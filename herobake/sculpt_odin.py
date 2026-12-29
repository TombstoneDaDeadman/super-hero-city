# Sculpt Odin from the measurements of his design sheet (herobake/design-odin.png, a front and a back view). Same skeleton, hands and pixel
# space as sculpt_thor.py: front view x (axis 179), side view x (848 is z=0), height y. He was measured on the sheet and brought to that space:
# y = 96 + (sheet y - 279) * .95 down to the knee. Hair and beard are locks laid one by one, not one lump.
import numpy as np,sys
import sculpt as s
from sculpt import ball,cap,su,ss
from sculpt_vigilante import FX,FY,FZ,V,R,tube,poly,build,k
from scipy.interpolate import PchipInterpolator as PC
O=lambda o,y,q:V(179-o,y,q)          # o: pixels sideways from the middle
sym=lambda rows:[[y,179,w,f,b] for y,w,f,b in rows]
def px(p):return 179-p[0]/k,728-p[1]/k,848-p[2]/k
def rim(d,h,r,off=.0):
    """a round moulding that runs round a limb: d the surface, h the distance along it"""
    return np.sqrt(np.maximum(d-off,0)**2+h**2)-r
# ---- trunk ----
TOR=[[136,20,866,816],[148,36,868,802],[160,54,876,790],[175,65,887,781],[195,71,896,776],[215,72.5,900,775],[235,71,899,777],[255,67.5,895,781],[275,63,891,786],[295,59.5,889,790],[320,58.5,888,793],[350,61,889,791],[370,66,890,790],[390,70,889,790],[410,58,880,800]]
def torso(p):
    d=tube(p,sym(TOR),2.4)
    d=su(d,ball(p,O(33,197,883),R(35,25,22),-.10),.016);d=su(d,ball(p,O(38,206,798),R(32,42,20)),.03)       # chest, shoulder blades
    d=su(d,tube(p,sym([[104,24,872,822],[125,27,874,818],[150,38,877,806]]),2.1),.02);d=su(d,ball(p,O(40,158,828),R(30,15,24),.42),.02)      # neck, trapezius
    d=ss(d,cap(p,O(0,196,905),O(0,296,897),.0045,.0035),.009)                                               # middle line
    for y,w,h in((232,15,12),(255,15.5,12),(277,14.5,11)):d=su(d,ball(p,O(14,y,884),R(w,h,11)),.007)          # abdominals
    for y,o,q in((226,55,872),(240,54,874),(254,51,876)):d=su(d,ball(p,O(o-2.5,y,q-2),R(14,6,15),-.45),.014)      # ribs
    return su(d,ball(p,O(44,283,866),R(16,27,24),.2),.03)
def belt(p):
    x,y,z=px(p);d=tube(p,sym(TOR),2.4);b=np.maximum(d-.0085,(np.abs(y-314)-20)*k);o=np.minimum(b,1)
    for yy,r in((294.5,.0062),(303.5,.0036),(313,.0036),(323,.0036),(333.5,.0066)):o=su(o,rim(d,(y-yy)*k,r,.006),.0015)
    return o
def buckle(p):
    zf=896.5;c=V(179,316,zf);a=np.abs(p[0]);r=np.sqrt(p[0]**2+(p[1]-c[1])**2)
    f=ball(p,c,R(45,27,7));f=np.maximum(f,-(ball(p,V(179,316,zf+8),R(38,20,6))));d=ball(p,c,R(30.5,30.5,11))
    for rr,t in((28.5,.0062),(20.5,.0056),(12.5,.0052)):h=11*np.sqrt(np.maximum(1-(rr/30.5)**2,0));d=su(d,np.sqrt((r-rr*k)**2+(p[2]-FZ(zf+h))**2)-t,.0015)
    d=su(d,ball(p,V(179,316,zf+9.5),R(7.5,7.5,6)),.002);return np.minimum(f,d)
# gorget: a gold plate from clasp to clasp, coming to a point on the breast
GOR=[(0,150),(30,150),(47,160),(50,184),(24,197),(0,208)]
def gorget(p):
    x,y,z=px(p);o=np.abs(p[0])/k;t=torso(p);pts=[(a,b) for a,b in GOR]+[(-a,b) for a,b in GOR[::-1] if a];g=poly(p[0]/k,y,pts)
    m=np.maximum(np.maximum(t-.0065,g*k),(858-z)*k);e=np.sqrt(np.maximum(t-.005,0)**2+((g+2.2)*k)**2)-.0062;e=np.maximum(e,np.maximum((858-z),158-y)*k);return su(m,e,.0015)
CL=(51,180,886.5)
def clasp(p):
    c=np.array(O(*CL));q=p-c.reshape((3,)+(1,)*(p.ndim-1));a=-.42;b=-.12;X,Y,Z=q;X,Z=X*np.cos(a)-Z*np.sin(a),X*np.sin(a)+Z*np.cos(a);Y,Z=Y*np.cos(b)-Z*np.sin(b),Y*np.sin(b)+Z*np.cos(b)
    r=np.sqrt(X*X+Y*Y);d=np.stack([X,Y,Z]);o=ball(d,(0,0,0),R(21,21,7));o=su(o,np.sqrt((r-19.6*k)**2+(Z+2.4*k)**2)-.0062,.0015);o=su(o,np.sqrt((r-13*k)**2+(Z+5*k)**2)-.0035,.0015);return su(o,ball(d,(0,0,-4*k),R(10.5,10.5,8)),.0015)
# ---- arms ----
AR=[[165,97,17,846,800],[180,93,26,854,788],[205,89.5,28,856,783],[225,86,26.5,853,781],[245,82,25.5,852,781],[262,79,26.5,852,784],[278,73.5,25,848,788],[292,69,24.5,844,792],[306,66,23.5,846,794]]
BR=[[294,66,30,851,792],[312,64,29.5,854,793],[330,62,27.5,857,797],[348,59.5,24,860,805],[366,57,20.5,863,816],[380,55.5,18.6,864,823],[388,55,18,865,827]]
def arm(p):
    u=tube(p,AR,2.05)
    u=su(u,ball(p,V(90,196,822),R(29,34,34),.16),.018);u=su(u,ball(p,V(87,256,841),R(17.5,29,17),.22),.011);u=su(u,ball(p,V(75,256,797),R(17,34,17),.25),.012);u=su(u,ball(p,V(56,292,815),R(12,17,14)),.014)
    return ss(u,cap(p,V(108,236,822),V(104,284,820),.004,.003),.010)
def bracer(p):
    x,y,z=px(p);d=tube(p,BR,2.2);tilt=(x-64)*-.14;y=y-tilt;b=np.maximum(d,np.maximum(294-y,y-386)*k);b=b+np.where(y<336,-.0030,np.where(y<352,-.0014,0))
    for yy,r in((296.5,.0068),(334,.0044),(351,.0044),(368,.0040),(384,.0062)):b=su(b,rim(d,(y-yy)*k,r,.0025),.0015)
    # a round boss on the outside, studs behind it
    c=V(34.5,317,834);e=ball(p,c,R(6,13,13),.10);r=np.sqrt((p[1]-c[1])**2+(p[2]-c[2])**2);e=su(e,np.sqrt((r-11.5*k)**2+(p[0]-c[0]-1.8*k)**2)-.0042,.0012);b=np.minimum(b,e)
    for yy,q in((304,811),(314,805),(326,803),(338,805),(349,811),(359,817)):
        xx=np.interp(yy,[r_[0] for r_ in BR],[r_[1]-r_[2] for r_ in BR]);b=su(b,ball(p,V(xx+5.5,yy,q),R(5.2,5.2,5.2)),.0012)
    return b
def handf(p):
    c=np.array(V(58,388,848)).reshape((3,)+(1,)*(p.ndim-1));q=(p-c)/1.10+c;return s.handf(q)*1.10
# ---- legs: bare thigh, knee plate, greave, foot ----
LG=[[372,143,30,888,800],[395,139,38,889,796],[420,136,38.5,889,795],[450,131,35.5,888,797],[480,127.5,31.5,884,801],[505,127,28,879,805],[520,127,27,877,806],[545,126.5,27,874,803],[562,125,27.5,869,797],[580,123,29,866,792],[600,122,28.5,862,790],[620,120.5,24.5,860,793],[640,119.5,21,859,797],[660,118.5,19.5,858,800],[685,118.5,19.5,858,800]]
def thigh(p):
    d=tube(p,LG,2.05);d=su(d,ball(p,V(118,440,872),R(18,46,16),.03),.014);d=su(d,ball(p,V(146,478,868),R(12.5,24,14),-.22),.010);d=su(d,ball(p,V(108,474,866),R(12,27,15),.12),.011);return su(d,ball(p,V(127,440,803),R(24,56,14)),.02)
def greave(p):
    x,y,z=px(p);d=tube(p,LG,2.1);g=np.maximum(d-.0085,np.maximum(558-y,y-674)*k);g=g-.003*np.clip((604-y)/3,0,1)
    for yy,r in((600,.0050),(618,.0046),(645,.0046),(660,.0040),(671,.0058)):g=su(g,rim(d,(y-yy)*k,r,.0065),.0015)
    y2=y-(z-850)*.10-np.abs(x-124)*.10;kn=np.maximum(d-.0175,np.maximum(512-y2,y2-566)*k)
    for yy,r in((513.5,.0062),(564.5,.0064)):kn=su(kn,rim(d,(y2-yy)*k,r,.0155),.0015)
    g=su(g,kn,.0015);c=V(125,539,880.5);b=ball(p,c,R(17.5,18.5,8));r=np.sqrt((p[0]-c[0])**2+(p[1]-c[1])**2);b=su(b,np.sqrt((r-14.8*k)**2+(p[2]-FZ(883.5))**2)-.0048,.0014);b=su(b,ball(p,V(125,539,886),R(9.5,9.5,6)),.0015);g=np.minimum(g,b)
    for xx,q in((97,846),(151,850)):e=ball(p,V(xx,583,q),R(6,18,13));g=su(g,e,.002)                      # side bosses under the knee
    return g
def foot(p):
    q=p.copy();q[0]=(p[0]-FX(119.5))/1.08+FX(119.5);x,y,z=s.turn(q);t=np.stack([x,y,z])
    d=ball(t,(0,.050,-.085),(.050,.042,.085));d=su(d,ball(t,(0,.070,-.01),(.041,.066,.07)),.035);d=su(d,ball(t,(0,.045,.045),(.041,.046,.045)),.025);d=su(d,tube(p,[[660,118.5,18.5,857,801],[684,118.5,17.5,858,803]],2.1),.02);d=su(d,ball(t,(.0,.026,-.148),(.048,.024,.035)),.02)
    return np.maximum(d,.012-y)
TOES=[(-.031,.0165,-.172,-.208),(-.0095,.0125,-.176,-.209),(.0085,.0118,-.173,-.202),(.0255,.0112,-.167,-.192),(.0405,.0108,-.157,-.178)]     # big toe on the inside
def toes(p):
    q=p.copy();q[0]=(p[0]-FX(119.5))/1.08+FX(119.5);t=s.turn(q);d=None
    for x,r,a,b in TOES:
        e=cap(t,(x,r+.018,a+.03),(x*1.04,r+.011,b),r*1.05,r*.95);e=su(e,ball(t,(x*1.04,r+.011,b-.002),(r*1.05,r*.95,r*1.2)),.003);d=e if d is None else su(d,e,.0025)
    return np.maximum(d,.012-t[1])
def sandal(p):
    """gold plates over the instep, a sole, a heel cup and the round boss at the ankle"""
    q=p.copy();q[0]=(p[0]-FX(119.5))/1.08+FX(119.5);x,y,z=s.turn(q);d=foot(p);a=np.maximum(np.maximum(d-.0062,(-.140-z)),.02-y);a=np.maximum(a,y-.150)
    for zz,r in((-.137,.0052),(-.106,.0042),(-.074,.0042)):a=su(a,np.maximum(np.sqrt(np.maximum(d-.004,0)**2+(z-zz-(y-.06)*.25)**2)-r,.02-y),.0014)
    e=(np.abs(x/.054)**2.6+np.abs((z+.062)/.158)**2.6)**(1/2.6);a=su(a,np.maximum((e-1)*.054,np.abs(y-.0125)-.0125),.002)
    c=(.047,.088,.012);b=ball(np.stack([x,y,z]),c,(.013,.032,.032));r=np.sqrt((y-c[1])**2+(z-c[2])**2);b=su(b,np.sqrt((r-.026)**2+(x-c[0]-.006)**2)-.0042,.0014);return np.minimum(a,b)
def parts(p):
    t=torso(p);u=arm(p);h=handf(p);th=thigh(p);ft=foot(p);to=toes(p);sk=su(su(t,u,.018),th,.02)
    x,y,z=px(p);th=np.maximum(th,(y-560)*k);return dict(torso=t,arm=np.minimum(u,h),bracer=bracer(p),thigh=th,gold=np.minimum(greave(p),sandal(p)),belt=belt(p),toes=np.minimum(ft,to))
def body(p):
    a=parts(p);x,y,z=px(p);d=su(su(a['torso'],np.maximum(arm(p),(y-300)*k),.018),a['thigh'],.02);d=np.minimum(d,handf(p));
    for n in('bracer','gold','belt','toes'):d=np.minimum(d,a[n])
    return d
def hemline(o,z):
    t=np.clip((z-822)/24,0,1);return np.interp(o,[40,52,70,95,120],[178,184,205,214,216])*t+228*(1-t)
def jewel(p):
    return np.minimum(np.minimum(gorget(p),clasp(p)),buckle(p))
# ---- the cloak where it lies on the shoulders: folds that fan out from the clasps ----
def fan(p):
    x,y,z=px(p);o=np.abs(p[0])/k;yy=np.where(z<838,np.minimum(y,158),y);return np.arctan2(o-CL[0],CL[1]+3-yy),np.hypot(o-CL[0],CL[1]+3-y)
def drape(p):
    x,y,z=px(p);o=np.abs(p[0])/k;b=su(torso(p),arm(p),.03);b=su(b,ball(p,O(66,166,822),R(48,21,34),.28),.03);b=su(b,ball(p,O(20,160,796),R(40,26,16)),.03)
    a,r=fan(p);w=np.clip(r/16,0,1);f=np.sin(a*10.5+.35*np.sin(a*3.1))*w;f2=np.sin(a*23+1.1)*w;sh=b-.0125-.0062*f-.0014*f2
    hem=hemline(o,z)
    m=np.maximum(np.maximum(sh,-(b+.003)),(y-hem-1.6*f)*k*.8);m=np.maximum(m,np.where(z>846,(39-o+np.maximum(y-181,0)*.5)*k,-1.));m=np.maximum(m,-tube(p,sym([[96,33,890,800],[130,35,892,803],[150,39,896,802],[166,43,902,800],[176,36,906,806]]),2.1));m=np.maximum(m,np.where(z>842,(18.5-r)*k,-1.));m=np.maximum(m,(132-y)*k)
    # a soft roll of cloth round the back of the neck
    t=np.linspace(0,1,14);c=np.stack([np.interp(t,[0,.3,.6,.85,1],[50,47,39,20,0]),np.interp(t,[0,.3,.6,.85,1],[172,150,147,151,154]),np.interp(t,[0,.3,.6,.85,1],[876,850,815,794,789])],1)
    for i,(A,B) in enumerate(zip(c,c[1:])):m=su(m,cap(p,O(*A),O(*B),(8+4*min(i,6)/6)*k,(8+4*min(i+1,6)/6)*k),.010)
    return m
def trim(p):
    """rows of small gold scales under the edge of the cloak"""
    x,y,z=px(p);o=np.abs(p[0])/k;u=su(torso(p),arm(p),.03);an=np.arctan2(o-88,z-820);hem=hemline(o,z);v=y-hem;d=None;c=an*28/6.3
    for i in range(3):
        a=np.mod(c+.5*(i%2),1)-.5;e=np.sqrt((a*6.3*1.0)**2+((v-(1.5+i*5.2)))**2)*k-.0100;e=np.maximum(e,np.abs(u-.007+.0012*i)-.0042);d=e if d is None else np.minimum(d,e)
    return np.maximum(d,(66-o)*k)
# ---- the cloth from the belt: a long panel in front, and a skirt over hips and seat that leaves the thighs bare ----
KI=[[330,63,896,787],[350,69,898,784],[372,78,902,781],[390,83,904,779],[410,87,905,777],[430,89,906,775],[460,90,907,774],[500,91,908,773],[560,92,910,772]]
def cloth(p):
    x,y,z=px(p);d=tube(p,sym(KI),2.8);o=np.abs(p[0])/k;an=np.arctan2(p[0],-(p[2]-FZ(842)))
    a=np.abs(an);w=np.clip((y-338)/50,0,1);fo=.0055*np.sin(a*17+.6*np.sin(a*5))*w+.0016*np.sin(a*41)*w
    # front panel: pleats down both edges, the middle sags in the shape of a V
    sag=np.clip(1-o/24,0,1);fp=(.0062*np.cos((o-26)*.62)*np.clip((o-22)/6,0,1)+.0050*np.sin((y+o*1.9)*.115)*sag)*w;pn=np.maximum(np.abs(d-fp-.0055)-.0036,np.maximum(o-(43+(y-340)*.012),y-(546-3*np.cos(o*.21)))*k*.9);pn=np.maximum(pn,(858-z)*k)
    ed=47+(np.maximum(y-338,0)*.20+np.maximum(y-400,0)*.55);hem=np.interp(a,[.6,1.2,1.7,2.4,3.15],[470,502,520,534,538])+5*np.sin(a*9)
    sk=np.maximum(np.abs(d-fo-.001)-.0036,np.maximum(np.where(z>846,ed-o,-9),y-hem)*k*.8);return np.maximum(np.minimum(pn,sk),(334-y)*k)
# ---- head ----
SK=[[41,8,860,834],[45,18,872,824],[52,25,883,817],[62,29.3,888.5,813],[74,30.6,889.3,811.5],[86,30.8,889.4,812],[97,30.3,888.3,814],[107,29.4,887.3,820],[116,27.6,887,830],[124,25.5,887,842],[131,22.5,886.8,852],[138,17.5,885,858],[145,8,880,865]]
def face(p):
    f=O;d=tube(p,sym(SK),2.25);d=su(d,ball(p,f(13,89,874),R(14.5,5.8,17.5),-.16),.011)                       # the brow of an old king
    d=ss(d,cap(p,f(0,72,892),f(0,86,893.5),.0010,.0022),.004);d=ss(d,cap(p,f(5,84,894),f(3.5,90,895),.0012,.0010),.003)
    d=ss(d,ball(p,f(14.2,96,892),R(9.5,4.8,5.6)),.009);d=su(d,ball(p,f(13.8,96,877.5),R(9,6.4,8.6)),.0025)
    d=su(d,ball(p,f(18.5,106.5,871.5),R(12.5,9.5,13)),.018);d=ss(d,ball(p,f(20,118,886),R(7,8,5)),.010);d=su(d,cap(p,f(0,90,889.5),f(0,107,895),.0050,.0088),.009);d=su(d,ball(p,f(0,110,895),R(5.4,4.1,4.4)),.006);d=su(d,ball(p,f(6.4,111.6,890),R(3.5,3.1,4.6)),.005)
    d=su(d,cap(p,f(1,123,890),f(8,125,886),.0034,.0024),.005);return su(d,cap(p,f(0,127.6,889.6),f(8,127,886),.0062,.0034),.005)
def patchf(p):
    q=ball(p,V(179+14,96,888.6),R(9.4,7.2,2.6),.22);return su(q,ball(p,V(179+14,96,887.6),R(11,8.6,2.0),.22),.0008)
def ear(p):
    a=np.stack([np.abs(p[0]),p[1],p[2]]);return ball(a,O(32,99,842),R(3,11,7.5),-.12,'x')
def neck(p):return tube(p,sym([[108,24,862,820],[130,25,868,818],[150,28,873,812],[172,31,874,808]]),2.05)
def under(p,cut=True):
    """what lies beneath hair and beard, grey and dark"""
    a=np.stack([np.abs(p[0]),p[1],p[2]]);x,y,z=px(p);h=tube(a,sym([[36,8,862,838],[40,18,876,824],[46,26,884,816],[53,31,888,809],[62,34,889,804],[74,35,888,801],[90,35,884,800],[108,35,872,798],[126,35,862,797],[146,34,850,796]]),2.2)
    lo=np.interp(z,[850,864,876,888],[160,112,78,69]);h=np.maximum(h,(y-lo)*k*.7) if cut else h
    b=tube(a,sym([[108,29,880,848],[120,33,888,848],[132,35,892,850],[146,34.5,896,853],[160,30,899,860],[174,20,901,870],[186,9.5,903,882],[193,2.5,904,892]]),2.1);b=np.maximum(b,((109+4*np.cos(np.clip(a[0]/k/18,0,1)*3.14)*np.where(z>882,1,1))-y)*k*.8);b=ss(b,ball(p,O(0,125.5,898),R(8.5,3.6,9)),.004);return h,b
def head(p):
    a=np.stack([np.abs(p[0]),p[1],p[2]]);d=su(face(a),ear(p),.004);d=su(d,neck(a),.012);h,b=under(p);return np.minimum(np.minimum(np.minimum(d,h),b),patchf(p))
# ---- locks of hair ----
rng=np.random.default_rng(11)
def P1(o,y,q):return np.array([o*k,FY(y),FZ(q)])
GRD=None
def solid(q):
    """distance to head, beard, cloak and trunk, from a table worked out once"""
    global GRD
    if GRD is None:
        lo=np.array([-.50,1.15,-.26]);h=.008;ax=[np.arange(a,b,h) for a,b in zip(lo,(.50,2.02,.40))];p=np.stack(np.meshgrid(*ax,indexing='ij'));a=p.copy();a[0]=np.abs(a[0]);u,b=under(p,False);d=np.minimum(np.minimum(u,b),face(a));lw=p[1]<FY(135);GRD=(lo,h,np.where(lw,np.minimum(d,np.minimum(drape(a),torso(a))),d).astype(np.float32))
    lo,h,G=GRD;g=np.clip((np.asarray(q,float)-lo)/h,0,np.array(G.shape)-1.001);i=g.astype(int);f=g-i;c=G[i[0]:i[0]+2,i[1]:i[1]+2,i[2]:i[2]+2];c=c[0]*(1-f[0])+c[1]*f[0];c=c[0]*(1-f[1])+c[1]*f[1];return float(c[0]*(1-f[2])+c[1]*f[2])
def grad(q,e=.004):
    g=np.array([solid(q+d)-solid(q-d) for d in np.eye(3)*e]);n=np.linalg.norm(g);return g/n if n>1e-9 else np.array([0,1.,0])
def grow(root,dr,L,down=.35,out=.0,curl=0.,lift=.004,back=.03,n=11):
    """let one lock fall: from its root, first along dr, then more and more the way it wants to hang, never into the head or the cloak"""
    q=np.array(root,float);d=np.array(dr,float);d/=np.linalg.norm(d);P=[q.copy()];N=[grad(q)];st=L*k/(n-1);side=np.sign(root[0]) or 1
    for i in range(1,n):
        t=i/(n-1);d=d+np.array([side*out*t,-down*(1-.55*t)+curl*t*t*2,back]);d/=np.linalg.norm(d);q=q+d*st;m=lift*(1-t)*.6+.003;v=solid(q)
        if v<m:g=grad(q);q=q+g*min(m-v,st*.9);d=q-P[-1];d-=g*max(0,d@g)*.8;d/=np.linalg.norm(d)
        P.append(q.copy());N.append(grad(q))
    return np.array(P),np.array(N)
class Bag:
    def __init__(s_):s_.v=[];s_.n=[];s_.u=[];s_.t=[];s_.c=0;s_.i=0
    def add(b,P,N,w,th,kind,seg=9,sh=None):
        t=np.linspace(0,1,len(P));u=np.linspace(0,1,seg);C=PC(t,P)(u);n=PC(t,N)(u);T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);n-=T*(n*T).sum(1,keepdims=True);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);B=np.cross(T,n)
        # broad in the middle, a sharp tip
        W=w*k*np.interp(u,[0,.12,.45,.75,1],[.55,.85,1,.68,.03])[:,None];A=np.linspace(-1,1,5);v=[];nn=[];uu=[];r=rng.uniform() if sh is None else sh
        for a in A:h=th*k*(1-a*a)*np.interp(u,[0,.6,1],[1,.8,.05])[:,None];v.append(C+B*W*a+n*(h-.0012));q=n*1.0+B*a*1.15;nn.append(q/np.linalg.norm(q,axis=1,keepdims=True));uu.append(np.stack([np.full(seg,a),u,np.full(seg,r),np.full(seg,kind)],1))
        v=np.stack(v,1).reshape(-1,3);nn=np.stack(nn,1).reshape(-1,3);uu=np.stack(uu,1).reshape(-1,4);i=np.arange(seg*5).reshape(seg,5);q=np.concatenate([np.stack([i[:-1,:-1],i[:-1,1:],i[1:,:-1]],-1).reshape(-1,3),np.stack([i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3)]);f=np.cross(v[q[:,1]]-v[q[:,0]],v[q[:,2]]-v[q[:,0]]);
        if (f*nn[q[:,0]]).sum()<0:q=q[:,::-1]
        b.v.append(v);b.n.append(nn);b.u.append(uu);b.t.append(q+b.c);b.c+=len(v)
    def out(b):return np.concatenate(b.v).astype(np.float32),np.concatenate(b.n),np.concatenate(b.t),np.concatenate(b.u)
def onhead(az,el):
    """a place on the under hair, seen from the middle of the head; az 0 is the front, + his right"""
    c=np.array([0,FY(88),FZ(846)]);d=np.array([np.sin(az)*np.cos(el),np.sin(el),-np.cos(az)*np.cos(el)]);lo,hi=0,.2
    for _ in range(18):
        m=(lo+hi)/2;p=(c+d*m).reshape(3,1);h,_b=under(p);a=p.copy();a[0]=abs(a[0]);lo,hi=(m,hi) if min(h[0],face(a)[0])<0 else (lo,m)
    return c+d*lo,d
def hair():
    b=Bag();U=rng.uniform
    # from low to high, so that the upper ones lie on top
    for el,n,a0,L,out,dn in((-.55,17,1.25,60,.05,.55),(-.2,21,1.18,80,.08,.5),(.12,23,1.02,96,.11,.46),(.42,23,.85,106,.11,.42),(.72,21,.62,112,.09,.40),(1.0,17,.40,116,.07,.38),(1.27,13,.1,116,.05,.36),(1.5,9,0,110,.04,.34)):
        for i in range(n):
            az=np.interp(i/(n-1),[0,1],[a0,2*np.pi-a0])+U(-.05,.05);q,d=onhead(az,el+U(-.06,.06));c=np.clip(-np.cos(az),0,1)       # c: 1 at the back of the head
            bk=np.array([d[0]*(.55-.2*c)+np.sign(d[0])*.12,.10-.55*c*(el<.9)-.2*(el<0),.62-.25*c]);wild=U()<.24*(1-.5*c)
            P,N=grow(q,bk,L*U(.8,1.1),dn*(.5 if wild else 1),out*(3 if wild else 1)*U(.5,1.3),U(.10,.26) if wild else U(-.02,.05),.005+.003*(el>.3));b.add(P,N,U(5.6,8.6),U(2.6,3.8),0,10)
    # the front, combed back from the forehead over the crown
    for h0,L,m_ in((8,92,17),(3,100,17),(0,96,19)):
        for i in range(m_):
            o=np.interp(i,[0,m_-1],[-28,28])+U(-1,1);y=np.interp(abs(o),[0,8,18,28],[75,70,67,84])-h0;q=P1(o,y,0);lo,hi=FZ(910),FZ(850)
            for _ in range(18):
                m=(lo+hi)/2;p=np.array([[abs(q[0])],[q[1]],[m]]);lo,hi=(lo,m) if min(face(p)[0],under(p)[0][0])<0 else (m,hi)
            q[2]=lo;s_=np.sign(o) or 1;P,N=grow(q,[o*.013+s_*.012,.70-abs(o)*.016,.85+abs(o)*.012],L*U(.9,1.1),.40,.06+abs(o)*.003,U(-.02,.06),.009-.002*(h0>5),.30);b.add(P,N,U(4.8,6.8),U(2.8,3.8),0,11)
    # locks that the wind takes out to both sides
    for s_ in(1,-1):
        for i in range(8):
            az=s_*U(1.2,1.9);q,d=onhead(az,U(-.15,.65));P,N=grow(q,[s_*.55,.10,.5],U(82,108),U(.20,.32),.14,U(.12,.3),.008);b.add(P,N,U(3.4,5.2),U(2.2,3),0,11)
    return b.out()
def beard():
    b=Bag();U=rng.uniform
    def root(o,y):
        lo,hi=FZ(925),FZ(840)
        for _ in range(18):
            m=(lo+hi)/2;p=np.array([[o*k],[FY(y)],[m]]);a=np.abs(p)*[[1],[1],[0]]+p*[[0],[0],[1]];lo,hi=(lo,m) if min(under(p)[1][0],face(a)[0],under(p)[0][0])<0 else (m,hi)
        return np.array([o*k,FY(y),lo])
    def fall(o,y,o1,y1,w,th,bow=0,kind=1,lift=.004):
        """a lock along the beard from one place to another; it follows the round of the beard, the tip stands off a little"""
        t=np.linspace(0,1,9);oo=o+(o1-o)*t**1.15+bow*np.sin(t*np.pi);yy=y+(y1-y)*t;P=np.array([root(a,min(c,188)) for a,c in zip(oo,yy)]);P[:,1]=FY(yy)
        P[:,2]=np.minimum(P[:,2],np.interp(t,[0,1],[P[0,2],FZ(902)]) if abs(o1)<10 else P[:,2]);P[:,2]=np.polyval(np.polyfit(t,P[:,2],2),t);P[:,2]-=lift*(.4+t*.8);N=np.stack([oo*.022,np.full(9,.08),np.full(9,-1.)],1);N/=np.linalg.norm(N,axis=1,keepdims=True);b.add(P,N,w,th,kind,9)
    for y0,n,wd,y1,sp in((160,8,22,197,3),(150,10,30,191,12),(139,12,34.5,183,22),(128,13,34,174,30),(117,11,31,163,35)):
        for i in range(n):
            f=np.interp(i,[0,n-1],[-1,1]);fall(f*wd+U(-1,1),y0+U(-2,2)-3*abs(f),f*sp+U(-2,2),y1+U(-6,5)-8*abs(f),U(4.4,6.6),U(2.4,3.6),U(-1.5,1.5)+f*3)
    for s_ in(1,-1):
        for i in range(5):fall(s_*(27-i*1.2),101+i*4,s_*(33-i*3+U(-1,1)),142+i*6,U(4,5.5),2.6,s_*2.5)                                  # whiskers
        for i in range(4):fall(s_*(9-i*1.0),130.5+i*1.5,s_*(5+i*2.5+U(-1,1)),166+i*5,U(3.6,5),2.4,s_*3,1,.006)                             # under the lip
        for i,(a,c,w) in enumerate(((13,121,5.2),(10,118.5,5.4),(6,116.5,5.2),(2.6,115.5,4.4))):fall(s_*a*.9,c,s_*(24-i*2.2),150-i*4,w,3.4,s_*5.5,2,.0075+.0012*i)  # moustache
    return b.out()
def join(L):
    n=np.cumsum([0]+[len(q[0]) for q in L]);return np.concatenate([q[0] for q in L]).astype(np.float32),np.concatenate([q[1] for q in L]),np.concatenate([q[2]+o for q,o in zip(L,n)])
if __name__=='__main__':
    w=sys.argv[1]
    if w=='body':m=build(body,(-.46,-.01,-.28),(.46,1.66,.22),.0044,34000)
    if w=='jewel':m=build(jewel,(-.24,.98,-.24),(.24,1.62,.02),.0026,13000)
    if w=='cloth':m=build(cloth,(-.30,.46,-.22),(.30,1.10,.24),.0034,10000)
    if w=='drape':m=build(drape,(-.40,1.26,-.16),(.40,1.68,.24),.0034,11000)
    if w=='trim':m=build(trim,(-.40,1.30,-.12),(.40,1.52,.20),.0030,5000)
    if w=='head':m=build(head,(-.15,1.38,-.20),(.15,1.90,.17),.0019,13000,False)
    if w=='locks':
        a,b=hair(),beard();u=np.concatenate([a[3],b[3]]);m=join([a,b]);np.save('/tmp/ref/od_lu.npy',u)
    print(w,len(m[0]),len(m[2]));np.savez(f'/tmp/ref/od_{w}.npz',v=m[0],n=m[1],t=m[2])
