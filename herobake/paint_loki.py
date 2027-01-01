# Loki's pictures. Nothing is stretched over him from the sheet: every line of the sheet was measured and is drawn again, at ten points to a pixel of the sheet,
# on the sculpt itself. For each point of a picture the place on the sculpt is looked up first, so lines, shadows and edges sit where the shape has them.
# paint_loki.py face|torso|arm|brace|leg|tasset|all  -> lo_*.png; pack_loki.py puts them together.
import cv2,sys,numpy as np
import sculpt_loki as m
from sculpt_loki import k,px,bowed,line,poly,ga
from scipy.interpolate import PchipInterpolator as PC
C=lambda *a:np.array(a,np.float32)
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mix(a,b,t):return a+(b-a)*np.clip(t,0,1)[...,None]
def noise(sh,sx,sy,seed):
    r=np.random.default_rng(seed).normal(0,1,sh).astype(np.float32);r=cv2.GaussianBlur(r,(0,0),sigmaX=sx,sigmaY=sy,borderType=cv2.BORDER_WRAP if 0 else cv2.BORDER_REFLECT);return r/r.std()
def curve(P,n=14):
    P=np.array(P,float)
    if len(P)<3:return P
    t=np.cumsum(np.r_[0,np.hypot(*np.diff(P[:,:2],axis=0).T)]);u=np.linspace(0,t[-1],n);return np.stack([PC(t,P[:,i])(u) for i in range(P.shape[1])],1)
def ink(u,v,P,w=(.2,.5,.2),soft=.18,n=14):
    """how much of a brush stroke lies on a point: P the path in a view, w its half width at the start, in the middle and at the end"""
    Q=curve(P,n);W=np.interp(np.linspace(0,1,len(Q)),np.linspace(0,1,len(w)),w);M=max(w)+soft*3;o=np.zeros(u.shape,np.float32);b=(u>Q[:,0].min()-M)&(u<Q[:,0].max()+M)&(v>Q[:,1].min()-M)&(v<Q[:,1].max()+M)
    if not b.any():return o
    x,y=u[b],v[b];r=np.full(x.shape,-9.,np.float32)
    for a,c,wa,wc in zip(Q,Q[1:],W,W[1:]):
        e=c-a;t=np.clip(((x-a[0])*e[0]+(y-a[1])*e[1])/(e@e+1e-9),0,1);r=np.maximum(r,wa+(wc-wa)*t-np.hypot(x-a[0]-t*e[0],y-a[1]-t*e[1]))
    o[b]=sm(-soft,soft,r);return o
