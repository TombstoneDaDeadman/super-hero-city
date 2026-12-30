# Sculpt Loki from the measurements of Triune's design sheet (design-loki.jpg: front, back, left, right). Skeleton, hands and pixel space of sculpt_thor.py:
# front view x (axis 179; on the sheet 191), side view x (848 is z=0; on the sheet 70 more), height y (on the sheet 6 less).
# On the sheet his head is bowed in the front view and level in the side views: bowed() says where a point of the level head lies in the front view.
import numpy as np,sys
import sculpt as s, sculpt_thor as th, sculpt_vigilante as g
from sculpt import ball,cap,su,ss
from sculpt_vigilante import FX,FY,FZ,V,R,tube,poly,k
from sculpt_thor import O,sym,px,join
from scipy.interpolate import PchipInterpolator as PC
from foelib import net,ev,simplify
def bowed(y,q):return y+1.5+.23*(q-843)
def seg(x,y,a,b):
    """distance to a line in a view, in pixels"""
    ex,ey=b[0]-a[0],b[1]-a[1];t=np.clip(((x-a[0])*ex+(y-a[1])*ey)/(ex*ex+ey*ey),0,1);return np.hypot(x-a[0]-t*ex,y-a[1]-t*ey)
def line(x,y,P):
    d=seg(x,y,P[0],P[1])
    for a,b in zip(P[1:],P[2:]):d=np.minimum(d,seg(x,y,a,b))
    return d
# ---- head -------------------------------------------------------------------------------------------------
SK=[[61,8,861,838],[65,17,872,828],[71,23,881,822],[79,26,886.5,818],[88,26.4,888.5,816],[97,26.4,888.8,816],[105,27.2,887.6,818],[113,27.2,886.8,823],[121,25.6,886.2,832],[129,23.0,886,843],[136,20.2,886,850],[143,16.2,886,857],[149,11.8,885,863],[153,7.5,881.5,866],[155.5,2.5,876,869]]
EY=(13.9,105.6)                                      # the eye: sideways, height
def lids(o):
    """upper and lower edge of the open eye at a place sideways"""
    t=np.clip((o-6.6)/(20.8-6.6),0,1);up=107.9-3.4*t-1.55*np.maximum(np.sin(np.pi*t),0)**.8;lo=107.9-3.4*t+2.0*np.maximum(np.sin(np.pi*t),0)**.9;return up,lo
