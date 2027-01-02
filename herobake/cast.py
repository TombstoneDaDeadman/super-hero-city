# Sculpts a person from the three views of a design sheet: the outlines give every width and depth, the landmarks of cast_sheets.py the rest.
# Units: about metres on a body whose hip is at .92 (the game scales it); front is -z, his right is +x.
import numpy as np,cv2,sys,json,base64,gzip
from scipy import ndimage as N
from scipy.interpolate import PchipInterpolator as PC
from skimage.measure import marching_cubes
import fast_simplification as fs
from sculpt import ball,cap,su,ss
from cast_sheets import S as SH
G=lambda a,s:N.gaussian_filter1d(a,s,mode='nearest')
st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def mask(im):
    m=(255-im.astype(int).min(2))>26;bg=~N.binary_closing(m,iterations=1);l,_=N.label(bg);return l!=l[2,2]
class Body:
    def __init__(s,name,im=None,o=None,m=None):
        s.name=name;s.o=o=o or SH[name];s.im=im if im is not None else cv2.imread(f"design-kin-{o['sheet']}.png");s.K=.92/(o['fy']-o['hip']);s.m=mask(s.im) if m is None else m.copy();s.g=lambda k:s.o[k]
        if o.get('specks',1):
            w=s.im.min(2)>225;w[:o['collar']]=False;w[o['hem']+70:]=False;l,n=N.label(w&s.m);z=np.bincount(l.ravel());bad=(z>6)&(z<900);bad[0]=False;s.m&=~bad[l]
        if 'white' in o:
            x0,y0,x1,y1=o['white'];s.m[y0:y1,x0:x1]&=s.im[y0:y1,x0:x1].min(2)<150
        for k in('front','side','back'):
            x0,y0,x1,y1=o[k];m=np.zeros(s.m.shape,bool);m[y0:y1,x0:x1]=s.m[y0:y1,x0:x1];setattr(s,'m'+k[0],m)
        s.rows()
    X=lambda s,x:(s.o['cx']-x)*s.K
    Y=lambda s,y:(s.o['fy']-y)*s.K
    Z=lambda s,z:(z-s.o['zc'])*s.K
    def run(s,m,y,x):
        """the stretch of filled pixels in row y that holds x"""
        r=m[int(round(y))];x=int(round(x))
        if not r[x]:
            q=np.flatnonzero(r);
            if len(q)==0:return(x,x)
            x=q[np.argmin(abs(q-x))]
        a=x
        while r[a-1]:a-=1
        b=x
        while r[b+1]:b+=1
        return a,b+1
    def rows(s):
        o=s.o;cx=o['cx'];K=s.K;ed=1.5 # half of the drawn outline stays outside
        # --- body: as wide as the gap to the arms allows
        py,px=o['pit'];W=cx-px;R=[]
        top=o['collar']-6
        tl=o.get('tl');TL=(lambda y:cx-np.interp(y,[a for a,_ in tl],[b for _,b in tl])) if tl else None
        for y in range(top,o['hem']+1,3):
            a,b=s.run(s.mf,y,cx);hw=(b-a)/2-ed;c=(a+b)/2
            if TL:hw=min(hw,TL(y)-ed+1);c=cx
            elif y<py+26:lim=W+1+16*st(70,130,py-y);hw=min(hw,lim);c=cx
            za,zb=s.run(s.ms,y,o['zc']-5);R.append((y,c,hw,za+ed,zb-ed))
        s.torsoR=s.smooth(R,1.6)
        # --- hips, down to where the legs part
        R=[]
        for y in range(o['hem']-22,o['crotch']+10,3):
            yy=max(y,o['hem']+4);yy=min(yy,o['crotch']-2);a,b=s.run(s.mf,yy,cx);k=.93 if y<o['hem']+3 else 1;za,zb=s.run(s.ms,yy,o['zc']);e=10*st(o['crotch']-16,o['crotch']+10,y);w_=(b-a)/2
            if TL:w_=min(w_,TL(yy));a,b=cx-w_,cx+w_
            R.append((y,(a+b)/2,(w_-ed)*k-e*1.5,za+ed+e+(4 if y<o['hem']+3 else 0),zb-ed-e-(4 if y<o['hem']+3 else 0)))
        s.hipR=s.smooth(R,1.5)
        # --- one leg, the mean of both
        s.cuff=s.find_cuff();R=[]
        for y in range(o['crotch']-34,s.cuff+1,3):
            yy=max(y,o['crotch']+9)
            a,b=s.run(s.mf,yy,2*cx-(cx+ (cx-o['front'][0])*.42));c2,d2=s.run(s.mf,yy,cx+(cx-o['front'][0])*.42);out=((cx-a)+(d2-cx))/2;inn=((cx-b)+(c2-cx))/2;inn=max(inn,1) if y>=o['crotch'] else 1
            if TL:out=min(out,TL(yy))
            za,zb=s.run(s.ms,yy,o['zc']);R.append((y,cx-(out+inn)/2,(out-inn)/2-ed*.7,za+ed,zb-ed))
        s.legR=s.smooth(R,1.3)
        # --- shoe
        R=[]
        for y in range(s.cuff-16,o['fy']+1,3):
            yy=max(y,s.cuff+4);a,b=s.run(s.mf,yy,cx-(cx-o['front'][0])*.62);c2,d2=s.run(s.mf,yy,cx+(cx-o['front'][0])*.62);out=((cx-a)+(d2-cx))/2;inn=((cx-b)+(c2-cx))/2;za,zb=s.run(s.ms,yy,o['zc']);R.append((y,cx-(out+inn)/2,(out-inn)/2-ed,za+ed,zb-ed))
        s.shoeR=s.smooth(R,1.0)
        # --- arm
        A=np.array(o['arm'],float);R=[];wy=o['wr'][1]
        for y in range(int(A[0,0]),wy+5,3):
            a,b=s.run(s.mf,y,o['sh'][0]-6 if y<py else np.interp(y,[py,o['el'][1],wy],[(o['front'][0]+px)/2,o['el'][0],o['wr'][0]]));a2,b2=s.run(s.mf,y,2*cx-(o['sh'][0]-6 if y<py else np.interp(y,[py,o['el'][1],wy],[(o['front'][0]+px)/2,o['el'][0],o['wr'][0]])))
            out=((cx-a)+(b2-cx))/2
            if 'ai' in o:inn=cx-np.interp(y,[a for a,_ in o['ai']],[b for _,b in o['ai']]);inn=min(inn,out-14) if y<300 else inn
            elif TL and y<o.get('tle',999):inn=TL(y)-np.interp(y,[A[0,0],A[0,0]+60],[14,0])
            elif y<py:inn=min(W+np.interp(y,[A[0,0],py-6,py],[-16,-2,-1]),out-14)
            else:inn=((cx-b)+(a2-cx))/2
            z0=np.interp(y,A[:,0],A[:,1]);z1=np.interp(y,A[:,0],A[:,2]);R.append((y,cx-(out+inn)/2,max((out-inn)/2-ed,3),z0+ed,z1-ed))
        s.armR=s.smooth(R,1.2)
        # --- neck
        R=[];cy=int(o['chin']);
        for y in range(cy-48,o['collar']+22,3):
            yy=np.clip(y,cy+3,o['collar']-7);a,b=s.run(s.mf,yy,cx);za,zb=s.run(s.ms,yy,o['ear'][3]+4);hw=(b-a)/2-ed
            R.append((y,cx,min(hw,o['face']*.92),max(za+ed,o['ear'][2]-12),zb-ed-14*st(cy-8,cy-48,y)))
        s.neckR=s.smooth(R,2)
    def find_cuff(s):
        """where the trousers (or the bare ankle) end on the shoe: the shoe is where the side view grows quickly to the front"""
        o=s.o;w=[(s.run(s.ms,y,o['zc'])[1]-s.run(s.ms,y,o['zc'])[0]) for y in range(o['ank']-60,o['fy']-4)];w=np.array(w,float);b=np.median(w[:20]);i=np.argmax(w>b*1.22);return o['ank']-60+int(i)+(8 if o.get('bare') else 12)
    def smooth(s,R,k):
        r=np.array(R,float)
        for i in range(1,5):r[:,i]=G(r[:,i],k)
        return r
    def tube(s,p,r,n=2.0,shift=None):
        """like sculpt.tube, for rows read from the pictures"""
        y=s.Y(r[:,0])[::-1];cx=s.X(r[:,1])[::-1];hw=(r[:,2]*s.K)[::-1];zf=s.Z(r[:,3])[::-1];zb=s.Z(r[:,4])[::-1]
        Y=np.clip(p[1],y[0],y[-1]);X=p[0]-np.interp(Y,y,cx)
        if shift is not None:X=X-shift
        a=np.interp(Y,y,zf);b=np.interp(Y,y,zb);Z=p[2]-(a+b)/2;W=np.interp(Y,y,hw);D=(b-a)/2
        q=(np.abs(X/W)**n+np.abs(Z/D)**n)**(1/n);m=np.minimum(W,D);L=np.sqrt(X*X+Z*Z)+1e-6
        d=np.where(q>1e-3,L*(1-1/np.maximum(q,1e-3)),-m);d=np.maximum(d,-m);e=np.abs(p[1]-Y);return np.where(e>0,np.where(d>0,np.sqrt(d*d+e*e),np.maximum(d,e)),d)
    # ---- parts of the body ----
    def parts(s,p):
        o=s.o;q=p.copy();q[0]=np.abs(q[0]);f=o.get('f')
        t=s.tube(q,s.torsoR,2.15 if f else 2.3);hi=s.tube(q,s.hipR,2.2);l=s.tube(q,s.legR,2.15);h=su(hi,l,.035)
        zc=s.Z((s.legR[-1,3]+s.legR[-1,4])/2);sh=s.tube(q,s.shoeR,2.55,shift=-.16*(q[2]-zc)*st(s.Y(s.cuff)+.02,.05,q[1]));sh=np.maximum(sh,.001-q[1])
        a=s.tube(q,s.armR,2.05);n=s.tube(q,s.neckR,2.1)
        return t,a,h,sh,n
    def body(s,p):
        o=s.o;t,a,h,sh,n=s.parts(p);d=su(t,a,.030*st(s.Y(o['pit'][0]),s.Y(o['pit'][0]-50),p[1])+.004);d=np.minimum(d,h);d=np.minimum(d,sh);return su(d,n,.004)
    # ---- head ----
    def headset(s):
        o=s.o;cx=o['cx'];ys=np.arange(int(o['top'])-2,int(o['chin'])+6);e0,e1,ex0,ex1=o['ear'];H=dict()
        zf=np.array([s.run(s.ms,y,ex0-8)[0]+1.5 for y in ys],float);zb=np.array([s.run(s.ms,y,ex0-8)[1]-1.5 for y in ys],float)
        ey=o['eye'][1];by=o['brow'];ny=o['nose'][0];my=o['mouth'][0];ch=o['chin'];hl=max(o['hairline'],o['top']+14);f=lambda y:zf[int(round(y))-ys[0]]
        # the plain face without nose and lips, then what stands out from it
        top=o['top'];bz=f(by-4)+.5;hz=f(hl+5)+.5 if o['hairline']>o['top'] else f(top+26)
        kn=[(top,bz+27),(top+4,bz+16),(top+12,min(bz+7,hz+6)),(hl+6 if o['hairline']>top else top+26,hz),(by-4,bz),(ey+2,bz+3.5),(ny,bz+2.5),(my,(bz+f(ch-9))/2+3.0),(ch-9,f(ch-9)+.5),(ch-3,f(ch-6)+4),(ch+1,f(ch-6)+13)]
        kn=sorted(dict(kn).items());s.fb=PC([a for a,_ in kn],[b for _,b in kn]);base=s.fb(ys);rel=np.clip(base-zf,-1,18);rel[ys<by-2]=0;rel[ys>ch-4]=0;s.rel=(ys,G(rel,.8))
        fw=o['face'];J=o.get('jaw',1);mid=(top+by)/2
        sk=[(top,8,bz+27,bz+44),(top+4,fw*.60,bz+16,bz+62),(top+14,fw*.90,0,bz+82),(by,fw*1.0,0,bz+90),(e0+8,fw*1.0,0,bz+89),((e0+e1)/2+6,fw*.985,0,bz+82),(my-2,fw*.93*J,0,bz+70),((my+ch)/2,fw*.74*J,0,bz+52),(ch-5,fw*.50*J,0,bz+32),(ch+1,fw*.24*J,0,bz+22)]
        sk=np.array([(a,b,s.fb(a) if c==0 else c,d) for a,b,c,d in sk]);yy=np.linspace(sk[0,0],sk[-1,0],120);P_=[PC(sk[:,0],sk[:,i])(yy) for i in(1,2,3)];P_[1]=s.fb(yy)
        back=s.mb;bk=np.array([s.run(s.ms,y,ex0)[1] for y in yy]);P_[2]=np.minimum(P_[2],np.where(yy<e1-6,bk-(7 if o['hair'] else 1.5),9999))
        s.skullR=np.stack([yy,np.full_like(yy,cx),P_[0],P_[1],P_[2]],1)
        s.hairset()
    def face(s,p):
        o=s.o;K=s.K;q=p.copy();ax=np.abs(q[0]);y=o['fy']-q[1]/K;X=ax/K;ey=o['eye'][1];ny,nw=o['nose'];my,mw=o['mouth'];ys,rel=s.rel
        r=np.interp(y,ys,rel,left=0,right=0);w=np.interp(y,[ey-8,ey,ny-9,ny-3,ny+3,my-5,my,my+6,o['chin']-2],[10,5.2,6.5,nw*.86,nw*.80,mw*.78,mw*.82,mw*.72,nw*1.3]);pw=np.interp(y,[ey,ny-8,ny-3,ny+3,my],[2.,2.2,3.0,2.8,2.4])
        front=st(s.Z(o['ear'][2]-6),s.Z(o['ear'][2]-22),q[2]);q[2]=q[2]+r*K*np.exp(-(X/w)**pw)*front
        d=s.tube(q,s.skullR,2.22)
        ex,_,ew,eh=o['eye'];zf=s.Z(s.fb(ey));c=(ex*K,s.Y(ey),zf+.3*ex*K*.30)
        dz=(s.Z(float(np.interp(ey,s.skullR[:,0],s.skullR[:,4])))-zf)/2;zf=zf+dz*(1-(1-(ex/o['face'])**2.22)**.45)-.001;a=np.stack([ax,p[1],p[2]]);d=ss(d,ball(a,(ex*K*.96,s.Y(ey-1),zf-.004),(ew*K*1.15,eh*K*1.9,.0105)),.009);d=su(d,ball(a,(ex*K*1.02,s.Y(ey),zf+.0135),(ew*K*1.0,eh*K*1.7,.0125)),.006)
        # nostrils are painted; wings of the nose
        d=su(d,ball(a,(nw*.66*K,s.Y(ny-4),s.Z(s.fb(ny)-.5)),(nw*.32*K,3.8*K,5*K)),.006)
        d=ss(d,ball(a,(ex*K*1.25,s.Y(ny+5),s.Z(s.fb(ny)+2)),(9*K,13*K,3.5*K)),.02)
        if o['hair']:d=np.maximum(d,np.where(y<o['hairline']+12,s.tube(p,s.hairR,2.1)+.011*st(o['hairline']+12,o['hairline']-4,y),-1))
        # ears
        e0,e1,x0,x1=o['ear'];ow=[s.run(s.mf,yy,o['cx']) for yy in range(int(e0+5),int(e1-8))];hw=np.median([(b-a)/2 for a,b in ow]);ec=(s.K*(hw-8.2),s.Y((e0+e1)/2),s.Z((x0+x1)/2));e=ball(a,ec,(4.0*K,(e1-e0)/2*K*1.02,(x1-x0)/2*K),.30,'y');e=ss(e,ball(a,(ec[0]+3.6*K,ec[1]+1.5*K,ec[2]-.4*K),(2.6*K,(e1-e0)*.33*K,(x1-x0)*.30*K),.30,'y'),.004);d=su(d,e,.006)
        return d
    def hairset(s):
        o=s.o;s.hm=None
        if not o['hair']:return
        im=cv2.cvtColor(s.im,cv2.COLOR_BGR2LAB).astype(float);fx,fy=int(o['cx']+o['face']*.25),int((o['hairline']+o['brow'])/2+1);skin=np.median(im[fy-2:fy+3,fx-4:fx+5].reshape(-1,3),0);s.skin=skin
        def hair(m,box,seed,ylim,ears):
            d=np.sqrt(((im[...,0]-skin[0])*.55)**2+(im[...,1]-skin[1])**2+(im[...,2]-skin[2])**2);sk=(d<o.get('skd',26))&m;sk=N.binary_opening(sk,iterations=1);sk=N.binary_closing(sk,iterations=2);l,n=N.label(sk);q=np.argwhere(l>0);q=q[np.argmin(np.abs(q-[seed[1],seed[0]]).sum(1))];k=l==l[q[0],q[1]];k=N.binary_fill_holes(k)
            for(x0,y0,x1,y1) in ears:k[int(y0):int(y1),int(x0):int(x1)]=True
            h=m&~k;h[int(ylim):]=False;h[:,:box[0]]=False;h[:,box[2]:]=False;h=N.binary_opening(h,iterations=2);h=N.binary_closing(h,iterations=2);return h
        e0,e1,x0,x1=o['ear'];cx=o['cx'];F=o['front'];hw=s.run(s.mf,(e0+e1)/2,cx);f=o['face']
        s.hf=hair(s.mf,F,(fx,fy),e0+14,[(cx-f+1,o['brow']-4,cx+f-1,o['chin']),(hw[0]-1,e0,cx-f+3,e1),(cx+f-3,e0,hw[1]+1,e1)])
        s.hs=hair(s.ms,o['side'],(int(x0-16),int(o['brow']+2)),o['nape'],[(s.fb(o['brow'])-14,o['brow']-3,x0-9,o['chin']+20),(x0+1,e0+2,x1-1,e1)])
        sd=lambda h:G2(N.distance_transform_edt(~h)-N.distance_transform_edt(h),1.0)
        s.sf=sd(s.hf);s.ss_=sd(s.hs)
        # outline of head and hair together
        R=[];nape=np.flatnonzero(s.hs.any(1))[-1]
        for y in range(np.flatnonzero(s.mf.any(1))[0]+1,nape+6,2):
            a,b=s.run(s.mf,y,cx);za,zb=s.run(s.ms,y,x0);hw_=(b-a)/2-1
            if y>e0-4:hw_=min(hw_,f+3.5)
            zb=min(zb,o.get('hairback',9999));za=min(za,zb-30);R.append((y,cx,min(hw_,o.get('hairw',999)),za+1,zb-1))
        s.hairR=s.smooth(R,1.2);r=s.hairR;r[0,2]=min(r[0,2],12)
        g=cv2.cvtColor(s.im,cv2.COLOR_BGR2GRAY).astype(float);s.lum=cv2.GaussianBlur(g,(0,0),.8)
    def pix(s,a,X,Y):return N.map_coordinates(a,[np.clip(Y,0,a.shape[0]-1),np.clip(X,0,a.shape[1]-1)],order=1)
    def relief(s,p):
        """light strands stand out, ink lies deep: read from the three pictures, by where the hair faces"""
        o=s.o;K=s.K;y=o['fy']-p[1]/K;c=s.Z((o['ear'][2]+o['ear'][3])/2);nx=np.abs(p[0])/(o['face']*K);nz=(p[2]-c)/(o['face']*1.25*K);w=st(-.15,.25,nx-np.abs(nz))
        f=s.pix(s.lum,o['cx']-p[0]/K,y);b=s.pix(s.lum,o['bx']+p[0]/K,y);d=s.pix(s.lum,p[2]/K+o['zc'],y);v=np.where(nz<0,f,b)*(1-w)+d*w;return np.clip(v,0,110)/110
    def hair(s,p):
        o=s.o;K=s.K;d=s.tube(p,s.hairR,2.1)-.001
        y=o['fy']-p[1]/K;sf=s.pix(s.sf,o['cx']-p[0]/K,y)*K;sd=s.pix(s.ss_,p[2]/K+o['zc'],y)*K
        ze=s.Z(o['ear'][2]-4);fr=st(ze+.012,ze-.012,p[2]);cl=np.maximum(sd,np.where(fr>0,sf-(1-fr)*.05,-1))+.0008;sk=s.tube(p,s.skullR,2.22);d=np.maximum(d,cl)
        # towards its edge the hair gets thin and lies down on the skin
        d=np.maximum(d,(sk-.0015-1.5*np.maximum(-cl,0))*.55)
        if 'extra' in o:
            for c,r in o['extra']:d=su(d,ball(p,(s.X(c[0]),s.Y(c[1]),s.Z(c[2])),tuple(k*K for k in r)),.006)
        if 'tails' in o:
            for c in o['tails']:
                P=[(s.X(a),s.Y(b),s.Z(z),r*K) for a,b,z,r in c]
                for i in range(len(P)-1):d=su(d,cap(p,P[i][:3],P[i+1][:3],P[i][3],P[i+1][3]),.0035)
        a=dict(curls=.0075,fade=.0035,twists=.0075,braids=.006,locks=.0075)[o['hair']];return d+a*(.45-s.relief(p))
