"""The wild enemies: giant wolf, winged hunter, troll, lindworm; and the war machine. python3 sculpt_foes.py [names]
Materials: 0 hide 1 fur 2 horn and claw 3 tooth 4 eye 5 mouth 6 leather 7 iron 8 scales 9 membrane 10 painted steel 11 dark steel 12 lamp 13 cloth"""
import sys
from foelib import *
def paint(M,f,fur=None):
    M.col=f
    if fur:M.fur=fur
    return M
# ---------------------------------------------------------------- the giant wolf: 1.75 m at the shoulder, scarred, half starved
W_J=dict(pelvis=(0,1.42,.78),chest=(0,1.46,-.35),neck=(0,1.56,-.80),head=(0,1.70,-1.34),jaw=(.0,1.60,-1.42),t1=(0,1.46,1.08),t2=(0,1.16,1.52),t3=(0,.86,1.92),
 fu=(.25,1.44,-.62),fl=(.27,.96,-.44),ff=(.27,.42,-.58),hu=(.20,1.34,.82),hl=(.29,.90,.58),hf=(.28,.50,1.12))
def wolf():
    J=W_J
    def fur(p,amt):
        x,y,z=p;a=np.arctan2(x,y-1.35);u=noise(a*9+z*1.5,y*7+x*7,z*3.2);w=noise(x*34+y*9,y*30-z*13,z*9+y*8);return amt*(.55*(u-.5)+.45*(np.abs(w-.5)*-2+.5))
    def parts(p):
        x,y,z=p;q=mir(p);X=q[0]
        # ribcage, narrow waist, hips
        d=ball(p,(0,1.30,-.42),(.33,.44,.52));d=su(d,ball(p,(0,1.36,.18),(.235,.285,.50)),.18);d=su(d,ball(p,(0,1.36,.76),(.255,.30,.34)),.14)
        d=su(d,cap(p,(0,1.62,-.55),(0,1.56,.75),.10,.09),.10)
        d=d+.012*S(.15,.6,X)*np.sin(z*26)*S(.45,.25,z)*S(-.75,-.4,z)                             # ribs
        # neck and the great ruff
        d=su(d,cap(p,(0,1.48,-.62),(0,1.70,-1.22),.27,.150),.14);d=su(d,cap(p,(0,1.70,-.55),(0,1.82,-1.10),.14,.08),.10);d=su(d,cap(p,(0,1.20,-.74),(0,1.50,-1.10),.17,.08),.10)
        # legs
        s_=ball(q,(.24,1.28,-.60),(.13,.32,.22));f=path(q,[(.25,1.34,-.60),J['fl'],J['ff'],(.27,.14,-.64)],[.145,.088,.062,.058],.03);d=su(d,su(s_,f,.06),.09)
        d=su(d,cap(q,(.27,.98,-.40),(.27,1.02,-.30),.07,.03),.05)
        h=ball(q,(.21,1.18,.76),(.135,.33,.27),.25);h=su(h,path(q,[(.22,1.24,.78),J['hl'],J['hf'],(.28,.14,1.02)],[.16,.105,.060,.056],.03),.06);h=su(h,cap(q,J['hf'],(.28,.56,1.20),.055,.030),.03);d=su(d,h,.09)
        # paws
        for cz,cx in((-.72,.27),(.94,.28)):
            b=ball(q,(cx,.085,cz),(.105,.085,.135))
            for i in range(4):b=su(b,ball(q,(cx-.078+i*.052,.060,cz-.115-(.03 if i in(1,2) else 0)),(.034,.052,.062)),.018)
            d=su(d,b,.05)
        # tail
        tl=path(p,[(0,1.48,.98),(0,1.40,1.20),J['t2'],J['t3'],(0,.62,2.22)],[.09,.12,.155,.13,.02],.06);d=su(d,tl,.08)
        # tufts that stand up on neck and back, and hang under the chest
        rnd=np.random.RandomState(5)
        for i in range(46):
            t=rnd.rand();zz=-1.15+t*1.9;a=rnd.normal(0,.75);r=np.interp(zz,[-1.15,-.6,0,.8],[.17,.32,.27,.25]);cy=np.interp(zz,[-1.15,-.6,0,.8],[1.68,1.44,1.38,1.36]);c=np.array([np.sin(a)*r,cy+np.cos(a)*r,zz]);L=.24*np.interp(zz,[-1.1,-.5,.8],[1,1.1,.6])*(.7+.6*rnd.rand())
            e=c+np.array([np.sin(a)*L*.40,np.cos(a)*L*.42,L*.86]);d=su(d,cap(p,c,e,.062,.004),.035)
        for i in range(16):
            zz=-1.12+rnd.rand()*.8;xx=rnd.normal(0,.10);c=np.array([xx,np.interp(zz,[-1.1,-.4],[1.24,.90]),zz]);d=su(d,cap(p,c,c+np.array([xx*.2,-.17,.13]),.055,.004),.04)
        for i in range(9):
            a=i/9*6.28;c=np.array([.10*np.sin(a),1.0+.10*np.cos(a),1.72]);d=su(d,cap(p,c,c+np.array([.05*np.sin(a),-.24,.22]),.06,.004),.04)
        body=d+fur(p,.030)
        # head: long skull, heavy brow, wrinkled muzzle, jaws apart
        hd=ball(p,(0,1.745,-1.42),(.165,.150,.215));hd=su(hd,ball(q,(.105,1.68,-1.40),(.080,.115,.140)),.05);hd=su(hd,path(p,[(0,1.745,-1.52),(0,1.700,-1.78),(0,1.665,-1.99)],[.125,.094,.070],.02),.06)
        hd=su(hd,ball(q,(.045,1.655,-1.86),(.050,.052,.150)),.03)                                        # lips over the fangs
        hd=su(hd,cap(q,(.045,1.83,-1.60),(.130,1.80,-1.49),.034,.028),.03);hd=ss(hd,ball(q,(.088,1.762,-1.612),(.040,.026,.034),0,0,.35),.018)
        hd=hd+.006*np.sin(z*95+X*30)*S(-1.62,-1.70,z)*S(-1.96,-1.88,z)*S(1.66,1.72,y)                     # the snarl
        hd=su(hd,ball(p,(0,1.700,-2.030),(.046,.036,.034)),.014)
        for sx in(1,):hd=ss(hd,ball(q,(.024,1.696,-2.058),(.012,.012,.020)),.006)
        ear=np.maximum(cap(q,(.095,1.85,-1.33),(.168,2.055,-1.23),.075,.006),-ball(q,(.142,1.94,-1.335),(.045,.10,.060)));ear=np.where(noise(X*30,y*30,z*0)>.72,ear+.006,ear);hd=su(hd,ear,.03)
        mth=box(p,(0,1.588,-1.80),(.085,.016,.24),.01,.10);hd=ss(hd,mth,.012)
        jw=path(p,[(0,1.590,-1.44),(0,1.500,-1.72),(0,1.455,-1.93)],[.095,.070,.050],.02);jw=ss(jw,box(p,(0,1.566,-1.76),(.055,.030,.24),.02,.24),.02)
        for i in range(8):c=np.array([rnd.normal(0,.05),1.50,-1.50-rnd.rand()*.2]);jw=su(jw,cap(p,c,c+np.array([0,-.09,.08]),.03,.003),.02)
        hd=np.minimum(hd,jw)+fur(p,.007)*S(-1.75,-1.45,z)
        nose=ball(p,(0,1.706,-2.045),(.040,.030,.030));T=[]
        for zz,xx,L in((-1.965,.034,.085),(-1.90,.052,.034),(-1.85,.056,.038),(-1.79,.060,.040),(-1.73,.064,.036),(-1.67,.068,.030)):T.append(cap(q,(xx,1.622,zz),(xx+.004,1.622-L,zz-.012),.0125 if L>.05 else .0095,.0015))
        for xx in(.010,.024):T.append(cap(q,(xx,1.622,-2.0),(xx,1.594,-2.01),.0075,.002))
        for zz,xx,L in((-1.935,.028,.070),(-1.87,.040,.030),(-1.81,.046,.032),(-1.75,.052,.032),(-1.69,.058,.026)):T.append(cap(q,(xx,1.492+(-1.93-zz)*-.24,zz),(xx+.003,1.492+(-1.93-zz)*-.24+L,zz-.006),.011 if L>.05 else .0085,.0015))
        teeth=np.minimum.reduce(T);tongue=np.maximum(ball(p,(0,1.530,-1.76),(.036,.014,.20),.24),-9)
        eye=ball(q,(.086,1.760,-1.594),(.023,.021,.023));C=[]
        for cz,cx in((-.72,.27),(.94,.28)):
            for i in range(4):e=(.03 if i in(1,2) else 0);C.append(cap(q,(cx-.078+i*.052,.060,cz-.165-e),(cx-.080+i*.0535,.012,cz-.235-e),.016,.003))
        claws=np.minimum.reduce(C);return[(1,np.minimum(body,hd)),(2,np.minimum(claws,nose)),(3,teeth),(4,eye),(5,tongue)]
    def col(m,v,n):
        x,y,z=v.T;a=noise(x*4,y*4,z*2.2);b=noise(x*30+y*9,y*28,z*8);c=mixc([.085,.080,.080],[.018,.017,.019],S(.35,.75,a+.35*S(1.3,1.75,y)));c=mixc(c,[.21,.185,.155],.75*S(1.25,.85,y)*S(.5,1.2,y)*.6+.55*S(.2,-.8,n[:,1])*(z<.6));c=c*(.55+.9*b)[:,None]
        c=mixc(c,[.24,.215,.19],.7*S(-1.62,-1.8,z)*S(1.66,1.56,y));c=mixc(c,[.022,.020,.020],S(-1.50,-1.66,z)*S(1.72,1.78,y)*.7);leg=S(.95,.5,y);c=mixc(c,[.030,.028,.029],leg*.8)
        bl=S(-1.66,-1.9,z)*S(1.66,1.60,y)*S(.4,.6,noise(x*22,y*22,z*22));c=mixc(c,[.085,.008,.006],bl*.85)
        sc=S(.96,.99,1-np.abs(noise(x*2+z*3,y*6,z*1.2)-.5)*2)*S(.55,.6,noise(x*1.4+8,y*1.4,z*1.4));c=mixc(c,[.19,.09,.08],sc*.8)
        c[m==2]=[.013,.012,.012];c[m==3]=A([.52,.44,.29])*(.55+.6*b[m==3])[:,None];c[m==4]=[1.,.30,.02];c[m==5]=[.16,.022,.022];return c
    def fl(m,v):
        x,y,z=v.T;l=.25+.75*S(.75,1.25,y);l=np.maximum(l,S(1.0,1.3,z)*S(1.6,1.3,y));l=l*np.where(z<-1.30,np.interp(-z,[1.3,1.5,1.7,2.05],[.45,.11,.06,.0]),1)*np.where((z<-1.18)&(y>1.86),.0,1);l=l*(.7+.3*S(-1.2,-.7,z)*0+.3)
        return l*(m==1)
    M=paint(Mesh(),col,fl);B=['pelvis','chest','neck','head','jaw','t1','t2','t3']+[a+s for a in('fu','fl','ff','hu','hl','hf') for s in'LR'];b=dict(pelvis=((0,1.40,.95),(0,1.42,.25),.20),chest=((0,1.42,.0),(0,1.40,-.70),.26),neck=((0,1.50,-.84),(0,1.64,-1.18),.22),head=((0,1.74,-1.36),(0,1.68,-2.0),.14,lambda v:(v[:,2]>-1.40)|(v[:,1]>1.585+.10*(v[:,2]+1.8))),jaw=((0,1.585,-1.46),(0,1.47,-1.95),.06,lambda v:(v[:,2]<-1.42)&(v[:,1]<1.60+.10*(v[:,2]+1.8))),t1=((0,1.44,1.12),J['t2'],.10),t2=(J['t2'],J['t3'],.12),t3=(J['t3'],(0,.62,2.2),.10))
    for s,g in(('L',-1),('R',1)):
        side=lambda v,g=g:v[:,0]*g>-.01;m=lambda t,g=g:(t[0]*g,t[1],t[2])
        b['fu'+s]=(m((.25,1.34,-.61)),m((.27,1.02,-.45)),.12,side);b['fl'+s]=(m(J['fl']),m((.27,.46,-.57)),.075,side);b['ff'+s]=(m(J['ff']),m((.27,.08,-.72)),.06,side);b['hu'+s]=(m((.21,1.26,.80)),m((.27,.95,.62)),.14,side);b['hl'+s]=(m(J['hl']),m((.28,.54,1.08)),.075,side);b['hf'+s]=(m(J['hf']),m((.28,.08,.94)),.06,side)
    O={}
    for n,h,tri in(('near',.0105,15000),('far',.022,4200)):
        N=paint(Mesh(),col,fl);sculpt(N,parts,(-.52,-.04,-2.16),(.52,2.16,2.40),h,tri,B,b,.045);O[n]=N.pack()
    par=dict(chest='pelvis',neck='chest',head='neck',jaw='head',t1='pelvis',t2='t1',t3='t2',fu='chest',fl='fu',ff='fl',hu='pelvis',hl='hu',hf='hl');bn=[]
    for n in B:
        k=n if n in J else n[:-1];s=1 if k==n else(-1 if n[-1]=='L' else 1);q=par.get(k);q=q if q is None or q in('pelvis','chest','neck','head','t1','t2') else q+n[-1];bn.append([n,q,[J[k][0]*s,J[k][1],J[k][2]]])
    O['bones']=bn;write('wolf',O)
