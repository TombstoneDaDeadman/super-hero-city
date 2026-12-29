# The old ones of Jotunheim: giants grown of frost and ice, after Triune's sheet, and the bearded face over their gate.
# python3 sculpt_frost.py            both into ../site/js; made with foelib.py, shown by foeskin.js (kind 'frost')
import sys
from foelib import *
from sculpt_foes import biped,bweights,bones,paint
J=dict(body=(0,.98,.02),head=(0,1.575,-.03),au=(.345,1.475,.01),af=(.470,1.165,.03),lu=(.150,.90,.02),ls=(.245,.505,-.02),jaw=(0,1.640,-.060))
MZ=1.628
def body(p):
    x,y,z=p;q=mir(p);X=q[0]
    d=ball(p,(0,1.10,.0),(.195,.20,.145));d=su(d,ball(p,(0,1.33,.02),(.275,.22,.185)),.09);d=su(d,ball(p,(0,.93,.02),(.205,.13,.150)),.08)
    d=su(d,ball(q,(.128,1.415,-.105),(.158,.098,.090),.12,0,.10),.028);d=ss(d,cap(p,(0,1.50,-.20),(0,1.33,-.215),.010,.012),.030)
    d=su(d,ball(q,(.245,1.30,.045),(.085,.17,.105),0,0,-.16),.05);d=su(d,ball(q,(.12,1.545,.055),(.17,.080,.10),0,0,.28),.06);d=su(d,ball(q,(.125,1.41,.120),(.125,.15,.075)),.05);d=ss(d,cap(p,(0,1.05,.17),(0,1.46,.215),.012,.012),.045)
    for i in range(4):d=su(d,ball(q,(.052,1.262-.072*i,-.138+.006*i),(.050,.036,.030)),.014)
    d=su(d,ball(q,(.155,1.12,-.075),(.055,.105,.070),0,0,.18),.035);d=ss(d,ball(p,(0,1.045,-.150),(.012,.014,.02)),.012);d=su(d,ball(q,(.098,.875,.110),(.105,.105,.085)),.030);d=ss(d,cap(p,(0,.96,.205),(0,.80,.200),.008,.010),.028)
    # arms
    a=ball(q,(.360,1.475,.010),(.125,.118,.122),0,0,-.35);a=su(a,path(q,[J['au'],(.415,1.32,.02),J['af']],[.092,.100,.078]),.04);a=su(a,ball(q,(.425,1.315,-.040),(.070,.112,.066),0,0,.33),.022);a=su(a,ball(q,(.420,1.320,.082),(.072,.130,.058),0,0,.33),.022)
    a=su(a,path(q,[J['af'],(.520,1.03,.005),(.555,.895,-.040)],[.080,.100,.066]),.035);a=su(a,ball(q,(.528,1.075,-.03),(.070,.105,.066),0,0,.25),.025);a=su(a,ball(q,(.478,1.165,.090),(.045,.05,.038)),.03)
    h=ball(q,(.568,.805,-.062),(.050,.082,.078),.15)
    for i in range(4):
        zz=-.128+i*.042;h=su(h,path(q,[(.590,.770,zz),(.618,.695,zz-.006),(.598,.632,zz-.012),(.562,.602,zz-.012)],[.030,.029,.026,.019],.008),.012)
    h=su(h,path(q,[(.545,.815,-.120),(.505,.755,-.165),(.500,.698,-.170)],[.032,.030,.021],.008),.014);a=su(a,h,.03);d=su(d,a,.055)
    # legs
    l=path(q,[(.140,.88,.02),(.195,.70,.0),J['ls']],[.130,.128,.086],.04);l=su(l,ball(q,(.185,.73,-.050),(.095,.165,.085),0,0,.18),.03);l=su(l,ball(q,(.215,.70,.055),(.085,.16,.075),0,0,.18),.03);l=su(l,path(q,[J['ls'],(.275,.32,.025),(.290,.12,.03)],[.082,.090,.066],.03),.03);l=su(l,ball(q,(.248,.500,-.075),(.056,.062,.040)),.022);l=su(l,ball(q,(.272,.345,.078),(.068,.115,.055)),.025)
    f=ball(q,(.305,.062,-.055),(.092,.066,.150),0,-.12)
    for i in range(4):f=su(f,ball(q,(.248+i*.046,.040,-.190+.016*abs(i-1)),(.029,.035,.056)),.014)
    d=su(d,su(l,f,.035),.045)
    # neck and head: heavy brow, flat nose, a jaw that opens
    d=su(d,cap(p,(0,1.50,.02),(0,1.66,-.02),.135,.100),.07);hd=ball(p,(0,1.735,-.020),(.094,.112,.116));hd=su(hd,ball(p,(0,1.690,-.075),(.084,.070,.075)),.03);hd=su(hd,ball(p,(0,1.590,-.070),(.078,.048,.080)),.030)
    hd=su(hd,path(q,[(0,1.752,-.142),(.040,1.764,-.132),(.082,1.746,-.085)],[.020,.022,.016],.01),.016);hd=ss(hd,ball(q,(.040,1.732,-.138),(.026,.015,.024)),.010);hd=su(hd,path(p,[(0,1.748,-.136),(0,1.705,-.170),(0,1.690,-.166)],[.016,.022,.022],.01),.014);hd=su(hd,ball(q,(.023,1.688,-.154),(.017,.014,.018)),.010);hd=ss(hd,ball(q,(.013,1.676,-.176),(.007,.007,.010)),.005)
    hd=su(hd,ball(q,(.060,1.692,-.108),(.030,.024,.030)),.020);hd=ss(hd,ball(p,(0,MZ,-.125),(.050,.026,.075)),.010);ear=ball(q,(.102,1.715,.0),(.013,.040,.028),.0,.0,-.25);hd=su(hd,ear,.012)
    return su(d,hd,.035)
