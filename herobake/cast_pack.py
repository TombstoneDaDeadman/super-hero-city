# Paints and packs the people of the story scenes: the sheet's own pictures, enlarged and freed of outline and backdrop, and the sculpt with its bones.
import cv2,numpy as np,base64,gzip,json,sys,os
from scipy import ndimage as N
from common import up
from cast import *
BK,HK=2.4,6.0   # how much the pictures of body and head are enlarged
OUT='../site/js/cast/'
def fill(img,m,er=3,soft=1.4):
    m=cv2.erode(m.astype(np.uint8),np.ones((3,3),np.uint8),iterations=er);i=N.distance_transform_edt(m==0,return_distances=False,return_indices=True);o=img[i[0],i[1]];b=cv2.GaussianBlur(o,(0,0),soft);return np.where((m>0)[...,None],o,b)
def big(a,k):
    b=up(a,4,10);return cv2.resize(b,(int(round(a.shape[1]*k)),int(round(a.shape[0]*k))),interpolation=cv2.INTER_AREA if k<4 else cv2.INTER_CUBIC)
def near(im,c,t,w=.55):
    a=cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2LAB).astype(float);c=np.asarray(c,float);return np.sqrt(((a[...,0]-c[0])*w)**2+(a[...,1]-c[1])**2+(a[...,2]-c[2])**2)<t
def skin_of(b):
    o=b.o;fx,fy=int(o['cx']),int((o['nose'][0]+o['mouth'][0])/2);im=cv2.cvtColor(b.im,cv2.COLOR_BGR2LAB).astype(float);x=int(o['cx']+o['face']*.55);y=int(o['nose'][0]-4);return np.median(im[y-3:y+4,x-4:x+5].reshape(-1,3),0)
def paint_body(b):
    o=b.o;im=b.im.copy();y0=int(o['collar']-46);y1=int(o['fy']+4);sk=skin_of(b);T=[];M={}
    fx0,fx1=int(o['front'][0]-4),int(o['front'][2]+4);f=fill(im,b.mf)[y0:y1,fx0:fx1];M['F']=(fx0,f.shape[1]);T.append(f)
    # the side without arm and hand, for the legs
    a=np.array(o['arm']);wy=o['wr'][1];box=np.zeros(im.shape[:2],bool);box[wy-8:wy+104,int(a[-1,1]-26):int(a[-1,2]+22)]=True;h=near(im,sk,38)&box;l,n=N.label(h)
    if n:h=l==1+np.argmax(N.sum(h,l,range(1,n+1)))
    h=cv2.dilate(N.binary_fill_holes(h).astype(np.uint8),np.ones((3,3),np.uint8),iterations=4)>0;arm=np.zeros(im.shape[:2],np.uint8);cv2.fillPoly(arm,[np.round(np.r_[a[:,[1,0]],a[::-1][:,[2,0]]]).astype(int)],1);arm=arm>0
    sx0,sx1=int(o['side'][0]-4),int(o['side'][2]+4);keep=b.ms&~h&~cv2.dilate(arm.astype(np.uint8),np.ones((3,3)),iterations=3).astype(bool);s=fill(im,keep)[y0:y1,sx0:sx1];M['S']=(sx0,s.shape[1]);T.append(s)
    bx0,bx1=int(o['back'][0]-4),int(o['back'][2]+4);k=fill(im,b.mb)[y0:y1,bx0:bx1];M['B']=(bx0,k.shape[1]);T.append(k)
    ax0,ax1=int(a[:,1].min()-4),int(a[:,2].max()+4);A=fill(im,arm,2)[y0:y1,ax0:ax1];M['A']=(ax0,A.shape[1]);T.append(A)
    T=[big(x,BK) for x in T];x=0
    for q,t in zip('FSBA',T):M[q]=[M[q][0],x,t.shape[1]];x+=t.shape[1]
    P=np.hstack(T);return P,dict(y0=y0,k=BK,w=P.shape[1],h=P.shape[0],**M)