def neck(p):return tube(p,sym([[112,20,858,824],[128,20.5,866,820],[145,21.5,868,816],[160,24,871,812],[176,32,874,806]]),2.05)
TEETH=lambda p:ball(p,O(0,133,866.5),R(16.5,15,18.5))
GR=[(0,129.6),(6,129.7),(11,128.6),(14.8,126.0),(13.0,130.2),(9.6,133.4),(4.8,135.5),(0,136.0)]       # the grin, level head: upper edge outwards, lower edge back
def ga(d,w):return np.exp(-np.minimum((d/w)**2,30))
FOLD=[(7.0,118.6),(11.2,121.6),(14.2,126.5),(15.2,132.5),(14.6,137)];FOLDG=[(7.0,118.0),(12.5,119.6),(16.6,123.6),(17.4,129),(15.2,134.5)]
LIPU=[(0,131.7),(2.6,131.2),(6,132.2),(9.8,133.2)];LIPL=[(0,136.4),(4,136.2),(8.2,134.8)];SLIT=[(0,133.9),(3,133.6),(7,133.8),(11.4,132.9)]
def face(p,g=0.):
    """g=0: lips closed; g=1: the grin of the front view"""
    f=O;x,y,q=px(p);o=np.abs(179-x);F=np.clip((q-862)/8,0,1)
    d=tube(p,sym(SK),2.35);d=su(d,ball(p,f(9,95,875.5),R(15,10,14)),.012)                                          # forehead
    d=su(d,ball(p,f(13.5,100.5,873.8),R(12.5,4.2,15),.28),.012);d=su(d,ball(p,f(0,102,882.5),R(6,5,8)),.010)          # brows that run down to the nose
    d=ss(d,ball(p,f(13.8,106.6,889.5),R(8.8,4.7,8.8),.18),.007)                                                    # sockets
    d=su(d,ball(p,f(18,113.6-1.2*g,869.5),R(9,6.0,13.5),.22),.016)                                                 # cheek bones
    d=ss(d,ball(p,f(28.0,126,876),R(7.5,9,11),.1),.018)                                                            # the hollow under them
    if g:d=su(d,ball(p,f(14.5,119.5,878.0),R(6.5,5.6,6.8)),.010)                                                   # the grin lifts the cheeks
    d=su(d,ball(p,f(15.2,135.5,856),R(6.5,8,10)),.014)                                                                # corner of the jaw
    # nose, straight and long, with a flat ridge
    d=su(d,cap(p,f(0,104,883.5),f(0,118.5,886.5),.0125,.0165),.012);d=su(d,cap(p,f(0,103,889.8),f(0,117.5,893.6),.0052,.0062),.008);d=su(d,ball(p,f(0,119.0,892.6),R(4.4,3.4,4.6)),.005)
    w=5.4+.6*g;d=su(d,ball(p,f(w,120.8,887.0),R(3.0,3.0,4.9)),.004);d=ss(d,ball(p,f(3.0,123.7,889.8),R(1.6,1.3,2.8)),.002)
    d=su(d,ball(p,f(0,132,876.5),R(16,11,11)),.012)                                                                 # over the teeth
    d=su(d,ball(p,f(0,147.0,879.8),R(11.5,6.6,7.6)),.009);d=d+.0011*F*ga(np.hypot(o*1.3,(y-147.5)*.45),1.6)          # chin, with a notch
    d=d+.0016*F*ga(o,1.7)*np.clip((y-124.5)/2,0,1)*np.clip((131-y)/2,0,1)
    d=d+(.0024 if g else .0020)*F*ga(line(o,y,FOLDG if g else FOLD),1.25)
    d=d+.0022*F*ga(line(o,y,[(0,141.6),(7,141),(9,139.4)]),1.9)                                                     # shadow under the lower lip
    for P in([(3.0,98.5),(3.9,101),(3.6,104.5)],):d=d+.0011*F*ga(line(o,y,P),.8)                                     # the frown
    if g:
        m=poly(o,y,GR+[(-a,b) for a,b in GR[-2:0:-1]]);t=np.clip((.9-m)/2.2,0,1);d=d+F*.0034*t*t*(3-2*t);ou=np.clip(m/.8+.6,0,1)          # a shallow dent: the row of teeth is painted on it, so the shut mouth can open into it without tearing
        d=d-F*ou*(.0026*ga(line(o,y,[(a,b-1.4) for a,b in GR[:4]]),1.4)+.0034*ga(line(o,y,[(a*1.02,b+1.9) for a,b in GR[4:]]),1.6))
    else:d=d-F*(.0034*ga(line(o,y,LIPU),1.35)+.0046*ga(line(o,y,LIPL),1.7))+F*.0030*ga(line(o,y,SLIT),.7)
    b=ball(p,f(EY[0]-.3,EY[1]+.2,875.6),R(7.9,7.0,8.4));up,lo=lids(o);l=np.maximum(b-.0019,-np.minimum(y-up,lo-y)*k*.9);l=np.maximum(l,(np.abs(o-13.7)-9)*k);d=su(d,l,.0030);return np.minimum(d,b)
def ear(p):
    f=lambda a,y,q:O(a,y,q);e=ball(p,f(28.4,110,842),R(2.9,11.6,7.4),-.14,'x');e=su(e,ball(p,f(29.8,107.5,840.5),R(2.4,10.6,7.0),-.14,'x'),.002);return su(ss(e,ball(p,f(32.0,108.5,843.5),R(1.7,7.4,4.4),-.14,'x'),.002),ball(p,f(29.8,112,848),R(1.8,3.2,2)),.002)
def skin(p,g=0.):return su(su(face(p,g),ear(p),.004),neck(p),.012)
# hair: swept back off the forehead from a peak in the middle
HR=[[56.7,8,862,838],[60,18,874,827],[65,25,884,818],[71,28.4,889.5,813],[78,30,891,810],[88,30.6,889,808],[100,30.4,882,808],[114,30,868,809],[130,31,860,808],[150,32,852,806],[172,30,846,803]]
def hairline(o,y,q):
    """above zero where there is hair; pixels"""
    top=np.interp(o,[0,2.5,5,9,14,20,24,27,30],[81.0,79.2,77.6,75.8,75.2,75.6,77,80,86]);side=np.interp(y,[70,77,84,92,98,104,112,114,118],[880,866,864.5,865.5,860,857.5,856.5,853,842]);front=q>870
    return np.where(q>868,top-y,np.maximum(np.where(q>864,top-y,-9),side-q))