def parts(p):
    x,y,z=p;q=mir(p);d=body(p)
    c1,c2,_=cells(x*15+.6*noise(x*9,y*9,z*9),y*9.5+x*4,z*15);e=S(.0,.22,c2-c1);face=S(.10,.16,np.abs(x))+S(1.62,1.55,y)+S(-.05,.0,z);face=np.clip(face,0,1);d=d+.0060*(1-e)*face+.0025*(1-S(0,.2,noise(x*40,y*40,z*40)))*0
    tk=np.minimum.reduce([horn(q,[(.030,MZ-.020,-.150),(.031,MZ+.022,-.155)],.0085,5),horn(q,[(.034,MZ+.030,-.148),(.034,MZ-.018,-.158)],.0095,5)]+[horn(q,[(u,MZ+.026,-.166+u*.3),(u,MZ+.004,-.168+u*.3)],.0062,4) for u in(.006,.018)]+[horn(q,[(u,MZ-.024,-.160+u*.3),(u,MZ-.004,-.162+u*.3)],.0062,4) for u in(.006,.018)])
    nl=np.minimum.reduce([horn(q,[(.248+i*.046,.046,-.225+.016*abs(i-1)),(.248+i*.046,.040,-.275+.016*abs(i-1)),(.248+i*.046,.010,-.295+.016*abs(i-1))],.018,6) for i in range(4)]+[horn(q,[(.574,.604,-.140+i*.042),(.548,.580,-.142+i*.042),(.530,.560,-.142+i*.042)],.017,6) for i in range(4)]+[horn(q,[(.502,.712,-.172),(.500,.670,-.176),(.508,.640,-.172)],.017,6)])
    eye=ball(q,(.040,1.731,-.119),(.0165,.0095,.012));mo=ball(p,(0,MZ,-.095),(.044,.022,.055))
    return[(15,d),(3,tk),(2,nl),(4,eye),(5,mo)]
