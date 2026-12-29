"""Tools for sculpting enemies as distance fields: pieces with a colour each, a net over the surface, bones, and one packed file per creature.
Metres, front is -z, its right is +x. See sculpt_foes.py."""
import numpy as np,json,base64,gzip,os
from skimage.measure import marching_cubes
from scipy.interpolate import PchipInterpolator as PC
import fast_simplification as fs
A=np.asarray
def ball(p,c,r,rx=0.,ry=0.,rz=0.):
    q=p-A(c,np.float32)[:,None]
    if rx or ry or rz:q=rot(rx,ry,rz).T.astype(np.float32)@q
    r=A(r,np.float32)[:,None];k0=np.sqrt(((q/r)**2).sum(0));k1=np.sqrt(((q/r**2)**2).sum(0))+1e-9;return k0*(k0-1)/k1
def rot(x,y,z):
    c,s=np.cos,np.sin;X=np.array([[1,0,0],[0,c(x),-s(x)],[0,s(x),c(x)]]);Y=np.array([[c(y),0,s(y)],[0,1,0],[-s(y),0,c(y)]]);Z=np.array([[c(z),-s(z),0],[s(z),c(z),0],[0,0,1]]);return Y@X@Z
def cap(p,a,b,ra,rb):
    a=A(a,np.float32);b=A(b,np.float32);d=b-a;q=p-a[:,None];t=np.clip(d@q/(d@d+1e-12),0,1);return np.sqrt(((q-d[:,None]*t)**2).sum(0))-(ra+(rb-ra)*t)
def path(p,P,R,k=.02):
    """a limb through several points"""
    d=None
    for i in range(len(P)-1):
        e=cap(p,P[i],P[i+1],R[i],R[i+1]);d=e if d is None else su(d,e,k)
    return d
def curve(P,n):
    P=A(P,float);t=np.linspace(0,1,len(P));u=np.linspace(0,1,n);return np.stack([PC(t,P[:,i])(u) for i in range(P.shape[1])],1)
def horn(p,P,r,n=9,pw=.8):
    Q=curve(P,n);R=r*np.power(np.linspace(1,0,n),pw)+.002;return path(p,Q,R,.004)
def box(p,c,r,e=.01,rx=0.,ry=0.,rz=0.):
    q=p-A(c,np.float32)[:,None]
    if rx or ry or rz:q=rot(rx,ry,rz).T.astype(np.float32)@q
    a=np.abs(q)-A(r,np.float32)[:,None]+e;return np.sqrt((np.maximum(a,0)**2).sum(0))+np.minimum(a.max(0),0)-e
def cyl(p,a,b,r,e=.006):
    a=A(a,np.float32);b=A(b,np.float32);d=b-a;L=np.sqrt(d@d);d=d/L;q=p-a[:,None];t=d@q;s=np.sqrt(np.maximum((q*q).sum(0)-t*t,0));u=np.stack([s-r+e,np.abs(t-L/2)-L/2+e]);return np.sqrt((np.maximum(u,0)**2).sum(0))+np.minimum(u.max(0),0)-e
