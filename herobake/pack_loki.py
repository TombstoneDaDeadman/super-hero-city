# bone weights for Loki, shade in the folds and wear on the edges point by point, his pictures on one sheet, then everything into one module the game loads
import numpy as np,base64,json,gzip,cv2
import sculpt_loki as m
from sculpt_thor import join,px
from paint_loki_body import poly
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));k=m.k;R_='/tmp/ref/'
j=lambda x,y,z:(float((179-x)*k),float((728-y)*k),float((848-z)*k))
P=dict(sh=j(99,186,823),el=j(71,287,818),wr=j(57,386,846),hip=j(142,382,843),kn=j(126,535,844),an=j(119,668,828),hd=j(179,138,846));A={q:np.array(v) for q,v in P.items()}
def load(w):q=np.load(f'{R_}lo_{w}.npz');return q['v'],q['n'],q['t']
enc=lambda x:base64.b64encode(gzip.compress(np.ascontiguousarray(x).tobytes(),9)).decode()
def geo(V,N,T,**ex):o=dict(n=len(V),t=len(T),p=enc(np.round(V*16000).astype('<i2')),q=enc(np.round(N*127).astype('i1')),i=enc(T.astype('<u2')));o.update({a:enc(b) for a,b in ex.items()});return o
def along(a,o,e):d=A[e]-A[o];d/=np.linalg.norm(d);return (a.T-A[o])@d
def lit(fn,V,N):
    """for every point: how deep it lies (0 open, 1 a crease) and how sharp the edge is it sits on"""
    f=lambda p:np.concatenate([fn(p[:,i:i+40000]) for i in range(0,p.shape[1],40000)]);p=V.T.astype(float).copy();n=N.T.astype(float);ao=np.zeros(len(V))
    for s_,w_ in((.0025,.9),(.006,.8),(.014,.6)):ao+=w_*np.clip(1-f(p+n*s_)/s_,0,1.2)
    t=np.cross(N,[0,1,.01]);t/=np.maximum(np.linalg.norm(t,axis=1,keepdims=True),1e-6);b=np.cross(N,t);e=.0028;cu=sum(f(p+u.T*e) for u in(t,b,-t,-b))/e;return np.round(np.stack([np.clip(ao/2.3,0,1),np.clip(cu/1.1,0,1)],1)*255).astype('u1')