# ---------------------------------------------------------------- the winged hunter: 2.6 m long, wings of 6.4 m, hunts in packs
H_J=dict(pelvis=(0,1.30,.35),chest=(0,1.42,-.30),neck=(0,1.52,-.70),head=(0,1.66,-1.28),jaw=(0,1.60,-1.36),t1=(0,1.28,.72),t2=(0,1.22,1.25),t3=(0,1.18,1.80),
 wu=(.24,1.60,-.34),wf=(.95,1.72,-.10),wh=(1.62,1.70,-.62),hu=(.17,1.22,.38),hl=(.27,.86,.12),hf=(.26,.48,.48))
def hunter():
    J=H_J;W=A(J['wh'],float);TIP=[A((3.25,1.66,-.10)),A((2.95,1.64,.72)),A((2.25,1.62,1.22)),A((1.35,1.60,1.36))]
    def parts(p):
        x,y,z=p;q=mir(p);X=q[0]
        d=ball(p,(0,1.40,-.28),(.27,.30,.44));d=su(d,ball(p,(0,1.19,-.34),(.085,.17,.34)),.09);d=su(d,ball(p,(0,1.30,.30),(.165,.19,.34)),.14)       # keel of a flyer
        d=d+.010*S(.08,.3,X)*np.sin(z*34+y*6)*S(.5,.1,z)*S(-.5,-.1,z)
        d=su(d,path(p,[(0,1.48,-.58),(0,1.50,-.86),(0,1.60,-1.10),(0,1.68,-1.26)],[.165,.120,.098,.095],.04),.09)
        d=su(d,path(p,[J['t1'],J['t2'],J['t3'],(0,1.16,2.35),(0,1.17,2.75)],[.115,.078,.052,.034,.018],.03),.08)
        # flight muscles, arm, fingers
        a=ball(q,(.26,1.52,-.28),(.17,.14,.24));a=su(a,path(q,[J['wu'],J['wf']],[.115,.062]),.07);a=su(a,ball(q,(.55,1.68,-.23),(.21,.085,.10),0,0,.16),.05)
        a=su(a,path(q,[J['wf'],(1.25,1.735,-.36),J['wh']],[.062,.056,.044]),.03)
        for T_ in TIP:m_=(W+T_)/2+A((0,.055,0));a=su(a,path(q,[W,m_,T_],[.030,.018,.006]),.012)
        d=su(d,a,.05)
        # legs drawn up, long toes
        h=path(q,[(.15,1.24,.36),J['hl'],J['hf'],(.26,.30,.36)],[.135,.062,.040,.034],.03);h=su(h,ball(q,(.20,1.10,.30),(.10,.22,.15),-.5),.05)
        for dx,dz in((-.10,-.20),(.0,-.25),(.10,-.20),(.0,.16)):h=su(h,path(q,[(.26,.30,.36),(.26+dx*.6,.25,.36+dz*.6),(.26+dx,.17,.36+dz)],[.032,.028,.022],.01),.015)
        d=su(d,h,.06)
        # head: a skull with skin over it. Long toothed snout, sunken cheeks, crest swept back
        hd=ball(p,(0,1.700,-1.32),(.105,.105,.165));hd=su(hd,path(p,[(0,1.700,-1.40),(0,1.672,-1.66),(0,1.640,-1.92),(0,1.600,-2.02)],[.082,.056,.036,.018],.02),.04)
        hd=su(hd,cap(q,(.030,1.765,-1.52),(.092,1.768,-1.34),.024,.030),.02);hd=ss(hd,ball(q,(.076,1.712,-1.425),(.034,.026,.040)),.015);hd=ss(hd,ball(q,(.10,1.64,-1.40),(.035,.05,.09)),.03)
        hd=ss(hd,ball(q,(.022,1.690,-1.87),(.008,.012,.035)),.008)
        jw=path(p,[(0,1.605,-1.34),(0,1.520,-1.58),(0,1.470,-1.86)],[.058,.036,.018],.02);jw=ss(jw,box(p,(0,1.565,-1.64),(.024,.022,.24),.01,.25),.014);hd=np.minimum(hd,jw);hd=ss(hd,box(p,(0,1.602,-1.66),(.05,.010,.26),.006,.06),.008)
        # quills
        rnd=np.random.RandomState(3);Q=[]
        for i in range(34):
            zz=-1.18+i*.052;a_=rnd.normal(0,.55);yy=np.interp(zz,[-1.2,-.8,-.4,.3,.6],[1.74,1.62,1.68,1.47,1.38]);r=np.interp(zz,[-1.2,-.5,.6],[.05,.13,.07]);c=np.array([np.sin(a_)*r,yy-.03,zz]);L=.22*np.interp(zz,[-1.2,-.6,.6],[1.2,1.,.5])*(.7+.6*rnd.rand());Q.append(horn(p,[c,c+A([np.sin(a_)*L*.3,L*.36,L*.55]),c+A([np.sin(a_)*L*.45,L*.45,L*1.2])],.020,5))
        for sx,sy,L in((.05,.10,.44),(.085,.055,.34),(.09,-.01,.24)):Q.append(horn(q,[(sx,1.70+sy,-1.26),(sx*1.7,1.74+sy*1.5,-1.26+L*.5),(sx*1.9,1.72+sy*2.1,-1.26+L)],.030,8))
        Q.append(horn(p,[(0,1.17,2.60),(0,1.24,2.80),(0,1.20,3.02)],.028,6));Q.append(horn(q,[(0,1.17,2.62),(.09,1.17,2.76),(.12,1.15,2.95)],.022,6))
        Q.append(horn(q,[J['wh'],(1.70,1.74,-.80),(1.66,1.62,-.92)],.032,7))
        for dx,dz in((-.10,-.20),(.0,-.25),(.10,-.20),(.0,.16)):s=1 if dz<0 else -1;Q.append(horn(q,[(.26+dx,.18,.36+dz),(.26+dx*1.2,.17,.36+dz-.08*s),(.26+dx*1.25,.06,.36+dz-.14*s)],.022,7))
        T=[]
        for i in range(9):t=i/8;zz=-1.48-t*.46;w=.040-.024*t;L=(.055,.030)[i%2]*(1.2 if i>5 else 1);T.append(cap(q,(w,1.618-.012*t-.02*max(0,t-.7),zz),(w+.012,1.618-.012*t-L,zz-.014),.0078,.001))
        for i in range(8):t=i/7;zz=-1.52-t*.31;w=.030-.018*t;L=(.045,.028)[i%2];T.append(cap(q,(w,1.555-.075*t,zz),(w+.012,1.555-.075*t+L,zz-.006),.0068,.001))
        eye=ball(q,(.072,1.714,-1.432),(.022,.018,.022))
        wr=.006*np.sin(noise(x*9,y*9,z*9)*22);return[(0,np.minimum(d+wr*S(-1.1,-.9,z),hd)),(2,np.minimum.reduce(Q)),(3,np.minimum.reduce(T)),(4,eye)]
    def col(m,v,n):
        x,y,z=v.T;a=noise(x*5,y*5,z*3);b=noise(x*26,y*26,z*22);c=mixc([.090,.058,.050],[.030,.024,.027],S(.3,.7,a+.3*S(1.25,1.65,y)));c=mixc(c,[.24,.165,.125],.8*S(.2,-.7,n[:,1])*(np.abs(x)<.3)*(z<.8));c=c*(.6+.8*b)[:,None]
        hd=S(-1.12,-1.35,z);c=mixc(c,A([.30,.25,.19])*(.6+.7*b)[:,None],hd*.85);c=mixc(c,[.12,.012,.008],hd*S(1.66,1.60,y)*S(-1.45,-1.7,z)*S(.35,.6,b)*.8);c=mixc(c,[.20,.045,.03],S(.5,1.5,np.abs(x))*.35)
        c[m==2]=A([.045,.036,.030])*(.6+.9*b[m==2])[:,None];c[m==3]=A([.50,.43,.29])*(.6+.6*b[m==3])[:,None];c[m==4]=[1.,.62,.05];c[m==9]=mixc([.16,.045,.032],[.060,.022,.022],S(.3,.7,a[m==9]));return c
    par=dict(chest='pelvis',neck='chest',head='neck',jaw='head',t1='pelvis',t2='t1',t3='t2',wu='chest',wf='wu',wh='wf',hu='pelvis',hl='hu',hf='hl');one=('pelvis','chest','neck','head','jaw','t1','t2','t3');B=list(one)+[a+s for a in('wu','wf','wh','hu','hl','hf') for s in'LR']
    b=dict(pelvis=((0,1.30,.55),(0,1.34,.15),.12),chest=((0,1.40,.0),(0,1.44,-.50),.20),neck=((0,1.52,-.72),(0,1.62,-1.12),.10),head=((0,1.72,-1.28),(0,1.66,-2.0),.08,lambda v:(v[:,2]>-1.34)|(v[:,1]>1.600+.08*(v[:,2]+1.6))),jaw=((0,1.59,-1.38),(0,1.48,-1.86),.04,lambda v:(v[:,2]<-1.36)&(v[:,1]<1.612+.08*(v[:,2]+1.6))),t1=(J['t1'],J['t2'],.07),t2=(J['t2'],J['t3'],.05),t3=(J['t3'],(0,1.17,3.),.04))
    for s,g in(('L',-1),('R',1)):
        side=lambda v,g=g:v[:,0]*g>-.01;m=lambda t,g=g:(t[0]*g,t[1],t[2])
        b['wu'+s]=(m(J['wu']),m(J['wf']),.09,side);b['wf'+s]=(m(J['wf']),m(J['wh']),.05,side);b['wh'+s]=(m(J['wh']),m((3.0,1.65,.3)),.05,lambda v,g=g:v[:,0]*g>1.3);b['hu'+s]=(m((.17,1.18,.35)),m(J['hl']),.09,side);b['hl'+s]=(m(J['hl']),m(J['hf']),.05,side);b['hf'+s]=(m(J['hf']),m((.26,.15,.3)),.05,side)
    def wing(M,nu):
        """the skin between the fingers: thin, hollow, torn at the edge"""
        root=[A((.20,1.46,.02)),A((.17,1.36,.55))];rnd=np.random.RandomState(8)
        fans=[(W,TIP[0],TIP[1]),(W,TIP[1],TIP[2]),(W,TIP[2],TIP[3])]
        for g in(1,-1):
            for hub,a_,b_ in fans:_fan(M,hub,a_,b_,nu,g,rnd,col,B)
            _arm(M,W,A(J['wf'],float),A(J['wu'],float),TIP[3],root,nu,g,rnd,col,B)
    O={}
    for n,h,tri,nu in(('near',.0105,14000,14),('far',.024,3600,6)):
        N=paint(Mesh(),col);sculpt(N,parts,(-3.34,-.02,-2.1),(3.34,2.10,3.08),h,tri,B,b,.045);wing(N,nu);O[n]=N.pack()
    O['bones']=bones(J,par,B);write('hunter',O)
