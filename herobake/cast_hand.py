# One good hand for everybody of the story scenes: palm inwards, thumb to the front, fingers a little bent. Origin at the wrist, fingers point down.
import numpy as np
from sculpt import ball,cap,su,ss
from cast import build
F=[(-.0315,.070,.0088),(-.0105,.078,.0092),(.0105,.073,.0088),(.0300,.057,.0078)]
def fing(p,i):
    z,l,r=F[i];a=(.001,-.084,z*.92);b=(.0035,-.084-l*.46,z*1.02);c=(-.003,-.084-l*.76,z*1.03);e=(-.0125,-.084-l*.985,z*1.02);d=cap(p,a,b,r*1.06,r);d=su(d,cap(p,b,c,r*1.0,r*.93),.003);d=su(d,cap(p,c,e,r*.93,r*.80),.003);return su(d,ball(p,b,(r*1.07,r*1.0,r*1.07)),.003)
def thumb(p):
    a=(-.004,-.026,-.030);b=(-.012,-.058,-.0505);c=(-.0185,-.080,-.0560);d=(-.0235,-.0985,-.0570);return su(su(cap(p,a,b,.0165,.0125),cap(p,b,c,.0120,.0110),.004),cap(p,c,d,.0108,.0088),.003)
def palm(p):
    d=cap(p,(0,.03,.001),(0,-.012,.001),.0235,.0230);d=su(d,ball(p,(.001,-.050,.001),(.0165,.050,.0400)),.016);d=su(d,ball(p,(-.008,-.040,-.022),(.0135,.030,.0165)),.01);d=su(d,ball(p,(-.007,-.050,.024),(.0115,.030,.0125)),.01);return ss(d,ball(p,(-.0225,-.056,.003),(.0085,.022,.020)),.008)
def hand(p):
    d=palm(p)
    for i in range(4):
        z=F[i][0];d=su(d,cap(p,(.005,-.045,z*.55),(.0055,-.084,z*.92),.0080,.0095),.008)
    f=np.full(p.shape[1:],9.)
    for i in range(4):f=np.minimum(f,fing(p,i))
    return su(su(d,f,.0045),thumb(p),.008)
def make():
    v,n,t=build(hand,(-.045,-.175,-.085),(.04,.035,.055),.0021,7000,.001)
    p=v.T.astype(float);fs=np.stack([fing(p,i) for i in range(4)]);s=np.sort(fs,0);ink=np.zeros(len(v))
    st=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
    # lines between the fingers, round the nails, across the joints; the palm a little lighter
    gap=st(.0042,.0008,s[1]-np.maximum(s[0],0))*st(-.078,-.090,v[:,1]);ink=np.maximum(ink,gap)
    ink=np.maximum(ink,.55*st(.003,.0,np.abs(thumb(p)-palm(p)))*st(-.03,-.05,v[:,1])*(v[:,0]<.004))
    idx=np.argmin(fs,0);L=np.array([f[1] for f in F])[idx];y=-(v[:,1]+.084)/L
    for c in(.46,.76):ink=np.maximum(ink,.35*st(.05,.0,np.abs(y-c))*(v[:,1]<-.09)*(n[:,0]>.2))
    nail=st(.80,.86,y)*st(1.0,.95,y)*(n[:,0]>.45)*(v[:,1]<-.1);light=np.clip(nail+.55*st(.1,-.6,n[:,0]),0,1)
    return v,n,t,np.stack([ink,light,nail],1)
if __name__=='__main__':
    import cv2;from cast import look
    v,n,t,c=make();print(len(v),len(t));a=[look([(v,n,t)],(x*.45,-.07,z*.45),(0,-.07,0),500,420,2.3,[(150,170,210)]) for x,z in((1,0),(0,-1),(-1,0),(.7,-.7))];cv2.imwrite('/tmp/k/c/hand.jpg',np.hstack(a).astype(np.uint8))
