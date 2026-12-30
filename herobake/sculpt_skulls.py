# The skulls of Hela's fortress, after Triune's pictures of the gate and the throne. python3 sculpt_skulls.py  ->  ../site/js/skull-data.js
# One unit is the width over the cheekbones; y 0 is the edge of the front teeth, the face looks to +z. great: the gate; lesser: beside it and on the throne;
# roar: on the two towers, its jaw torn open; beast: the long skull on top of the throne.
import sys
from foelib import *
def arch(x):return .305-1.75*x*x
def tooth(q,x,y0,y1,r,out=.012):return path(q,[(x,y0,arch(x)-.012),(x*1.01,(y0+y1)/2,arch(x)+out),(x*1.01,y1,arch(x)+out*.4)],[r*.92,r,r*.55],.004)
def skull(p,fang):
    q=mir(p);x,y,z=p;X=q[0]
    d=ball(p,(0,.410,-.29),(.455,.345,.50));d=su(d,ball(p,(0,.53,-.02),(.425,.225,.265)),.07);d=su(d,ball(p,(0,.33,.015),(.425,.215,.255)),.05);d=su(d,ball(q,(.32,.24,.05),(.155,.10,.155)),.04)
    d=su(d,path(q,[(.015,.418,.262),(.10,.448,.282),(.24,.470,.232),(.355,.425,.135),(.412,.34,.075)],[.040,.052,.052,.052,.052],.02),.055)                 # brow
    d=su(d,path(q,[(.412,.34,.075),(.452,.245,.060),(.425,.180,.120),(.30,.165,.215),(.20,.17,.25)],[.055,.062,.066,.062,.055],.03),.05)                          # cheek
    d=su(d,path(q,[(.455,.225,.05),(.485,.205,-.10),(.455,.225,-.30)],[.048,.036,.040],.02),.035)
    d=su(d,ball(p,(0,.175,.125),(.262,.165,.180)),.06);d=su(d,path(p,[(0,.44,.235),(0,.375,.290)],[.052,.034],.02),.03)
    d=ss(d,ball(q,(.218,.332,.260),(.140,.098,.225),.05,.10,.22),.020);d=ss(d,ball(q,(.215,.335,.12),(.105,.080,.15)),.02)                                       # sockets, with a scowl
    d=ss(d,ball(q,(.044,.255,.320),(.052,.088,.145),0,0,.18),.012);d=ss(d,ball(p,(0,.325,.320),(.034,.080,.10)),.014);d=su(d,path(p,[(0,.36,.20),(0,.18,.225)],[.007,.007]),.006)
    d=ss(d,ball(q,(.515,.42,-.02),(.085,.12,.15)),.05);d=ss(d,ball(q,(.400,.030,.08),(.115,.120,.26)),.04);d=ss(d,ball(p,(0,-.02,-.06),(.185,.135,.30)),.03);d=ss(d,cap(q,(.262,.225,.30),(.262,.215,.22),.013,.010),.008)
    d=np.maximum(d,(.0-y)+np.where(z<-.05,.06,0)*0-.02+.0*z)
    # teeth with their roots
    T=[(.039,.041,.0),(.112,.040,-.002),(.176,.034,.004)]
    for a,r,b in T:d=su(d,cap(q,(a,.21,arch(a)-.045),(a,.10,arch(a)-.012),.022,r*1.02),.018)
    t=np.minimum.reduce([tooth(q,a,.10,b,r) for a,r,b in T]+[path(q,[(.268,.10,.165),(.272,.02,.165)],[.030,.021],.01),path(q,[(.288,.10,.095),(.288,.03,.095)],[.029,.021],.01)])
    fx=.238;L=fang;f=horn(q,[(fx,.15,arch(fx)-.02),(fx*1.03,.03-.25*L,arch(fx)+.030),(fx*1.03,-.70*L,arch(fx)+.022),(fx*.99,-L,arch(fx)-.010)],.056,9,.62);d=su(d,cap(q,(fx,.22,arch(fx)-.06),(fx,.12,arch(fx)-.02),.036,.056),.024)
    # sutures and worn places
    n=noise(X*7+3,y*7,z*7);d=d+.007*(n-.5)+.0035*(noise(X*21,y*21,z*21)-.5);return d,np.minimum(t,f)
