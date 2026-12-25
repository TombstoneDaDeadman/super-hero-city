# Turn the stretching hero's design sheet into clean pictures to project on the sculpt.
import cv2,numpy as np
from common import fill,up
im=cv2.imread('design-stretch.png');H,W=im.shape[:2]
def pm(*L):
    m=np.zeros((H,W),np.uint8)
    for q in L:cv2.fillPoly(m,[np.round(np.array(q)*16).astype(np.int32)],255,cv2.LINE_8,4)
    return m
f=im.astype(int);fg=((((abs(f[...,2]-f[...,0])>=16)|(f.max(2)<92)).astype(np.uint8))*255);fg=cv2.morphologyEx(fg,cv2.MORPH_CLOSE,np.ones((5,5),np.uint8));n,l,st,_=cv2.connectedComponentsWithStats(fg);fg=np.isin(l,[i for i in range(1,n) if st[i,4]>4000]).astype(np.uint8)*255
def flat(a,t=52,s=9,p=.62):
    """take the painted light and shade out of the black leather; honeycomb and gold keep theirs"""
    f=a.astype(np.float32);warm=((f[...,2]-f[...,0])>26).astype(np.float32);w=1-cv2.GaussianBlur(warm,(0,0),.9);l=cv2.GaussianBlur(f.max(2)*(1-warm),(0,0),s)/np.maximum(cv2.GaussianBlur(1.-warm,(0,0),s),.05);g=1+(np.clip(t/np.maximum(l,16),.4,1.9)**p-1)*w;return np.clip(f*g[...,None],0,255).astype(np.uint8)
def tile(m,x0,x1,y0,y1,k=3,er=1,it=12,**q):return up(flat(fill(im,m,er)[y0:y1,x0:x1],**q),k,it)
box=lambda x0,x1,y0:pm([(x0,y0),(x1,y0),(x1,740),(x0,740)])
A0,A1=24,732
F=tile(fg&box(20,179,124),8,183,A0,A1);S=tile(fg&box(770,930,128),775,925,A0,A1);B=tile(fg&box(1010,1167,126),1016,1170,A0,A1)
cv2.imwrite('t_body.jpg',np.hstack([F,S,B]),[1,90]);print('body',F.shape,S.shape,B.shape)
def torso(mask,x0,x1,mid,y0=118,y1=404):
    """beside the waist the sheet shows only backdrop: carry the suit on round the body by mirroring it at the outline"""
    a=fill(im,mask,1)[y0:y1,x0:x1].copy();m=mask[y0:y1,x0:x1]>0;c=mid-x0
    for r in range(128,212):
        e=c
        while e>0 and m[r,e]:e-=1
        if e>0 and m[r,c]:
            for x in range(e+3):a[r,x]=a[r,min(2*(e+3)-x,c)]
    a=flat(a);v=a.max(2).astype(np.float32);cold=(a[...,2].astype(int)-a[...,0]<14)&(v>58);cold=cv2.GaussianBlur(cold.astype(np.float32),(0,0),.7);k=1+(54/np.maximum(v,54)-1)*cold;return up(np.clip(a*k[...,None],0,255).astype(np.uint8),6,9)
TF=torso(fg&box(95,179,128),103,183,160);TB=torso(fg&box(1080,1167,124),1090,1170,1150);cv2.imwrite('t_torso.jpg',np.hstack([TF,TB]),[1,91]);print('torso',TF.shape,TB.shape)
Q=8;SK_=np.array([112,140,186],np.float32)
def skin(x0,x1,poly,soft):
    m=pm(poly);f=fill(im,m,1)[36:164,x0:x1].astype(np.float32);l=cv2.GaussianBlur(f.max(2),(0,0),11);f*=(np.clip(190/np.maximum(l,80),.8,1.5)**.55)[...,None];r=f[...,2];f[...,0]=np.minimum(f[...,0],r*.76);f[...,1]=np.minimum(f[...,1],r*.86)
    d=cv2.distanceTransform(255-m,cv2.DIST_L2,5)[36:164,x0:x1];w=np.clip((d-1)/6,0,1)[...,None] if soft else 0;f=f*(1-w)+SK_*w;return up(np.clip(f,0,255).astype(np.uint8),Q,6)
hF=skin(130,228,[(156,92),(156,76),(162,71),(178,68),(196,70),(201,76),(202,92),(203,112),(202,122),(197,131),(189,137),(178,139),(168,137),(160,131),(155,122),(154,110)],1)
hS=skin(800,905,[(872,73),(889,70),(892,84),(893,96),(898,110),(892,113),(892,120),(890,126),(888,136),(882,139),(862,137),(850,130),(832,124),(824,118),(833,112),(837,104),(837,92),(843,89),(850,92),(852,104),(862,103),(864,92),(866,84)],1)
def dr(img,x0,pts,c,w=0,fillc=None):
    q=np.round(np.array([((a-x0)*Q,(b-36)*Q) for a,b in pts])*16).astype(np.int32)
    if fillc is not None:cv2.fillPoly(img,[q],fillc,cv2.LINE_AA,4)
    if w:cv2.polylines(img,[q],False,c,w,cv2.LINE_AA,4)
for cx,sg in((165,1),(192,-1)):   # crisp eyes under heavy brows
    X=lambda o,y:(cx+sg*o,y)
    dr(hF,130,[X(-5.6,94.4),X(-3,92.4),X(0,91.8),X(3,92.4),X(5.8,95),X(2.4,95.9),X(-1.5,96),X(-4,95.6)],0,fillc=(182,196,206));e=X(.2,93.7);q=(int((e[0]-130)*Q),int((e[1]-36)*Q));L=hF.copy();cv2.circle(L,q,17,(38,56,84),-1,cv2.LINE_AA);cv2.circle(L,q,8,(10,10,14),-1,cv2.LINE_AA);cv2.circle(L,(q[0]+5,q[1]-5),3,(240,240,240),-1,cv2.LINE_AA);m=np.zeros(hF.shape[:2],np.uint8);cv2.fillPoly(m,[np.round(np.array([((a-130)*Q,(b-36)*Q) for a,b in[X(-5.6,94.4),X(-3,92.4),X(0,91.8),X(3,92.4),X(5.8,95),X(2.4,95.9),X(-1.5,96),X(-4,95.6)]])).astype(np.int32)],255);hF[m>0]=L[m>0]
    dr(hF,130,[X(-6.4,94.3),X(-5.4,93.8),X(-3,91.9),X(0,91.2),X(3,91.8),X(6,94.8)],(34,40,58),7);dr(hF,130,[X(-4.8,95.4),X(-2,96.6),X(2,96.6),X(5,95.4)],(82,98,136),3)
cv2.imwrite('t_head.jpg',np.hstack([hF,hS]),[1,90]);print('head',hF.shape,hS.shape)
