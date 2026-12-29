# Sculpt a rider of the Wild Hunt: a galloping horse with a hooded rider and a lance, forward is -z, metres. Drawn as ghostly light, so only the shape is kept.
import numpy as np,base64
from sculpt import ball,cap,su
from sculpt_vigilante import build
P=lambda *a:np.array(a,np.float64)
def horse(p):
    p=np.stack([np.abs(p[0]),p[1],p[2]]);b=lambda c,r:ball(p,P(*c),P(*r));C=lambda a,b_,r,s:cap(p,P(*a),P(*b_),r,s)
    d=b((0,1.28,-.45),(.27,.33,.36));d=su(d,b((0,1.27,.05),(.27,.30,.50)),.10);d=su(d,b((0,1.33,.55),(.28,.32,.36)),.10)
    d=su(d,C((0,1.42,-.62),(0,1.86,-1.02),.20,.125),.10);d=su(d,C((0,1.52,-.70),(0,1.95,-.98),.10,.08),.06)                       # neck, crest
    d=su(d,C((0,1.93,-1.02),(0,1.72,-1.42),.125,.072),.05);d=su(d,b((0,1.70,-1.45),(.062,.060,.075)),.03);d=su(d,b((.05,1.88,-1.08),(.065,.085,.09)),.03)
    d=su(d,C((.055,2.00,-.98),(.075,2.13,-.99),.030,.008),.02)
    d=su(d,b((.16,1.16,-.50),(.12,.26,.17)),.05);d=su(d,C((.17,1.02,-.52),(.165,.66,-.50),.092,.058),.04);d=su(d,C((.165,.66,-.50),(.16,.27,-.49),.055,.038),.02);d=su(d,C((.16,.27,-.49),(.16,.11,-.55),.044,.042),.015);d=su(d,C((.16,.10,-.56),(.16,.03,-.59),.052,.070),.012)
    d=su(d,b((.17,1.20,.60),(.13,.28,.24)),.05);d=su(d,C((.18,1.03,.62),(.165,.70,.70),.115,.064),.04);d=su(d,C((.165,.70,.70),(.16,.28,.62),.056,.040),.02);d=su(d,C((.16,.28,.62),(.16,.11,.56),.045,.042),.015);d=su(d,C((.16,.10,.55),(.16,.03,.52),.052,.070),.012)
    x,y,z=p;return d
def tail(p):
    q=[(0,1.50,.86),(0,1.50,1.10),(0,1.30,1.42),(0,1.12,1.75),(0,1.08,2.05)];r=[.05,.085,.10,.075,.015];d=cap(p,P(*q[0]),P(*q[1]),r[0],r[1])
    for i in range(1,4):d=su(d,cap(p,P(*q[i]),P(*q[i+1]),r[i],r[i+1]),.03)
    for i in range(6):                                                                                                              # the mane, blown back
        z=-.98+i*.09;y=1.98-i*.085;d=np.minimum(d,cap(p,P(0,y,z),P((i%2-.5)*.10,y+.10,z+.38),.055,.012))
    return d
def rider(p):
    a=np.stack([np.abs(p[0]),p[1],p[2]]);C=lambda u,v,r,s,q=p:cap(q,P(*u),P(*v),r,s);d=C((0,1.62,.02),(0,2.12,-.14),.17,.20);d=su(d,ball(p,P(0,2.16,-.15),P(.25,.13,.16)),.07)
    h=ball(p,P(0,2.45,-.24),P(.135,.17,.155));h=su(h,C((0,2.52,-.18),(0,2.46,.06),.10,.02),.05);h=-su(-h,ball(p,P(0,2.42,-.37),P(.085,.115,.075)),.02);d=su(d,h,.06)     # hood with nothing in it
    d=su(d,C((.14,1.60,-.02),(.32,1.32,-.30),.11,.085,a),.05);d=su(d,C((.32,1.32,-.30),(.33,.92,-.18),.08,.06,a),.03);d=su(d,C((.33,.92,-.18),(.33,.86,-.36),.055,.045,a),.02)
    d=su(d,C((.24,2.16,-.14),(.40,1.93,-.24),.09,.07),.04);d=su(d,C((.40,1.93,-.24),(.38,1.98,-.52),.07,.055),.03);d=su(d,C((-.24,2.16,-.14),(-.26,1.92,-.36),.09,.07),.04);d=su(d,C((-.26,1.92,-.36),(-.08,1.80,-.62),.07,.05),.03)
    for i,x in enumerate((-.20,-.07,.07,.20)):d=su(d,C((x,2.10,-.02),(x*1.9,1.82-.06*(i%2),.78+.16*(i%2)),.075,.018),.05)                                    # cloak
    d=np.minimum(d,C((.40,1.90,.62),(.37,2.05,-1.75),.022,.020));d=np.minimum(d,C((.37,2.05,-1.72),(.366,2.075,-2.15),.050,.004));return d
S=lambda a,b,q:np.clip((q-a)/(b-a),0,1)**2*(3-2*np.clip((q-a)/(b-a),0,1));V=[];N=[];T=[];L=[];c=0
for f,lo,hi,h,n in((horse,(-.45,-.06,-1.62),(.45,2.22,1.12),.014,5200),(tail,(-.22,.95,-1.1),(.22,2.25,2.12),.012,900),(rider,(-.55,.76,-2.2),(.55,2.68,1.06),.013,3600)):
    v,n_,t=build(f,lo,hi,h,n);x,y,z=v.T
    if f is horse:w=S(1.08,.90,y);k=np.where(w>0,np.where(z<0,1,2),0)
    elif f is tail:w=np.where(z>.8,S(.9,2.05,z),0);k=np.where(z>.8,3,0)
    else:w=S(.05,.9,z)*(y>1.5)*(np.hypot(x-.4,0)>.06);k=np.where(w>0,5,4)
    V.append(v);N.append(n_);T.append(t+c);L.append(np.stack([k,w*1000],1));c+=len(v);print(f.__name__,v.shape,t.shape)
v,n,t,l=map(np.concatenate,(V,N,T,L));q=lambda a,s:base64.b64encode(np.round(a*s).astype('<i2').tobytes()).decode()
js='// Built by herobake/sculpt_hunt.py. Do not edit by hand.\nexport default{p:"'+q(v,14000)+'",n:"'+q(n,32000)+'",k:"'+q(l,1)+'",i:"'+base64.b64encode(t.astype('<u2').tobytes()).decode()+'"};\n';open('../site/js/hunt-data.js','w').write(js);print(len(js)//1024,'KB')
import cv2
def view(R):
    a=v@R.T;m=n@R.T;im=np.zeros((500,760),np.float32)
    for f in t[np.argsort(a[t].mean(1)[:,2])]:
        c=a[f];s=np.clip(m[f].mean(0)@np.array([.4,.6,.7]),0.05,1);cv2.fillPoly(im,[np.int32(np.stack([c[:,0]*170+380,480-c[:,1]*170],1))],float(s))
    return im
c=np.array;cv2.imwrite('/tmp/w/hunt.png',255.*np.hstack([view(c([[0,0,1],[0,1,0],[-1,0,0]])*[1,1,1.]),view(c([[-.7,0,.7],[0,1,0],[-.7,0,-.7]]))]))
