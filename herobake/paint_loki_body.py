# Loki's clothes and armour, painted the same way as his face (see paint_loki.py). Each part gives a colour picture and one for the shader: red how much metal, green how rough, blue what glows.
import numpy as np,cv2
import sculpt_loki as m
from paint_loki import Bake,C,sm,mix,noise,ink,area,INK
from sculpt_loki import px,poly,ga,line,k
from sculpt_thor import O
A=lambda *a:np.array(a,float)
def out(n,c,me,ro,gl=None):
    cv2.imwrite(f'/tmp/ref/lo_{n}.png',np.clip(c[...,::-1],0,255).astype(np.uint8));g=np.zeros_like(me) if gl is None else gl;cv2.imwrite(f'/tmp/ref/lo_{n}_m.png',np.clip(np.stack([g,ro,me],-1)*255,0,255).astype(np.uint8));print(n,c.shape)
def edges(b,c,col=C(128,140,150),a=.5):
    """worn, light edges where the shape turns outwards; ink where it folds inwards"""
    c=mix(c,INK*.45,sm(-.10,-.55,b.cu)*.85);c=mix(c,INK*.4,sm(1.0,2.3,b.ao)*.72);return mix(c,col,sm(.30,.95,b.cu)*a)
def leather(b,base=C(37,41,47),hi=C(92,104,116),seed=1):
    n1=noise(b.sh,30,10,seed);n2=noise(b.sh,1.4,1.4,seed+1);n3=noise(b.sh,5,3,seed+2);L=b.N[1]*.5-b.N[2]*.35+np.abs(b.N[0])*.25;c=np.empty(b.sh+(3,),np.float32);c[:]=base
    c=mix(c,hi,sm(.30,.85,L+.10*n1+.03*n3)*.55);c=mix(c,C(10,11,14),sm(.25,-.25,L+.08*n1)*.55);return c*(1+.05*n2+.05*n3)[...,None]
def steel(b,seed=4,along='y',s=1.):
    """brushed steel as the sheet inks it: bands of light and dark, fine strokes along them"""
    a=(1,26) if along=='y' else (26,1);f=noise(b.sh,*a,seed);g=noise(b.sh,*(3,40) if along=='y' else (40,3),seed+1);n=b.N;L=n[1]*.62-n[2]*.42+np.abs(n[0])*.42
    c=np.empty(b.sh+(3,),np.float32);c[:]=C(84,99,114);t=L+.10*g+.05*f;c=mix(c,C(190,208,222),sm(.52,.86,t)*.85);c=mix(c,C(30,37,46),sm(.42,.02,t)*.88);c=mix(c,C(232,240,246),sm(.88,1.02,t)*.6);return c*(1+.07*f*s)[...,None]
def cloth(b,fold,seed=7,lo=C(74,13,25),mid=C(146,24,38),hi=C(206,50,62)):
    f=noise(b.sh,2,30,seed);w=noise(b.sh,.8,.8,seed+1);t=fold+.10*f;c=np.empty(b.sh+(3,),np.float32);c[:]=mid;c=mix(c,hi,sm(.25,.95,t)*.75);c=mix(c,lo,sm(.05,-.75,t)*.92);return c*(1+.03*w)[...,None]