def bones(J,par,B):
    bn=[]
    for n in B:
        k=n if n in J else n[:-1];s=1 if k==n else(-1 if n[-1]=='L' else 1);q=par.get(k);q=q if q is None or q in B else q+n[-1];bn.append([n,q,[J[k][0]*s,J[k][1],J[k][2]]])
    return bn
def _skin(M,P,W_,g,col,B,nu,nv):
    P=P.copy();P[...,0]*=g;v=P.reshape(-1,3);i=np.arange(nu*nv).reshape(nu,nv);a,b_,c,d=i[:-1,:-1].ravel(),i[1:,:-1].ravel(),i[:-1,1:].ravel(),i[1:,1:].ravel();t=np.concatenate([np.stack([a,b_,c],1),np.stack([b_,d,c],1)]);ar=np.linalg.norm(np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]),axis=1);t=t[ar>1e-7];n=facet(v,t)
    if n[:,1].mean()<0:t=t[:,::-1];n=-n
    m=np.full(len(v),9);c=col(m,v,n);J_=np.zeros((len(v),4),np.uint8);w=np.zeros((len(v),4),np.uint8);s='R' if g>0 else'L';L=[(B.index(k if k in B else k+s),A(q).reshape(-1)) for k,q in W_]
    for z,(j,q) in enumerate(L):J_[:,z]=j;w[:,z]=np.round(q*255)
    w[:,0]+=(255-w.astype(int).sum(1)).astype(np.uint8);off=.004;ao=np.full(len(v),.92);M.add(v+n*off,n,t,c,ao,m,J_,w,None);M.add(v-n*off,-n,t[:,::-1],c*.8,ao*.85,m,J_,w,None)