S01=lambda t:np.clip(t,0,1)**2*(3-2*np.clip(t,0,1))
def hair(p):
    a=np.stack([np.abs(p[0]),p[1],p[2]]);x,y,z=px(p);o=np.abs(p[0])/k;d=tube(a,sym(HR),2.15);h=hairline(o,y,z);d=np.maximum(d,-(h-1.2)*k*.55);d=np.maximum(d,(y-168)*k);th_=.0050*(1-S01((h-1.2)/8));d=d+th_
    r=np.arctan2(p[0],-(p[2]-FZ(834)));c=np.sin(o*1.15+.6*np.sin(z*.09))*np.clip((112-y)/14,0,1);return d+.0011*c
# ---- body --------------------------------------------------------------------------------------------------
TOR=[[136,22,868,816],[148,36,870,802],[160,50,876,790],[175,61,885,782],[195,67,894,778],[215,70,901,777],[235,71,905,778],[255,69,906,782],[275,65,906,787],[292,61,904,791],[312,59.5,902,793],[330,60,901,793],[348,63,901,792],[368,68,899,791],[390,71,896,791],[410,56,886,800]]
def torso0(p):
    d=tube(p,sym(TOR),2.3);d=su(d,ball(p,O(31,219,885),R(33,25,20),-.08),.026);d=su(d,ball(p,O(38,210,796),R(34,40,20)),.03);return su(d,tube(p,sym([[108,25,872,822],[125,26,873,818],[150,35,877,808]]),2.1),.02)
def torso(p):
    x,y,z=px(p);o=np.abs(p[0])/k;d=torso0(p);fr=z>845
    for yy,w in((252,22),(270,21),(288,19)):d=su(d,ball(p,O(13,yy,896),R(w*.6,8.4,11)),.008)                                # the leather is shaped like the body in it
    d=ss(d,cap(p,O(0,214,909),O(0,292,906),.0045,.004),.008);d=ss(d,cap(p,O(0,180,772),O(0,290,784),.004,.004),.010)
    # the back: plates of leather over the shoulder blades, seams that run in to the waist
    bk=np.maximum(np.maximum(d-.0048,poly(o,y,[(5,178),(26,184),(38,196),(42,212),(38,230),(26,238),(12,226),(4,206)])*k),(z-838)*k);d=su(d,bk,.0025)
    b2=np.maximum(np.maximum(d-.0034,poly(o,y,[(14,240),(34,248),(46,238),(56,262),(52,294),(26,294),(22,264)])*k),(z-838)*k);d=su(d,b2,.0025)
    return d
def collar(p):
    """stands up behind and at the sides, open in front"""
    x,y,z=px(p);o=np.abs(p[0])/k;t=tube(p,sym([[140,29,868,808],[150,29.5,872,806],[162,31,876,803],[176,38,882,798],[190,52,889,788]]),2.1);top=np.interp(z,[800,820,850,866,878],[150,150,153,160,168]);op=np.where(z>850,np.interp(y,[150,160,172,184,190],[21,17,9,2,-4])-o,-9.)
    d=np.maximum(np.maximum(t-.0045,-(t+.0015)),np.maximum(top-y,op*.8)*k);r=np.minimum(np.where(y>top-1,np.hypot(t-.0015,(y-top)*k),1.),np.where((z>850)&(op>-8),np.hypot(t-.0015,op*.8*k),1.))-.0052;d=su(d,np.maximum(r,np.maximum(top-2-y,y-189)*k),.002);return np.maximum(d,(y-192)*k)
STR=[[(34,203),(0,235.5)],[(0,235.5),(66,291)]]
def straps(p,b):
    x,y,z=px(p);o=np.abs(p[0])/k;q=np.minimum(*[seg(o,y,*l) for l in STR]);d=np.maximum(np.maximum(b-.0070,-(b+.004)),np.maximum(q-6.0,np.where(z>846,y-300,9))*k)
    r=np.hypot(b-.0060,(q-5.6)*k)-.0026;return su(d,np.maximum(r,np.maximum(y-300,846-z)*k),.0015)
def belt(p):
    x,y,z=px(p);t=tube(p,sym(TOR),2.35);r=[]
    b=np.maximum(np.maximum(t-.0105,-(t+.004)),(np.abs(y-304.5)-7.2)*k)
    for yy in(298,311):b=su(b,np.hypot(t-.0095,(y-yy)*k)-.0032,.0015)
    return b
def sash(p):
    x,y,z=px(p);o=179-x;t=tube(p,sym(TOR),2.35);an=np.arctan2(p[0],-(p[2]-FZ(845)));ph=np.arctan2(y-328+3*np.sin(an*2.3),np.where(z>845,np.abs(o)+16,np.abs(o)*.55+30));w=np.sin(ph*np.where(z>845,17,15)+1.1*np.sin(np.abs(an)*4));b=np.maximum(np.maximum(t-.0150-.0024*w-.003*np.sin(np.clip((y-312)/32,0,1)*3.14),-(t+.004)),(np.abs(y-328)-16.0)*k);return b
