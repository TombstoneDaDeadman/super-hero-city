# The beasts of Valhalla: the goat Heidrun, the stag Eikthyrnir, the boar Saehrimnir, Odin's wolves Geri and Freki at rest, the eagle and the wolf above the doors, the Valkyries' horse.
# python3 sculpt_valh.py [picture.png]    into ../site/js/valh-data.js (same packing as asgard-statues-data.js). Metres at life size, front is +z, stands on y 0.
import sys
from foelib import *
def legs(q,L,k=.03):
    """L: list of (points, radii) for one side"""
    d=None
    for P,Rr in L:
        e=path(q,P,Rr,k);d=e if d is None else np.minimum(d,e)
    return d
def eyes(q,c,r):return ball(q,c,(r,r,r))
def fur(p,s=1.,a=.004):x,y,z=p;return a*np.sin(x*90*s+3*noise(x*8,y*8,z*8)*4)*np.sin(y*60*s+z*46*s+5*noise(x*5,y*5,z*5))
def goat(p):
    q=mir(p);x,y,z=p
    d=ball(p,(0,.86,.0),(.20,.23,.44));d=su(d,ball(p,(0,.90,.30),(.17,.23,.20)),.08);d=su(d,ball(p,(0,.89,-.32),(.18,.21,.20)),.08);d=su(d,path(p,[(0,1.0,.38),(0,1.22,.52),(0,1.42,.60)],[.155,.115,.10],.05),.08)
    h=ball(p,(0,1.46,.66),(.085,.10,.13));h=su(h,cap(p,(0,1.44,.72),(0,1.33,.90),.075,.050),.04);h=su(h,ball(q,(.045,1.495,.735),(.03,.022,.04)),.02);h=ss(h,ball(q,(.026,1.335,.945),(.008,.008,.012)),.01);d=su(d,h,.05)
    d=su(d,ball(q,(.15,1.46,.60),(.10,.022,.045),0,.2,-.35),.02)
    b=path(p,[(0,1.29,.84),(0,1.14,.83),(0,1.03,.80)],[.05,.04,.008],.03)
    L=legs(q,[([(.11,.80,.28),(.115,.50,.30),(.11,.44,.31),(.11,.12,.29),(.11,.06,.31)],[.085,.045,.043,.030,.036]),([(.11,.84,-.30),(.13,.56,-.26),(.12,.42,-.40),(.115,.12,-.36),(.115,.06,-.34)],[.115,.062,.040,.030,.036])]);d=su(d,L,.04)
    hf=np.minimum(cap(q,(.11,.055,.33),(.11,.02,.345),.040,.050),cap(q,(.115,.055,-.32),(.115,.02,-.305),.040,.050))
    ud=su(ball(p,(0,.62,-.20),(.12,.12,.13)),cap(q,(.05,.56,-.20),(.055,.47,-.20),.030,.016),.03);d=su(d,cap(p,(0,1.02,-.44),(0,1.12,-.58),.05,.02),.03)
    skirt=0.035*S(.66,.78,y)*S(.92,.8,y)
    hn=horn(q,[(.045,1.55,.66),(.075,1.78,.60),(.14,1.92,.42),(.22,1.90,.22),(.27,1.78,.12)],.050,14,.45)+.005*np.sin(18*np.hypot(z-.3,y-1.6)*9)
    return[('coat',d+fur(p)),('beard',b+fur(p,1.5)),('hoof',hf),('udder',ud),('horn',hn),('eye',eyes(q,(.071,1.487,.735),.017))]
