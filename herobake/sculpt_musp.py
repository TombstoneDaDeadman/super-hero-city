# The fire giants of Muspelheim, after Triune's two sheets: a lean one in scales and a massive one with bare chest. Made to fit the bodies of sculpt_people.py, packed with their light figures.
# python3 sculpt_musp.py [names]   all pieces into /tmp/ppl;   then python3 sculpt_musp.py pack
import numpy as np,sys,os,json,base64,gzip
import sculpt_people as sp
from sculpt_people import *
import sculpt_jotun as sj
f32=np.float32
class Body:pass
# the lean one: the arms of an ordinary man, a narrow waist; the massive one: arms like trunks
L=Body();L.__dict__.update(M.__dict__);L.r=(.052,.054,.043,.047,.029);L.hand=1.04
L.torso=[(1.485,.058,-.043,.072),(1.455,.104,-.060,.084),(1.42,.146,-.082,.092),(1.37,.164,-.108,.100),(1.30,.162,-.122,.098),(1.20,.138,-.108,.080),(1.12,.122,-.098,.070),(1.04,.136,-.098,.082),(.95,.166,-.100,.112),(.88,.176,-.094,.120),(.80,.166,-.082,.100)]
B_=Body();B_.__dict__.update(M.__dict__);B_.r=(.070,.074,.056,.066,.040);B_.hand=1.30
B_.torso=[(1.505,.085,-.050,.095),(1.475,.150,-.078,.116),(1.43,.186,-.104,.126),(1.37,.206,-.134,.130),(1.30,.204,-.142,.122),(1.20,.184,-.132,.104),(1.10,.170,-.126,.094),(1.02,.172,-.122,.102),(.95,.182,-.116,.122),(.88,.186,-.106,.126),(.80,.176,-.092,.106)]
mix=lambda a,b,t:[a[i]*(1-t)+b[i]*t for i in range(3)]
INT=np.interp
def tongue(p,P,r0,w=.010,f=0.):
    """a lock of flame: through points P, thick at the root, flat and pointed at the end"""
    P=[np.array(q,float) for q in P];n=len(P)*3-2;T=np.linspace(0,1,n);k=np.linspace(0,1,len(P));Q=[np.array([PC(k,[q[i] for q in P])(t) for i in range(3)]) for t in T];d=None
    for i in range(n-1):
        a=r0*(1-T[i]**1.6)+.0012;b=r0*(1-T[i+1]**1.6)+.0012;c=cap(p,Q[i],Q[i+1],a,b);d=c if d is None else su(d,c,.006)
    return d-w*(vn(p[0]*70+f,p[1]*26+f,p[2]*70)-.5)*.55
# ---- skin ----
def brow(p,d,k=1.):
    q=X(p);d=su(d,cap(q,(.008,1.6590,-.0900),(.050,1.6700,-.0735),.0082*k,.0070*k),.009);return su(d,ball(q,(.050,1.612,-.064),(.019,.012,.017),.25),.015)
def l_head(p,B):
    d=brow(p,head(p,L),.85);q=X(p);return su(d,ball(q,(0,1.540,-.076),(.019,.012,.013)),.012)
def b_head(p,B):
    d=brow(p,head(p,B_),1.35);q=X(p);d=su(d,cap(p,(0,1.648,-.088),(0,1.608,-.1035),.0095,.0125),.010);d=su(d,ball(q,(.052,1.560,-.030),(.024,.026,.034)),.02);n=loft(p,[(1.62,.062,-.036,.082),(1.54,.084,-.050,.092),(1.49,.115,-.064,.100),(1.44,.150,-.075,.104)],2.05);return su(d,n,.02)
def l_arms(p,B):
    q=X(p);d=arm(q,L);a=mix(L.sh,L.el,.55);d=su(d,ball(q,(a[0],a[1],a[2]-.026),(.032,.074,.030),ARM),.012);d=su(d,ball(q,(a[0]+.004,a[1]+.02,a[2]+.026),(.034,.080,.028),ARM),.012);a=mix(L.sh,L.el,.10);d=su(d,ball(q,(a[0]+.008,a[1],a[2]),(.056,.074,.060),ARM),.018);return np.maximum(su(d,hand(q,L),.012),.05-along(q,L)[0])
