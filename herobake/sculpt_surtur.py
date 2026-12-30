# Surtur, lord of Muspelheim, after Triune's character sheet: red skin, antlers of fire, spiked shoulders, plates down the spine, the burning sword in his right hand and a dark one behind the hip.
# python3 sculpt_surtur.py    into ../site/js/surtur-data.js; made with foelib.py on the body of sculpt_frost.py, shown by foeskin.js (kind 'surtur')
from foelib import *
from sculpt_foes import biped,bweights,bones,paint
import sculpt_frost as fr
J=dict(fr.J);MZ=fr.MZ;body=fr.body
def along(q,a,b):a=A(a,np.float32);b=A(b,np.float32);d=b-a;return d@(q-a[:,None])/(d@d)
def strand(p,f):x,y,z=p;return noise(x*46+f,y*11,z*46)-.5
def torus(p,c,R,r):x,y,z=p[0]-c[0],p[1]-c[1],p[2]-c[2];return np.sqrt((np.sqrt(x*x+y*y)-R)**2+z*z)-r
def disc(p,c,r,rx=0,ry=0,h=.012):q=p-A(c,np.float32)[:,None];q=rot(rx,ry,0).T.astype(np.float32)@q;s=np.sqrt(q[0]**2+q[1]**2);d=np.maximum(s-r,np.abs(q[2])-h);d=np.minimum(d,np.sqrt((s-r*.86)**2+(q[2]+h)**2)-.006);return np.minimum(d,np.minimum(ball(p,A(c)+(0,0,-h*.6),(r*.34,)*3),np.maximum(np.abs(np.abs(q[0])+np.abs(q[1])-r*.6)-.005,np.abs(q[2]+h)-.005)))
# codes: what is what before the kinds of foeskin.js are filled in
KIND={0:0,1:17,2:2,3:3,4:4,5:5,6:16,7:11,8:6,9:13,10:11,11:6,12:16,13:18}
def antler(q):
    d=horn(q,[(.012,1.785,-.140),(.075,1.835,-.128),(.150,1.880,-.085),(.232,1.945,-.040),(.268,2.050,-.020),(.232,2.190,-.045)],.029,12,.55)
    for P,r in(([(.140,1.875,-.092),(.128,1.950,-.085),(.108,2.020,-.085),(.150,2.125,-.100)],.020),([(.225,1.935,-.045),(.300,1.975,-.035),(.345,2.055,-.035),(.335,2.135,-.055)],.019),([(.262,2.03,-.022),(.300,2.095,.010),(.298,2.165,.020)],.014)):d=su(d,horn(q,P,r,8,.65),.012)
    return d
