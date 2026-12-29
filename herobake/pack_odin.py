# bone weights and picture coordinates for Odin, then everything into one module the game loads
import numpy as np,base64,json,gzip
import sculpt_odin as m,sculpt as sc
S=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));k=m.k
j=lambda x,y,z:(float((179-x)*k),float((728-y)*k),float((848-z)*k))
P=dict(sh=j(97,186,822),el=j(73,287,818),wr=j(57,386,846),hip=j(142,382,843),kn=j(126,535,844),an=j(119,668,828),hd=j(179,136,846));A={q:np.array(v) for q,v in P.items()}
def load(w):f=np.load(f'/tmp/ref/od_{w}.npz');return f['v'],f['n'],f['t']
# parts: 0 trunk 1 arm 2 bracer 3 thigh 4 greave and sandal 5 belt 6 gorget 7 front cloth 8 cloak on the shoulders 9 toes 10 scales 11 clasp 12 skirt 13 buckle
L=[load(w) for w in('body','jewel','cloth','drape','trim')];v,n,t=m.join(L);src=np.repeat(range(5),[len(q[0]) for q in L]);a=v.T.astype(float).copy();a[0]=np.abs(a[0]);x,y,z=m.px(a);o=a[0]/k
part=np.zeros(len(v),int);b=src==0;D=m.parts(a[:,b]);part[b]=np.argmin(np.abs(np.stack([D[q] for q in('torso','arm','bracer','thigh','gold','belt')]+[np.full(b.sum(),9.)]*3+[D['toes']])),0)
q=b&(part==4)&(y>676);part[b&(part==9)&(y<664)]=4;part[b&(part==0)&(a[1]<1.03)&(y>340)]=3;part[b&(part==1)&(o<62)]=0
g=src==1;J=np.stack([m.gorget(a[:,g]),m.clasp(a[:,g]),m.buckle(a[:,g])]);part[g]=np.array([6,11,13])[np.argmin(np.abs(J),0)]
c=src==2;part[c]=np.where((z[c]>855)&(o[c]<44.5+(y[c]-340)*.012),7,12);part[src==3]=8;part[src==4]=10
# ---- where each point lies in its picture ----
def side(rows,y,x_,z_):
    r=np.array(rows,float);cx=np.interp(y,r[:,0],r[:,1]);cz=np.interp(y,r[:,0],(r[:,3]+r[:,4])/2);s=np.arctan2(cx-x_,z_-cz)/(np.pi/2);return np.where(s>1,2-s,np.where(s<-1,-2-s,s))
