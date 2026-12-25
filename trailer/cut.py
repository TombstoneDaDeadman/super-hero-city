# Cuts the filmed shots to the music: python3 trailer/cut.py FRAMES MUSIC OUT.mp4 [seconds to look at, comma separated]
import cv2,numpy as np,sys,subprocess,os
from PIL import Image,ImageDraw,ImageFont
D,MUS,OUT=sys.argv[1:4];LOOK=[float(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None
FPS=24;W,H,FH=1920,816,1080;TOP=(FH-H)//2;END=94.4;N=int(END*FPS)
# where each shot starts, in seconds of the music, and its colour: exposure, saturation, cool shadows, vignette
A=(1.0,1.0,.4,.55);C=(.85,.80,1.0,.75);C2=(.98,.88,.8,.65);E=(1.12,.92,.8,.7);S=(1.0,1.0,.2,.4);G=(.92,.9,.9,1.15)
CUT=[('v1',0,A),('v2',5.8,A),('a1',11.4,A),('a2',13.75,A),('a3',17.1,A),('a4',20.0,A),('a5',22.7,A),(None,25.6,A),('c1',28.4,(.92,1,.3,.6)),('c2',31.3,C),('c3',34.0,C),('c4',36.2,C),('c5',38.27,C),('c6',39.7,(.85,.9,.6,.6)),('c7',42.2,C),('c8',43.4,C),('c9',44.98,C),('c10',48.11,C),('c11',48.65,C),('c12',49.9,C),('c13',51.0,C),
 ('e1',53.75,E),('e2',55.87,(.88,.85,.9,.9)),('e3',57.3,E),('e4',58.7,E),('e5',60.1,E),('e6',61.53,C2),('e7',62.93,C2),('e8',64.34,E),('e9',65.8,E),('e10',67.18,E),('e11',68.6,C2),('e12',69.98,S),('e13',71.7,S),('e14',73.5,S),('e15',74.9,E),
 ('f1',76.3,E),('f2',79.2,E),('f3',84.8,E),('g1',87.0,G),('g2',87.66,G),('g3',88.0,G),('g4',88.35,G),('g5',88.7,G),('g6',89.05,G),('g7',89.4,G),(None,89.9,A)]
# blows in the music: time, how bright, how hard the picture shakes
HIT=[(5.8,.25,3),(11.4,.5,3),(17.1,.2,4),(34.0,.9,14),(38.27,.3,5),(39.7,.2,5),(45.28,.7,16),(48.11,.45,6),(48.65,.45,6),(49.9,.2,4),(53.75,.6,14),(55.87,.3,8),(56.24,0,6),(56.6,0,6),(58.7,.3,8),(59.12,.15,14),(59.4,0,8),(61.53,.3,8),(61.88,0,6),(62.23,0,6),(62.93,.3,8),(63.65,.25,12),(64.34,.3,8),(65.1,0,14),(65.8,.25,5),(67.18,.3,8),(67.87,0,5),(68.6,.25,5),(69.98,.4,8),(71.7,.3,0),(73.5,.4,5),(74.9,.35,8),(76.3,.2,0),(79.2,.6,6),(84.8,.6,8),(87.0,.35,3),(87.66,.5,3),(88.0,.5,3),(88.35,.5,3),(88.7,.5,3),(89.05,.5,3),(89.4,.6,5),(89.9,1.0,0)]
TXT=[(1.0,5.3,['Beneath the realms, where no prayer reached,','the roots of Yggdrasil held creation in place.'],40,.80),(6.5,10.0,['The first horn sounded beneath creation.'],40,.86),(17.7,19.9,['The heavens tore in silence.'],40,.86),(26.1,28.2,['ASGARD  FELL'],92,.5),(28.9,31.2,['The wound followed him to Earth.'],40,.86),(51.7,53.65,['One oath left.'],46,.86),(80.0,84.3,['For three breaths, eternity held the line.'],42,.88)]
F='/usr/share/fonts/truetype/liberation/LiberationSerif-%s.ttf'
def words(L,size,cy,bold=False,track=.09):
    """letters set wide, as a mask in the size of the picture"""
    f=ImageFont.truetype(F%('Bold' if bold else 'Regular'),size);im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im);lh=size*1.55;y=H*cy-lh*(len(L)-1)/2
    for l in L:
        w=[f.getlength(c)+size*track for c in l];x=(W-sum(w)+size*track)/2
        for c,q in zip(l,w):d.text((x,y),c,255,font=f,anchor='ls' if 0 else 'lm');x+=q
        y+=lh
    return np.asarray(im)
def text(img,m,a):
    if a<=0:return img
    s=cv2.resize(cv2.GaussianBlur(cv2.resize(m,None,fx=.25,fy=.25,interpolation=cv2.INTER_AREA),(0,0),3.5),(W,H));o=img.astype(np.float32)*(1-np.minimum(s.astype(np.float32)/255*1.5,1)[...,None]*.60*a);k=(m.astype(np.float32)/255*a)[...,None];return np.clip(o*(1-k)+k*np.array([222,236,244],np.float32),0,255).astype(np.uint8)
TM=[(a,b,words(L,s,cy,s>60,.30 if s>60 else .07)) for a,b,L,s,cy in TXT]
yy,xx=np.mgrid[0:H,0:W].astype(np.float32);rr=((xx/W-.5)/.5)**2*.62+((yy/H-.5)/.5)**2*.55;rng=np.random.default_rng(4);GR=[(rng.normal(0,1,(H,W))*4.2).astype(np.int8) for _ in range(6)]
VG={};LT={}
def grade(im,q):
    ex,sa,co,vi=q
    if q not in LT:
        x=np.arange(256)/255.;x=np.clip(x*ex,0,1);c=x*x*(3-2*x)*.55+x*.45;L=[]
        for ch,(sh,hi) in zip('bgr',((.020*co,-.03*co),(.006*co,0.),(-.004*co,.02*co))):L.append(np.clip((c+sh*(1-c)**3*np.minimum(c*12,1)+hi*c*(1-c)*2)*255,0,255).astype(np.uint8))
        LT[q]=np.stack(L,1)[None];VG[vi]=(np.clip(1-vi*.55*np.clip(rr-.16,0,2)**1.15,0.08,1)*256).astype(np.uint16)
    im=cv2.LUT(im,LT[q])
    if sa<1:g=cv2.cvtColor(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),cv2.COLOR_GRAY2BGR);im=cv2.addWeighted(im,sa,g,1-sa,0)
    s=cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA);hi=cv2.subtract(s,(150,150,150,0));gl=cv2.add(cv2.GaussianBlur(hi,(0,0),5),cv2.GaussianBlur(hi,(0,0),22));im=cv2.add(im,cv2.resize(cv2.convertScaleAbs(gl,alpha=.55),(W,H)))
    return ((im.astype(np.uint16)*VG[vi][...,None])>>8).astype(np.uint8)