def G2(a,s):return N.gaussian_filter(a,s)
def build(fn,lo,hi,h,target,nh=.0022):
    ax=[np.arange(l,u+h,h,dtype=np.float32) for l,u in zip(lo,hi)];p=np.stack(np.meshgrid(*ax,indexing='ij'));d=fn(p).astype(np.float32);v,t,_,_=marching_cubes(d,0,spacing=(h,)*3);v=(v+np.array(lo)).astype(np.float32)
    v,t=fs.simplify(v,t.astype(np.int32),target_count=int(target));q=v.T.astype(float);g=np.stack([fn(q+np.array(o)[:,None]*nh)-fn(q-np.array(o)[:,None]*nh) for o in np.eye(3)],1);g/=np.maximum(np.linalg.norm(g,axis=1,keepdims=True),1e-9)
    f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]])
    if (f*g[t[:,0]]).sum()<0:t=t[:,::-1]
    # loose crumbs away
    from scipy.sparse import coo_matrix;from scipy.sparse.csgraph import connected_components as CC
    n,l=CC(coo_matrix((np.ones(len(t)*2),(np.r_[t[:,0],t[:,1]],np.r_[t[:,1],t[:,2]])),shape=(len(v),)*2),False);c=np.bincount(l);ok=c[l]>60;ix=np.cumsum(ok)-1;t=ix[t[ok[t].all(1)]];return v[ok],g[ok].astype(np.float32),t.astype(np.int32)
