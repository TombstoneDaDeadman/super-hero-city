# Turn the magic wielder's design sheet into clean pictures to project on the sculpt.
import cv2,numpy as np
from common import fill,up
im=cv2.imread('design-magic.png');H,W=im.shape[:2];bk=im.copy();xs=np.arange(1000,1332);bk[:,xs]=im[:,2332-xs]   # the sheet's back view shows the long tail on the other side than the three other views: turn it round
def pm(*L,off=()):
    m=np.zeros((H,W),np.uint8)
    for q in L:cv2.fillPoly(m,[np.round(np.array(q)*16).astype(np.int32)],255,cv2.LINE_8,4)
    for q in off:cv2.fillPoly(m,[np.round(np.array(q)*16).astype(np.int32)],0,cv2.LINE_8,4)
    return m
hero=lambda a:((((a.max(2).astype(int)-a.min(2))>22)|(a.max(2)<100)).astype(np.uint8)*255)
fgF,fgB=hero(im),hero(bk)
def flat(a,t=78,s=10,p=.6):
    """take out broad light and shade of the dark cloth; gold, orange and glowing parts keep theirs"""
    f=a.astype(np.float32);warm=(f[...,2]-f[...,0]>24)|(f[...,0]-f[...,2]>70);w=1-cv2.GaussianBlur(warm.astype(np.float32),(0,0),1.2);l=cv2.GaussianBlur(f.max(2)*(1-warm),(0,0),s)/np.maximum(cv2.GaussianBlur(1.-warm,(0,0),s),.05);g=1+(np.clip(t/np.maximum(l,18),.45,2.2)**p-1)*w;return np.clip(f*g[...,None],0,255).astype(np.uint8)
def tile(a,m,x0,x1,y0,y1,k=3,er=1,it=12,**q):return up(flat(fill(a,m,er)[y0:y1,x0:x1],**q),k,it)
A0,A1=24,732
arm=[(60,205),(84,205),(112,215),(117,256),(106,285),(100,312),(90,335),(80,362),(76,385),(82,420),(76,448),(36,448),(36,280),(60,270)]
leg=[(133,322),(179,345),(179,402),(172,425),(163,470),(157,500),(155,535),(152,545),(151,575),(146,600),(139,620),(135,660),(137,690),(135,712),(125,716),(124,731),(82,731),(80,715),(90,700),(102,675),(104,650),(101,600),(99,570),(103,545),(109,520),(108,495),(104,455),(104,430),(108,410),(115,385),(123,350),(128,335)]
F=tile(im,pm(arm,leg)&fgF,8,183,A0,A1)
S=tile(im,pm([(797,232),(843,232),(842,285),(852,320),(858,345),(868,365),(864,385),(882,405),(884,425),(878,446),(838,446),(836,388),(828,360),(806,325),(799,290)],[(806,452),(884,452),(880,470),(877,500),(872,530),(861,552),(858,575),(852,610),(846,640),(846,668),(872,698),(900,706),(907,718),(905,730),(800,730),(800,700),(806,670),(806,630),(800,600),(799,570),(806,545),(817,515),(817,480)])&fgF,775,925,A0,A1)
B=tile(bk,pm([(1062,236),(1101,236),(1100,258),(1088,290),(1078,330),(1068,362),(1064,378),(1072,400),(1070,416),(1064,440),(1028,440),(1028,340),(1044,290),(1052,262)],[(1089,330),(1129,330),(1129,458),(1146,472),(1144,500),(1136,545),(1137,580),(1124,620),(1119,665),(1122,726),(1074,728),(1074,700),(1089,670),(1090,640),(1084,585),(1086,545),(1095,510),(1091,480),(1089,440)])&fgB,1016,1170,A0,A1)
cv2.imwrite('m_body.jpg',np.hstack([F,S,B]),[1,90]);print('body',F.shape,S.shape,B.shape)
# the front of the suit, larger, for the lotus and the panels
T=tile(im,pm([(160,143),(172,150),(181,170),(181,402),(172,402),(150,360),(131,336),(136,318),(140,290),(142,260),(144,232),(147,200),(148,168),(156,160)]),120,183,130,402,7,1,9,s=12,p=.45);print('torso',T.shape);cv2.imwrite('m_torso.jpg',T,[1,91])
# coat: front, and the back with the golden tree
L=[(122,162),(145,162),(144,178),(143,200),(139.5,230),(137,260),(135,290),(131,318),(126,338),(117,364),(102,364),(110,335),(121,305),(122,285),(118,255),(117,215),(115,200),(121,185)];CF=tile(im,pm(L,[(357-x,y) for x,y in L])&fgF,73,285,130,370,4,1)
co=[(1117,158),(1140,150),(1192,150),(1214,158),(1218,212),(1222,240),(1212,275),(1210,300),(1202,318),(1197,360),(1197,456),(1184,473),(1164,503),(1150,540),(1150,656),(1120,640),(1064,590),(1062,578),(1032,548),(1062,470),(1084,400),(1092,370),(1106,335),(1116,310),(1115,295),(1112,265),(1106,240),(1112,215)]
m=pm([(2332-x,y) for x,y in co]);a=bk.copy();pony=pm([(2332-x,y) for x,y in[(1147,146),(1186,146),(1188,185),(1182,212),(1172,234),(1160,234),(1150,212),(1144,180)]]);a=cv2.inpaint(a,cv2.dilate(pony,np.ones((3,3))),4,cv2.INPAINT_TELEA);nv=np.array([76,55,53],np.float32);fe=cv2.GaussianBlur(pony.astype(np.float32)/255,(0,0),2)[...,None];a=(a*(1-fe)+nv*fe).astype(np.uint8)
# the branches the ponytail hides on the sheet
def gold(img,pts,w):
    p=[np.round(np.array(pts)*64).astype(np.int32)];cv2.polylines(img,p,False,(60,112,168),w,cv2.LINE_AA,6)
