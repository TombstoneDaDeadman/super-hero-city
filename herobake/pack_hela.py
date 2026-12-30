# bone weights for Hela, then everything into one module the game loads
import numpy as np,base64,json,gzip
import sculpt_hela as m,sculpt_freya as f,sculpt_odin as od
from sculpt_thor import join,px
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));k=m.k
j=lambda x,y,z:(float((179-x)*k),float((728-y)*k),float((848-z)*k))
P=dict(sh=j(111,186,823),el=j(90,287,819),wr=j(61.5,386,849),hip=j(142,382,843),kn=j(124,535,844),an=j(117,668,830),hd=j(179,138,846));A={q:np.array(v) for q,v in P.items()}
def load(w):q=np.load(f'/tmp/ref/he_{w}.npz');return q['v'],q['n'],q['t']
enc=lambda x:base64.b64encode(gzip.compress(np.ascontiguousarray(x).tobytes(),9)).decode()
def geo(V,N,T,**ex):o=dict(n=len(V),t=len(T),p=enc(np.round(V*16000).astype('<i2')),q=enc(np.round(N*127).astype('i1')),i=enc(T.astype('<u2')));o.update({a:enc(b) for a,b in ex.items()});return o
def along(a,o,e):d=A[e]-A[o];d/=np.linalg.norm(d);return (a.T-A[o])@d
def weigh(v,part):
    a=v.T.astype(float).copy();a[0]=np.abs(a[0]);u,b,st=m.arm(a);h=m.handf(a);to=m.torso(a);low=np.minimum(b,h);da=np.minimum(np.minimum(u,b),h);pr,pf=along(a,'sh','el'),along(a,'el','wr')
    arm=np.clip(.5+(to-da)/.05,0,1)*S(-.09,.05,pr);arm=np.where((pr>.12)&(da<to),1,arm);arm=np.where(np.isin(part,(1,9))&(pr>.06)|(part==2),1,arm);arm=np.where(np.isin(part,(3,4,5,6)),0,arm);arm=np.where((part==9)&(a[1]>1.42),0,arm)
    arm=np.where(part==8,np.maximum(S(-.07,.09,pr)*S(.15,.215,a[0]),.25*S(.12,.2,a[0])),arm);fore=S(-.04,.035,pf);fore=np.where(low<.004,1,fore);fore=np.where(part==8,0,fore);bod=S(.90,1.05,a[1]);bod=np.where(np.isin(part,(5,6,8,9)),1,bod)
    leg=(1-S(.90,1.04,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*S(-.004,.03,a[0]);leg=np.where(a[1]<.80,1,leg);sh=1-S(.485,.575,a[1]);leg=np.where(np.isin(part,(1,2,5,6,8,9)),0,leg);R=v[:,0]>=0
    W=np.zeros((len(v),10));W[:,1]=(1-arm)*(1-leg)*bod;W[:,0]=(1-arm)*(1-leg)*(1-bod)
    for q,i,o in((R,2,6),(~R,4,8)):W[q,i]=(arm*(1-fore))[q];W[q,i+1]=(arm*fore)[q];e=(1-arm)*leg;W[q,o]=(e*(1-sh))[q];W[q,o+1]=(e*sh)[q]
    kd=S(1.04,.74,a[1])*.80;ks=S(-.13,.13,v[:,0]);q=part==7;W[q]=0;W[q,0]=(1-kd)[q];W[q,6]=(kd*ks)[q];W[q,8]=(kd*(1-ks))[q]
    ix=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1);return dict(w=q.astype('u1'),j=ix.astype('u1'),k=part.astype('u1'))
bv,bn,bt=load('body');dv,dn,dt=load('drape');v,n,t=join([(bv,bn,bt),(dv,dn,dt)]);a=bv.T.astype(float).copy();a[0]=np.abs(a[0]);u,b,st=m.arm(a)
D=np.stack([m.torso(a),u,np.minimum(b,m.handf(a)),m.leg(a),m.boot(a),m.belts(a),m.buckle(a),np.full(len(bv),9.),np.full(len(bv),9.),np.minimum(st,m.choker(a))]);p=np.argmin(np.abs(D),0)
y=a[1];p[(p==3)&(y>1.03)]=0;p[(p==4)&(y>.56)]=3;p[(p==3)&(y<.44)]=4;p[(p==0)&(y<.96)]=3;p[np.isin(p,(5,6))&(y<.98)]=3;p[(p==2)&(a[0]<.17)]=0;p[np.isin(p,(5,6))&(a[0]>.24)]=2;p=np.where(p==9,np.where((u<m.torso(a))&(a[0]>.17),1,0),p)
part=np.concatenate([p,np.full(len(dv),8)]);print('parts',np.bincount(part),len(v),len(t))
sv,sn,st_=load('skirt');hv,hn,ht=load('head');ha=hv.T.astype(float).copy();ha[0]=np.abs(ha[0]);fc=np.minimum(m.face(ha),np.minimum(f.ear(ha),m.neck(ha)));kd=np.argmin(np.abs(np.stack([fc,m.skull(ha),m.hood(ha)])),0)
lv,ln,lt=load('locks');lu=np.load('/tmp/ref/he_lu.npy');ev,en,et=load('seat')
out=dict(body=geo(v,n,t,**weigh(v,part)),skirt=geo(sv,sn,st_,**weigh(sv,np.full(len(sv),7))),head=geo(hv,hn,ht,k=kd.astype('u1')),locks=geo(lv,ln,lt,u=np.round(lu*np.array([100,100,100,1])).astype('i1')),seat=geo(ev,en,et),J={a_:[round(e,4) for e in b_] for a_,b_ in P.items()},K=k,SEAT=m.SEAT)
js='// Built by herobake/pack_hela.py from the design sheet. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\nexport const facePic="'+base64.b64encode(open('hl_face.jpg','rb').read()).decode()+'";\n';open('../site/js/helahero-data.js','w').write(js);print('module',len(js)//1024,'KB')