def su(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b+(a-b)*h-k*h*(1-h)
def ss(a,b,k):return -su(-a,b,k)
def mir(p):return np.stack([np.abs(p[0]),p[1],p[2]])
def S(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def mixc(a,b,t):t=A(t)[...,None];return A(a,float)*(1-t)+A(b,float)*t
def _h(i,j,k):n=(i*374761393+j*668265263+k*2147483647%4294967291)&0xffffffff;n=((n^(n>>13))*1274126177)&0xffffffff;return ((n^(n>>16))&0xffff)/65535.
def noise(x,y,z):
    x,y,z=[A(v,np.float64) for v in np.broadcast_arrays(x,y,z)];i,j,k=[np.floor(v).astype(np.int64) for v in(x,y,z)];f,g,h=x-i,y-j,z-k;f,g,h=[v*v*(3-2*v) for v in(f,g,h)];o=0
    for a in(0,1):
        for b in(0,1):
            for c in(0,1):o=o+_h(i+a,j+b,k+c)*(f if a else 1-f)*(g if b else 1-g)*(h if c else 1-h)
    return o.astype(np.float32)
def cells(x,y,z):
    """distance to the nearest and second nearest point, for scales and stones"""
    i,j,k=[np.floor(v).astype(np.int64) for v in(x,y,z)];d1=np.full(x.shape,9.);d2=d1.copy();id_=np.zeros(x.shape)
    for a in(-1,0,1):
        for b in(-1,0,1):
            for c in(-1,0,1):
                I,J,K=i+a,j+b,k+c;u=I+.15+.7*_h(I,J,K)-x;v=J+.15+.7*_h(I+57,J,K)-y;w=K+.15+.7*_h(I,J+91,K)-z;d=np.sqrt(u*u+v*v+w*w);m=d<d1;d2=np.where(m,d1,np.minimum(d2,d));id_=np.where(m,_h(I,J,K+31),id_);d1=np.where(m,d,d1)
    return d1,d2,id_
def ev(f,p,n=400000):return np.concatenate([f(p[:,i:i+n]).astype(np.float32) for i in range(0,p.shape[1],n)])
def net(f,lo,hi,h):
    """marching cubes, but the fine grid is only worked out near the surface"""
    lo=A(lo,float);hi=A(hi,float);N=8;m=np.ceil((hi-lo)/(h*N)).astype(int);g=np.stack(np.meshgrid(*[np.arange(k) for k in m],indexing='ij'),-1).reshape(-1,3)
    c=ev(f,((g+.5)*N*h+lo).T.astype(np.float32));near=np.abs(c)<h*N*1.35;D=np.repeat(np.repeat(np.repeat(np.where(c<0,-1.,1.).reshape(m),N,0),N,1),N,2).astype(np.float32)
    o=np.stack(np.meshgrid(*[np.arange(N)]*3,indexing='ij'),-1).reshape(-1,3);b=g[near]*N;q=(b[:,None]+o[None]).reshape(-1,3);v=ev(f,(q*h+lo).T.astype(np.float32));D[q[:,0],q[:,1],q[:,2]]=v
    V,T,_,_=marching_cubes(D,0.);return (V*h+lo).astype(np.float32),T.astype(np.int64)
def grad(f,v,e):
    v=v.astype(np.float32).T;n=[]
    for i in range(3):
        d=np.zeros((3,1),np.float32);d[i]=e;n.append(ev(f,v+d)-ev(f,v-d))
    n=np.stack(n,1);return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-9)
def occ(f,v,n,s):
    a=0.
    for h,w in((.02,.25),(.06,.3),(.14,.27),(.3,.18)):a=a+w*np.clip(ev(f,(v+n*h*s).T.astype(np.float32))/(h*s),0,1)
    return np.clip(a,0,1)
def simplify(v,t,n):
    if len(t)<=n:return v,t
    a,b=fs.simplify(v.astype(np.float32),t.astype(np.int32),target_reduction=1-n/len(t),agg=4);a,b=A(a),A(b).astype(np.int64);u,i=np.unique(b,return_inverse=True);return a[u],i.reshape(-1,3)
def facet(v,t):
    f=np.cross(v[t[:,1]]-v[t[:,0]],v[t[:,2]]-v[t[:,0]]);n=np.zeros_like(v)
    for c in range(3):np.add.at(n,t[:,c],f)
    return n/(np.linalg.norm(n,axis=1,keepdims=True)+1e-12)
def weights(v,B,bones,k=.05):
    """bones: name -> (a,b,reach,mask). The nearest ones share a point"""
    D=[]
    for n in B:
        q=bones.get(n)
        if q is None:D.append(np.full(len(v),1e3));continue
        a,b,r=q[:3];d=cap(v.T.astype(np.float32),a,b,0,0)-r
        if len(q)>3:d=d+(~q[3](v))*1e2
        D.append(d)
    D=np.stack(D,1);W=np.exp(-(D-D.min(1,keepdims=True))/k);j=np.argsort(-W,1)[:,:4];w=np.take_along_axis(W,j,1);w[w<.02]=0;w/=w.sum(1,keepdims=True);w=np.round(w*255);w[:,0]+=255-w.sum(1);j[w==0]=0;return j.astype(np.uint8),w.astype(np.uint8)
def rooted(m,t,j,w):
    """a tooth moves as one piece, with the jaw that its root stands in"""
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import connected_components
    T3=m==3
    if not T3.any():return j,w
    e=np.concatenate([t[:,[0,1]],t[:,[1,2]],t[:,[2,0]]]);n=len(m);q=e[T3[e[:,0]]&T3[e[:,1]]];_,c=connected_components(coo_matrix((np.ones(len(q)),(q[:,0],q[:,1])),shape=(n,n)),False)
    r=np.concatenate([e[T3[e[:,0]]&~T3[e[:,1]]],e[T3[e[:,1]]&~T3[e[:,0]]][:,::-1]])
    for k in np.unique(c[T3]):
        at=r[c[r[:,0]]==k][:,1]
        if len(at)<1:continue
        b,cnt=np.unique(j[at,0],return_counts=True);z=(c==k)&T3;j[z]=0;w[z]=0;j[z,0]=b[cnt.argmax()];w[z,0]=255
    return j,w
gz=lambda a:base64.b64encode(gzip.compress(a.tobytes(),9)).decode()
class Mesh:
    def __init__(s):s.L=[]
    def add(s,*q):s.L.append(q);return s
    def pack(s):
        o=0;T=[]
        for q in s.L:T.append(q[2]+o);o+=len(q[0])
        cat=lambda i:np.concatenate([q[i] for q in s.L]);v=cat(0);assert o<65536,o;lo=v.min(0);sz=float((v-lo).max());c=np.round(np.sqrt(np.clip(cat(3),0,1))*255).astype(np.uint8)
        print('   ',o,'points',sum(map(len,T)),'triangles')
        return dict(n=o,lo=[round(float(x),5) for x in lo],sz=round(sz,5),p=gz(np.round((v-lo)/sz*65535).astype('<u2')),q=gz(np.round(np.clip(cat(1),-1,1)*127).astype('i1')),i=gz(np.concatenate(T).astype('<u2')),c=gz(np.concatenate([c,np.round(cat(4)*255).astype(np.uint8)[:,None]],1)),m=gz(cat(5).astype(np.uint8)),j=gz(cat(6)),w=gz(cat(7)),**({'l':gz(np.round(np.clip(cat(8),0,1)*255).astype(np.uint8))} if s.L[0][8] is not None else {}))
def sculpt(M,parts,lo,hi,h,tri,B=None,bones=None,k=.05,soft=.35,s=1.,part=None):
    """parts(p) -> [(material, distance)...]; colour in M.col(material, v, n). One net for all, or one per part when part is set"""
    def d(p):
        L=parts(p);o=L[0][1]
        for _,q in L[1:]:o=np.minimum(o,q)
        return o
    v,t=net(d,lo,hi,h);v,t=simplify(v,t,tri);n=grad(d,v,h*.8);fn=facet(v,t);sg=np.sign((n*fn).sum(1,keepdims=True));n=n*np.where(sg==0,1,sg);n=n*(1-soft)+fn*soft;n/=np.linalg.norm(n,axis=1,keepdims=True)+1e-9
    ms=[];P=v.T.astype(np.float32)
    for i in range(0,P.shape[1],400000):
        L=parts(P[:,i:i+400000]);D=np.stack([q for _,q in L]);ms.append(A([m for m,_ in L])[D.argmin(0)])
    m=np.concatenate(ms);ao=occ(d,v,n,s);c=M.col(m,v,n)
    if B:j,w=rooted(m,t,*weights(v,B,bones,k))
    else:j=np.zeros((len(v),4),np.uint8);w=j.copy();w[:,0]=255
    M.add(v,n,t,c,ao,m,j,w,getattr(M,'fur',lambda *_:None)(m,v));return v,t,m
def write(name,o):
    f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../site/js',name+'-data.js');open(f,'w').write('// Built by herobake/sculpt_foes.py. Do not edit by hand.\nexport default '+json.dumps(o,separators=(',',':'))+';\n');print(name,os.path.getsize(f)//1024,'KB',flush=True)
