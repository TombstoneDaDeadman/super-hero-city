# The bones of Hela's dead and of her reaper form: python3 sculpt_risen.py > nothing, writes ../site/js/risen-data.js
# Every piece is a distance field, meshed, thinned out and packed with a material number (k) and how much light reaches it (a).
# Metres, a person of 1.8 m, looking along -z, the right side at +x. Limbs hang down from their joint at the origin.
import numpy as np, json, base64, gzip, sys
from skimage.measure import marching_cubes
import fast_simplification as fs
A=np.array
def smin(a,b,k): h=np.clip(.5+.5*(b-a)/k,0,1); return b+(a-b)*h-k*h*(1-h)
def smax(a,b,k): return -smin(-a,-b,k)
def ell(p,c,r):
    r=A(r); q=(p-A(c))/r; k0=np.linalg.norm(q,axis=-1); k1=np.linalg.norm(q/r,axis=-1); return k0*(k0-1)/np.maximum(k1,1e-6)
def cap(p,a,b,ra,rb=None):
    a,b=A(a,float),A(b,float); rb=ra if rb is None else rb; d=b-a; h=np.clip(((p-a)@d)/(d@d),0,1); return np.linalg.norm(p-a-h[...,None]*d,axis=-1)-(ra+(rb-ra)*h)
def chain(p,L,r,k=.004):
    r=[r]*len(L) if np.isscalar(r) else r; o=None
    for i in range(len(L)-1):
        d=cap(p,L[i],L[i+1],r[i],r[i+1]); o=d if o is None else smin(o,d,k)
    return o
def box(p,c,h,r=0):
    q=np.abs(p-A(c))-A(h)+r; return np.linalg.norm(np.maximum(q,0),axis=-1)+np.minimum(q.max(-1),0)-r
def curve(L,n=24):
    L=A(L,float); t=np.linspace(0,len(L)-1,n); o=[]
    for u in t:
        i=min(int(u),len(L)-2); f=u-i; p0=L[max(i-1,0)]; p1=L[i]; p2=L[i+1]; p3=L[min(i+2,len(L)-1)]
        o.append(.5*(2*p1+(p2-p0)*f+(2*p0-5*p1+4*p2-p3)*f*f+(3*p1-p0-3*p2+p3)*f**3))
    return A(o)
def mir(p): q=p.copy(); q[...,0]=np.abs(q[...,0]); return q
class U:
    """a union that remembers which material is nearest"""
    def __init__(s): s.d=None; s.k=None
    def add(s,d,k=0,sm=0):
        if s.d is None: s.d=d; s.k=np.full(d.shape,k,np.uint8); return s
        s.k=np.where(d<s.d,k,s.k); s.d=smin(s.d,d,sm) if sm else np.minimum(s.d,d); return s
    def cut(s,d,sm=.004): s.d=smax(s.d,-d,sm); return s