def stag(p):
    q=mir(p);x,y,z=p
    d=ball(p,(0,1.28,.0),(.24,.27,.56));d=su(d,ball(p,(0,1.32,.36),(.22,.30,.26)),.1);d=su(d,ball(p,(0,1.32,-.42),(.21,.25,.24)),.1);d=su(d,path(p,[(0,1.42,.50),(0,1.74,.70),(0,2.02,.80)],[.20,.145,.105],.06),.1)
    d=su(d,ball(p,(0,1.50,.66),(.12,.26,.12),.5),.06)
    h=ball(p,(0,2.08,.86),(.095,.10,.13));h=su(h,cap(p,(0,2.07,.92),(0,1.96,1.16),.080,.048),.05);h=ss(h,ball(q,(.026,1.965,1.205),(.009,.009,.012)),.01);h=su(h,ball(q,(.055,2.115,.93),(.028,.022,.045)),.02);d=su(d,h,.05);d=su(d,ball(q,(.17,2.10,.78),(.12,.030,.06),0,.3,.25),.02)
    L=legs(q,[([(.13,1.18,.36),(.135,.76,.38),(.13,.68,.39),(.13,.17,.36),(.13,.08,.39)],[.115,.056,.052,.034,.042]),([(.13,1.24,-.42),(.155,.86,-.34),(.14,.64,-.54),(.135,.17,-.47),(.135,.08,-.45)],[.150,.078,.048,.034,.042])]);d=su(d,L,.05)
    hf=np.minimum(cap(q,(.13,.075,.41),(.13,.025,.43),.046,.056),cap(q,(.135,.075,-.43),(.135,.025,-.41),.046,.056));d=su(d,cap(p,(0,1.42,-.62),(0,1.30,-.74),.05,.03),.03)
    A=[[(.05,2.16,.84),(.16,2.42,.72),(.34,2.70,.58),(.46,3.02,.54),(.42,3.34,.62)]];T_=[((.10,2.30,.78),(.14,2.40,1.02),(.16,2.60,1.16)),((.17,2.44,.71),(.27,2.52,.95),(.32,2.74,1.05)),((.34,2.70,.58),(.50,2.76,.76),(.60,2.98,.82)),((.44,2.94,.55),(.62,3.06,.52),(.72,3.28,.50)),((.46,3.04,.54),(.46,3.24,.36),(.50,3.44,.28))]
    hn=horn(q,A[0],.050,16,.45)
    for t in T_:hn=su(hn,horn(q,t,.032,7,.6),.02)
    return[('coat',d+fur(p,1.,.003)),('hoof',hf),('horn',hn+.003*np.sin(y*120+x*60)),('eye',eyes(q,(.080,2.105,.945),.018))]
def boar(p):
    q=mir(p);x,y,z=p
    d=ball(p,(0,.62,.0),(.25,.30,.52));d=su(d,ball(p,(0,.70,.32),(.24,.32,.28)),.1);d=su(d,ball(p,(0,.58,-.38),(.21,.25,.22)),.1);h=cap(p,(0,.62,.52),(0,.46,.86),.20,.085);h=su(h,cyl(p,(0,.445,.86),(0,.41,.965),.074,.02),.02);h=ss(h,ball(q,(.027,.41,.975),(.013,.020,.015)),.006);d=su(d,h,.08);d=su(d,ball(q,(.13,.84,.50),(.06,.11,.03),.3,.2,-.3),.02)
    ridge=ball(p,(0,.98,.18),(.022,.13,.46));d=su(d,ridge+.02*np.abs(np.sin(z*60)),.03)
    L=legs(q,[([(.14,.50,.30),(.145,.28,.32),(.14,.10,.31),(.14,.05,.33)],[.095,.055,.036,.042]),([(.14,.52,-.36),(.155,.32,-.32),(.145,.20,-.42),(.145,.05,-.38)],[.125,.065,.038,.042])]);d=su(d,L,.04);hf=np.minimum(cap(q,(.14,.045,.35),(.14,.02,.36),.040,.047),cap(q,(.145,.045,-.36),(.145,.02,-.35),.040,.047))
    tk=horn(q,[(.055,.40,.84),(.105,.42,.88),(.115,.50,.86)],.016,7);d=su(d,cap(p,(0,.70,-.56),(.05,.52,-.66),.018,.012),.01)
    return[('dark',d+fur(p,.9,.007)),('hoof',hf),('tusk',tk),('eye',eyes(q,(.118,.605,.66),.014))]
def wolfhead(p,c,rx=0.):
    r=rot(rx,0,0).T.astype(np.float32);p=r@(p-A(c,np.float32)[:,None]);q=mir(p);x,y,z=p
    h=ball(p,(0,.0,.0),(.125,.115,.15));h=su(h,ball(q,(.075,-.03,.02),(.07,.08,.10)),.04);h=su(h,cap(p,(0,-.02,.10),(0,-.055,.30),.075,.045),.04);h=su(h,ball(q,(.045,.04,.10),(.035,.025,.05)),.02);h=ss(h,cap(q,(.0,-.085,.31),(.045,-.075,.13),.006,.005),.01);h=su(h,ball(q,(.085,.135,-.03),(.042,.095,.022),-.15,.25,-.18),.02)
    return h,ball(p,(0,-.035,.345),(.026,.020,.018)),ball(q,(.056,.022,.125),(.014,.014,.014))
def wolf(p):  # lying, head up, forelegs stretched out
    q=mir(p);x,y,z=p
    d=path(p,[(0,.34,-.52),(0,.36,-.10),(0,.42,.30)],[.21,.235,.23],.1);d=su(d,path(p,[(0,.50,.36),(0,.72,.50),(0,.84,.55)],[.20,.165,.13],.06),.1);d=su(d,ball(p,(0,.56,.48),(.17,.20,.14)),.05)
    h,ns,ey=wolfhead(p,(0,.90,.62));d=su(d,h,.05)
    d=su(d,path(q,[(.17,.36,.30),(.20,.12,.22),(.17,.075,.62),(.17,.06,.80)],[.11,.075,.052,.060],.03),.04);d=su(d,path(q,[(.16,.34,-.45),(.29,.20,-.28),(.27,.10,-.52),(.29,.07,-.20)],[.17,.12,.07,.058],.04),.05)
    d=su(d,path(p,[(0,.32,-.70),(.14,.14,-.92),(.34,.09,-.86),(.46,.08,-.66)],[.08,.10,.095,.02],.04),.05)
    return[('wolf',d+fur(p,.8,.008)),('hoof',ns),('eyeg',ey)]