def sculpt(b,q=1,what='bh'):
    b.headset();x=(b.o['cx']-b.o['front'][0])*b.K+.02;top=b.Y(b.o['chin']-48)
    B=H=R=None
    if 'b' in what:B=build(b.body,(-x,-.008,-.30),(x,top+.01,.24),.0052*q,24000)
    if 'h' not in what:return B,H,R
    f=b.o;hx=(f['face']+22)*b.K;H=build(b.face,(-hx,b.Y(f['chin']+8),b.Z(f['side'][0]-4)),(hx,b.Y(f['top']-6),b.Z(f['ear'][3]+60)),.0024*q,16000,.0016);R=None
    if f['hair']:
        ys=np.flatnonzero(b.hs.any(1));low=max([ys[-1]+8]+[c[1]+r[1]+6 for c,r in f.get('extra',())]+[a[1]+8 for c in f.get('tails',()) for a in c]);hx=max(hx,(max(b.hairR[:,2])+10)*b.K);R=build(b.hair,(-hx,b.Y(low),b.Z(f['side'][0]-4)),(hx,b.Y(f['front'][1]-6),b.Z(f['side'][2]+6)),.0026*q,16000,.0016)
    my,mw=f['mouth'];bx=((mw+3)*b.K,b.Z(f['ear'][2]-20))
    for y in(my-.55,my+.55):H=cut(H,b.face,b.Y(y),bx)
    return B,H,R
