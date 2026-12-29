# Turn Odin's design sheet into clean pictures. He stands in a pose on the sheet, so every piece is straightened first: rows of the sheet
# are laid edge to edge into plain rectangles (limbs, cloth, cloak), the rest is cut out as it is (breast, buckle, face).
import cv2,numpy as np
from common import fill,up
im=cv2.imread('design-odin.png').astype(np.uint8);H,W=im.shape[:2]
def rows(tab,w,h):
    """tab: v (0 top, 1 bottom), y on the sheet at the left edge, at the right edge, left edge x, right edge x"""
    t=np.array(tab,float);v=np.linspace(0,1,h);c=[np.interp(v,t[:,0],t[:,i])[:,None] for i in range(1,5)];u=np.linspace(0,1,w)[None];mx=c[2]+(c[3]-c[2])*u;my=c[0]+(c[1]-c[0])*u;return cv2.remap(im,mx.astype(np.float32),my.astype(np.float32),cv2.INTER_CUBIC,borderMode=cv2.BORDER_REPLICATE)
def sharp(a,it=9):
    b=up(a,1,it);return b
def flat(a,t,s,p):
    f=a.astype(np.float32);l=cv2.GaussianBlur(f.max(2),(0,0),s);return np.clip(f*((np.clip(t/np.maximum(l,14),.45,2.6)**p)[...,None]),0,255).astype(np.uint8)
save=lambda n,a:(cv2.imwrite(f'od_{n}.jpg',a,[1,90]),print(n,a.shape))
# ---- his left arm (right on the picture), from the shoulder to the fingers: inside on the left, outside on the right ----
yv=lambda y,a,b:(y-a)/(b-a)
A0,A1=165,452
arm=rows([[yv(y,A0,A1),yl,yr,l,r] for y,yl,yr,l,r in((165,390,396,305,344),(200,402,406,305,354),(225,424,420,308,364),(262,452,446,325,371),(286,468,462,340,380),(297,486,466,341,393),(334,512,496,345,396),(351,528,516,349,391),(368,540,534,351,388),(385,551,558,353,385),(400,566,574,341,377),(425,588,592,336,374),(452,603,606,345,372))],400,1400)
save('arm',sharp(flat(arm,150,60,.35)))
# ---- his left leg: thigh, knee plate, greave, instep, toes ----
L0,L1=380,800
leg=rows([[yv(y,L0,L1),yl,yr,l,r] for y,yl,yr,l,r in((380,575,585,259,300),(420,620,612,257,316),(460,664,660,259,319),(490,692,688,262,318),(508,720,716,284,322),(512,744,731,275,341),(540,768,758,276,347),(565,786,776,276,349),(600,827,811,297,360),(618,847,832,302,360),(645,879,866,315,360),(660,892,884,321,362),(672,902,906,323,367),(680,922,916,328,366),(712,940,938,328,372),(742,957,954,327,374),(752,968,968,325,376),(780,982,980,328,372),(800,986,984,330,368))],420,1700)
save('leg',sharp(flat(leg,150,70,.25)))
# ---- the cloth in front and the cloak behind ----
fr=rows([[0,532,532,166,250],[.10,556,556,163,253],[.4,625,625,163,253],[.7,690,690,163,253],[.93,738,744,164,252],[1,744,752,166,251]],520,1240)
save('cloth',sharp(flat(fr,120,90,.4)))
E=[(0,352,498,712),(.06,372,499,718),(.16,420,497,719),(.3,490,492,720),(.42,548,490,727),(.5,590,500,738),(.6,640,527,754),(.68,680,538,766),(.76,720,541,782),(.84,760,530,800),(.92,800,508,790),(1,838,500,780)];YR=lambda v,y:y if v<.7 else np.interp(v,[.7,.76,.84,.92,1],[688,712,742,768,794])
ck=rows([[v,y,YR(v,y),l+1,r-3*(v<.6)] for v,y,l,r in E],1100,1500);ck=flat(ck,125,120,.45);lum=ck.max(2).astype(np.float32);ck=np.where((ck.min(2)>150)[...,None],np.array([70,160,215],np.uint8),ck);save('cloak',sharp(ck,7))
# ---- breast: skin, gorget; axis 212 at the gorget, 208 at the belt; the beard is painted over ----
def warp(y0,y1,o,k,cx,sy,ly):
    """canonical o (sideways) and y to the sheet"""
    y,x=np.mgrid[0:int((y1-y0)*k),0:int(2*o*k)].astype(np.float32);y=y/k+y0;x=x/k-o;c=np.interp(y,*cx);s_=np.where(x<0,sy[0],sy[1]);return cv2.remap(im,(c+x*s_).astype(np.float32),np.interp(y,*ly).astype(np.float32),cv2.INTER_CUBIC)
br=warp(140,300,80,6,([140,206,235,300],[214,208.5,206,206]),(.93,1.10),([140,168,184,208,218,241,266,287],[335,352,372,395,410,433,458,480]))
hs=cv2.cvtColor(br,cv2.COLOR_BGR2HSV);y,x=np.mgrid[0:br.shape[0],0:br.shape[1]];o=x/6-80;yy=y/6+140
beard=(np.abs(o-2)<np.interp(yy,[140,170,184,196],[34,26,14,5]))&(yy<197);b2=br.copy();plate=(np.abs(o)<np.interp(yy,[140,184,208],[60,50,0]))&(yy<209)
b2[beard]=(75,150,185);out=(np.abs(o)>np.interp(yy,[205,240,270,300],[53,51,50,46]))|((yy<205)&~plate)|((np.hypot(np.abs(o)-51,yy-180)<24));skin=np.array([96,128,168],np.float32)
w=cv2.GaussianBlur(out.astype(np.float32),(0,0),9)[...,None];b2=(b2*(1-w)+skin*w).astype(np.uint8);save('breast',sharp(flat(b2,150,90,.2)))
# ---- clasp and buckle, round pieces with room round them ----
cl=cv2.resize(im[343:391,246:294],(480,480),interpolation=cv2.INTER_CUBIC);bu=cv2.resize(im[474:546,160:256],(960,720),interpolation=cv2.INTER_CUBIC);bg=np.full((720,480,3),(40,90,120),np.uint8);bg[:480]=cl;save('gold',sharp(np.hstack([bu,bg])))
# ---- face ----
fa=im[244:322,184:258].copy();m=np.zeros((H,W),np.uint8);cv2.fillPoly(m,[np.array([(202,259),(212,256),(219,261),(226,256),(241,257),(246,270),(246,280),(242,285),(234,291),(229,293),(225,294),(217,294),(211,293),(206,289),(202,286),(198,283),(198,275),(201,268)],np.int32)],255);f=fill(im,m,1);d=cv2.distanceTransform(255-m,cv2.DIST_L2,5);w=np.clip((d-.5)/3,0,1)[...,None];f=(f*(1-w)+np.array([92,122,160])*w).astype(np.uint8)
lip=np.zeros((H,W),np.uint8);cv2.ellipse(lip,(222,306),(8,3),0,0,360,255,-1);lw=cv2.GaussianBlur(lip.astype(np.float32)/255,(0,0),1)[...,None];f=(f*(1-lw)+im*lw).astype(np.uint8);f=cv2.bilateralFilter(cv2.resize(f[244:322,184:258],None,fx=10,fy=10,interpolation=cv2.INTER_CUBIC),21,34,9);f=cv2.addWeighted(f,1.5,cv2.GaussianBlur(f,(0,0),5),-.5,0);save('face',f)