FM=np.clip((np.sqrt(((xx-W*.47)/(W*.26))**2+((yy-H*.5)/(H*.72))**2)-.72)/.4,0,1)[...,None]
def bolt(seed,p,q,n=8):
    r=np.random.default_rng(seed);P=[np.array(p,float),np.array(q,float)];s=np.hypot(*(P[1]-P[0]))*.13
    for _ in range(n-1):
        o=[P[0]]
        for a,b in zip(P,P[1:]):d=b-a;m=(a+b)/2+np.array([-d[1],d[0]])/(np.hypot(*d)+1e-6)*r.normal(0,s);o+=[m,b]
        P=o;s*=.52
    return np.int32(np.array(P)*16)
# the title: letters of worn metal lit from the wound behind them
TT=words(['THE  FALL  OF'],62,.33,False,.55);TB=words(['ASGARD'],236,.585,True,.16);TI=np.maximum(TT,TB)
_n=cv2.resize(np.random.default_rng(8).random((H//3,W//12)).astype(np.float32),(W,H),interpolation=cv2.INTER_CUBIC);_e=cv2.GaussianBlur(TI,(0,0),3).astype(np.float32);_gx=cv2.Sobel(_e,5,1,0)/255;_gy=cv2.Sobel(_e,5,0,1)/255
META=np.clip(.50+.30*np.cos((yy/H-.585)*17)+.22*(_n-.5)+(-_gy*1.0-_gx*.55)*.55,0.04,1.3)
SM=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def title(t):
    u=t-89.9;o=np.zeros((H,W,3),np.float32);k=np.exp(-u*1.3);small=cv2.resize(TI,(W//4,H//4),interpolation=cv2.INTER_AREA);gl=cv2.resize(cv2.GaussianBlur(small,(0,0),16),(W,H)).astype(np.float32)/255;gn=cv2.resize(cv2.GaussianBlur(small,(0,0),3),(W,H)).astype(np.float32)/255
    o+=(gl*(1.0+1.2*k))[...,None]*np.array([26,30,190]);o+=(gn*(.45+.9*k))[...,None]*np.array([70,60,210])
    a=(TI.astype(np.float32)/255)[...,None];sw=np.exp(-((xx-(-300+u*820))/170)**2);m=META*(.86+.8*k)+sw*.55;met=np.stack([m*206,m*212,m*226],2);o=o*(1-a)+met*a
    L=np.zeros((H,W),np.uint8)
    for s,(t0,p,q) in enumerate((( .0,(180,0),(1740,816)),(.10,(1650,0),(1010,330)),(.95,(420,0),(700,390)),(1.02,(420,0),(700,390)),(2.1,(1500,0),(1330,380)))):
        if t0<=u<t0+.17:
            for b in range(5):B=bolt(40+s*9+b,p,q if b==0 else (q[0]+[-260,240,-140,320][b-1],q[1]+[60,-90,150,40][b-1]));B=B if b==0 else B[int(len(B)*0):int(len(B)*.75)];cv2.polylines(L,[B],False,int(255*(1-(u-t0)/.2)*(1 if b==0 else .55)),4 if b==0 else 1,cv2.LINE_AA,4)
    if L.any():g=cv2.resize(cv2.GaussianBlur(cv2.resize(L,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),6),(W,H)).astype(np.float32)/255;o+=(L.astype(np.float32)/255)[...,None]*255+g[...,None]*np.array([900,560,380])
    o*=1-SM(2.9,4.35,u);z=1+.012*u;M=cv2.getRotationMatrix2D((W/2,H/2),0,z);return cv2.warpAffine(np.clip(o,0,255).astype(np.uint8),M,(W,H),flags=cv2.INTER_LINEAR)
def frame(i):
    t=i/FPS;n=[c for c in CUT if round(c[1]*FPS)<=i][-1];name,t0,q=n;j=i-round(t0*FPS)
    if name:
        im=None
        while j>=0 and im is None:q_=f"{D}/{name}_{j:04d}.jpg";im=cv2.imread(q_) if os.path.exists(q_) else None;j-=im is None
        if im is None:im=np.zeros((H,W,3),np.uint8);cv2.putText(im,'missing '+name,(800,400),0,1,(255,255,255),2)
        if im.shape[1]!=W:im=cv2.resize(im,(W,H),interpolation=cv2.INTER_CUBIC)
        if name[0]=='g':b=cv2.resize(cv2.GaussianBlur(cv2.resize(im,(W//4,H//4),interpolation=cv2.INTER_AREA),(0,0),4),(W,H));im=(im*(1-FM)+b*FM*.62).astype(np.uint8)
        im=grade(im,q)
    else:im=title(t) if t>80 else np.zeros((H,W,3),np.uint8)
    dx=dy=0.;fl=0.
    for h,b,s in HIT:
        u=t-h+.001
        if 0<=u<.6:fl+=b*np.exp(-u*13);dx+=s*np.exp(-u*7)*np.sin(u*71);dy+=s*np.exp(-u*7)*np.cos(u*83)*.8
    if abs(dx)+abs(dy)>.3:M=cv2.getRotationMatrix2D((W/2,H/2),dx*.03,1.018+.0016*(abs(dx)+abs(dy)));M[:,2]+=(dx,dy);im=cv2.warpAffine(im,M,(W,H),borderMode=cv2.BORDER_REFLECT)
    if 24.9<t<25.6:fl+=SM(25.1,25.56,t)*1.15
    if 25.6<=t<26.4:fl+=.9*np.exp(-(t-25.6)*7)
    if fl>.01:im=cv2.add(im,(int(min(fl,1.2)*250),int(min(fl,1.2)*236),int(min(fl,1.2)*224),0))
    k=min(1.,SM(0,1.1,t))
    if 53.45<t<53.75:k*=1-SM(53.5,53.7,t)
    if 79.0<t<79.2:k*=.0
    if 84.3<t<84.8:k*=1-SM(84.3,84.75,t)
    if k<1:im=cv2.convertScaleAbs(im,alpha=float(k))
    for a,b,m in TM:
        if a<=t<b:im=text(im,m,float(SM(a,a+.45,t)*(1-SM(b-.4,b,t))))
    if name:im=np.clip(im.astype(np.int16)+GR[i%6][...,None],0,255).astype(np.uint8)
    o=np.zeros((FH,W,3),np.uint8);o[TOP:TOP+H]=im;return o
if LOOK:
    I=[cv2.resize(frame(int(round(x*FPS)))[TOP:TOP+H],(800,340),interpolation=cv2.INTER_AREA) for x in LOOK]
    for x,q in zip(LOOK,I):cv2.putText(q,f'{x:.2f}',(8,18),0,.5,(255,255,255),1)
    I+=[I[0]*0]*(-len(I)%3);cv2.imwrite(OUT,np.vstack([np.hstack(I[i:i+3]) for i in range(0,len(I),3)]))
else:
    from multiprocessing import Pool
    cv2.setNumThreads(1);p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{FH}','-r',str(FPS),'-i','-','-i',MUS,'-map','0:v','-map','1:a','-c:v','libx264','-preset','medium','-crf','18','-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-vf','scale=out_color_matrix=bt709','-c:a','aac','-b:a','256k','-t',str(END),'-movflags','+faststart',OUT],stdin=subprocess.PIPE)
    with Pool(4) as P:
        for f in P.imap(frame,range(N),chunksize=4):p.stdin.write(f.tobytes())
    p.stdin.close();sys.exit(p.wait())