def plate(p):
    """below the sash: a stiff leather plate that hangs lower in the middle"""
    x,y,z=px(p);o=np.abs(p[0])/k;t=tube(p,sym(TOR),2.35);hem=np.where(z>845,np.interp(o,[0,12,30,48,64],[374,371,363,356,354]),353);b=np.maximum(np.maximum(t-.0125,-(t+.004)),np.maximum(y-hem,340-y)*k*.9);return su(b,np.maximum(np.hypot(t-.0120,(y-hem+.6)*k*.9)-.0034,(340-y)*k),.0015)
def buckle(p):
    c=np.array(O(0,328.5,911)).reshape((3,)+(1,)*(p.ndim-1));q=p-c;r=np.hypot(q[0],q[1]);d=ball(p,O(0,328.5,907),R(14.5,14.5,8));d=su(d,np.hypot(r-14.2*k,q[2]-.004)-.0048,.0015);return d
def gem(p):return ball(p,V(179+34.7,304,900.5),R(6.6,6.2,3.6),-.35,'y')
def stud(p):return np.minimum(ball(p,O(46.5,304,890),R(2.1,2.1,2)),ball(p,O(21.5,304,904.5),R(2.1,2.1,2)))
def star(p):return ball(p,O(0,206.5,901.5),R(5.0,5.4,3.2))
def arm(p):
    u=tube(p,[[165,99,16,846,800],[180,95,23,851,790],[205,92,24,852,786],[225,88,22.5,850,784],[245,83.5,21.5,849,784],[262,80,22.5,850,786],[278,73.5,23.5,847,789],[292,69,23.5,844,792],[306,66,22.5,846,794]],2.05)
    u=su(u,ball(p,V(90,262,838),R(14,26,14),.25),.012);u=su(u,ball(p,V(78,262,801),R(15,29,16),.25),.012);u=su(u,ball(p,V(56,292,815),R(11,16,14)),.012);x,y,z=px(p)
    hem=258+(x-85)*.16;sl=np.maximum(u-.0085-.0016*np.sin(y*.62+x*.10+1.5*np.sin(z*.07)),(y-hem)*k*.9);sl=su(sl,np.hypot(np.maximum(u-.004,0)*1.,(y-hem+1)*k*.9)-.0060,.002)
    b=tube(p,[[296,66,25.5,848,796],[316,63.5,25,852,797],[340,60.5,22,856,803],[360,57.5,19.5,860,813],[380,55.5,17.8,863,823],[397,55,16.2,865,829]],2.25);cut=np.where(z>0,296+(x-66)*-.10+(z-822)*-.10,0);b=np.maximum(b,(cut-y)*k);b=su(b,np.hypot(np.maximum(b,0),(y-cut-1.5)*k)-.0052,.002)
    # steel over the outside of the forearm: a long guard with a second one on it, bands at the wrist
    pl=np.maximum(np.maximum(b-.0062,poly(z,y,[(806,298),(842,296),(852,316),(862,352),(868,374),(846,380),(826,374),(806,330)])*k),(x-(62-(y-300)*.10))*k);b=su(b,pl,.0013)
    p2=np.maximum(np.maximum(b-.0040,poly(z,y,[(820,306),(836,304),(846,322),(858,362),(846,366),(828,340)])*k),(x-52)*k);b=su(b,p2,.0012)
    for yy in(377,384,391):b=su(b,np.hypot(np.maximum(b,0),(y-yy+(z-846)*.10)*k)-.0046,.0015)
    return u,sl,b
handf=th.handf
def legt(p):
    x,y,z=px(p);d=tube(p,[[372,143,29,886,800],[395,139,35,886,797],[420,136,35,885,797],[450,131,32.5,884,798],[480,127,30,882,801],[505,127.5,29,879,805],[525,127,27,875,808],[545,126,26,871,806],[562,124.5,26,867,799],[580,123,27,864,794],[600,122,26.5,860,792],[620,120.5,23,858,794],[640,119.5,20,857,798],[660,118.5,19,857,799],[685,118.5,19.5,858,797]],2.1)
    # thigh: bands of leather, one lapped over the next, in front; loose cloth behind the knee
    fr=np.clip((z-846)/10,0,1)
    d=d+.0024*np.sin(y*.55+x*.09+np.sin(z*.08)*1.5)*np.clip((568-y)/8,0,1)*np.clip((y-500)/16,0,1)*(1-.8*fr);return d