def _fan(M,hub,a,b,nu,g,rnd,col,B):
    nv=9;u=np.linspace(0,1,nu)[:,None,None];s=np.linspace(0,1,nv)[None,:,None];ba=(1-s)*(hub+(a-hub)*u+A((0,.055,0))*4*u*(1-u))+s*(hub+(b-hub)*u+A((0,.055,0))*4*u*(1-u));sc=np.sin(s*np.pi);mid=(a+b)/2;ba=ba-(mid-hub)*sc*u*u*.17;ba=ba+A((0,-.10,0))*sc*u
    tear=rnd.rand(nv)[None,:,None]*.12*(u>.93)*np.sin(s*np.pi);ba=ba-(mid-hub)*tear;_skin(M,ba,[('wh',np.ones((nu,nv)))],g,col,B,nu,nv)
def _arm(M,W,E_,Sh,T,root,nu,g,rnd,col,B):
    """from the arm back to the flank"""
    nv=11;s=np.linspace(0,1,nv);top=np.stack([np.interp(s,[0,.5,1],[W[i],E_[i],Sh[i]]) for i in range(3)],1);bot=np.stack([np.interp(s,[0,.38,.72,1],[T[i],(1.05,1.54,.92)[i],(.62,1.46,.78)[i],root[1][i]]) for i in range(3)],1);u=np.linspace(0,1,nu)[:,None,None];P=top[None]*(1-u)+bot[None]*u;P[...,1]-=.10*(np.sin(u[...,0]*np.pi)*np.sin(s*np.pi)[None]);U=np.repeat(u[...,0],nv,1);s_=np.repeat(s[None],nu,0)
    wh=np.clip(1-s_*2.4,0,1)*(.35+.65*U)*1.;wh=np.where(s_==0,1,wh);wu=S(.42,.62,s_);ch=S(.72,1.,s_)*(.25+.75*U);wu=wu*(1-ch);wf=np.clip(1-wh-wu-ch,0,1);t=wh+wu+ch+wf;_skin(M,P,[('wh',wh/t),('wf',wf/t),('wu',wu/t),('chest',ch/t)],g,col,B,nu,nv)
# ---------------------------------------------------------------- the troll: sculpted 1.9 m tall, drawn 2.7 to 5 m. Bends at the joints every figure has
T_J=dict(body=(0,.84,.04),head=(0,1.47,-.20),au=(.36,1.40,.02),af=(.505,1.00,.03),lu=(.145,.80,.03),ls=(.185,.44,-.03))
def biped(J,far=()):
    par=dict(head='body',au='body',af='au',ls='lu',jaw='head');B=['body','head']+[a+s for a in('au','af','lu','ls') for s in'LR'];return par,B
def bweights(J,hand,toe,top,rb=.20,ra=.085,rl=.10,chest=None):
    b=dict(body=((0,J['body'][1]+.05,J['body'][2]),chest or(0,J['au'][1]-.10,.02),rb),head=(A(J['head'])+A((0,.05,-.02)),A(top),.11,lambda v:(v[:,1]>J['head'][1]-.10)&(np.abs(v[:,0])<.22)))
    for s,g in(('L',-1),('R',1)):
        m=lambda t,g=g:(t[0]*g,t[1],t[2]);side=lambda v,g=g:v[:,0]*g>.02
        b['au'+s]=(m(J['au']),m(J['af']),ra,lambda v,g=g:v[:,0]*g>J['au'][0]*.62);b['af'+s]=(m(J['af']),m(hand),ra*.8,lambda v,g=g:(v[:,0]*g>J['au'][0]*.9)&(v[:,1]<J['af'][1]+.12));b['lu'+s]=(m(J['lu']),m(J['ls']),rl,lambda v,g=g:(v[:,0]*g>-.005)&(v[:,1]<J['lu'][1]+.06));b['ls'+s]=(m(J['ls']),m(toe),rl*.7,lambda v,g=g:(v[:,0]*g>-.005)&(v[:,1]<J['ls'][1]+.08))
    return b
