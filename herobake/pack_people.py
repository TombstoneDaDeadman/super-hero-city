# Everything sculpt_people.py made into one module: the pieces for people close by, and whole light figures for the crowd behind them.
import numpy as np,os
from people_codec import encode
from sculpt_people import OUT,P
from people_light import light,join
L=lambda n:dict(np.load(f'{OUT}/{n}.npz'))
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
js='// The people of the city and Asgard, built by herobake/sculpt_people.py and pack_people.py. Do not edit by hand.\nexport default '+encode(G)+';\n'
open(os.path.dirname(os.path.abspath(__file__))+'/../site/js/people-data.js','w').write(js);print('module',len(js)//1024,'KB;',', '.join(f'{n} {len(G[n]["t"])}' for n in FAR))
