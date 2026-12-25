# The stretching hero's big fist, sculpted on its own so it still looks good at the size of a car door.
# Right hand: -y is where the punch goes, +x the back of the hand, +z the little finger.
import numpy as np,base64,gzip,json
from sculpt_stretch import build,su
def cap(p,a,b,r0,r1):
    a,b=np.array(a)[:,None],np.array(b)[:,None];d=b-a;h=np.clip(((p-a)*d).sum(0)/(d*d).sum(),0,1);return np.linalg.norm(p-a-d*h,axis=0)-(r0+(r1-r0)*h)
def chain(p,P,R,k=.003):
    d=cap(p,P[0],P[1],R[0],R[1])
    for i in range(1,len(P)-1):d=su(d,cap(p,P[i],P[i+1],R[i],R[i+1]),k)
    return d
KN=[(.026-.002*abs(i-1.2)**1.4,-.099+.0035*abs(i-1.1)**1.5,-.0325+.0215*i) for i in range(4)]
def fist(p):
    sh=p.shape[1:];p=p.reshape(3,-1)
    q=np.abs(p-np.array([.002,-.058,0])[:,None])-np.array([.013,.026,.029])[:,None];d=np.linalg.norm(np.maximum(q,0),axis=0)+np.minimum(q.max(0),0)-.0145
    w=np.stack([p[0]*1.18,p[1],p[2]]);d=su(d,cap(w,(0,.05,0),(0,-.03,0),.034,.0335),.016)
    f=None
    for i,(x,y,z) in enumerate(KN):
        s=[1,1.06,1,.88][i];g=chain(p,[(x-.008,y+.035,z*.94),(x,y,z),(x-.040,y-.012*s,z*.97),(x-.052,y+.020,z*.95),(x-.036,y+.034,z*.93)],[.0125,.0128*s**.5,.0120*s,.0112*s,.0098*s],.002);f=g if f is None else su(f,g,.0022)
    d=su(d,f,.0045);t=chain(p,[(.0,-.020,-.034),(-.010,-.058,-.0505),(-.029,-.087,-.041),(-.0365,-.094,-.012)],[.0155,.0148,.0130,.0108],.003);return su(d,t,.0045).reshape(sh)
if __name__=='__main__':
    m=build(fist,(-.09,-.15,-.09),(.07,.055,.09),.0021,9000,False);v,n,t=m[0],m[1],m[2]
    x,y,z=v.T;S=lambda a,b,q:(lambda u:u*u*(3-2*u))(np.clip((q-a)/(b-a),0,1))
    back=S(.25,.6,n[:,0])*S(-.088,-.078,y)*(1-S(-.030,-.020,y))*(1-S(.030,.037,abs(z)));cuff=S(.004,.014,y);e=2*(1-np.maximum(back,cuff))
    for i,(a,b,c) in enumerate(KN):r=np.sqrt((x-a)**2+(y-b)**2+(z-c)**2);e=np.where(r<.03,np.minimum(e,1+S(.0065,.0125,r+.02*np.maximum(0,.35-n@np.array([.8,-.6,0])))),e)
    enc=lambda q:base64.b64encode(gzip.compress(q.tobytes(),9)).decode();o=dict(n=len(v),t=len(t),p=enc(np.round(v*16000).astype('<i2')),q=enc(np.round(n*127).astype('i1')),i=enc(np.ascontiguousarray(t).astype('<u2')),e=enc(np.round(e*100).astype('u1')))
    s='// Built by herobake/fist_stretch.py. Do not edit by hand.\nexport default '+json.dumps(o,separators=(',',':'))+';\n';open('../site/js/fist-data.js','w').write(s);print(len(v),len(t),len(s)//1024,'KB')
