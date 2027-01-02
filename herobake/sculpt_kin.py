# The people of the origin stories, after Triune's sheets in herobake/design-kin-*.png: Marlon Maddox as a boy, his parents and four kids of the block.
# They wear pieces that fit those of sculpt_people.py (same rest pose, same bones); children get their proportions in site/js/kin.js.
# python3 sculpt_kin.py [names]   then   python3 pack_kin.py
import numpy as np,sys,os,copy
os.environ.setdefault('PPL','/tmp/kin')
import sculpt_people as Z
from sculpt_people import *
from sculpt_people import C,zf,zs,ss,su,S,X,f32
# ---- a child's body: no bust, no hips, thin arms, on the bones of the narrower figure ----
K=copy.copy(F);K.s='k';K.torso=[(1.475,.048,-.036,.064),(1.445,.090,-.052,.076),(1.41,.130,-.068,.086),(1.36,.146,-.088,.092),(1.29,.146,-.096,.092),(1.20,.138,-.096,.082),(1.10,.132,-.094,.074),(1.03,.138,-.092,.082),(.95,.150,-.090,.098),(.88,.156,-.086,.106),(.80,.152,-.076,.092)]
K.leg=[(.95,.080,-.084,.094,.084),(.86,.080,-.084,.098,.086),(.74,.070,-.076,.082,.088),(.60,.058,-.066,.062,.088),(.50,.050,-.054,.050,.088),(.45,.047,-.046,.053,.088),(.36,.048,-.038,.068,.088),(.26,.040,-.031,.056,.088),(.16,.032,-.025,.040,.088),(.09,.030,-.027,.038,.088),(.05,.030,-.036,.042,.088)]
K.r=(.041,.041,.036,.037,.024);K.hand=.90
_torso=Z.torso
def torso(p,B,o=0):
    if B is not K:return _torso(p,B,o)
    return su(loft(p,B.torso,2.3,o),ball(p,(.066,.90,.046),(.072+o,.080+o,.046+o*.6)),.03)
Z.torso=torso
# ---- faces. w: width of the nose, l: lips, br: brow, ch: cheeks ----
def face_(p,B,w=1.,l=1.,br=1.,ch=1.,jaw=None,man=False):
    zf=-.0862 if not man else -.0885;d=ball(p,(0,1.674,.014),(.0755,.083,.0965))
    J=jaw or [(1.532,.014,-.072,-.040),(1.540,.029,-.081,-.010),(1.554,.041,-.0850,.020),(1.570,.0515,-.0850,.040),(1.590,.0615,-.0850,.050),(1.612,.0670,-.0860,.055),(1.640,.0695,-.0865,.055),(1.668,.0715,-.0878,.055),(1.700,.0705,-.083,.055),(1.728,.060,-.066,.050)]
    d=su(d,loft(p,J,2.2),.018)
    d=ss(d,ball(p,(.0315,1.6405,zf-.0055),(.0205,.0115,.0100),-.08),.014)
    d=su(d,cap(p,(.015,1.6590,zf+.0035),(.046,1.6625,zf+.0140),.0045+.0015*br,.0045+.001*br),.013)
    lid=ball(p,(.0315,1.6385,zf+.0135),(.0152,.0130,.0130));d=su(d,lid,.003)
    e=(p[0]-.0315)/.0142;sl=np.maximum(np.abs(p[1]-1.6392-.0006*(1-e*e))-.0050*np.clip(1-e*e,0,1),-(p[2]+.075));d=np.where((np.abs(e)<1)&(p[2]<-.06),np.maximum(d,-np.maximum(sl,lid*0+(-.0012-lid))),d)
    d=su(d,ball(p,(.044,1.611,-.0650),(.021,.015,.0165),.25),.024);d=su(d,ball(p,(.034,1.590,-.0715),(.0235*ch,.0230*ch,.0140*ch)),.024)
    # bridge, tip, wings and nostrils
    d=su(d,cap(p,(0,1.648,zf+.0040),(0,1.611,zf-.0075),.0054+.0010*(w-1),.0064+.002*(w-1)),.013);d=su(d,ball(p,(0,1.6060,zf-.0095),(.0088*(.45+.55*w),.0078,.0082)),.008)
    d=su(d,ball(p,(.0112*w,1.6025,zf-.0030),(.0066*w**.5,.0062,.0084)),.006);d=ss(d,ball(p,(.0060*w,1.5970,zf-.0065),(.0036*w,.0025,.0046)),.002)
    d=su(d,ball(p,(0,1.578,zf+.0055),(.027,.0165,.0085)),.012);d=ss(d,cap(p,(0,1.596,zf-.0035),(0,1.587,zf-.0045),.0022,.0026),.004)
    d=su(d,cap(p,(.0045,1.5818,zf-.0042-.001*(l-1)),(.0205,1.5765,zf+.0045),.0038*l,.0020),.0045);d=su(d,cap(p,(0,1.5700,zf-.0034-.001*(l-1)),(.0165,1.5730,zf+.0030),.0052*l,.0026),.005)
    d=ss(d,cap(p,(0,1.5760,zf-.0092),(.0230,1.5752,zf+.0005),.0012,.0010),.003);d=ss(d,ball(p,(0,1.5585,zf-.0045),(.016,.0050,.0048)),.007)
    d=su(d,ball(p,(0,1.5445,zf+.0090),(.014,.0105,.0115) if not man else (.018,.012,.0125)),.012);return su(d,ear(p,.95 if not man else 1),.004)