def leap(p):  # the wolf that hangs above the western door, a relief: leaping down
    q=mir(p);d=path(p,[(0,1.9,-.02),(0,1.35,.06),(0,.95,.12)],[.20,.24,.25],.1);d=su(d,path(p,[(0,.85,.16),(0,.62,.30)],[.20,.17],.06),.08);h,ns,ey=wolfhead(p,(0,.46,.42),.75);d=su(d,h*.8,.06)
    d=su(d,path(q,[(.16,.95,.15),(.34,.72,.16),(.36,.42,.24),(.40,.26,.30)],[.13,.09,.062,.075],.03),.05);d=su(d,path(q,[(.15,1.85,.02),(.38,1.72,.12),(.34,2.05,.06),(.42,2.36,.12)],[.17,.12,.07,.075],.04),.05);d=su(d,path(p,[(0,2.05,0),(.10,2.42,.06),(-.06,2.78,.08),(.06,3.02,.05)],[.09,.11,.10,.02],.04),.05)
    return[('cast',np.maximum(d+fur(p,.7,.010),-p[2]-.05)),('teal',ey)]
def eagle(p):  # wings spread, seen from the front
    q=mir(p);x,y,z=q
    d=path(p,[(0,.12,.05),(0,.55,.10),(0,.95,.06)],[.15,.24,.15],.08);h=ball(p,(0,1.12,.12),(.12,.13,.14));h=su(h,horn(p,[(0,1.13,.22),(0,1.14,.32),(0,1.05,.37),(0,.99,.355)],.052,8,.6),.02);h=su(h,ball(q,(.055,1.165,.19),(.045,.018,.05),0,.4),.015);d=su(d,h,.05)
    d=d+.010*np.abs(np.sin(y*30+np.abs(x)*22))*S(1.0,.85,y)
    d=su(d,path(q,[(.10,.95,.02),(.55,1.32,-.02),(1.05,1.30,-.04)],[.10,.085,.05],.05),.05);w=None
    for r,(n,l0,l1) in enumerate(((9,.95,1.15),(10,.55,.62))):
        for i in range(n):
            t=(i+.3)/n;b=curve([(.16,1.0,0),(.55,1.30,0),(1.08,1.30,0)],41)[int(t*40)];a=.10+.95*t**1.6;L=l0*(1-.25*t)+(l1-l0)*t;zz=.02+.035*r-.03*t+(i%2)*.012
            f=q-A((b[0],b[1],zz),np.float32)[:,None];u=f[0]*np.cos(a)+f[1]*np.sin(a);v=f[0]*np.sin(a)-f[1]*np.cos(a);wd=.075*np.sqrt(np.clip(1-((v/L-.45)/.62)**2,0.02,1));e=np.maximum(np.maximum(np.abs(u)-wd,np.abs(f[2]+.12*v*v*.3)-.014-.006*np.abs(np.sin(v*50))*0),np.maximum(-v,v-L))
            w=e if w is None else np.minimum(w,e)
    for i in range(5):
        a=(i-2)*.20;f=p-A((0,.18,.0),np.float32)[:,None];u=f[0]*np.cos(a)-f[1]*np.sin(a)*-1;v=f[0]*np.sin(a)-f[1]*np.cos(a);e=np.maximum(np.maximum(np.abs(u)-.075,np.abs(f[2]+.012*(i%2))-.02),np.maximum(-v,v-.55));w=np.minimum(w,e)
    tl=path(q,[(.10,.14,.12),(.13,-.02,.18)],[.05,.035],.02)
    for a in(-.5,0,.5):tl=su(tl,horn(q,[(.13,-.02,.18),(.13+.10*np.sin(a),-.06,.27),(.13+.13*np.sin(a),-.15,.27)],.030,6,.6),.01)
    return[('cast',su(d,w*.8,.012)),('cast2',tl),('teal',ball(q,(.080,1.145,.205),(.018,.018,.018)))]