def paint_head(b):
    o=b.o;im=b.im.copy().astype(np.uint8);f=o['face'];y0=int(o['front'][1]-6);low=int(o['chin']+10);cx=o['cx'];ex,ey,ew,eh=o['eye'];side=o['side']
    if b.o['hair']:low=max([low,int(b.hairR[-1,0]+6)]+[int(c[1]+r[1]+4) for c,r in o.get('extra',())]+[int(a[1]+6) for c in o.get('tails',()) for a in c])
    w=int(f+30);T=[];M={}
    # without the clothes below the chin
    clip=lambda m,c,x0,x1:(lambda q:(q.__setitem__(slice(int(o['collar']-8),None),False),q)[1])(m.copy()) if low<o['collar']+40 and 'tails' not in o else m
    F=fill(im,clip(b.mf,cx,0,0),2,1.0)[y0:low,int(cx)-w:int(cx)+w];F=big(F,HK)
    # eyes are drawn by the game, they look and blink; here the lids are closed over them
    hole=np.zeros(F.shape[:2],np.uint8)
    for s in(-1,1):
        c=((cx-int(cx)+w+s*ex)*HK,(ey-y0)*HK);t=np.linspace(-1.12,1.12,40);up_=-(1-np.abs(t/1.12)**2.2)*(eh+1.9)*HK;lo=(1-(t/1.12)**2)*(eh*.75+1.4)*HK;pt=np.r_[np.c_[c[0]+t*ew*HK,c[1]+up_],np.c_[c[0]+t*ew*HK,c[1]+lo][::-1]];cv2.fillPoly(hole,[np.round(pt).astype(int)],1)
    F=cv2.inpaint(F,hole,9,cv2.INPAINT_TELEA);M['F']=(int(cx)-w,F.shape[1]);T.append(F)
    S=im.copy();m=clip(b.ms,cx,0,0).astype(np.uint8);x1=o['ear'][2]
    # eye, nostril and lips belong to the front picture
    pr=np.zeros(m.shape,np.uint8)
    for y in range(int(o['brow']-5),int(o['chin']+2)):
        zf=b.fb(y);lim=zf+ (26 if y<ey+8 else 20 if y<o['nose'][0]+4 else 22);pr[y,:int(lim)]=1
    sk=near(im,skin_of(b),20);ok=(m>0)&((pr==0)|False)
    if o.get('beard'):ok|=(m>0)&(np.arange(im.shape[0])[:,None]>o['mouth'][0]+9)
    S=fill(im,ok,1,1.0);keep=cv2.erode(m,np.ones((3,3),np.uint8),iterations=2);S=np.where(((m>0)&(pr==0))[...,None],fill(im,m,2,1.0),S);sx0,sx1=int(side[0]-4),int(side[2]+8);S=big(S[y0:low,sx0:sx1].astype(np.uint8),HK);M['S']=(sx0,S.shape[1]);T.append(S)
    B=fill(im,clip(b.mb,cx,0,0),2,1.0)[y0:low,int(o['bx'])-w:int(o['bx'])+w];B=big(B,HK);M['B']=(int(o['bx'])-w,B.shape[1]);T.append(B);x=0
    for q,t in zip('FSB',T):M[q]=[M[q][0],x,t.shape[1]];x+=t.shape[1]
    P=np.hstack(T);return P,dict(y0=y0,k=HK,w=P.shape[1],h=P.shape[0],**M)