def parts(p):
    x,y,z=p;q=mir(p);X=q[0];b=body(p);L=[]
    ear=horn(q,[(.088,1.712,-.005),(.135,1.742,.018),(.180,1.785,.045)],.024,6);skin=su(b,ear,.02);skin=su(skin,path(q,[(.012,1.747,-.150),(.048,1.757,-.140),(.086,1.775,-.096)],[.0165,.0165,.011],.008),.009);L.append((0,skin))
    tk=np.minimum.reduce([horn(q,[(.034,MZ-.018,-.150),(.038,MZ+.020,-.166),(.034,MZ+.060,-.168)],.0125,6)]+[horn(q,[(u,MZ+.026,-.166+u*.3),(u,MZ+.004,-.168+u*.3)],.0062,4) for u in(.006,.018,.029)]+[horn(q,[(u,MZ-.024,-.160+u*.3),(u,MZ-.002,-.162+u*.3)],.0062,4) for u in(.006,.018)]);L.append((3,tk))
    nl=np.minimum.reduce([horn(q,[(.248+i*.046,.050,-.222+.016*abs(i-1)),(.248+i*.046,.044,-.262+.016*abs(i-1)),(.248+i*.046,.020,-.280+.016*abs(i-1))],.020,6) for i in range(4)]);L.append((2,nl))
    L.append((4,ball(q,(.041,1.729,-.1215),(.0150,.0066,.0110),0,0,.22)));L.append((5,ball(p,(0,MZ,-.095),(.044,.022,.055))))
    L.append((6,antler(q)));L.append((7,su(path(p,[(0,1.835,-.120),(0,1.790,-.158),(0,1.742,-.166)],[.020,.017,.007],.004),cap(q,(0,1.80,-.146),(.050,1.812,-.130),.013,.007),.006)))
    # the mane, standing up over the brow and falling to the shoulder blades; the beard
    h=np.maximum(ball(p,(0,1.755,.005),(.118,.118,.135)),-(z+.098-.30*np.maximum(0,1.80-y)-.9*np.maximum(0,1.775-y)));h=np.maximum(h,1.66-y);bk=ball(p,(0,1.60,.115),(.150,.215,.085));h=su(h,bk,.05)
    for P,r in(([(0,1.835,-.07),(.012,1.93,-.06),(-.015,2.01,-.03),(.02,2.06,-.02)],.045),([(.035,1.83,-.05),(.065,1.91,-.03),(.055,1.975,.01)],.036),([(-.035,1.83,-.05),(-.07,1.90,-.02),(-.055,1.97,.02)],.036),([(.10,1.76,.03),(.165,1.70,.07),(.185,1.60,.09),(.235,1.55,.10)],.046),([(-.10,1.76,.03),(-.165,1.70,.07),(-.19,1.60,.09),(-.24,1.56,.10)],.046),([(.09,1.62,.12),(.12,1.48,.17),(.10,1.34,.215)],.050),([(-.09,1.62,.12),(-.12,1.48,.17),(-.11,1.33,.215)],.050),([(.02,1.58,.15),(.015,1.42,.215),(-.01,1.27,.235)],.055),([(.06,1.80,.10),(.11,1.79,.17),(.16,1.82,.22)],.034),([(-.06,1.80,.10),(-.11,1.80,.17),(-.17,1.83,.21)],.034),([(.0,1.84,.06),(.01,1.88,.14),(-.01,1.90,.21)],.036)):h=su(h,horn(p,P,r,8,.75),.022)
    h=h-.016*strand(p,0)-.007*(noise(x*110,y*24,z*110)-.5)
    # everything that hangs on the jaw and the cheeks
    bd=su(path(q,[(.092,1.700,-.035),(.088,1.640,-.070),(.062,1.585,-.115),(.0,1.565,-.140)],[.016,.030,.040,.044],.02),ball(p,(0,1.515,-.140),(.082,.085,.050)),.03)
    for P,r in(([(0,1.52,-.155),(0,1.44,-.180),(.01,1.36,-.200)],.036),([(.045,1.53,-.140),(.055,1.45,-.165),(.045,1.385,-.185)],.030),([(.080,1.57,-.105),(.100,1.50,-.125),(.105,1.44,-.140)],.026)):bd=su(bd,horn(q,P,r,7,.75),.014)
    bd=su(bd,path(q,[(.012,1.664,-.172),(.046,1.650,-.158),(.066,1.60,-.142)],[.010,.013,.012],.006),.008);bd=ss(bd,ball(p,(0,MZ,-.165),(.045,.018,.05)),.006);h=np.minimum(h,bd-.012*strand(p,7)-.005*(noise(x*120,y*26,z*120)-.5));L.append((1,h))
    # shoulders: three plates, a rim, spikes, a medallion on the chest
    pl=[]
    for c,r,cut,inn in(((.335,1.500,.012),(.175,.150,.178),1.478,.175),((.372,1.462,.012),(.166,.138,.170),1.418,.215),((.398,1.425,.012),(.152,.126,.160),1.360,.255)):
        k=np.maximum(cut-(y+.45*(X-c[0])),inn-X);s=ball(q,c,r,0,0,-.42);e=np.maximum(np.maximum(s,-(s+.016)),k);e2=np.maximum(np.maximum(s-.007,-(s+.018)),np.maximum(k,-k-.018));pl.append(np.minimum(e,e2))
    P_=np.minimum.reduce(pl)
    for a,b_,r in(((.285,1.635,.010),(.300,1.735,.020),.026),((.385,1.610,-.050),(.440,1.700,-.075),.024),((.385,1.610,.075),(.440,1.700,.105),.024),((.480,1.545,.012),(.570,1.610,.012),.025),((.500,1.475,-.08),(.585,1.505,-.115),.020),((.500,1.475,.10),(.585,1.505,.135),.020)):P_=np.minimum(P_,horn(q,[a,(A(a)+A(b_))/2,b_],r,5,.9))
    P_=np.minimum(P_,np.maximum(body(p)-.020,np.maximum(np.abs((X-.215)*.85+(y-1.40)*.52)-.024,np.maximum(1.40-y,y-1.60))))
    # down the back: wide plates between the shoulder blades, then a row of pointed ones
    for i in range(9):
        yy=1.545-.066*i;w=.150-.030*i if i<4 else .042-.003*(i-4);zz=.158+.050*np.sin(np.clip((yy-1.0)/.55,0,1)*2.7);P_=np.minimum(P_,np.maximum(np.abs(body(p)-.012)-.010,np.maximum(np.maximum(X-w,np.abs(y-yy-.30*X)-.036),.05-z)));P_=np.minimum(P_,horn(p,[(0,yy+.018,zz+.02),(0,yy+.004,zz+.060),(0,yy-.030,zz+.080)],.024,5,.8))
    L.append((10,disc(q,(.205,1.405,-.205),.046,.10,-.35)))
    # bracers of rings, shin guards with a knee
    t=along(q,J['af'],(.560,.885,-.045));ar=np.maximum(b-.019-.013*(((t-.12)*4.6)%1)-.010*S(.80,.95,t),np.maximum(np.maximum(.12-t,t-.97),.40-X));P_=np.minimum(P_,ar)
    yk=.555+.25*np.maximum(0,.05-np.abs(X-.245));sh=np.maximum(np.maximum(b-.022-.013*(1-((y+.35*np.abs(X-.265))*7.)%1),np.maximum(y-yk,.135-y)),z-.030);sh=su(sh,np.maximum(ball(q,(.246,.505,-.082),(.060,.075,.040)),-.10-0*y),.01);P_=np.minimum(P_,sh)
    # plates over the hips
    hp=np.maximum(np.maximum(b-.052-.014*(1-((y+.5*np.abs(z+.02))*8.5)%1),-(b-.030)),np.maximum(np.maximum(y-.935,.665+.55*np.abs(z+.01)-y),.135-X));P_=np.minimum(P_,np.maximum(hp,X-.36));L.append((7,P_))
    # belt, ring, medallions; trousers; straps round the calves
    bl=np.maximum(np.maximum(b-.024,np.abs(y-.985)-.052),X-.30);bl=np.minimum(bl,np.maximum(np.maximum(b-.031,np.abs(np.abs(y-.985)-.047)-.007),X-.30));L.append((8,bl));L.append((10,np.minimum.reduce([torus(p,(0,.985,-.206),.050,.0095),cap(p,(-.05,.985,-.208),(.045,.985,-.208),.0065,.0055),disc(q,(.128,.985,-.183),.034,0,-.45,.010)])))
    L.append((11,np.maximum(np.maximum(b-.007-.006*(noise(x*30,y*18,z*30)-.5),np.maximum(y-.95,.50-y)),X-.36)));L.append((8,np.maximum(np.maximum(b-.012,np.abs(((y-.20)*11)%1-.5)-.33),np.maximum(np.maximum(y-.50,.17-y),.005-z))))
    # the torn cloth, before and behind
    w=.012*np.sin(x*62+3*y)*S(.95,.60,y);tn=.055*(noise(x*34,1.5,2.5+(z>0))-.5)+.05*np.abs(((x*9+.2)%1)-.5)
    cf=np.maximum(np.maximum(np.abs(z+.188-.05*S(.9,.5,y)*0+w)-.0085,X-.098-.030*S(.95,.6,y)),np.maximum(y-.965,.520+tn-y));cb=np.maximum(np.maximum(np.abs(z-.205-.02*S(.95,.7,y)+w)-.0085,X-.120-.040*S(.95,.6,y)),np.maximum(y-.965,.470+tn-y));L.append((9,np.minimum(cf,cb)))
    # the dark sword behind the hip
    a=A([.20,1.075,.265]);d=A([-.60,-.78,.03]);d/=np.linalg.norm(d);n=A([.78,-.60,0]);v=p-a[:,None];t=d@v;s=n@v;w=v[2];bw=.043*np.clip((.78-t)/.12,0,1)**.7;bld=np.maximum(np.maximum(np.abs(s)-bw,np.abs(w)-.013*(1-.6*np.clip(np.abs(s)/.045,0,1))),np.maximum(.02-t,t-.78));g=np.maximum(np.maximum(np.abs(s)-.075,np.abs(w)-.016),np.abs(t-.012)-.014);gr=np.minimum(cap(p,a,a-d*.17,.0165,.0165),ball(p,a-d*.19,(.026,)*3));L.append((7,np.minimum(bld,g)));L.append((8,gr))
    return L