def b_arms(p,B):
    q=X(p);d=arm(q,B_);a=mix(B_.sh,B_.el,.10);d=su(d,ball(q,(a[0]+.014,a[1]+.006,a[2]),(.084,.105,.088),ARM),.02);a=mix(B_.sh,B_.el,.55);d=su(d,ball(q,(a[0]-.002,a[1],a[2]-.034),(.050,.088,.046),ARM),.010);d=su(d,ball(q,(a[0]+.012,a[1]+.02,a[2]+.038),(.054,.098,.042),ARM),.010);a=mix(B_.el,B_.wr,.24);d=su(d,ball(q,(a[0]+.016,a[1],a[2]-.010),(.052,.088,.058),ARM),.014);return np.maximum(su(d,hand(q,B_),.014),-.01-along(q,B_)[0])
def b_torso(p,B):
    q=X(p);y=p[1];d=loft(p,B_.torso,2.35);d=su(d,ball(q,(.088,1.345,-.108),(.100,.070,.052)),.016);d=su(d,ball(q,(.150,1.250,.040),(.060,.130,.080)),.03)
    for i,(h,w) in enumerate(((1.232,.040),(1.170,.040),(1.108,.038))):d=su(d,ball(q,(.040,h,-.118),(.034,.030,.026)),.010)
    d=ss(d,cap(p,(0,1.40,-.170),(0,1.08,-.150),.010,.008),.014);d=su(d,ball(q,(.080,1.40,.085),(.085,.090,.052)),.022);d=ss(d,cap(p,(0,1.46,.150),(0,1.08,.130),.014,.010),.018);d=su(d,ball(q,(.105,1.478,.010),(.085,.040,.062),-.35),.03);return np.maximum(d,1.0-y)
def l_legs(p,B):q=X(p);d=legs(q,L,.004);d=su(d,ball(q,(.092,.71,-.058),(.050,.120,.036)),.02);return np.maximum(np.maximum(d,.44-p[1]),p[1]-.95)
def b_legs(p,B):q=X(p);d=legs(q,B_,.022);d=su(d,ball(q,(.096,.70,-.070),(.062,.130,.044)),.02);return np.maximum(np.maximum(d,.42-p[1]),p[1]-.95)
# ---- what the lean one wears ----
def l_mail(p,B):
    q=X(p);d=torso(q,L,.018);y=p[1];d=np.maximum(np.maximum(d,1.02-y),y-1.475);d=ss(d,ball(q,(.196,1.395,.0),(.040,.080,.080)),.006)
    # scales, each row lies over the one below
    a=np.arctan2(p[0],-p[2]);r=y/.036;i=np.floor(r);f=r-i;u=(a*5.6+.5*(i%2))%1-.5;return d-.0060*np.clip(1-f-1.6*u*u,0,1)
def l_edge(p,B):
    """bronze: the strip down the middle, the arc over the chest, the hem"""
    q=X(p);y=p[1];s=torso(q,L,.0265);d=np.maximum(s,q[0]-INT(y,[1.05,1.30,1.40,1.47],[.010,.013,.020,.030]).astype(f32));d=np.maximum(d,p[2]);v=np.maximum(s,np.abs(y-1.415+.42*np.maximum(0,.125-q[0])-0*q[0])-.0085);v=np.maximum(np.maximum(v,p[2]+.02),q[0]-.150);d=np.minimum(d,v);h=np.maximum(torso(q,L,.030),np.abs(y-1.035)-.010);d=np.minimum(d,h);return np.maximum(np.maximum(d,1.02-y),y-1.475)
def l_collar(p,B):d=loft(p,[(1.44,.098,-.074,.092),(1.48,.074,-.060,.084),(1.53,.068,-.058,.082),(1.56,.070,-.062,.084)],2.1);d=np.maximum(d,-loft(p,[(1.40,.080,-.060,.075),(1.48,.062,-.048,.072),(1.60,.058,-.048,.072)],2.1));return np.maximum(np.maximum(d,p[1]-1.545-.12*np.maximum(0,p[2])),1.445-p[1])
def l_ctrim(p,B):d=loft(p,[(1.44,.102,-.078,.096),(1.48,.078,-.064,.088),(1.53,.072,-.062,.086),(1.56,.074,-.066,.088)],2.1);d=np.maximum(d,-loft(p,[(1.40,.080,-.060,.075),(1.48,.064,-.050,.074),(1.60,.060,-.050,.074)],2.1));t=np.abs(p[1]-1.540-.12*np.maximum(0,p[2]))-.007;v=np.maximum(np.abs(p[0])-.011,p[2]);return np.maximum(np.maximum(d,np.minimum(t,v)),1.45-p[1])
def shell(q,c,r,th,cut,rz=0.,o=0.):return np.maximum(np.maximum(ball(q,c,tuple(v+o for v in r),rz),-ball(q,c,tuple(v-th for v in r),rz)),cut)
def plates(p,W,rim):
    """shoulder plates that lap over each other. W: (centre, radii, turn, tilt of the edge, height of the edge)"""
    q=X(p);d=1e3
    for c,r,rz,k,h,inn in W:
        cut=h+.05*np.abs(p[2])/.1*k-(q[1]+.55*(q[0]-c[0]));i2=inn-q[0]
        if rim:e=np.maximum(shell(q,c,r,.014,np.maximum(cut,i2),rz,.0055),-np.maximum(cut,i2)-.017)
        else:e=shell(q,c,r,.012,np.maximum(cut,i2),rz)
        d=np.minimum(d,e)
    return d
