# Cut the pictures of Freya's bow and quiver out of their design sheets, and pack them into one module.
import cv2,numpy as np,base64
from common import fill,up
B=cv2.imread('design-freya-bow.png');Q=cv2.imread('design-freya-quiver.png')
def tile(im,b,k,q=None,er=1):
    x0,x1,y0,y1=b;p=12;a=im[max(0,y0-p):y1+p,max(0,x0-p):x1+p].astype(int);bg=np.median(im[y0:y1,[x0-4,x1+4]].astype(int),axis=1)
    if q is None:                                   # wood and leather are warm, the backdrop is grey
        m=((a[...,2]-a[...,0])>14).astype(np.uint8)*255;m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((5,5)));n,l,s,_=cv2.connectedComponentsWithStats(m);m=(l==1+np.argmax(s[1:,4])).astype(np.uint8)*255
    else:m=np.zeros(a.shape[:2],np.uint8);cv2.fillPoly(m,[np.array(q,np.int32)-[max(0,x0-p),max(0,y0-p)]],255)
    return up(fill(a.astype(np.uint8),m,er)[y0-max(0,y0-p):,x0-max(0,x0-p):][:y1-y0,:x1-x0],k,8)
side=tile(B,(108,252,38,386),4);front=tile(B,(1148,1200,38,386),4)
L=lambda c,h,b,t:[(c-h,t),(c-h*.5,t+9),(c,t+16),(c+h*.5,t+9),(c+h,t),(c+b,722),(c-b,722)]
f=tile(Q,(92,272,212,724),3,[(101,222),(140,238),(181,256),(220,238),(263,222),(259,300),(248,310),(246,722),(119,722),(114,310),(103,300)])
s=tile(Q,(776,912,212,724),3,[(784,250),(796,228),(842,216),(888,228),(901,250),(899,330),(884,722),(806,722),(795,330),(786,310)])
b=tile(Q,(1070,1252,212,724),3,[(1082,222),(1120,240),(1160,254),(1200,238),(1241,222),(1238,300),(1228,310),(1225,722),(1103,722),(1096,310),(1084,300)])
H=max(a.shape[0] for a in(side,front,f,s,b));at=np.hstack([cv2.copyMakeBorder(a,0,H-a.shape[0],0,0,cv2.BORDER_REPLICATE)for a in(side,front,f,s,b)]);print('atlas',at.shape,[a.shape for a in(side,front,f,s,b)])
cv2.imwrite('b_atlas.jpg',at,[1,89]);js='// Built by herobake/paint_bow.py from the design sheets. Do not edit by hand.\nexport const pic="'+base64.b64encode(open('b_atlas.jpg','rb').read()).decode()+'";\nexport const size=['+f'{at.shape[1]},{at.shape[0]}];\n';open('../site/js/bow-data.js','w').write(js);print(len(js)//1024,'KB')