def shard(base,dr,L,r,rnd):
    """one crystal: six sides, a slanted point, flat faces"""
    dr=A(dr,float);dr/=np.linalg.norm(dr);u=np.cross(dr,[.3,.2,.93]);u/=np.linalg.norm(u);w=np.cross(dr,u);P=[];a0=rnd.rand()*6.28;n=6;k=[r*(.72+.5*rnd.rand()) for _ in range(n)];sh=.50+.22*rnd.rand()
    ring=lambda t,s:[A(base)+dr*(L*(t+(rnd.rand()-.5)*.12*(t>.1)))+(u*np.cos(a0+i*6.283/n)+w*np.sin(a0+i*6.283/n))*k[i]*s for i in range(n)]
    a=ring(-.12,.62);b=ring(sh,1.);tip=A(base)+dr*L+(u*(rnd.rand()-.5)+w*(rnd.rand()-.5))*r*.8;T=[]
    for i in range(n):j=(i+1)%n;T+=[(a[i],a[j],b[j]),(a[i],b[j],b[i]),(b[i],b[j],tip)]
    V=A(T).reshape(-1,3);N=np.cross(V[1::3]-V[0::3],V[2::3]-V[0::3]);N/=np.linalg.norm(N,axis=1,keepdims=True)+1e-12;c=A(base)+dr*L*.4
    fl=((V[0::3]+V[1::3]+V[2::3])/3-c);bad=(fl*N).sum(1)<0;V=V.reshape(-1,3,3);V[bad]=V[bad][:,::-1];N[bad]*=-1;return V.reshape(-1,3),np.repeat(N,3,0),np.tile([0,0,1.],n*3)*0+1
def crystals(k):
    """where they grow: a crown, a beard, shoulders, spine, forearms, hips, shins"""
    r=np.random.RandomState(11);o=[]
    def put(c,dr,L,w,s=1.):o.append((c,dr,L*s,w*s))
    def surf(c,dr):  # out to the skin along dr
        c=A(c,float);dr=A(dr,float)/np.linalg.norm(dr);t=0.
        for _ in range(14):t+=max(-float(body((c+dr*t)[:,None].astype(np.float32))[0]),0)
        return c+dr*t
    for i in range(46):  # crown and mane
        a=r.uniform(-2.0,2.0);e=r.uniform(-.1,1.35);dr=A([np.sin(a)*np.cos(e),np.sin(e)+.35,np.cos(a)*np.cos(e)+.15]);b=surf((0,1.735,-.0),dr)
        if b[2]<-.085:continue
        put(b,dr+A([0,.25,.12]),r.uniform(.09,.21)*(1+.5*(e>.8)),r.uniform(.014,.027))
    for i in range(26):  # beard
        a=r.uniform(-1,1);b=A([a*.088,1.598-.030*(1-a*a)+r.uniform(-.02,.03)+.05*abs(a)**2,-.128+.070*a*a]);put(b,(a*.45,-1,-.30+.2*r.rand()),r.uniform(.07,.17)*(1.15-.5*abs(a)),r.uniform(.010,.019))
    for s in(-1,1):
        for i in range(30):  # shoulders
            u=r.rand();b=surf((s*(.16+.22*u),1.47,.03),(s*(.25+.7*u)+r.uniform(-.3,.3),.9,r.uniform(-.35,.9)));put(b,(s*(.45+.5*u),1.05-.3*u,r.uniform(-.1,.55)),r.uniform(.08,.27)*(.7+.5*u),r.uniform(.016,.036))
        for i in range(24):  # forearms
            u=r.rand();c=A([.478+.075*u,1.15-.24*u,.02-.05*u]);dr=A([r.uniform(.3,1.),r.uniform(-.1,.5),r.uniform(-.25,1.)]);b=surf((s*c[0],c[1],c[2]),(s*dr[0],dr[1],dr[2]));put(b,(s*dr[0],dr[1]+1.0,dr[2]*.8),r.uniform(.07,.20),r.uniform(.012,.026))
        for i in range(11):b=surf((s*r.uniform(.03,.17),.985+r.uniform(-.05,.03),.02),(s*r.uniform(.2,1),0,r.uniform(-1.,1.)));put(b,(b[0]*2.4,.75,b[2]*2.2),r.uniform(.05,.12),r.uniform(.012,.022))
        for i in range(24):  # shins
            u=r.rand();c=A([.255+.035*u,.47-.36*u,.0+.02*u]);dr=A([r.uniform(-.1,1.),.1,r.uniform(-.6,1.)]);b=surf((s*c[0],c[1],c[2]),(s*dr[0],dr[1],dr[2]));put(b,(s*dr[0],dr[1]+.95,dr[2]*.8),r.uniform(.05,.16),r.uniform(.011,.024))
        for i in range(5):b=surf((s*.245,.505,-.02),(s*r.uniform(-.4,.6),r.uniform(-.3,.4),-1));put(b,(s*r.uniform(-.2,.5),.6,-.8),r.uniform(.035,.07),r.uniform(.016,.026))
    for i in range(34):  # spine and back
        u=r.rand();x_=r.normal(0,.075)*(1+u*.8);b=surf((x_*.8,1.02+.50*u,.03),(x_*2,.15,1));put(b,(x_*3.5,.85,.75),r.uniform(.06,.20)*(.7+.5*u),r.uniform(.014,.030))
    for i in range(16):b=surf((r.uniform(-.13,.13),.955,.0),(r.uniform(-.5,.5),-.25,-1));put(b,(b[0]*2,.35 if i%3 else -.5,-1),r.uniform(.04,.09),r.uniform(.014,.024))
    if k:o=[q for i,q in enumerate(o) if q[2]>.095]
    return o