LW=(((.202,1.440,.0),(.082,.066,.088),-.42,.25,1.432,.135),((.224,1.405,.0),(.070,.056,.078),-.42,.25,1.392,.16))
BW=(((.232,1.462,.0),(.142,.108,.142),-.36,.55,1.462,.128),((.276,1.400,.0),(.118,.092,.128),-.36,.55,1.390,.18))
def bracer(p,B,o,t0,t1,th,rim):
    q=X(p);t,l=along(q,B);d=arm(q,B,o);v=.055*np.maximum(0,-p[2]/.05) if 0 else 0.;u=(q[0]-B.el[0])*ca+(q[1]-B.el[1])*sa;top=t0+.55*np.abs(p[2]+.005)-.012
    if rim:
        e=arm(q,B,o+.0065);a=np.minimum(np.abs(t-top-.010)-.0085,np.abs(t-t1+.009)-.0085);a=np.minimum(a,np.abs(t-top-.052)-.006);return np.maximum(np.maximum(np.maximum(e,a),top-t),t-t1)
    return np.maximum(np.maximum(d,top-t),t-t1)
def panels(p,B,rows,rim):
    """panels with points, bronze along their edges: (how many, turn, top, foot, how far out, how pointed)"""
    th=np.arctan2(p[0],-p[2]);y=p[1];d=1e3
    for n,s,top,bot,o,k,R_ in rows:
        u=np.abs(((th/np.pi*n/2)+100.5+s)%1-.5);W=.485-(.030 if not rim else 0);g=.55/n*2*np.pi*.2;a=loft(p,R_,2.2,o+(0 if not rim else -.0085),ends=False);foot=bot+k*u*2+(0 if rim else .013);e=np.maximum(np.maximum(a,-(a+(.010 if not rim else .009))),np.maximum(y-top,foot-y));e=np.maximum(e,(u-W)*g);d=np.minimum(d,e)
    return d
LR=[(1.05,.150,-.118,.100),(.95,.190,-.134,.136),(.66,.236,-.172,.182)];BR=[(1.05,.192,-.142,.118),(.95,.214,-.156,.150),(.60,.262,-.196,.200)]
LP=((8,0.,1.03,.74,.012,.055,LR),(8,.5,1.03,.66,-.004,.050,LR));LT=((8,0.,1.055,.905,.022,.045,LR),)
BP=((8,0.,1.03,.60,.016,.085,BR),(8,.5,1.03,.69,-.002,.060,BR))
def bbelt(p,B,o,y,h):return np.maximum(loft(p,B.torso,2.35,o),np.abs(p[1]-y)-h)
def frame_(p,y,z,w,h,t,dz=.010,hexa=0.):
    x=np.abs(p[0]);v=np.abs(p[1]-y);a=np.maximum(np.maximum(x-w,v-h),(x+v-(w+h)*.80) if not hexa else (x+v*hexa-w));e=np.abs(a+t)-t;return np.maximum(e,np.abs(p[2]-z)-dz)
def l_buckle(p,B):z=float(loft(np.array([[0.],[1.04],[-.5]],f32),L.torso,2.35)[0]);z=-.128;d=frame_(p,1.04,z,.062,.034,.0065,.010,.75);x=np.abs(p[0]);v=np.abs(p[1]-1.04);k=np.maximum(np.abs(x*.6+v*1.0-.018)-.004,np.abs(p[2]-z)-.009);return np.minimum(d,np.maximum(k,x-.05))
def b_buckle(p,B):
    d=frame_(p,1.06,-.170,.074,.056,.0100,.013);s=frame_(p*np.array([1,1,1],f32).reshape(3,1,1,1) if 0 else p,1.06,-.172,.020,.012,.006,.012);d=np.minimum(d,s);q=p.copy();a=.70;c,s_=np.cos(a),np.sin(a);u=p[0]*c+(p[1]-1.345)*s_;v=-p[0]*s_+(p[1]-1.345)*c;q[0]=u;q[1]=v+1.345;e=frame_(q,1.345,-.182,.046,.046,.0090,.012);return np.minimum(d,e)
