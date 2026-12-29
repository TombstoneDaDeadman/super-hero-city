# Everything sculpt_people.py made into one module: the pieces for people close by, and whole light figures for the crowd behind them.
import numpy as np,json,base64,gzip,os
import fast_simplification as fs
from scipy.spatial import cKDTree
from sculpt_people import OUT,P,ARM,M,F,coarse
L=lambda n:dict(np.load(f'{OUT}/{n}.npz'))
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
m=lambda *a:dict(zip(a[::2],a[1::2]))
FAR=dict(
 fm_tee=m('head_m',150,'h_short',110,'m_tee',300,'arm_m',150,'m_jeans',200,'s_sneak',80),
 fm_shirt=m('head_m',150,'h_part',110,'m_shirt',380,'hand_m',60,'m_jeans',200,'s_dress',70),
 fm_suit=m('head_m',150,'h_part',110,'m_suit',480,'hand_m',60,'m_jeans',180,'s_dress',70),
 fm_hoodie=m('head_m',150,'h_short',110,'m_hoodie',420,'hand_m',60,'m_jeans',200,'s_sneak',80),
 fm_coat=m('head_m',150,'h_short',110,'m_coat',480,'hand_m',60,'m_jeans',140,'s_dress',70),
 ff_tee=m('head_f',150,'h_long',170,'f_tee',300,'arm_f',150,'f_jeans',200,'s_fsneak',80),
 ff_dress=m('head_f',150,'h_wavy',180,'f_dress',380,'arm_f',150,'leg_f',120,'s_heel',80),
 ff_coat=m('head_f',150,'h_bob',140,'f_coat',480,'hand_f',60,'f_jeans',130,'s_fboot',90),
 ff_blouse=m('head_f',150,'h_pony',150,'f_blouse',340,'hand_f',60,'f_jeans',200,'s_heel',80),
 ff_skirt=m('head_f',150,'h_bob',140,'f_sweater',340,'hand_f',60,'f_skirt',130,'leg_f',110,'s_fboot',90),
 fa_tunic=m('head_m',150,'h_mane',160,'beard',60,'a_tunic',480,'hand_m',60,'m_jeans',100,'s_boot',110),
 fa_jerkin=m('head_m',150,'h_short',110,'beard',60,'a_jerkin',540,'hand_m',60,'m_jeans',90,'s_boot',110),
 fa_robe=m('head_m',150,'h_mane',160,'longbeard',90,'a_robe',560,'hand_m',60),
 fa_gown=m('head_f',150,'h_long',170,'a_gown',560,'hand_f',60),
 fa_apron=m('head_f',150,'h_braid',190,'a_apron',560,'hand_f',60),
 fa_guard=m('head_m',70,'a_helm',330,'a_guard',800,'hand_m',50,'m_jeans',50,'a_greave',120,'s_boot',80,'a_spear',90),
 x_cloak=m('cloak_m',330))
G={n:L(n) for n in P}
for n,c in FAR.items():G[n]=join([light(G[k],q) for k,q in c.items()])
enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode();idx={};V=[];N=[];A=[];I=[];a=b=0
for n,d in G.items():
    v=len(d['v']);t=len(d['t']);assert v<65536;idx[n]=[a,v,b,t*3];a+=v;b+=t*3;V.append(np.round(d['v']*12000).astype('<i2'));N.append(np.concatenate([np.round(d['n']*127),np.round(d['ao']*127)[:,None]],1).astype('i1'));A.append(np.concatenate([d['r'][:,None],np.round(d['w'])],1).astype('u1'));I.append(d['t'].astype('<u2').ravel())
out=dict(idx=idx,p=enc(np.concatenate(V)),n=enc(np.concatenate(N)),a=enc(np.concatenate(A)),i=enc(np.concatenate(I)))
js='// The people of the city and Asgard, built by herobake/sculpt_people.py and pack_people.py. Do not edit by hand.\nexport default '+json.dumps(out,separators=(',',':'))+';\n'
open(os.path.dirname(os.path.abspath(__file__))+'/../site/js/people-data.js','w').write(js);print('module',len(js)//1024,'KB;',', '.join(f'{n} {len(G[n]["t"])}' for n in FAR))