def weights(b,v):
    o=b.o;a=v.T.astype(float).copy();a[0]=np.abs(a[0]);t,ar,l,sh,n=b.parts(a);D=np.stack([t,ar,l,sh,n+.0006]);part=np.argmin(np.abs(D),0)
    J=joints(b);S=np.array(J['sh']);E=np.array(J['el']);W_=np.array(J['wr']);ud=E-S;ul=np.linalg.norm(ud);ud/=ul;fd=W_-E;fd/=np.linalg.norm(fd);pr=(a.T-S)@ud;pf=(a.T-E)@fd
    arm_=np.clip(.5+(t-ar)/.05,0,1)*st(-.085,.055,pr);arm_=np.where((pr>.13)&(ar<t+.004),1,arm_);arm_=np.where((part==4)|(part==2)|(part==3),0,arm_);fore=st(-.042,.038,pf)
    kn=J['kn'][1];body_=st(.90,1.12,a[1]);legw=(1-st(.85,1.0,a[1]-.10*np.clip(a[0]-.1,-.05,.1)))*st(-.004,.035,a[0]);legw=np.where(a[1]<.79,1,legw);shin=1-st(kn-.05,kn+.045,a[1])
    isarm=arm_*np.where((part==1)|(part==0),1,0);legw=np.where(part==1,0,legw);body_=np.where((part==1)|(part==4),1,body_);hd=np.where(part==4,st(J['hd'][1]-.075,J['hd'][1]-.005,a[1]),0)
    an=J['an'][1];foot=1-st(an-.045,an+.035,a[1]);foot=np.where(part==3,np.maximum(foot,st(an+.05,an,a[1])),foot);chest=st(1.06,1.26,a[1])*(1-st(1.38,1.5,a[1]))
    W=np.zeros((len(v),14));R=v[:,0]>=0;b_=(1-isarm)*(1-legw)*body_*(1-hd);W[:,13]=hd;W[:,1]=b_*(1-chest);W[:,12]=b_*chest;W[:,0]=(1-isarm)*(1-legw)*(1-body_)
    for s,i,j,k in((R,2,6,10),(~R,4,8,11)):
        W[s,i]=(isarm*(1-fore))[s];W[s,i+1]=(isarm*fore)[s];q=(1-isarm)*legw;W[s,j]=(q*(1-shin))[s];W[s,j+1]=(q*shin*(1-foot))[s];W[s,k]=(q*shin*foot)[s]
    ix=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,ix,1);w/=np.maximum(w.sum(1,keepdims=True),1e-6);q=np.round(w*255).astype(int);q[:,0]+=255-q.sum(1);return q.astype('u1'),ix.astype('u1'),part.astype('u1')
def joints(b):
    o=b.o;F=lambda x,y,z:[float(b.X(x)),float(b.Y(y)),float(b.Z(z))];A=np.array(o['arm']);mid=lambda y:float(np.interp(y,A[:,0],(A[:,1]+A[:,2])/2));L=b.legR;at=lambda y,i:float(np.interp(y,L[:,0],L[:,i]));z=lambda y:(at(y,3)+at(y,4))/2
    # the shoulder sits a little inside the sleeve's outline
    return dict(sh=F(o['sh'][0]+2,o['sh'][1]+4,mid(o['sh'][1]+10)),el=F(o['el'][0],o['el'][1],mid(o['el'][1])),wr=F(o['wr'][0],o['wr'][1],mid(o['wr'][1])),hip=F(at(o['crotch']+10,1),o['hip'],z(o['crotch']+10)),kn=F(at(o['knee'],1),o['knee'],z(o['knee'])+3),an=F(at(o['ank'],1),o['ank']+14,z(o['ank'])+4),hd=[0,float(b.Y(o['chin']-2)),float(b.Z((o['ear'][2]+o['ear'][3])/2+2))])
enc=lambda x:base64.b64encode(gzip.compress(np.ascontiguousarray(x).tobytes(),9)).decode()
def geo(m,**e):
    v,n,t=m;assert len(v)<65536;return dict(n=len(v),t=len(t),p=enc(np.round(v*16000).astype('<i2')),q=enc(np.round(n*127).astype('i1')),i=enc(t.astype('<u2')),**{k:enc(a) for k,a in e.items()})