def b_strap(p,B):
    """over his left shoulder and across the chest"""
    a=loft(p,B_.torso,2.35,.022);a=su(a,ball(X(p),(.088,1.345,-.108),(.112,.082,.064)),.016);k=.70;v=-(p[0])*np.sin(k)*-1*-1+(p[1]-1.345)*np.cos(k);b=np.where(p[2]<0,(p[1]-1.345)*.76-(-p[0])*.64,(p[1]-1.345)*.76-(-p[0])*.64);return np.maximum(np.maximum(a,np.abs(b)-.030),np.maximum(1.05-p[1],p[1]-1.50))
def studs(p,B,y,n,r,o):
    th=np.arctan2(p[0],-p[2]);u=((th/np.pi*n/2)+100.5)%1-.5;a=loft(p,B.torso,2.35,o);return np.sqrt((u*2*np.pi/n*.19)**2+(p[1]-y)**2+np.maximum(a,0)**2)-r
def greave(p,B,o,y1,rim,big):
    q=X(p);y=p[1];d=legs(q,B,o);c=np.maximum(0,.10-np.abs(q[0]-.098));top=y1+.55*np.maximum(0,.060-np.abs(q[0]-.098))*(1 if not big else .9)*(p[2]<.02)
    if rim:
        e=legs(q,B,o+.0070);a=np.abs(top-y-.010)-.0095;lo=.33 if big else .36;f=lo-.9*np.maximum(0,.055-np.abs(q[0]-.098))*(p[2]<.02);a=np.minimum(a,np.abs(y-f)-.0085);f2=.185+.5*np.maximum(0,.05-np.abs(q[0]-.098))*(p[2]<.02);a=np.minimum(a,np.abs(y-f2)-.0085)
        if not big:a=np.minimum(a,np.maximum(np.abs(q[0]-.098)-.008,np.maximum(y-.34,.20-y)+(p[2]>0)))
        return np.maximum(np.maximum(e,a),.10-y)
    k=ball(q,(.098,y1-.045,-.075),(.058 if big else .046,.072 if big else .058,.032));d=su(d,k,.012);return np.maximum(np.maximum(d,y-top),.10-y)
def boot(p,B,o,rim):
    q=X(p);d=shoe(p,B,'boot')-o;y=p[1]
    if rim:return np.maximum(np.maximum(shoe(p,B,'boot')-o-.010,np.abs(y-.020)-.018),.001-y)
    for a in(.055,.085,.115):d=np.minimum(d,np.maximum(shoe(p,B,'boot')-o-.005,np.abs(y-a)-.012))
    return np.maximum(np.maximum(d,.001-y),y-.20)
# ---- hair of fire ----
def fcrown(p,B,side):
    """swept up and back from the brow, shaved at the sides"""
    t=S(1.66,1.76,p[1]);d=skull(X(p),M)-.007-.018*t;d=su(d,ball(p,(0,1.722,-.072),(.058,.026,.030)),.012);d=np.maximum(d,X(p)[0]-INT(p[2],[-.09,-.03,.06,.12],[.050,.060,.062,.052]).astype(f32) if side else .5*above(X(p)));return np.maximum(d,1.640-p[1])-.006*(vn(p[0]*70,p[1]*30,p[2]*22)-.5)