def frost():
    par,B=biped(J);B=B+['jaw'];par['jaw']='head';b=bweights(J,(.575,.62,-.09),(.30,.05,-.12),(0,1.86,-.02),.21,.095,.11)
    jm=lambda v:(v[:,1]<MZ+.004)&(v[:,1]>1.36)&(v[:,2]<-.045)&(np.abs(v[:,0])<.112)&(v[:,2]<-.045-(1.60-v[:,1])*.42);b['jaw']=((0,1.62,-.06),(0,1.56,-.15),.10,jm);h0=b['head'];b['head']=(*h0[:3],lambda v:h0[3](v)&~jm(v))
    def col(m,v,n):
        x,y,z=v.T;a=noise(x*5,y*5,z*5);c1,c2,_=cells(x*15+.6*noise(x*9,y*9,z*9),y*9.5+x*4,z*15);e=S(.0,.16,c2-c1);c=mixc([.40,.52,.64],[.66,.74,.80],S(.3,.7,a));c=mixc([.13,.28,.44],c,.30+.70*e);c=mixc(c,[.16,.30,.46],.55*S(.1,-.7,n[:,1]));c=mixc(c,[.20,.36,.52],.35*S(.5,.1,y));c[m==3]=[.62,.74,.78];c[m==2]=[.10,.26,.40];c[m==4]=[.10,.85,1.];c[m==5]=[.012,.03,.05];return c
    O={}
    for n,h,tri in(('near',.0085,17000),('far',.018,4200)):
        N=paint(Mesh(),col,lambda m,v:np.zeros(len(v)));sculpt(N,parts,(-.80,-.03,-.42),(.80,1.95,.42),h,tri,B,b,.032);rnd=np.random.RandomState(5);V=[];Ns=[];C=[]
        for c,dr,L,w in crystals(n=='far'):
            v,nn,_=shard(c,dr,L,w,rnd);t=np.clip(((v-c)@(A(dr)/np.linalg.norm(dr)))/L,0,1);V.append(v);Ns.append(nn);C.append(mixc([.10,.34,.60],[.62,.86,.95],t**.8)*(.8+.4*rnd.rand()))
        ids=np.concatenate([np.full(len(v),i) for i,v in enumerate(V)]);bas=np.stack([c for c,*_ in crystals(n=='far')]);V=np.concatenate(V);Ns=np.concatenate(Ns);C=np.concatenate(C);j,w=weights(bas.astype(np.float32),B,b,.032);N.add(V.astype(np.float32),Ns,np.arange(len(V)).reshape(-1,3),C,np.full(len(V),.92),np.full(len(V),14),j[ids],w[ids],np.zeros(len(V)));O[n]=N.pack()
    O['J']={k:list(v) for k,v in J.items()};O['bones']=bones(J,par,B);write('frost',O)
