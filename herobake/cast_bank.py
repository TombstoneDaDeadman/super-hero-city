# The people of the bank, drawn from the same sheets: other faces (wider, narrower, older), other skin and hair, other clothes. Nobody here is one of
# the people on the sheets; what they share is the hand that drew them.
import cv2,numpy as np,sys,copy
from scipy import ndimage as N
from cast import Body,st,su,ss,ball,cap
from cast_sheets import S
from cast_pack import pack,near,skin_of
from common import up
hexc=lambda h:np.array([int(h[i:i+2],16) for i in(5,3,1)],float)
lab=lambda c:cv2.cvtColor(np.uint8([[np.clip(c,0,255)]]),cv2.COLOR_BGR2LAB)[0,0].astype(float)
def toLab(im):return cv2.cvtColor(im.astype(np.uint8),cv2.COLOR_BGR2LAB).astype(float)
def toIm(l):return cv2.cvtColor(np.clip(l,0,255).astype(np.uint8),cv2.COLOR_LAB2BGR)
def dye(im,w,src,to,con=1.):
    """colour `src` (Lab) becomes `to` wherever w says so; folds and ink keep their depth"""
    L=toLab(im);t=lab(hexc(to)) if isinstance(to,str) else np.array(to,float);o=L.copy();k=L[...,0]/max(src[0],1);o[...,0]=t[0]*np.power(np.clip(k,0,2.2),con);sat=np.clip(k,0,1)[...,None]
    o[...,1:]=128+(t[1:]-128)*sat+(L[...,1:]-src[1:])*.5*sat;w=cv2.GaussianBlur(w.astype(np.float32),(0,0),.6)[...,None];return toIm(L*(1-w)+o*w)