def l_hair(p,B):
    d=np.maximum(fcrown(p,B,1),1.668-.35*np.maximum(0,p[2])-p[1])
    for x,h in((-.035,1.800),(-.012,1.822),(.014,1.815),(.038,1.795)):d=su(d,tongue(p,[(x,1.745,-.070),(x*1.3,h,-.045),(x*1.2,h+.005,.030),(x*.6,1.765,.095)],.022,f=x*90),.010)
    d=su(d,ball(p,(0,1.735,.105),(.030,.030,.030)),.012)
    # the tail streams to one side and down the back
    for i,(a,b,c,r) in enumerate((((-.04,1.76,.18),(-.14,1.72,.23),(-.27,1.64,.23),.040),((-.05,1.72,.20),(-.15,1.63,.25),(-.27,1.50,.22),.044),((-.03,1.70,.20),(-.11,1.54,.25),(-.20,1.34,.22),.046),((0.,1.68,.19),(-.05,1.48,.225),(-.11,1.22,.200),.046),((.02,1.67,.18),(.020,1.46,.205),(-.03,1.15,.190),.042),((-.05,1.78,.16),(-.16,1.79,.19),(-.25,1.76,.18),.030),((.02,1.66,.17),(.065,1.50,.19),(.05,1.32,.180),.030))):d=su(d,tongue(p,[(0,1.735,.110),a,b,c],r,.016,f=i*7.),.024)
    return d
def l_ring(p,B):
    c=np.array([0,1.733,.128]);n=np.array([-.25,-.10,.96]);n/=np.linalg.norm(n);q=np.stack([p[i]-c[i] for i in range(3)]);h=sum(q[i]*n[i] for i in range(3));r=np.sqrt(np.maximum((q**2).sum(0)-h*h,0));return np.maximum(r-.041,np.abs(h)-.017)
def b_mane(p,B):
    q=X(p);d=fcrown(p,B,0)
    for i,(x,h) in enumerate(((-.05,1.80),(-.02,1.835),(.018,1.83),(.052,1.80))):d=su(d,tongue(p,[(x,1.735,-.078),(x*1.3,h,-.060),(x*1.5,h+.012,.030),(x*1.4,1.80,.11)],.027,f=x*80),.012)
    d=su(d,loft(p,[(1.72,.088,.02,.150),(1.60,.115,.035,.200),(1.46,.125,.085,.215),(1.34,.090,.120,.210),(1.26,.045,.150,.205)],2.)-.010*(vn(p[0]*60,p[1]*20,p[2]*60)-.5),.03)
    T_=(((.07,1.70,.06),(.125,1.60,.12),(.125,1.42,.17),(.165,1.22,.185),.046),((-.07,1.70,.06),(-.13,1.60,.12),(-.14,1.42,.17),(-.13,1.20,.19),.046),((.03,1.73,.10),(.05,1.58,.17),(.04,1.38,.205),(.075,1.12,.20),.050),((-.03,1.73,.10),(-.05,1.58,.17),(-.06,1.38,.205),(-.035,1.08,.205),.050),((0,1.74,.10),(0,1.56,.17),(-.01,1.36,.205),(.02,1.16,.21),.050),
        ((.07,1.71,.03),(.13,1.71,.08),(.18,1.66,.13),(.235,1.67,.17),.036),((-.07,1.71,.03),(-.135,1.72,.08),(-.19,1.67,.13),(-.25,1.69,.17),.036),((.05,1.77,.04),(.10,1.82,.09),(.15,1.82,.15),(.19,1.87,.20),.034),((-.05,1.77,.04),(-.11,1.82,.09),(-.16,1.83,.15),(-.21,1.88,.20),.034),((.08,1.66,.04),(.14,1.57,.08),(.18,1.48,.12),(.23,1.43,.14),.034),((-.08,1.66,.04),(-.145,1.57,.08),(-.19,1.48,.12),(-.25,1.44,.14),.034),((.01,1.80,.02),(.03,1.87,.08),(.05,1.89,.15),(.07,1.95,.21),.034),((-.03,1.80,.03),(-.05,1.86,.10),(-.08,1.88,.17),(-.10,1.93,.23),.032),((.02,1.78,.10),(.04,1.80,.17),(.05,1.76,.24),(.08,1.76,.29),.034),((-.05,1.75,.10),(-.09,1.74,.17),(-.11,1.68,.24),(-.15,1.67,.29),.034))
    for i,(a,b,c,e,r) in enumerate(T_):d=su(d,tongue(p,[a,b,c,e],r,.018,f=i*5.),.022)
    s=cap(q,(.076,1.690,-.030),(.082,1.600,-.004),.014,.006);return su(d,s,.012)