def face():
    """hewn out of the cliff: a stern old giant, planes as large as doors"""
    def f(p):
        x,y,z=p;q=mir(p);X=q[0];d=box(p,(0,.10,.35),(.60,.95,.50),.18);d=su(d,ball(p,(0,.42,.0),(.56,.52,.42)),.12)
        d=su(d,box(q,(.25,.45,-.36),(.27,.075,.12),.03,.15,-.18,-.26),.05);d=ss(d,ball(q,(.23,.27,-.50),(.145,.080,.115),0,0,-.14),.03);d=su(d,ball(q,(.22,.262,-.385),(.095,.040,.055)),.012)
        d=su(d,path(p,[(0,.38,-.40),(0,.10,-.62),(0,-.02,-.60)],[.085,.115,.120],.03),.05);d=su(d,ball(q,(.095,.0,-.52),(.075,.07,.08)),.03);d=su(d,box(q,(.38,.06,-.30),(.13,.10,.12),.05,0,-.5,.35),.08)
        for x0,x1,y1,r in((.05,.30,-.42,.10),(.12,.44,-.30,.08)):d=su(d,path(q,[(x0,-.08,-.54),(.5*x0+.5*x1+.04,-.17,-.52),(x1,y1,-.42),(x1+.02,y1-.30,-.38)],[r*.8,r,r*.85,r*.4],.03),.03)
        d=ss(d,ball(p,(0,-.235,-.55),(.15,.036,.13)),.02);b=loft(p);d=su(d,b,.06);fo=np.minimum.reduce([cap(q,(.02,.52+.09*i,-.45+.03*i),(.24,.55+.09*i,-.36+.03*i),.010,.008) for i in range(3)]);return ss(d,fo,.03)
    def loft(p):
        x,y,z=p;X=np.abs(x);t=np.clip((-.22-y)/.80,0,1);w=.50*(1-t)**.75+.05;zf=-.46+.20*t;s=.030*np.abs(((x*5.5+.4*np.sin(y*3))%1)-.5);d=np.maximum(np.maximum((X-w)*.8,(zf-z+s*2)*.9),np.maximum(z-.5,y+.20));return np.maximum(d,-.98-y+.08*np.sin(x*13))
    v,t=net(f,(-1.0,-1.4,-.95),(1.0,1.25,.25),.02);v,t=simplify(v,t,2600);k=v[t].mean(1)[:,2]<.17;t=t[k];u,i=np.unique(t,return_inverse=True);v=v[u];t=i.reshape(-1,3);n=facet(v,t);g=grad(f,v,.02);n*=np.sign((n*g).sum(1,keepdims=True));ao=occ(f,v,n,1.4)
    if (np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])*g[t[:,0]]).sum()<0:t=t[:,::-1]
    import os;o=dict(p=gz(np.round(v*12000).astype('<i2')),i=gz(t.astype('<u2')),a=gz(np.round(ao*255).astype(np.uint8)));fn=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/js/jotun-face-data.js');open(fn,'w').write('// The face over the great gate, built by herobake/sculpt_frost.py. Do not edit by hand.\nexport default '+json.dumps(o,separators=(',',':'))+';\n');print('face',len(t),'triangles',os.path.getsize(fn)//1024,'KB',v.min(0),v.max(0));np.savez('/tmp/s/face.npz',v=v,t=t)
if __name__=='__main__':
    for n in sys.argv[1:] or('frost','face'):dict(frost=frost,face=face)[n]()