C=dict(coat=((.62,.55,.44),(.34,.25,.16)),beard=((.72,.66,.56),(.6,.52,.42)),hoof=((.05,.04,.035),)*2,udder=((.62,.40,.34),)*2,horn=((.36,.27,.17),(.52,.42,.28)),eye=((.02,.012,.008),)*2,dark=((.13,.085,.055),(.055,.038,.028)),tusk=((.75,.70,.58),)*2,wolf=((.27,.27,.28),(.105,.105,.115)),eyeg=((.95,.55,.06),)*2,cast=((.62,.36,.10),(.62,.36,.10)),cast2=((.66,.42,.13),)*2,teal=((.03,1,1),)*2)
FIG=dict(goat=(goat,(-.45,-.03,-.75),(.45,2.0,1.05),.0125,(9000,)),stag=(stag,(-.85,-.03,-.85),(.85,3.55,1.35),.0165,(11000,)),boar=(boar,(-.42,-.03,-.75),(.42,1.2,1.05),.012,(6500,)),wolf=(wolf,(-.5,-.03,-1.1),(.6,1.25,1.08),.0115,(8500,)),leap=(leap,(-.65,.05,-.12),(.65,3.15,.95),.014,(7000,)),eagle=(eagle,(-1.95,-.5,-.25),(1.95,1.95,.55),.0125,(13000,)))
D={};shots=[]
for name,(f,lo,hi,h,tr) in FIG.items():
    whole=lambda p:np.minimum.reduce([d for _,d in f(p)]);v,t=net(whole,lo,hi,h);out=[]
    for n in tr:
        a,b=simplify(v,t,n);a=a.astype(np.float32);g=grad(whole,a,h*.6);N=facet(a,b);nn=g*.75+N*.25;nn/=np.linalg.norm(nn,axis=1,keepdims=True)+1e-9
        ks=[k for k,_ in f(a[:4].T)];w=np.argmin(np.stack([d for _,d in f(a.T)]),0);o=occ(whole,a,g,.8 if a.max()<2.5 else 1.3);x,y,z=a.T;up=np.clip(nn[:,1]*.5+.5+.35*(noise(x*5,y*5,z*5)-.5),0,1);col=np.zeros((len(a),3))
        for i,k in enumerate(ks):c0,c1=C[k];m=w==i;col[m]=mixc(c0,c1,up)[m]
        if name=='stag':m=(w==0);col[m]=mixc((.46,.30,.17),(.36,.20,.10),up)[m];m&=(y<1.13)|((z>.5)&(y>1.2)&(y<1.9)&(nn[:,2]>.3));col[m]*=np.array([1.18,1.14,1.1])
        if name=='goat':m=w==0;col[m]*=np.array([1.25,1.2,1.12])
        E=np.array([1 if ks[i]=='teal' else 0 for i in w]);p0=a.min(0);sz=a.max(0)-p0;s=np.concatenate([np.round(np.sqrt(np.clip(col,0,1))*255),np.round(np.clip(o,0,1)*254)[:,None]],1).astype(np.uint8);s[E==1,3]=255
        e=lambda z:base64.b64encode(z.tobytes()).decode();out.append(dict(n=len(a),lo=[round(float(q),5) for q in p0],sz=[round(float(q),5) for q in sz],p=e(np.round((a-p0)/sz*65535).astype('<u2')),d=e(np.round(nn*127).astype(np.int8)),s=e(s),i=e(b.astype('<u2'))));assert len(a)<65536;print(name,len(a),len(b),flush=True);shots.append((name,a,b,nn,col*(.35+.65*o[:,None])))
    D[name]=out
js='// made by herobake/sculpt_valh.py: the beasts of Valhalla\nexport default '+json.dumps(D,separators=(',',':'))+';\n';open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/js/valh-data.js'),'w').write(js);print(len(js)//1024,'KB')
if len(sys.argv)>1:
    from PIL import Image,ImageDraw
    W=520;im=Image.new('RGB',(W*3,W*2),(70,80,95));dr=ImageDraw.Draw(im)
    for j,(nm,a,b,n,c) in enumerate(shots):
        th=0.15 if nm in('leap','eagle') else .95;R=np.array([[np.cos(th),0,-np.sin(th)],[0,1,0],[np.sin(th),0,np.cos(th)]]);q=a@R.T;m=n@R.T;s=W*.9/max(np.ptp(q[:,0]),np.ptp(q[:,1]));cx,cy=(q[:,0].max()+q[:,0].min())/2,(q[:,1].max()+q[:,1].min())/2;ox=(j%3+.5)*W;oy=(j//3+.5)*W;lt=np.clip(m@np.array([.45,.6,.66]),0,1)*.9+.25
        for f in b[np.argsort(q[b].mean(1)[:,2])]:
            if m[f].mean(0)[2]<-.1:continue
            k=(np.clip(c[f].mean(0)*lt[f].mean(),0,1)**.45*255).astype(int);dr.polygon([(ox+(q[i,0]-cx)*s,oy-(q[i,1]-cy)*s) for i in f],fill=tuple(k))
    im.save(sys.argv[1])