def knee(p):
    x,y,z=px(p);q=np.maximum(ball(p,V(124,537,853),R(23,31,26)),poly(x,y,[(104,515),(116,506),(134,507),(146,517),(147,545),(134,565),(113,565),(102,545)])*k);q=np.maximum(q,(848-z)*k);return su(q,np.maximum(np.hypot(ball(p,V(124,537,853),R(23,31,26)),poly(x,y,[(104,515),(116,506),(134,507),(146,517),(147,545),(134,565),(113,565),(102,545)])*k)-.0030,(848-z)*k),.0015)
GRV=[(92,560),(104,564),(123,574),(143,564),(155,560),(154,600),(147,640),(143,662),(123,668),(97,662),(93,640),(90,600)]
def greave(p,l):
    x,y,z=px(p);m=np.maximum(poly(x,y,GRV),(832+(y-560)*.05)-z)*k;d=np.maximum(np.maximum(l-.0125+np.minimum(np.abs(x-122)*.07,2.0)*k,-(l+.004)),m);r=np.maximum(np.hypot(l-.0105,m)-.0032,-(l+.004));d=su(d,r,.0012)
    top=np.maximum(np.maximum(l-.0165,-(l+.004)),np.maximum(poly(x,y,[(90,560),(104,564),(123,573),(143,564),(156,560),(155,577),(140,583),(123,598),(106,583),(91,577)]),836-z)*k);return su(d,top,.0012)
def boot(p):
    q=s.turn(p);t=ball(q,(0,.050,-.118),(.050,.046,.112));t=su(t,ball(q,(0,.072,-.035),(.046,.066,.085)),.045);t=su(t,ball(q,(0,.050,.040),(.044,.052,.044)),.03)
    x,y,z=q;e=(np.abs(x/.053)**2.5+np.abs((z+.074)/.154)**2.4)**(1/2.45);sole=np.maximum((e-1)*.05,np.abs(y-.010)-.010);x,y,z=px(p);l=legt(p);b=np.maximum(l-.0055,(566-y)*k);b=b+.0012*np.sin(y*.42+z*.10)*(z<838);d=su(b,np.maximum(t,.012-p[1]),.028);d=su(d,sole,.010)
    for yy in(583,664):d=su(d,np.maximum(np.maximum(b-.0050,(np.abs(y-yy)-5.5)*k),(z-842)*k),.002)
    t=np.maximum(np.maximum(d-.0062,(np.abs(y-(684+(z-850)*.40))-9)*k*.9),(846-z)*k);return su(d,t,.0015)
# steel over the hips, two plates one below the other
TA=[[338,61,902,790],[352,66,903,788],[370,73,904,785],[392,82,903,783],[415,87.5,901,781],[440,92,899,780],[480,98,898,778]]
def tasset(p):
    x,y,z=px(p);o=np.abs(p[0])/k;d=tube(p,sym(TA),2.3);an=np.degrees(np.arctan2(np.abs(p[0]),-(p[2]-FZ(843))));sg=(z>843);out=None
    for (P,off) in(([(36,350),(140,350),(143,378),(128,420),(100,431),(62,420),(40,372)],.0105),([(50,372),(136,372),(139,430),(112,466),(96,476),(80,466),(56,434)],.0030)):
        m=poly(an,y,P)*k*.92;pl=np.maximum(np.maximum(d-off-.003,-(d-off+.0025)),m);r=np.hypot(d-off-.001,m+.0012)-.0042;r2=np.maximum(np.hypot(d-off-.003,m+.0100)-.0012,-.0+0*d-1);pl=su(pl,r,.0012);out=pl if out is None else np.minimum(out,pl)
    return out
