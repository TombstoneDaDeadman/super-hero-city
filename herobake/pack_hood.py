# The mask of Blackline's other suits (design-vigilante-red.png and its sisters): no round ears, one V from the crown to the brow, wider eyes.
# Sculpt it from the measurements of the first helmet, paint its seams, write site/js/vigilhood-data.js. Pictures are laid out like v_head.jpg.
import numpy as np,cv2,base64,json,gzip
import sculpt_vigilante as v
from sculpt_vigilante import tube,poly,su,ss,ball,V,R,k
from scipy.interpolate import PchipInterpolator as PC
EYE=[(157.6,88.4),(163.5,88.6),(169.5,91.2),(175.2,95.6),(171.8,99.2),(163.5,99.3),(158.6,96.6)]
def head(p):
    z=848-p[2]/k;y=728-p[1]/k;x=179-p[0]/k
    d=tube(p,[[43.4,179,3,852,847],[43.9,179,8,858,841],[45,179,13,863,836.5],[47,179,18,868,832],[51,179,24,875,827],[57,179,28.5,882,821],[66,179,31.5,888,816],[78,179,32.5,892,813.5],[90,179,32.5,893,814],[100,179,31.5,894,817],[110,179,29.5,895.5,824],[118,179,27,892.5,834],[126,179,23.5,890,846],[132,179,19.5,889,856],[137,179,15,888,865],[141,179,10,885,874]],2.25)
    d=ss(d,-((y-108)-(z-836)*.80)*.78*k,.004)
    f=np.maximum(np.abs(p[0])*.62+(-p[2])*.80-(.1085+np.clip((112-y)/60,-.35,1)*.012),-9);d=-su(-d,-f,.006)
    br=poly(x,y,[(153.5,87),(158.3,82.6),(176.3,92),(179.5,92.5),(179.5,95.6),(176,95.2),(169,90.4),(158,87.6)])*k;d=d-.0030*np.clip(.5-br/.0024,0,1)*(z>860)   # the angry brow
    no=poly(x,y,[(176.4,96),(179.5,96),(179.5,110),(178,110)])*k;d=d-.0022*np.clip(.5-no/.002,0,1)*(z>860)
    r=poly(x,y,EYE)*k;d=ss(d,np.maximum(np.maximum(r,d-.002),-(d+.0045)),.004)
    d=su(d,ball(p,V(147.6,93,846),R(2.4,10,5.5)),.004)                                      # ears under the cloth
    return su(d,tube(p,[[104,179,19,866,824],[124,179,20,870,822],[165,179,22,874,816]],2.05),.004)
Q=8;rn=np.random.default_rng(3)
def sheet(w):
    n=cv2.GaussianBlur(rn.normal(0,1,(1040,w)).astype(np.float32),(0,0),1.3)*5+cv2.GaussianBlur(rn.normal(0,1,(1040,w)).astype(np.float32),(0,0),30)*60;return np.clip(np.stack([62+n,60+n,59+n],-1),30,90).astype(np.uint8)
def dr(img,x0,pts,c,w,cl=False,fillc=None):
    q=np.round(np.array([((a-x0)*Q,(b-30)*Q) for a,b in pts])*16).astype(np.int32)
    if fillc is not None:cv2.fillPoly(img,[q],fillc,cv2.LINE_AA,4)
    if w:cv2.polylines(img,[q],cl,c,w,cv2.LINE_AA,4)
def seam(img,x0,pts,dx=.75,dy=.5,smooth=True):
    p=np.array(pts,float)
    if smooth and len(p)>2:t=np.arange(len(p));p=PC(t,p)(np.linspace(0,len(p)-1,60))
    dr(img,x0,p,(22,22,22),6);dr(img,x0,p+[dx,dy],(112,111,110),2)
def eye(img,x0,sock,wh):
    m=np.zeros(img.shape[:2],np.uint8);q=np.array([((a-x0)*Q,(b-30)*Q) for a,b in sock]).round().astype(np.int32);cv2.fillPoly(m,[q],255);m=cv2.GaussianBlur(m,(0,0),7)[...,None]/255.;img[:]=(img*(1-m*.85)+np.array([18,14,12])*m*.85).astype(np.uint8);dr(img,x0,wh,(205,150,105),4,True,(255,255,255))
F=sheet(544);S=sheet(840);B=sheet(544)
seam(F,115,[(161.5,44),(161.6,51),(164.5,63.3),(169.3,75.9),(176.6,92)]);seam(F,115,[(152.8,58),(154.5,65),(157,72),(158.3,82.6)]);seam(F,115,[(153.6,88.5),(158.3,82.8),(176.6,92.2),(181,92.4)],0,-.7,False)
seam(F,115,[(154.9,101.9),(162.4,110.8),(168,124.9),(173.5,139.4)],-.7,.5);dr(F,115,[(154.2,89),(156.9,98.4),(164.5,102.4),(176.9,108.8)],(84,83,82),3);dr(F,115,[(176.8,96.5),(182,96.5),(180.4,109),(178,109)],0,0,fillc=(92,91,90))
eye(F,115,EYE,[(159.6,90.2),(164.6,90.8),(169,93.2),(173,96.6),(171.6,98.2),(164.8,97.8),(161,95)])
seam(S,800,[(815,90),(818,77),(827,65),(842,58),(857,58),(869,63),(879,72),(884.5,83)]);seam(S,800,[(854,90),(858,100),(866,104),(877,106),(883,114),(884,126),(881,139)],-.7,.4)
cv2.ellipse(S,(int((846-800)*Q),int((93-30)*Q)),(int(6*Q),int(10.5*Q)),0,0,360,(24,24,24),5,cv2.LINE_AA);cv2.ellipse(S,(int((846-800)*Q),int((93-30)*Q)),(int(5.2*Q),int(9.7*Q)),0,0,360,(96,95,94),2,cv2.LINE_AA)
seam(S,800,[(815,88),(822,99),(832,106),(842,104)]);eye(S,800,[(876,88),(882,88.4),(890,95.6),(886,99.4),(878,98)],[(878.5,90.4),(882.4,91),(887.4,96.6),(884.6,98),(879.6,95.4)])
seam(B,1118,[(1149,44),(1149,51),(1152.2,68.5),(1155,88.5)]);seam(B,1118,[(1155,88.5),(1172,88.9)],0,-.7);seam(B,1118,[(1155,88.5),(1147,95),(1143.2,101),(1141.2,112)],-.7,.4)
cv2.imwrite('v_hood.jpg',np.hstack([F,S,B]),[1,88])
if __name__=='__main__':
    m=v.build(head,(-.115,1.55,-.15),(.115,1.92,.12),.0017,20000)
    enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode();g=dict(n=len(m[0]),t=len(m[2]),p=enc(np.round(m[0]*16000).astype('<i2')),q=enc(np.round(m[1]*127).astype('i1')),i=enc(np.ascontiguousarray(m[2]).astype('<u2')))
    s='// Built by herobake/pack_hood.py from the design sheets. Do not edit by hand.\nexport default '+json.dumps(g,separators=(',',':'))+';\nexport const hoodPic="'+base64.b64encode(open('v_hood.jpg','rb').read()).decode()+'";\n';open('../site/js/vigilhood-data.js','w').write(s);print(len(s)//1024,'KB',len(m[0]),len(m[2]))