def troll():
    J=T_J;HD=(.565,.60,-.10)
    def parts(p):
        x,y,z=p;q=mir(p);X=q[0]
        # belly, barrel chest, a hump of muscle that the head hangs from
        d=ball(p,(0,1.00,-.03),(.265,.25,.235));d=su(d,ball(p,(0,1.26,.02),(.315,.235,.215)),.09);d=su(d,ball(q,(.13,1.34,-.115),(.165,.115,.105),.2),.05);d=su(d,ball(p,(0,1.44,.10),(.26,.155,.175)),.08);d=su(d,ball(q,(.20,1.47,.06),(.15,.10,.12)),.06)
        d=su(d,cap(p,(0,1.45,.0),(0,1.50,-.16),.15,.115),.07);d=ss(d,ball(p,(0,.985,-.268),(.022,.020,.03)),.02);d=ss(d,cap(p,(0,1.10,.235),(0,1.42,.29),.02,.02),.05)
        for i in range(3):d=ss(d,cap(q,(.02,1.12-.085*i,-.268+.012*i),(.17,1.135-.085*i,-.22),.006,.006),.03)
        d=su(d,ball(p,(0,.80,.05),(.225,.15,.185)),.08)
        # arms like tree trunks
        a=ball(q,(.375,1.385,.02),(.135,.135,.135));a=su(a,path(q,[J['au'],(.435,1.20,.03),J['af']],[.105,.112,.082]),.04);a=su(a,ball(q,(.445,1.21,-.045),(.075,.115,.065),0,0,.3),.03);a=su(a,ball(q,(.44,1.20,.095),(.07,.14,.06),0,0,.3),.03)
        a=su(a,path(q,[J['af'],(.535,.86,.0),(.555,.72,-.07)],[.080,.098,.062]),.04);a=su(a,ball(q,(.525,1.02,.085),(.045,.05,.04)),.03)
        h=ball(q,(.565,.605,-.095),(.062,.080,.085),.2)
        for i in range(4):
            zz=-.158+i*.040;h=su(h,path(q,[(.590,.575,zz),(.610,.515,zz-.004),(.578,.470,zz-.006),(.542,.492,zz-.004)],[.030,.028,.026,.022],.008),.012)
        h=su(h,path(q,[(.540,.610,-.150),(.510,.560,-.185),(.515,.512,-.165)],[.030,.027,.022],.008),.012);a=su(a,h,.03);d=su(d,a,.07)
        # short bowed legs, broad feet
        l=path(q,[(.135,.80,.03),(.175,.62,.0),J['ls']],[.150,.140,.092],.04);l=su(l,path(q,[J['ls'],(.195,.28,.02),(.185,.11,.03)],[.088,.092,.068],.03),.03);l=su(l,ball(q,(.187,.455,-.095),(.052,.058,.040)),.025);l=su(l,ball(q,(.195,.30,.075),(.062,.10,.05)),.03)
        ft=ball(q,(.195,.055,-.06),(.100,.062,.165))
        for i in range(4):ft=su(ft,ball(q,(.128+i*.044,.040,-.205+.018*abs(i-1)),(.029,.034,.045)),.016)
        l=su(l,ft,.04);d=su(d,l,.05)
        # head: low, broad, an underbite with tusks, a brow like a shelf
        hd=ball(p,(0,1.565,-.285),(.120,.118,.130));hd=su(hd,ball(p,(0,1.475,-.330),(.128,.082,.112)),.05);hd=su(hd,cap(q,(.0,1.588,-.412),(.100,1.622,-.350),.040,.032),.022)
        hd=ss(hd,ball(q,(.054,1.556,-.404),(.034,.021,.034)),.012);hd=su(hd,path(p,[(0,1.590,-.400),(0,1.545,-.452),(0,1.512,-.458)],[.026,.036,.046],.015),.02);hd=su(hd,ball(q,(.038,1.505,-.432),(.026,.022,.028)),.012);hd=ss(hd,ball(q,(.020,1.488,-.470),(.012,.010,.014)),.006)
        hd=su(hd,ball(q,(.082,1.508,-.375),(.036,.030,.036)),.025);hd=ss(hd,ball(p,(0,1.462,-.440),(.082,.0085,.055)),.008);hd=su(hd,ball(p,(0,1.432,-.415),(.090,.028,.042)),.018);hd=ss(hd,cap(q,(.035,1.625,-.405),(.07,1.66,-.36),.003,.003),.012)
        ear=np.maximum(cap(q,(.112,1.555,-.265),(.265,1.600,-.170),.042,.008),-ball(q,(.185,1.578,-.245),(.075,.026,.026),0,.55,.25));ear=np.where((X>.17)&(X<.187)&(y>1.585),ear+.02,ear);hd=su(hd,ear,.018)
        d=su(d,hd,.035)
        c1,c2,ci=cells(x*15,y*15,z*15);wart=np.maximum(0,.32-c1)*.05*(ci>.70)*S(1.0,1.35,y+.5*S(.3,.5,X));fold=.0045*np.sin(noise(x*7,y*7,z*7)*20);vein=0;d=d-wart+fold*(1-.6*S(-.3,-.4,z)*S(1.42,1.48,y))
        # pelt over the shoulders, with a wolf's worth of ragged ends
        k=su(ball(p,(0,1.45,.09),(.315,.165,.215)),ball(q,(.30,1.465,.03),(.175,.115,.165)),.08);k=np.maximum(k,-(y-1.36-.18*S(.0,-.20,z)));rnd=np.random.RandomState(4)
        for i in range(26):
            a_=rnd.uniform(-2.2,2.2);c=np.array([np.sin(a_)*.40,1.40+rnd.rand()*.05,.10+np.cos(a_)*.18]);k=su(k,cap(p,c,c+A([np.sin(a_)*.03,-.13-.10*rnd.rand(),.02]),.045,.004),.03)
        k=np.maximum(k,-cap(p,(0,1.55,-.30),(0,1.45,-.24),.165,.165));mane=ball(p,(0,1.615,-.225),(.070,.085,.135),-.3)
        # belt, loincloth, straps, an iron plate and a chain
        ax=np.abs(p[0]);ell=(np.sqrt((x/.262)**2+((z-.01)/.246)**2)-1)*.25;belt=np.maximum(np.abs(ell)-.018,np.abs(y-.845)-.040);buck=np.maximum(np.sqrt(x*x+(y-.845)**2)-.060,np.abs(z+.252)-.022);buck=np.maximum(buck,-(np.sqrt(x*x+(y-.845)**2)-.032)+0*(z))
        w_=.018*np.sin(x*42+y*7);cl=np.minimum(np.maximum.reduce([np.abs(z+.258-.10*(.84-y)+w_*S(.84,.6,y))-.011,ax-.125+.05*(.84-y),y-.84,.42+.05*np.sin(x*55)-y]),np.maximum.reduce([np.abs(z-.250-.05*(.84-y)+w_)-.011,ax-.17,y-.84,.40+.05*np.sin(x*47)-y]))
        st=np.maximum(np.abs((x+.10)*.80+(y-1.22)*-.60)-.032,np.abs(su(ball(p,(0,1.00,-.03),(.265,.25,.235)),ball(p,(0,1.26,.02),(.315,.235,.215)),.09)-.030)-.012);st=np.maximum(st,np.maximum(y-1.42,.86-y))
        pl=ball(p,(-.395,1.435,.015),(.175,.150,.170),0,0,.35);pl=np.maximum(np.maximum(pl,-(pl+.022)),1.40-y+.35*(x+.395));sp=np.minimum.reduce([horn(p,[(-.40-.05*i,1.565-.035*i,-.06+.06*j),(-.45-.07*i,1.64-.03*i,-.07+.07*j)],.022,5,1.) for i in(0,1,2) for j in(0,1,2)])
        wrp=np.maximum(np.abs(path(q,[J['af'],(.535,.86,.0),(.555,.72,-.07)],[.080,.098,.062])-.006)-.009+.004*np.sin(y*150),np.abs(y-.80)-.085)
        # skulls on the belt
        sk=9.
        for sx in(-.20,.205):s_=ball(p,(sx,.755,-.215),(.042,.046,.050));s_=su(s_,ball(p,(sx,.718,-.235),(.028,.026,.028)),.015);s_=ss(s_,ball(p,(sx-.016,.755,-.262),(.011,.011,.014)),.004);s_=ss(s_,ball(p,(sx+.016,.755,-.262),(.011,.011,.014)),.004);sk=np.minimum(sk,s_)
        tk=np.minimum(horn(q,[(.062,1.440,-.430),(.080,1.492,-.462),(.078,1.552,-.462)],.020,7),horn(q,[(.034,1.445,-.448),(.036,1.478,-.462)],.011,5));nl=np.minimum.reduce([ball(q,(.128+i*.044,.046,-.243+.018*abs(i-1)),(.019,.017,.018)) for i in range(4)])
        eye=ball(q,(.053,1.556,-.374),(.0135,.0105,.013))
        return[(0,d),(1,np.minimum(k,mane)),(6,np.minimum.reduce([belt,st,wrp])),(13,cl),(7,np.minimum.reduce([buck,pl,sp])),(3,np.minimum(tk,sk)),(2,nl),(4,eye)]
    def col(m,v,n):
        x,y,z=v.T;a=noise(x*5,y*5,z*5);b=noise(x*30,y*30,z*30);c=mixc([.082,.080,.064],[.034,.038,.036],S(.3,.7,a));c=mixc(c,[.125,.105,.080],.7*S(.1,-.8,n[:,2])*(np.abs(x)<.3)*S(.85,1.,y)*S(1.4,1.3,y));c=mixc(c,[.024,.022,.021],.7*S(.35,.05,y)+.5*S(.70,.50,y)*(np.abs(x)>.4));c=mixc(c,[.030,.042,.016],.6*S(.52,.68,noise(x*7+3,y*7,z*7))*S(-.1,.6,n[:,1]+.3*n[:,2]))
        f=(z<-.33)&(y>1.40);c=mixc(c,[.13,.045,.036],f*.45*S(.12,.02,np.abs(x))*S(1.60,1.50,y));sc=S(.95,.99,1-np.abs(noise(x*3,y*8,z*3)-.5)*2)*S(.55,.6,noise(x*2+8,y*2,z*2));c=mixc(c,[.17,.080,.066],sc*.7);wp=(np.abs(np.sin(y*38+x*9))<.30)&(np.abs(x)>.35)&(y>1.02)&(y<1.30)&(z<.05);c=mixc(c,[.025,.05,.085],wp*.75);c=c*(.65+.7*b)[:,None]
        c[m==1]=mixc([.060,.050,.042],[.16,.13,.10],b)[m==1];c[m==6]=A([.060,.034,.020])*(.6+.8*b[m==6])[:,None];c[m==13]=mixc([.115,.028,.018],[.050,.030,.022],a)[m==13];c[m==7]=[.17,.17,.175];c[m==3]=A([.46,.39,.26])*(.55+.7*b[m==3])[:,None];c[m==2]=[.05,.045,.035];c[m==4]=[1.,.38,.03];return c
    def fl(m,v):return np.where(m==1,np.where((v[:,1]>1.55)&(v[:,2]<-.10),.75,1.),0)
    par,B=biped(J);b=bweights(J,(.575,.52,-.11),(.19,.05,-.12),(0,1.62,-.33),.22,.10,.10);O={}
    for n,h,tri in(('near',.0085,17000),('far',.02,4600)):
        N=paint(Mesh(),col,fl);sculpt(N,parts,(-.78,-.03,-.52),(.78,1.86,.42),h,tri,B,b,.032);O[n]=N.pack()
    # what they carry: the hand is at 0, the weapon points forward
    def club(p):
        x,y,z=p;d=path(p,[(0,0,.28),(0,.004,-.10),(.01,.0,-.42),(0,.012,-.78),(0,.0,-.98)],[.030,.030,.052,.098,.088],.04);d=d+.010*np.sin(np.arctan2(x,y)*7+z*5)+.012*(noise(x*16,y*16,z*7)-.5);d=su(d,ball(p,(.07,.05,-.64),(.05,.05,.06)),.03);r=np.sqrt(x*x+y*y);ir=np.minimum.reduce([np.maximum(np.abs(r-w)-.013,np.abs(z-c)-.028) for c,w in((-.56,.080),(-.80,.103),(-.94,.096))]);rnd=np.random.RandomState(2)
        for i in range(17):
            a_=rnd.rand()*6.28;zz=-.60-.36*rnd.rand();u=A([np.cos(a_),np.sin(a_),0]);ir=np.minimum(ir,cap(p,u*.07+A([0,0,zz]),u*(.165+.03*rnd.rand())+A([0,0,zz-.02]),.011,.002))
        return[(2,d),(7,ir),(6,np.maximum(np.abs(r-.034)-.006+.003*np.sin(z*170),np.abs(z-.02)-.13))]
    def axe(p):
        x,y,z=p;d=path(p,[(0,0,.42),(0,0,-.98)],[.024,.026]);t=np.sqrt((y+.02)**2+(z+.80)**2);an=np.abs(y)
        bl=np.maximum.reduce([np.abs(x)-.004-.045*np.clip(1-(an-.02)/.33,0,1),np.sqrt((an-.08)**2+(z+.80)**2)-.265,-(np.sqrt((an-.10)**2+(z+1.08)**2)-.165),-(np.sqrt((an-.10)**2+(z+.52)**2)-.165)]);bl=np.minimum(bl,cap(p,(0,0,-.70),(0,0,-.90),.048,.048));bl=np.minimum(bl,horn(p,[(0,0,-.95),(0,0,-1.20)],.034,6,1.));bl=bl+.004*S(.6,.8,noise(x*30,y*30,z*30));r=np.sqrt(x*x+y*y);return[(2,d),(7,bl),(6,np.maximum(np.abs(r-.028)-.006+.003*np.sin(z*170),np.abs(z-.05)-.20))]
    def spear(p):
        x,y,z=p;d=path(p,[(0,0,.75),(0,0,-1.0)],[.018,.018])+.003*np.sin(z*9);bl=np.maximum(np.abs(x)-.030*np.clip((1.62+z)/.4,0,1),np.abs(y)-.085*np.clip((1.62+z)/.42,0,1)*S(-1.04,-1.20,z));bl=np.maximum(np.maximum(bl,z+1.0),-1.62-z);bl=np.minimum(bl,cap(p,(0,0,-.92),(0,0,-1.12),.028,.026));r=np.sqrt(x*x+y*y);return[(2,d),(7,bl),(6,np.maximum(np.abs(r-.022)-.007+.003*np.sin(z*170),np.minimum(np.abs(z-.05)-.14,np.abs(z+.90)-.06)))]
    def wc(m,v,n):
        b=noise(v[:,0]*40,v[:,1]*40,v[:,2]*8);c=mixc([.026,.017,.011],[.070,.047,.029],b);c[m==7]=[.15,.15,.155];c[m==6]=[.045,.026,.016];return c
    for n,f,lo,hi,tri in(('club',club,(-.24,-.24,-1.10),(.24,.24,.34),4200),('axe',axe,(-.09,-.42,-1.26),(.09,.42,.48),2600),('spear',spear,(-.08,-.14,-1.7),(.08,.14,.80),1600)):
        N=paint(Mesh(),wc);sculpt(N,f,lo,hi,.0065,tri);O[n]=N.pack()
    O['bones']=bones(J,par,B);write('troll',O)