def jpg(P,q=86):return base64.b64encode(cv2.imencode('.jpg',P,[cv2.IMWRITE_JPEG_QUALITY,q,cv2.IMWRITE_JPEG_OPTIMIZE,1])[1].tobytes()).decode()
def limits(b):
    """how far to the side the front picture still shows the body and not an arm: 24 heights from the collar to the legs; and the neck"""
    o=b.o;ys=np.linspace(o['collar']-6,o['crotch']+9,24);py=o['pit'][0] if 'tl' not in o else 330;t=b.torsoR;h=b.hipR;L=[]
    for y in ys:L.append(float(np.interp(y,t[:,0],t[:,2])-2.5+(0 if o.get('f') else 16)*st(20,70,py-y)-(10 if o.get('f') else 0)*st(py-95,py-70,y)*st(py+50,py+25,y) if y<o['hem'] else np.interp(y,h[:,0],h[:,2])-2.5))
    return [round(x-3,1) for x in L],[float(ys[0]),float(ys[-1])],float(np.median(b.neckR[:,2])-2.5)
def face_info(b):
    o=b.o;K=b.K;return dict(K=K,cx=o['cx'],bx=o['bx'],zc=o['zc'],fy=o['fy'],eye=list(o['eye']),mouth=list(o['mouth']),nose=list(o['nose']),brow=o['brow'],hair=o.get('hairc'),face=o['face'],chin=o['chin'],ear=list(o['ear']),iris=o['iris'],skin=[int(c) for c in cv2.cvtColor(np.uint8([[skin_of(b)]]),cv2.COLOR_LAB2BGR)[0,0][::-1]],zf=float(b.Z(b.fb(o['mouth'][0]))),hand=o.get('hand',.93 if o.get('f') else 1))
def pack(name,b,h=None,shape=None,q=1,hat=None,res=None):
    """b: whose body, h: whose head (the same when left out). shape: write the bare body into a file of its own, which several people share"""
    global BK,HK
    if res:BK,HK=res
    h=h or b;os.makedirs(OUT,exist_ok=True);B,_,_=sculpt(b,q,'b');_,H,R=sculpt(h,q,'h');pb,mb=paint_body(b);ph,mh=paint_head(h)
    w,ix,k=weights(b,B[0]);S=dict(body=geo(B,w=w,j=ix,k=k),J={a:[round(c,4) for c in v] for a,v in joints(b).items()},lim=limits(b),bS=[b.K,b.o['cx'],b.o['bx'],b.o['zc'],b.o['fy']]);hk=np.zeros(len(H[0]),'u1')
    for m,c in((R,1),(hat and build(lambda p:hat(h,p),*hat.box(h),.0026*q,hat.n,.0016),2)):
        if m:hk=np.r_[hk,np.full(len(m[0]),c,'u1')];H=(np.r_[H[0],m[0]],np.r_[H[1],m[1]],np.r_[H[2],m[2]+len(H[0])])
    cv2.imwrite(f'/tmp/k/c/{name}_b.jpg',pb);cv2.imwrite(f'/tmp/k/c/{name}_h.jpg',ph);d=dict(head=geo(H,k=hk),hd=[round(c,4) for c in joints(h)['hd']],face=face_info(h),mb=mb,mh=mh);js=lambda d:json.dumps(d,separators=(',',':'),default=float);top='// Built by herobake/cast_pack.py. Do not edit by hand.\n'
    if shape:d['shape']=shape;open(f'{OUT}{shape}.js','w').write(top+'export default '+js(S)+';\n')
    else:d.update(S)
    s=top+'export default '+js(d)+';\nexport const body="'+jpg(pb,84)+'",head="'+jpg(ph,86)+'";\n';open(f'{OUT}{name}.js','w').write(s);print(name,len(s)//1024,'KB',pb.shape,ph.shape);return b
if __name__=='__main__':
    if 'hand' in sys.argv:
        from cast_hand import make
        v,n,t,c=make();open(OUT+'hand.js','w').write('// Built by herobake/cast_pack.py\nexport default '+json.dumps(geo((v,n,t),c=np.round(c*255).astype('u1')),separators=(',',':'))+';\n')
    for n in sys.argv[1:]:
        if n!='hand':pack(n,Body(n))
