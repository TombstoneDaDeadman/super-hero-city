"""Bakes the statues of Asgard: asgard-statues.mjs (their shapes) -> nets, thinned -> site/js/asgard-statues-data.js
   needs: node, numpy, fast-simplification.  python3 statues.py [work folder]"""
import base64, json, os, subprocess, sys
from concurrent.futures import ThreadPoolExecutor
import numpy as np, fast_simplification as fs
W=sys.argv[1] if len(sys.argv)>1 else '/tmp/statues'; H=os.path.dirname(os.path.abspath(__file__)); os.makedirs(W,exist_ok=True)
# figure: triangles of each size of net, from near to far
FIG={'warrior':[36000,8000,2000],'valkyrie':[34000,8000,2000],'allfather':[60000,10000],'allfather.stump':[14000],'allfather.head':[16000]}
b64=lambda a:base64.b64encode(a.tobytes()).decode()
def node(*a): subprocess.run(['node','statues-net.mjs',*map(str,a)],cwd=H,check=True)
def make(n):
    node('net',n,.0065 if '.' not in n or n.endswith('head') else .009,W); out=[]
    for l,t in enumerate(FIG[n]):
        P=[];N=[];C=[];A=[];K=[];I=[];o=0
        for k in ('metal','light'):
            p=np.fromfile(f'{W}/{n}.{k}.p',np.float32).reshape(-1,3); i=np.fromfile(f'{W}/{n}.{k}.i',np.uint32).reshape(-1,3).astype(np.int64)
            if not len(i): continue
            want=t if k=='metal' else max(24,t//60)
            if len(i)>want: p,i=fs.simplify(p,i.astype(np.uint32),target_reduction=1-want/len(i),agg=4)
            p=np.asarray(p,np.float32); u,j=np.unique(i,return_inverse=True); p=p[u]; i=j.reshape(-1,3)
            f=f'{W}/{n}.{l}.{k}'; p.tofile(f); node('dress',n,f,k); d=np.fromfile(f+'.d',np.float32); m=len(p)
            nor=d[:m*3].reshape(-1,3); 
            # broad features only where the net is coarse: lean the fine direction towards that of the net itself
            fn=np.cross(p[i[:,1]]-p[i[:,0]],p[i[:,2]]-p[i[:,0]]); vn=np.zeros_like(p)
            for c in range(3): np.add.at(vn,i[:,c],fn)
            vn/=np.linalg.norm(vn,axis=1,keepdims=True)+1e-12; w=[.12,.55,.85][min(l,2)]; nor=nor*(1-w)+vn*w; nor/=np.linalg.norm(nor,axis=1,keepdims=True)+1e-12
            P.append(p);N.append(nor);C.append(d[m*3:m*6].reshape(-1,3));A.append(d[m*6:m*7]);K.append(np.full(m,k=='light'));I.append(i+o);o+=m
        p=np.concatenate(P);lo=p.min(0);sz=p.max(0)-lo; q=lambda a,s,t:np.round(np.clip(a,0,1)*s).astype(t)
        s=np.concatenate([q(np.sqrt(np.clip(np.concatenate(C),0,1)),255,np.uint8),q(np.concatenate(A),254,np.uint8)[:,None]],1); s[np.concatenate(K),3]=255
        out.append({'n':len(p),'lo':[round(float(v),5) for v in lo],'sz':[round(float(v),5) for v in sz],'p':b64(q((p-lo)/sz,65535,np.uint16)),'d':b64(np.round(np.concatenate(N)*127).astype(np.int8)),'s':b64(s),'i':b64(np.concatenate(I).astype(np.uint16))}); assert len(p)<65536
        print(n,l,len(np.concatenate(I)),'triangles',flush=True)
    return n,out
with ThreadPoolExecutor(4) as ex: D=dict(ex.map(make,FIG))
f=os.path.join(H,'../site/js/asgard-statues-data.js'); open(f,'w').write('// made by herobake/statues.py: the statues of Asgard\nexport default '+json.dumps(D,separators=(',',':'))+';\n'); print(os.path.getsize(f)//1024,'KB')
