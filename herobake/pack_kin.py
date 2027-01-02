# What sculpt_kin.py made, as one module for site/js/kin.js.
import numpy as np,json,base64,gzip,os
from sculpt_kin import OUT,P
enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode();idx={};V=[];N=[];A=[];I=[];a=b=0
for n in P:
    d=dict(np.load(f'{OUT}/{n}.npz'));v=len(d['v']);t=len(d['t']);idx[n]=[a,v,b,t*3];a+=v;b+=t*3;V.append(np.round(d['v']*12000).astype('<i2'));N.append(np.concatenate([np.round(d['n']*127),np.round(d['ao']*127)[:,None]],1).astype('i1'));A.append(np.concatenate([d['r'][:,None],np.round(d['w'])],1).astype('u1'));I.append(d['t'].astype('<u2').ravel())
out=dict(idx=idx,p=enc(np.concatenate(V)),n=enc(np.concatenate(N)),a=enc(np.concatenate(A)),i=enc(np.concatenate(I)))
js='// The people of the origin stories, built by herobake/sculpt_kin.py and pack_kin.py. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\n'
open(os.path.dirname(os.path.abspath(__file__))+'/../site/js/kin-data.js','w').write(js);print('module',len(js)//1024,'KB')