def cut(m,fn,y,box):
    """put a row of points along the height y, inside box=(half width, largest z): the lips part there"""
    v,n,t=m;v=[*v];n=[*n];E={};T=[]
    V=np.array(v)
    def mid(a,b):
        k=(min(a,b),max(a,b))
        if k not in E:
            A,B=V[a],V[b];u=(y-A[1])/(B[1]-A[1]);P=A+(B-A)*u;E[k]=len(v);v.append(P.astype(np.float32));w=n[a]+(n[b]-n[a])*u;n.append((w/np.linalg.norm(w)).astype(np.float32))
        return E[k]
    for tr in t:
        q=V[tr];up=q[:,1]>y
        if up.all() or not up.any() or (np.abs(q[:,0])>box[0]).all() or (q[:,2]>box[1]).all() or np.abs(q[:,1]-y).min()<1e-6:T.append(tuple(tr));continue
        k=int(np.flatnonzero(up)[0]) if up.sum()==1 else int(np.flatnonzero(~up)[0]);a,b,c=tr[k],tr[(k+1)%3],tr[(k+2)%3];ab,ac=mid(a,b),mid(a,c);T+=[(a,ab,ac),(ab,b,c),(ab,c,ac)]
    return np.array(v,np.float32),np.array(n,np.float32),np.array(T,np.int32)
