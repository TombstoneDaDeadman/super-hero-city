"""Light copies of the pieces that sculpt_people.py makes, for people far away."""
import numpy as np
from scipy.spatial import cKDTree
from sculpt_people import coarse
def light(d,target):
    """a coarse copy: every part of a piece keeps its share of the triangles, its material and its bones"""
    out=[];tot=len(d['t'])
    for r in np.unique(d['r']):
        m=d['r'][d['t'][:,0]]==r;t=d['t'][m];n=int(target*len(t)/tot)
        if n<8:continue
        u,i=np.unique(t,return_inverse=True);v=d['v'][u];t=i.reshape(-1,3);v2,t2=coarse(v.astype(np.float32),t.astype(np.int32),max(n,8),.03);k=cKDTree(v).query(v2)[1];w=d['w'][u][k].copy()
        out.append(dict(v=v2,n=d['n'][u][k],t=t2,ao=d['ao'][u][k],r=np.full(len(v2),r),w=w))
    return join(out)
def join(L_):
    c=np.cumsum([0]+[len(o['v']) for o in L_]);return dict(v=np.concatenate([o['v'] for o in L_]),n=np.concatenate([o['n'] for o in L_]),t=np.concatenate([o['t']+c[i] for i,o in enumerate(L_)]),**{k:np.concatenate([o[k] for o in L_]) for k in('ao','r','w')})