# the burning sword, held in the fist: the grip runs through (.555,.69,-.09), the point down and forward
G0=A([.585,.690,-.150])
def sword(p):
    """x across the blade, y along it (0 at the guard, downwards negative), z its thickness"""
    x,y,z=p-G0[:,None]*0;X=np.abs(x);y=-y;w=np.interp(y,[0,.10,.70,.98],[.052,.046,.058,.0]).astype(np.float32);bl=np.maximum(np.maximum(X-w,np.abs(z)-.012*(1-.75*np.clip(X/np.maximum(w,.004),0,1))-.002),np.maximum(-.01-y,y-.985))
    gd=su(path(mir(p),[(0,.0,0),(.070,-.008,0),(.118,.036,0)],[.022,.018,.006],.01),ball(p,(0,.0,0),(.030,.026,.022)),.01);gr=np.minimum(cap(p,(0,0,0),(0,.185,0),.0155,.0165)-.0025*(np.abs(((p[1])*48)%1-.5)>.3),ball(p,(0,.205,0),(.027,)*3));f=None;r=np.random.RandomState(4)
    for i in range(15):
        t=.05+.062*i;s=1 if i%2 else -1;o=np.interp(t,[0,.10,.70,.98],[.050,.044,.056,.010])*s;k=.75+.6*r.rand();zz=.010*(r.rand()-.5);e=horn(p,[(o*.4,-t-.05,zz),(o*1.1,-t-.01,zz*2),(o*1.1+s*.036*k,-t+.022*k,zz*3),(o*1.1+s*.030*k,-t+.085*k,zz*3)],.021*k**.5,6,.8);f=e if f is None else np.minimum(f,e)
    halo=np.maximum(np.maximum(X-w-.012,np.abs(z)-.016),np.maximum(.02-y,y-.99));f=su(f,halo,.012);return[(12,bl),(13,np.maximum(f,-(np.minimum(bl,9)+.0)+0*f)),(7,gd),(8,gr)]
