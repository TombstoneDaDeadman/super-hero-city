# The giants of Jotunheim: what they wear and carry, made to fit the bodies of sculpt_people.py, and packed with their light figures.
# python3 sculpt_people.py m_jeans h_mane, then python3 sculpt_jotun.py [names], then python3 sculpt_jotun.py pack
import numpy as np,sys,os,json,base64,gzip
import sculpt_people as sp
from sculpt_people import *
f32=np.float32
class Body:pass
J=Body();J.__dict__.update(M.__dict__);J.r=(.068,.070,.052,.062,.037);J.hand=1.16
def thick(p,B,o=0):
    """an arm of somebody who splits stone for a living"""
    q=X(p);d=arm(q,J,o);m=lambda t:[B.sh[i]*(1-t)+B.el[i]*t for i in range(3)];n=lambda t:[B.el[i]*(1-t)+B.wr[i]*t for i in range(3)]
    a=m(.12);d=su(d,ball(q,(a[0]+.012,a[1]+.004,a[2]),(.068+o,.090,.074+o),ARM),.022);a=m(.55);d=su(d,ball(q,(a[0],a[1],a[2]-.030),(.044+o,.082,.040+o),ARM),.014);d=su(d,ball(q,(a[0]+.008,a[1]+.02,a[2]+.034),(.046+o,.090,.036+o),ARM),.014);a=n(.22);return su(d,ball(q,(a[0]+.014,a[1],a[2]-.010),(.044+o,.080,.050+o),ARM),.016)
def arms(p,B):return np.maximum(su(thick(p,B),hand(X(p),J),.012),.04-along(X(p),B)[0])
def head_(p,B):
    d=head(p,B);q=X(p);d=su(d,cap(q,(.0,1.6635,-.0885),(.050,1.6680,-.0740),.0082,.0070),.010);d=su(d,cap(p,(0,1.648,-.088),(0,1.610,-.1005),.0085,.0105),.010);d=su(d,ball(q,(.050,1.612,-.064),(.018,.012,.016),.25),.016)
    d=su(d,ball(q,(.052,1.560,-.030),(.020,.022,.030)),.02);n=loft(p,[(1.60,.056,-.036,.074),(1.52,.070,-.046,.080),(1.46,.098,-.058,.088),(1.42,.135,-.066,.090)],2.05);return su(d,n,.018)
def lames(p,B):
    """boiled leather in bands that lap over each other, a plate over the chest"""
    q=X(p);y=p[1];b=np.clip((y-1.03)/.070,0,4.99);f=b-np.floor(b);o=.030+.012*(1-f)*(y<1.31);d=torso(q,B,o);c=torso(q,B,.048)-.004*np.exp(-((y-1.335)/.004)**2);c=np.maximum(c,1.300+.05*S(.16,.0,q[0])*0-y);c=ss(c,cap(p,(0,1.44,-.17),(0,1.28,-.185),.006,.006),.006);d=np.minimum(d,c)
    d=np.maximum(np.maximum(d,1.03-y),y-1.47);d=ss(d,ball(q,(.212,1.40,.0),(.052,.088,.090)),.006);return ss(d,ball(q,(0,1.50,-.02),(.084,.050,.078)),.004)
def shoulders(p,B):
    q=X(p);d=1e3
    for i,(a,b,r) in enumerate(((.205,1.462,.108),(.232,1.405,.098),(.252,1.348,.090),(.272,1.292,.082))):
        s=ball(q,(a-.006,b-.035,.006),(r*.82,r*.80,r*1.06),ARM*1.1);s=np.maximum(s,-ball(q,(a-.006,b-.035,.006),(r*.82-.012,r*.80-.012,r*1.06-.012),ARM*1.1));s=np.maximum(s,(b-.048)-(q[1]+.25*(q[0]-a)));d=np.minimum(d,s) if i else s
    return np.maximum(d,.135-q[0])
def flaps(p,B):
    """leather flaps round the hips, two rows"""
    th=np.arctan2(p[0],-p[2]);y=p[1];d=1e3
    for n,top,bot,o,s in((9,1.02,.82,.018,0.),(9,.90,.66,.004,.5)):
        u=((th/np.pi*n/2)+100.5+s)%1-.5;r=[(1.05,.176,-.134,.112),(.95,.200,-.146,.144),(.66,.246,-.186,.190)];a=loft(p,r,2.2,o,ends=False);e=np.maximum(np.maximum(a,-(a+.013)),np.maximum(y-top,bot+.018*np.abs(u)*2-y));e=np.maximum(e,(np.abs(u)-.47)*.13);d=np.minimum(d,e)
    return d