def thin_neck(p,B):return su(loft(p,[(1.60,.046,-.026,.060),(1.55,.047,-.029,.058),(1.50,.049,-.035,.058),(1.46,.060,-.044,.066),(1.43,.088,-.048,.070),(1.40,.11,-.055,.066)],2.05),cap(p,(.046,1.585,.016),(.010,1.452,-.032),.010,.007),.012)
MANJ=[(1.524,.016,-.074,-.040),(1.532,.031,-.084,-.010),(1.548,.044,-.0885,.020),(1.566,.0555,-.0885,.040),(1.588,.0640,-.088,.050),(1.612,.0685,-.0885,.055),(1.640,.0708,-.0885,.055),(1.668,.0728,-.0890,.055),(1.700,.0715,-.083,.055),(1.728,.060,-.066,.050)]
HEADS=dict(kid=(K,dict(w=1.30,l=1.28,br=.2,ch=1.02)),kid2=(K,dict(w=1.02,l=1.0,br=.3,ch=1.0)),ma=(F,dict(w=1.28,l=1.38,br=0,ch=1.06)),pa=(M,dict(w=1.36,l=1.26,br=2.2,ch=1.0,jaw=MANJ,man=True)))
# ---- hair ----
def cells(p,s,j=.8,seed=3):
    """distance to the nearest of many scattered points, in metres; s: how far apart they lie"""
    q=[a/s for a in p];i=[np.floor(a) for a in q];best=np.full(q[0].shape,9.,f32)
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in(-1,0,1):
                n=[i[0]+a,i[1]+b,i[2]+c];h=(n[0]*127.1+n[1]*311.7+n[2]*74.7+seed*17.);r=[np.modf(np.abs(np.sin(h+k*1.37)*43758.5453))[0] for k in range(3)]
                e=sum((q[k]-n[k]-.5-(r[k]-.5)*j)**2 for k in range(3));best=np.minimum(best,e)
    return np.sqrt(best)*s
def curls(p,s,a,seed=3):
    """a skin of little coils, a metres high"""
    c=cells(p,s,.75,seed)/s;return a*np.sqrt(np.clip(1-(c/.72)**2,0,1))+.14*a*np.sin(c*17.)
def sk(p):
    q=X(p);return su(ball(q,(0,1.674,.014),(.0755,.083,.0965)),loft(q,[(1.55,.041,-.085,.02),(1.590,.0615,-.0850,.050),(1.640,.0695,-.0865,.055),(1.668,.0715,-.0878,.055),(1.700,.0705,-.083,.055),(1.728,.060,-.066,.050)],2.2),.018)
def H_marlon(p,B):
    t=S(1.625,1.72,p[1]);f=S(-.045,-.085,p[2]);d=sk(p)-.0015-(.005+.0105*t-.004*f)*thin(p,'m',.022)-curls(p,.0175,.0120);return np.maximum(d,above(X(p),'m',-.003)*.9)