class Figure:
    """one sheet, to be changed: f=Figure('orig'); f.skin('#..') ... Body(name,f.im,f.o)"""
    def __init__(s,n):s.o=copy.deepcopy(S[n]);s.im=cv2.imread(f"design-kin-{s.o['sheet']}.png");s.n=n;s.fresh()
    def fresh(s):s.b=Body(s.n,s.im,s.o);s.b.headset();s.m0=s.b.m.copy();s.im0=s.im.copy();s.taken=np.zeros(s.m0.shape,bool);return s
    def views(s):o=s.o;return[('f',o['front'],o['cx']),('s',o['side'],None),('b',o['back'],o['bx'])]
    def at(s,x,y,r=3):return np.median(toLab(s.im0[y-r:y+r+1,x-r:x+r+1]).reshape(-1,3),0)
    def now(s,x,y,r=3):return np.median(toLab(s.im[y-r:y+r+1,x-r:x+r+1]).reshape(-1,3),0)
    def skin(s,to,sat=1.):
        src=skin_of(type('q',(),dict(o=s.o,im=s.im0)));L=toLab(s.im0);d=np.sqrt(((L[...,1]-src[1])*1.)**2+(L[...,2]-src[2])**2);hue=np.exp(-(d/17)**2)*st(18,60,L[...,0])*~s.taken;m=s.b.m
        t=lab(hexc(to));o=L.copy();k=L[...,0]/src[0];o[...,0]=np.clip(t[0]*np.power(k,1+.25*(src[0]-t[0])/128),0,252);o[...,1:]=t[1:]+(L[...,1:]-src[1:])*.8*np.minimum(k,1)[...,None];w=np.clip(hue*1.5,0,1)*m;w=cv2.GaussianBlur(w.astype(np.float32),(0,0),.5)[...,None];s.taken|=w[...,0]>.6;s.im=toIm(toLab(s.im)*(1-w)+o*w);return s
    def cloth(s,x,y,to,t=30,y0=0,y1=9999,con=1.,wl=.30):
        """everything coloured like the sheet at x,y"""
        src=s.at(x,y);w=near(s.im0,src,t,wl)&s.b.m&~s.taken
        # the folds are drawn in a darker tone of the same cloth
        w=N.binary_closing(w,iterations=2)|w;w[:y0]=0;w[y1:]=0;o=s.o;c=int(o['cx']);h=int(o['face']*.66);w[:int(o['collar']-4),c-h:c+h]=0;w&=~s.taken;s.taken|=w;v=cv2.GaussianBlur(w.astype(np.float32),(0,0),.6)[...,None];s.im=(s.im*(1-v)+dye(s.im0,np.ones_like(w),src,to,con)*v).astype(np.uint8);return s
    def region(s,view,poly,to,ref=None,con=1.):
        m=np.zeros(s.im.shape[:2],np.uint8);cv2.fillPoly(m,[np.array(poly,int)],1);src=ref if ref is not None else np.median(toLab(s.im)[m>0],0);s.im=dye(s.im,(m>0)&s.b.m,src,to,con);return s
    def hair(s,to,light=1.,ref=60):
        b=s.b;h=np.zeros(s.im.shape[:2],bool);h|=b.hf|b.hs;m=b.mb.copy();m[s.o['nape']+4:]=False;h|=m&~near(s.im,skin_of(type('q',(),dict(o=s.o,im=s.im))),24);L=toLab(s.im);t=lab(hexc(to));o=L.copy();k=L[...,0]/ref;o[...,0]=np.clip(t[0]*np.power(k,.75)*light,0,245);o[...,1:]=128+(t[1:]-128)*np.clip(k*1.3,0,1.1)[...,None];w=cv2.GaussianBlur(h.astype(np.float32),(0,0),.8)[...,None];s.im=toIm(L*(1-w)+o*w);return s
    def shave(s,keep=None):
        """beard off: the cheek's colour instead. keep: 'lip' leaves a moustache"""
        o=s.o;my=o['mouth'][0];ny=o['nose'][0];L=toLab(s.im);sk=skin_of(type('q',(),dict(o=o,im=s.im)))
        for v,box,cx in s.views()[:2]:
            x0,y0,x1,y1=box;m=np.zeros(s.im.shape[:2],bool);top=ny+2 if keep!='lip' else my+4;m[int(top):int(o['chin']+3),x0:x1]=True;m&=s.b.m&~near(s.im,sk,20)
            if v=='f':yy,xx=np.mgrid[:m.shape[0],:m.shape[1]];lip=(np.abs(xx-cx)<o['mouth'][1]+2)&(np.abs(yy-my)<5.5);m&=~lip;m&=np.abs(xx-cx)<o['face']-2;m&=yy<o['chin']-2
            else:xx=np.mgrid[:m.shape[0],:m.shape[1]][1];m&=xx<o['ear'][2]-4
            m=N.binary_dilation(m,iterations=1);r=s.im.copy();r[m]=cv2.cvtColor(np.uint8([[sk*[.80,1,1]+[0,0,0]]]),cv2.COLOR_LAB2BGR)[0,0];g=cv2.GaussianBlur(r,(0,0),2.2);w=cv2.GaussianBlur(m.astype(np.float32),(0,0),1.)[...,None];s.im=(s.im*(1-w)+g*w).astype(np.uint8)
        return s.fresh()
    def beard(s,col,k=.75,lip=True,full=True,low=0):
        """stubble or a beard, painted over cheeks and chin"""
        o=s.o;my,mw=o['mouth'];ny=o['nose'][0];ch=o['chin'];f=o['face'];rng=np.random.default_rng(5);n=cv2.GaussianBlur(rng.random(s.im.shape[:2]).astype(np.float32),(0,0),sigmaX=.55,sigmaY=1.9);n=np.clip((n-n.mean())/(3.2*n.std())+.5,0,1);c=hexc(col)
        for v,box,cx in s.views()[:2]:
            yy,xx=np.mgrid[:s.im.shape[0],:s.im.shape[1]].astype(float)
            if v=='f':
                ax=np.abs(xx-cx);edge=my-1+low-np.clip((ax-mw)/(f-mw),0,1)**.85*(my-4-(o['ear'][0]+o['ear'][1])/2)*1. if full else my+4+np.clip(ax-mw*.7,0,99)*1.2;m=st(-5,7,yy-edge+(n-.5)*9)*st(4,-3,yy-ch);jw=np.interp(yy,s.b.skullR[:,0],s.b.skullR[:,2])*1.06;m*=st(3,-2,ax-jw)
                if lip:m=np.maximum(m,st(ny+2,ny+5,yy)*st(my-2.5,my-4.5,yy)*st(mw+5,mw+1,ax));m=np.maximum(m,st(ny+4,ny+8,yy)*st(mw-1,mw+2,ax)*st(mw+8,mw+4,ax)*st(ch,my,yy))
                m*=1-np.exp(-((ax/(mw*.95))**4+((yy-my-.5)/5.)**4));m*=(np.abs(xx-cx)<f+3)
            else:
                z=np.array([s.b.fb(y) for y in range(s.im.shape[0])]);X=xx-z[:,None];ex=o['ear'][2];edge=my-1+low-np.clip((X-18)/(ex-z[int(my)]-20),0,1)**.8*(my-4-(o['ear'][0]+o['ear'][1])/2);m=st(-5,7,yy-edge+(n-.5)*9)*st(1,-1,yy-ch-3)*(xx<ex+4)*(xx>=box[0])
                jaw=ch-np.clip((X-24)/(ex-z[int(ch)-6]-20),0,1)*(ch-o['ear'][1]-3);m*=st(3,-1,yy-jaw-2)
                if lip:m=np.maximum(m,st(ny+2,ny+5,yy)*st(my-2.5,my-4.5,yy)*(X<20)*(xx>=box[0]))
                m*=1-np.exp(-((np.maximum(X,0)/17)**4+((yy-my-.5)/5.)**4))
            w=(np.clip(m,0,1)*s.b.m*k*(.62+.7*n))[...,None];w=np.clip(w,0,1);s.im=(s.im*(1-w)+c*(.55+.9*n[...,None])*w).clip(0,255).astype(np.uint8)
        s.o['beard']=1;return s
    def shapeface(s,wide=1.,jaw=1.,nose=1.,mouth=1.,brow=0.,chin=0.,eye=(1,1,1),long=1.):
        """a different face: head wider, jaw, nose and mouth larger or smaller, brows lower (px), eyes (distance, width, height)"""
        o=s.o;H,W=s.im.shape[:2];yy,xx=np.mgrid[:H,:W].astype(np.float32);mx,my=xx.copy(),yy.copy();ny,nw=o['nose'];ly,lw=o['mouth'];y0,y1=o['top']-12,o['collar']-4
        for v,box,cx in s.views():
            x0,_,x1,_=box;R=(slice(int(o['front'][1]-4),int(o['collar']-3)),slice(max(x0-3,0),x1+3));y=yy[R];x=xx[R]
            if v=='s':
                # a longer or shorter nose in the profile
                z=np.interp(y,np.arange(H),[float(s.b.fb(q)) if o['top']<q<o['chin'] else 0 for q in range(H)]);g=np.exp(-((y-ny+3)/7)**2)*np.exp(-np.maximum(x-z+2,0)/9);mx[R]=x+(nose-1)*9*g*.8;bg=np.exp(-((y-o['brow'])/7)**2)*(x<o['ear'][2]-12);my[R]=y-brow*bg;continue
            sc=1+(wide-1)*st(y1,y1-22,y)*1.+(jaw-1)*st(o['eye'][1]+4,ly,y)*st(o['chin']+14,o['chin']-2,y);nx=cx+(x-cx)/sc
            if v=='f':
                g=np.exp(-(((x-cx)/(nw*1.5))**4+((y-ny+3)/13)**4));nx=cx+(nx-cx)/(1+(nose-1)*g);g=np.exp(-(((x-cx)/(lw*1.6))**4+((y-ly)/9)**4));nx=cx+(nx-cx)/(1+(mouth-1)*g);my[R]=ly*0+y-(y-ly)*g*(1-1/(1+(mouth-1)*.9))
                bg=np.exp(-((y-o['brow'])/6.5)**2)*(np.abs(x-cx)<o['face']-3);my[R]-=brow*bg
            mx[R]=nx
        s.im=cv2.remap(s.im,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC,borderValue=(255,255,255))
        e=o['eye'];o['eye']=(e[0]*eye[0]*(1+(wide-1)*.8),e[1],e[2]*eye[1],e[3]*eye[2]);o['nose']=(ny,nw*nose);o['mouth']=(ly,lw*mouth);o['face']*=wide;o['brow']+=brow;o['jaw']=o.get('jaw',1)*jaw;return s.fresh()
    def body(s,name):return Body(name,s.im,s.o,s.m0)
    def draw(s,f,k=6):
        """draw on the sheet, six times as large so that lines are smooth: f(line, poly) in sheet pixels"""
        im=cv2.resize(s.im,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);H=lambda p:np.round(np.array(p,float)*k).astype(int)
        f(lambda p,c,w=1.:cv2.polylines(im,[H(p)],False,tuple(hexc(c)),max(1,int(w*k)),cv2.LINE_AA),lambda p,c:cv2.fillPoly(im,[H(p)],tuple(hexc(c)),cv2.LINE_AA));s.im=cv2.resize(im,(s.im.shape[1],s.im.shape[0]),interpolation=cv2.INTER_AREA);return s