def b_beard(p,B):
    d=beard(p,M,1);d=su(d,loft(p,[(1.560,.054,-.102,-.030),(1.50,.062,-.118,-.040),(1.44,.054,-.132,-.052),(1.40,.040,-.136,-.066)],2.)-.005*(vn(p[0]*120+16*p[1],p[1]*18,p[2]*90)-.5)*2,.016);q=X(p)
    for a,b,c,r in(((.0,1.46,-.105),(.0,1.40,-.128),(.004,1.325,-.142),.020),((.024,1.47,-.100),(.034,1.41,-.120),(.036,1.345,-.132),.017),((.044,1.50,-.085),(.056,1.45,-.100),(.062,1.395,-.108),.014)):d=su(d,tongue(q,[a,b,c],r,.006,f=r*900),.008)
    return su(d,su(cap(q,(.006,1.590,-.104),(.032,1.562,-.100),.0105,.009),cap(q,(.032,1.562,-.100),(.046,1.480,-.112),.009,.003),.004),.006)
def b_tips(p,B):
    """the points of the beard, that glow"""
    q=X(p);d=1e3
    for a,b,r in(((.002,1.372,-.136),(.004,1.312,-.146),.0145),((.035,1.392,-.125),(.036,1.335,-.135),.0125),((.057,1.432,-.103),(.063,1.385,-.110),.0105)):d=np.minimum(d,cap(q,a,b,r,.0015))
    return d
# ---- weapons: what sculpt_jotun.py has, bigger ----
hx,hz=sj.hx,sj.hz
def big(fn,k,y0):return lambda p,B:fn(np.stack([(p[0]-hx)/k+hx,(p[1]-y0)/k+y0,(p[2]-hz)/k+hz]),B)*k
def cleaver(p,B):
    """a broad single-edged sword carried point down behind the forearm: hilt in the hand"""
    y=p[1];z=-(p[2]-hz);w=INT(y,[.10,.24,.80,.90],[.0,.075,.050,.040]).astype(f32);return np.maximum(np.maximum(np.maximum(z-w,-z-.018),np.abs(p[0]-hx)-INT(z,[-.02,.02,.075],[.007,.007,.0012]).astype(f32)),np.maximum(y-.92,.10-y))
def drawn(fn):
    # in the hanging hand, the point forward and down
    a=.62;c,s_=np.cos(a),np.sin(a)
    def f(p,B):
        x=p[0]-GRIP[0]+hx;y=p[1]-GRIP[1];z=p[2]-GRIP[2];return fn(np.stack([x,1.02-(-y*s_-z*c),hz-(-y*c+z*s_)]),B)
    return f
GRIP=(.371,.850,-.060)
def hilt(p,B):return np.minimum(np.minimum(cap(p,(hx,.92,hz),(hx,1.12,hz),.0140,.0140),ball(p,(hx,1.135,hz),(.022,.022,.022))),np.maximum(np.maximum(np.abs(p[0]-hx)-.020,np.abs(p[2]-hz)-.065),np.abs(p[1]-.925)-.013))
A6=(0,0,0)
P={}
sk=110
P['l_head']=(M,[C(l_head,sk,'head',((-.17,1.41,-.15),(.17,1.79,.14)),.0019,3400)])
P['b_head']=(M,[C(b_head,sk,'head',((-.19,1.43,-.15),(.19,1.79,.15)),.0019,3400)])
P['l_arms']=(M,[C(l_arms,sk,'top',((-.50,.62,-.13),(.50,1.50,.13)),.0030,2600)])
P['b_arms']=(M,[C(b_arms,sk,'top',((-.60,.60,-.16),(.60,1.56,.16)),.0034,2800)])
P['b_torso']=(M,[C(b_torso,sk,'torso',((-.27,.99,-.22),(.27,1.56,.20)),.0038,3000)])
P['l_legs']=(M,[C(l_legs,sk,'leg',((-.22,.42,-.18),(.22,.97,.19)),.0042,1300)])
P['b_legs']=(M,[C(b_legs,sk,'leg',((-.25,.40,-.20),(.25,.97,.21)),.0046,1300)])
P['l_mail']=(M,[C(l_mail,111,'torso',((-.23,1.0,-.19),(.23,1.5,.16)),.0030,4200),C(l_edge,112,'torso',((-.23,1.0,-.19),(.23,1.5,.16)),.0030,1100),C(l_collar,113,'torso',((-.12,1.43,-.12),(.12,1.58,.13)),.0030,500),C(l_ctrim,112,'torso',((-.13,1.43,-.12),(.13,1.58,.13)),.0025,500),
 C(lambda p,B:plates(p,LW,0),113,'shoulder',((-.34,1.32,-.12),(.34,1.55,.12)),.0032,900),C(lambda p,B:plates(p,LW,1),112,'shoulder',((-.34,1.32,-.12),(.34,1.55,.12)),.0028,1100),
 C(lambda p,B:bracer(p,L,.011,.285,.505,0,0),113,'top',((-.46,.84,-.10),(.46,1.24,.10)),.0034,900),C(lambda p,B:bracer(p,L,.011,.285,.505,0,1),112,'top',((-.46,.84,-.10),(.46,1.24,.10)),.0028,1300),
 C(lambda p,B:np.maximum(torso(X(p),L,.036),np.abs(p[1]-1.04)-.026),114,'torso',((-.23,1.0,-.19),(.23,1.08,.16)),.0035,300),C(l_buckle,112,'torso',((-.08,.99,-.16),(.08,1.09,-.10)),.0022,420),
 C(lambda p,B:panels(p,L,LT,0),113,'skirt',((-.28,.86,-.22),(.28,1.07,.22)),.0040,700),C(lambda p,B:panels(p,L,LT,1),112,'skirt',((-.28,.86,-.22),(.28,1.07,.22)),.0034,900),
 C(lambda p,B:panels(p,L,LP,0),115,'skirt',((-.28,.62,-.24),(.28,1.05,.24)),.0040,1600),C(lambda p,B:panels(p,L,LP,1),112,'skirt',((-.28,.62,-.24),(.28,1.05,.24)),.0034,1900)])