def H_fade(p,B):
    t=S(1.655,1.70,p[1]);d=sk(p)-.0005-.0105*t-curls(p,.0098,.0042)*(.35+.65*t);return np.maximum(d,above(X(p),'m',.022+.020*S(-.03,.04,p[2]))*.9)
def H_father(p,B):
    q=X(p);t=S(1.62,1.70,p[1]);rec=.016*S(.018,.050,q[0])*S(-.045,-.075,p[2]);d=sk(p)-.0015-(.004+.009*t)*thin(p,'m',.022)-curls(p,.0120,.0062,5);return np.maximum(d,above(q,'m',.003+rec)*.9)
def H_mother(p,B):
    # flat twists from the forehead back over the head, and a heavy coiled bun low behind the ears
    x,y,z=p;a=np.arctan2(x,y-1.585);n=9.;u=a*n/np.pi*1.55+.5;e=np.abs(u-np.round(u))*2;rope=.5+.5*np.cos((z*64+np.abs(np.round(u))*.7+np.sign(x)*e*1.5)*np.pi);d=sk(p)-.0022-thin(p,'f',.020)*(.0045+.0095*np.sqrt(np.clip(1-e**2.2,0,1))*(.72+.28*rope))-.0010*np.sin((y*140+x*90+z*260));d=np.maximum(d,above(X(p),'f',-.002)*.9)
    b=ball(p,(0,1.600,.128),(.062,.055,.050));b=b-curls(p,.0165,.010,8);return su(d,b,.006)
def H_puff(p,B):
    # cornrows gathered high, and the braids hanging from there
    x,y,z=p;c=np.array((0,1.722,.088));r=np.sqrt(x*x+(y-c[1])**2+(z-c[2])**2)+1e-5;a=np.arctan2(x,y-1.60);u=a*3.4+.5*0;e=np.abs(u-np.round(u))*2;bead=.5+.5*np.cos(r*300+np.round(u)*1.7)
    d=sk(p)-.0018-thin(p,'f',.016)*(.0030+.0075*np.sqrt(np.clip(1-e**2,0,1))*(.65+.35*bead));d=np.maximum(d,above(X(p),'f',-.001)*.9);d=su(d,ball(p,c,(.026,.024,.024)),.008);t=1.
    R=np.random.default_rng(4)
    for i in range(15):
        g=i*2.39996;rr=.0052+.021*np.sqrt((i+.5)/15);ox,oz=np.cos(g)*rr,np.sin(g)*rr;L=1.345+.05*R.random();P0=(ox*.5,c[1]+.016+abs(ox)*.1,c[2]+.018+oz*.5);P1=(ox*1.3,c[1]-.035,c[2]+.048+oz);P2=(ox*1.9,1.52,c[2]+.046+oz*1.1);P3=(ox*2.0,L,c[2]+.034+oz)
        w=.0072*(1+.20*np.cos(y*420+i*2.1));t=np.minimum(t,np.minimum(cap(p,P0,P1,.0076,.0076),np.minimum(cap(p,P1,P2,.0,.0)-w,cap(p,P2,P3,.0,.0)-w*.95)))
    return su(d,t,.003)
def locks(p,a,ang,s=1.,seed=0.,tw=0.):
    """thick strands that lie over the head in the direction ang (0 to the front)"""
    x,y,z=p;u=x*np.cos(ang)+z*np.sin(ang)+tw*np.sin(y*34+x*20);v=-x*np.sin(ang)+z*np.cos(ang);n=vn(u*38*s+seed,v*7*s+y*9*s,y*16*s+seed);m=vn(u*92*s+seed,v*11*s+y*15*s,y*30*s);return a*((1-np.abs(2*n-1))*.75+(1-np.abs(2*m-1))*.35-.55)
def H_tousle(p,B):
    q=X(p);x,y,z=p;t=S(1.62,1.74,y);f=S(-.03,-.085,z);d=sk(p)-.003-(.010+.014*t)*thin(p,'f',.03)-locks(p,.0085,.35*np.sign(x+.02)*S(0,.05,np.abs(x+.02)),1.)*thin(p,'f',.02)
    # the fringe falls over the forehead in uneven points
    tip=1.676+.013*np.abs(np.sin(x*86+.9))-.05*np.clip(np.abs(x)-.045,0,1);fr=np.maximum(np.maximum(sk(p)-.0105-locks(p,.005,.5,1.3,2.),tip-y),z+.045);l=above(q,'f',-.012*S(.0,.05,z));return su(np.maximum(d,l*.9),fr,.006)