# the runes on his chest, read off the sheet: strokes in tenths of a pixel of a cut-out that begins at 128, 205
RW=[((24.5,14.5),(32.8,6.5)),((29,18),(40.3,28.4)),((29,18),(38.5,10)),((36.5,23.2),(43.5,14.4)),((40.3,28.4),(49,18.8)),((77.5,19),(80.5,23)),((80.5,23),(89,12.5)),((89,12.5),(95.5,19.5)),((95.5,19.5),(85,29)),((93.5,7.8),(103,16.8)),((57,42),(66,54)),((66,54),(74.6,47.4)),((67,36.6),(81,53)),((63,47),(70,41))]
RB=[((14.5,15.5),(32.5,34)),((32.5,34),(41,28.4)),((19,19.8),(10.5,29)),((24,25),(15.5,34)),((92,33.5),(112.5,16.5)),((102,25),(108.5,33)),((60,50.5),(46.5,61)),((46.5,61),(53,67.5)),((53,67.5),(61,61.5)),((39.5,61.5),(49.5,71)),((74,60),(52,77.5)),((52,77.5),(59,85.5)),((61,74),(69,82.5)),((82.5,63.3),(75.5,69.7)),((75.5,69.7),(83,76.3)),((82.5,63.3),(89,74)),((89,74),(69,86.5))]
def torso():
    W,H=2304,1152;b=Bake(lambda p:np.minimum.reduce([m.torso(p),m.collar(p),m.straps(p,m.torso(p)),m.belt(p),m.sash(p),m.plate(p),m.buckle(p),m.stud(p),m.star(p),m.neck(p)]),W,H,144,378,lambda y:(0*y,0*y+843.),-np.pi,np.pi,r=(92,8),mirror=True);s,o,y,q=b.s,b.o,b.y,b.q;fr=sm(843,850,q);bk=1-fr
    to,co,st,be,sa,pl,bu,sd,sr,nk=b.which(m.torso,m.collar,lambda p:m.straps(p,m.torso(p)),m.belt,m.sash,m.plate,m.buckle,m.stud,m.star,m.neck);D=np.stack([to,co,st,be,sa,pl,bu,sd,sr,nk]);w=np.argmin(D,0);M=lambda i:cv2.GaussianBlur((w==i).astype(np.float32),(0,0),.9)
    lea=leather(b);c=lea.copy();ro=np.full(b.sh,.52,np.float32);me=np.zeros(b.sh,np.float32);gl=np.zeros(b.sh,np.float32);nb=noise(b.sh,14,14,9)
    # collar bone cloth and the yoke under the throat: ribs of lighter leather that fall to the star
    yk=area(o,y,[(0,176),(30,183),(33,200),(20,214),(0,232)],1.)*fr*M(0);c=mix(c,C(78,88,98),yk*.55)
    for i in range(5):c=mix(c,INK*.5,ink(o,y,[(33-2*i,186+7*i),(18,198+7*i),(2,212+6.5*i)],(.2,.6,.2))*fr*.8*M(0)*(1 if i<4 else .5));c=mix(c,C(120,132,142),ink(o,y,[(33-2*i,187.2+7*i),(18,199.3+7*i),(2,213.2+6.5*i)],(.1,.28,.1))*fr*.55*M(0))
    # seams, slashes and slits beside the runes
    F=lambda P,a,wd=(.15,.42,.1),col=C(122,132,140):mix(c,col,ink(o,y,P,wd)*a*fr*M(0))
    for P in([(62,218),(66,238),(67,262)],[(56,212),(60,226),(63,246)]):c=F([(u-.9,v) for u,v in P],.9,(.3,.6,.2),INK*.4);c=F(P,.45)
    for P in([(44,264),(57,251)],[(51,274),(60,262)],[(55,279),(59,274)],[(37,297),(41.5,284)],[(29,297),(33,288)]):c=F(P,.62,(.2,.55,.2));c=F([(u+1.1,v+.8) for u,v in P],.8,(.2,.5,.2),INK*.4)
    c=mix(c,C(70,80,90),area(o,y,[(8,262),(26,268),(24,286),(5,290)],3)*fr*.35*M(0))
    # runes, each with a dark bed cut into the leather and a lit edge
    X,Y=(s+63)*10/10.,(y-211.);bed=np.zeros(b.sh,np.float32)
    for G,col,al in((RB,C(142,170,186),.92),(RW,C(240,246,248),.98)):
        r=np.zeros(b.sh,np.float32);e=np.zeros(b.sh,np.float32)
        for p,p2 in G:r=np.maximum(r,ink(X,Y,[p,p2],(1.22,1.22),.16));e=np.maximum(e,ink(X,Y,[p,p2],(1.95,1.95),.3))
        r*=fr*(M(0)+M(2)*0);e*=fr*M(0);c=mix(c,C(6,8,11),e*.9);wear=1-.22*sm(.4,1.6,noise(b.sh,3,3,21));c=mix(c,col*1.,r*al*wear);c=mix(c,C(84,110,126),r*sm(.2,1.4,nb)*.30);gl=np.maximum(gl,r*(.9 if al>.95 else .6));ro=ro-(ro-.35)*r
    # back: seams of the blades
    c=mix(c,C(98,112,126),area(o,y,[(8,182),(25,188),(36,199),(39,212),(30,226),(14,220),(6,206)],5)*bk*.40*M(0));c=mix(c,INK*.35,ink(o,y,[(0,166),(0,298)],(.5,.7,.5))*bk*.9*M(0))
    for P in([(8,232),(22,246),(27,268),(24,298)],[(20,236),(38,246),(44,266),(43,298)],[(56,250),(46,262)],[(58,264),(48,276)],[(30,232),(44,238),(60,234)]):c=mix(c,INK*.4,ink(o+.9,y,P,(.3,.7,.3))*bk*.9*M(0));c=mix(c,C(126,138,148),ink(o,y,P,(.12,.36,.12))*bk*.6*M(0))
    c=edges(b,c,a=.35)
    # collar, straps
    l2=leather(b,C(33,35,40),C(98,108,118),31);c=mix(c,edges(b,l2,C(136,146,154),.6),M(1))
    sx,sl=[m.seg(o,y,*l) for l in m.STR];q_=np.minimum(sx,sl);ls=leather(b,C(41,46,52),C(104,117,128),41);ls=mix(ls,C(150,162,170),sm(.35,.12,np.abs(q_-4.3))*.55);ls=mix(ls,INK*.4,sm(.55,.25,np.abs(q_-5.1))*.8);ls=mix(ls,C(116,130,140),sm(1.6,.2,q_)*.30);c=mix(c,edges(b,ls,a=.4),M(2))
    # belt with its rivets
    lb=leather(b,C(40,43,48),C(112,122,132),51);lb=mix(lb,INK*.4,sm(.5,.2,np.abs(np.abs(y-304.5)-4.9))*.8);lb=mix(lb,C(140,152,160),sm(.3,.1,np.abs(np.abs(y-304.5)-4.2))*.45);c=mix(c,edges(b,lb,C(150,160,168),.6),M(3));c=mix(c,C(206,216,222),M(7));me=np.maximum(me,M(7)*.8)
    # sash: wound cloth, folds that run to the buckle
    an=np.arctan2(b.P[0],-(b.P[2]-(848-845)*k));ph=np.arctan2(y-328+3*np.sin(an*2.3),np.where(q>845,o+16,o*.55+30));fo=np.sin(ph*np.where(q>845,17,15)+1.1*np.sin(np.abs(an)*4));f2=np.sin(ph*43+3*np.sin(an*3)+nb*.4)
    cl=cloth(b,.75*fo+.25*b.N[1]+.10*f2);cl=mix(cl,C(38,6,13),sm(.80,1.,np.abs(np.sin(ph*26+2*np.sin(an*2.2)+nb*.3)))*.6);c=mix(c,edges(b,cl,C(224,84,92),.25),M(4));ro=ro+(.82-ro)*M(4)
    # the plate below, polished leather with a light in the middle
    lp=leather(b,C(38,45,53),C(128,146,160),61);lp=mix(lp,C(196,212,222),ga(np.hypot(o*.8,(y-357)*.5),5)*fr*.75);lp=mix(lp,INK*.4,sm(.6,.2,np.abs(poly(o,y,[(0,300),(64,300),(64,350),(48,352),(30,358),(12,366),(0,368.5)])))*fr*.7);c=mix(c,edges(b,lp,C(168,182,192),.7),M(5));ro=ro+(.36-ro)*M(5);me=np.maximum(me,.35*M(5))
    # buckle: a dark, polished disc in a steel ring
    r=np.hypot(s,y-328.5);d=np.empty(b.sh+(3,),np.float32);d[:]=C(36,42,50);d=mix(d,C(150,166,178),sm(3,9,r)*sm(.0,-6,y-328.5)*.8);d=mix(d,C(8,9,12),sm(10,3,np.hypot(s-1,y-331))*.9);d=mix(d,C(240,246,248),ga(np.hypot(s+4,(y-321.5)*1.5),2.0));d=mix(d,C(158,172,182),sm(12.4,13.1,r));d=mix(d,INK*.4,sm(.5,.15,np.abs(r-12.3)));c=mix(c,edges(b,d,C(222,230,236),.6),M(6));me=np.maximum(me,M(6)*.85);ro=ro+(.26-ro)*M(6)
    # the star at his throat
    r=np.hypot(s,(y-206.5));an2=np.arctan2(y-206.5,s);h=sm(11,2,r)*fr;c=mix(c,C(70,130,170),h*.55*(M(0)+M(8)));c=mix(c,C(170,214,236),sm(.55,1.,np.cos(an2*9))*sm(10,4,r)*fr*.6*M(0));c=mix(c,C(240,250,255),np.maximum(M(8),sm(4.4,3.2,r)*fr));gl=np.maximum(gl,np.maximum(M(8),h*.35*M(0)))
    # the throat in the opening of the collar
    c=mix(c,C(176,116,100),M(9));c=mix(c,C(84,44,40),M(9)*sm(.6,2.,b.ao)*.8);ro=ro+(.5-ro)*M(9)
    op=area(o,y,[(0,140),(21,140),(20,152),(16,161),(9,172),(3,181),(0,184)],.5)*fr*np.maximum(M(0),M(9));sk=np.empty_like(c);sk[:]=C(196,132,112);sk=mix(sk,C(96,54,50),sm(172,152,y)*.75);sk=mix(sk,C(226,168,144),ga((o-9-(166-y)*.25),2.2)*sm(152,164,y)*.6);sk=mix(sk,C(70,34,32),ink(o,y,[(13,150),(9.5,164),(2.5,178)],(.3,.9,.3),.4)*.8);sk=mix(sk,C(40,20,20),sm(-2.2,.0,poly(o,y,[(0,130),(21,130),(20,152),(16,161),(9,172),(3,181),(0,184)]))*.8);c=mix(c,sk,op);ro=ro+(.5-ro)*op;out('torso',c,me,ro,gl)