P['b_kilt']=(M,[C(lambda p,B:bbelt(p,B_,.020,1.06,.052),114,'torso',((-.25,.98,-.20),(.25,1.13,.18)),.0040,400),C(lambda p,B:np.maximum(bbelt(p,B_,.027,1.06,.058),-(np.abs(p[1]-1.06)-.044)),112,'torso',((-.25,.98,-.20),(.25,1.13,.18)),.0034,800),C(lambda p,B:studs(p,B_,1.06,16,.011,.020),112,'torso',((-.25,1.03,-.20),(.25,1.09,.18)),.0030,500),C(b_buckle,112,'torso',((-.10,.98,-.21),(.10,1.42,-.14)),.0028,900),C(b_strap,114,'torso',((-.27,1.03,-.24),(.27,1.52,.20)),.0038,900),
 C(lambda p,B:panels(p,B_,BP,0),115,'skirt',((-.31,.56,-.26),(.31,1.05,.26)),.0044,1600),C(lambda p,B:panels(p,B_,BP,1),112,'skirt',((-.31,.56,-.26),(.31,1.05,.26)),.0036,1900)])
P['b_plate']=(M,[C(lambda p,B:plates(p,BW,0),113,'shoulder',((-.46,1.24,-.18),(.46,1.62,.18)),.0044,1300),C(lambda p,B:plates(p,BW,1),112,'shoulder',((-.46,1.24,-.18),(.46,1.62,.18)),.0038,1500),
 C(lambda p,B:bracer(p,B_,.014,.265,.500,0,0),113,'top',((-.50,.82,-.13),(.50,1.26,.13)),.0040,900),C(lambda p,B:bracer(p,B_,.014,.265,.500,0,1),112,'top',((-.50,.82,-.13),(.50,1.26,.13)),.0034,1300)])