def look(ms,eye,at,w,h,f,col):
    """a quick picture of bare shapes"""
    eye,at=np.array(eye,float),np.array(at,float);z=eye-at;z/=np.linalg.norm(z);x=np.cross([0,1,0],z);x/=np.linalg.norm(x);y=np.cross(z,x);im=np.full((h,w,3),90.);zb=np.full((h,w),1e9);L=np.array([-.4,.6,-.7]);L/=np.linalg.norm(L)
    F=[]
    for (v,n,t),c in zip(ms,col):
        q=(v-eye)@np.stack([x,y,z],1);sc=f*h/-q[:,2:3];u=np.c_[w/2+q[:,:1]*sc,h/2-q[:,1:2]*sc];k=np.clip((n@L)*.6+.45,0.08,1)[t].mean(1);F.append((u[t],-q[:,2][t].mean(1),k[:,None]*np.array(c)))
    U=np.concatenate([a for a,_,_ in F]);D=np.concatenate([b for _,b,_ in F]);C=np.concatenate([c for _,_,c in F])
    for i in np.argsort(-D):cv2.fillConvexPoly(im,np.round(U[i]*8).astype(int),tuple(map(float,C[i])),0,3)
    return im
if __name__=='__main__':
    for n in sys.argv[1:]:
        b=Body(n);B,H,R=sculpt(b,1.35);print(n,b.cuff,[len(m[2]) for m in(B,H,R) if m]);ms=[m for m in(B,H,R) if m];c=[(150,150,160),(120,160,220),(70,60,60)]
        a=[look(ms,(x*4,1.0,-z*4),(0,.9,0),420,800,2.0,c) for x,z in((0,1),(.7,.7),(-1,0),(0,-1))];hd=b.Y((b.o['top']+b.o['chin'])/2);g=[look(ms,(x*1.3,hd,-z*1.3),(0,hd,0),420,420,3.3,c) for x,z in((0,1),(.64,.76),(-1,0),(.3,-.95))];cv2.imwrite(f"/tmp/k/c/{n}.jpg",np.vstack([np.hstack(a),np.hstack(g)]))