def arm():
    W,H=1024,736;ax=lambda y:(np.interp(y,[150,205,245,278,306],[80,86,95,105,112.5]),np.interp(y,[150,205,245,278,306],[822,820,817,818,820]));b=Bake(lambda p:np.minimum(*m.arm(p)[:2]),W,H,152,306,ax,-np.pi,np.pi,r=(48,2))
    u,sl=b.which(lambda p:m.arm(p)[0],lambda p:m.arm(p)[1]);w=cv2.GaussianBlur((sl<u).astype(np.float32),(0,0),.9);x,y,q=b.x,b.y,b.q;nz=noise(b.sh,1.2,1.2,3);c=np.empty(b.sh+(3,),np.float32);c[:]=C(218,166,142);L=b.N[1]*.45-b.N[2]*.4+np.abs(b.N[0])*.42
    c=mix(c,C(150,98,88),sm(.40,.0,L)*.55);c=mix(c,C(246,204,180),sm(.5,.62,L)*.35);c=mix(c,C(98,52,46),sm(.7,2.,b.ao)*.55);c=c*(1+.02*nz)[...,None];T=C(98,50,42)
    I=lambda u_,P,a,wd=(.1,.42,.1),col=T:mix(c,col,ink(u_,y,P,wd,.25)*a)
    fr=sm(815,830,q);bk=1-fr;outer=sm(82,76,x)
    for P in([(99,262),(93,276),(94,288)],[(86,263),(83,280),(86,296)],[(76,284),(82,294),(82,304)]):c=I(x,P,.75*1.)if 0 else mix(c,T,ink(x,y,P,(.1,.45,.1),.25)*fr*.75)
    for P in([(88,260),(84,276),(78,286)],[(72,262),(66,280),(64,296)],[(84,284),(78,296),(80,306)]):c=mix(c,T,ink(x,y,P,(.1,.45,.1),.25)*bk*.7)
    for P in([(836,262),(842,276),(838,290)],[(818,262),(822,278),(833,294)],[(800,264),(802,284),(812,300)]):c=mix(c,T,ink(q,y,P,(.1,.5,.1),.25)*outer*.72)
    hat=sm(.3,.8,np.sin((x+q)*1.5+y*2.2))*sm(.25,-.05,L);c=mix(c,T,hat*.28)
    l=leather(b,C(29,31,35),C(82,92,102),71);fo=np.sin(y*.62+x*.10+1.5*np.sin(q*.07));l=mix(l,C(100,110,120),sm(.75,1.,fo)*.45);l=mix(l,C(6,7,9),sm(-.4,-1.,fo)*.6);c=mix(c,edges(b,l,C(130,140,148),.45),w);out('arm',c,0*w,.50+.22*w)