# ---- shoulders: lames of brushed steel round the shoulder, a broad strap of steel over it, a round boss on each side of the chest ----
def plates(p):
    x,y,z=px(p);C=V(107,206,823);t=z-823;o=None
    for r,ed,lim,inn in(((52,57,55),186+24*(t/57)**2,97,y-(206-(x-96)*.95)),((54.5,54,52),207+15*(t/50)**2,44,x-104),((51.5,51,47),223+10*(t/46)**2,41,x-101),((47,48,41),236+8*(t/40)**2,37,x-97)):
        yy=np.minimum(y,206);q=np.stack([p[0]+(y-yy)*k*-.05,FY(yy),p[2]]);e=ball(q,C,R(*r));m=np.abs(e+.002)-.0036;rim=np.hypot(np.maximum(np.abs(e)-.001,0),(y-ed+1.2)*k*.9)-.0048;m=su(m,rim,.0015);side=(np.abs(t)-lim)*k;m=np.maximum(np.maximum(np.maximum(m,(y-ed-1.2)*k*.85),inn*k*.72),side)
        m=su(m,np.maximum(np.maximum(np.hypot(np.maximum(np.abs(e)-.001,0),side+.001)-.0040,(y-ed-1)*k*.85),inn*k*.72),.0012) if lim<60 else m;m=np.maximum(m,(x-126)*k);o=m if o is None else np.minimum(o,m)
    # the strap: from the boss in front over the shoulder down to the shoulder blade
    a=th.torso.__globals__['tube'](p,sym([[140,34,872,798],[150,48,878,790],[160,62,884,784],[175,73,892,778],[195,80,900,774],[215,82,906,773],[232,82,908,773]]),2.2);oo=179-x
    e=np.interp(y,[150,165,185,212],[60,66,68,66]);e1=np.interp(y,[150,165,185,212],[38,39,39,38]);lo=np.where(z>845,201,214);m=np.maximum(np.maximum(np.abs(a-.0035)-.0038,np.maximum(e1-oo,oo-e)*k*.9),(y-lo)*k);r=np.maximum(np.hypot(a-.0045,np.minimum(np.abs(oo-e1),np.abs(oo-e))*k*.9)-.0040,(y-lo)*k);return np.minimum(o,su(m,r,.0012))
def boss(p):
    q=ball(p,V(132.5,205,900),R(12.5,12.5,8.5),-.42,'y');c=np.array(V(132.5,205,900)).reshape((3,)+(1,)*(p.ndim-1));a=p-c;s_,co=np.sin(-.42),np.cos(-.42);X=a[0]*co+a[2]*s_;Z=-a[0]*s_+a[2]*co;rim=np.hypot(np.hypot(X,a[1])-13.6*k,Z+.002)-.0055;return q,rim
def base(p):
    b=torso(p);u,sl,br=arm(p);d=su(b,sl,.018);return b,u,sl,br,d
def body(p):
    b,u,sl,br,d=base(p);bb=b;l=legt(p);d=su(d,l,.02);d=np.minimum(d,np.minimum(u,br));d=su(d,handf(p),.004);d=np.minimum(d,neck(p));d=np.minimum(d,collar(p));d=np.minimum(d,straps(p,bb));bo=boot(p);d=np.minimum(d,bo)
    for f in(belt,sash,plate,buckle,stud,star,knee,tasset):d=np.minimum(d,f(p))
    return np.minimum(d,greave(p,l))
# ---- cloth in front: two long panels, a darker, longer one behind them ----
_front=None
def front(y,o):
    """how far out the leather plate under the sash stands: the cloth hangs in front of it, not through it"""
    global _front
    if _front is None:
        from scipy.interpolate import RegularGridInterpolator as RG
        Y=np.linspace(340,376,37);O=np.linspace(0,48,25);Z=np.linspace(850,925,301);g=np.stack(np.meshgrid(Y,O,Z,indexing='ij')).reshape(3,-1);x0=px(np.zeros((3,1)));x1=px(np.eye(3)*k)
        # px is linear: solve for the point that lies at sheet place (179-o, y, z)
        A=np.stack([np.array([q[i] for q in x1])-np.array([q[0] for q in x0]) for i in range(3)],1)/k;b=np.array([q[0] for q in x0]);T=np.stack([179-g[1],g[0],g[2]]);P=np.linalg.solve(A,T-b[:,None]);d=plate(P).reshape(37,25,301);ins=d<0;last=np.where(ins.any(2),Z[300-np.argmax(ins[:,:,::-1],2)],0.)
        for j in range(37):last[j]=np.where(last[j]>0,last[j],-99)
        _front=RG((Y,O),last,bounds_error=False,fill_value=-99.)
    a,b=np.broadcast_arrays(y,o);v=_front(np.stack([a.ravel(),b.ravel()],1)).reshape(a.shape)
    # below its hem the cloth falls back gently
    return np.where(v>0,v,-99.)
def tabard(p):
    x,y,z=px(p);o=np.abs(p[0])/k;zf=np.interp(y,[348,372,400,440,500,560,640],[902,906,908,908.5,908,907,905]);sag=.018*np.clip((o/34),0,1.3)**2*34
    fo=(1.7*np.sin(o*.42+.5*np.sin(y*.013))+.8*np.sin(o*1.05+y*.01))*np.clip((y-372)/60,.15,1);c=np.maximum(zf-sag+fo,front(y,o)+2.6+.5*fo);top=345.4-y
    h1=np.interp(o,[0,1.5,3.5,14,33,36],[548,566,586,574,556,556]);w=np.interp(y,[345,372,420,560,600],[29,31,32.5,34,34.5]);a=np.maximum(np.maximum(np.abs(z-c)*k-.0030,(y-h1)*k*.8),np.maximum(o-w,top)*k);a=np.maximum(a,-(np.interp(y,[470,520,590],[-1,.4,2.6])-o)*k*-1*-1) if 0 else a
    h2=np.interp(o,[0,20,36,42],[629,611,592,588]);w2=np.interp(y,[350,420,600],[31,36,41]);c2=np.maximum(zf-sag-5+1.4*np.sin(o*.30+1),front(y,o)-1.2);b=np.maximum(np.maximum(np.abs(z-c2)*k-.0028,(y-h2)*k*.8),np.maximum(o-w2,top)*k);return np.minimum(a,b)