# ---- the people ----
OL,BL=(1.8,4.6),1
def cap_(peak='#15181d'):
    """a flat peaked cap, as guards and officers wear it"""
    def f(h,p):
        o=h.o;K=h.K;r=h.hairR if o['hair'] else h.skullR;y=h.Y(o['brow']-15);zc=h.Z((o['ear'][2]+o['ear'][3])/2-4);w=(o['face']+5.5)*K;d=w*1.22;q=p.copy();q[2]=p[2]-zc;q[1]=p[1]-y+q[2]*.10
        R=np.sqrt((q[0]/w)**2+(q[2]/d)**2);band=np.maximum((R-1)*w,np.abs(q[1]-.008)-.017);top=np.maximum((R-1.24-.10*np.clip(-q[2]/d,0,1))*w,np.abs(q[1]-.034-.016*np.clip(-q[2]/d,-.3,1))-.011);top=su(top,(np.sqrt((q[0]/(w*1.02))**2+(q[2]/(d*1.02))**2+((q[1]-.030)/.05)**2)-1)*.045,.01)
        a=q[2]+d*.72;P=np.sqrt((q[0]/(w*.96))**2+(np.minimum(a,0)/(.058))**2);vis=np.maximum(np.maximum((P-1)*.05,np.abs(q[1]+.012-.18*np.minimum(a+.03,0)+2.4*q[0]**2)-.0035),a-.012);return np.minimum(su(band,top,.006),vis)
    f.n=5000;f.box=lambda h:((-.16,h.Y(h.o['brow'])-.03,-.30),(.16,h.Y(h.o['top'])+.09,.18));return f
