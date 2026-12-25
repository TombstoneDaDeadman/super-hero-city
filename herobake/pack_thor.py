# bone weights for Thor, then everything into one module the game loads
import numpy as np,base64,json,gzip
import sculpt_thor as m
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));k=m.k
j=lambda x,y,z:(float((179-x)*k),float((728-y)*k),float((848-z)*k))
P=dict(sh=j(99,186,823),el=j(71,287,818),wr=j(57,386,846),hip=j(142,382,843),kn=j(126,535,844),an=j(119,668,828),hd=j(179,136,846),tie=j(179,71,809));A={q:np.array(v) for q,v in P.items()}
def load(w):f=np.load(f'/tmp/ref/th_{w}.npz');return f['v'],f['n'],f['t']
L=[load(w) for w in('body','kilt','plates')];v,n,t=m.join(L);nb,nk=len(L[0][0]),len(L[1][0]);K=np.repeat([0,7,8],[len(q[0]) for q in L])
a=v.T.astype(float).copy();a[0]=np.abs(a[0]);u,b=m.arm(a);h=m.handf(a);to=m.torso(a);l=m.leg(a);bo=m.boot(a);di=m.disc(v.T.astype(float));di2=m.disc(a);di=np.minimum(di,di2)
D=np.stack([to,np.minimum(u,h),b,l,bo,di]);part=np.argmin(np.abs(D),0);part[(part==3)&(a[1]>1.03)]=0;part[(part==2)&(h<.004)&(a[1]<.93)]=1;part=np.where(K>0,K,part)
da=np.minimum(np.minimum(u,b),h);low=np.minimum(b,h);ax=(a[0]-.0)
def along(o,e):d=A[e]-A[o];d/=np.linalg.norm(d);return (a.T-A[o])@d
pr,pf=along('sh','el'),along('el','wr')
arm=np.clip(.5+(to-da)/.05,0,1)*S(-.09,.05,pr);arm=np.where((pr>.12)&(da<to),1,arm);arm=np.where((part==1)&(pr>.06)|(part==2),1,arm);arm=np.where((part==3)|(part==4)|(part==5),0,arm)
arm=np.where(part==8,.22+.66*S(1.545,1.40,a[1])*S(.20,.29,a[0]),arm)            # the lower plates go with the arm, the top one stays more with the shoulder
fore=S(-.04,.035,pf);fore=np.where(low<.004,1,fore);fore=np.where(part==8,0,fore);body=S(.90,1.05,a[1]);body=np.where((part==8)|(part==5),1,body)
leg=(1-S(.90,1.04,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*S(-.004,.03,a[0]);leg=np.where(a[1]<.80,1,leg);sh=1-S(.485,.575,a[1]);leg=np.where((part==5)|(part==8),0,leg)
# the kilt hangs from the hips: it goes with both legs, half and half in the middle
kd=S(1.04,.80,a[1])*.86;ks=S(-.13,.13,v[:,0]);R=v[:,0]>=0
W=np.zeros((len(v),10));W[:,1]=(1-arm)*(1-leg)*body;W[:,0]=(1-arm)*(1-leg)*(1-body)
for q,i,o in((R,2,6),(~R,4,8)):W[q,i]=(arm*(1-fore))[q];W[q,i+1]=(arm*fore)[q];e=(1-arm)*leg;W[q,o]=(e*(1-sh))[q];W[q,o+1]=(e*sh)[q]
q=part==7;W[q]=0;W[q,0]=(1-kd)[q];W[q,6]=(kd*ks)[q];W[q,8]=(kd*(1-ks))[q]
ix=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1);print('parts',np.bincount(part),len(v),len(t))
enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode()
def geo(V,N,T,**ex):o=dict(n=len(V),t=len(T),p=enc(np.round(V*16000).astype('<i2')),q=enc(np.round(N*127).astype('i1')),i=enc(np.ascontiguousarray(T).astype('<u2')));o.update({a:enc(b) for a,b in ex.items()});return o
hv,hn,ht=load('head');ha=hv.T.astype(float).copy();fc=m.face(ha);be=np.minimum(m.beard(ha),m.locks(ha));hr=m.hair(ha);ea=m.ear(ha);kd=np.where((np.abs(hr)<.003)&(hr<=fc),1,np.where((be<fc)&(be<ea),2,0))   # hair, beard, skin
out=dict(body=geo(v,n,t,w=q.astype('u1'),j=ix.astype('u1'),k=part.astype('u1')),head=geo(hv,hn,ht,w=np.zeros((len(hv),4),'u1'),j=np.zeros((len(hv),4),'u1'),k=kd.astype('u1')),J={k_:[round(e,4) for e in x] for k_,x in P.items()},K=k)
pic=lambda f:base64.b64encode(open(f,'rb').read()).decode()
js='// Built by herobake/pack_thor.py from the design sheet. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\nexport const '+','.join(f'{n}Pic="{pic("th_"+n+".jpg")}"' for n in('limbs','torso','kilt','plates','head','hair'))+';\n';open('../site/js/thorhero-data.js','w').write(js);print('module',len(js)//1024,'KB')
