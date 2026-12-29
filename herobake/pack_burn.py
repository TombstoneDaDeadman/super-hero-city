# bone weights and stripe coordinates for Afterburn, then everything into one module the game loads
import numpy as np,base64,json,gzip
import sculpt_burn as m
from scipy.interpolate import PchipInterpolator as PC
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));k=m.k
j=lambda x,y,z:(float((178.5-x)*k),float((728-y)*k),float((848-z)*k))
P=dict(sh=j(102,186,829),el=j(76,282,820),wr=j(55.5,376,849),hip=j(140,376,843),kn=j(127,516,848),an=j(120.5,664,829),hd=j(178.5,134,838));A={q:np.array(v) for q,v in P.items()}
def load(w):f=np.load(f'/tmp/ref/b_{w}.npz');return f['v'],f['n'],f['t']
v,n,t=load('body');a=v.T.astype(float).copy();a[0]=np.abs(a[0]);u=m.arm(a);h=m.handf(a);to=np.minimum(m.torso(a),m.neck(a));l=m.leg(a);bo=m.boot(a);D=np.stack([to,np.minimum(u,h),l,bo]);part=np.argmin(np.abs(D),0);part[(part==2)&(a[1]>1.0)]=0
ud=A['el']-A['sh'];ud/=np.linalg.norm(ud);pr=(a.T-A['sh'])@ud;fd=A['wr']-A['el'];fd/=np.linalg.norm(fd);pf=(a.T-A['el'])@fd
arm=np.clip(.5+(to-u)/.05,0,1)*S(-.09,.05,pr);arm=np.where((pr>.12)&(u<to),1,arm);arm=np.where((part==2)|(part==3),0,arm);fore=S(-.04,.035,pf);fore=np.where(h<.004,1,fore);body=S(.84,1.0,a[1]);body=np.where(part==1,1,body)
leg=(1-S(.86,1.0,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*S(-.004,.03,a[0]);leg=np.where(a[1]<.80,1,leg);leg=np.where(part==1,0,leg);sh=1-S(.535,.625,a[1])
W=np.zeros((len(v),10));R=v[:,0]>=0;W[:,1]=(1-arm)*(1-leg)*body;W[:,0]=(1-arm)*(1-leg)*(1-body)
for q,i,o in((R,2,6),(~R,4,8)):W[q,i]=(arm*(1-fore))[q];W[q,i+1]=(arm*fore)[q];e=(1-arm)*leg;W[q,o]=(e*(1-sh))[q];W[q,o+1]=(e*sh)[q]
ix=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1);print('parts',np.bincount(part),len(v),len(t))
# where a point lies round its limb (0: straight outwards, 1: inwards) and how deep it sits between the muscles
X=a[0]/k;Y=728-a[1]/k;Z=848-a[2]/k
LEG=np.array([[280,14,850],[330,24,850],[368,34,846],[410,39,850],[450,43,849],[490,46,848],[522,49,843],[552,52,831],[592,54,825],[632,57.5,826],[668,58,831],[728,58,834]],float)
ARM=np.array([[255,92,820],[280,103,821],[310,112,828],[330,116,833],[350,120.5,840],[366,123,846.5],[389,122.5,854]],float)
def round_(T):c=np.clip(Y,T[0,0],T[-1,0]);return np.arctan2(np.abs(Z-PC(T[:,0],T[:,2])(c)),X-PC(T[:,0],T[:,1])(c))/np.pi
turn=np.where(part==1,round_(ARM),round_(LEG))
no=n.T.copy();no[0]*=np.where(v[:,0]<0,-1,1);ao=np.ones(len(v))
for r in(.008,.02,.04):e=a+no*r;e[0]=np.abs(e[0]);ao*=np.clip(np.where(part==1,np.minimum(m.arm(e),m.handf(e)),m.body(e))/r,0,1)**.45
print('hollows',np.percentile(ao,(1,10,50,90)))
enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode()
def geo(V,N,T,**ex):o=dict(n=len(V),t=len(T),p=enc(np.round(V*16000).astype('<i2')),q=enc(np.round(N*127).astype('i1')),i=enc(np.ascontiguousarray(T).astype('<u2')));o.update({a:enc(b) for a,b in ex.items()});return o
u8=lambda *c:np.round(np.clip(np.stack(c,1),0,1)*255).astype('u1')
def far(V):q=V.T.astype(float);return np.stack([m.PIV[i]+(q[i]-m.PIV[i])/m.HS for i in range(3)])
hv,hn,ht=load('head');hq=far(hv);hq[0]=np.abs(hq[0]);hw=m.window(hq)/k;hd=hq+hn.T*np.array([1,1,1])[:,None]*.012;hd[0]=np.where(hv[:,0]<0,-1,1)*(far(hv)[0]+hn[:,0]*.012);hd[0]=np.abs(hd[0]);hao=np.clip(m.head_(hd)/.012,0,1)**.6
gv,gn,gt=load('goggle');ga,gm=m.gco(np.abs(far(gv)*np.array([1,1,1])[:,None])*np.array([1,1,1])[:,None] if 0 else np.concatenate([np.abs(far(gv)[:1]),far(gv)[1:]]))
out=dict(body=geo(v,n,t,w=q.astype('u1'),j=ix.astype('u1'),k=part.astype('u1'),s=u8(turn,ao)),head=geo(hv,hn,ht,s=u8(hw/12+.5,hao)),goggle=geo(gv,gn,gt,s=u8(ga/np.pi,gm/16)),J={a:[round(e,4) for e in x] for a,x in P.items()},K=k,piv=[float(e) for e in m.PIV],hs=m.HS)
js='// Built by herobake/pack_burn.py from the design sheet. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\nexport const facePic="'+base64.b64encode(open('bn_face.jpg','rb').read()).decode()+'";\n';open('../site/js/burnhero-data.js','w').write(js);print('module',len(js)//1024,'KB')