# materials: 0 bone, 1 iron, 2 cloth, 3 leather and wood, 5 the light in the eyes
def skull(p,scary=0):
    """origin: where it sits on the neck. scary: the reaper's, longer in the jaw, deeper eyes, cracked"""
    u=U(); q=mir(p); s=scary
    u.add(ell(p,(0,.135,.012),(.074,.080,.094)))
    u.add(ell(p,(0,.085,-.050),(.050,.060,.045)),0,.02)
    u.add(cap(q,(.012,.128,-.080),(.052,.120,-.066),.011,.012),0,.010)            # brow
    u.add(chain(q,[(.040,.076,-.074),(.062,.082,-.052),(.068,.092,-.010),(.066,.100,.020)],[.013,.012,.007,.008]),0,.008) # cheekbone
    u.add(cap(p,(0,.050,-.066),(0,.075,-.060),.032,.030),0,.014)                    # upper jaw
    u.add(cap(p,(0,.108,-.092),(0,.090,-.103),.008,.007),0,.008)                    # nose bone
    u.cut(ell(q,(.066,.135,-.052),(.012,.040,.036)),.012)                           # temples
    dj=-.012*s
    jaw=chain(q,[(.060,.075,.010),(.056,.030+dj,.004),(.040,.008+dj,-.040),(.016,-.004+dj*1.6,-.076),(0,-.005+dj*1.6,-.080)],[.010,.012,.012,.013,.013],.01)
    u.add(jaw,0)
    u.cut(ell(q,(.032,.102,-.098),(.0215,.0190+.003*s,.034)),.005)                  # eyes
    if s: u.cut(cap(q,(.046,.112,-.092),(.060,.122,-.080),.008),.006)
    u.cut(cap(q,(.006,.072,-.104),(.001,.090,-.108),.0085,.005),.004)               # nose
    for i in range(6):                                                             # teeth
        a=.13+i*.25; x=.034*np.sin(a); z=-.062-.036*np.cos(a); r=.0052 if i<4 else .0062
        u.add(cap(q,(x,.030,z),(x*.98,.047,z+.004),r*.72,r),4,.0015)
        u.add(cap(q,(x*.94,.024+dj*.7,z+.004),(x*.92,.006+dj*.8,z+.008),r*.70,r),4,.0015)
    if s:
        for a,b in [((.02,.21,-.03),(.045,.15,-.06)),((.045,.15,-.06),(.035,.12,-.085)),((-.05,.20,.01),(-.062,.13,.0)),((-.03,.205,-.04),(-.05,.20,.01))]: u.cut(cap(p,a,b,.0035,.0025),.003)
    e=ell(q,(.032,.102,-.078),(.0085,.0085,.0085)); u.add(e,5)
    return u
def ribs(p,s=0,n=9):
    """the trunk above the hip joints (y 0 is the middle of the hips)"""
    u=U(); q=mir(p); cy=lambda y:.045+.035*np.sin((y-.10)*5.2)                                        # the spine's curve
    for i in range(17):
        y=.10+i*.0275; c=(0,y,cy(y)); r=.0165-.0004*i
        u.add(ell(p,c,(r*1.15,.0118,r)),0); u.add(cap(p,(0,y,cy(y)+.012),(0,y-.012,cy(y)+.036),.0055,.004),0,.004)
    u.add(chain(p,[(0,y,cy(y)) for y in np.linspace(.09,.56,12)],.0095),0,.003)
    top=.505
    for i in range(n):
        y=top-i*.036; w=[.062,.090,.108,.120,.127,.130,.127,.120,.108][i]; z1=-.075-.012*i if i<6 else -.12+.02*(i-6); drop=.030+.011*i
        if s and i in(3,): pass
        end=[.020,.022,.024,.026,.030,.036][i] if i<6 else [.050,.074,.095][i-6]
        L=curve([(.012,y,cy(y)),(w*.62,y+.012,cy(y)+.040),(w,y-.012-drop*.3,.012),(w*.90,y-drop*.75,-.055),(end,y-drop*(.95 if i<6 else 1.05),z1)],14)
        u.add(chain(q,L,[.0078]*14,.003),0,.006)
    u.add(chain(p,[(0,.490,-.074),(0,.42,-.105),(0,.345,-.128),(0,.31,-.130)],[.015,.0135,.013,.006]),0,.006)   # breastbone
    u.add(chain(q,curve([(.012,.500,-.074),(.07,.520,-.072),(.12,.515,-.030),(.165,.525,.010)],10),.0088),0,.006)  # collarbone
    sc=ell(q,(.098,.440,.082),(.046,.075,.010)); u.add(sc,0); u.add(chain(q,[(.055,.475,.096),(.12,.505,.070),(.170,.520,.018)],[.007,.008,.012]),0,.008)
    return u
def hips(u,p):
    q=mir(p); u.add(ell(p,(0,.045,.050),(.045,.055,.022)),0,.01)
    b=ell(q,(.085,.055,.022),(.055,.070,.040)); b=smax(b,-ell(q,(.075,.070,-.018),(.055,.075,.030)),.01); u.add(b,0,.012)
    u.add(chain(q,[(.085,-.005,.005),(.050,-.045,-.010),(.012,-.030,-.035),(0,-.030,-.035)],[.022,.014,.012,.012]),0,.012); u.add(ell(q,(.090,.0,.0),(.026,.026,.026)),0,.008); return u