def jaw(p):
    q=mir(p);d=path(q,[(.405,.17,-.10),(.385,-.02,-.10),(.330,-.27,-.02),(.215,-.455,.10),(.10,-.530,.215),(0,-.545,.245)],[.038,.075,.084,.074,.074,.074],.03);d=su(d,ball(p,(0,-.555,.24),(.10,.055,.055)),.03);J=lambda a:.245-1.9*a*a
    t=np.minimum.reduce([path(q,[(a,-.51,J(a)-.01),(a,-.51+.095+h,J(a)+.012)],[r,r*.5],.004) for a,r,h in((.032,.030,0),(.092,.029,0),(.150,.031,.05),(.205,.028,-.01),(.25,.027,-.03))]);d=d+.007*(noise(q[0]*7,p[1]*7,p[2]*7)-.5);return d,t
def beast(p):
    q=mir(p);x,y,z=p
    d=ball(p,(0,.36,-.05),(.34,.27,.33));d=su(d,ball(p,(0,.24,.07),(.30,.17,.19)),.06);d=su(d,path(q,[(0,.38,.20),(.17,.42,.20),(.33,.34,.06)],[.06,.06,.05],.02),.04);d=su(d,path(q,[(.34,.33,.05),(.37,.20,.05),(.22,.12,.17)],[.05,.05,.05],.03),.03)
    d=su(d,path(p,[(0,.33,.18),(0,.08,.30),(0,-.28,.33)],[.17,.13,.075],.04),.06);d=ss(d,ball(q,(.185,.275,.20),(.115,.070,.17),0,.2,.42),.02);d=ss(d,ball(q,(.040,.02,.42),(.030,.110,.08),0,0,.05),.012);d=ss(d,cap(p,(0,.17,.475),(0,-.36,.44),.006,.012),.010)
    d=ss(d,ball(q,(.22,-.12,.2),(.085,.17,.2)),.03);t=np.minimum.reduce([horn(q,[(a,b,c),(a*1.05,b-.13*l,c+.02),(a,b-.24*l,c)],r,6) for a,b,c,r,l in((.034,-.28,.375,.032,1.),(.085,-.20,.36,.032,1.1),(.115,-.06,.33,.026,.8))]);return d+.006*(noise(q[0]*8,y*8,z*8)-.5),t
def make(name,f,lo,hi,h,n):
    def one(p):a,b=f(p);return np.minimum(a,b)
    v,t=net(one,lo,hi,h);v,t=simplify(v,t,n);g=grad(one,v,h*.7);fn=facet(v,t);sg=np.sign((g*fn).sum(1,keepdims=True));g=g*np.where(sg==0,1,sg)
    ao=np.clip(.35*np.clip(ev(one,(v+g*.03).T.astype(np.float32))/.03,0,1)+.35*np.clip(ev(one,(v+g*.09).T.astype(np.float32))/.09,0,1)+.30*np.clip(ev(one,(v+g*.24).T.astype(np.float32))/.24,0,1),0,1);a,b=f(v.T.astype(np.float32));assert len(v)<65536
    print(name,len(v),'points',len(t),'triangles',v.min(0).round(2),v.max(0).round(2));np.savez(f'/tmp/w/sk_{name}.npz',v=v,n=g,t=t,ao=ao)
    return dict(n=len(v),p=gz(np.round(v*16000).astype('<i2')),q=gz(np.round(g*127).astype('i1')),i=gz(t.astype('<u2')),a=gz(np.round(ao*255).astype('u1')),k=gz((b<a).astype('u1')))
if __name__=='__main__':
    def ro(p):a,b=skull(p,.13);c,d=jaw(p);return np.minimum(a,c),np.minimum(b,d)
    B=((-.6,-.38,-.86),(.6,.74,.46));o=dict(great=make('great',lambda p:skull(p,.31),*B,.0085,17000),lesser=make('lesser',lambda p:skull(p,.075),*B,.0085,10000),roar=make('roar',ro,(-.6,-.68,-.86),(.6,.74,.46),.0095,12000),beast=make('beast',beast,(-.5,-.56,-.5),(.5,.72,.6),.008,6000));write('skull',o)
