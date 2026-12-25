# Turn the design sheet into clean pictures the game can project on the sculpt: front half, side, back; body and head.
import cv2,numpy as np
im=cv2.imread('design-powerhouse.png');mf=cv2.imread('/tmp/ref/mf.png',0);ms=cv2.imread('/tmp/ref/ms.png',0)
def fill(img,m,er=2):
    """carry the hero's own colours outwards past his outline, so nothing of the backdrop shows on the sculpt"""
    m=cv2.erode(m,np.ones((3,3),np.uint8),iterations=er);from scipy.ndimage import distance_transform_edt as E
    i=E(m==0,return_distances=False,return_indices=True);o=img[i[0],i[1]];b=cv2.GaussianBlur(o,(0,0),2.2);return np.where((m>0)[...,None],o,b)
def up(a,k,it=14):
    """enlarge, then sharpen edges without halos (shock filter)"""
    a=cv2.resize(a,None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC).astype(np.float32);a=cv2.bilateralFilter(a,5,14,2.2)
    for _ in range(it):
        g=cv2.GaussianBlur(a,(0,0),1.6).mean(2);gx=cv2.Sobel(g,5,1,0)/8;gy=cv2.Sobel(g,5,0,1)/8;xx=cv2.Sobel(gx,5,1,0)/8;yy=cv2.Sobel(gy,5,0,1)/8;xy=cv2.Sobel(gx,5,0,1)/8
        eta=gx*gx*xx+2*gx*gy*xy+gy*gy*yy;s=np.sign(eta)*np.clip(np.sqrt(gx*gx+gy*gy)/3,0,1);di=cv2.dilate(a,np.ones((3,3)));er=cv2.erode(a,np.ones((3,3)));s=s[...,None];a=a+.32*(np.maximum(-s,0)*(di-a)-np.maximum(s,0)*(a-er))
    return np.clip(a,0,255).astype(np.uint8)
AX=180;Y0,Y1=24,734
def flat(a):
    """take out the broad light and shade painted into the sheet; the game lights him itself"""
    f=a.astype(np.float32);l=cv2.GaussianBlur(f.max(2),(0,0),9);k=np.clip(150/np.maximum(l,60),.75,1.5)**.55;red=((f[...,2]-f[...,0])>50)[...,None];k=cv2.GaussianBlur(np.where(red[...,0],k,1).astype(np.float32),(0,0),3);return np.clip(f*k[...,None],0,255).astype(np.uint8)
im0=im.copy();cm=np.zeros(im.shape[:2],np.uint8);cv2.circle(cm,(133,171),13,255,-1);im=cv2.inpaint(im,cm,3,cv2.INPAINT_TELEA);cm[:]=0;cv2.ellipse(cm,(868,171),(10,12),-30,0,360,255,-1);im=cv2.inpaint(im,cm,3,cv2.INPAINT_TELEA)  # the clasps are sculpted
front=fill(im,mf);side=fill(im,ms)
# side of the torso and thigh without the arm and hand in front of them
legs=im.copy();x=lambda X:int(720+(X-680)/2);y=lambda Y:int(Y/2+20)
hand=np.array([[x(a),y(b)] for a,b in((800,470),(800,640),(850,690),(890,715),(905,790),(925,865),(985,870),(1006,840),(1006,770),(992,715),(968,690),(958,600),(955,545),(930,500))],np.int32)
hm=np.zeros(im.shape[:2],np.uint8);cv2.fillPoly(hm,[hand],255);hm=cv2.dilate(hm,np.ones((3,3)),iterations=2);legs=side.copy();legs=cv2.inpaint(legs,hm,5,cv2.INPAINT_TELEA);bl=cv2.GaussianBlur(legs,(0,0),4);legs=np.where((hm>0)[...,None],bl,legs)
red=np.median(side[y(870):y(930),x(900):x(975)].reshape(-1,3),0);fe=cv2.GaussianBlur(hm,(0,0),3).astype(float)[...,None]/255;legs=np.where((hm>0)[...,None],red,legs*(1-fe)+red*fe)
def line(img,pts,w=1):
    p=[np.array([[x(a),y(b)] for a,b in pts],np.int32)*16+8];cv2.polylines(img,p,False,(170,100,45),w+4,cv2.LINE_AA,4);cv2.polylines(img,p,False,(250,225,190),w+1,cv2.LINE_AA,4)