def H_waves(p,B):
    q=X(p);x,y,z=p;t=S(1.60,1.74,y);w=vn(x*26+9,y*26,z*26);d=sk(p)-.003-(.012+.020*t)*thin(p,'f',.026)-(.014*(1-np.abs(2*vn(x*24+1.2*np.sin(y*60+x*25),y*24+4,z*24+np.sin(y*48))-1))-.006+.006*(1-np.abs(2*vn(x*58+w*4,y*52,z*58)-1)))*thin(p,'f',.02)
    tip=1.682+.012*np.abs(np.sin(x*70+2.2))-.05*np.clip(np.abs(x)-.04,0,1);fr=np.maximum(np.maximum(sk(p)-.013-.008*vn(x*50,y*40,z*40),tip-y),z+.045);return su(np.maximum(d,above(q,'f',-.014*S(.0,.05,z))*.9),fr,.007)
def goatee(p,B):
    q=X(p);x,y,z=q;d=face_(q,B,**HEADS['pa'][1])-.0030-.0045*S(1.572,1.55,y);m=np.maximum(np.abs(y-(1.5905-2.6*x*x))-.0044,x-.031);s=np.maximum(np.maximum(np.abs(x-.0305-.06*(1.58-y))-.0052,y-1.592),1.552-y);c=np.maximum(np.maximum(y-(1.5625+.9*x*x*9),1.528-y),x-.030-.2*(y-1.545));r=su(su(m,s,.004),c,.004);d=np.maximum(np.maximum(d,r),z+.03);return d-.0018*(vn(p[0]*190,p[1]*60,p[2]*150)-.4)-.0008
# ---- clothes ----
def polo(p,B):
    d=shirt(p,B,.017,.86,.42,.016,.0035,.008,loose=.016);q=X(p);t,l=along(q,B);d=d-.0025*S(.012,.008,np.abs(t-.40*l))*S(.0,.04,t);pl=np.maximum(np.maximum(np.abs(p[0])-.0165,np.abs(p[1]-1.395)-.075),p[2]+.02);return d-.0022*S(.002,-.002,pl)
def opened(p,B):
    d=jacket(p,B,.024,.885,.062,1.02,lap=0,cut=.055,gap=.040,a=.011,ytop=1.47,end=.965,loose=.006);q=X(p);t,l=along(q,B);rib=S(.030,.022,np.abs(p[1]-.905))*(1-S(.0,.05,t)*0);return d+.004*rib*(p[1]<.93)
def zipline(p,B):
    e=np.interp(p[1],[.4,1.0,1.02,1.47,1.57],[.055,.040,.040,.062,.062]).astype(f32);q=X(p);return np.maximum(np.maximum(np.abs(q[0]-e-.001)-.0035,np.maximum(torso(q,B,.0315),-torso(q,B,.019))),np.maximum(np.maximum(.90-p[1],p[1]-1.44),p[2]+.02))
def cargo(p,B):
    d=trousers(p,B,.014,.06,.008,.012);q=X(p);b=ball(q,(.172,.625,.006),(.022,.085,.060));y=p[1];box=np.maximum(np.maximum(np.abs(q[1]-.625)-.082,np.abs(q[2]-.004)-.060),np.maximum(legs(q,B,.040),.08-q[0]));flap=np.maximum(np.maximum(np.abs(q[1]-.695)-.020,np.abs(q[2]-.004)-.064),np.maximum(legs(q,B,.045),.08-q[0]));return su(d,np.minimum(box,flap),.0025)
def tee(p,B):return shirt(p,B,.014,.865,.40,.014,.008,.012,loose=.012)
P={}
for n,(B,o) in HEADS.items():
    nk=thin_neck if n!='pa' else neck;P['head_'+n]=(B,[C(lambda p,B,o=o,nk=nk:su(face_(p,B,**o),nk(p,B),.016),0,'head',((-.13,1.41,-.15),(.13,1.79,.14)),.0016,5600)])