uv=np.zeros((len(v),2));w_=-v[:,0]/k
q=np.isin(part,(0,6));uv[q]=np.stack([w_,y],1)[q]
R=[r for r in m.AR if r[0]<290]+m.BR+[[402,57,19,874,826],[452,60,16,880,832]];q=np.isin(part,(1,2));uv[q]=np.stack([side(R,y,x,z),(y-165)/287],1)[q]
q=np.isin(part,(3,4,9));sl=side(m.LG,y,x,z);p_=a.copy();p_[0]=(a[0]-m.FX(119.5))/1.08+m.FX(119.5);f=sc.turn(p_);vf=np.interp(-f[2],[.0,.074,.137,.165,.215],[690,714,744,758,796]);sf=np.clip(f[0]/.052,-1,1);h=S(664,684,y);uv[q]=np.stack([sl*(1-h)+sf*h,(y*(1-h)+vf*h-380)/420],1)[q]
an=np.arctan2(a[0],-(a[2]-m.FZ(842)));q=np.isin(part,(5,12));uv[q]=np.stack([an,y],1)[q]
q=part==7;uv[q]=np.stack([w_/44,(y-337)/209],1)[q];fa,fr=m.fan(a);q=np.isin(part,(8,10));uv[q]=np.stack([fa,fr],1)[q]
q=part==11;uv[q]=np.stack([-(a[0]/k-m.CL[0])/21*1.06,(y-m.CL[1])/21],1)[q];uv[part==11,0]*=-1;q=part==13;uv[q]=np.stack([w_/48,(y-316)/36],1)[q]
# ---- weights ----
def along(o_,e):d=A[e]-A[o_];d/=np.linalg.norm(d);return (a.T-A[o_])@d
u,h,to=m.arm(a),m.handf(a),m.torso(a);da=np.minimum(np.minimum(u,m.bracer(a)),h);low=np.minimum(m.bracer(a),h);pr,pf=along('sh','el'),along('el','wr')
arm=np.clip(.5+(to-da)/.05,0,1)*S(-.09,.05,pr);arm=np.where((pr>.12)&(da<to),1,arm);arm=np.where((part==1)&(pr>.06)|(part==2),1,arm);arm=np.where(np.isin(part,(3,4,5,6,9,11,13)),0,arm)
arm=np.where(np.isin(part,(8,10)),(.12+.80*S(1.60,1.42,a[1]))*S(.165,.27,a[0]),arm)
fore=S(-.04,.035,pf);fore=np.where(low<.004,1,fore);fore=np.where(np.isin(part,(8,10)),0,fore);bod=S(.90,1.05,a[1]);bod=np.where(np.isin(part,(5,6,8,10,11,13)),1,bod)
leg=(1-S(.90,1.04,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*S(-.004,.03,a[0]);leg=np.where(a[1]<.80,1,leg);sh=1-S(.485,.575,a[1]);leg=np.where(np.isin(part,(5,6,8,10,11,13)),0,leg)
kd=S(1.05,.80,a[1])*.9;ks=np.where(part==7,S(-.13,.13,v[:,0]),S(-.07,.07,v[:,0]));Rr=v[:,0]>=0
W=np.zeros((len(v),10));W[:,1]=(1-arm)*(1-leg)*bod;W[:,0]=(1-arm)*(1-leg)*(1-bod)
for q,i,e_ in((Rr,2,6),(~Rr,4,8)):W[q,i]=(arm*(1-fore))[q];W[q,i+1]=(arm*fore)[q];e=(1-arm)*leg;W[q,e_]=(e*(1-sh))[q];W[q,e_+1]=(e*sh)[q]
q=np.isin(part,(7,12));W[q]=0;W[q,0]=(1-kd)[q];W[q,6]=(kd*ks)[q];W[q,8]=(kd*(1-ks))[q]
ix=np.argsort(-W,1)[:,:4];ww=np.take_along_axis(W,ix,1);ww/=ww.sum(1,keepdims=True);q=np.round(ww*255).astype(int);q[:,0]+=255-q.sum(1);print('parts',np.bincount(part),len(v),len(t))
enc=lambda x:base64.b64encode(gzip.compress(np.ascontiguousarray(x).tobytes(),9)).decode()
def geo(V,N,T,**ex):o_=dict(n=len(V),t=len(T),p=enc(np.round(V*16000).astype('<i2')),q=enc(np.round(N*127).astype('i1')),i=enc(T.astype('<u2')));o_.update({a_:enc(b_) for a_,b_ in ex.items()});return o_
hv,hn,ht=load('head');sg=hv.T.astype(float);ha=sg.copy();ha[0]=np.abs(ha[0]);hh,be=m.under(sg);fc=np.minimum(m.face(ha),np.minimum(m.ear(ha),m.neck(ha)));kd=np.argmin(np.stack([fc,hh,be,m.patchf(sg)-.0004]),0)
lv,ln,lt=load('locks');lu=np.load('/tmp/ref/od_lu.npy')
out=dict(body=geo(v,n,t,w=q.astype('u1'),j=ix.astype('u1'),k=part.astype('u1'),u=uv.astype('<f4')),head=geo(hv,hn,ht,k=kd.astype('u1')),locks=geo(lv,ln,lt,u=np.round(lu*np.array([100,100,100,1])).astype('i1')),J={a_:[round(e,4) for e in b_] for a_,b_ in P.items()},K=k)
pic=lambda f:base64.b64encode(open(f,'rb').read()).decode()
js='// Built by herobake/pack_odin.py from the design sheet. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\nexport const '+','.join(f'{e}Pic="{pic("od_"+e+".jpg")}"' for e in('arm','leg','cloth','cloak','breast','gold','face'))+';\n';open('../site/js/odinhero-data.js','w').write(js);print('module',len(js)//1024,'KB')
