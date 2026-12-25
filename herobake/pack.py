# weights for the bones, then everything into one module the game loads
import numpy as np,base64,json,gzip
from sculpt import *
m=np.load('/tmp/ref/mesh.npz');S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
P=dict(sh=(Xf(178),Yf(335),Zs(895)),el=(Xf(124),Yf(528),Zs(885)),wr=(Xf(88),Yf(700),Zs(934)),hip=(Xf(268),Yf(716),Zs(922)),kn=(Xf(238),Yf(1000),Zs(930)),an=(Xf(223),Yf(1290),Zs(895)),hd=(0,Yf(228),Zs(905)),cl=(Xf(246),Yf(300),Zs(1009)))
A={k:np.array(v) for k,v in P.items()}
v=m['bv'];a=v.T.astype(float).copy();a[0]=np.abs(a[0]);u,g,w=arm(a);h=handf(a);t=torso(a);l=leg(a);b=boot(a);co=collar(a);dr=drape(a);cl=clasp(a)
D=np.stack([t,np.minimum(np.minimum(u,g),np.minimum(w,h)),l,b,dr,cl*0+9,co]);part=np.argmin(np.abs(D)+np.array([0,0,0,0,0,-.001,0])[:,None],0);part[(part==2)&(a[1]>1.0)]=0
da=D[1];ud=A['el']-A['sh'];ul=np.linalg.norm(ud);ud/=ul;pr=((a.T-A['sh'])@ud);fd=A['wr']-A['el'];fd/=np.linalg.norm(fd);pf=((a.T-A['el'])@fd)
arm_=np.clip(.5+(t-da)/.06,0,1)*S(-.09,.05,pr);arm_=np.where((pr>.12)&(da<t),1,arm_);arm_=np.where(part==4,arm_*.35*S(.12,.24,a[0]),arm_);arm_=np.where((part==5)|(part==6)|(part==2)|(part==3),0,arm_)
fore=S(-.04,.035,pf);fore=np.where(np.minimum(np.minimum(g,w),h)<.004,1,fore)
body_=S(.90,1.12,a[1]);legw=(1-S(.86,1.0,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*S(-.004,.03,a[0]);legw=np.where(a[1]<.80,1,legw);sh=1-S(.535,.625,a[1])
# bones: 0 root 1 body 2 armR 3 foreR 4 armL 5 foreL 6 legR 7 shinR 8 legL 9 shinL
W=np.zeros((len(v),10));R_=v[:,0]>=0;isarm=arm_*np.where((part==1)|(part==0)|(part==4),1,0);legw=np.where(part==1,0,legw);body_=np.where(np.isin(part,(1,4,5,6)),1,body_)
W[:,1]=(1-isarm)*(1-legw)*body_;W[:,0]=(1-isarm)*(1-legw)*(1-body_)
for s,i,j in((R_,2,6),(~R_,4,8)):
    W[s,i]=(isarm*(1-fore))[s];W[s,i+1]=(isarm*fore)[s];q=((1-isarm)*legw);W[s,j]=(q*(1-sh))[s];W[s,j+1]=(q*sh)[s]
ix=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1)
print('weights',np.bincount(part,minlength=7),W.sum(1).min())
def enc(x):return base64.b64encode(gzip.compress(x.tobytes(),9)).decode()
def geo(key,**ex):
    V,N,T=m[key+'v'],m[key+'n'],m[key+'t'];o=dict(n=len(V),t=len(T),p=enc(np.round(V*16000).astype('<i2')),q=enc(np.round(N*127).astype('i1')),i=enc(np.ascontiguousarray(T).astype('<u2')));o.update({a:enc(b) for a,b in ex.items()});return o
out=dict(body=geo('b',w=q.astype('u1'),j=ix.astype('u1'),k=part.astype('u1')),head=geo('h'),hair=geo('r'),J={k:[round(float(e),4) for e in x] for k,x in P.items()},K=K)
js='// Built by herobake/pack.py from the design sheet. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\nexport const bodyPic="'+base64.b64encode(open('body.jpg','rb').read()).decode()+'",headPic="'+base64.b64encode(open('head.jpg','rb').read()).decode()+'";\n'
open('../site/js/powerhero-data.js','w').write(js);print('module',len(js)//1024,'KB')