for n,fn,r,B,t,lo in(('marlon',H_marlon,41,K,5200,1.5),('fade',H_fade,41,K,2400,1.5),('father',H_father,41,M,3600,1.5),('mother',H_mother,40,F,5200,1.5),('puff',H_puff,40,K,5600,1.30),('tousle',H_tousle,40,K,3200,1.5),('waves',H_waves,40,K,3600,1.5)):P['h_'+n]=(B,[C(fn,r,'hair',((-.13,lo,-.14),(.13,1.84,.21)),.0021,t)])
P['goatee']=(M,[C(goatee,44,'head',((-.06,1.51,-.12),(.06,1.61,-.02)),.0015,1500)])
P['arm_k']=(K,[C(lambda p,B:np.maximum(su(arm(X(p),B),hand(X(p),B),.010),.12-along(X(p),B)[0]),0,'top',((-.50,.66,-.12),(.50,1.42,.12)),.0026,2600)])
P['hand_k']=(K,[C(lambda p,B:np.maximum(su(arm(X(p),B),hand(X(p),B),.010),.455-along(X(p),B)[0]),0,'top',((-.50,.66,-.12),(.50,1.12,.12)),.0026,1600)])
P['leg_k']=(K,[C(lambda p,B:np.maximum(np.maximum(legs(X(p),B),.045-p[1]),p[1]-.70),0,'leg',((-.24,.02,-.16),(.24,.90,.18)),.0036,1100)])
P['k_tee']=(K,[C(tee,10,'top',Bm,.0042,3000)]);P['k_sweater']=(K,[C(lambda p,B:shirt(p,B,.022,.885,.985,.013,.012,.006,loose=.008,neckr=.072),12,'top',Bm,.0042,3200)])
P['k_zip']=(K,[C(opened,12,'top',Bm,.0042,3200),C(lambda p,B:shirt(p,B,.010,.865,.10,None,.006,neckr=.066,loose=.006),14,'torso',((-.2,.84,-.18),(.2,1.5,.16)),.0042,900),C(hood,12,'torso',((-.16,1.33,-.13),(.16,1.53,.18)),.0042,1000),C(cords,75,'torso',((-.05,1.27,-.18),(.05,1.45,-.06)),.0025,100),C(zipline,54,'torso',((-.08,.88,-.19),(.08,1.46,-.05)),.0026,260)])
P['k_jeans']=(K,[C(lambda p,B:trousers(p,B,.011,.055,.008,.010),30,'leg',((-.25,.02,-.18),(.25,1.03,.19)),.0044,2200)]);P['k_shorts']=(K,[C(lambda p,B:trousers(p,B,.022,.46,.007,.014),30,'leg',((-.27,.43,-.19),(.27,1.03,.20)),.0046,1300)]);P['k_cargo']=(K,[C(cargo,30,'leg',((-.27,.02,-.20),(.27,1.03,.20)),.0044,2600)])
P['w_sweater']=(F,[C(lambda p,B:shirt(p,B,.020,.885,.97,.011,.012,.004,loose=.010,neckr=.072),12,'top',Bm,.0042,3200)]);P['w_jeans']=(F,[C(lambda p,B:trousers(p,B,.008,.07,.007,.006),30,'leg',((-.25,.04,-.17),(.25,1.03,.18)),.0044,2100)])
P['studs']=(F,[C(lambda p,B:ball(X(p),(.0800,1.6010,.006),(.0042,.0042,.0042)),60,'head',((-.10,1.59,-.005),(.10,1.61,.017)),.0012,120)])
P['p_polo']=(M,[C(polo,10,'top',Bm,.0042,3200),C(lambda p,B:collar(p,B,.013,1.500),10,'torso',((-.13,1.40,-.13),(.13,1.53,.13)),.0028,700)])
P['s_flat']=(F,[C(lambda p,B:np.maximum(shoe(p,B,'sneak'),p[1]-.045-.018*S(.02,.10,p[2])),51,'foot',((-.18,-.01,-.21),(.18,.14,.14)),.0030,1000)])
Z.P.clear();Z.P.update(P)
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);names=sys.argv[1:] or list(P)
    from multiprocessing import Pool
    with Pool(4) as pool:
        for r in pool.imap_unordered(Z.job,names):print(r,flush=True)