def surtur():
    par,B=biped(J);B=B+['jaw','sword'];par['jaw']='head';par['sword']='afR';J['sword']=tuple(G0);b=bweights(J,(.575,.62,-.09),(.30,.05,-.12),(0,1.86,-.02),.21,.095,.11)
    jm=lambda v:(v[:,1]<MZ+.004)&(v[:,1]>1.34)&(v[:,2]<-.045)&(np.abs(v[:,0])<.112)&(v[:,2]<-.045-(1.60-v[:,1])*.42);b['jaw']=((0,1.62,-.06),(0,1.53,-.15),.10,jm);h0=b['head'];b['head']=((0,1.62,0),(0,2.1,-.03),.17,lambda v:~jm(v)&((v[:,1]>1.56)|(np.abs(v[:,0])<.13)&(v[:,1]>1.50)))
    def col(m,v,n):
        x,y,z=v.T;a=noise(x*6,y*6,z*6);f=noise(x*24,y*24,z*24);c=mixc([.60,.130,.075],[.76,.205,.110],a);c=mixc(c,[.34,.060,.044],.5*S(.62,.80,f)*S(.4,.7,a));c=mixc(c,[.90,.32,.18],.35*S(1.0,1.4,y)*S(.2,-.8,n[:,2])*S(.3,.7,f));c=mixc(c,[.40,.075,.055],.55*S(.55,.10,y))
        h=S(1.62,1.98,y);s=noise(x*60,y*14,z*60);hc=mixc([.20,.028,.014],[.62,.130,.035],s);hc=mixc(hc,[.95,.33,.06],h*.55+.25*S(1.50,1.36,y)*(z<-.05));
        for k,q in{1:hc,2:[.10,.07,.06],3:[.80,.70,.52],4:[1.,.62,.20],5:[.05,.008,.006],7:mixc([.17,.165,.170],[.29,.28,.285],a),8:mixc([.21,.100,.065],[.31,.155,.10],f),9:mixc([.26,.145,.105],[.38,.22,.16],f),10:[.50,.48,.47],11:mixc([.095,.066,.064],[.16,.11,.10],f)}.items():
            i=m==k;c[i]=A(q)[i] if A(q).ndim>1 else q
        X=np.abs(x);t=along(np.stack([X,y,z]),J['af'],(.560,.885,-.045));e=np.where((X>.40)&(y<1.25),S(.80,.97,((t-.12)*4.6)%1),np.where(y<.62,S(.20,.03,((y+.35*np.abs(X-.265))*7.)%1),np.where(y<1.,S(.18,.03,((y+.5*np.abs(z+.02))*8.5)%1),0)));i=m==7;c[i]=mixc(c,[.55,.52,.50],e*.8)[i]
        i=m==6;t=np.clip((y[i]-1.80)/.36,0,1);c[i]=mixc([.75,.10,.012],[1.,.34,.035],S(0,.5,t)+.35*(noise(x[i]*30,y[i]*12,z[i]*30)-.5));c[i]=np.where((np.sqrt(x[i]**2+(z[i]+.14)**2)<.055)[:,None],A([1.,.46,.07]),c[i]);return c
    def scol(m,v,n):
        x,y,z=v.T;c=np.zeros((len(v),3));c[m==12]=mixc([1.,.30,.03],[1.,.52,.12],S(.045,.0,np.abs(x)))[m==12];c[m==13]=mixc([1.,.30,.025],[.90,.09,.006],S(.03,.10,np.abs(x)))[m==13];c[m==7]=[.12,.12,.135];c[m==8]=[.14,.065,.045];return c
    O={}
    def one(n,h,tri,h2,t2):
        N=paint(Mesh(),col,lambda m,v:np.zeros(len(v)));sculpt(N,parts,(-.82,-.03,-.46),(.82,2.26,.46),h,tri,B,b,.030,.18)
        if n=='near':# the head once more, much finer; the coarse one is cut away under it
            lo,hi=A([-.38,1.585,-.46]),A([.38,2.26,.40]);q=N.L[0];k=~((q[0]>lo+.012)&(q[0]<hi)).all(1)[q[2]].all(1);N.L[0]=(q[0],q[1],q[2][k],*q[3:]);sculpt(N,parts,tuple(lo),tuple(hi),.0040,17000,B,b,.030,.12)
        N.col=scol;v,_,_=sculpt(N,sword,(-.16,-1.02,-.06),(.16,.26,.06),h2,t2,None,None,.03,.2)
        for i,L in enumerate(N.L):
            L=list(L);code=L[5];L[5]=np.vectorize(KIND.get)(L[5])
            if i==len(N.L)-1:L[0]=(L[0]+G0).astype(np.float32);j=np.zeros((len(L[0]),4),np.uint8);j[:,0]=B.index('sword');L[6]=j;w=np.zeros_like(j);w[:,0]=255;L[7]=w;L[4]=np.maximum(L[4],.8)
            else:# belt, buckles, the cloth behind and the sword at his back stay with the trunk
                v=L[0];m=code;x,y,z=v.T;q=((m==8)|(m==10))&(y>.90)&(np.abs(x)<.32)|(m==9)|((m==7)|(m==8))&(z>.215)&(y<1.15)&(y>.30);j,w=L[6].copy(),L[7].copy();j[q]=0;w[q]=(255,0,0,0);L[6]=j;L[7]=w
            N.L[i]=tuple(L)
        return N.pack()
    import os,pickle
    kids=[]
    for a in(('near',.0074,30000,.0040,4200),('far',.014,6500,.010,700)):
        k=os.fork()
        if not k:pickle.dump(one(*a),open(f'/tmp/surtur-{a[0]}.pk','wb'));os._exit(0)
        kids.append(k)
    for k in kids:assert os.waitpid(k,0)[1]==0
    for n in('near','far'):O[n]=pickle.load(open(f'/tmp/surtur-{n}.pk','rb'))
    O['J']={k:[float(q) for q in v] for k,v in J.items()};O['bones']=bones(J,par,B);write('surtur',O)
if __name__=='__main__':surtur()