legs=legs.astype(np.uint8);line(legs,[(884,905),(879,850),(878,800),(877,747),(905,720),(975,690)]);line(legs,[(1006,870),(1012,760),(1005,700),(975,690)])
# the back: his own back view for head and arms, plain suit with seams for the rest
bk=im.copy();ax=1166.5
def crop(a,x0,x1):return a[Y0:Y1,x0:x1]
F_=crop(front,8,AX+4);S_=crop(side,790,920);L_=crop(legs,790,920)
B_=F_.copy();t0,t1=150-Y0,402-Y0;sub=np.tile(np.array([36,33,132],np.uint8),(t1-t0,1)).reshape(t1-t0,1,3)
xx=np.arange(B_.shape[1])+8;torso=(xx>104)
B_[t0:t1][:,torso]=sub
for i,(a,b) in enumerate((((180,150),(180,400)),((150,175),(180,250)),((112,215),(180,300)),((112,300),(180,345)),((112,360),(180,372)))):cv2.line(B_,(a[0]-8,a[1]-Y0),(b[0]-8,b[1]-Y0),(18,14,62),1,cv2.LINE_AA)
h=im[24:150,int(ax-60):int(ax+4)]
f=lambda a:up(flat(a),3)
o=[f(F_),f(S_),f(L_),f(B_)];H=max(a.shape[0] for a in o);sheet=np.hstack(o);print('body',sheet.shape,[a.shape[1] for a in o]);cv2.imwrite('body.jpg',sheet,[1,90])
# ---- head, nine times enlarged ----
hf=im[30:160,120:184];hs=im[30:160,800:905];bm=np.zeros(im.shape[:2],np.uint8)
g=cv2.absdiff(im,np.full_like(im,158)).max(2)
def hd(a,m):return fill(a,m,1)
hF=hd(im,mf)[30:160,116:184];hS=hd(im,ms)[30:160,800:905];bb=im[30:160,1118:1186].copy();mb=(np.abs(bb.astype(int)-cv2.GaussianBlur(im[30:160,1090:1100],(0,0),3).mean(1,keepdims=True)).max(2)>26).astype(np.uint8)*255;mb=cv2.morphologyEx(mb,cv2.MORPH_CLOSE,np.ones((5,5)));hB=fill(bb,mb,2)
Q=8;A=[up(a,Q,9) for a in(hF,hS,hB)]
# redraw the mask, crisp
def px(X,Y):return (((130+X/9)-116)*Q,((30+Y/9)-30)*Q)
def pl(img,pts,c,w,cl=False):cv2.polylines(img,[np.round(np.array([px(*q) for q in pts])*16).astype(np.int32)],cl,c,w,cv2.LINE_AA,4)
def pf(img,pts,c):cv2.fillPoly(img,[np.round(np.array([px(*q) for q in pts])*16).astype(np.int32)],c,cv2.LINE_AA,4)
a=A[0];top=[(158,402),(262,418),(398,466),(452,470)];low=[(452,610),(400,628),(278,712),(196,620)]
pl(a,low+top,(120,72,36),13);pl(a,low+[(158,402)],(250,226,200),6);pl(a,top,(250,238,225),9)
pf(a,[(390,470),(452,474),(452,540),(418,538)],(247,238,228));pl(a,[(384,466),(414,540),(456,541)],(165,110,50),4);pl(a,[(262,416),(264,436)],(165,110,50),4)
# the eye, crisp
pf(a,[(262,572),(285,560),(315,555),(345,562),(366,576),(340,592),(305,596),(280,588)],(196,204,212));ex,ey=px(316,571);cv2.circle(a,(int(ex),int(ey)),16,(28,44,74),-1,cv2.LINE_AA);cv2.circle(a,(int(ex),int(ey)),8,(8,8,10),-1,cv2.LINE_AA);cv2.circle(a,(int(ex)+5,int(ey)-6),3,(255,255,255),-1,cv2.LINE_AA)
pl(a,[(254,574),(284,557),(316,551),(348,558),(372,578)],(14,12,20),11);pl(a,[(262,576),(290,594),(325,598),(362,580)],(26,24,60),4)
b=A[1]
def ps(X,Y):return (((720+X/4)-800)*Q,((30+Y/4)-30)*Q)
def ln(pts,c,w,cl=True):cv2.polylines(b,[np.round(np.array([ps(*q) for q in pts])*16).astype(np.int32)],cl,c,w,cv2.LINE_AA,4)
sm=[(546,178),(640,190),(676,205),(690,232),(690,280),(640,316),(576,262)]
ln(sm,(120,72,36),14);ln(sm,(250,230,206),7)
sheet=np.hstack(A);print('head',sheet.shape,[a.shape[1] for a in A]);cv2.imwrite('head.jpg',sheet,[1,88])