def rags(p,B):
    th=np.arctan2(p[0],p[2]);j=.045*np.abs(((th*4.1+.6*np.sin(th*3))%1)-.5)*2+.05*vn(np.sin(th)*5+9,np.cos(th)*5+9,th*0);d=skirt_(p,B,[(1.06,.168,-.126,.104),(.95,.190,-.138,.136),(.70,.226,-.168,.172),(.40,.252,-.190,.196)],.016,10);return np.maximum(d,.45+j-p[1])
def wrap(p,B,y0,y1,o):return np.maximum(torso(X(p),B,o),np.abs(p[1]-(y0+y1)/2)-(y1-y0)/2)-.0035*np.sin(p[1]*190)
def boots(p,B):
    q=X(p);d=shoe(p,B,'boot')-.011;y=p[1]
    for a in(.17,.25,.33):d=np.minimum(d,np.maximum(shoe(p,B,'boot')-.018,np.abs(y-a)-.011))
    c=loft(q,[(.34,.080,-.074,.106,.100),(.40,.090,-.086,.116,.100),(.45,.086,-.080,.110,.099)],2.1)-.012*(vn(p[0]*60,y*24,p[2]*60)-.4);d=su(d,c,.006);return np.maximum(d,.001-y)
def cuff(p,B):
    q=X(p);t,l=along(q,B);b=np.clip((t-.30)/.065,0,2.99);d=thick(p,B,.012)-.007*(1-(b-np.floor(b)));return np.maximum(np.maximum(d,.30-t),t-l+.012)
def mantle(p,B):
    """a whole pelt over the shoulders, thick and ragged"""
    q=X(p);d=loft(p,[(1.30,.250,-.06,.165),(1.36,.262,-.095,.165),(1.42,.240,-.105,.155),(1.47,.165,-.080,.130),(1.51,.108,-.035,.108)],2.2,.012);d=su(d,ball(p,(0,1.33,.13),(.17,.12,.055)),.05);d=ss(d,loft(p,[(1.20,.075,-.3,.02),(1.36,.045,-.3,.02),(1.44,.055,-.2,.02),(1.54,.078,-.2,.060)],2.2),.014)
    d=np.maximum(d,1.27+.05*vn(p[0]*22,p[2]*22,p[0]*0+2)-.02*0-p[1]);return d-.016*(vn(p[0]*46,p[1]*15,p[2]*46)-.45)-.010*vn(p[0]*105,p[1]*34,p[2]*105)
def cape(p,B):
    th=np.arctan2(p[0],p[2]);j=.10*np.abs(((th*3.3+.5*np.sin(th*5))%1)-.5)*2+.10*vn(th*4+20,th*0+2,th*0+5);return np.maximum(cloak(p,B,.16),.20+j-p[1])
def plait(p,a,b,r,n):return braid(p,a,b,r,n)
def bigbeard(p,B,style):
    d=beard(p,B,1);d=su(d,loft(p,[(1.555,.050,-.100,-.030),(1.50,.056,-.112,-.040),(1.44,.050,-.122,-.052),(1.38,.036,-.128,-.070),(1.33,.018,-.128,-.090)],2.)-.004*(vn(p[0]*130+16*p[1],p[1]*18,p[2]*90)-.5)*2,.016);q=X(p)
    if style==0:d=su(d,plait(p,(0,1.36,-.118),(0,1.14,-.150),.024,8),.012)
    elif style==1:d=su(d,plait(q,(.030,1.43,-.112),(.050,1.20,-.142),.017,9),.010)
    else:d=su(d,loft(p,[(1.40,.044,-.128,-.075),(1.30,.036,-.150,-.095),(1.20,.022,-.158,-.115),(1.13,.006,-.156,-.135)],2.)-.005*(vn(p[0]*120+30*p[1],p[1]*14,p[2]*80)-.5)*2,.02)
    return su(d,su(cap(q,(.006,1.588,-.100),(.030,1.560,-.098),.009,.008),cap(q,(.030,1.560,-.098),(.040,1.470,-.112),.008,.003),.004),.006)
def rings(p,B,style):
    a=((0,1.17,-.146,.017),) if style==0 else((.047,1.235,-.137,.013),);d=1e3;q=X(p)
    for x,y,z,r in a:d=np.minimum(d,np.maximum(np.hypot(q[0]-x,p[2]-z)-r,np.abs(p[1]-y)-.011))
    return d