def area(u,v,P,soft=.25):return sm(soft,-soft,poly(u,v,P))
class Bake:
    """a picture wound round an axis: for every point of it the place on the sculpt, its direction, how deep it lies and how sharp the edge is there"""
    def __init__(b,fn,W,H,y0,y1,axis,a0,a1,r=(60,3),q=3,mirror=True):
        f=(lambda p:fn(np.stack([np.abs(p[0]),p[1],p[2]]))) if mirror else fn;h,w=H//q,W//q;a,y=np.meshgrid(a0+(np.arange(w)+.5)/w*(a1-a0),y0+(np.arange(h)+.5)/h*(y1-y0));ox,oq=axis(y);sx,cz=np.sin(a),-np.cos(a)
        at=lambda R:np.stack([(ox+R*sx)*k,(728-y)*k,(848-oq+R*cz)*k]).reshape(3,-1);n=a.size;hi=np.full(n,float(r[1]));lo=hi.copy();done=np.zeros(n,bool);S=np.arange(r[0],r[1],-1.2)
        for R in S:
            t=np.where(~done)[0]
            if not len(t):break
            P=at(np.full(a.shape,R))[:,t];d=f(P);i=t[d<0];done[i]=True;lo[i]=R;hi[i]=R+1.2
        for _ in range(9):
            mid=(lo+hi)/2;d=f(at(mid.reshape(a.shape)));lo=np.where(d<0,mid,lo);hi=np.where(d<0,hi,mid)
        P=at(lo.reshape(a.shape));e=.0010;N=np.stack([f(P+o[:,None]*e)-f(P-o[:,None]*e) for o in np.eye(3)]);N/=np.maximum(np.linalg.norm(N,axis=0),1e-9);b.f=f
        ao=np.zeros(n)
        for s_,w_ in((.0015,.9),(.004,.8),(.010,.6),(.022,.5)):ao+=w_*np.clip(1-f(P+N*s_)/s_,0,1.2)
        cu=np.zeros(n);t1=np.cross(N.T,[0,1,.01]).T;t1/=np.maximum(np.linalg.norm(t1,axis=0),1e-6);t2=np.cross(N.T,t1.T).T;e2=.0017
        for t in(t1,t2,-t1,-t2):cu+=f(P+t*e2)/e2
        up=lambda v:cv2.resize(v.reshape(h,w).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC)
        b.P=np.stack([up(v) for v in P]);b.N=np.stack([up(v) for v in N]);b.N/=np.maximum(np.linalg.norm(b.N,axis=0),1e-6);b.ao=np.clip(up(ao),0,3);b.cu=up(cu);b.sh=(H,W);b.x,b.y,b.q=px(b.P);b.s=b.x-179;b.o=np.abs(b.s);b.low=lambda v:v.reshape(3,H,W)[:,q//2:h*q:q,q//2:w*q:q].reshape(3,-1);b.up=up;b.done=up(done.astype(np.float32))
    def which(b,*F):
        """which of these pieces a point belongs to"""
        p=b.low(b.P).copy();p[0]=np.abs(p[0]);return [b.up(np.abs(f(p))) for f in F]
save=lambda n,a:cv2.imwrite(f'/tmp/ref/lo_{n}.png',np.clip(a[...,::-1],0,255).astype(np.uint8))
INK=C(26,14,13);BROWN=C(104,52,38)
AX=lambda y:(0*y,0*y+852.)
def skinshade(b,c,sh=C(132,84,80),amt=.55):
    """broad light and shade as a painter lays them in: warm where the light falls, cooler and darker where it turns away"""
    n=b.N;L=n[1]*.50-n[2]*.62+np.abs(n[0])*.05;t=sm(.42,.02,L);c=mix(c,sh,t*amt);c=mix(c,C(248,208,184),sm(.70,.80,L)*.35);c=mix(c,C(96,48,44),sm(.75,2.2,b.ao)*.52);return c
def paintface(b,g):
    s,o,y,q,n=b.s,b.o,b.y,b.q,b.N;H,W=b.sh;f=bowed(y,q);F=sm(858,868,q);nz=noise(b.sh,1.2,1.2,3);nb=noise(b.sh,16,16,4)
    c=np.empty((H,W,3),np.float32);c[:]=C(226,176,152);c=mix(c,C(214,150,130),ga(np.hypot((o-15)*.8,(y-116)),6)*.6*F);c=mix(c,C(216,146,126),ga(np.hypot(o*1.2,(y-118)*.55),4.5)*.5*F)          # cheeks and nose carry more red
    c=mix(c,C(176,140,134),sm(124,131,y)*sm(168,152,y)*(.42+.05*nz)*np.clip(1-ga(np.hypot(o*.5,(y-134)),4.0),0,1))                      # shaved jaw
    c=mix(c,C(186,142,140),sm(17,23,o)*sm(101,90,y)*.55)                                                                  # the temples lie in shade, as on the sheet
    c=skinshade(b,c);c=c*(1+.012*nz+.016*nb)[...,None]
    H_=lambda P,w,a,col=INK,soft=.18:mix(c,col,ink(o,y,P,w,soft)*a*F)          # level head, both sides
    V=lambda P,w,a,col=INK,soft=.18:mix(c,col,ink(o,f,P,w,soft)*a*F)            # as the front view shows it, both sides
    Q=lambda P,w,a,col=INK,soft=.2:mix(c,col,ink(q,y,P,w,soft)*a*sm(9,15,o))    # from the side
    # ---- the hollow cheek: shade with brush lines in it, then the line itself
    c=Q([(858,112),(864,118.5),(869.5,126),(871.5,137),(870,146)],(2.6,4.6,2.2),.34,C(122,74,72),2.4)
    hat=sm(.15,.75,np.sin((q*.9+y*1.0)*2.3+nb*.5))*ink(q,y,[(861,119),(866,126),(867.5,135),(866,143)],(1.5,3.6,1.0),1.2)*sm(12,17,o);c=mix(c,C(104,58,52),hat*.30)
    c=Q([(856.5,111),(863,117),(868.8,123.4),(871.4,131),(871.4,140)],(.18,.52,.12),.74,C(78,38,32))
    c=Q([(851,147),(859,152),(868,155)],(.2,.5,.2),.4,C(70,34,30),.6)
    # ---- forehead: the two lines over the brows and the frown
    c=V([(14.5,101.0),(9,103.2),(3.4,107.0)],(.12,.38,.18),.62,C(138,78,58));c=V([(17,98.3),(11,99.2),(5.5,101.6)],(.05,.25,.08),.38,C(150,92,72))
    c=V([(5.6,107.6),(4.1,111.4),(2.9,116.4)],(.14,.62,.34),.90,C(74,34,26));pass
    c=Q([(868,82),(871.5,88),(870.5,95)],(.6,1.7,.5),.22,C(140,92,88),1.2)
    # ---- eyes
    up,lo=m.lids(o);ed=np.minimum(y-up,lo-y);inn=sm(-.10,.16,ed)*sm(6.3,7.0,o)*sm(21.0,20.4,o)*F
    c=H_([(5.4,106),(9,101.9),(14,101.2),(20.5,102.6)],(1.4,2.6,1.4),.52,C(70,38,38),1.5)                                      # the shade under the brow
    c=H_([(6.4,110.4),(11,112.6),(16,112.0),(20.5,109.4)],(.7,1.4,.5),.34,C(126,72,70),.9);c=H_([(8,111.2),(12,112.4),(16.4,111.2),(19.6,108.9)],(.08,.34,.12),.66,C(104,56,48))
    w=mix(np.broadcast_to(C(228,224,216),c.shape),C(120,112,112),sm(1.7,.1,y-up)*.85);w=mix(w,C(196,150,142),sm(8.6,7.0,o)*.8);w=mix(w,C(150,140,138),sm(17.6,20.5,o)*.7)
    ic=(13.6,105.75);r=np.hypot(o-ic[0],y-ic[1]);an=np.arctan2(y-ic[1],o-ic[0]);w=mix(w,C(24,34,28),sm(2.55,2.25,r));iris=mix(np.broadcast_to(C(66,112,78),c.shape),C(150,196,140),sm(1.0,2.3,r)*(.55+.45*np.sin(an*17+np.sin(an*5)*2))*sm(-1.2,1.4,y-ic[1]));w=mix(w,iris,sm(2.24,2.04,r))
    w=mix(w,C(8,8,9),sm(1.05,.85,r));w=mix(w,w*.42,sm(1.15,.1,y-up)*.9);w=mix(w,C(255,255,255),sm(.46,.26,np.hypot(s-(np.sign(s)*ic[0])+.95,y-104.75))*.95);c=mix(c,w,inn)
    t=np.linspace(6.5,20.9,16);U,Lo=m.lids(t);c=H_([(a,b_-.18) for a,b_ in zip(t,U)],(.34,.62,.74,.80,.50),.97,C(14,9,10),.14);c=H_([(20.0,U[-1]-.1),(22.3,102.9)],(.55,.12),.9,C(14,9,10));c=H_([(a,b_+.12) for a,b_ in zip(t[1:],Lo[1:])],(.12,.26,.42),.85,C(46,22,20),.14);c=H_([(6.9,107.7),(5.7,108.7)],(.30,.12),.8,C(60,26,24))
    # ---- brows: short hairs that sweep up and out, black, and heavy towards the nose
    bw=[(2.8,114.4),(5.4,113.4),(9,111.3),(14,108.5),(18.4,106.8),(21.6,107.4),(24.2,110.4),(20,110.0),(15.4,111.7),(11.6,114.6),(7.6,116.8),(3.4,118.0)];d=poly(o,f,bw);st=np.sin((o*.78+f*1.25)*5.2+1.6*np.sin(o*.9)+nb*.7)
    c=mix(c,C(60,34,30),sm(1.5,-.6,d)*.55*F);c=mix(c,C(17,11,11),sm(.34,-.26,d+.34*st)*.985*F);c=mix(c,C(74,60,58),sm(-.7,-1.5,d)*sm(.80,1.,st)*.45*F)
    # ---- nose
    c=mix(c,C(255,226,206),ga(o,.85)*sm(103,107,y)*sm(120,115,y)*.55*F);c=mix(c,C(255,234,218),ga(np.hypot(s+.3,(y-118.2)*.9),1.15)*.65*F)
    c=H_([(3.1,104),(3.0,110),(3.9,116.6)],(.9,1.1,.5),.40,C(142,84,70),.9);c=H_([(6.3,116.7),(8.4,118.9),(8.5,121.6),(6.9,123.2)],(.16,.52,.26),.88,C(62,28,24))
    c=H_([(1.5,123.5),(3.2,123.0),(5.0,123.3)],(.42,.85,.42),.95,C(30,12,11),.25);c=H_([(0,124.0),(3.2,124.5),(6,124.2)],(.5,.6,.2),.55,C(84,42,36),.5)
    if g<.5:
        c=H_(m.FOLD[:4]+[(15.0,135.5)],(.62,.62,.12),.82,C(84,42,34),.22);c=H_([(9,121.4),(13.5,127),(14,133)],(.8,1.4,.4),.22,C(140,86,78),1.1)
        # mouth: thin, shut, one corner drawn up; the other eye of the storm
        yy=y+.95*sm(3,11.5,s)-.25*sm(3,11.5,-s);H2=lambda P,w,a,col,soft=.18:mix(c,col,ink(o,yy,P,w,soft)*a*F)
        c=H2([(0,132.1),(2.6,131.8),(6.5,132.3),(10.4,133.0)],(1.35,1.2,.3),.62,C(150,82,76),.5);c=H2([(0,136.0),(4,135.8),(8.6,134.6)],(1.6,1.35,.3),.55,C(178,106,98),.5);c=mix(c,C(246,196,182),ga(np.hypot(o*.42,yy-135.7),.75)*.5*F)
        c=H2([(0,134.05),(2.6,133.65),(6.8,133.9),(11.9,132.9)],(.42,.50,.24),.97,C(38,13,13),.16);c=H2([(11.6,132.6),(12.8,132.7),(13.4,133.6)],(.2,.36,.1),.6,C(74,34,30));c=H2([(1.9,130.3),(0,131.0)],(.1,.25),.5,C(110,60,52))
        c=H_([(0,140.2),(4,140.1),(8.2,138.6)],(1.3,1.0,.3),.50,C(112,62,58),.8);c=H_([(1.5,139.5),(5.4,139.4)],(.3,.1),.6,C(84,42,38))
    else:
        c=H_(m.FOLDG,(.35,.80,.2),.92,C(58,24,20),.25);c=V([(17.0,134),(17.4,139),(14.6,144.5)],(.3,.62,.15),.85,C(66,28,24));c=H_([(20.2,122.5),(20.8,128),(18.4,135)],(.1,.4,.1),.6,C(92,46,40))
        G=m.GR+[(-a,b_) for a,b_ in m.GR[-2:0:-1]];d=poly(s,y,G);M=sm(.12,-.12,d)*F
        te=np.empty_like(c);te[:]=C(247,243,232);ue=np.interp(o,[a for a,_ in m.GR[:4]],[b_ for _,b_ in m.GR[:4]]);le=np.interp(o,[a for a,_ in m.GR[:2:-1]],[b_ for _,b_ in m.GR[:2:-1]]);v=(y-ue)/np.maximum(le-ue,.5)
        for a_,b_ in((3.0,.42),(5.7,.36),(8.1,.32),(10.2,.28),(12,.2),(0,.34)):te=mix(te,C(122,104,102),sm(b_*.5+.16,b_*.25,np.abs(o-a_))*(.62+.3*sm(.35,.95,v)))
        te=mix(te,C(205,198,190),sm(.55,1.,v)*.6);te=mix(te,C(70,34,36),sm(1.1,.05,y-ue)*.85);te=mix(te,C(60,22,24),sm(.75,.15,le-y)*.9);te=mix(te,C(96,64,64),sm(9.5,14.0,o)*.85);c=mix(c,te,M)
        up_=m.GR[:4];c=H_([(a,b_-.05) for a,b_ in up_]+[(16.2,125.2)],(.50,.62,.66,.2),.97,C(24,8,9),.16);c=H_([(a,b_+.05) for a,b_ in m.GR[3:]],(.45,.5,.55,.5),.95,C(38,13,13),.16)
        c=H_([(0,128.6),(6,128.5),(11,127.4)],(.8,.7,.2),.45,C(164,96,88),.5);c=H_([(0,137.8),(5,137.2),(9.8,135.0)],(1.0,.95,.3),.55,C(196,122,112),.5);c=mix(c,C(255,220,206),ga(np.hypot(o*.35,y-137.8),.6)*.55*F)
        c=H_([(0,140.8),(4,140.5),(7.6,139.2)],(1.0,.95,.25),.85,C(66,28,26),.5)
    c=H_([(0,145.4),(0,149.5)],(.2,.34,.1),.40,C(120,70,62),.5);c=mix(c,C(244,186,172),ga(np.hypot((o-4)*.6,y-145.8),2.4)*.35*F)
    # ---- neck: the long muscles, the hollow, the shadow the jaw throws
    c=mix(c,C(92,54,52),sm(149,153,y)*sm(166,155,y)*sm(888,868,q)*sm(846,858,q)*.7);c=mix(c,C(84,44,40),ink(o,y,[(17,152),(13.4,160),(8.5,170),(4,182)],(.2,.8,.4),.9)*.45*F);c=mix(c,C(84,44,40),ink(o,y,[(0,176),(3.4,182)],(.6,.3),.5)*.6*F)
    # ---- ear, hairline
    e=sm(27.7,28.7,o)*sm(96,98,y)*sm(125,122,y)*sm(831,834,q)*sm(853,850,q);c=mix(c,C(206,138,124),e*.45);c=mix(c,C(66,30,28),e*ink(q,y,[(846,104.5),(841.5,102.5),(838.5,107),(840.5,115)],(.2,.6,.2),.35)*.8);c=mix(c,C(48,20,20),e*area(q,y,[(845.5,106),(842,106),(841.5,112),(846,115)],.8)*.75)
    h=m.hairline(o,y,q)-9*e;st=noise(b.sh,.8,9,8);c=mix(c,C(44,28,27),sm(-3.2,.2,h+.75*st)*.72*sm(120,112,y));c=mix(c,C(14,12,14),sm(-.7,.3,h+.35*st)*sm(120,113,y));return c
def face():
    import pickle,os
    W,H=1536,1152;f_='/tmp/ref/face.pkl'
    if os.path.exists(f_) and os.path.getmtime(f_)>os.path.getmtime('sculpt_loki.py'):         # the slow half: only when the sculpt has changed
        a,z=pickle.load(open(f_,'rb'));save('face',paintface(a,0));save('grin',paintface(z,1));return
    import copy
    b=Bake(lambda p:m.skin(p,0.),W,H,72,168,AX,-1.9,1.9);first=copy.copy(b);first.f=first.up=first.low=None;A=paintface(b,0);P=b.low(b.P).copy();d0=P.copy()
    fg=lambda p:m.skin(np.stack([np.abs(p[0]),p[1],p[2]]),1.)
    for _ in range(9):
        d=fg(P);G=np.stack([fg(P+o[:,None]*.001)-fg(P-o[:,None]*.001) for o in np.eye(3)]);G/=np.maximum(np.linalg.norm(G,axis=0),1e-9);P-=G*d*.85
    b2=b;b2.P=np.stack([b.up(v) for v in P]);b2.N=np.stack([b.up(v) for v in G]);b2.x,b2.y,b2.q=px(b2.P);b2.s=b2.x-179;b2.o=np.abs(b2.s);ao=0
    for s_,w_ in((.0015,.9),(.004,.8),(.010,.6),(.022,.5)):ao=ao+w_*np.clip(1-fg(P+G*s_)/s_,0,1.2)
    b2.ao=np.clip(b.up(ao),0,3);B=paintface(b2,1);save('face',A);save('grin',B);b2.f=b2.up=b2.low=None;pickle.dump((first,b2),open(f_,'wb'))
if __name__=='__main__':
    w=sys.argv[1]
    if w=='face':face()
    else:
        import paint_loki_body as B
        B.run(w)