# ---------------------------------------------------------------- the lindworm: 20 m of it, two arms, comes up through the street
WN=13;WL=1.5
def worm():
    R=lambda z:np.interp(z,[-3.2,-2.4,-1.2,.0,1.5,5,10,15,18.4],[.55,.62,.66,.74,.98,1.06,.90,.55,.05])
    def parts(p):
        x,y,z=p;q=mir(p);X=q[0];r=R(z).astype(np.float32);an=np.arctan2(X,y)                     # 0 on the back
        k=r*(1+.035*np.cos(an*2));rad=np.sqrt(x*x+(y*1.06)**2);d=np.where(z>-1.3,rad-k,np.sqrt(rad**2+(z+1.3)**2)-.60)
        d=np.maximum(d,z-18.35)*.92
        # rings of armour that overlap backwards, broken here and there; broad belly plates
        s=(z*1.55)%1.;rim=S(.0,.75,s)*S(1.,.93,s);br=noise(np.floor(z*1.55)*3.1,an*2.2,x*0);d=d-.085*r*rim*(.55+.45*br)*S(2.5,2.1,an)*S(-1.2,-.2,z);s2=(z*2.1)%1.;d=d-.05*r*S(0,.8,s2)*S(1.,.94,s2)*S(2.25,2.5,an)*S(-1.2,-.4,z)
        d=d+.018*(noise(x*5,y*5,z*5)-.5)
        # the head
        h=ball(p,(0,.16,-1.95),(.66,.50,.85));h=su(h,path(p,[(0,.20,-2.2),(0,.10,-3.1),(0,-.02,-3.85)],[.46,.36,.22],.1),.2);h=su(h,ball(q,(.44,-.02,-1.85),(.30,.34,.55)),.15)
        h=su(h,path(q,[(.14,.56,-3.0),(.36,.62,-2.45),(.52,.50,-1.85)],[.07,.13,.12],.05),.09);h=ss(h,ball(q,(.43,.34,-2.50),(.13,.095,.17)),.06);h=ss(h,ball(q,(.13,.20,-3.78),(.045,.05,.10)),.03);h=ss(h,ball(q,(.50,.02,-2.55),(.12,.12,.30)),.08)
        h=h+.018*np.sin(z*16)*S(-3.6,-3.2,z)*S(-2.5,-2.8,z)*S(.1,.3,y);h=ss(h,box(p,(0,-.30,-3.0),(.44,.045,1.05),.03,.10),.05)
        j=path(p,[(0,-.42,-1.95),(0,-.68,-2.85),(0,-.86,-3.62)],[.36,.25,.15],.1);j=su(j,path(q,[(.40,-.30,-1.85),(.27,-.62,-2.8),(.10,-.80,-3.60)],[.17,.12,.09],.05),.08);j=ss(j,box(p,(0,-.40,-3.0),(.20,.16,1.0),.05,.24),.08);h=np.minimum(h,j);h=h+.02*(noise(x*9,y*9,z*9)-.5)
        d=su(d,h,.20)
        # two arms that drag it out of its hole
        a=path(q,[(.78,-.10,.55),(1.42,-.05,.98),(1.66,-.72,.22)],[.36,.24,.17],.1);a=su(a,ball(q,(.95,.0,.62),(.42,.38,.42)),.15);a=su(a,ball(q,(1.68,-.84,.08),(.22,.15,.26)),.08)
        FG=[((1.44,-.95,-.42),0),((1.68,-.95,-.54),0),((1.92,-.95,-.38),0),((1.62,-.95,.50),1)]
        for e,_ in FG:a=su(a,path(q,[(1.68,-.82,.06),A(e)*.5+A((1.68,-.74,.0))*.5,e],[.10,.10,.075],.03),.05)
        d=su(d,a,.22);H=[]
        for i,(yy,xx,L) in enumerate(((.56,.30,1.75),(.36,.62,1.45),(.02,.74,1.10),(-.26,.66,.75))):H.append(horn(q,[(xx,yy,-1.55),(xx*1.45,yy*1.30+.10,-1.55+L*.45),(xx*1.60,yy*1.7+.34,-1.55+L)],.17-.022*i,12,.75))
        H.append(horn(p,[(0,.36,-3.35),(0,.62,-3.40),(0,.86,-3.22)],.12,8))
        for i in range(24):zz=-.6+i*.72;rr=float(R(zz));L=.62*rr*(1.15 if i%2 else .8);H.append(horn(p,[(0,rr*.90,zz),(0,rr*.95+L*.55,zz+L*.25),(0,rr*.95+L*.85,zz+L*.85)],.15*rr,6))
        H.append(horn(p,[(0,0,17.6),(0,.05,18.6),(0,.4,19.4)],.16,8))
        for e,b_ in FG:s_=-1 if not b_ else 1;H.append(horn(q,[e,A(e)+A((0,.02,.24*s_)),A(e)+A((0,-.30,.40*s_))],.085,7))
        T=[]
        for i in range(13):t=i/12;zz=-2.30-t*1.52;w=.40-.25*t;L=(.34,.17,.24)[i%3]*(1.25 if i in(9,12) else 1);T.append(cap(q,(w,-.24+.06*t+.08*t,zz),(w+.03,-.24+.14*t-L,zz-.05),.048,.004))
        for i in range(12):t=i/11;zz=-2.40-t*1.20;w=.30-.17*t;yy=-.42-.34*t;L=(.28,.16,.22)[i%3];T.append(cap(q,(w,yy,zz),(w+.03,yy+L,zz-.03),.042,.004))
        tg=path(p,[(0,-.42,-2.1),(0,-.52,-2.9),(0,-.42,-3.35)],[.13,.10,.05],.03);eye=ball(q,(.425,.335,-2.47),(.085,.075,.10))
        return[(8,d),(2,np.minimum.reduce(H)),(3,np.minimum.reduce(T)),(5,tg),(4,eye)]
    def col(m,v,n):
        x,y,z=v.T;an=np.arctan2(np.abs(x),y);a=noise(x*1.4,y*1.4,z*1.1);b=noise(x*7,y*7,z*7);c=mixc([.080,.075,.052],[.028,.031,.027],S(.35,.68,a));c=mixc(c,[.115,.052,.022],.6*S(.55,.72,noise(x*.9+4,y*.9,z*.7)));s=(z*1.55)%1.;c=mixc(c,[.20,.175,.12],.55*S(.70,.92,s)*S(2.3,1.9,an)*(z>-.8));c=mixc(c,[.33,.27,.185],.9*S(2.15,2.45,an)*(z>-1.4));c=mixc(c,[.115,.085,.055],.55*S(.45,.62,noise(x*2.3,y*2.3+9,z*2.3)))
        mth=S(-.02,-.22,y)*S(-2.2,-2.6,z)*S(.5,.2,np.abs(x));c=mixc(c,[.17,.028,.022],mth*.9*(np.abs(y+.36)<.25));c=c*(.6+.8*b)[:,None];c[m==2]=mixc([.040,.034,.028],[.24,.20,.14],S(.45,.8,b))[m==2];c[m==3]=A([.50,.41,.26])*(.55+.7*b[m==3])[:,None];c[m==5]=[.20,.03,.035];c[m==4]=[.85,1.,.10];return c
    J=dict(b0=(0,0,-1.1),jaw=(0,-.22,-1.75),au=(.78,-.10,.55),af=(1.42,-.05,.98));B=['b%d'%i for i in range(WN)]+['jaw']+[a+s for a in('au','af') for s in'LR']
    for i in range(1,WN):J['b%d'%i]=(0,0,.4+(i-1)*WL)
    b=dict(b0=((0,.05,-1.3),(0,.05,-3.6),.45,lambda v:(v[:,2]<-.4)&((v[:,1]>-.30-.10*(v[:,2]+3.))|(v[:,2]>-1.9))),jaw=((0,-.5,-2.0),(0,-.82,-3.6),.22,lambda v:(v[:,2]<-1.85)&(v[:,1]<-.27-.10*(v[:,2]+3.))))
    for i in range(1,WN):b['b%d'%i]=(J['b%d'%i],(0,0,J['b%d'%i][2]+(WL*.98 if i<WN-1 else 1.8)),.80)
    for s,g in(('L',-1),('R',1)):m=lambda t,g=g:(t[0]*g,t[1],t[2]);b['au'+s]=(m((.95,-.08,.66)),m(J['af']),.30,lambda v,g=g:v[:,0]*g>.72);b['af'+s]=(m(J['af']),m((1.68,-.9,.0)),.24,lambda v,g=g:v[:,0]*g>1.2)
    par=dict(jaw='b0',au='b1',af='au');O={}
    for n,h,tri in(('near',.042,24000),('far',.09,6000)):
        N=paint(Mesh(),col);sculpt(N,parts,(-2.2,-1.45,-4.1),(2.2,1.9,19.5),h,tri,B,b,.22,s=5.);O[n]=N.pack()
    O['bones']=bones(J,par,B);write('worm',O)