rng=np.random.default_rng(11)
class Bag:
    def __init__(b):b.v=[];b.n=[];b.u=[];b.t=[];b.c=0
    def add(b,P,N,w,th,seg=26,tip=.04):
        t=np.linspace(0,1,len(P));u=np.linspace(0,1,seg);C=PC(t,P)(u);n=PC(t,N)(u);T=np.gradient(C,axis=0);T/=np.linalg.norm(T,axis=1,keepdims=True);n-=T*(n*T).sum(1,keepdims=True);n/=np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9);B=np.cross(T,n)
        W=w*k*np.interp(u,[0,.06,.16,.4,.72,1],[.12,.5,.85,1,.75,tip])[:,None];v=[];nn=[];uu=[];r=rng.uniform();A=np.linspace(-1,1,5)
        for a in A:h=th*k*(1-a*a)*np.interp(u,[0,.6,1],[.8,.8,.05])[:,None];v.append(C+B*W*a+n*(h-.0010));q=n+B*a*1.0;nn.append(q/np.linalg.norm(q,axis=1,keepdims=True));uu.append(np.stack([np.full(seg,a),u,np.full(seg,r),np.zeros(seg)],1))
        v=np.stack(v,1).reshape(-1,3);nn=np.stack(nn,1).reshape(-1,3);uu=np.stack(uu,1).reshape(-1,4);i=np.arange(seg*5).reshape(seg,5);q=np.concatenate([np.stack([i[:-1,:-1],i[:-1,1:],i[1:,:-1]],-1).reshape(-1,3),np.stack([i[:-1,1:],i[1:,1:],i[1:,:-1]],-1).reshape(-1,3)]);fn=np.cross(v[q[:,1]]-v[q[:,0]],v[q[:,2]]-v[q[:,0]])
        if (fn*nn[q[:,0]]).sum()<0:q=q[:,::-1]
        b.v.append(v);b.n.append(nn);b.u.append(uu);b.t.append(q+b.c);b.c+=len(v)
    def out(b):return np.concatenate(b.v).astype(np.float32),np.concatenate(b.n),np.concatenate(b.t),np.concatenate(b.u)
def under(p):
    a=p.copy();a[0]=np.abs(a[0]);x,y,z=px(a);q=su(torso0(a),tube(a,sym([[120,26,868,812],[150,46,878,796],[162,72,884,784],[176,92,892,776],[215,96,908,770],[260,80,908,772]]),2.2),.02);h=tube(a,sym(HR),2.15);return np.minimum(np.minimum(h,q),face(a) if 0 else 9.)
def pushed(P,m):
    P=P.copy()
    for _ in range(5):
        q=P.T;d=under(q);G=np.stack([under(q+e[:,None])-under(q-e[:,None]) for e in np.eye(3)*.003],1);G/=np.maximum(np.linalg.norm(G,axis=1,keepdims=True),1e-9);P+=G*np.maximum(m-d,0)[:,None]
    return P,G