half=lambda fn:(lambda p:fn(np.stack([np.abs(p[0]),p[1],p[2]])))
def weigh(v,part):
    a=v.T.astype(float).copy();a[0]=np.abs(a[0]);u,sl,b=m.arm(a);h=m.handf(a);to=m.torso(a);low=np.minimum(b,h);da=np.minimum(np.minimum(np.minimum(u,sl),b),h);pr,pf=along(a,'sh','el'),along(a,'el','wr')
    arm=np.clip(.5+(to-da)/.05,0,1)*S(-.09,.05,pr);arm=np.where((pr>.12)&(da<to),1,arm);arm=np.where((part==3)&(pr>.07)|np.isin(part,(1,2)),1,arm);arm=np.where(np.isin(part,(4,5,6,8,9)),0,arm)
    arm=np.where(part==7,.16+.72*S(1.55,1.40,a[1])*S(.19,.29,a[0]),arm);fore=S(-.04,.035,pf);fore=np.where(low<.004,1,fore);fore=np.where(part==7,0,fore);bod=S(.90,1.05,a[1]);bod=np.where(np.isin(part,(7,8)),1,bod)
    leg=(1-S(.90,1.04,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*S(-.004,.03,a[0]);leg=np.where(a[1]<.80,1,leg);sh=1-S(.485,.575,a[1]);leg=np.where(np.isin(part,(1,2,3,7,8)),0,leg);leg=np.where(part==6,.80*S(1.06,.80,a[1]),leg);leg=np.where(part==9,0,leg);sh=np.where(part==6,0,sh);R=v[:,0]>=0
    W=np.zeros((len(v),10));W[:,1]=(1-arm)*(1-leg)*bod;W[:,0]=(1-arm)*(1-leg)*(1-bod)
    for q,i,o in((R,2,6),(~R,4,8)):W[q,i]=(arm*(1-fore))[q];W[q,i+1]=(arm*fore)[q];e=(1-arm)*leg;W[q,o]=(e*(1-sh))[q];W[q,o+1]=(e*sh)[q]
    ix=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1);return dict(w=q.astype('u1'),j=ix.astype('u1'),k=part.astype('u1'))
bv,bn,bt=load('body');a=bv.T.astype(float).copy();a[0]=np.abs(a[0]);u,sl,b=m.arm(a);to=m.torso(a);T_=np.minimum.reduce([f(a) for f in(m.torso,m.collar,m.belt,m.sash,m.plate,m.buckle,m.stud,m.star,m.neck)]);T_=np.minimum(T_,m.straps(a,to));l=m.legt(a);bo=m.boot(a);y=728-a[1]/k
def parts(a):
    """which piece a point belongs to"""
    u,sl,b=m.arm(a);T_=np.minimum.reduce([f(a) for f in(m.torso,m.collar,m.belt,m.sash,m.plate,m.buckle,m.stud,m.star,m.neck)]);T_=np.minimum(T_,m.straps(a,m.torso(a)));l=m.legt(a);y=728-a[1]/k
    D=np.stack([T_,m.handf(a),b,np.minimum(u,sl),np.minimum(np.minimum(l,m.knee(a)),m.greave(a,l)),m.boot(a),m.tasset(a)]);p=np.argmin(np.abs(D),0);p[(p==5)&(y<684)]=4;p[(p==4)&(y>690)]=5;p[(p==4)&(y<366)]=0;p[(p==0)&(y>378)]=4;p[(p==3)&(y>306)]=2;p[(p==2)&(y<290)]=3;p[(p==2)&(y>399)]=1;return p
p=parts(a);ab=lambda q:np.stack([np.abs(q[0]),q[1],q[2]]).astype(float)
def split(v,n,t,A):
    """a triangle belongs to one piece, by its middle: points on a border are doubled"""
    tp=parts(ab(v[t].mean(1).T));key=t.astype(np.int64)*16+tp[:,None];u,inv=np.unique(key,return_inverse=True);i=u//16;return v[i],n[i],inv.reshape(-1,3),[a_[i] for a_ in A],(u%16).astype(int)
pv,pn_,pt=load('plates');pa=pv.T.astype(float).copy();pa[0]=np.abs(pa[0]);q0,q1=m.boss(pa);pk=np.where(np.minimum(np.abs(q0),np.abs(q1))<np.abs(m.plates(pa)),8,7);tv,tn,tt=load('tabard');tk=np.full(len(tv),9)
AB=lit(half(m.body),bv,bn);WB=weigh(bv,p);bv,bn,bt,(AB,ww,wj),p2=split(bv,bn,bt,[AB,WB['w'],WB['j']]);v,n,t=join([(bv,bn,bt),(pv,pn_,pt),(tv,tn,tt)]);part=np.concatenate([p2,pk,tk]);AO=np.concatenate([AB,lit(half(lambda q:np.minimum(m.plates(q),np.minimum(*m.boss(q)))),pv,pn_),lit(m.tabard,tv,tn)]);WR=weigh(np.concatenate([pv,tv]),np.concatenate([pk,tk]));WA=dict(w=np.concatenate([ww,WR['w']]),j=np.concatenate([wj,WR['j']]),k=part.astype('u1'));print('parts',np.bincount(part),len(v),len(t))
hv,hn,ht=load('head');mv,mn,_=load('morph');cv,cn,ct=load('hair');lv,ln,lt=load('locks');lu=np.load(R_+'lo_lu.npy')
# where the red stone and the dagger rest: the first solid point straight in from the front
def on(x,y,up=.0):
    z=np.linspace(-.35,.1,900);p=np.stack([np.full(900,x*k),np.full(900,(728-y)*k),z]);d=half(m.body)(p);return [round(float(c),4) for c in(x*k,(728-y)*k,z[np.argmax(d<up)])]
out=dict(body=geo(v,n,t,a=AO,**WA),head=geo(hv,hn,ht,m=np.round((mv-hv)*16000).astype('<i2'),mn=np.round(mn*127).astype('i1')),cap=geo(cv,cn,ct),locks=geo(lv,ln,lt,u=np.round(lu*np.array([100,100,100,1])).astype('i1')),J={a_:[round(e,4) for e in b_] for a_,b_ in P.items()},K=k,GEM=on(-34.7,304.5),DAG=[on(37,351),on(65,375)])
# the pictures: one sheet of 2304 x 3072, and the same at half size for metal, polish and light
at=dict(torso=(0,0,2304,1152),leg=(0,1152,1024,1472),arm=(1280,1152,1024,736),brace=(1280,1888,1024,640),tasset=(1280,2528,1004,544));C=np.full((3072,2304,3),40,np.uint8);M=np.zeros((1536,1152,3),np.uint8)
for q,(x,y_,w,h) in at.items():
    C[y_:y_+h,x:x+w]=cv2.resize(cv2.imread(f'{R_}lo_{q}.png'),(w,h),interpolation=cv2.INTER_AREA);M[y_//2:(y_+h)//2,x//2:(x+w)//2]=cv2.resize(cv2.imread(f'{R_}lo_{q}_m.png'),(w//2,h//2),interpolation=cv2.INTER_AREA)
jpg=lambda i,q:base64.b64encode(cv2.imencode('.jpg',i,[cv2.IMWRITE_JPEG_QUALITY,q])[1].tobytes()).decode()
pics=dict(suit=jpg(C,86),work=jpg(M,82),face=jpg(cv2.imread(R_+'lo_face.png'),91),grin=jpg(cv2.imread(R_+'lo_grin.png'),91));print({q:len(s)//1024 for q,s in pics.items()},out['GEM'],out['DAG'])
js='// Built by herobake/pack_loki.py from the design sheet. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\nexport const '+','.join(f'{q}Pic="{s}"' for q,s in pics.items())+';\n';open('../site/js/lokihero-data.js','w').write(js);print('module',len(js)//1024,'KB')
