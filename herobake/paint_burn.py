# Paint Afterburn's bare face (skin, lips, moustache, goatee, brows) for a projection from the front. The hood and suit need no picture: their
# stripes are drawn by the shader in burnhero.js. Units as in sculpt_burn.py: x from the middle, y down, 12 pixels each; x -32 to 32, y 58 to 146.
import cv2,numpy as np
Q=12;W,H=64*Q,88*Q;rng=np.random.default_rng(3);P=lambda x,y:((x+32)*Q,(y-58)*Q)
yy,xx=np.mgrid[0:H,0:W];X=xx/Q-32;Y=yy/Q+58;AX=np.abs(X)
def noise(s,a):n=cv2.GaussianBlur(rng.normal(0,1,(H,W)).astype(np.float32),(0,0),s);return n/n.std()*a
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def mask(L,blur):
    m=np.zeros((H,W),np.uint8)
    for p in L:
        for q in(p,[(-a,b) for a,b in p]):cv2.fillPoly(m,[np.round(np.array([P(*e) for e in q])*16).astype(np.int32)],255,cv2.LINE_AA,4)
    return cv2.GaussianBlur(m.astype(np.float32)/255,(0,0),blur)
img=np.tile(np.array([58,86,136],np.float32),(H,W,1))                              # BGR, brown skin of the sheet without its light
def mix(m,c,k=1.):
    global img
    m=(m*k)[...,None];img=img*(1-m)+np.array(c,np.float32)*m
g=lambda x,y,a,b:np.exp(-((AX-x)/a)**2-((Y-y)/b)**2)
img*=(1+noise(26,.018)+noise(5,.014)+noise(1.1,.020))[...,None]
mix(g(16,106,9,6),(52,76,142),.25);mix(g(0,108,7,5),(50,76,138),.25);mix(g(0,72,18,7),(70,102,158),.30);mix(g(0,96,4,12),(68,100,156),.25);mix(g(9,113,4,5),(38,56,96),.35);mix(g(26,120,5,14),(40,60,100),.35);mix(g(12,94,9,4),(40,58,98),.4)
mix(mask([[(2.4,112.3),(5.6,111.8),(6.6,113),(4,114.2),(2.2,113.6)]],3),(16,22,42),.85)
up=[(0,117.6),(2.4,116.9),(5,117.6),(9,119.6),(13.4,122),(8,122),(0,121.9)];lo=[(0,121.8),(8,121.9),(13.2,122.1),(10.4,125.2),(6,127.6),(0,128.2)]
mix(mask([up],4),(50,60,104),.75);mix(mask([lo],4),(66,78,134),.75);mix(g(0,124.6,7,1.5),(92,106,164),.3);mix(mask([[(0,121.3),(7,121.5),(13.8,122),(7,122.5),(0,122.4)]],3),(18,20,38),.9)
img*=(1-.10*(np.abs(np.sin(X*3.1+noise(14,.6)))**8)*((AX<12)&(Y>117.5)&(Y<128)))[...,None]
# beard: a soft shadow first, then single hairs on it
mou=[(.6,115),(4,114.6),(8,116),(12.6,118.6),(16.4,122.4),(17.2,126),(14.6,126),(13.6,122.6),(9,118.8),(4.6,116.2),(.8,116.6)]
sid=[(14.6,124),(17.4,124.5),(17.4,132),(16,137),(11,141),(0,143.5),(0,132.6),(2.6,131.8),(6,134.6),(11,135.4),(14,132)];sou=[(0,129.4),(2.4,129.6),(1.6,132.6),(0,133.4)]
B=mask([mou,sid,sou],7);mix(B,(17,19,24),.80);mix(mask([[(18,118),(27,104),(27,126),(20,138),(16,140)]],22),(44,60,92),.22)
def hairs(poly,n,L,way,th=1.5):
    global img
    m=mask([poly],3);lay=np.zeros((H,W),np.uint8);c=0
    while c<n:
        x,y=rng.uniform(-20,20),rng.uniform(80,145);px_,py_=P(x,y);px_,py_=int(px_),int(py_)
        if not(0<=px_<W and 0<=py_<H) or m[py_,px_]<.35:continue
        d=np.array(way(x,y),float)+rng.normal(0,.28,2);d/=np.linalg.norm(d);l=L*rng.uniform(.6,1.3)*Q;e=np.array([px_,py_]);f=e+d*l;mid=(e+f)/2+rng.normal(0,1.5,2);cv2.polylines(lay,[np.round(np.stack([e,mid,f])*16).astype(np.int32)],False,int(rng.uniform(120,255)),1 if rng.random()<.6 else 2,cv2.LINE_AA,4);c+=1
    mix(cv2.GaussianBlur(lay.astype(np.float32)/255,(0,0),.6),(9,10,13),.85)
hairs(mou,900,1.9,lambda x,y:(np.sign(x)*1.,.55));hairs(sid,2100,2.,lambda x,y:(-x*.03,1.));hairs(sou,160,1.6,lambda x,y:(0,1))
brow=[(4,85.6),(9,82.4),(16,81),(22,83),(24,85.4),(16,83.6),(9,85.2),(4.6,87.4)];mix(mask([brow],5),(17,20,28),.75);hairs(brow,700,2,lambda x,y:(np.sign(x),-.25))
cv2.imwrite('bn_face.jpg',np.clip(img,0,255).astype(np.uint8),[1,91])