for sg in(1,-1):
    X=lambda o,y:(1166+sg*o,y)
    for q in([(0,262),(1,240),(4,222),(11,206),(20,196)],[(4,222),(3,206),(8,190),(16,181)],[(0,240),(1,214),(5,196),(4,180),(10,166)],[(1,214),(12,214),(22,203)],[(5,196),(13,190),(21,185)]):gold(a,[X(*e) for e in q],1)
gy=np.clip((np.arange(H)-545)/105,0,1)[:,None,None];base=(nv*(1-gy)+np.array([170,150,125],np.float32)*gy)*np.ones((H,W,1),np.float32);w=cv2.GaussianBlur(cv2.erode(m,np.ones((3,3)),iterations=2).astype(np.float32)/255,(0,0),1.5)[...,None]
fl=flat(a[104:664],t=78,s=14).astype(np.float32);low=gy[104:664];fl=fl*(1-low)+a[104:664]*low;c=fl*w[104:664]+base[104:664]*(1-w[104:664]);CB=up(np.clip(c,0,255).astype(np.uint8)[:,1020:1312],3,12);print('coat',CF.shape,CB.shape);cv2.imwrite('m_front.jpg',CF,[1,90]);cv2.imwrite('m_back.jpg',CB,[1,91])
# face and ear, eight times enlarged
Q=8
def skin(x0,x1,poly,soft=0):
    m=pm(poly);f=fill(im,m,1)[36:164,x0:x1].astype(np.float32);l=cv2.GaussianBlur(f.max(2),(0,0),11);f*=(np.clip(212/np.maximum(l,90),.8,1.5)**.55)[...,None];r=f[...,2];f[...,0]=np.minimum(f[...,0],r*.74);f[...,1]=np.minimum(f[...,1],r*.84)
    d=cv2.distanceTransform(255-m,cv2.DIST_L2,5)[36:164,x0:x1];w=np.clip((d-1)/6,0,1)[...,None] if soft else 0;f=f*(1-w)+np.array([136,170,212],np.float32)*w;return up(np.clip(f,0,255).astype(np.uint8),Q,6)
hF=skin(130,228,[(187,65),(178,70),(169,79),(160,88),(154,93),(152.5,100),(153.5,112),(157,122),(161,130),(161,140),(171,146),(178,163),(187,146),(197,140),(198,130),(202,121),(205,112),(206,100),(205,93),(202,87),(197.5,79),(192.5,71)],1)
hS=skin(800,905,[(887,75),(890,82),(890,95),(894,109),(893,114),(889,118),(890,124),(888,132),(885,138),(872,138),(862,140),(850,134),(833,124),(837,112),(838,94),(843,90),(850,93),(853,99),(852,112),(857,129),(865,122),(866,101),(880,93),(880,84)])
def dr(img,x0,pts,c,w=0,fillc=None,cl=False):
    q=np.round(np.array([((a-x0)*Q,(b-36)*Q) for a,b in pts])*16).astype(np.int32)
    if fillc is not None:cv2.fillPoly(img,[q],fillc,cv2.LINE_AA,4)
    if w:cv2.polylines(img,[q],cl,c,w,cv2.LINE_AA,4)
# crisp eyes
for cx,sg in((164.2,1),(193.4,-1)):
    X=lambda o,y:(cx+sg*o,y)
    dr(hF,130,[X(-6.2,97),X(-3.6,95),X(0,94.3),X(3.2,95.6),X(6,98.2),X(2.6,98.8),X(-1.5,98.8),X(-4.5,98)],0,fillc=(214,224,232));e=X(-.1,96.5);q=(int((e[0]-130)*Q),int((e[1]-36)*Q));cv2.circle(hF,q,20,(26,40,66),-1,cv2.LINE_AA);cv2.circle(hF,q,10,(10,10,14),-1,cv2.LINE_AA);cv2.circle(hF,(q[0]+7,q[1]-7),4,(250,250,250),-1,cv2.LINE_AA)
    dr(hF,130,[X(-6.9,96.7),X(-6.2,96.2),X(-3.6,94.4),X(0,93.6),X(3.2,95),X(6.2,98.2)],(20,18,24),9);dr(hF,130,[X(-6,91.8),X(-3,90.6),X(1,90.7),X(4.6,93)],(98,124,176),4);dr(hF,130,[X(-5.4,97.7),X(-2.5,99.2),X(2,99.3),X(5,98.4)],(84,104,150),4)
cv2.imwrite('m_head.jpg',np.hstack([hF,hS]),[1,90]);print('head',hF.shape,hS.shape)