def brace():
    W,H=1024,640;ax=lambda y:(np.interp(y,[290,340,400],[114,118.5,124]),np.interp(y,[290,340,400],[822,830,846]));b=Bake(lambda p:m.arm(p)[2],W,H,290,402,ax,-np.pi,np.pi,r=(46,2));x,y,q=b.x,b.y,b.q;o=179-x;a=179-x
    out_=sm(.15,.45,b.N[0]);pl=np.maximum(poly(q,y,[(806,298),(842,296),(852,316),(862,352),(868,374),(846,380),(826,374),(806,330)]),x-(62-(y-300)*.10));w=sm(.4,-.4,pl);l=leather(b,C(34,38,43),C(92,104,114),81)
    for i in range(6):l=mix(l,INK*.4,sm(.7,.25,np.abs(y-312-i*12-(q-835)*-.35))*.85);l=mix(l,C(126,138,146),sm(.45,.15,np.abs(y-313.2-i*12-(q-835)*-.35))*.45)
    s=steel(b,5);s=mix(s,INK*.5,ink(q,y,[(812,312),(828,330),(838,372)],(.3,.6,.3))*.8)
    for P in([(824,308),(838,328),(850,360)],[(829,306),(843,326),(855,358)],[(818,330),(828,350),(832,372)]):s=mix(s,INK*.5,ink(q,y,P,(.15,.42,.15))*.75);s=mix(s,C(222,232,238),ink(q+1.,y,P,(.1,.3,.1))*.55)
    for yy in(303,309):s=mix(s,INK*.5,sm(.6,.2,np.abs(y-yy+(q-822)*.06))*.7)
    c=mix(l,s,w);bd=sm(371,373,y+(q-846)*.10);b2=leather(b,C(48,54,61),C(136,150,160),91);c=mix(c,b2,bd);c=edges(b,c,C(206,218,226),.6);out('brace',c,.85*w*(1-bd)+.25*bd,.30+.24*(1-w))