def beanie(h,p):
    o=h.o;K=h.K;y=h.Y(o['hairline']+5);zc=h.Z((o['ear'][2]+o['ear'][3])/2-4);w=(o['face']+11)*K;H_=(o['hairline']+5-o['top']+17)*K;r=(np.sqrt((p[0]/w)**2+((p[2]-zc)/(w*1.2))**2+(np.maximum(p[1]-y,0)/H_)**2)-1)*w;d=np.maximum(r,y-p[1]+.05*np.clip(p[2]+.02,0,.06));roll=np.maximum(r-.005,np.abs(p[1]-y-.05*np.clip(p[2]+.02,0,.06)*-1-.018)-.018);return su(d,roll,.003)
beanie.n=5000;beanie.box=lambda h:((-.15,h.Y(h.o['brow'])-.03,-.25),(.15,h.Y(h.o['top'])+.05,.18))
def tie(f,c,cx=186,y=196,y1=424,shirt='#d9dcdd',ink='#14161a'):
    f.draw(lambda L,P:(P([(cx-13,y-10),(cx-15,y+4),(cx-6,y+24),(cx,y+56),(cx+6,y+24),(cx+15,y+4),(cx+13,y-10)],shirt),L([(cx-24,y-14),(cx-20,y+2),(cx-6,y+20),(cx-2,y+5),(cx-13,y-12)],ink,1.1),L([(cx+24,y-14),(cx+20,y+2),(cx+6,y+20),(cx+2,y+5),(cx+13,y-12)],ink,1.1),P([(cx-6,y+2),(cx+6,y+2),(cx+4,y+14),(cx-4,y+14)],c),P([(cx-4,y+14),(cx+4,y+14),(cx+10,y1-14),(cx,y1),(cx-10,y1-14)],c),L([(cx-6,y+2),(cx+6,y+2),(cx+4,y+14),(cx+10,y1-14),(cx,y1),(cx-10,y1-14),(cx-4,y+14),(cx-6,y+2)],ink,1.3),L([(cx-4,y+14),(cx+4,y+14)],ink,1),L([(cx-2,y+24),(cx-5,y+70)],ink,.7),L([(cx+3,y+90),(cx+1,y+150)],ink,.7)));return f
