# Bone weights for the Ut-Gar, a light copy of him for the swarm, and everything into one module.
import numpy as np,base64,json,gzip
import fast_simplification as fs
from scipy.spatial import cKDTree
import sculpt_utgar as m
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));k=m.k;A={q:np.array(v) for q,v in m.J.items()}
def load(w):f=np.load(f'/tmp/ref/u_{w}.npz');return f['v'],f['n'],f['t']
L=[load(w) for w in('body','kilt','plates')];v,n,t=m.join(L);K=np.repeat([0,7,8],[len(q[0]) for q in L]);a=v.T.astype(float).copy();a[0]=np.abs(a[0])
to,st,u,h,b,l,f=[q(a) for q in(m.torso,m.straps,m.arm,m.hand,m.gaunt,m.leg,m.foot)];part=np.argmin(np.abs(np.stack([to,np.minimum(u,h),b,np.minimum(l,f),st])),0);part=np.array([0,1,2,3,0])[part];part[(part==3)&(a[1]>1.0)]=0;part=np.where(K>0,K,part)
buckle=(part==0)&(st<.004)&(a[1]>(m.FL-392)*k)&(a[1]<(m.FL-300)*k)&(a[0]<40*k)&(a[2]<(840-893)*k);part[buckle]=5
da=np.minimum(np.minimum(u,b),h);low=np.minimum(b,h)
def along(o,e):d=A[e]-A[o];d/=np.linalg.norm(d);return (a.T-A[o])@d
pr,pf=along('sh','el'),along('el','wr');arm=np.clip(.5+(to-da)/.05,0,1)*S(-.09,.05,pr);arm=np.where((pr>.12)&(da<to),1,arm);arm=np.where(((part==1)&(pr>.06))|(part==2),1,arm);arm=np.where((part==3)|(part==5)|((part==0)&(st<.003)),0,arm)
arm=np.where(part==8,.18+.62*S(1.53,1.40,a[1])*S(.20,.30,a[0]),arm);fore=S(-.04,.035,pf);fore=np.where((low<.004)&(part!=8),1,fore);fore=np.where(part==8,0,fore);body=S(.90,1.05,a[1]);body=np.where((part==8)|(part==5),1,body)
leg=(1-S(.90,1.04,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*S(-.004,.03,a[0]);leg=np.where(a[1]<.80,1,leg);sh=1-S(.485,.575,a[1]);leg=np.where((part==5)|(part==8),0,leg)
kd=S(1.03,.78,a[1])*.86;ks=S(-.13,.13,v[:,0]);R=v[:,0]>=0;W=np.zeros((len(v),10));W[:,1]=(1-arm)*(1-leg)*body;W[:,0]=(1-arm)*(1-leg)*(1-body)
for q,i,o in((R,2,6),(~R,4,8)):W[q,i]=(arm*(1-fore))[q];W[q,i+1]=(arm*fore)[q];e=(1-arm)*leg;W[q,o]=(e*(1-sh))[q];W[q,o+1]=(e*sh)[q]
q=part==7;W[q]=0;W[q,0]=(1-kd)[q];W[q,6]=(kd*ks)[q];W[q,8]=(kd*(1-ks))[q]
ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w/=w.sum(1,keepdims=True);w=np.round(w*255).astype(int);w[:,0]+=255-w.sum(1)
hv,hn,ht=load('head');ha=hv.T.astype(float).copy();ha[0]=np.abs(ha[0]);D=np.abs(np.stack([np.minimum(np.minimum(m.face(ha),m.ear(ha)),m.neck(ha)),np.minimum(m.hair(ha),m.beard(ha)),m.horn(ha),m.teeth(ha)]));hk=10+np.argmin(D,0)
enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode()
def geo(V,N,T,w,j,kk):return dict(n=len(V),t=len(T),p=enc(np.round(V*16000).astype('<i2')),q=enc(np.round(N*127).astype('i1')),i=enc(np.ascontiguousarray(T).astype('<u2')),w=enc(w.astype('u1')),j=enc(j.astype('u1')),k=enc(kk.astype('u1')))
def light(V,N,T,w,j,kk,c):
    v2,t2=fs.simplify(V,np.ascontiguousarray(T).astype(np.int32),target_count=c);i=cKDTree(V).query(v2)[1];return geo(v2,N[i],t2,w[i],j[i],kk[i])
z=np.zeros((len(hv),4),int);out=dict(body=geo(v,n,t,w,ix,part),head=geo(hv,hn,ht,z,z,hk),lbody=light(v,n,t,w,ix,part,5200),lhead=light(hv,hn,ht,z,z,hk,2600),J={a_:[float(e) for e in x] for a_,x in m.J.items()},K=k,**json.load(open('/tmp/ref/ut_at.json')))
print(np.bincount(part),np.bincount(hk));js='// Built by herobake/pack_utgar.py from the design sheet. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\nexport const pic="'+base64.b64encode(open('ut_all.jpg','rb').read()).decode()+'";\n';open('../trailer/utgar-data.js','w').write(js);print(len(js)//1024,'KB')
