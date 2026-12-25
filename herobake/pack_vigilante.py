# bone weights for the vigilante, then everything into one module the game loads
import numpy as np,base64,json,gzip
import sculpt as s
from sculpt import Xf,Yf,Zs,K
import sculpt_vigilante as v_
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
P=dict(sh=(Xf(178),Yf(335),Zs(895)),el=(Xf(124),Yf(528),Zs(885)),wr=(Xf(88),Yf(700),Zs(934)),hip=(Xf(268),Yf(716),Zs(922)),kn=(Xf(238),Yf(1000),Zs(930)),an=(Xf(223),Yf(1290),Zs(895)),hd=(0,Yf(228),Zs(905)),c1=v_.surf(157,185),c2=v_.surf(221,308));A={k:np.array(v) for k,v in P.items()}
def load(w):m=np.load(f'/tmp/ref/v_{w}.npz');return m['v'],m['n'],m['t']
bv,bn,bt=load('body');cv,cn,ct=load('coat');ck=np.load('/tmp/ref/v_ck.npy').astype(int);v=np.concatenate([bv,cv]);n=np.concatenate([bn,cn]);t=np.concatenate([bt,ct+len(bv)])
a=bv.T.astype(float).copy();a[0]=np.abs(a[0]);u,pa,g,w=v_.arm(a);h=v_.handf(a);to=v_.torso(a);l=v_.leg(a);b=v_.boot(a);D=np.stack([to,np.minimum(np.minimum(u,g),np.minimum(w,h)),l,b,pa]);part=np.argmin(np.abs(D),0);part[(part==2)&(a[1]>1.0)]=0
a=v.T.astype(float).copy();a[0]=np.abs(a[0]);nb=len(bv);pad=lambda q,f:np.concatenate([q,np.full(len(cv),f)]);part=np.concatenate([part,ck]);t_=pad(to,-1);da=pad(D[1],1);low=pad(np.minimum(np.minimum(g,w),h),1)
ud=A['el']-A['sh'];ud/=np.linalg.norm(ud);pr=((a.T-A['sh'])@ud);fd=A['wr']-A['el'];fd/=np.linalg.norm(fd);pf=((a.T-A['el'])@fd)
arm=np.clip(.5+(t_-da)/.06,0,1)*S(-.09,.05,pr);arm=np.where((pr>.12)&(da<t_),1,arm);arm=np.where(part==4,1,arm);arm=np.where((part==2)|(part==3),0,arm);arm=np.where(part>=7,.32*S(.17,.27,a[0])*S(1.40,1.48,a[1]),arm)
fore=S(-.04,.035,pf);fore=np.where(low<.004,1,fore);fore=np.where((part==4)|(part>=7),0,fore);body=S(.84,1.0,a[1]);body=np.where((part==1)|(part==4)|(part>=7),1,body)
leg=(1-S(.86,1.0,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*S(-.004,.03,a[0]);leg=np.where(a[1]<.80,1,leg);leg=np.where((part==1)|(part==4)|(part>=7),0,leg);sh=1-S(.535,.625,a[1])
W=np.zeros((len(v),10));R=v[:,0]>=0;W[:,1]=(1-arm)*(1-leg)*body;W[:,0]=(1-arm)*(1-leg)*(1-body)
for q,i,j in((R,2,6),(~R,4,8)):W[q,i]=(arm*(1-fore))[q];W[q,i+1]=(arm*fore)[q];e=(1-arm)*leg;W[q,j]=(e*(1-sh))[q];W[q,j+1]=(e*sh)[q]
ix=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1);print('parts',np.bincount(part),len(v),len(t))
enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode()
def geo(V,N,T,**ex):o=dict(n=len(V),t=len(T),p=enc(np.round(V*16000).astype('<i2')),q=enc(np.round(N*127).astype('i1')),i=enc(np.ascontiguousarray(T).astype('<u2')));o.update({a:enc(b) for a,b in ex.items()});return o
out=dict(body=geo(v,n,t,w=q.astype('u1'),j=ix.astype('u1'),k=part.astype('u1')),head=geo(*load('head')),J={k:[round(float(e),4) for e in x] for k,x in P.items()},K=K*2)
pic=lambda f:base64.b64encode(open(f,'rb').read()).decode()
js='// Built by herobake/pack_vigilante.py from the design sheet. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\nexport const bodyPic="'+pic('v_body.jpg')+'",coatPic="'+pic('v_coat.jpg')+'",headPic="'+pic('v_head.jpg')+'";\n';open('../site/js/vigilhero-data.js','w').write(js);print('module',len(js)//1024,'KB')
