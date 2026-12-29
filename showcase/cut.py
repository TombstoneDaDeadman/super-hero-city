# Cuts the city film to the music: python3 showcase/cut.py FRAMES OUT.mp4 [WxH] [seconds to look at]
import cv2,numpy as np,sys,subprocess,os,librosa
from multiprocessing import Pool
from PIL import Image,ImageDraw,ImageFont
D,OUT=sys.argv[1:3];W,H=map(int,(sys.argv[3] if len(sys.argv)>3 else '1920x1080').split('x'));LOOK=[float(x) for x in sys.argv[4].split(',')] if len(sys.argv)>4 else None
FPS=30;MUS='site/music/heroic-ascension-1.mp3';FONT=os.environ.get('FONT','/usr/share/fonts/truetype/liberation/LiberationSansNarrow-Bold.ttf')
y,sr=librosa.load(MUS,sr=22050);b=librosa.beat.beat_track(y=y,sr=sr,units='time')[1];LEN=len(y)/sr
A,B=115,187;JUMP=b[B]-b[A];END=LEN-JUMP# the middle of the track is left out: from beat A it goes on at beat B, which sounds nearly the same
bt=np.concatenate([b[:A],b[B:]-JUMP]);bar=lambda n:float(bt[3+4*n])
# each shot, the bar of the music it begins at, and how long it melts into the last one (0 is a straight cut)
CUT=[('open',None,0),('above',3,0),('tower',5,0),('dive',8,0),('rail',11,0),('park',13,0),('walk',16,0),('pier',18,.35),('bridge',21,0),('haven',23,0),('stoop',25,0),('sunset',27,.35),('night',31,.35),('finale',34,.5)]
T=[(n,0. if k is None else bar(k),m) for n,k,m in CUT];N=int(END*FPS)
DAY={'open','above','tower','dive','rail','park','walk'}
SM=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
x=np.arange(256)/255.;LD=np.clip((x**.90*.72+(x*x*(3-2*x))*.28)*255*1.02,0,255).astype(np.uint8);LN=np.clip((x**.95)*255,0,255).astype(np.uint8)
def pic(n,j):
    j=max(0,j);p=f'{D}/{n}_{j:04d}.jpg'
    while j>0 and not os.path.exists(p):j-=1;p=f'{D}/{n}_{j:04d}.jpg'
    im=cv2.imread(p) if os.path.exists(p) else np.zeros((H,W,3),np.uint8)
    if im.shape[1]!=W:im=cv2.resize(im,(W,H),interpolation=cv2.INTER_AREA if im.shape[1]>W else cv2.INTER_CUBIC)
    im=cv2.LUT(im,LD if n in DAY else LN);g=cv2.cvtColor(cv2.cvtColor(im,cv2.COLOR_BGR2GRAY),cv2.COLOR_GRAY2BGR);return cv2.addWeighted(im,1.07,g,-.07,0)
def mask(s,size,cy,track):
    f=ImageFont.truetype(FONT,int(size*H/1080));im=Image.new('L',(W,H),0);d=ImageDraw.Draw(im);w=[f.getlength(c)+track*H/1080 for c in s];X=(W-sum(w)+track*H/1080)/2
    for c,q in zip(s,w):d.text((X,H*cy),c,255,font=f,anchor='lm');X+=q
    return np.asarray(im).astype(np.float32)/255
TT=None
def frame(i):
    global TT
    t=i/FPS;k=[q for q in range(len(T)) if T[q][1]-T[q][2]/2<=t][-1];n,t0,m=T[k];s0=t0-m/2;im=pic(n,round((t-s0)*FPS))
    if m and t<t0+m/2 and k:p,q0,pm=T[k-1];a=float(SM(0,m,t-s0));im=cv2.addWeighted(im,a,pic(p,round((t-(q0-pm/2))*FPS)),1-a,0)
    a=float(SM(END-6.4,END-5.0,t))
    if a>0:
        if TT is None:TT=mask('SUPER HERO CITY',128,.80,20);TT=(TT,cv2.GaussianBlur(TT,(0,0),H/70))
        o=im.astype(np.float32)*(1-.55*a*np.minimum(TT[1]*1.4,1))[...,None];k_=(TT[0]*a)[...,None];im=np.clip(o*(1-k_)+k_*np.array([235,244,250],np.float32),0,255).astype(np.uint8)
    f=float(SM(0,1.0,t)*(1-SM(END-1.6,END-.1,t)));return im if f>=1 else cv2.convertScaleAbs(im,alpha=f)
if __name__=='__main__':
    print('length',round(END,2),[(n,round(t,2)) for n,t,_ in T])
    if LOOK:
        I=[cv2.resize(frame(round(q*FPS)),(640,360),interpolation=cv2.INTER_AREA) for q in LOOK];I+=[I[0]*0]*(-len(I)%3);cv2.imwrite(OUT,np.vstack([np.hstack(I[i:i+3]) for i in range(0,len(I),3)]));sys.exit()
    cv2.setNumThreads(1);X=.06;c=b[A]
    au=f'[1:a]atrim=0:{c+X/2:.4f},asetpts=N/SR/TB[p];[1:a]atrim={b[B]-X/2:.4f},asetpts=N/SR/TB[q];[p][q]acrossfade=d={X}:c1=tri:c2=tri,loudnorm=I=-15:TP=-1.5:LRA=11,aresample=48000[a]'
    p=subprocess.Popen(['ffmpeg','-y','-loglevel','error','-f','rawvideo','-pix_fmt','bgr24','-s',f'{W}x{H}','-r',str(FPS),'-i','-','-i',MUS,'-filter_complex',au+';[0:v]scale=out_color_matrix=bt709:out_range=tv,format=yuv420p[v]','-map','[v]','-map','[a]','-c:v','libx264','-preset','slow','-crf',os.environ.get('CRF','16'),'-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','320k','-t',f'{END:.3f}','-movflags','+faststart',OUT],stdin=subprocess.PIPE)
    with Pool(4) as P:
        for f in P.imap(frame,range(N),chunksize=4):p.stdin.write(f.tobytes())
    p.stdin.close();sys.exit(p.wait())