def locks(p,B):
    d=H_mane(p,B);q=X(p);d=su(d,plait(q,(.082,1.600,-.030),(.105,1.360,-.085),.015,10),.008);return su(d,plait(p,(0,1.50,.128),(0,1.16,.168),.030,9),.014)
def swept(p,B):
    d=crown(p,B,.006,'m');q=X(p);d=su(d,plait(p,(0,1.755,-.045),(0,1.690,.112),.022,7),.012);return su(d,plait(p,(0,1.690,.112),(0,1.20,.170),.028,13),.012)
def leatherapron(p,B):
    y=p[1];q=X(p);w=np.interp(y,[.40,.95,1.10,1.36,1.42],[.21,.19,.165,.085,.075]).astype(f32);a=su(np.maximum(torso(q,B,.036),1.0-y),loft(p,[(1.06,.172,-.140,.10),(.95,.194,-.156,.13),(.70,.224,-.186,.16),(.42,.236,-.200,.18)],2.2),.02)-.004*(ridge(p[0]*9,y*5,p[2]*9)-.6);d=np.maximum(a,-(a+.012));d=np.maximum(np.maximum(d,q[0]-w),np.maximum(p[2]+.02,np.maximum(y-1.40,.42+.03*vn(p[0]*30,y*0,y*0+3)-y)));return d
def straps(p,B):q=X(p);a=torso(q,B,.036);return np.maximum(np.maximum(np.maximum(a,-(a+.012)),np.abs(q[0]-.075-.25*np.maximum(0,1.40-p[1])*(p[2]>0))-.016),1.15-p[1])
hx,hz=M.wr[0]+.042,-.060
def haft(p,B):d=cap(p,(hx,.42,hz),(hx,1.72,hz),.0165,.0165);return np.minimum(d,cap(p,(hx,.40,hz),(hx,.44,hz),.022,.022))
def axehead(p,B):
    """a bearded axe, the edge forward (-z), a short spike behind"""
    x=np.abs(p[0]-hx);z=-(p[2]-hz);y=p[1]-1.58;top=np.interp(z,[-.10,-.03,.03,.10,.20,.215],[.012,.040,.040,.070,.135,.130]).astype(f32);bot=np.interp(z,[-.10,-.03,.03,.10,.20,.215],[-.010,-.040,-.045,-.085,-.205,-.20]).astype(f32);e=.215-.55*(y+.03)**2*1.6;th=np.interp(z,[-.11,-.03,.03,.10,.215],[.002,.028,.028,.013,.0012]).astype(f32)
    return np.maximum(np.maximum(np.maximum(y-top,bot-y)*.7,np.maximum(z-e,-.11-z)),x-th)
def shaft(p,B):return cap(p,(hx,.02,hz),(hx,2.30,hz),.0150,.0140)
def point(p,B):
    y=p[1];w=np.interp(y,[2.26,2.30,2.34,2.44,2.70],[.019,.019,.050,.044,.0]).astype(f32);return np.maximum(np.maximum(np.abs(p[0]-hx)*1.9+np.abs(p[2]-hz)-w,2.24-y),y-2.70)*.5
sc=np.array([-(M.el[0]*.55+M.wr[0]*.45)-.075*ca,(M.el[1]*.55+M.wr[1]*.45)-.075*sa*-1*0+.02,-.02]);sn=np.array([-ca,-sa*-1*0-sa*.0+.10,-.12]);sn/=np.linalg.norm(sn)
def disc(p,r,o0,o1,dome=0.):
    q=np.stack([p[i]-sc[i] for i in range(3)]);h=sum(q[i]*sn[i] for i in range(3));R=np.sqrt(np.maximum((q**2).sum(0)-h*h,0));h=h+dome*R*R;return np.maximum(np.maximum(R-r,h-o1),o0-h)
def board(p,B):return disc(p,.305,-.012,.012,.35)
def rim(p,B):
    d=np.maximum(disc(p,.322,-.017,.018,.35),-disc(p,.286,-.2,.2,.35));q=np.stack([p[i]-sc[i] for i in range(3)]);h=sum(q[i]*sn[i] for i in range(3));R=np.sqrt(np.maximum((q**2).sum(0)-h*h,0));d=np.minimum(d,np.sqrt(R*R+(h*1.3)**2)-.075);y=q[1];z=q[2];bar=np.minimum(np.abs(y),np.abs(z))-.014;return np.minimum(d,np.maximum(disc(p,.30,-.010,.017,.35),bar))