def badge(f,x,y,c='#d2a63a'):f.draw(lambda L,P:(P([(x-6,y-6),(x,y-9),(x+6,y-6),(x+6,y+2),(x,y+9),(x-6,y+2)],c),L([(x-6,y-6),(x,y-9),(x+6,y-6),(x+6,y+2),(x,y+9),(x-6,y+2),(x-6,y-6)],'#1a1408',.9),L([(x-3,y-1),(x+3,y-1)],'#5a4210',.8)));return f
def plaid(f,c,y0,y1):
    """a checked shirt: bands across and down, under the drawn folds"""
    L=toLab(f.im);yy,xx=np.mgrid[:L.shape[0],:L.shape[1]];src=f.at(150,330);w=near(f.im0,src,30,.3)&f.b.m;w[:y0]=0;w[y1:]=0;k=np.zeros(L.shape[:2]);k+=((xx%26)<8)*.5;k+=((yy%26)<8)*.5;k-=(((xx+13)%26)<2)*.35;k-=(((yy+13)%26)<2)*.35;t=lab(hexc(c));a=(cv2.GaussianBlur((w*k).astype(np.float32),(0,0),.6))[...,None];q=t*(L[...,:1]/max(f.now(150,330)[0],1));q[...,1:]=t[1:];f.im=toIm(L*(1-a)+q*a);return f
def orig(shirt,pants,skin,con=.9,y=True):return Figure('orig').cloth(150,330,shirt,con=con,t=34,y1=436).cloth(128,560,pants,t=34,y0=445,y1=945).skin(skin)
def jacket(c,tee,jean,skin):return Figure('veil').cloth(188,330,tee,t=20,y0=180,y1=490,con=.8).cloth(120,244,c,t=24,y1=520).cloth(128,560,jean,t=24,y0=470,y1=960).skin(skin)
def woman(top,jean,skin,con=.9):return Figure('mother').cloth(160,330,top,t=34,con=con,y1=476).cloth(140,600,jean,t=30,y0=455,y1=960).skin(skin)
W={}
def who(fn):W[fn.__name__]=fn;return fn
@who
def rob1():
    s='#7d4c31';return jacket('#31363a','#4b4f4f','#20232a',s),Figure('veil').skin(s).shapeface(wide=1.04,jaw=1.08,nose=1.25,mouth=1.12,brow=2).beard('#120d0b',.9),'sh_jacket',None
@who
def rob2():
    s='#6a3f27';f=Figure('kidB');f.cloth(914,330,'#8f9294',t=18,y0=250,y1=530,con=.8).cloth(840,330,'#5c2226',t=22,y1=530).cloth(862,650,'#2b3550',t=26,y0=530,y1=925).skin(s);return f,Figure('kidA').skin(s).shapeface(jaw=1.10,nose=1.08,brow=3,eye=(1,.95,.8)).beard('#150f0d',.45),'sh_hoodie',None