def rag(p):
    """what is left of a tunic: a belt, and torn cloth in front and behind"""
    u=U(); r=np.sqrt((p[...,0]/.150)**2+((p[...,2]-.010)/.100)**2); a=np.arctan2(p[...,0]/.150,-(p[...,2]-.010)/.100); y=p[...,1]
    belt=np.maximum(np.abs(r-1)*.10-.008,np.abs(y-.085)-.020); u.add(belt,3); u.add(box(p,(0,.085,-.098),(.026,.024,.008),.004),1)
    hem=-.30+.10*np.sin(a*3.1+.6)+.06*np.sin(a*8.3+1)+.03*np.sin(a*17); wave=1+.10*np.clip((.08-y)*3,0,1.6)+(.035+.05*np.clip(.08-y,0,.4))*np.sin(a*9)
    c=np.maximum(np.abs(r-wave)*.10-.0065,np.maximum(hem-y,y-.085)); c=np.maximum(c,(.16-np.abs(np.cos(a)))*.10); u.add(c*.8,2); return u
def humerus(p,L=.285):
    u=U(); u.add(chain(p,[(0,-.012,0),(.002,-L*.45,-.004),(0,-L+.015,0)],[.0135,.0105,.0115]),0); u.add(ell(p,(0,0,0),(.022,.021,.021)),0,.012); q=mir(p); u.add(cap(q,(.019,-L+.004,0),(0,-L,0),.0125,.014),0,.012); return u
def fist(u,p,y,k=0,long=1):
    """a hand closed round a shaft that runs along z through (0,y,0)"""
    c=A((0,y,0)); m=.030
    for i,z in enumerate([-.034,-.012,.010,.031]):
        r=.0078; R=.0235; pts=[(.010,y+.052,z*.55)]
        for a in np.linspace(1.15,-3.0 if i<3 else -2.7,7): pts.append((R*1.05*np.cos(a),y+R*np.sin(a),z))
        u.add(chain(p,pts,[.0068,.0088,.0066,.0082,.0064,.0078,.0060,.0046]),k,.003)
    th=[(.006,y+.055,-.026),(-.022,y+.030,-.040),(-.027,y+.004,-.044),(-.012,y-.020,-.046)]; u.add(chain(p,th,[.009,.0092,.0082,.0062]),k,.004)
    u.add(ell(p,(.003,y+.066,0),(.018,.016,.024)),k,.01); return u
def forearm(p,L=.245,hand=1):
    u=U(); u.add(chain(p,[(.011,0,.004),(.015,-L*.5,.0),(.010,-L,.0)],[.0115,.0080,.0098]),0); u.add(chain(p,[(-.011,.012,.006),(-.012,-L*.5,.002),(-.010,-L,.0)],[.0125,.0075,.0080]),0,.004); u.add(ell(p,(0,0,.004),(.021,.016,.017)),0,.008)
    if hand: fist(u,p,-L-.085)
    return u
def femur(p,L=.430):
    u=U(); u.add(chain(p,[(0,0,0),(.026,-.030,.004),(.012,-L*.5,-.012),(0,-L+.02,0)],[.021,.017,.0135,.0165]),0,.004); q=mir(p); u.add(ell(q,(.019,-L,.004),(.019,.022,.026)),0,.014); u.add(ell(p,(0,-L+.004,-.030),(.017,.019,.010)),0,.005); return u
def shin(p,L=.425):
    u=U(); q=mir(p); u.add(chain(p,[(0,-.018,0),(.0,-L*.5,-.010),(.0,-L,.0)],[.019,.0125,.0135]),0); u.add(ell(q,(.017,-.012,.002),(.019,.014,.023)),0,.012); u.add(chain(p,[(.026,-.035,.012),(.024,-L*.5,.008),(.019,-L,.006)],[.0085,.0065,.0095]),0,.004)
    f=-L-.042; u.add(ell(p,(0,f+.012,.030),(.019,.022,.030)),0,.012); u.add(ell(p,(0,f+.026,-.010),(.022,.017,.030)),0,.012)
    for i,x in enumerate([-.027,-.013,.001,.014,.027]): u.add(chain(p,[(x*.5,f+.022,-.030),(x*.9,f+.006,-.095+abs(i-1)*.004),(x*1.15,f-.004,-.140+abs(i-1)*.008)],[.0085,.0072,.0070]),0,.003)
    return u