W0=np.array([M.wr[0]+.075*sa,M.wr[1]-.075*ca,M.wr[2]-.012])
def hammer(p,B):return cap(p,W0+(0,0,.16),W0+(0,0,-.46),.0175,.0165)
def hammerhead(p,B):x=np.abs(np.stack([p[0]-W0[0],p[1]-W0[1],p[2]-W0[2]+.46]));r=x[0]*ca+0*x[1];return np.max(np.stack([x[0]-.050,x[1]-.105,x[2]-.052]),0)
def keg(p,B):
    x=np.abs(p[2]-.02);r=np.hypot(p[0]-.215,p[1]-1.690);return np.maximum(r-.150+.55*x*x,x-.225)-.004*(np.abs(x-.15)<.014)-.004*(np.abs(x-.21)<.014)
def chest(p,B):x=np.abs(np.stack([p[0],p[1]-1.13,p[2]+.375]));d=np.max(np.stack([x[0]-.215,x[1]-.140,x[2]-.150]),0);e=np.sort(np.stack([x[0]-.215,x[1]-.140,x[2]-.150]),0)[1];return d-.012*(e>-.030)
P={}
P['j_head']=(M,[C(head_,0,'head',((-.17,1.41,-.15),(.17,1.79,.14)),.0019,3600)])
P['j_arms']=(M,[C(arms,0,'top',((-.54,.62,-.14),(.54,1.50,.14)),.0030,2600)])
P['j_mail']=(M,[C(lames,100,'torso',((-.27,.99,-.22),(.27,1.5,.19)),.0040,2600),C(shoulders,100,'shoulder',((-.38,1.18,-.16),(.38,1.52,.16)),.0040,1900),C(flaps,100,'skirt',((-.32,.62,-.25),(.32,1.06,.25)),.0045,2200),C(rags,102,'skirt',((-.31,.40,-.25),(.31,1.08,.25)),.0055,1500),C(lambda p,B:belt(p,B,1.045,.034,.050),54,'torso',((-.25,.98,-.20),(.25,1.11,.18)),.004,300),C(lambda p,B:buckle(p,1.045,zs(B,1.045,.056),.048),101,'torso',((-.07,.97,-.23),(.07,1.12,-.13)),.0030,280),C(cuff,100,'top',((-.50,.82,-.12),(.50,1.22,.12)),.0038,900)])
P['j_work']=(M,[C(lambda p,B:np.maximum(shirt(p,B,.022,1.0,.10,None,.010,neckr=.074),-9.+0*p[1]),102,'torso',((-.28,.98,-.20),(.28,1.5,.18)),.0048,1300),C(rags,102,'skirt',((-.31,.40,-.25),(.31,1.08,.25)),.0055,1500),C(lambda p,B:wrap(p,B,.99,1.13,.034),54,'torso',((-.24,.96,-.18),(.24,1.16,.16)),.004,500),C(cuff,100,'top',((-.50,.82,-.12),(.50,1.22,.12)),.0038,900)])
P['j_apron']=(M,[C(leatherapron,106,'skirt',((-.27,.38,-.26),(.27,1.44,.0)),.0045,1500),C(straps,54,'torso',((-.2,1.12,-.18),(.2,1.5,.16)),.0045,300)])
P['j_boots']=(M,[C(boots,105,'foot',((-.23,-.01,-.25),(.23,.48,.17)),.0040,2000)])
P['j_mantle']=(M,[C(mantle,103,'torso',((-.32,1.22,-.16),(.32,1.56,.23)),.0055,2400)])
P['j_cape']=(M,[C(cape,104,'cape',((-.42,.12,-.10),(.42,1.52,.36)),.009,1700)])
for i in range(3):P[f'j_beard{i}']=(M,[C(lambda p,B,i=i:bigbeard(p,B,i),44,'head',((-.10,1.08,-.20),(.10,1.67,.03)),.0030,1700)]+([C(lambda p,B,i=i:rings(p,B,i),101,'head',((-.08,1.13,-.18),(.08,1.27,-.10)),.0028,160)] if i<2 else []))
P['j_locks']=(M,[C(locks,40,'hair',((-.17,1.10,-.17),(.17,1.86,.22)),.0032,2300)]);P['j_swept']=(M,[C(swept,40,'hair',((-.14,1.14,-.15),(.14,1.86,.23)),.0032,1900)])
P['j_axe']=(M,[C(haft,107,'held',((.34,.36,-.11),(.48,1.78,-.01)),.0050,200),C(axehead,108,'held',((.36,1.33,-.30),(.48,1.75,.07)),.0035,420)])
P['j_spear']=(M,[C(shaft,107,'held',((.34,0,-.10),(.48,2.34,-.02)),.0045,160),C(point,108,'held',((.36,2.22,-.13),(.46,2.72,.01)),.0035,240)])
P['j_hammer']=(M,[C(hammer,107,'handR',((.32,.80,-.52),(.42,.90,.19)),.0050,100),C(hammerhead,108,'handR',((.30,.72,-.56),(.44,.98,-.40)),.0045,140)])
P['j_keg']=(M,[C(keg,107,'torso',((.04,1.5,-.24),(.40,1.88,.28)),.0055,420)]);P['j_chest']=(M,[C(chest,107,'torso',((-.25,.96,-.56),(.25,1.30,-.20)),.0050,300)])
P['j_shield']=(M,[C(board,109,'handR',((-.62,.55,-.42),(-.20,1.40,.36)),.0055,500),C(rim,101,'handR',((-.62,.55,-.42),(-.20,1.40,.36)),.0050,900)])
sp.P.update(P)
def pack():
    from people_light import light,join
    m=lambda *a:dict(zip(a[::2],a[1::2]));L=lambda n:dict(np.load(f"{OUT}/{n}.npz"))
    FAR=dict(fj_man=m('j_head',130,'j_locks',150,'j_beard2',110,'j_mail',900,'j_arms',260,'m_jeans',90,'j_boots',160,'j_mantle',200),
     fj_warrior=m('j_head',130,'j_locks',150,'j_beard0',110,'j_mail',900,'j_arms',260,'m_jeans',90,'j_boots',160,'j_mantle',200,'j_axe',110),
     fj_shield=m('j_head',130,'j_swept',130,'j_beard1',110,'j_mail',900,'j_arms',260,'m_jeans',90,'j_boots',160,'j_mantle',200,'j_axe',110,'j_shield',150),
     fj_guard=m('j_head',130,'j_locks',150,'j_beard0',110,'j_mail',900,'j_arms',260,'m_jeans',90,'j_boots',160,'j_mantle',200,'j_spear',90),
     fj_work=m('j_head',130,'j_swept',130,'j_beard2',110,'j_work',620,'j_arms',280,'j_apron',150,'m_jeans',90,'j_boots',160),
     fj_smith=m('j_head',130,'j_swept',130,'j_beard2',110,'j_work',620,'j_arms',280,'j_apron',150,'m_jeans',90,'j_boots',160,'j_hammer',70),
     fj_keg=m('j_head',130,'j_swept',130,'j_beard2',110,'j_work',620,'j_arms',280,'m_jeans',90,'j_boots',160,'j_mantle',160,'j_keg',90),
     fj_chest=m('j_head',130,'j_locks',150,'j_beard2',110,'j_work',620,'j_arms',280,'m_jeans',90,'j_boots',160,'j_mantle',160,'j_chest',70))
    G={n:L(n) for n in P}
    for n,c in FAR.items():G[n]=join([light(L(k),q) for k,q in c.items()])
    enc=lambda x:base64.b64encode(gzip.compress(x.tobytes(),9)).decode();idx={};V=[];N=[];A=[];I=[];a=b=0
    for n,d in G.items():
        v=len(d['v']);t=len(d['t']);idx[n]=[a,v,b,t*3];a+=v;b+=t*3;V.append(np.round(d['v']*12000).astype('<i2'));N.append(np.concatenate([np.round(d['n']*127),np.round(d['ao']*127)[:,None]],1).astype('i1'));A.append(np.concatenate([d['r'][:,None],np.round(d['w'])],1).astype('u1'));I.append(d['t'].astype('<u2').ravel())
    js='// What the giants of Jotunheim wear and carry, built by herobake/sculpt_jotun.py. Do not edit by hand.\nexport default '+json.dumps(dict(idx=idx,p=enc(np.concatenate(V)),n=enc(np.concatenate(N)),a=enc(np.concatenate(A)),i=enc(np.concatenate(I))),separators=(',',':'))+';\n'
    open(os.path.dirname(os.path.abspath(__file__))+'/../site/js/jotun-data.js','w').write(js);print('module',len(js)//1024,'KB;',', '.join(f'{n} {len(G[n]["t"])}' for n in G))
if __name__=='__main__':
    os.makedirs(OUT,exist_ok=True)
    if sys.argv[1:]==['pack']:pack()
    else:
        from multiprocessing import Pool
        with Pool(4) as pool:
            for r in pool.imap_unordered(job,sys.argv[1:] or [*P,'m_jeans']):print(r,flush=True)