def leg():
    W,H=1024,1472;ax=lambda y:(np.interp(y,[366,450,540,600,700],[42,48,53,57,60]),np.interp(y,[366,450,540,600,700],[842,841,840,827,828]));f=lambda p:np.minimum.reduce([m.legt(p),m.knee(p),m.greave(p,m.legt(p)),np.where(px(p)[1]>560,m.boot(p),9.)]);b=Bake(f,W,H,366,690,ax,-np.pi,np.pi,r=(56,2));x,y,q=b.x,b.y,b.q
    l_,kn,gr,bo=b.which(m.legt,m.knee,lambda p:m.greave(p,m.legt(p)),m.boot);D=np.stack([l_,kn,gr,np.where(y>562,bo,9)]);w=np.argmin(D,0);M=lambda i:cv2.GaussianBlur((w==i).astype(np.float32),(0,0),.9);fr=sm(844,852,q)
    c=leather(b,C(32,36,41),C(96,112,126),101);c=mix(c,C(150,172,186),ga(x-128,4.2)*sm(405,425,y)*sm(510,490,y)*fr*.55)                       # the light down the middle of the thigh
    for i,yy in enumerate((425,443,461,479,497)):
        yy=yy+.0*q;t=y-(yy+4*((x-131)/28)**2);c=mix(c,INK*.3,sm(.95,.35,np.abs(t))*fr*.92*M(0));c=mix(c,C(134,150,162),sm(.55,.15,np.abs(t-1.6))*fr*.6*M(0));c=mix(c,C(8,9,12),sm(0,-7,t)*sm(-12,-6,t)*fr*.35*M(0))
    fo=np.sin(y*.55+x*.09+np.sin(q*.08)*1.5);z=sm(500,512,y)*sm(568,560,y)*(1-fr*.7);c=mix(c,C(106,116,126),sm(.7,1,fo)*z*.5);c=mix(c,C(5,6,8),sm(-.3,-1,fo)*z*.7);c=edges(b,c,a=.35)
    s=steel(b,6,s=.6);g=ga(np.hypot((x-121)*.9,(y-524)*.8),8);kc=mix(s*.62,C(12,15,19),sm(535,553,y)*.85);kc=mix(kc,C(206,222,232),g*.85);c=mix(c,edges(b,kc,C(206,218,226),.8),M(1))
    s=steel(b,8);
    for P in([(106,600),(112,630),(116,664)],[(141,596),(137,630),(131,664)],[(98,604),(101,634),(107,660)],[(148,602),(145,632),(140,658)]):s=mix(s,INK*.5,ink(x,y,P,(.15,.5,.15))*.75);s=mix(s,C(226,234,240),ink(x+1.,y,P,(.1,.3,.1))*.5)
    s=mix(s,C(220,232,240),ga(x-122.5,3.0)*sm(590,606,y)*sm(664,645,y)*.55);tp=area(x,y,[(90,560),(104,564),(123,573),(143,564),(156,560),(155,577),(140,583),(123,598),(106,583),(91,577)],.5);s=mix(s,s*.66+C(12,16,20),tp*.7);c=mix(c,edges(b,s,C(214,224,230),.75),M(2))
    k2=leather(b,C(26,29,33),C(90,104,116),111);
    for yy in(583,664):k2=mix(k2,C(74,84,94),sm(6,5,np.abs(y-yy))*.6);k2=mix(k2,INK*.4,sm(.7,.2,np.abs(np.abs(y-yy)-5.6))*.9)
    c=mix(c,edges(b,k2,C(130,142,150),.5),M(3));out('leg',c,.85*np.maximum(M(1),M(2)),.50-.20*np.maximum(M(1),M(2)))