def sword(p):
    """held at the origin, the blade along -z"""
    u=U(); u.add(cap(p,(0,0,-.052),(0,0,.052),.0125),3); u.add(ell(p,(0,0,.068),(.021,.021,.017)),1); u.add(box(p,(0,0,-.062),(.0135,.060,.012),.005),1)
    x,y,z=p[...,0],p[...,1],p[...,2]; t=np.clip((-z-.07)/.70,0,1); w=.027*(1-.32*t)*np.clip((.79+z)/.10,0,1)**.6; nick=.0045*np.clip(np.sin(z*97)*np.sin(z*41+1),.3,1)*np.sign(1); w=w-nick*2*(t>.05); th=.0060*(1-.4*t)
    d=np.maximum((np.abs(y)-w)*.8,np.abs(x)-th*np.clip(1.3-np.abs(y)/np.maximum(w,1e-3),.25,1)); d=np.maximum(d,np.maximum(-.79-z,z+.065)); u.add(d,1); return u
def axe(p):
    u=U(); u.add(cap(p,(0,0,-.62),(0,0,.16),.0125),3); x,y,z=p[...,0],p[...,1],p[...,2]
    e=np.sqrt((y+.035)**2+(z+.545)**2); d=np.maximum(e-.165,-(np.sqrt((y+.10)**2+(z+.33)**2)-.125)); d=np.maximum(d,-(np.sqrt((y+.10)**2+(z+.76)**2)-.125)); d=np.maximum(d,y+.0); th=.014*np.clip(1+(y+.0)/.165,.12,1); u.add(np.maximum(d,np.abs(x)-th),1); u.add(box(p,(0,0,-.545),(.019,.024,.040),.008),1); return u
def shield(p):
    """round, on the left forearm: its middle at the origin, its front along -x"""
    u=U(); x,y,z=p[...,0],p[...,1],p[...,2]; r=np.hypot(y,z); a=np.arctan2(y,z); R=.300-.022*np.clip(np.sin(a*5+1)*np.sin(a*3),0,1)-.13*np.clip(1-np.abs(a-.9)/.23,0,1); dome=x+.030-.35*r*r
    pl=np.abs(((y+.03)/.085+.5)%1-.5)*.085; d=np.maximum(np.abs(dome)-.0085+.004*(pl<.004),r-R); u.add(d*.8,3); u.add(np.maximum(np.abs(dome)-.0125,np.abs(r-R+.012)-.014)*.8,1); u.add(ell(p,(-.030,0,0),(.045,.070,.070)),1,.006); return u
def helmet(p):
    """goes over the skull, same origin: a cap with a guard for the eyes and nose and two broken horns"""
    u=U(); q=mir(p); s=ell(p,(0,.138,.010),(.086,.090,.106)); s=np.maximum(np.maximum(s,-ell(p,(0,.138,.010),(.079,.083,.099))),.122-p[...,1]); u.add(s,1)
    u.add(np.maximum(np.abs(ell(p,(0,.138,.010),(.086,.090,.106)))-.0045,np.abs(p[...,1]-.132)-.012),1); u.add(np.maximum(np.maximum(np.abs(p[...,0])-.006,np.abs(ell(p,(0,.138,.010),(.088,.093,.109)))-.005),.125-p[...,1]),1,.003)
    u.add(box(p,(0,.092,-.107),(.008,.040,.006),.003),1,.004); ring=np.abs(np.hypot((q[...,0]-.032)/.030,(p[...,1]-.108)/.026)-1)*.027-.0055; u.add(np.maximum(ring,np.abs(p[...,2]+.090+.8*(q[...,0]-.0)**2*-6)-.010),1,.003)
    c=curve([(.074,.168,.0),(.125,.180,-.004),(.158,.225,-.018),(.150,.285,-.040)],10); u.add(chain(q,c,list(np.linspace(.0215,.0050,10))),6,.004); u.add(chain(q,[(.070,.166,0),(.090,.171,0)],.0265),1,.003); return u
