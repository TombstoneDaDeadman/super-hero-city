# The people of the city and of Asgard, sculpted in pieces that fit each other: heads, hair, tops, legs, shoes, bags, armour.
# Metres, sole at y=0, front is -z, 1.75 m tall. Arms stand out by ARM radians; the game lets them hang.
# python3 sculpt_people.py            all pieces into /tmp/ppl, four at a time
# python3 sculpt_people.py name ...   only these;   then pack_people.py
import numpy as np,sys,os
from skimage.measure import marching_cubes
import fast_simplification as fs
from scipy.interpolate import PchipInterpolator as PC
from scipy.ndimage import map_coordinates
OUT=os.environ.get('PPL','/tmp/ppl');ARM=.34
f32=np.float32
def su(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def ss(a,b,k):return -su(-a,b,k)
def S(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def ball(p,c,r,rz=0,rx=0):
    x,y,z=p[0]-c[0],p[1]-c[1],p[2]-c[2]
    if rz:s,o=np.sin(rz),np.cos(rz);x,y=x*o+y*s,-x*s+y*o
    if rx:s,o=np.sin(rx),np.cos(rx);y,z=y*o+z*s,-y*s+z*o
    k0=np.sqrt((x/r[0])**2+(y/r[1])**2+(z/r[2])**2);k1=np.sqrt((x/r[0]**2)**2+(y/r[1]**2)**2+(z/r[2]**2)**2)+1e-9;return k0*(k0-1)/k1
def cap(p,a,b,ra,rb):
    a=np.array(a,f32);b=np.array(b,f32);d=b-a;t=np.clip(((p[0]-a[0])*d[0]+(p[1]-a[1])*d[1]+(p[2]-a[2])*d[2])/(d@d),0,1);return np.sqrt((p[0]-a[0]-t*d[0])**2+(p[1]-a[1]-t*d[1])**2+(p[2]-a[2]-t*d[2])**2)-(ra+(rb-ra)*t)
def loft(p,rows,n=2.2,o=0,x0=0,ends=True):
    """rows: y, half width, front z, back z [, centre x]; o grows it"""
    r=np.array(sorted(rows),float);yy=np.linspace(r[0,0],r[-1,0],200);c=[PC(r[:,0],r[:,i])(yy) for i in range(1,r.shape[1])]
    Y=np.clip(p[1],yy[0],yy[-1]);g=lambda k:np.interp(Y,yy,c[k]).astype(f32);W=g(0)+o;zf=g(1)-o;zb=g(2)+o;X=p[0]-x0-(g(3) if len(c)>3 else 0);Z=p[2]-(zf+zb)/2;D=(zb-zf)/2
    q=(np.abs(X/W)**n+np.abs(Z/D)**n)**(1/n);m=np.minimum(W,D);L=np.sqrt(X*X+Z*Z)+1e-6;d=np.where(q>1e-3,L*(1-1/np.maximum(q,1e-3)),-m);d=np.maximum(d,-m)
    if not ends:return d
    e=np.abs(p[1]-Y);return np.where(e>0,np.where(d>0,np.sqrt(d*d+e*e),np.maximum(d,e)),d)
RN=np.random.default_rng(5).random((32,32,32)).astype(f32)
def vn(x,y,z):return map_coordinates(RN,np.stack([np.broadcast_to(a,x.shape) if np.shape(a)!=x.shape else a for a in(x,y,z)]).reshape(3,-1),order=1,mode='grid-wrap').reshape(x.shape)
def ridge(x,y,z):return 1-np.abs(2*vn(x,y,z)-1)*1.0
# ---- the bodies ----
class Body:pass
M=Body();M.s='m';M.sh=(.168,1.408,.008);M.torso=[(1.485,.062,-.045,.075),(1.455,.110,-.062,.088),(1.42,.150,-.082,.096),(1.37,.172,-.108,.106),(1.30,.174,-.122,.106),(1.20,.160,-.118,.090),(1.10,.149,-.110,.076),(1.02,.152,-.106,.086),(.95,.166,-.102,.112),(.88,.172,-.094,.118),(.80,.166,-.082,.100)]
M.leg=[(.95,.084,-.092,.098,.088),(.86,.088,-.090,.108,.090),(.74,.080,-.086,.090,.094),(.60,.066,-.074,.070,.096),(.50,.056,-.060,.058,.097),(.45,.054,-.050,.062,.098),(.36,.055,-.042,.080,.100),(.26,.046,-.034,.068,.100),(.16,.036,-.028,.046,.100),(.09,.034,-.030,.044,.100),(.05,.034,-.04,.048,.100)]
M.r=(.053,.050,.044,.046,.028);M.hand=1.
F=Body();F.s='f';F.sh=(.143,1.400,.006);F.torso=[(1.475,.048,-.036,.064),(1.445,.090,-.052,.076),(1.41,.128,-.070,.084),(1.36,.148,-.098,.092),(1.29,.150,-.132,.092),(1.25,.144,-.130,.086),(1.18,.130,-.104,.076),(1.10,.122,-.094,.068),(1.03,.140,-.096,.084),(.95,.166,-.096,.116),(.88,.174,-.090,.122),(.80,.166,-.078,.100)]
F.leg=[(.95,.088,-.086,.100,.086),(.86,.089,-.086,.108,.088),(.74,.078,-.080,.088,.090),(.60,.062,-.068,.064,.090),(.50,.050,-.054,.050,.088),(.45,.047,-.045,.054,.088),(.36,.049,-.038,.072,.088),(.26,.040,-.030,.058,.088),(.16,.030,-.024,.038,.088),(.09,.028,-.026,.038,.088),(.05,.028,-.036,.042,.088)]
F.r=(.040,.040,.036,.037,.022);F.hand=.88
sa,ca=np.sin(ARM),np.cos(ARM)
for B in(M,F):
    k=1 if B is M else .96;B.el=(B.sh[0]+.275*k*sa,B.sh[1]-.275*k*ca,.014);B.wr=(B.el[0]+.245*k*sa,B.el[1]-.245*k*ca,-.010)
def X(p):q=p.copy();q[0]=np.abs(q[0]);return q
def torso(p,B,o=0):
    d=loft(p,B.torso,2.3,o)
    if B is M:d=su(d,ball(p,(.075,1.325,-.085),(.082+o,.060+o,.042+o)),.03)
    else:d=su(d,ball(p,(.070,1.285,-.090),(.062+o,.060+o,.052+o)),.025)
    d=su(d,ball(p,(.075,.90,.075),(.085+o,.085+o,.058+o)),.03);return d
def arm(p,B,o=0,o2=None):
    o2=o if o2 is None else o2;r=B.r;sh=B.sh;el=B.el;wr=B.wr;d=cap(p,(sh[0]-.012,sh[1]-.012,sh[2]),el,r[0]+o,r[2]+o)
    m=[sh[i]*.62+el[i]*.38 for i in range(3)];d=su(d,ball(p,(m[0],m[1],m[2]-.012),(r[1]+.004+o,.085,r[1]+.004+o),ARM),.02)
    m=[el[i]*.75+wr[i]*.25 for i in range(3)];e=cap(p,el,wr,r[2]+o,r[4]+o2);e=su(e,ball(p,m,(r[3]+o,.075,r[3]*.95+o),ARM),.02);return su(d,e,.015)
def legs(p,B,o=0):return loft(p,B.leg,2.1,o)
def along(p,B):
    d=np.array(B.wr)-np.array(B.sh);l=np.linalg.norm(d);d/=l;return (p[0]-B.sh[0])*d[0]+(p[1]-B.sh[1])*d[1]+(p[2]-B.sh[2])*d[2],l
def hand(p,B):
    k=B.hand;w=np.array(B.wr);D=np.array([sa,-ca,-.10]);D/=np.linalg.norm(D);Q=np.array([0,0,-1.]);Q-=D*(Q@D);Q/=np.linalg.norm(Q);N=np.cross(D,Q);A=lambda a,b,c:tuple(w+k*(a*D+b*Q+c*N))
    # palm towards the thigh; b runs from the little finger to the forefinger, N points in or out
    inn=-1 if N[0]>0 else 1
    d=cap(p,A(-.02,0,0),A(.02,0,0),.026*k,.027*k);q=np.stack([p[i]-w[i]-k*.052*D[i] for i in range(3)]);u=sum(q[i]*D[i] for i in range(3))/k;v=sum(q[i]*Q[i] for i in range(3))/k;t=sum(q[i]*N[i] for i in range(3))/k
    pal=(np.sqrt((np.abs(u)/.046)**2.6+(np.abs(v)/.040)**2.6+(np.abs(t)/.0155)**2.6+1e-9)**(2/2.6)-1)*.0155*k;d=su(d,pal,.012)
    for b,l,r in((.029,.070,.0084),(.0095,.079,.0088),(-.0105,.073,.0084),(-.029,.057,.0074)):
        a0=A(.088,b,0);a1=A(.088+l*.5,b*1.04,inn*.010);a2=A(.088+l*.94,b*1.0,inn*.030);d=su(d,su(cap(p,a0,a1,r*1.08*k,r*k),cap(p,a1,a2,r*k,r*.82*k),.003),.004)
    d=su(d,su(cap(p,A(.018,.030,inn*.006),A(.060,.053,inn*.018),.0135*k,.0105*k),cap(p,A(.060,.053,inn*.018),A(.092,.054,inn*.024),.0105*k,.0085*k),.004),.010);return d
# ---- the heads ----
def ear(p,k=1):
    e=ball(p,(.0775,1.626,.012),(.0072*k,.0295*k,.0175*k),-.14,.12);e=ss(e,ball(p,(.0865,1.630,.007),(.0075,.0185,.0095),-.14,.12),.004);return e
def skull(p,B):
    f=B is F;d=ball(p,(0,1.674,.014),(.0755,.083,.0965))
    J=[(1.524,.015,-.074,-.040),(1.532,.030,-.084,-.010),(1.548,.042,-.0885,.020),(1.566,.0535,-.0885,.040),(1.588,.0625,-.088,.050),(1.612,.0672,-.0885,.055),(1.640,.0700,-.0885,.055),(1.668,.0725,-.0890,.055),(1.700,.0715,-.083,.055),(1.728,.060,-.066,.050)]
    if f:J=[(1.530,.012,-.072,-.040),(1.538,.025,-.081,-.010),(1.552,.036,-.0850,.020),(1.568,.047,-.0850,.040),(1.590,.0585,-.0850,.050),(1.612,.0650,-.0860,.055),(1.640,.0685,-.0865,.055),(1.668,.0710,-.0878,.055),(1.700,.0705,-.083,.055),(1.728,.060,-.066,.050)]
    return su(d,loft(p,J,2.25),.018)
def face(p,B,soft=False):
    f=B is F;d=skull(p,B);zf=-.0885 if not f else -.0862
    d=ss(d,ball(p,(.0315,1.6405,zf-.0055),(.0205,.0115,.0105),-.08),.014)
    if not f:d=su(d,cap(p,(.014,1.6585,-.0855),(.046,1.6605,-.0745),.0060,.0055),.012)
    else:d=su(d,cap(p,(.016,1.6605,-.0825),(.046,1.6640,-.0725),.0045,.0045),.013)
    lid=ball(p,(.0315,1.6385,zf+.0135),(.0150,.0128,.0128));d=su(d,lid,.003)
    # the slit between the lids, a hair's breadth deep, so that the light catches the rims
    e=(p[0]-.0315)/.0142;sl=np.maximum(np.abs(p[1]-1.6392-.0006*(1-e*e))-.0050*np.clip(1-e*e,0,1),-(p[2]+.075));d=np.where((np.abs(e)<1)&(p[2]<-.06),np.maximum(d,-np.maximum(sl,lid*0+(-.0012-lid))),d)
    d=su(d,ball(p,(.044,1.611,-.0650),(.021,.015,.014 if soft else .017),.25),.024)                                       # cheekbone
    d=su(d,ball(p,(.032,1.594,-.0725),(.022,.022,.0135)),.022)                                          # cheek
    d=ss(d,ball(p,(.058,1.578,-.064),(.010,.015,.007)),.022) if not (f or soft) else d
    k=.86 if f else 1.;d=su(d,cap(p,(0,1.650,zf+.0035),(0,1.611,zf-.0095*k),.0056*k,.0068*k),.012);d=su(d,ball(p,(0,1.6060,zf-.0112*k),(.0092*k,.0082*k,.0084*k)),.007)
    d=su(d,ball(p,(.0112*k,1.6025,zf-.0035*k),(.0068*k,.0062*k,.0088*k)),.005);d=ss(d,ball(p,(.0060*k,1.5970,zf-.0070*k),(.0034,.0026,.0048)),.002)
    d=su(d,ball(p,(0,1.578,zf+.0055),(.027,.0165,.0085)),.012)                                          # the muzzle
    d=ss(d,cap(p,(0,1.596,zf-.0035),(0,1.587,zf-.0045),.0022,.0026),.004)
    L=1.12 if f else .92;d=su(d,cap(p,(.0045,1.5815,zf-.0040),(.0205,1.5762,zf+.0045),.0038*L,.0020),.0045);d=su(d,cap(p,(0,1.5702,zf-.0032),(.0165,1.5732,zf+.0030),.0052*L,.0025),.005)
    d=ss(d,cap(p,(0,1.5760,zf-.0085),(.0230,1.5752,zf+.0005),.0012,.0010),.003)
    d=ss(d,ball(p,(0,1.5595,zf-.0050),(.016,.0050,.0050)),.007);d=su(d,ball(p,(0,1.5435,zf+.0090),((.013,.010,.0115) if f else (.018,.012,.0125))),.012)
    return su(d,ear(p,.92 if f else 1),.004)
def neck(p,B):
    r=[(1.60,.050,-.030,.066),(1.55,.054,-.034,.066),(1.50,.058,-.040,.066),(1.46,.072,-.050,.074),(1.43,.105,-.058,.080),(1.40,.12,-.06,.075)] if B is M else [(1.60,.042,-.024,.058),(1.55,.043,-.027,.056),(1.50,.045,-.032,.056),(1.46,.055,-.042,.064),(1.43,.090,-.050,.070),(1.40,.11,-.055,.066)]
    d=loft(p,r,2.05);d=su(d,cap(p,(.050,1.585,.018),(.012,1.452,-.044 if B is M else -.034),.012,.008),.012)
    if B is M:d=su(d,ball(p,(0,1.512,-.040),(.010,.013,.008)),.010)
    return d
def head(p,B):return su(face(p,B),neck(p,B),.016)
# ---- hair ----
LZ=[-.10,-.082,-.066,-.050,-.036,-.024,-.012,.004,.020,.034,.050,.075,.11]
def line(kind='m'):return [1.712,1.706,1.697,1.687,1.674,1.648,1.634,1.662,1.668,1.625,1.585,1.560,1.550] if kind=='m' else [1.714,1.708,1.696,1.684,1.670,1.640,1.632,1.662,1.668,1.625,1.580,1.548,1.540]
def hline(p,kind='m',o=0):
    x=np.abs(p[0]);f=S(-.040,-.062,p[2]);return np.interp(p[2],LZ,line(kind)).astype(f32)+o+f*(.004+.010*np.exp(-((x-.040)/.014)**2)-.012*S(.050,.064,x))+.0035*(vn(p[0]*140,p[2]*140,p[1]*0+3.)-.5)
def above(p,kind='m',o=0):return hline(p,kind,o)-p[1]
def thin(p,kind='m',w=.028):return S(-.002,w,p[1]-hline(p,kind))
def strands(p,a=.0016,k=1.,c=(0,1.70,.01)):
    X_=p[0];Z_=p[2]-c[2];r=np.hypot(X_,Z_)+1e-4;y=p[1];X_=X_/r;Z_=Z_/r;return a*(vn(X_*17*k+2*vn(X_*3,y*9,Z_*3),y*9,Z_*17*k+3.3)-.5)*2
def H_short(p,B):
    q=X(p);t=S(1.66,1.75,p[1]);th=thin(p);d=skull(q,B)-.0012-(.0050+.011*t+.004*S(-.02,-.07,p[2])*t)*th;d=d-strands(p,.0022)-.0022*vn(p[0]*170,p[1]*90,p[2]*110);return su(np.maximum(d,above(q)*.8),1e3+0*d,.004)
def H_part(p,B):
    q=X(p);t=S(1.67,1.76,p[1]);sw=p[0]+.030;th=thin(p);d=skull(q,B)-.0012-(.0050+(.016+.012*S(-.02,.06,sw)*S(.05,-.06,p[2]))*t)*th
    d=ss(d,cap(p,(-.030,1.752,-.07),(-.034,1.775,.05),.006,.004),.008);d=d-.0030*(vn(p[2]*22+4*p[0]*8,p[0]*70+p[2]*30,p[1]*30)-.5)*2*t-strands(p,.0016);l=above(q)-.006*S(.0,.05,p[0])*S(-.05,-.08,p[2]);return np.maximum(d,l*.8)
def H_curl(p,B):
    q=X(p);t=S(1.62,1.74,p[1]);th=thin(p,'f');d=skull(q,B)-.002-(.010+.024*t)*th;d=d-.010*th*(vn(p[0]*75,p[1]*75,p[2]*75)-.35)-.004*vn(p[0]*170,p[1]*170,p[2]*170);return np.maximum(d,above(q,'f',-.004)*.9)
def H_afro(p,B):
    q=X(p);d=ball(q,(0,1.700,.018),(.118,.108,.118));d=d-.008*(vn(p[0]*95,p[1]*95,p[2]*95)-.5)-.003*vn(p[0]*210,p[1]*210,p[2]*210);d=np.maximum(d,above(q,'f',-.002)*.9)
    return ss(d,ball(q,(0,1.62,-.10),(.066,.082,.075)),.012)
def part(p):return -.0035*np.exp(-((p[0]-.012)/.0045)**2)*S(.03,-.02,p[2])
def crown(p,B,th=.010,kind='f'):
    q=X(p);t=S(1.64,1.75,p[1]);d=skull(q,B)-.0012-(.0045+th*t)*thin(p,kind,.034);d=d-part(p)-strands(p,.0020);return np.maximum(d,above(q,kind)*.8)
def fall(p,B,y0,w=.105,wave=0,front=.0):
    """hair hanging behind and beside the face down to y0"""
    y=p[1];q=X(p);r=[(1.76,.045,-.035,.075),(1.72,.082,-.035,.112),(1.66,.093,-.030,.120),(1.60,.096,-.022-front,.118),(1.54,w*.96,-.016-front,.112),(1.48,w,-.010-front,.112),(1.42,w*1.05,.0-front,.122),(1.34,w*1.0,.012-front,.130),(1.20,w*.9,.03,.128)]
    r=[a for a in r if a[0]>y0+.012]+[(y0,w*.86,.03 if y0<1.46 else -.005,.112)];d=loft(p,r,2.3)
    inner=loft(p,[(1.80,.04,-.2,.05),(1.70,.074,-.2,.060),(1.60,.073,-.2,.055),(1.52,.060,-.2,.055),(1.44,.075,-.2,.075),(1.1,.10,-.2,.080)],2.4);d=ss(d,inner,.010)
    th=np.arctan2(p[0],p[2]);d=d-.0045*(vn(np.sin(th)*10+wave*2*np.sin(y*42+th*2),y*3,np.cos(th)*10)-.5)*2-strands(p,.0014)-wave*.006*np.sin(y*46+np.abs(p[0])*20);return d
def H_long(p,B):return su(crown(p,B,.012),fall(p,B,1.29),.012)
def H_wavy(p,B):return su(crown(p,B,.018),fall(p,B,1.34,.116,1.),.014)
def H_bob(p,B):return su(crown(p,B,.013),fall(p,B,1.505,.098,0,.010),.012)
def H_pony(p,B):
    d=crown(p,B,.005);d=su(d,ball(p,(0,1.700,.112),(.018,.018,.020)),.010);t=cap(p,(0,1.700,.125),(0,1.665,.152),.017,.024);t=su(t,cap(p,(0,1.665,.152),(.004,1.44,.140),.024,.010),.012);return su(d,t-strands(p,.0030,2,(0,1.5,.14)),.008)
def H_bun(p,B):d=crown(p,B,.005);r=ball(p,(0,1.735,.088),(.036,.034,.034));a=np.arctan2(p[1]-1.735,p[0]);return su(d,r-.0025*np.sin(a*3+np.hypot(p[0],p[1]-1.735)*260),.007)
def braid(p,a,b,r,n):
    a=np.array(a);b=np.array(b);d=np.full(p.shape[1:],1.,f32)
    for i in range(n+1):
        t=i/n;c=a+(b-a)*t;s=1 if i%2 else -1;k=r*(1-.35*t);d=su(d,ball(p,(c[0]+s*k*.42,c[1],c[2]),(k*.72,k*1.05,k*.75),s*.6),.004)
    return d
def H_braid(p,B):
    d=crown(p,B,.007);q=X(p);d=su(d,braid(q,(.070,1.690,-.035),(.030,1.648,.100),.012,7),.004);return su(d,su(braid(p,(0,1.640,.108),(0,1.440,.125),.027,8),braid(p,(0,1.440,.125),(0,1.22,.130),.021,9),.006),.010)
def H_mane(p,B):   # a man's hair to the shoulders, combed back
    q=X(p);t=S(1.64,1.75,p[1]);d=skull(q,B)-.0012-(.0055+.012*t)*thin(p)-strands(p,.0020);d=np.maximum(d,above(q)*.8);return su(d,fall(p,B,1.39,.100,.35),.012)
def beard(p,B,L):
    q=X(p);d=face(q,B)-.004-.010*S(1.60,1.55,p[1]);z=q[2];top=np.interp(q[0],[0,.010,.024,.034,.050,.062,.075],[1.5945,1.594,1.586,1.580,1.592,1.615,1.640]);d=np.maximum(d,(p[1]-top)*.8);d=np.maximum(d,(z+.005))
    d=ss(d,ball(q,(0,1.5748,-.098),(.0215,.0062,.024)),.003);d=np.maximum(d,1.535-p[1])
    if L:d=su(d,loft(p,[(1.555,.045,-.095,-.035),(1.53,.042,-.100,-.035),(1.49,.034,-.098,-.040),(1.45,.022,-.094,-.055),(1.415,.007,-.088,-.070)],2.),.018)
    return d-.0025*(vn(p[0]*150+20*p[1],p[1]*22,p[2]*120)-.5)*2-.0012
def cap_(p,B):
    q=X(p);d=ball(q,(0,1.690,.010),(.0885,.092,.108));d=np.maximum(d,1.690-p[1]);s=.0012*(np.abs(np.sin(np.arctan2(p[0],p[2])*3))<.05);d=d+s;d=su(d,ball(p,(0,1.783,.010),(.007,.005,.007)),.002)
    b=np.maximum(np.maximum(ball(p,(0,1.690,-.098),(.082,.5,.085)),np.abs(p[1]-1.695+.9*(q[0]**2)*4+.10*(-.09-p[2]))-.0022),p[2]+.060);return su(d,b,.004)
def beanie(p,B):
    q=X(p);d=ball(q,(0,1.700,.016),(.0875,.098,.108));d=np.maximum(d,1.676-.25*p[2]-p[1]);r=np.abs(p[1]-(1.697-.25*p[2]))-.020;c=np.maximum(ball(q,(0,1.700,.016),(.0935,.104,.114)),r);d=su(d,c,.003);return d-.0014*np.sin(np.arctan2(p[0],p[2]-.01)*46)
def hijab(p,B):
    q=X(p);d=skull(q,B)-.012;d=su(d,loft(p,[(1.62,.082,-.050,.108),(1.56,.076,-.066,.100),(1.50,.080,-.070,.098),(1.45,.125,-.100,.120),(1.40,.165,-.125,.135),(1.35,.150,-.135,.13)],2.2),.03);d=ss(d,ball(q,(0,1.626,-.105),(.055,.082,.052)),.010)
    fo=ridge(p[0]*7+p[1]*22,p[1]*9-p[2]*16,p[2]*6);return d-.007*(fo-.6)*S(1.62,1.50,p[1])
# ---- cloth ----
def folds(p,B,a=.008,hang=.5,tight=0):
    """creases: rings at the elbow, soft hanging folds, and gathers above the waist"""
    q=X(p);t,l=along(q,B);el=np.exp(-((t-.275)/.085)**2)+.7*np.exp(-((t-l+.02)/.07)**2);isA=S(.05,.0,arm(q,B))*S(.02,.10,t)
    s=np.sign(p[0]);ring=ridge(t*30+3*vn(p[2]*18,t*8,s*3+5),p[2]*13+t*7,s*2.+7)-.62
    h=ridge(p[0]*16+2.5*vn(p[0]*7,p[1]*5,p[2]*7),p[1]*(3.4+3*hang),p[2]*13)-.62;w=np.exp(-((p[1]-1.06)/.10)**2);pull=ridge(p[0]*9+p[1]*17*s,p[1]*8-p[0]*9*s,p[2]*8+11)-.62
    return a*(isA*ring*(.5+1.0*np.clip(el,0,1.2))+(1-isA)*(h*(.55+.5*w)+pull*.6*S(1.10,1.38,p[1])))
def sleeve(p,B,o,end,o2=None,flare=0):
    """an arm of cloth that stops `end` of the way from shoulder to wrist"""
    q=X(p);t,l=along(q,B);d=arm(q,B,o,o2)-(flare*S(.45,1,t/l) if flare else 0)+min(.012,o*.6)*S(.13,.0,t);e=t-end*l;return np.maximum(d,e)
def shirt(p,B,o,hem,end,o2=None,a=.008,flare=0,blend=.030,neckr=.068,vneck=0,loose=0,hip=.010):
    q=X(p);T_=torso(q,B,o+loose*S(1.30,1.02,p[1])+hip*S(1.04,.94,p[1])+(.006 if hip<.005 else 0)*np.exp(-((p[1]-1.10)/.09)**2));d=su(np.maximum(T_,hem-p[1]),sleeve(p,B,o,end,o2,flare),blend);n=ball(q,(0,1.505,-.012),(neckr,.052,.062+.01));d=ss(d,n,.006)
    if vneck:d=ss(d,cap(p,(0,1.50,-.10),(0,1.50-vneck,-.14),.045,.004),.004)
    return d-folds(p,B,a)
def trousers(p,B,o,hem,a=.007,wide=0,top=1.0):
    q=X(p);s=np.sign(p[0]);k=q.copy();d=loft(k,[(y,w+wide*S(.8,.2,y),f-wide*S(.8,.2,y),b+wide*S(.8,.2,y),x) for y,w,f,b,x in B.leg],2.15,o)
    d=su(d,np.maximum(torso(q,B,o-(o+.001)*S(.86,.96,p[1])),.80-p[1]),.03);d=np.maximum(np.maximum(d,p[1]-top),hem-p[1]);y=p[1]
    kn=np.exp(-((y-.47)/.09)**2)+1.1*S(hem+.22,hem,y)+.8*np.exp(-((y-.86)/.07)**2);f=ridge(y*26+3*vn(p[2]*16+s*3,y*7,q[0]*16),p[2]*9+y*6,q[0]*12+s*4+9)-.62;h=ridge(q[0]*22+s*5,y*3.2,p[2]*17)-.62;d=d-a*(f*(.35+.9*np.clip(kn,0,1.2))+.35*h)
    return d
def skirt_(p,B,rows,a=.012,n=11,o=0):
    th=np.arctan2(p[0],p[2]);y=p[1];y1=max(r[0] for r in rows);y0=min(r[0] for r in rows);g=S(y1-.05,y0,y);d=loft(p,rows,2.1,o);return d-a*g*(np.cos(th*n+2.4*np.sin(th*2+1)+.8*vn(np.sin(th)*2,y*4,np.cos(th)*2))*.6+.5*(ridge(np.sin(th)*4,y*1.6,np.cos(th)*4+4)-.6))
def belt(p,B,y,h,o):return np.maximum(torso(X(p),B,o),np.abs(p[1]-y)-h)
def shoe(p,B,style):
    q=X(p);cx=.100 if B is M else .088;k=1 if B is M else .90;x=(q[0]-cx)-.10*(-(p[2])-.03)*.5;z=(p[2]+.045)/k;y=p[1]/k;u=np.stack([x/k,y,z])
    if style=='heel':
        lift=.055*S(-.02,.09,z);u=np.stack([x/k,y-lift,z]);d=ball(u,(0,.024,-.070),(.034,.026,.070));d=su(d,ball(u,(0,.034,.062),(.029,.036,.045)),.03);d=su(d,ball(u,(0,.020,.0),(.027,.018,.070)),.02);d=np.maximum(d,.0035-u[1]);d=ss(d,ball(u,(0,.075,-.005),(.025,.040,.070)),.004);h=np.maximum(cap(np.stack([x/k,y,z]),(0,.06,.082),(0,.0,.088),.013,.007),-y);return su(d,h,.006)*k
    s=(np.abs(x/k/.047)**2.5+np.abs((z+.0)/.142)**2.5+1e-9)**(1/2.5);wa=1-.12*np.exp(-((z-.02)/.05)**2);sh=(.030,.017) if style=='sneak' else (.018,.010)
    if style in('sneak','dress','boot'):
        d=ball(u,(0,.040,-.070),(.043,.040,.072));d=su(d,ball(u,(0,.062,.0),(.037,.050,.080)),.035);d=su(d,ball(u,(0,.052,.075),(.036,.052,.055)),.03)
        if style=='boot':d=su(d,loft(u,[(.06,.040,-.03,.115),(.14,.050,-.012,.125),(.24,.062,-.015,.144),(.33,.072,-.020,.152),(.37,.075,-.022,.152)],2.1,.012 if B is M else .004)-.004*(ridge(u[1]*40,u[2]*14,x*20)-.6),.03);d=np.maximum(d,u[1]-.365)
        else:d=np.maximum(d,u[1]-(.098-.02*S(-.02,-.10,z)));d=ss(d,ball(u,(0,.115,.045),(.031,.040,.046)),.004)
        d=np.maximum(d,(s/wa-1)*.05-.004);sole=np.maximum((s/wa-1)*.05-(.003 if style=='sneak' else .002),np.abs(y-sh[0]/2)-sh[0]/2)
        if style!='sneak':sole=np.maximum(sole,-np.maximum(np.maximum(y-.009,np.abs(z-.005)-.045),-1))
        return np.minimum(np.maximum(d,.006-y),sole)*k
def cloak(p,B,y0=.10,o=0):
    """hangs from the shoulders down the back, in deep folds"""
    y=p[1];th=np.arctan2(p[0],p[2]+.02);g=S(1.42,y0,y);r=[(1.475,.085,-.02,.098),(1.44,.150,-.05,.118),(1.38,.215,-.055,.140),(1.28,.235,-.02,.155),(1.0,.250,.02,.185),(.6,.285,.03,.225),(y0,.330,.035,.270)]
    d=loft(p,r,2.3,o)-(.006+.022*g)*np.cos(th*13+1.5*np.sin(th*3)+.8*vn(th*2,y*3,th*0))*S(1.46,1.2,y);i=loft(p,[(a,w-.012,-.3,b-.014) for a,w,f,b in r],2.3,o,ends=False)-(.006+.022*g)*np.cos(th*13+1.5*np.sin(th*3)+.8*vn(th*2,y*3,th*0))*S(1.46,1.2,y)
    d=np.maximum(d,-i);d=np.maximum(d,-(p[2]+.030));return d

# ---- pieces: name -> parts (field, region, how it moves, box, cell, triangles) ----
def zf(y,B):
    r=np.array(sorted(B.torso));z=PC(r[:,0],r[:,2])(np.clip(y,r[0,0],r[-1,0]));return z.astype(f32)
def vee(p,ytop,w,ybot,gap=0,cut=0):
    """the front opening of a jacket: a V down to ybot, then a slit that widens towards the hem"""
    y=p[1];e=np.interp(y,[.4,ybot-.02,ybot,ytop,ytop+.1],[cut,gap,gap,w,w]).astype(f32);return np.maximum(np.abs(p[0])-e,p[2]+.02),e
def jacket(p,B,o,hem,w,ybot,lap=.042,cut=.03,gap=.0012,a=.007,ytop=1.45,end=.97,loose=.004,flare=0):
    d=shirt(p,B,o,hem,end,o+.004,a,loose=loose,flare=flare,hip=.0045);v,e=vee(p,ytop,w,ybot,gap,cut);x=np.abs(p[0])
    if lap:
        lw=lap*S(ybot-.01,ybot+.10,p[1])*(1-.35*S(1.36,1.45,p[1]));notch=np.exp(-((p[1]-1.385)/.006)**2)*(x>e+lw*.55);d=d-.0055*S(e+lw+.003,e+lw-.001,x)*(p[2]<-.0)*(1-notch)*S(1.50,1.46,p[1])*(lw>.004)
    d=ss(d,v,.003);return d
def inner(p,B,o=.007,y0=1.02):d=shirt(p,B,o,y0,.10,None,.003,neckr=.060);return np.maximum(d,p[2]-.01)
def collar(p,B,o=.010,h=1.505,stand=False):
    q=X(p);k=1 if B is M else .84;d=loft(p,[(1.43,.082*k,-.062,.078),(1.46,.068*k,-.055,.072),(h,.0635*k,-.050,.072)],2.05,o-.004);i=loft(p,[(1.40,.075*k,-.052,.070),(1.46,.058*k,-.046,.064),(1.60,.056*k,-.043,.066)],2.05,o-.0075,ends=False);d=np.maximum(np.maximum(d,-i),p[1]-h+.10*np.maximum(0,-p[2]-.02))
    if not stand:d=su(d,np.maximum(np.maximum(loft(p,[(1.425,.100*k,-.080,.086),(1.46,.078*k,-.062,.080),(h,.066*k,-.052,.074)],2.05,o-.003),-i),np.maximum(1.445+.55*np.maximum(0,.05-q[0])*(p[2]<0)*0-p[1]-.25*np.maximum(0,q[0]-.0)*(p[2]<0)*.4,p[1]-h)),.002)
    return np.maximum(d,-np.maximum(q[0]-.004-.5*np.maximum(0,p[1]-1.455),p[2]+.03))
def tie(p,B):
    z=zf(p[1],B)-.0145;y=p[1];w=np.interp(y,[1.02,1.05,1.40,1.44,1.462],[.0,.040,.018,.013,.018]).astype(f32);z=np.where(y>1.40,z-(y-1.40)*-.10,z);return np.maximum(np.maximum((np.abs(p[2]-z)-.0055),(np.abs(p[0])-w)*.8),np.maximum(1.02-y,y-1.466))
def hood(p,B):
    d=ball(p,(0,1.432,.085),(.115,.075,.062),0,.3);d=ss(d,ball(p,(0,1.490,.050),(.078,.060,.055)),.02);r=np.sqrt((np.hypot(p[0]/1.0,(p[2]-.018)*1.0)-.088)**2+(p[1]-1.445+.35*np.minimum(0,p[2]+.01))**2)-.019;return su(d,r,.02)-.005*(ridge(p[0]*15,p[1]*22,p[2]*18)-.6)
def cords(p,B):
    q=X(p);z=lambda y:float(zf(np.array([y]),B)[0]);return cap(q,(.030,1.425,-.088),(.034,1.30,z(1.30)-.040),.0045,.0045)
def pouch(p,B,o):d=torso(X(p),B,o);q=X(p);sh=np.maximum(np.maximum(q[0]-.105-.35*np.minimum(0,1.05-p[1]),np.abs(p[1]-1.005)-.085),p[2]+.02);return np.maximum(d,sh)
def puffer(p,B,fit):
    y=p[1];q=X(p);t,l=along(q,B);isA=S(.05,.0,arm(q,B))*S(.02,.10,t);u=np.where(isA>.5,t/.062,(1.46-y)/.074);b=np.abs(np.sin(np.pi*u))**.55*.011*np.where(isA>.5,.8,1);d=shirt(p,B,.018+fit,.90,.97,.012,.004)-b
    d=su(d,np.maximum(torso(q,B,.018),np.abs(y-.905)-.018),.004);c=loft(p,[(1.42,.115,-.085,.105),(1.46,.088,-.074,.094),(1.525,.080,-.070,.090)],2.1);c=np.maximum(c,-loft(p,[(1.45,.066,-.052,.074),(1.60,.066,-.054,.076)],2.1,ends=False));return su(d,np.maximum(c,p[1]-1.525),.008)
def sash(p,B,y,h,o):return belt(p,B,y,h,o)-.004*np.sin(p[1]*160+p[0]*9)
def knot(p,B,y):z=float(zf(np.array([y]),B)[0]);d=ball(p,(-.05,y,z-.040),(.022,.020,.012));return su(su(d,cap(p,(-.05,y,z-.038),(-.065,y-.26,z-.055),.011,.017),.01),cap(p,(-.05,y,z-.038),(-.030,y-.20,z-.056),.010,.015),.01)
def buckle(p,y,z,r=.030):a=np.sqrt((np.hypot(p[0],p[1]-y)-r*.72)**2+(p[2]-z)**2)-.0055;return su(a,ball(p,(0,y,z),(r*.42,r*.42,.007)),.003)
def fur(p,B):
    q=X(p);th=np.arctan2(p[0],p[2]);d=loft(p,[(1.375,.215,-.06,.135),(1.415,.205,-.075,.130),(1.455,.135,-.060,.112),(1.485,.085,-.02,.090)],2.2,.012);d=ss(d,loft(p,[(1.36,.05,-.2,.02),(1.42,.055,-.2,.02),(1.50,.068,-.2,.05)],2.2),.012);return d-.010*(vn(p[0]*60,p[1]*22,p[2]*60)-.45)-.007*vn(p[0]*130,p[1]*45,p[2]*130)
def zs(B,y,o):return float(zf(np.array([y]),B)[0])-o
def cuirass(p,B):
    q=X(p);d=torso(q,B,.022);d=su(d,ball(q,(.070,1.33,-.100),(.078,.060,.040)),.012)
    for y,w in((1.215,.05),(1.150,.052),(1.088,.050)):d=su(d,ball(q,(.036,y,-.118),(.034,.030,.022)),.006)
    d=ss(d,cap(p,(0,1.40,-.15),(0,1.05,-.150),.004,.004),.006);d=np.maximum(np.maximum(d,1.02-p[1]),p[1]-1.47);d=ss(d,ball(q,(.205,1.40,.0),(.050,.085,.085)),.006);d=ss(d,ball(q,(0,1.49,-.02),(.080,.045,.075)),.004);rim=np.abs(d)-.0;return d
def pauldron(p,B):
    q=X(p);d=1e3
    for i,(a,b,r) in enumerate(((.205,1.452,.092),(.228,1.405,.082),(.244,1.360,.072))):
        s=ball(q,(a-.006,b-.035,.006),(r*.80,r*.78,r*1.08),ARM*1.1);s=np.maximum(s,-(ball(q,(a-.006,b-.035,.006),(r*.80-.010,r*.78-.010,r*1.08-.010),ARM*1.1)));cut=(b-.045)-(q[1]+.25*(q[0]-a));s=np.maximum(s,cut);d=np.minimum(d,s) if i else s
    return np.maximum(d,.135-q[0])
def tasset(p,B):
    th=np.arctan2(p[0],-p[2]);k=7;f=np.abs(((th/np.pi*k)+100.5)%1-.5);y=p[1];lay=.010*(1-((y-.70)/.085)%1);d=loft(p,[(1.05,.170,-.128,.108),(.95,.195,-.140,.140),(.72,.235,-.175,.180),(.68,.238,-.178,.183)],2.2)+(-lay);i=loft(p,[(1.05,.150,-.108,.088),(.95,.178,-.123,.123),(.72,.215,-.155,.160),(.60,.22,-.16,.165)],2.2,ends=False);return np.maximum(np.maximum(d,-i),np.maximum((.030-f*.0-(.5-f)*.46)*1.0*S(1.0,.9,y)-.03*S(.9,1.0,y),.70+.05*(0.5-f)*0+.10*np.abs(.5-f)-.05-y))
def bracer(p,B):
    q=X(p);t,l=along(q,B);d=arm(q,B,.020,.020);d=d-.004*S(.03,.0,np.abs(t-.33))-.003*S(.02,.0,np.abs(t-l+.03));return np.maximum(np.maximum(d,.31-t),t-l+.012)
def greave(p,B):
    q=X(p);d=legs(q,B,.034);d=su(d,ball(q,(.097,.485,-.070),(.056,.060,.032)),.010);d=d-.003*(np.abs(np.sin(p[1]*60))<.12);return np.maximum(np.maximum(d,.11-p[1]),p[1]-.545)
def helm(p,B):
    q=X(p);d=ball(q,(0,1.690,.012),(.093,.094,.113));d=su(d,loft(p,[(1.50,.080,-.03,.108),(1.58,.086,-.06,.110),(1.69,.092,-.095,.122)],2.2),.01);i=su(ball(q,(0,1.684,.012),(.083,.086,.103)),loft(p,[(1.40,.074,-.2,.098),(1.58,.076,-.2,.100),(1.69,.082,-.09,.110)],2.2),.01);d=np.maximum(d,-i)
    x=q[0];y=p[1];eye=np.interp(y,[1.50,1.555,1.60,1.62,1.665,1.672],[.030,.030,.040,.060,.058,.0]).astype(f32);op=np.maximum(np.maximum(x-eye,p[2]+.02),y-1.672);nose=np.maximum(np.maximum(x-.0085,np.abs(p[2]+.100)-.008),np.maximum(1.612-y,y-1.70));d=ss(d,op,.004);d=np.maximum(d,1.515-y);d=np.minimum(d,nose)
    d=su(d,cap(p,(0,1.70,-.104),(0,1.790,.02),.007,.006),.004);d=su(d,cap(p,(0,1.790,.02),(0,1.72,.125),.006,.005),.004);d=su(d,np.maximum(ball(q,(0,1.690,.012),(.0975,.4,.1175)),np.abs(y-1.690)-.007),.002);return d
def wings(p,B):
    q=X(p);d=1e3
    for i in range(5):
        a=.10+i*.23;L=.185-.024*i;o=(.098,1.690-.006*i,.010+.012*i);e=(o[0]+.055+.010*i,o[1]+L*np.cos(a),o[2]+.02+L*np.sin(a)*.95);m=tuple((o[k]+e[k])/2+(.010 if k==0 else 0) for k in range(3));s=su(cap(q,o,m,.012,.0135),cap(q,m,e,.0135,.002),.004);d=np.minimum(d,s) if i else s
    return su(d,ball(q,(.096,1.690,.015),(.012,.022,.026)),.004)
def spear(p,B):
    x,z=B.wr[0]+.042,-.060;return cap(p,(x,.03,z),(x,2.10,z),.0125,.0125)
def spearhead(p,B):
    x,z=B.wr[0]+.042,-.060;y=p[1];w=np.interp(y,[2.10,2.14,2.17,2.26,2.48],[.018,.016,.050,.042,.0]).astype(f32);return np.maximum(np.maximum(np.abs(p[0]-x)/1.0+np.abs(p[2]-z)*2.4-w,2.09-y),y-2.48)*.55
def pack_(p,B):
    d=(((np.abs(p[0])/.150)**4+(np.abs(p[1]-1.20)/.205)**4+(np.abs(p[2]-.180)/.078)**4+1e-9)**.25-1)*.078;d=su(d,(((np.abs(p[0])/.105)**4+(np.abs(p[1]-1.12)/.095)**4+(np.abs(p[2]-.262)/.028)**4+1e-9)**.25-1)*.028,.008);q=X(p)
    s=np.maximum(np.maximum(torso(q,B,.036),-torso(q,B,.016)),np.abs(q[0]-.095-.46*np.maximum(0,1.32-p[1]))-.020);s=np.maximum(s,1.09-p[1]);return su(d,s,.01)-.002*vn(p[0]*40,p[1]*40,p[2]*40)
def bag(p,B):
    c=(-.262,.80,.0);d=(((np.abs(p[0]-c[0])/.048)**3.4+(np.abs(p[1]-c[1])/.105)**3.4+(np.abs(p[2]-c[2])/.145)**3.4+1e-9)**(1/3.4)-1)*.048;d=d+.10*np.maximum(0,p[1]-c[1])*np.abs(p[2])
    for z in(-.05,.05):d=su(d,cap(p,(c[0]+.01,.89,z),(-.165,1.475-.02,z*.35+.005),.0062,.0062),.004)
    return d
def satchel(p,B):
    d=(((np.abs(p[0]+.235)/.042)**4+(np.abs(p[1]-.86)/.115)**4+(np.abs(p[2]-.03)/.155)**4+1e-9)**.25-1)*.042;q=torso(X(p),B,.034);n=np.array([.62,-.55,0]);n/=np.linalg.norm(n);u=(p[0]*np.cos(.86)-(p[1]-1.18)*np.sin(.86)*-1*-1);s=np.maximum(np.maximum(q,-torso(X(p),B,.018)),np.abs((p[0]+.02)*.80-(p[1]-1.20)*.60)-.017);return su(d,s,.01)
def glasses(p,B):
    q=X(p);z=-.0985;d=np.sqrt((((np.abs(q[0]-.0325)/.0225)**3+(np.abs(p[1]-1.639)/.0175)**3+1e-9)**(1/3)-1)**2*.0175**2+(p[2]-z-.9*q[0]**2*4)**2)-.0021;d=np.minimum(d,cap(q,(0,1.644,z-.001),(.012,1.643,z),.0018,.0018));return np.minimum(d,cap(q,(.055,1.643,z+.012),(.0785,1.644,.010),.0020,.0020))
def lens(p,B):q=X(p);z=-.0985+.9*q[0]**2*4;return np.maximum((((np.abs(q[0]-.0325)/.0222)**3+(np.abs(p[1]-1.639)/.0172)**3+1e-9)**(1/3)-1)*.0172,np.abs(p[2]-z)-.0011)
def scarf(p,B):
    k=1 if B is M else .92;d=np.sqrt((np.hypot(p[0]*.95,(p[2]-.012))-.072*k)**2+((p[1]-1.480)*.62)**2)-.021;z=zs(B,1.34,.030);d=su(d,cap(p,(.030,1.455,-.075),(.045,1.20,z+.0),.026,.030),.02);d=np.maximum(d,1.15-p[1]);return d-.006*(ridge(p[0]*18,p[1]*30,p[2]*18)-.6)
def phone(p,B):x,y,z=B.wr[0]+.045,B.wr[1]-.088,B.wr[2]-.010;R=ARM;a=(p[0]-x)*np.cos(R)+(p[1]-y)*np.sin(R);b=-(p[0]-x)*np.sin(R)+(p[1]-y)*np.cos(R);return np.maximum(np.maximum(np.abs(a)-.0055,np.abs(b)-.036),np.abs(p[2]-z+.012)-.074)
def cup(p,B):x,y,z=B.wr[0]+.075,B.wr[1]-.070,B.wr[2]-.01;return np.maximum(np.hypot(p[0]-x,p[1]-y)-.034-.10*(-(p[2]-z)),np.abs(p[2]-z)-.058)
def circlet(p,B):q=X(p);d=skull(q,B)-.014;return su(np.maximum(d,np.abs(p[1]-1.700-.10*p[2])-.0065),ball(p,(0,1.703,-.100),(.011,.014,.007)),.003)
Bm=((-.5,.70,-.24),(.5,1.56,.26));HB=((-.135,1.37,-.17),(.135,1.86,.17));TB=lambda y:((-.5,y-.03,-.30),(.5,1.56,.30))
C=lambda fn,r,k,box,h,t:(fn,r,k,box,h,t)
def dressrows(B,L,w=.0):return [(1.06,.128,-.100,.076),(1.0,.152,-.108,.098),(.92,.186,-.122,.134),(.80,.205+w*.3,-.140-w*.3,.150+w*.3),(.60,.225+w*.6,-.160-w*.6,.170+w*.6),(L,.238+w,-.178-w,.186+w)]
P={}
for B,b in((M,'m'),(F,'f')):
    P['head_'+b]=(B,[C(head,0,'head',((-.13,1.41,-.15),(.13,1.79,.14)),.0019,3600)])
    P['hand_'+b]=(B,[C(lambda p,B:np.maximum(su(arm(X(p),B),hand(X(p),B),.010),.455-along(X(p),B)[0]),0,'top',((-.50,.66,-.12),(.50,1.12,.12)),.0028,1500)])
    P['arm_'+b]=(B,[C(lambda p,B:np.maximum(su(arm(X(p),B),hand(X(p),B),.010),.12-along(X(p),B)[0]),0,'top',((-.50,.66,-.12),(.50,1.42,.12)),.0028,2100)])
    P['leg_'+b]=(B,[C(lambda p,B:np.maximum(np.maximum(legs(X(p),B),.045-p[1]),p[1]-(.86 if B is M else .70)),0,'leg',((-.24,.02,-.16),(.24,.90,.18)),.004,900)])
    P['pack_'+b]=(B,[C(pack_,70,'torso',((-.22,.9,-.22),(.22,1.52,.32)),.006,900)]);P['satchel_'+b]=(B,[C(satchel,71,'torso',((-.32,.70,-.24),(.25,1.50,.24)),.006,700)])
    P['scarf_'+b]=(B,[C(scarf,24,'torso',((-.14,1.12,-.20),(.14,1.56,.13)),.005,700)]);P['cloak_'+b]=(B,[C(cloak,25,'cape',((-.42,.05,-.10),(.42,1.52,.36)),.009,1700),C(fur,26,'torso',((-.27,1.32,-.13),(.27,1.52,.19)),.0055,900)])
    P['phone_'+b]=(B,[C(phone,72,'handR',((.33,.74,-.14),(.50,.92,.12)),.003,40)])
hairs=dict(short=(H_short,1500),part=(H_part,1500),curl=(H_curl,1900),long=(H_long,1900),wavy=(H_wavy,2100),bob=(H_bob,1600),pony=(H_pony,1600),bun=(H_bun,1500),braid=(H_braid,2300),afro=(H_afro,1700),mane=(H_mane,1900))
for n,(fn,t) in hairs.items():
    B=M if n in('short','part','mane') else F;P['h_'+n]=(B,[C(fn,41 if n in('curl','afro') else 40,'hair',((-.17,1.17,-.17),(.17,1.86,.22)),.0030,t)])
P['h_cap']=(M,[C(cap_,42,'hair',((-.13,1.60,-.22),(.13,1.82,.16)),.003,800),C(lambda p,B:np.maximum(H_short(p,B),p[1]-1.705),40,'hair',((-.13,1.52,-.13),(.13,1.75,.15)),.003,700)])
P['h_beanie']=(M,[C(beanie,43,'hair',((-.13,1.60,-.14),(.13,1.84,.16)),.003,1000),C(lambda p,B:np.maximum(H_short(p,B),p[1]-1.700),40,'hair',((-.13,1.52,-.13),(.13,1.75,.15)),.003,600)])
P['h_hijab']=(F,[C(hijab,45,'hair',((-.20,1.30,-.17),(.20,1.84,.18)),.004,1500)])
P['beard']=(M,[C(lambda p,B:beard(p,B,0),44,'head',((-.10,1.50,-.14),(.10,1.66,.03)),.0024,800)]);P['longbeard']=(M,[C(lambda p,B:beard(p,B,1),44,'head',((-.10,1.38,-.15),(.10,1.66,.03)),.0026,1000)])
P['glasses']=(M,[C(glasses,73,'head',((-.09,1.61,-.115),(.09,1.67,.03)),.0016,700),C(lens,74,'head',((-.06,1.615,-.105),(.06,1.665,-.07)),.0016,120)]);P['circlet']=(M,[C(circlet,60,'head',((-.12,1.66,-.13),(.12,1.74,.15)),.0028,500)])
# the city: tops
P['m_tee']=(M,[C(lambda p,B:shirt(p,B,.014,.86,.36,.014,.008,.012,loose=.012),10,'top',Bm,.0048,2300)])
P['m_shirt']=(M,[C(lambda p,B:shirt(p,B,.013,.84,.96,.012,.009,.004,loose=.012),11,'top',Bm,.0048,2700),C(lambda p,B:collar(p,B),11,'torso',((-.13,1.40,-.13),(.13,1.53,.13)),.003,450)])
P['m_hoodie']=(M,[C(lambda p,B:np.minimum(shirt(p,B,.024,.90,.95,.016,.012,loose=.004,neckr=.07),su(pouch(p,B,.036),1e3,.001)),12,'top',Bm,.0048,2500),C(hood,12,'torso',((-.16,1.33,-.13),(.16,1.53,.18)),.0045,800),C(cords,75,'torso',((-.05,1.27,-.18),(.05,1.45,-.06)),.0025,100)])
P['m_suit']=(M,[C(lambda p,B:jacket(p,B,.021,.80,.060,1.13),13,'top',Bm,.0045,2900),C(inner,14,'torso',((-.2,1.0,-.16),(.2,1.5,.03)),.004,500),C(lambda p,B:collar(p,B),14,'torso',((-.13,1.40,-.13),(.13,1.53,.13)),.003,400),C(tie,15,'torso',((-.05,1.0,-.18),(.05,1.48,-.04)),.0028,200)])
P['m_coat']=(M,[C(lambda p,B:jacket(p,B,.032,.56,.055,1.18,.055,.05,.002,.009,loose=.02,flare=.004),16,'top',TB(.53),.0052,3000),C(lambda p,B:inner(p,B,.014),17,'torso',((-.2,1.0,-.17),(.2,1.5,.03)),.004,450),C(lambda p,B:collar(p,B,.012,1.515,True),17,'torso',((-.13,1.40,-.13),(.13,1.53,.13)),.003,300)])
P['m_puffer']=(M,[C(lambda p,B:puffer(p,B,0),18,'top',Bm,.0048,3400)]);P['f_puffer']=(F,[C(lambda p,B:puffer(p,B,-.002),18,'top',Bm,.0048,3200)])
P['f_tee']=(F,[C(lambda p,B:shirt(p,B,.008,.90,.30,.010,.005,.004,neckr=.070),10,'top',Bm,.0046,2200)])
P['f_sweater']=(F,[C(lambda p,B:shirt(p,B,.021,.88,.99,.012,.012,.004,loose=.010,neckr=.074),19,'top',Bm,.0048,2600)])
P['f_blouse']=(F,[C(lambda p,B:shirt(p,B,.012,.93,.95,.012,.010,.010,loose=.012,neckr=.066,vneck=.10),20,'top',Bm,.0046,2600)])
P['f_blazer']=(F,[C(lambda p,B:jacket(p,B,.017,.83,.055,1.15,.038,.03,a=.006),13,'top',Bm,.0045,2800),C(lambda p,B:shirt(p,B,.006,1.02,.1,None,.003,neckr=.076,vneck=.03)*1.0,14,'torso',((-.2,1.0,-.18),(.2,1.5,.03)),.004,450)])
P['f_coat']=(F,[C(lambda p,B:jacket(p,B,.024,.52,.052,1.16,.055,.035,.002,.008)-.045*S(.95,.55,p[1])*(p[1]<.95),16,'top',TB(.50),.0052,3000),C(lambda p,B:inner(p,B,.010),17,'torso',((-.2,1.0,-.18),(.2,1.5,.03)),.004,400),C(lambda p,B:belt(p,B,1.09,.022,.034),21,'torso',((-.2,1.04,-.17),(.2,1.14,.14)),.004,300),C(lambda p,B:knot(p,B,1.09),21,'torso',((-.12,.78,-.20),(.02,1.13,-.08)),.004,200)])
P['f_dress']=(F,[C(lambda p,B:su(np.maximum(shirt(p,B,.008,1.02,.28,.012,.006,.006,neckr=.078),-9.+0*p[1]),skirt_(p,B,dressrows(B,.50),.012),.010),22,'top',TB(.46),.0052,2900)])
# legs and shoes
P['m_jeans']=(M,[C(lambda p,B:trousers(p,B,.013,.045,.008,.010),30,'leg',((-.25,.02,-.18),(.25,1.03,.19)),.0048,1900)])
P['f_jeans']=(F,[C(lambda p,B:trousers(p,B,.006,.075,.005,.0),30,'leg',((-.25,.04,-.17),(.25,1.03,.18)),.0045,1700)])
P['m_shorts']=(M,[C(lambda p,B:trousers(p,B,.020,.50,.007,.012),31,'leg',((-.27,.47,-.19),(.27,1.03,.20)),.005,1000)])
P['f_skirt']=(F,[C(lambda p,B:np.maximum(skirt_(p,B,[(1.03,.142,-.104,.092),(.95,.172,-.112,.126),(.85,.190,-.126,.140),(.70,.200,-.140,.150),(.55,.205,-.148,.156)],.006,9),p[1]-1.03),32,'skirt',((-.27,.50,-.22),(.27,1.06,.23)),.005,1000)])
for n,st in(('sneak','sneak'),('dress','dress'),('boot','boot')):P['s_'+n]=(M,[C(lambda p,B,st=st:shoe(p,B,st),{'sneak':50,'dress':51,'boot':52}[n],'foot',((-.19,-.01,-.23),(.19,.42 if n=='boot' else .14,.14)),.0036,1300)])
P['s_fboot']=(F,[C(lambda p,B:shoe(p,B,'boot'),52,'foot',((-.18,-.01,-.21),(.18,.40,.14)),.0036,1000)]);P['s_fsneak']=(F,[C(lambda p,B:shoe(p,B,'sneak'),50,'foot',((-.18,-.01,-.21),(.18,.14,.14)),.0032,1250)]);P['s_heel']=(F,[C(lambda p,B:shoe(p,B,'heel'),51,'foot',((-.16,-.01,-.19),(.16,.12,.13)),.0030,900)])
P['bag']=(F,[C(bag,71,'torso',((-.33,.66,-.17),(-.10,1.50,.17)),.005,700)])
# Asgard
P['a_tunic']=(M,[C(lambda p,B:su(np.maximum(shirt(p,B,.020,1.0,.97,.014,.010,.008,loose=.0,vneck=.07),-9.+0*p[1]),skirt_(p,B,[(1.08,.172,-.130,.104),(1.0,.186,-.136,.132),(.85,.220,-.152,.180),(.60,.248,-.184,.200)],.010,9),.012),80,'top',TB(.56),.0052,2900),C(lambda p,B:belt(p,B,1.075,.021,.030),53,'torso',((-.23,1.03,-.18),(.23,1.12,.15)),.004,300),C(lambda p,B:buckle(p,1.075,zs(B,1.075,.034)),60,'torso',((-.05,1.03,-.18),(.05,1.12,-.11)),.0026,220),C(lambda p,B:cap(p,(.10,1.065,zs(B,1.07,.016)),(.112,.78,zs(B,1.07,.060)),.015,.013)-0.0,53,'torso',((.06,.74,-.21),(.15,1.10,-.09)),.004,120)])
P['a_jerkin']=(M,[C(lambda p,B:np.maximum(shirt(p,B,.013,1.0,.97,.012,.010),-9.+0*p[1]),81,'top',TB(1.0),.0052,2000),C(lambda p,B:np.maximum(su(np.maximum(ss(shirt(p,B,.028,1.0,.12,None,.004,vneck=.09,neckr=.075),ball(X(p),(.235,1.40,0),(.045,.10,.09)),.006),-9.+0*p[1]),skirt_(p,B,[(1.08,.180,-.138,.112),(1.0,.194,-.144,.140),(.85,.226,-.160,.186),(.70,.242,-.178,.200)],.006,8),.012),0*p[0]-1),82,'top',TB(.66),.0052,2100),C(lambda p,B:belt(p,B,1.075,.024,.038),54,'torso',((-.24,1.03,-.19),(.24,1.12,.16)),.004,300),C(lambda p,B:buckle(p,1.075,zs(B,1.075,.042),.034),60,'torso',((-.05,1.02,-.19),(.05,1.13,-.12)),.0026,220),C(bracer,54,'top',((-.45,.88,-.09),(.45,1.20,.10)),.004,500)])
P['a_robe']=(M,[C(lambda p,B:np.maximum(su(np.maximum(shirt(p,B,.024,1.0,.95,.022,.012,.040,vneck=.12),-9.+0*p[1]),skirt_(p,B,[(1.08,.176,-.134,.106),(.95,.198,-.142,.140),(.60,.232,-.172,.182),(.06,.285,-.215,.235)],.014,12),.012),0*p[0]-1),83,'top',TB(.02),.0062,3300),C(lambda p,B:inner(p,B,.014,1.2),84,'torso',((-.2,1.18,-.17),(.2,1.5,.03)),.004,300),C(lambda p,B:sash(p,B,1.08,.036,.033),85,'torso',((-.23,1.02,-.19),(.23,1.14,.15)),.004,400),C(lambda p,B:knot(p,B,1.07)-.003,85,'torso',((-.12,.75,-.21),(.02,1.12,-.09)),.004,220)])
P['a_gown']=(F,[C(lambda p,B:su(np.maximum(shirt(p,B,.010,1.0,.97,.018,.008,.034,neckr=.082),-9.+0*p[1]),skirt_(p,B,[(1.06,.136,-.108,.084),(1.0,.158,-.114,.104),(.92,.188,-.128,.138),(.60,.232,-.172,.186),(.05,.300,-.235,.262)],.016,12),.012),86,'top',TB(.01),.0062,3400),C(lambda p,B:su(belt(p,B,1.085,.012,.020),np.maximum(np.maximum(torso(X(p),B,.022),np.abs(p[0])-.10*(1.10-np.abs(p[1]-1.085)*9)+.09),p[2]+.02),.003),60,'torso',((-.19,1.03,-.17),(.19,1.14,.13)),.0035,400)])
P['a_apron']=(F,[C(lambda p,B:su(np.maximum(shirt(p,B,.009,1.0,.97,.013,.010,.004,neckr=.074),-9.+0*p[1]),skirt_(p,B,[(1.06,.134,-.106,.082),(1.0,.156,-.112,.102),(.92,.184,-.126,.136),(.60,.222,-.162,.176),(.10,.262,-.205,.225)],.010,11),.012),81,'top',TB(.06),.0062,2700),C(lambda p,B:np.maximum(np.maximum(su(np.maximum(torso(X(p),B,.020),1.03-p[1]),skirt_(p,B,[(1.06,.146,-.118,.094),(1.0,.170,-.124,.114),(.92,.198,-.138,.148),(.60,.238,-.178,.192),(.24,.268,-.210,.230)],.012,11),.012),p[1]-1.345-.09*S(.030,.0,np.abs(X(p)[0]-.085))),.24-p[1]),87,'top',TB(.22),.0060,2300),C(lambda p,B:ball(X(p),(.085,1.352,zs(B,1.352,.030)),(.020,.024,.010)),60,'torso',((-.12,1.32,-.18),(.12,1.39,-.08)),.003,160),C(lambda p,B:belt(p,B,1.085,.013,.030),53,'torso',((-.2,1.05,-.18),(.2,1.12,.14)),.004,260)])
P['a_guard']=(M,[C(lambda p,B:shirt(p,B,.014,.62,.97,.010,.005)-.03*S(.95,.62,p[1])*(p[1]<.95),90,'top',TB(.58),.0055,1900),C(cuirass,91,'torso',((-.25,.98,-.19),(.25,1.5,.16)),.0042,2000),C(pauldron,92,'shoulder',((-.34,1.26,-.14),(.34,1.50,.14)),.0040,1500),C(tasset,91,'skirt',((-.29,.60,-.22),(.29,1.09,.23)),.0048,1500),C(lambda p,B:belt(p,B,1.035,.020,.032),54,'torso',((-.23,.99,-.18),(.23,1.08,.16)),.004,260),C(lambda p,B:buckle(p,1.035,zs(B,1.035,.040),.040),92,'torso',((-.06,.97,-.19),(.06,1.10,-.11)),.0028,260),C(bracer,92,'top',((-.45,.88,-.09),(.45,1.20,.10)),.0038,700)])
P['a_helm']=(M,[C(helm,91,'head',((-.13,1.49,-.14),(.13,1.83,.16)),.0030,2200),C(wings,92,'head',((-.24,1.62,-.05),(.24,1.92,.30)),.0034,1500)])
P['a_greave']=(M,[C(greave,91,'leg',((-.21,.08,-.12),(.21,.57,.15)),.004,1300)])
P['a_spear']=(M,[C(spear,76,'held',((.34,0,-.10),(.48,2.14,-.02)),.0045,160),C(spearhead,77,'held',((.33,2.06,-.10),(.48,2.51,-.02)),.0035,200)])
# ---- meshing ----
def coarse(v,t,n,tol):
    """fewer triangles; hurried thinning can swallow a whole hand, so nothing may shrink by more than tol"""
    best=None;g=np.random.default_rng(1)
    for k in range(20):
        a=fs.simplify((v+g.normal(0,1e-5*(1+k),v.shape)).astype(f32),t,target_count=n,agg=(7,5,4,3)[k%4])
        for _ in range(3):
            if len(a[1])>n*1.2:a=fs.simplify(a[0],a[1],target_count=n,agg=5)
        e=max(np.abs(a[0].min(0)-v.min(0)).max(),np.abs(a[0].max(0)-v.max(0)).max())/tol;q=max(len(a[1])/n/1.25,1)+max(e,1)*2
        if best is None or q<best[0]:best=(q,a)
        if q<=3:break
    return best[1]
def mesh(fn,B,box,h,target):
    lo,hi=box;lo=tuple(l+h*j for l,j in zip(lo,(.371,.283,.419)));ax=[np.arange(l,u+h,h,dtype=f32) for l,u in zip(lo,hi)];n=len(ax[0]);D=[]
    for i in range(0,n,48):D.append(np.broadcast_to(fn(np.stack(np.meshgrid(ax[0][i:i+48],ax[1],ax[2],indexing='ij')),B),(len(ax[0][i:i+48]),len(ax[1]),len(ax[2]))).astype(f32))
    d=np.concatenate(D);v,t,_,_=marching_cubes(d,0,spacing=(h,)*3);v=(v+np.array(lo)).astype(f32);full=len(t);v,t=coarse(v,t.astype(np.int32),int(target),h*3) if full>target else (v,t)
    g=lambda q:fn(q.astype(f32),B);p=v.T.astype(f32)[:,:,None];e=max(.0016,h*.55);O=np.eye(3,dtype=f32)*e;N=np.stack([(g(p+o[:,None,None])-g(p-o[:,None,None]))[:,0] for o in O],1);N/=np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (f*N[t[:,0]]).sum()<0:t=t[:,::-1];f=-f
    fl=np.linalg.norm(f,axis=1,keepdims=True)+1e-12;gn=np.zeros_like(N);np.add.at(gn,t.ravel(),np.repeat(f/fl,3,0));gn/=np.maximum(np.linalg.norm(gn,axis=1,keepdims=True),1e-9);bad=(gn*N).sum(1)<.2;N[bad]=gn[bad]
    ao=np.ones(len(v))
    for r,w in((.012,.45),(.035,.55)):q=(v+N*r).T.astype(f32)[:,:,None];ao-=w*np.clip(1-np.maximum(g(q)[:,0],0)/r,0,1)
    return v,N,t,np.clip(ao,0,1),g,full
KIND=dict(torso=0,leg=1,top=2,head=3,hair=3,skirt=4,cape=5,foot=1,handR=2,shoulder=2,held=6)
def weights(v,B,how):
    q=v.T.copy();q[0]=np.abs(q[0]);y=q[1];n=len(v);k=np.full(n,KIND[how]);a=np.zeros(n);b=np.zeros(n);low=S(1.0,.80,y)
    if how in('torso','top','shoulder'):
        if how!='torso':
            t,l=along(q,B);dt=arm(q[:,:,None],B)[:,0]-torso(q[:,:,None],B)[:,0];near=np.where(t>l-.02,((q[0]>B.wr[0]-.07)&(y>.70))*1.,S(.045,-.005,dt));a=S(-.06,.08,t)*near*S(-.045,.03,q[0]-B.sh[0]+np.maximum(0,t)*.8);b=S(B is M and .235 or .225,.325,t)
            if how=='shoulder':a=S(.12,.24,q[0])*.55;b=b*0
        lo=(y<1.0)&(a<.02);k[lo]=4;a=np.where(lo,low,a);b=np.where(lo,0,b);k[(k==2)&(a<.004)]=0
        if how=='torso':k[~lo]=0
    elif how in('leg','foot'):a=low*np.where(y>.70,S(-.002,.045,q[0]+.10*S(.86,.70,y)),1);b=S(.56,.42,y);mid=y>.80;k[mid]=4;a=np.where(mid,low,a)
    elif how=='skirt':a=low;b=S(.56,.2,y)
    elif how in('head','hair'):a=S(1.42,1.55,y)
    elif how=='cape':a=S(1.42,.4,y)
    elif how=='held':v[:,0]-=B.wr[0]+.042;v[:,2]+=.060
    elif how=='handR':a[:]=1;b[:]=1
    return np.stack([k*1.,a*255,b*255],1)
def build(name):
    B,parts=P[name];out=[];gs=[];full=0
    for fn,r,how,box,h,t in parts:v,N,T_,ao,g,fu=mesh(fn,B,box,h,t);full+=fu;out.append([v,N,T_,ao,r,weights(v,B,how)]);gs.append(g)
    # nothing hides behind another part of the same piece
    for i,o in enumerate(out):
        hid=np.zeros(len(o[0]),bool)
        for j,g in enumerate(gs):
            if j!=i:hid|=g(o[0].T[:,:,None])[:,0]<-.005
        T_=o[2][~hid[o[2]].all(1)];u=np.unique(T_);m=np.zeros(len(o[0]),int);m[u]=np.arange(len(u));out[i]=[o[0][u],o[1][u],m[T_],o[3][u],o[4],o[5][u]]
    V=np.concatenate([o[0] for o in out]);N=np.concatenate([o[1] for o in out]);c=np.cumsum([0]+[len(o[0]) for o in out]);T_=np.concatenate([o[2]+c[i] for i,o in enumerate(out)]);A=np.concatenate([o[3] for o in out]);R=np.concatenate([np.full(len(o[0]),o[4]) for o in out]);W=np.concatenate([o[5] for o in out])
    np.savez(f'{OUT}/{name}.npz',v=V,n=N,t=T_,ao=A,r=R,w=W);return f'{name}: {full} -> {len(T_)} triangles, {len(V)} points'
def job(n):
    import time,traceback;s=time.time()
    try:return build(n)+f' {time.time()-s:.0f}s'
    except Exception:return n+' FAILED '+traceback.format_exc()[-600:]
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True);names=sys.argv[1:] or list(P)
    from multiprocessing import Pool
    with Pool(4) as pool:
        for r in pool.imap_unordered(job,names):print(r,flush=True)