@who
def rob3():
    s='#b98058';return jacket('#27324a','#a39d90','#4a4a48',s),Figure('kidB').skin(s).shapeface(wide=.95,nose=1.2,brow=3,eye=(1,.95,.8)).beard('#2a1c14',.4).hair('#15100e'),'sh_jacket',None
@who
def rob4():
    s='#d09a78';return plaid(orig('#5a4632','#23262c',s),'#a8803c',180,432),Figure('orig').skin(s).shapeface(wide=1.07,jaw=1.08,nose=1.2,brow=1).beard('#4a3020',.85).hair('#4a3020'),'sh_shirt',beanie
@who
def manager():
    s='#d8a688';f=orig('#d3d6d6','#2b2d35',s,con=.7);v=[(146,190),(104,214),(108,300),(114,345),(118,432),(254,432),(258,345),(264,300),(268,214),(226,190),(204,214),(186,290),(168,214)];b=[(x+585,y) for x,y in((146,186),(104,212),(108,300),(114,345),(118,432),(254,432),(258,345),(264,300),(268,212),(226,186))]
    ref=f.now(150,330);f.region('f',v,'#33363f',ref);f.region('b',b,'#33363f',ref);tie(f,'#7a2530',y=194,y1=330);f.draw(lambda L,P:(L([(168,214),(186,292),(204,214)],'#101216',1.6),*[L([(190,y),(192,y)],'#b9a35a',3) for y in(310,336,362,388)]));return f,Figure('orig').skin(s).shapeface(wide=.95,jaw=.92,nose=1.15,mouth=.9,brow=-1).hair('#9a958c',1.05),'sh_shirt',None
@who
def guard():
    s='#573522';f=orig('#8b98a6','#1f2431',s);tie(f,'#171b24',shirt='#8b98a6');badge(f,226,268);f.draw(lambda L,P:(P([(138,262),(162,262),(162,268),(138,268)],'#c9ced2'),L([(138,262),(162,262),(162,268),(138,268),(138,262)],'#15181d',.8)));return f,Figure('father').shave('lip').skin(s).shapeface(wide=1.05,jaw=1.02,nose=1.1).hair('#8d8a86',1.),'sh_shirt',cap_()
@who
def officer():
    s='#8a5636';f=orig('#2f3d5c','#1c2233',s);tie(f,'#12161f',shirt='#2f3d5c');badge(f,226,268);return f,Figure('orig').skin(s).shapeface(wide=1.03,jaw=1.0,nose=1.3,mouth=1.15).hair('#15110f'),'sh_shirt',cap_()
@who
def teller():
    s='#e2b394';return woman('#a3b7cb','#23283a',s,.85),Figure('mother').skin(s).hair('#6e3a24',1.).shapeface(wide=.97,nose=.85,mouth=.92,brow=-1),'sh_woman',None
@who
def clerk():
    s='#4f2f1e';return woman('#24493d','#2a2c33',s),Figure('kidC').skin(s).shapeface(jaw=.97,nose=1.15,mouth=1.08),'sh_woman',None
@who
def cust1():
    s='#d8a77c';return woman('#8c5a3c','#33353d',s),Figure('mother').skin(s).hair('#1a1716').shapeface(wide=1.03,jaw=.96,nose=.9,mouth=.88,brow=-2,eye=(1.03,1,.8)),'sh_woman',beanie
@who
def cust2():
    s='#c98f6a';return plaid(orig('#6d2f2a','#39424c',s),'#23201f',180,432),Figure('kidB').skin(s).shapeface(wide=1.02,jaw=1.05,nose=1.1,brow=1,eye=(1,1,.85)).hair('#241710').beard('#241710',.8),'sh_shirt',None