# ---- the reaper ----
def claw(p):
    """a long hand closed round a shaft along z through the origin, the wrist at +y"""
    u=U()
    for i,z in enumerate([-.046,-.016,.014,.042]):
        R=.027; pts=[(.013,.072,z*.55)]+[(R*1.08*np.cos(a),R*np.sin(a),z) for a in np.linspace(1.2,-3.6 if i<3 else -3.2,9)]
        u.add(chain(p,pts,[.0075,.0108,.0070,.0070,.0098,.0066,.0085,.0062,.0045,.0014]),0,.0025)
    u.add(chain(p,[(.004,.078,-.034),(-.026,.044,-.056),(-.036,.008,-.062),(-.022,-.026,-.066),(-.002,-.040,-.066)],[.010,.0105,.0088,.0068,.0016]),0,.003)
    for z in(-.022,-.004,.014): u.add(ell(p,(.004,.088,z),(.012,.013,.011)),0,.004)
    u.add(ell(p,(.002,.104,-.002),(.017,.012,.020)),0,.008); return u
def scythe(p):
    """the shaft along z, the blade at -z sweeping down (-y). Length 2.3"""
    u=U(); S=curve([(0,-.03,1.10),(0,.018,.55),(0,-.012,0),(0,.014,-.55),(0,-.02,-1.08)],40); u.add(chain(p,S,[.0135+.0025*np.sin(i*1.9)+(.004 if i%9==4 else 0) for i in range(40)],.004),3)
    for z in(-.86,-.80,.62,.68): u.add(np.maximum(np.abs(np.hypot(p[...,0],p[...,1]-.0)-.018)-.006,np.abs(p[...,2]-z)-.012),1)
    x,y,z=p[...,0],p[...,1],p[...,2]
    # the blade: between two arcs, from the head of the shaft out and down
    c1=(-.60,-.72); r1=.80; c2=(-.80,-.62); r2=.655                                     # (y,z) centres
    a=np.hypot(y-c1[0],z-c1[1])-r1; b=np.hypot(y-c2[0],z-c2[1])-r2; d=np.maximum(a,-b); d=np.maximum(d,z+.985-(y+.02)*.10-.0); 
    back=np.clip(-a/.10,0,1); wd=np.clip((a-(-r1+r2+.0)),0,1)
    inner=np.clip(b/.11,0,1); th=.0010+.0125*inner*np.clip(1.15-back*.0,0,1); notch=.012*np.clip(np.sin(np.arctan2(y-c2[0],z-c2[1])*38)-.72,0,1)*3
    d=np.maximum(d,-(b-notch)); d=np.maximum(d,-1.60-z*0-y*0-y) if False else d
    u.add(np.maximum(d*.9,np.abs(x)-th),1)
    u.add(ell(p,(0,-.02,-1.045),(.030,.050,.075)),1,.012)
    sk=skull((p-A((0,.030,-1.010)))@A([[1,0,0],[0,np.cos(.25),-np.sin(.25)],[0,np.sin(.25),np.cos(.25)]])/.62,1); u.k=np.where(sk.d*.62<u.d,sk.k,u.k); u.d=np.minimum(u.d,sk.d*.62); return u