# ---------------------------------------------------------------- the war machine: 1.9 m of steel, hard edges, oil and scratched paint
M_J=dict(body=(0,.96,.01),head=(0,1.58,-.02),au=(.255,1.46,.01),af=(.325,1.14,.03),lu=(.115,.93,.01),ls=(.140,.50,-.02))
def mech():
    J=M_J
    def parts(p):
        x,y,z=p;q=mir(p);X=q[0];P=[];D=[];K=[];L=[]
        # torso: a wedge of plates round a dark core
        def tb(p,c,r,k,e=.008,rx=0.,ry=0.,rz=0.):
            w=1+k*(p[1]-c[1])/r[1];return box(np.stack([c[0]+(p[0]-c[0])/w,p[1],p[2]]),c,r,e,rx,ry,rz)*.82
        core=np.minimum.reduce([box(p,(0,1.10,.01),(.105,.12,.085),.03),cyl(p,(0,.98,.0),(0,1.24,.0),.078),box(p,(0,1.36,.01),(.205,.13,.105),.03)]);D.append(core)
        ch=tb(q,(.118,1.395,-.080),(.112,.100,.070),.24,.007,-.22,.34);ch=np.maximum(ch,-box(q,(.125,1.36,-.185),(.060,.008,.06),.002,-.22,.34,.35));ch=np.maximum(ch,-(np.sqrt(x*x+(y-1.355)**2)-.050))
        P+=[ch,tb(p,(0,1.40,.115),(.175,.115,.070),.20,.012,.12),tb(q,(.105,1.255,-.082),(.070,.038,.045),.25,.005,.20,.38),tb(q,(.082,1.170,-.074),(.058,.036,.040),.25,.005,.12,.34),box(q,(.140,1.20,.03),(.028,.090,.065),.006,0,0,-.16)]
        P.append(box(q,(.120,1.500,-.030),(.085,.030,.085),.006,-.25,0,-.32));K.append(np.maximum(np.abs(np.sqrt(x*x+(y-1.355)**2)-.047)-.007,np.abs(z+.128)-.020));L.append(np.maximum(np.sqrt(x*x+(y-1.355)**2)-.037,np.abs(z+.118)-.014))
        D+=[cyl(q,(.085,1.36,.20),(.085,1.56,.215),.036),box(p,(0,1.40,.20),(.05,.09,.03),.01)];K.append(np.minimum.reduce([np.maximum(np.abs(np.sqrt((X-.085)**2+(z-.215)**2)-.036)-.008,np.abs(y-c)-.012) for c in(1.42,1.50)]))
        # hips, belt of ammunition boxes
        P+=[box(p,(0,.955,-.085),(.060,.075,.030),.012,.12),box(q,(.165,.945,.0),(.028,.080,.075),.012,0,0,.18),box(p,(0,.965,.095),(.085,.055,.030),.012)];D+=[box(p,(0,.965,.0),(.135,.050,.080),.02)];D.append(np.minimum.reduce([box(p,(-.115+i*.0,.0,.0),(.0,.0,.0)) for i in range(1)])+9)
        # head: a slab with one slit of light
        hd=tb(p,(0,1.690,-.015),(.080,.092,.100),.24,.008);hd=np.maximum(hd,-(p[1]-1.60)*0-9+0*z);fr=tb(p,(0,1.655,-.075),(.060,.060,.060),.35,.006,.32);hd=np.minimum(hd,fr);sl=np.maximum(np.abs(y-1.690-.34*X)-.0095,np.maximum(X-.074,z+.075));hd=np.maximum(hd,-sl)
        P+=[hd,box(p,(0,1.772,.000),(.013,.036,.115),.004,-.12),box(q,(.094,1.700,.015),(.010,.050,.045),.004,0,0,-.18),box(q,(.108,1.775,.055),(.006,.070,.022),.003,-.45,0,-.16)];K.append(np.maximum(tb(p,(0,1.622,-.112),(.040,.036,.040),.4,.005,.35),-np.minimum.reduce([np.abs(y-1.612-.018*i+.5*X)-.0035 for i in(-1,0,1)])));L.append(np.maximum(np.abs(y-1.690-.34*X)-.0085,np.maximum(X-.070,np.abs(z+.100)-.012)));D.append(cyl(p,(0,1.50,.0),(0,1.62,-.01),.056))
        # shoulders and arms
        sh=np.minimum(tb(q,(.300,1.500,.01),(.088,.062,.105),-.22,.008,0,0,-.30),tb(q,(.318,1.448,.01),(.070,.050,.092),-.1,.007,0,0,-.18));P+=[np.maximum(sh,-box(q,(.30,1.42,.01),(.055,.06,.07),.02)),box(q,(.335,1.425,.01),(.040,.050,.085),.014,0,0,-.10)];K.append(box(q,(.300,1.572,.01),(.060,.012,.070),.006,0,0,-.20));D+=[ball(q,J['au'],(.068,.068,.068)),path(q,[J['au'],J['af']],[.046,.040]),cyl(q,(.275,1.14,.03),(.375,1.14,.03),.046)]
        P+=[tb(q,(.305,1.285,.005),(.044,.080,.050),.15,.007,0,0,.21)];fa=tb(q,(.352,1.000,-.015),(.054,.125,.064),.22,.007,.16,0,.12);P.append(horn(q,[(.352,1.09,.05),(.362,1.15,.10),(.372,1.20,.17)],.022,4,1.));P.append(np.maximum(fa,-box(q,(.410,1.0,-.01),(.012,.075,.022),.003,.16,0,.12)));D+=[path(q,[J['af'],(.375,.86,-.04)],[.040,.032]),box(q,(.383,.815,-.048),(.028,.045,.042),.012)]
        for i in range(4):D.append(path(q,[(.392,.785,-.083+i*.024),(.398,.735,-.086+i*.024),(.380,.705,-.086+i*.024)],[.0125,.012,.010],.003))
        D.append(path(q,[(.365,.815,-.090),(.350,.765,-.108),(.358,.735,-.105)],[.013,.012,.010],.003))
        # legs
        D+=[ball(q,J['lu'],(.070,.070,.070)),path(q,[J['lu'],J['ls'],(.145,.10,.02)],[.058,.046,.036]),cyl(q,(.078,.50,-.02),(.202,.50,-.02),.050)];P+=[tb(q,(.135,.735,-.018),(.066,.130,.074),.18,.008,-.04,0,.05),tb(q,(.140,.300,-.030),(.054,.140,.064),.24,.008,.05),tb(q,(.140,.525,-.084),(.040,.062,.020),.3,.005,.12)];K+=[box(q,(.140,.400,-.090),(.040,.016,.020),.006),box(q,(.200,.735,-.01),(.010,.080,.040),.004)]
        D+=[cyl(q,(.140,.60,.060),(.143,.24,.075),.017),cyl(q,(.105,.120,.02),(.180,.120,.02),.036)];P+=[box(q,(.143,.055,-.055),(.056,.044,.120),.007,.20),box(q,(.143,.045,.085),(.042,.040,.030),.012)];K.append(box(q,(.143,.022,-.045),(.064,.020,.140),.008));L.append(cyl(q,(.112,1.33,-.150),(.112,1.33,-.158),.011,.002))
        g=9.
        D=[e for e in D];d=np.minimum.reduce(D);return[(10,np.minimum.reduce(P)),(11,d),(7,np.minimum.reduce(K)),(12,np.minimum.reduce(L))]
    def col(m,v,n):
        x,y,z=v.T;a=noise(x*6,y*6,z*6);c=mixc([.060,.066,.072],[.036,.040,.044],a);red=((np.abs(np.abs(x)-.285)<.12)&(y>1.40)&(z>-.2)&(np.abs(x)>.19))|((y>1.76)&(np.abs(x)<.05))|((np.abs(x)>.32)&(y<1.09)&(y>1.02));c=np.where(red[:,None],mixc([.20,.022,.012],[.12,.014,.009],a),c);hz=(np.abs(x)<.2)&(y<.33)&(y>.27)&(z<-.05);c=np.where((hz&(np.sin((x+y)*180)>0))[:,None],A([.42,.27,.03]),c);c[m==11]=[.040,.042,.046];c[m==7]=[.13,.13,.135];c[m==12]=[1.,.10,.035];return c
    par,B=biped(J);b=bweights(J,(.38,.74,-.06),(.143,.05,-.05),(0,1.72,-.03),.13,.055,.075);O={}
    for n,h,tri in(('near',.0072,16000),('far',.016,4200)):
        N=paint(Mesh(),col);sculpt(N,parts,(-.52,-.01,-.32),(.52,1.84,.30),h,tri,B,b,.010,.25);O[n]=N.pack()
    def shield(p):
        x,y,z=p;e=.055*(x/.34)**2;d=np.maximum.reduce([np.abs(z+.05-e)-.016,np.abs(x)-.34,np.abs(y)-.62+.35*np.maximum(0,np.abs(x)-.20)]);d=np.maximum(d,-box(p,(0,.36,-.05),(.17,.030,.2),.01));r=np.maximum.reduce([np.abs(z+.06-e)-.030,np.abs(np.maximum(np.abs(x)-.31,np.abs(y)-.59+.35*np.maximum(0,np.abs(x)-.20)))-.022]);k=np.minimum(r,box(p,(0,-.05,-.075),(.045,.40,.02),.01));L=box(p,(0,.36,-.045),(.165,.024,.006),.003);return[(10,d),(7,k),(11,box(p,(0,0,.015),(.05,.10,.05),.02)),(12,L)]
    def gun(p):
        x,y,z=p;d=np.minimum.reduce([box(p,(0,0,-.05),(.042,.055,.20),.014),box(p,(0,-.085,-.02),(.022,.055,.045),.01),box(p,(0,.01,.20),(.030,.040,.08),.012)]);b_=np.minimum.reduce([cyl(p,(0,.012,-.2),(0,.012,-.62),.019),np.maximum(np.abs(np.sqrt(x*x+(y-.012)**2)-.030)-.006,np.abs(z+.42)-.16+.0*z)]);b_=np.maximum(b_,-np.minimum.reduce([box(p,(0,.012,-.32-.055*i),(.06,.010,.014),.003) for i in range(5)]));b_=np.minimum(b_,cyl(p,(0,.012,-.58),(0,.012,-.66),.036));b_=np.maximum(b_,-cyl(p,(0,.012,-.60),(0,.012,-.70),.017,.001));dr=cyl(p,(-.075,-.055,-.02),(.075,-.055,-.02),.075);return[(10,d),(11,b_),(7,dr),(12,box(p,(0,.062,-.05),(.010,.006,.10),.002))]
    def blade(p):
        x,y,z=p;t=np.clip((-z-.05)/.85,0,1);bl=np.maximum.reduce([np.abs(x)-.012*(1-t*.6)*np.clip((.075-np.abs(y+.02*t))/.05,0.05,1),y-.055+.10*t*t,-y-.075+.02*t,z+.05,-z-.92]);bl=bl*.8;ed=np.maximum.reduce([np.abs(x)-.006,np.abs(y+.076-.02*t)-.010,z+.14,-z-.80]);return[(7,bl),(11,box(p,(0,0,.02),(.030,.060,.10),.012)),(12,ed)]
    def kc(m,v,n):
        x,y,z=v.T;a=noise(x*6,y*6,z*6);c=mixc([.098,.108,.118],[.066,.073,.080],a);st=(np.abs(y+.42)<.07)&(np.abs(x)<.34);c=np.where((st&(np.sin((x+y)*70)>0))[:,None],A([.42,.27,.03]),c);c[m==11]=[.040,.042,.046];c[m==7]=[.17,.17,.18];c[m==12]=[1.,.10,.035];return c
    for n,f,lo,hi,tri in(('shield',shield,(-.40,-.68,-.13),(.40,.68,.12),2600),('gun',gun,(-.12,-.17,-.72),(.12,.10,.32),2800),('blade',blade,(-.06,-.12,-1.0),(.06,.12,.16),1200)):
        N=paint(Mesh(),kc);sculpt(N,f,lo,hi,.0055,tri,soft=.2);O[n]=N.pack()
    O['bones']=bones(J,par,B);write('mech',O)
F=dict(wolf=wolf,hunter=hunter,troll=troll,worm=worm,mech=mech)
if __name__=='__main__':
    for n in sys.argv[1:] or F:F[n]()