def tasset():
    W,H=1536,832;b=Bake(lambda p:m.tasset(p),W,H,344,482,lambda y:(0*y,0*y+843.),0,np.pi,r=(112,40));x,y,q=b.x,b.y,b.q;an=np.degrees(np.arctan2(b.o,-(b.q-843)*-1.));an=np.degrees(np.arctan2(np.abs(b.P[0]),-(b.P[2]-(848-843)*k)))
    P1=[(36,350),(140,350),(143,378),(128,420),(100,431),(62,420),(40,372)];P2=[(50,372),(136,372),(139,430),(112,466),(96,476),(80,466),(56,434)];o1=poly(an,y,P1);o2=poly(an,y,P2);up=(o1<.6);d=np.where(up,o1,o2);c=leather(b,C(30,34,40),C(88,104,118),121);st=steel(b,9);c=mix(c,st,.30)
    rim=sm(-6.8,-6.2,d);c=mix(c,st*1.05,rim*.92);c=mix(c,INK*.3,sm(.8,.25,np.abs(d+6.6))*.95);c=mix(c,C(212,224,232),sm(.45,.1,np.abs(d+5.4))*.7);c=mix(c,INK*.35,sm(3.5,.2,o1)*(~up)*.8);hat=sm(.4,.9,np.sin(an*1.6+y*1.0+noise(b.sh,14,14,5)*.6));c=mix(c,C(6,8,10),hat*sm(-7,-12,d)*.30)
    c=mix(c,C(150,170,184),ga(np.hypot((an-78)*.55,(y-395)*.35),8)*.40);out('tasset',edges(b,c,C(220,230,236),.6),.35+.5*rim,.44-.14*rim)
P=dict(torso=torso,arm=arm,brace=brace,leg=leg,tasset=tasset)
def run(w):P[w]()