PARTS={ # name: (field, bounds, cell, triangles)
 'skull':(lambda p:skull(p),((-.09,-.03,-.13),(.09,.23,.12)),.0030,620),'torso':(lambda p:hips(ribs(p),p),((-.20,-.09,-.16),(.20,.58,.13)),.0040,2100),'rag':(rag,((-.24,-.52,-.20),(.24,.13,.22)),.0045,420),
 'humerus':(humerus,((-.05,-.32,-.04),(.05,.03,.04)),.0030,110),'forearm':(forearm,((-.05,-.38,-.07),(.05,.04,.06)),.0025,420),'femur':(femur,((-.06,-.47,-.06),(.07,.04,.05)),.0030,150),'shin':(shin,((-.06,-.49,-.17),(.06,.03,.08)),.0030,330),
 'sword':(sword,((-.03,-.08,-.81),(.03,.08,.10)),.0030,170),'axe':(axe,((-.03,-.22,-.73),(.03,.04,.18)),.0030,190),'shield':(shield,((-.09,-.32,-.32),(.03,.32,.32)),.0045,300),'helmet':(helmet,((-.18,.03,-.13),(.18,.30,.13)),.0030,460),
 'rskull':(lambda p:skull(p,1),((-.09,-.05,-.13),(.09,.23,.12)),.0016,15000),'rribs':(lambda p:ribs(p,1),((-.20,.07,-.16),(.20,.58,.13)),.0023,20000),'rhumerus':(humerus,((-.05,-.32,-.04),(.05,.03,.04)),.0022,1600),
 'rforearm':(lambda p:forearm(p,.245,0),((-.05,-.28,-.05),(.05,.04,.05)),.0020,2200),'claw':(claw,((-.06,-.07,-.09),(.06,.13,.07)),.0014,5200),'scythe':(scythe,((-.07,-1.75,-1.75),(.07,.22,1.14)),.0046,14000)}
gz=lambda a:base64.b64encode(gzip.compress(a.tobytes(),9)).decode()
def field(fn,P,ch=400000):
    s=P.shape[:-1]; Q=P.reshape(-1,3); d=np.empty(len(Q)); k=np.empty(len(Q),np.uint8)
    for i in range(0,len(Q),ch): u=fn(Q[i:i+ch]); d[i:i+ch]=u.d; k[i:i+ch]=u.k
    return d.reshape(s),k.reshape(s)
def bake(name):
    fn,(lo,hi),h,want=PARTS[name]; lo,hi=A(lo),A(hi); n=np.ceil((hi-lo)/h).astype(int)+1; G=np.stack(np.meshgrid(*[lo[i]+np.arange(n[i])*h for i in range(3)],indexing='ij'),-1)
    d,_=field(fn,G); v,f,_,_=marching_cubes(d,0,spacing=(h,)*3); v=v+lo; f=f[:,::-1]
    if len(f)>want: v,f=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_count=want,agg=4)
    v=v.astype(float); e=h*.7; g=np.stack([field(fn,v+e*A(o))[0]-field(fn,v-e*A(o))[0] for o in np.eye(3)],-1); g/=np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
    t=v[f]; fnm=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); s=np.sign((fnm*g[f].mean(1)).sum(-1).sum()); f=f if s>0 else f[:,::-1]
    if want<3000: # few triangles: the shape's own normals look smoother
        t=v[f]; fnm=np.cross(t[:,1]-t[:,0],t[:,2]-t[:,0]); vn=np.zeros_like(v); [np.add.at(vn,f[:,i],fnm) for i in range(3)]; vn/=np.maximum(np.linalg.norm(vn,axis=-1,keepdims=True),1e-12); g=g*.5+vn*.5; g/=np.maximum(np.linalg.norm(g,axis=-1,keepdims=True),1e-9)
    ao=np.zeros(len(v)); w=0
    for r in(.006,.014,.030,.055): ao+=np.clip(field(fn,v+g*r)[0]/r,0,1); w+=1
    ao/=w; k=field(fn,v)[1]; 
    if name.endswith('skull'): # the light sits deep in the eyes
        pass
    print(name,len(v),len(f),v.min(0).round(3),v.max(0).round(3),file=sys.stderr); return dict(n=len(v),p=gz(np.round(v*16000).astype('<i2')),q=gz(np.round(g*127).astype('i1')),i=gz(np.ascontiguousarray(f).astype('<u2')),k=gz(k.astype('u1')),a=gz(np.round(ao*255).astype('u1')))
if __name__=='__main__':
    want=sys.argv[1:]; path='../site/js/risen-data.js'
    try: D=json.loads(open(path).read().split('export default ')[1])
    except Exception: D={}
    for q in(want or PARTS): D[q]=bake(q)
    open(path,'w').write('// made by herobake/sculpt_risen.py\nexport default '+json.dumps(D))