P['l_boots']=(M,[C(lambda p,B:boot(p,M,.004,0),114,'foot',((-.21,-.01,-.24),(.21,.22,.16)),.0036,1300),C(lambda p,B:boot(p,M,.004,1),113,'foot',((-.21,-.01,-.24),(.21,.05,.16)),.0036,400),C(lambda p,B:greave(p,L,.014,.520,0,0),113,'leg',((-.20,.08,-.15),(.20,.60,.12)),.0038,1400),C(lambda p,B:greave(p,L,.014,.520,1,0),112,'leg',((-.20,.08,-.15),(.20,.60,.12)),.0030,1700)])
P['b_boots']=(M,[C(lambda p,B:boot(p,M,.016,0),114,'foot',((-.24,-.01,-.26),(.24,.22,.18)),.0040,1300),C(lambda p,B:boot(p,M,.016,1),112,'foot',((-.24,-.01,-.27),(.24,.05,.19)),.0036,600),C(lambda p,B:greave(p,B_,.030,.540,0,1),113,'leg',((-.23,.08,-.18),(.23,.62,.15)),.0042,1400),C(lambda p,B:greave(p,B_,.030,.540,1,1),112,'leg',((-.23,.08,-.18),(.23,.62,.15)),.0034,1700)])
P['l_hair']=(M,[C(l_hair,116,'hair',((-.36,1.14,-.12),(.15,1.86,.30)),.0034,3600),C(l_ring,112,'hair',((-.06,1.67,.09),(.06,1.79,.17)),.0022,220)])
P['b_mane']=(M,[C(b_mane,116,'hair',((-.40,1.10,-.14),(.37,1.95,.27)),.0038,4400)])
P['b_beard']=(M,[C(b_beard,117,'head',((-.12,1.29,-.19),(.12,1.67,.04)),.0028,1900),C(b_tips,116,'head',((-.09,1.29,-.17),(.09,1.45,-.08)),.0018,260)])
P['b_axe']=(M,[C(big(sj.haft,1.10,.42),118,'held',((.33,.34,-.12),(.49,1.90,.0)),.0055,200),C(big(sj.axehead,1.45,1.58),119,'held',((.34,1.18,-.40),(.50,1.84,.13)),.0045,520)])
P['l_spear']=(M,[C(sj.shaft,118,'held',((.34,0,-.10),(.48,2.34,-.02)),.0045,160),C(big(sj.point,1.35,2.26),119,'held',((.34,2.20,-.16),(.48,2.90,.04)),.0040,260)])
P['l_sword']=(M,[C(drawn(cleaver),119,'handR',((.33,.24,-.90),(.41,.92,.02)),.0034,360),C(drawn(hilt),112,'handR',((.33,.70,-.24),(.41,.98,.10)),.0030,260)])
P['b_hammer']=(M,[C(sj.hammer,118,'handR',((.32,.80,-.52),(.42,.90,.19)),.0050,100),C(sj.hammerhead,119,'handR',((.30,.72,-.56),(.44,.98,-.40)),.0045,140)])
P['b_block']=(M,[C(lambda p,B:np.max(np.stack([np.abs(p[0])-.24,np.abs(p[1]-1.15)-.15,np.abs(p[2]+.41)-.17]),0)-.004*vn(p[0]*20,p[1]*20,p[2]*20),118,'torso',((-.27,.97,-.61),(.27,1.33,-.22)),.0060,220)])
sp.P.update(P)
def pack():
    from people_light import light,join
    m=lambda *a:dict(zip(a[::2],a[1::2]));LD=lambda n:dict(np.load(f"{OUT}/{n}.npz"))
    l=['l_head',110,'l_hair',230,'l_mail',1150,'l_arms',240,'l_legs',110,'l_boots',330];b=['b_head',110,'b_mane',260,'b_beard',90,'b_torso',240,'b_arms',260,'b_legs',110,'b_kilt',560,'b_plate',420,'b_boots',330]
    FAR=dict(fl_man=m(*l),fl_spear=m(*l,'l_spear',80),fl_sword=m(*l,'l_sword',80),fb_man=m(*b),fb_axe=m(*b,'b_axe',120),fb_smith=m(*b,'b_hammer',60),fb_block=m(*b,'b_block',40))
    G={n:LD(n) for n in P}
    for n,c in FAR.items():G[n]=join([light(LD(k),q) for k,q in c.items()])
    enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode();idx={};V=[];N=[];A=[];I=[];a=b=0
    for n,d in G.items():
        v=len(d['v']);t=len(d['t']);idx[n]=[a,v,b,t*3];a+=v;b+=t*3;V.append(np.round(d['v']*11000).astype('<i2'));N.append(np.concatenate([np.round(d['n']*127),np.round(d['ao']*127)[:,None]],1).astype('i1'));A.append(np.concatenate([d['r'][:,None],np.round(d['w'])],1).astype('u1'));I.append(d['t'].astype('<u2').ravel())
    js='// The fire giants of Muspelheim, built by herobake/sculpt_musp.py. Do not edit by hand.\nexport default '+json.dumps(dict(s=11000,idx=idx,p=enc(np.concatenate(V)),n=enc(np.concatenate(N)),a=enc(np.concatenate(A)),i=enc(np.concatenate(I))),separators=(',',':'))+';\n'
    open(os.path.dirname(os.path.abspath(__file__))+'/../site/js/musp-data.js','w').write(js);print('module',len(js)//1024,'KB;',', '.join(f'{n} {len(G[n]["t"])}' for n in G))
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    if sys.argv[1:]==['pack']:pack()
    else:
        from multiprocessing import Pool
        with Pool(4) as pool:
            for r in pool.imap_unordered(job,sys.argv[1:] or [*P]):print(r,flush=True)