@who
def cust3():
    s='#8f5a3a';f=Figure('kidC').cloth(135,640,'#4a4a52',t=34,y0=500,y1=925).cloth(158,350,'#7a8fa8',t=200,y0=262,y1=532).skin(s);return f,Figure('kidC').skin(s).hair('#6a3418',1.2).shapeface(wide=.97,jaw=.95,nose=.95,mouth=1.04,brow=-1),'kidC_',None
@who
def cust4():
    s='#5a3826';f=Figure('father').cloth(140,600,'#4a4238',t=24,y0=494,y1=940).skin(s);f.cloth(140,320,'#8a8457',t=26,y0=190,y1=500);return f,Figure('veil').skin(s).shapeface(wide=1.0,jaw=.98,nose=1.3,mouth=1.15,brow=0),'sh_polo',None
@who
def cust5():
    s='#e5bb9c';return orig('#41606a','#5b5348',s),Figure('kidD').skin(s).shapeface(wide=1.03,jaw=1.05,nose=1.15,brow=1,eye=(1,1,.85)).hair('#8a5a30'),'sh_shirt',None
@who
def teen():
    f=Figure('kidD');m=Figure('marlon');t=toIm(np.array([[skin_of(type('q',(),dict(o=m.o,im=m.im)))]]))[0,0][::-1];s='#%02x%02x%02x'%tuple(t);f.cloth(900,330,'#3a4f78',t=26,y1=515).skin(s);return f,m,None,None
@who
def officer2():
    s='#d7a183';f=orig('#2f3d5c','#1c2233',s);tie(f,'#12161f',shirt='#2f3d5c');badge(f,226,268);return f,Figure('father').shave('lip').skin(s).shapeface(wide=.98,jaw=1.0,nose=.95,mouth=.95).hair('#5a3a22',1.),'sh_shirt',cap_()
@who
def neighbor():
    s='#7a4a30';return woman('#6a3d5c','#3a3a42',s),Figure('mother').skin(s).hair('#a39d95',1.15).shapeface(wide=1.06,jaw=1.08,nose=1.12,mouth=.95,brow=1,eye=(1,1,.8)),'sh_woman',None
@who
def crowd1():
    s='#a86a44';return woman('#b5483a','#2a3350',s),Figure('mother').skin(s).hair('#3a2416',1.2).shapeface(wide=.98,jaw=.95,nose=1.05,mouth=1.08),'sh_woman',None
@who
def crowd2():
    s='#4f2f1e';f=Figure('father').cloth(140,600,'#2d3a55',t=24,y0=494,y1=940).skin(s);f.cloth(140,320,'#c9c2ae',t=26,y0=190,y1=500);return f,Figure('kidA').skin(s).shapeface(jaw=1.12,nose=1.12,brow=3,eye=(1,.95,.78)).beard('#100c0a',.8),'sh_polo',None
@who
def crowd3():
    s='#dbab8c';return jacket('#5a4a34','#3f5a50','#3a4052',s),Figure('orig').skin(s).shapeface(wide=1.03,jaw=1.03,nose=1.05).hair('#7a6a58',1.).beard('#8a8078',.55),'sh_jacket',beanie
@who
def crowd4():
    s='#c08a62';f=Figure('kidC').cloth(135,640,'#2b3552',t=34,y0=500,y1=925).cloth(158,350,'#3f6a5c',t=200,y0=262,y1=532).skin(s);return f,Figure('kidB').skin(s).shapeface(wide=.94,jaw=.9,nose=.95,mouth=1.05,brow=-1).hair('#3a2012',1.1),'kidC_',None
if __name__=='__main__':
    L=[a for a in sys.argv[1:] if a in W] or list(W)
    for n in L:
        f,h,sh,hat=W[n]();cv2.imwrite(f'/tmp/k/c/{n}_s.jpg',f.im);cv2.imwrite(f'/tmp/k/c/{n}_t.jpg',h.im)
        if 'look' in sys.argv:continue
        pack(n,f.body(n),h.body(n),shape=sh,hat=hat,res=(2.4,6.0) if n=='teen' else OL)