def locks():
    b=Bag();U=rng.uniform
    for s_ in(1,-1):
        L=[]
        # from the hairline over the top of the head, down behind the ear
        n=22
        for i in range(n):
            t=(i+.5)/n;a=t+U(-.02,.02);o0=np.interp(a,[0,.12,.45,.7,1],[0,5,19,25.5,27]);y0=np.interp(a,[0,.12,.45,.7,1],[79.5,76.5,74.8,79,97]);q0=np.interp(a,[0,.12,.45,.7,1],[890,889,882,868,860])
            e=U(0,1);L.append(([(o0,y0,q0),(np.interp(a,[0,1],[0,30]),np.interp(a,[0,.5,1],[60.5,66,96]),np.interp(a,[0,1],[868,850])),(np.interp(a,[0,1],[1,33]),np.interp(a,[0,1],[57,103]),np.interp(a,[0,1],[840,832])),(np.interp(a,[0,1],[1,36]),np.interp(a,[0,1],[80,120]),np.interp(a,[0,1],[808,822])),(2+36*a,132+8*a,802+16*a),(3+44*a+U(-3,3),170+U(-6,6),786+30*a),(4+50*a+U(-5,5),204+22*e,776+36*a),(5+55*a+U(-9,9),222+30*e,768+34*a)],U(4.2,6.2),0))
        # more behind, longer
        for i in range(17):
            t=(i+.5)/17;e=U(0,1);L.append(([(31*t,74+22*t,812+10*t),(35*t,100+12*t,801+15*t),(40*t,132,798+17*t),(46*t+U(-3,3),166,784+26*t),(52*t+U(-6,6),206+18*e,770+34*t),(56*t+U(-10,10),228+30*e,760+34*t)],U(5,7.5),1))
        # in front of the shoulders, on both sides of the neck
        for i in range(13):
            t=(i+.5)/13;e=U(0,1);L.append(([(24,84+14*t,838-12*t),(28.5+2*t,104+6*t,830-8*t),(32+3*t,127,833-8*t),(34+6*t,147,848-12*t),(33+11*t+U(-2,2),166,874-10*t),(33+13*t+U(-3,3),180+4*e,886-6*t),(34+14*t+U(-4,4),190+13*e,895-8*t)],U(3.2,5.2),2))
        for Q,wd,lay in L:
            Q=np.array(Q,float);m=len(Q);ph=U(0,6.28);am=np.linspace(0,1,m)**1.5*U(2,6.5);Q[:,0]+=am*np.sin(np.arange(m)*1.5+ph);Q[:,2]+=.6*am*np.cos(np.arange(m)*1.5+ph);P=np.stack([s_*Q[:,0]*k,FY(Q[:,1]),FZ(Q[:,2])],1);P=PC(np.linspace(0,1,m),P)(np.linspace(0,1,18));P,G=pushed(P,.0016+U(0,.0035)+.003*lay);P-=G*(np.interp(np.arange(18),[0,1,4],[.0060,.0035,0])+.003*lay*np.interp(np.arange(18),[0,4],[1,0]))[:,None]
            for _ in range(2):P[1:-1]=.25*P[:-2]+.5*P[1:-1]+.25*P[2:]
            b.add(P,G,wd,U(1.5,2.4))
    return b.out()
def mesh(fn,lo,hi,h,n,mirror=True,e=.0022):
    f=(lambda p:fn(np.stack([np.abs(p[0]),p[1],p[2]]))) if mirror else fn
    v,t=net(f,lo,hi,h);v,t=simplify(v,t,n);G=[]
    for i in range(0,len(v),60000):q=v[i:i+60000].T.astype(np.float64);G.append(np.stack([f(q+o[:,None]*e)-f(q-o[:,None]*e) for o in np.eye(3)],1))
    N=np.concatenate(G);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9);c=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (c*N[t[:,0]]).sum()<0:t=t[:,::-1]
    return v,N,t
if __name__=='__main__':
    w=sys.argv[1]
    if w=='body':m=mesh(body,(-.44,-.02,-.27),(.44,1.66,.24),.0036,52000)
    if w=='plates':m=mesh(lambda p:np.minimum(plates(p),np.minimum(*boss(p))),(-.40,1.28,-.24),(.40,1.68,.26),.0030,15000)
    if w=='tabard':m=mesh(tabard,(-.14,.24,-.26),(.14,1.08,-.08),.0030,7000)
    if w=='grin':m=mesh(lambda p:skin(p,1.),(-.13,1.48,-.16),(.13,1.90,.13),.0014,30000,e=.0011)
    if w=='morph':
        # where every point of the shut face goes when he grins
        q=np.load('/tmp/ref/lo_head.npz');P=q['v'].T.astype(np.float64);f=lambda p:skin(np.stack([np.abs(p[0]),p[1],p[2]]),1.)
        for _ in range(10):
            d=f(P);G=np.stack([f(P+o[:,None]*.001)-f(P-o[:,None]*.001) for o in np.eye(3)]);G/=np.maximum(np.linalg.norm(G,axis=0),1e-9);P-=G*d*.85
        m=(P.T.astype(np.float32),G.T,q['t'])
    if w=='head':m=mesh(skin,(-.13,1.48,-.16),(.13,1.90,.13),.0014,30000,e=.0011)
    if w=='hair':m=mesh(hair,(-.13,1.52,-.16),(.13,1.90,.17),.0018,11000,e=.0014)
    if w=='locks':a=locks();m=a[:3];np.save('/tmp/ref/lo_lu.npy',a[3])
    print(w,len(m[0]),len(m[2]));np.savez(f'/tmp/ref/lo_{w}.npz',v=m[0],n=m[1],t=m[2])
