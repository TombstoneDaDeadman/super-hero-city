"""Two lighter copies of the Ut-Gar for the game, from trailer/utgar-data.js: python3 herobake/game_utgar.py
   big: the brute, seen from close by. mid: skirmishers, up to eight at once. The old ram horns (part 13) are left out, utgar.js grows the new ones."""
import json,re,gzip,base64,numpy as np,fast_simplification as fs
from scipy.spatial import cKDTree
s=open('trailer/utgar-data.js').read()
i=s.index('export default ')+15;d,end=json.JSONDecoder().raw_decode(s[i:]);pic=re.search(r'pic\s*=\s*["\'`]([^"\'`]+)',s).group(1)
un=lambda b,t:np.frombuffer(gzip.decompress(base64.b64decode(b)),t)
pk=lambda a:base64.b64encode(gzip.compress(a.tobytes(),9)).decode()
def lod(g,target,drop=()):
    p=un(g['p'],np.int16).reshape(-1,3).astype(np.float32)/16000;q=un(g['q'],np.int8).reshape(-1,3);t=un(g['i'],np.uint16).reshape(-1,3).astype(np.int64);k=un(g['k'],np.uint8);w=un(g['w'],np.uint8).reshape(-1,4);j=un(g['j'],np.uint8).reshape(-1,4)
    tk=k[t[:,0]];P=[];Q=[];T=[];KK=[];W=[];JJ=[];n=0;keep=[x for x in np.unique(tk) if x not in drop];tot=sum((tk==x).sum() for x in keep)
    for x in keep:
        f=t[tk==x];u,inv=np.unique(f,return_inverse=True);v=p[u];f=inv.reshape(-1,3)
        r=1-target/tot
        a,b=fs.simplify(v.astype(np.float32),f.astype(np.int32),target_reduction=max(0,r)) if len(f)>200 else (v,f)
        a=np.asarray(a);b=np.asarray(b);_,m=cKDTree(v).query(a);m=u[m]
        P.append(a);T.append(b+n);n+=len(a);KK.append(np.full(len(a),x,np.uint8));Q.append(q[m]);W.append(w[m]);JJ.append(j[m])
    P=np.concatenate(P);T=np.concatenate(T);print(target,len(P),len(T),[int(x) for x in keep]);assert len(P)<65536
    return dict(n=len(P),t=len(T),p=pk(np.round(P*16000).astype(np.int16)),q=pk(np.concatenate(Q)),i=pk(T.astype(np.uint16)),k=pk(np.concatenate(KK)),w=pk(np.concatenate(W)),j=pk(np.concatenate(JJ)))
o={'big':[lod(d['body'],44000),lod(d['head'],20000,(13,))],'mid':[lod(d['body'],13000),lod(d['head'],6500,(13,))]}
for k in('J','K','size','at'):o[k]=d[k]
open('site/js/utgar-data.js','w').write('// Built by herobake/game_utgar.py. Do not edit by hand.\nexport default '+json.dumps(o,separators=(',',':'))+';\nexport const pic="'+pic+'";\n')
